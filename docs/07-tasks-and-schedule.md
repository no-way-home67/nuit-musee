# 07 — Tasks and schedule

> **Current backlog:** the ordered tasks, schedule and cut lines are in `docs/22-implementation-plan.md` (including the D5 task changes). This file is kept for the role definitions and the original backlog IDs.

Priorities: **M** = must, **S** = should, **C** = could, **B** = bonus. Owners are roles; merge roles if the team is small, but keep the **Content** owner separate (it is the slowest job).

## Roles

| Role | Owns |
|---|---|
| **Content** | Lessons, questions, claims, cards, sources, medical accuracy |
| **Engine** | `lib/` logic: scoring, pot, mastery, population, content loader, tests |
| **Front** | Screens, components, accessibility, calm mode |
| **AI/Back** | `/api/ai/*`, prompts, validators, fallback, caching |
| **Polish** | 404, easter eggs, sounds, README, deployment, demo |

## Step 0 — before coding (about 1.5-2 h)

| ID | Task | Owner | Done when |
|---|---|---|---|
| T0.1 | Confirm main-project question with event rules | All | Written decision in `CLAUDE.md` open items |
| T0.2 | Lock decisions (name, first module, metaphor, language, scope) | All | Listed in `docs/01-project-brief.md` |
| T0.3 | Assign roles | All | Names in README |
| T0.4 | Choose stack, create repo, **deploy skeleton** | Polish/Front | Public URL shows "hello" |
| T0.5 | Finalise content schema (`docs/04`) and add zod types | Engine + Content | Example lesson validates |
| T0.6 | Collect and log sources (licences noted) | Content | `sources.json` has entries |
| T0.7 | Wireframe 5 key screens | Front | Images/links in `docs/` |
| T0.8 | Test one LLM call from a server route | AI/Back | Returns text |
| T0.9 | Draft the 3-minute demo story (`docs/08`) | All | Agreed |

## Backlog

### Engine (`lib/`)
| ID | Task | Pri | Depends |
|---|---|---|---|
| E1 | `scoring.ts`: payout from confidence, mercy factor, with tests | M | — |
| E2 | `pot.ts`: bank/pot, cash out, double down, fail, refill, with tests | M | E1 |
| E3 | `mastery.ts`: EMA mastery, next-item selection, due-ness, with tests | S | — |
| E4 | `population.ts`: natural frequencies / PPV, with tests | S | — |
| E5 | `content.ts`: load + validate packs, id cross-checks | M | T0.5 |
| E6 | Progress store (localStorage, try/catch, versioned) | M | — |
| E7 | XP, ranks, badges | S | E6 |
| E8 | Calibration stats (Brier, reliability bins) | S | E1 |
| E9 | Hold'em stage logic | C | E1 |

### Content
| ID | Task | Pri |
|---|---|---|
| C1 | Immunity module metadata + Easy lesson + table (4-5 hands) | M |
| C2 | Immunity Intermediate lesson + table (incl. 3-4 Bluff claims) | M |
| C3 | Immunity Advanced lesson + boss round (incl. herd immunity numbers from sources) | M |
| C4 | Concept cards for each lesson (3+) | M |
| C5 | Path 2 "Comprendre sa santé", Easy lesson (test results) + Population item | S |
| C6 | One Hold'em case (fictional, textbook-level) | C |
| C7 | Locked-zone titles/descriptions for the map (6-10) | M |
| C8 | Medical review pass on C1-C4 | M |
| C9 | Pre-written feedback/explanations for the AI fallback | M |

### Front
| ID | Task | Pri | Depends |
|---|---|---|---|
| F1 | Layout, theme tokens (light/dark), base components, skip link | M | T0.4 |
| F2 | Onboarding (profile, accessibility prefs) | M | E6 |
| F3 | Journey map: list view first, then atlas | M | E5 |
| F4 | Lesson player (steps, reading toggle, text equivalents) | M | E5 |
| F5 | **Table** screen: question, answer, confidence bet, reveal, live region | M | E1, E5 |
| F6 | Debrief: score, calibration note, cash out / double down | M | E2 |
| F7 | Card Flip and Bluff tables | S | F5 |
| F8 | Collection/glossary | S | E5 |
| F9 | Profile (chips, rank, XP, calibration chart with text alternative) | S | E7, E8 |
| F10 | Settings + calm mode | M | F1 |
| F11 | Hold'em table | C | E9 |
| F12 | Lucky Review wheel (+ reduced-motion path) | C | E3 |
| F13 | Population Deck visual + text equivalent | S | E4 |

### AI/Back
| ID | Task | Pri | Depends |
|---|---|---|---|
| A1 | `/api/ai/feedback` with validator + fallback | M | T0.8 |
| A2 | `/api/ai/variant` with validator (numbers/answer preserved) + fallback | M | A1 |
| A3 | Refusal pre-filter and safety rules | M | A1 |
| A4 | Caching and rate limiting | S | A1 |
| A5 | `/api/ai/calibration` | S | E8 |
| A6 | Bluff persona (Dr. Croupier) | S | F7 |
| A7 | Explain-differently | S | F4 |
| A8 | Buy-in placement | C | E3 |
| A9 | Quick evaluation + results in README | S | A2 |

### Polish
| ID | Task | Pri |
|---|---|---|
| P1 | Themed 404 | B |
| P2 | Easter egg ("jackpot" / Konami) | B |
| P3 | "All in" button copy, loading lines | B |
| P4 | House-edge page | B |
| P5 | Sounds with mute (off by default) | B |
| P6 | Avatars (Dr. Croupier), card backs | B |
| P7 | README: run instructions, features, AI notes, accessibility results, sources | M |
| P8 | Seed/demo data and a "demo profile" shortcut | S |
| P9 | Offline fallback test (no API key) | M |

### Platform and infrastructure (see `docs/10`–`16`)
| ID | Task | Pri | Depends |
|---|---|---|---|
| I1 | Session token mint/verify with dual-key rotation (`docs/12` §3) | M | T0.8 |
| I2 | Middleware: security headers, origin/Fetch-Metadata check, L1 limiter | M | I3 |
| I3 | Token-bucket store (Redis adapter + in-memory adapter) with tests | M | — |
| I4 | Response cache + singleflight + TTL jitter | S | I3 |
| I5 | Budget guard with role priorities and soft/hard thresholds | S | I3 |
| I6 | Circuit breaker + bulkhead around the LLM adapter | S | A1 |
| I7 | Config validation at boot (fail fast) | M | — |
| I8 | Structured logger with redaction and the event catalogue | S | — |
| I9 | `/health` and `/health/ready` endpoints | M | — |
| I10 | CI pipeline stages 1–14 (`docs/14` §4) | M | T0.4 |
| I11 | Production deployment, env vars, domain, region | M | T0.4 |
| I12 | Redis provisioning (per environment) | S | — |
| I13 | Service worker / PWA with update flow and kill switch | S | F4 |
| I14 | Diagnostics panel in Settings | C | F10 |
| I15 | Cache warm-up task for the demo module | M | A1, C1–C3 |
| I16 | Load and abuse scenarios run and recorded | S | I2–I6 |
| I17 | Uptime check, dashboard, alert channel | S | I8 |
| I18 | Privacy notice page (`docs/15` §10) | M | — |
| I19 | CSP in report-only, then enforced | S | I2 |

## Accessibility tasks (attached to every Front task, plus)

| ID | Task | Pri |
|---|---|---|
| X1 | Keyboard-only run-through of the core flow | M |
| X2 | Screen-reader pass (NVDA/VoiceOver) | M |
| X3 | axe + Lighthouse, fix serious issues | M |
| X4 | 200% zoom / 320 px check | M |
| X5 | Reduced-motion check | M |

## Night schedule (adjust to the real event length)

| Block | Focus | Exit check |
|---|---|---|
| **H0-2** | Step 0, repo + deployed skeleton, schema, sources, wireframes | URL live; example lesson validates |
| **H2-6** | E1, E2, E5, E6; F1-F5; C1-C2 in parallel; A1 started | A learner can read Easy lesson, play a table, see chips |
| **H6-9** | F6, F10; A1-A3; C3-C4, C9; E3/E4 if time | Cash out / double down works; AI feedback + fallback work |
| **H9-11** | S items: Bluff, cards, collection; X1-X5; P1-P3, P7 | Accessibility checks pass; README drafted |
| **Last 1-2 h** | Test with 1-2 people, rehearse demo, bug fixes only, final deploy | Demo run twice start to finish |

**Rule:** freeze features two hours before the end. After the freeze: bug fixes, accessibility fixes, README, demo rehearsal only.

## Minimum viable demo (if time runs short)

1. Onboarding → map (list view).
2. Immunity Easy lesson → Confidence Table with chip betting → debrief → cash out / double down.
3. AI feedback with fallback.
4. Calm mode + keyboard demo.
5. Themed 404.

## Definition of done (any task)

- Works in the deployed build
- Keyboard-accessible, text equivalents present
- Logic covered by unit tests where applicable
- No secrets in the repo
- Content has a source and a review status
