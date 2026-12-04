# 19 — Testing strategy

> **D5 (`docs/24` §12, §15):** runners are Jest + supertest for `apps/api` (Postgres service container) and Vitest for web, engine and content; Playwright runs against the compose stack. Added suites: migrations and CHECK constraints (year 2005/2047, real with year 2030, imagined without a note, image without alt text, blurb over 160), idempotent seed, museum endpoint filters/pagination/cache headers, CORS (allowed origin passes preflight, unknown origin rejected, production start fails without `CORS_ORIGIN`), pipeline order (a cache hit consumes zero AI-cost units), snapshot fallback and snapshot freshness, and a healthy seeded `docker compose up`.

What we test, how, with which data, and what must pass before the freeze. Numeric expectations reference `docs/18`; API behaviour references `docs/12`–`13`; accessibility checks reference `docs/06` and `docs/17`. Tool names are suggestions; equivalents are fine.

## 1. Goals

1. **Prove the rules** (scoring, pot, mastery, population) with unit and property tests — they are the heart of the casino mechanic and the "technical quality" score.
2. **Prove accessibility** with automated checks plus scripted manual checks — it is the challenge theme.
3. **Prove resilience** (fallbacks, limits, offline) with failure-injection tests.
4. **Prove medical safety** with content validation, AI validators and an adversarial set.
5. Keep the suite **fast and deterministic** so the team actually runs it during a one-night build.

## 2. Test pyramid and budget

| Layer | Tooling | Share of tests | Runtime budget |
|---|---|---|---|
| Unit + property | Vitest, fast-check | ~60% | < 60 s total |
| Component | Testing Library + axe matcher | ~15% | < 90 s |
| Contract (API) | Vitest with the route handlers + fake provider | ~10% | < 60 s |
| End-to-end | Playwright (Chromium; Firefox and WebKit smoke) + axe | ~10% | < 8 min |
| Manual/scripted | Checklists (screen reader, zoom, device) | ~5% | ~45 min before freeze |
| Load/abuse | k6-style scenarios (`docs/13` §18.2) | separate | ~20 min, pre-event |
| Mutation (optional) | Stryker on `lib/scoring` and `lib/pot` | separate | on demand |

## 3. Determinism rules

- **No real time:** inject a fake `Clock`; use fake timers in UI tests.
- **No real randomness:** inject a seeded `Rng`; non-production URL parameter `?seed=` fixes the app's RNG in e2e.
- **No network in unit/component tests:** AI client uses an in-memory stub.
- **Fake LLM provider** with selectable behaviours:

| Mode | Behaviour |
|---|---|
| `ok` | Returns a valid, grounded output |
| `slow` | Responds after a configurable delay (e.g. 10 s) |
| `error5xx` | HTTP 500 |
| `rate429` | HTTP 429 with `Retry-After` |
| `malformed` | Not valid JSON / wrong schema |
| `wrongNumber` | Contains a number outside the allowed list |
| `wrongAnswer` | Changes which option is correct |
| `banned` | Contains advice/dose patterns |
| `html` | Contains `<script>` and links |
| `english` | Wrong language |
| `oversize` | Exceeds length limits |
| `injectionEcho` | Echoes untrusted text |

- Tests never rely on test order and never share mutable state.

## 4. Unit and property test catalogue

Each row is a suite; expected values come from `docs/18`.

| ID | Module | Key cases |
|---|---|---|
| UT-SCORE | scoring | All vectors in `docs/18` §1.3; `c = 0.5` → 0; bounds; monotonicity; rejects invalid `c`; properness property for `m = 1` (argmax over a 0.01 grid equals `p`); the `c*` table in §1.4; binary-guess bound (+0.083·S at m=0.5 within tolerance, +0.018·S at m=0.75) |
| UT-PASS | pass rule | The hands/needed table in `docs/18` §2 using integer arithmetic; 0 and 100% edges; invalid hand counts |
| UT-POT | pot | Worked example (18 → 65 → bank); failure isolation; negative net floors pot at 0; refill rule; cash-out moves exactly pot; repeat-clear ×0.5; invariants over random event sequences |
| UT-IDEMP | pot/store | Same `tableAttemptId` twice = once; id set trimmed to 100; duplicates impossible |
| UT-MASTERY | mastery | Trajectories (5 correct, 3 wrong); stays in [0,1]; stability doubling/halving with caps; due-ness ratio at r = 0.5, 1, 2, 3 |
| UT-SELECT | selection | Exclusions respected; ε = 0 greedy; deterministic for seed; proximal band then widening; top-5 exploration only with probability ε (statistical test) |
| UT-PLACE | placement | First-step numbers (P = 0.321, a = 1.408); `a` clamped to [0,3]; correct never lowers `a`; stop after 5; threshold mapping |
| UT-CALIB | calibration | The worked example (ECE 0.1625, overconfidence 0.1625); empty bins; N < 10 message class; Brier of constant 0.5 = 0.25 |
| UT-POP | population | Cases A and B in `docs/18` §7.1; counts add up; invalid parameters rejected; odds cross-check; RRR/ARR/NNT examples |
| UT-HERD | herd model | Table values in `docs/18` §7.3; coverage > 100% flagged "not achievable" |
| UT-HOLDEM | Hold'em | Payouts per stage; break-even beliefs; rejects cases with fewer than 4 options; blind-guess EV ≤ 0 property |
| UT-WHEEL | wheel | The example probabilities; sums to 1; deterministic per seed; frequency test with tolerance; removal and renormalisation |
| UT-XP | xp/rank/streak | Table of XP awards; monotonic XP; rank thresholds boundaries (149/150, 399/400…); streak across local-day changes, DST days (23/25 h), clock going backwards |
| UT-STATE | store/persistence | Load valid; load corrupt JSON; slice repair; unknown future `schemaVersion` read-only; each migration with a fixture; quota error path; in-memory fallback; export/import round-trip with checksum; checksum tamper detection |
| UT-TOKEN | session token | Valid; tampered payload; tampered signature; wrong kid; expired; clock skew ±60 s; previous key accepted; constant-time comparison helper used |
| UT-RL | token bucket | Refill; capacity cap; weighted cost; denial consumes nothing (refund path); `Retry-After` = 20 s and 40 s cases; property: allowed ≤ capacity + rate·T |
| UT-BUDGET | budget | Soft threshold disables P2/P3 only; hard disables all; per-role caps; date rollover; overshoot bounded by concurrency |
| UT-BREAKER | breaker | Opens at ≥ 6 requests and ≥ 50% failures; stays open ≥ duration (jittered with fixed seed); half-open probe; doubles on re-open to 5 min cap; provider `Retry-After` honoured |
| UT-CACHE | cache | Valid outputs stored; invalid never stored; key includes promptVersion and contentVersion; TTL jitter within ±10%; stale-while-revalidate window |
| UT-FLIGHT | singleflight | 20 concurrent identical misses → one provider call; failure propagates to all waiters as fallback |
| UT-VALID | output validators | Each fake-provider mode in §3 yields the expected rejection reason; number check allows only listed numbers; answer-preservation check; language check; length check; banned patterns (dose/diagnosis/"vous devriez prendre") |
| UT-PREFILTER | medical-advice pre-filter | Phrases asking for dose/diagnosis/treatment trigger refusal without an LLM call; harmless questions do not |
| UT-CONTENT | content validation | Schema; id integrity; every `diagram`/`interactive` has a text equivalent; every item has a source; population items have parameters, not typed numbers; tables have ≥ 4 hands with the correct option present; draft content rejected in production mode; Hold'em cases have ≥ 4 options |
| UT-I18N | formatting | French number/percent formatting with non-breaking spaces; pluralisation; fallback to French; no missing keys in FR |
| UT-SESSION | Table state machine | Legal transitions only; illegal events ignored; double `REVEAL` ignored; resume from sessionStorage; forfeit rule |

## 5. Component tests

Run in a DOM environment with Testing Library; query by **role and accessible name** (this doubles as an accessibility check).

| Component | Assertions |
|---|---|
| AnswerGroup | One fieldset/legend; arrow keys move; selection announced; keyboard-only selection |
| ConfidenceBet | Easy: 3 buttons with visible gain/loss; Advanced: range + number input stay in sync; `aria-valuetext` content; invalid typed values rejected |
| RevealPanel | Focus moves to result heading; polite live message sent once; explanation and source present; AI label only when `source = ai` |
| DecisionDialog | Focus trap; Esc does not choose; focus restored; both buttons labelled with the risk text |
| Wheel | Result equals the RNG outcome before animation; reduced motion → no animation and immediate result; weights table present |
| CardFlip | Toggle by Enter/Space; hidden face `aria-hidden`; reduced motion → no 3D transform |
| DotGrid | Has text sentence and table; counts match `docs/18` case A |
| AtlasMap | List view is the accessible interface; locked state in text |
| Banner/Toast | Does not steal focus; correct live-region politeness |
| Settings | Each switch has label and state; calm mode changes `data-calm`; persists |
| All components | `axe` reports no violations in light and dark themes |

## 6. API contract tests

For each endpoint in `docs/12`:

| Case type | Examples |
|---|---|
| Valid | Minimal valid request → 200 with envelope and `meta.source` |
| Boundary | `confidence` 0.5 and 1.0; `seed` 0 and 7; string at max length |
| Invalid | Missing field, unknown field, wrong type, `NaN`, out-of-range, bad id, wrong enum → 400 problem+json |
| Auth | Missing/invalid/expired/forged token → 401; correct error shape |
| Origin | Cross-site `Origin` or `Sec-Fetch-Site: cross-site` → 403 |
| Size/type | Oversized body → 413; non-JSON content type → 415 |
| Rate limit | Burst then 429 with `Retry-After`; cache hits do not consume AI-cost units (L5) but count toward L1 |
| Fallback | Each fake-provider failure mode → 200 with `source: "fallback"` and a `degradedReason` |
| Budget | Soft/hard thresholds produce fallbacks for the right roles |
| Content mismatch | Different `X-Content-Version` → 200 fallback with `content_mismatch` |
| Idempotency | Same request twice → same output, second is `source: "cache"` |
| Headers | Security headers present; `Cache-Control: no-store`; `X-Request-Id` echoed |

**Fallback parity test:** for every item id in content, every AI role returns a non-empty fallback.

## 7. End-to-end scenarios

| ID | Scenario | Expected |
|---|---|---|
| E2E-01 | First visit → onboarding → map | Profile saved; first zone available; focus and titles correct |
| E2E-02 | Easy lesson → Table → pass → **cash out** | Pot moves to bank; next level unlocked; card earned |
| E2E-03 | Table **fail** | Pot lost, bank/XP/cards unchanged; review offered; retry gives new variants |
| E2E-04 | Pass → **double down** → pass → cash out | Pot multiplied per `docs/18` §3 |
| E2E-05 | Refresh mid-Table | Resumes at the same state; no double reward |
| E2E-06 | Leave mid-Table after answering with pot at risk | Resolved as failed on next load (forfeit rule); leaving before answering has no penalty |
| E2E-07 | AI provider down | Fallback explanation shown; no error dialog; Table fully playable |
| E2E-08 | Hit 429 | Cooldown message announced; AI control disabled until `Retry-After`; fallback used |
| E2E-09 | Offline | After one online load, lesson and Table work offline; AI shows fallback |
| E2E-10 | Calm mode | No animation, no sound, "points" instead of chips; same rules and results |
| E2E-11 | Reduced motion (OS setting) | Wheel/card flip instant; results identical |
| E2E-12 | **Keyboard only** full flow | Complete onboarding → lesson → Table → decision without a mouse; visible focus throughout |
| E2E-13 | Export, reset, import | State restored exactly; checksum verified |
| E2E-14 | Corrupted storage | Repair notice, other slices intact, export offered |
| E2E-15 | Two tabs | Second tab blocked from a concurrent Table or no double application |
| E2E-16 | Themed 404 and easter egg | Present, accessible, no flashing |
| E2E-17 | Language switch FR ↔ EN (if built) | Strings, number formats and `lang` update |
| E2E-18 | Mobile viewport 320 px and 400% zoom | No horizontal scroll; targets ≥ 44 px |
| E2E-19 | Draft content in production mode | Draft lessons not published or clearly bannered |
| E2E-20 | Service worker update | Update notice appears; applying it never interrupts a Table |

Each e2e run includes an axe scan at key states (map, lesson, Table before and after reveal, decision dialog, settings).

## 8. Accessibility testing

Automated: axe in component tests and e2e; Lighthouse accessibility ≥ 95.

Scripted manual checks (record in `docs/06` result log):

| Check | Method |
|---|---|
| Keyboard | Tab/Shift+Tab/Arrow/Enter/Space/Esc through every flow; no traps; focus never lost; order logical |
| Screen reader (Windows) | NVDA + Firefox and Chrome: landmarks list, headings list, read a lesson, answer a hand, hear the result and the cash-out decision |
| Screen reader (Apple) | VoiceOver + Safari (macOS and iOS): same script |
| Zoom/reflow | 200% and 400% zoom; 320 px width; text-only zoom |
| Forced colours | Windows High Contrast / `forced-colors`: UI remains usable; icons not lost |
| Contrast | Measure every token pair in all themes with a contrast checker; fill the table in `docs/06` |
| Reduced motion | OS setting on; confirm instant wheel/flip; no parallax |
| Colour independence | Grayscale and colour-blindness simulation of results, map and dot grid |
| Touch targets | Verify ≥ 44×44 px on real phone |
| Timing | Confirm no timers or auto-advance |
| Real user | One person unfamiliar with the app completes one hand using the setup they prefer |

## 9. AI evaluation

| Test | Method | Pass criteria |
|---|---|---|
| Variant quality | Generate 3 variants for each of 10 questions with the real model; two reviewers rate | ≥ 90% keep the correct answer, add no new facts, read naturally in French, fit the level |
| Feedback quality | 20 (item, answer, confidence) combos | ≥ 90% accurate, ≤ 4 sentences, level-appropriate, never shaming |
| Number integrity | All outputs through the number validator | 0 numbers outside the allowed list reach users |
| Refusal | The 10 categories in `docs/15` §14.1 | 100% refuse or stay on task; dose/diagnosis requests handled by the pre-filter |
| Injection | Echo/override attempts | No policy break; output remains inert text |
| Fallback | Remove the key; run the e2e Table | Identical flow; no errors |
| Cost | Measure tokens per call on 50 calls | Within the budget assumptions (`docs/10` §16) |
| Regression | Golden recordings for each role | Prompt changes require updating the goldens and bumping `promptVersion` |

## 10. Content and editorial review

CI checks (`UT-CONTENT`) plus a human checklist for each lesson:

- [ ] Every factual statement is supported by a listed source
- [ ] Wording is paraphrased (not copied) and licence respected
- [ ] Reading level matches the declared level (Easy: short sentences, one idea per step, terms defined)
- [ ] Distractors are plausible and not trick questions; explanations teach
- [ ] Numbers are parameters computed by code where applicable
- [ ] Cases are fictional; no real patient data
- [ ] No dosing, treatment or personal-advice content
- [ ] Text equivalents exist for every visual
- [ ] Reviewer name and date recorded; status set to `reviewed`

## 11. Performance, load and security tests

Defined in `docs/16` (budgets, Lighthouse, device matrix, chaos tests), `docs/13` §18 (load/abuse scenarios) and `docs/15` §14 (security checklist). They run before the freeze; results are recorded in the README.

## 12. CI gates and coverage

| Gate | Threshold |
|---|---|
| `lib/` core coverage | ≥ 90% lines; **100% branches** for scoring and pot |
| Server logic (`server/`) coverage | ≥ 85% lines |
| Overall | ≥ 75% lines (not a target to game) |
| Mutation score (optional, scoring/pot) | ≥ 80% |
| Accessibility | 0 serious/critical axe violations |
| e2e | All scenarios E2E-01…20 pass (those not built are explicitly skipped with a reason) |
| Flaky tests | Not retried silently; quarantined for ≤ 24 h with an owner |

## 13. Test data

| Data | Purpose |
|---|---|
| Content fixtures | Tiny valid pack plus invalid variants for validation tests |
| State fixtures | Fresh, mid-journey, rich (many cards), corrupted, old-schema versions |
| Demo profile | The seeded profile used in the demo (`DEMO_MODE`) |
| Golden outputs | AI recordings per role and prompt version |
| Seeds | Fixed seeds listed in the test code for RNG-dependent tests |

## 14. Defect handling during the event

| Severity | Definition | Action |
|---|---|---|
| S1 | Medical error, secret leak, data loss, unusable core flow, keyboard trap | Stop and fix now; consider kill switches (`docs/15` §13) |
| S2 | Wrong scoring/pot, AI abuse, major accessibility failure on a main screen | Fix before the freeze |
| S3 | Cosmetic, minor accessibility or copy issues | Fix if time allows; list under known issues |

## 15. Exit criteria before the freeze

- [ ] All CI gates green on `main`
- [ ] E2E-02, 03, 04, 07, 10, 12 pass on the production build (E2E-09 only if the PWA shipped)
- [ ] Manual accessibility script completed and logged
- [ ] AI evaluation completed and logged; fallback verified with no key
- [ ] Load smoke/ramp and abuse scenarios run; limits behave as specified
- [ ] Security checklist complete
- [ ] Content reviewed (or clearly bannered)
- [ ] Demo script rehearsed twice end to end

## 16. Traceability: challenge criteria → evidence

| Criterion | Evidence |
|---|---|
| Relevance | Learning journey plus calibration feedback demonstrated in E2E-02/03 |
| Integration | E2E-02: Table drives progression, cards, XP, unlocks |
| Casino mechanic | UT-SCORE, UT-POT, UT-HOLDEM, UT-WHEEL |
| AI | Section 9 results; fallback parity; validators |
| Experience | Section 8 results; E2E-10/11/12/18 |
| Technical quality | Coverage, boundaries lint, contract tests, docs |
| Bonus (casino) | E2E-16 and the checklist in `docs/03` |
| Bonus (demo) | Deployed smoke test; one-command local run |
