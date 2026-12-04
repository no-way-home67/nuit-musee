# MuséOdds Implementation Plan

> **For agentic workers and teammates:** execute task by task, in dependency order. Steps use checkbox syntax (`- [ ]`) so progress is visible. Write tests first (TDD), commit after every task, and never skip the acceptance check. This plan is **markdown only by request**: it names exact files, commands, assertions and expected numbers, and points to the design docs for formulas and schemas instead of embedding code.

**Goal:** Ship a deployed, accessible, French-first **museum of humanity's successes 2006–2046 with a fully built medical wing**, whose exhibits end in a casino-style "Table" (confidence chips, cash out or double down), with a grounded AI guide (Mémo) that always falls back to pre-written content.

**Architecture:** Next.js (App Router, TypeScript strict) client-heavy app. The whole game engine is pure functions in `lib/`, state persists in one versioned localStorage document, content is schema-validated JSON, and a thin server layer proxies the LLM behind token-bucket limits, budgets, cache and a circuit breaker. Details: `docs/10`–`18`.

**Tech Stack:** Next.js, React, TypeScript (strict), Tailwind, Zustand, zod, Vitest + fast-check, Testing Library + axe, Playwright, Upstash Redis (optional), a pluggable LLM provider.

**Source documents:** product `docs/00`–`09`; technical `docs/10`–`21`. Where this plan says "per docs/18 §N", the formula and test vectors there are authoritative.

**Defaults assumed (change only through a decision recorded in `CLAUDE.md`):** Next.js stack, French UI first, 5 hands per Table, pass mark 70%, Upstash Redis if available else in-memory limits, hosting in a Paris/Frankfurt region, PWA offline as a "should".

**Decision D1 — what "double down" means (recorded after plan review):** double down is a **challenge attempt** on the next level's table. The learner may play it without having read that lesson, with the pot at risk; passing unlocks the level exactly as a normal pass would, and the lesson stays available for later. The map's "challenge this level" button plays the same table with **no** pot at risk. (Matches `docs/18` §11 and `docs/03`.)

**Decision D2 — AI pipeline order (recorded after plan review):** `docs/13` is authoritative: validate → verify token → L1 request limiter (middleware) → **cache lookup** → on a miss only: AI-cost limiter → budget → singleflight → breaker → bulkhead → provider → validate output → cache set. Cache hits therefore never consume AI-cost units. `docs/10` §6.2 and `docs/12` §4 were aligned to this order.

**Decision D3 — where shared types live:** plain TypeScript types shared by the engine and the store (levels, hand results, table results, wallet, run, root state) live in `lib/types.ts` (type-only, no imports); the zod schemas in `store/schema.ts` must stay assignable to them.

**Decision D4 — museum re-scope (2026-12-03):** the main project is the Nuit de l'Info museum subject; read `docs/23-museum-rescope.md`. Internal names and routes stay as written in this plan ("lesson" = exhibit, "module" = room, "path" = wing); UI labels use the museum vocabulary. This table lists every task that changes or is added:

| Task | Change |
|---|---|
| 2.1 | Schema gains `year` (2006–2046), `realness` (`real`/`imagined`), `wingId`, `blurb` (≤ 160 characters) and `fictionNote`. Validator rules: `year` ≤ 2026 ⇒ real with at least one source; `year` ≥ 2027 ⇒ imagined with a non-empty `fictionNote`; a year outside 2006–2046 is rejected; imagined exhibits containing forbidden phrases (`docs/23` §8) are rejected. Add one invalid fixture per rule to the tests |
| 2.2 | The Easy exhibit of room R1 (immunity) gets `year`, `realness: real`, `wingId: sante` and `blurb` |
| 2.3 | Content scope per `docs/23` §7: R1 Intermediate and Advanced exhibits; R2 one exhibit (reading test results); R3 two imagined exhibits with claims for « Réel ou imaginé ? »; five locked wing stubs replace the locked-zone stubs. Total 6 exhibits |
| 4.5 | Adds `FictionBadge` (fixed text "Futur imaginé — œuvre de fiction", written by humans, shown on every imagined exhibit, Table hand and card, repeated in the text equivalent, unaffected by calm mode and reading level); tests: present for imagined, absent for real |
| 5.1 | `/map` is the museum floor plan: wings with status, list view first; the module page is the room page |
| 5.4 | The atlas SVG becomes the floor-plan SVG (still an enhancement over the list) |
| **5.5 (new)** | Timeline view, defined below; "should", Front track at hours 10–11 |
| 7.5 | Prompt persona is **Mémo**; the validator rejects text that presents an imagined exhibit as real; the fiction label is appended by the UI, never by the model; add imagined-exhibit cases to the fake-provider modes |
| 8.1 | « Réel ou imaginé ? » is the **first** "should" item: claims tagged real/imagined with the explanation (source for real, fiction note for imagined) |
| 8.2 | Collection is "Ma collection" with filters by wing and by real/imagined |
| 9.1 | Themed 404 as a closed gallery ("Salle fermée — vous avez couché"); add the "boutique du musée" (spend chips on card backs) as a bonus item |
| 10.6 | README and demo open at the museum entrance and timeline; list the museum bonus points |
| Schedule | The Content track gains about one hour; if behind, cut R3 to one exhibit first, then R2, before touching R1 |

**Decision D5 — adopt the team's monorepo and stack (2026-12-03):** the repository `no-way-home67/nuit-musee` already holds a Next.js web app, a NestJS API and a Prisma/PostgreSQL schema. Read `docs/24-stack-reconciliation.md`; where it conflicts with the tasks below, it wins. In short: workspaces monorepo (`apps/web`, `apps/api`, `packages/engine`, `packages/content`), curated content as reviewed JSON seeded into Postgres and exported as a web snapshot, learner state still in the browser, AI and rate limiting implemented as Nest modules, CORS allowlist, `docker compose up` for the demo.

**Path mapping (apply to every task in this plan):** `lib/…` → `packages/engine/src/…`; `store/`, `hooks/`, `adapters/`, `components/`, `i18n/`, `styles/`, `app/` (pages) → `apps/web/src/…`; `content/…` → `packages/content/…`; `server/…` and `app/api/v1/…` → `apps/api/src/<module>/…`; engine tests `tests/unit/<name>.test.ts` → `packages/engine/test/<name>.test.ts`; web tests → `apps/web/tests/…`; API tests → `apps/api/src/**/<name>.spec.ts` (Jest) and `apps/api/test/*.e2e-spec.ts`. Wherever a task says "route handler", read "Nest controller"; the AI pipeline order of Decision D2 is implemented **inside `AiPipelineService`** (guards run before pipes in Nest, `docs/24` §9.1).

**Commands:** root scripts delegate to workspaces (`lint`, `typecheck`, `build`, `test`, `test:ci`, plus `content:validate`, `content:snapshot`, `db:migrate`, `db:seed`, `e2e`, `dev`). Run a single file with, for example, `npm run test --workspace packages/engine -- test/scoring.test.ts` (Vitest) or `npm run test --workspace api -- <pattern>` (Jest).

| Task | Change under D5 |
|---|---|
| 0.1 | The repository already exists: protect `main`, add the docs folder by pull request, record the decisions; do not create a new repository |
| 0.2 | Replace "generate the project" with **adopt the existing monorepo**: add the root `package.json` with workspaces and delegating scripts; after the API author agrees, delete the per-app lockfiles and create one root lockfile; add `packages/engine` and `packages/content` skeletons; add Vitest to web, engine and content (keep Jest in api); import-boundary lint per `docs/24` §13; `.env.example` for web and api |
| 0.3 | CI jobs per `docs/24` §12 (api job with a Postgres service, prisma drift check, snapshot freshness, e2e against the compose stack); deploy web and API; provision Postgres and Redis; record both URLs |
| **0.4 (new)** | Compose stack (db, redis, api, web) per `docs/24` §11.3: write the compose file and per-app Dockerfiles; `docker compose up` yields a seeded, healthy museum with AI in fake/fallback mode; document it in the README. Acceptance: a fresh clone runs with one command and no API key |
| 1.x | All engine tasks target `packages/engine` (types in `packages/engine/src/types.ts`); behaviour and test vectors unchanged |
| 2.1 | Schemas, validator and `content:snapshot` live in `packages/content`; the validator also checks seed-ready data (ids, fiction rules, sources) |
| 2.2–2.3 | Content authored as JSON in `packages/content/data/` |
| **2.5 (new)** | Extend the Prisma schema and create the three migrations (expand, backfill, constrain) with the raw-SQL CHECK constraints from `docs/24` §7; tests: migrate from empty, no drift, each CHECK rejects its bad row |
| **2.6 (new)** | Idempotent seed script and snapshot export with the freshness check (`docs/24` §6–7.5); tests: seed twice = same rows, invalid content aborts, proposals untouched, production requires `ALLOW_SEED` |
| **2.7 (new)** | Museum read endpoints (`/wings`, `/rooms`, `/exhibits` with cursor pagination and limits, `/timeline`, `/tours`, `/content/version`) built on the existing controllers under the `/api/v1` prefix, with ETag and cache headers; tests per `docs/24` §15 |
| 3.x | Store stays in `apps/web/src/store`; `applyTableResult` lives in `packages/engine/src/applyResult.ts` |
| 4.x–6.x, 8.x, 9.x | Web paths under `apps/web/src/…` |
| 5.1 / 5.5 | Map, rooms and timeline read live data from the API with a 3 s timeout, then fall back to `snapshot.json` |
| 7.1–7.9 | Implemented as Nest modules (`docs/24` §9) with Jest and supertest; behaviours and assertions unchanged; the fake LLM provider is selected by `LLM_PROVIDER=fake`; CORS allowlist and origin guard replace "same-origin only" (7.3 tests: allowed origin passes preflight, unknown origin rejected, missing `CORS_ORIGIN` fails startup in production) |
| **7.10 (new, could)** | `POST /proposals` per `docs/24` §8.3 (validation, honeypot, rate limit, `PENDING`, never public); tests listed in `docs/24` §15 |
| 10.4 | Also verify CORS, DB roles, proposal abuse cases and error leakage |
| 10.5 | Warm-up script in `apps/api/scripts`; also run the Postgres-down scenario (museum endpoints 503, web serves the snapshot, Tables and AI unaffected) |

**Schedule impact:** Tasks 0.4, 2.5, 2.6 and 2.7 add roughly three person-hours; give them to the Server/AI and Platform tracks. If behind, apply cut line 7 (below) before cutting content.

---

## 0. How to use this plan

### 0.1 Tracks (parallel work streams)

| Track | Owner role | Phases |
|---|---|---|
| **A — Engine and state** | Engine | 1, 3 |
| **B — Content** | Content | 2 |
| **C — Front end** | Front | 4, 5, 6, 8, 9 |
| **D — Server and AI** | AI/Back | 7 |
| **E — Platform and QA** | Polish | 0, 10 and CI throughout |

With fewer people, merge tracks but **keep Content separate**: it is the slowest job.

### 0.2 Dependency overview

```mermaid
flowchart LR
  P0[Phase 0<br/>Foundations] --> P1[Phase 1<br/>Engine core]
  P0 --> P2[Phase 2<br/>Content]
  P0 --> P4[Phase 4<br/>UI foundation]
  P0 --> P7[Phase 7<br/>Server + AI]
  P1 --> P3[Phase 3<br/>State]
  P3 -.->|3.1 and 3.3a first| P4
  P2 --> P5[Phase 5<br/>Journey]
  P3 --> P5
  P4 --> P5
  P1 --> P6[Phase 6<br/>The Table]
  P3 --> P6
  P4 --> P6
  P5 --> P6
  P6 --> P8[Phase 8<br/>Should/could]
  P7 --> P6b[Task 7.7<br/>AI wired into Table]
  P6 --> P6b
  P6 --> P9[Phase 9<br/>Polish + bonus]
  P8 --> P10[Phase 10<br/>Hardening + release]
  P9 --> P10
  P6b --> P10
```

### 0.3 Milestones and exit criteria

| Milestone | When (event hours) | Exit criteria (all must be true) |
|---|---|---|
| **M0 Skeleton live** | H2 | Public URL shows the landing page; CI green; preview deploys work |
| **M1 Core engine green** | H7 | Tasks 1.1–1.7 and 1.9 pass with 100% branch coverage on scoring and pot; their `docs/18` vectors reproduced (1.8, 1.10, 1.11 follow later with their own acceptance) |
| **M2 Lesson playable** | H8 | Onboarding → map → Easy lesson works by keyboard, content validated |
| **M3 Table loop complete** | H10 | A full Table: answer, bet, reveal, summary, cash out or double down, rewards persisted, refresh-safe; the walking-skeleton e2e (Task 6.6) is green in CI |
| **M4 AI with fallback** | H10 | Feedback and variants via the API; with the key removed the flow is identical |
| **M5 Accessibility pass** | H11 | Manual script run and logged; axe clean on core screens |
| **M6 Release candidate** | H12 | E2E-02, 03, 04, 07, 10, 12 pass on production (E2E-09 too if the PWA shipped); README done; tag `v1.0-submission` |

These times match the schedule at the end of this plan. The schedule has **little slack**: hold a checkpoint at H6 and apply cut lines early if M1 or M2 is late.

### 0.4 Cut lines (drop in this order if behind)

1. English translation (and the optional hardcore mode, which is not scheduled).
2. Sounds, house-edge page, extra easter eggs.
3. Lucky Review wheel, Hold'em, Population Deck visual.
4. Service worker / PWA (E2E-09 then reduces to checking the AI-offline fallback).
5. Bluff table, placement buy-in, calibration coach, explain-differently.
6. The Advanced lesson, its boss round and the Hold'em case. **Keep Easy and Intermediate** so double down always has a next table. Emergency only: if Intermediate cannot be finished, configure double down to play a second set of Easy variants as a "bonus round" and say so in the README.
7. Live Postgres-backed museum endpoints and the proposals endpoint (Tasks 2.7 and 7.10): the web reads `snapshot.json` only; the API still serves session, AI and report.

**Never cut:** Table loop with cash out/double down (it needs at least two levels, see cut line 6), accessibility basics, calm mode, AI fallback, medical disclaimers, privacy notice, the report-error action, deployed URL.

### 0.5 Working conventions

- Branches: `feat/<phase>-<topic>`; short-lived; PR into `main` with required checks (`docs/14` §4).
- Commits: imperative, prefixed `feat:`, `fix:`, `test:`, `docs:`, `chore:`; one logical change each.
- Test commands (created in Task 0.2): `npm run test -- <path>`, `npm run test:ci`, `npm run lint`, `npm run typecheck`, `npm run content:validate`, `npm run build`, `npm run e2e`.
- Any change to scoring, pot, limits or schemas updates `docs/18`, `docs/13`, `docs/11` or `docs/04` in the same PR.
- Checkpoint sync every 2 hours: update the milestone table, decide cut lines.

### 0.6 Interface contract (names used by every later task)

Defined once here so later tasks cannot drift. Signatures are described in prose; implementations follow `docs/18`.

| Module (file) | Exported names | Meaning |
|---|---|---|
| `lib/numeric.ts` | `roundHalfAway(x)`, `clamp(x,lo,hi)`, `assertFinite(x)` | Rounding and guards (docs/18 §0) |
| `lib/rng.ts` | `createRng(seed)` returning `next()` in [0,1); `seedFromCrypto()` | Seeded generator |
| `lib/clock.ts` | `Clock` type with `now()`; `systemClock`; `createFakeClock(start)` | Time port |
| `lib/scoring.ts` | `confidencePayout(confidence, correct, stake, mercy)`; `LEVEL_CONFIG` (stake and mercy per level); `EASY_CONFIDENCE` (low .6, medium .8, allIn .95) | Per-hand chips |
| `lib/pass.ts` | `tablePassed(correct, total, passPercent)` | Integer pass rule |
| `lib/pot.ts` | `potReduce(wallet, event)` where wallet is `{bank, pot}` plus the run, and events are `TABLE_PASSED`, `TABLE_FAILED`, `CASH_OUT`, `DOUBLE_DOWN`, `SESSION_START`; `TABLE_MULTIPLIER` per level; `repeatClearNet(net)` (halves a positive net only) | Bank and pot (wallet only) |
| `lib/applyResult.ts` | `applyTableResult(root, result)`: composes pot, XP, mastery, calibration, progress, cards and unlocks in one call; idempotent on `tableAttemptId` (created in Task 3.4) | Rewards |
| `lib/tableMachine.ts` | `initialTableState(table, options)`, `tableReduce(state, event)`, `resolvePendingForfeit(session, run)` (created in Task 6.1) | Table session state machine |
| `lib/types.ts` | `Level`, `HandResult`, `TableResult`, `WalletState`, `RunState`, `SkillState`, `CalibrationState`, `RootState` (plain types, created in Task 1.1, mirrored by `store/schema.ts`) | Shared types (Decision D3) |
| `lib/mastery.ts` | `updateSkill(skill, correct, now)`, `dueScore(skill, now)`, `initialSkill()` | Mastery, stability, due-ness |
| `lib/selection.ts` | `selectItems(candidates, skills, now, rng, count, options)` | ε-greedy next items |
| `lib/calibration.ts` | `emptyCalibration()`, `recordCalibration(cal, confidence, correct, group)`, `brier(cal)`, `ece(cal)`, `overconfidence(cal)`, `coachClass(cal)` | Calibration stats |
| `lib/population.ts` | `naturalFrequencies({population, prevalence, sensitivity, falsePositiveRate})` returning counts and ppv/npv | Base-rate maths |
| `lib/risk.ts` | `riskMeasures(baselineRisk, treatedRisk)` (RRR, ARR, NNT); `herdCoverage(reproductionNumber, effectiveness)` | Risk numbers |
| `lib/progression.ts` | `xpForEvent(event, firstTime)`, `rankForXp(xp)`, `streakAfter(streak, today, pauseAvailable)`, `levelUnlocked(...)` | XP, ranks, unlocks |
| `lib/placement.ts` | `placementStart()`, `placementStep(state, item, correct)`, `placementResult(state)` | Buy-in |
| `lib/holdem.ts` | `holdemPayout(stage, correct, stake)`, `validateCase(case)` | Staged clues |
| `lib/wheel.ts` | `wheelWeights(topics)`, `wheelPick(weights, rng)` | Lucky Review |
| `store/migrations.ts` | `CURRENT_SCHEMA_VERSION`, `migrate(raw)` | Persisted state upgrades |
| `store/persistence.ts` | `loadState()`, `saveStateDebounced()`, `flushState()`, `exportState()`, `importState(file)` | Storage adapter |
| `hooks/useTableSession.ts` | `useTableSession(tableId)` | Table controller |
| `adapters/ai-client.ts` | `AiClient` with `feedback`, `variant`, `calibration`, `explain`, `bluff`; `fallbackBank` | Browser AI client |
| `server/*` | `verifySession`, `mintSession`, `tokenBucket`, `budgetGuard`, `circuitBreaker`, `bulkhead`, `responseCache`, `singleflight`, `validateOutput`, `medicalAdviceFilter`, `buildPrompt` | Server building blocks |

---

## Phase 0 — Foundations (Track E, H0–2)

### Task 0.1: Decision gate and repository

**Files:** modify `CLAUDE.md` (open items), `README.md` (team section).

- [ ] **Step 1:** Resolve the four open questions with the team: main project vs add-on, medical reviewer, stack (default Next.js), LLM provider/model. Write each decision under "Open items" in `CLAUDE.md` with the date.
- [ ] **Step 2:** Create the git repository on the team's host; push the existing docs; protect `main` (required checks, no force-push, review required for `content/` and `server/`).
- [ ] **Step 3:** Add `.gitignore` entries for `.env*`, build output, dependencies, coverage and editor files.
- [ ] **Step 4:** Commit: `docs: record project decisions and open repo`.
- **Acceptance:** all four decisions written; `main` protected; teammates have access.

### Task 0.2: Scaffold the app and tooling

**Files:** create the Next.js project in the repo root; create `.env.example`, `eslint` config with `jsx-a11y` rules as errors and import-boundary rules (`docs/10` §7), `tsconfig` (strict), `vitest` config, `playwright` config; modify `package.json` scripts.

- [ ] **Step 1:** Generate the project (TypeScript, App Router, Tailwind). Pin the Node version in `.nvmrc` (or equivalent).
- [ ] **Step 2:** Add dependencies: zod, zustand, `server-only`, a TypeScript script runner (for `scripts/*.ts`), Vitest, fast-check, Testing Library, an axe matcher, Playwright, Radix UI primitives (dialog, popover/tooltip, toast).
- [ ] **Step 3:** Add scripts `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:ci`, `content:validate`, `e2e`.
- [ ] **Step 4:** Create the empty folders from `docs/17` §2 (`lib`, `store`, `hooks`, `adapters`, `server`, `content`, `i18n`, `components`, `tests`) with a one-line README in each stating its responsibility.
- [ ] **Step 5:** Write `.env.example` listing every variable in `docs/14` §3 with placeholder values only (no real secrets).
- [ ] **Step 6:** Run `npm run lint && npm run typecheck && npm run test:ci && npm run build`. Expected: all pass (zero tests is allowed; the config must run without error).
- [ ] **Step 7:** Commit: `chore: scaffold app, tooling and folder boundaries`.
- **Acceptance:** all four commands succeed; a deliberate forbidden import (a `lib/` file importing React) makes lint fail, then remove it.

### Task 0.3: CI pipeline and first deployment (M0)

**Files:** create the CI workflow file (`.github/workflows/ci.yml` or the host's equivalent); modify `app/page.tsx` (minimal landing with `<h1>`, `lang="fr"`, skip link).

- [ ] **Step 1:** Implement CI stages 1–9 from `docs/14` §4 (install, lint, types, boundaries, content validation stub, unit tests, build, budget stub, security audit and secret scan), plus a build-output scan that fails if any server-only variable name appears in client files, and a step that installs the Playwright browsers for later e2e runs.
- [ ] **Step 2:** Connect the repo to the hosting platform; set region (Paris/Frankfurt); enable preview deployments; configure production from `main`. If previews are access-protected, create the automation bypass credential now and store it as a CI secret so e2e and Lighthouse can reach them.
- [ ] **Step 3:** Set required env vars for production (`NEXT_PUBLIC_APP_URL`, `ALLOWED_ORIGINS`); leave AI variables unset for now.
- [ ] **Step 4:** Push a branch; open a PR; confirm checks run and a preview URL appears.
- [ ] **Step 5:** Merge; confirm production shows the landing page over HTTPS.
- [ ] **Step 6:** Record the production URL in `README.md` and `CLAUDE.md` and commit.
- **Acceptance (M0):** public URL live; PR checks block a failing lint; preview per PR works.

---

## Phase 1 — Engine core (Track A, H1–5)

All Phase 1 tasks follow the same TDD loop: write tests from the cited `docs/18` vectors, run them and see them fail, implement the smallest correct code, run until green, commit. Tests live in `tests/unit/<name>.test.ts`. Run one file with `npm run test -- tests/unit/<name>.test.ts`.

### Task 1.1: Numeric helpers, RNG and clock

**Files:** create `lib/numeric.ts`, `lib/rng.ts`, `lib/clock.ts`, `lib/types.ts` (type-only shared types per Decision D3, verified by `npm run typecheck`); tests `tests/unit/numeric.test.ts`, `tests/unit/rng.test.ts`, `tests/unit/clock.test.ts`.

- [ ] **Step 1: Write failing tests.**
  - `roundHalfAway`: 2.5 → 3, −2.5 → −3, 0.4 → 0, 64.5 → 65, and −0.4 returns positive zero (assert with `Object.is(result, 0)`, because `−0` would fail an equality check against 0).
  - `clamp`: below, above, inside; `assertFinite` throws on `NaN`, `Infinity`, `-Infinity`.
  - `createRng`: same seed gives the same first 5 values; different seeds differ; every value in [0,1); 10 000 draws have mean within 0.02 of 0.5.
  - Fake clock: `now()` returns the start; advancing moves it; cannot be read from `Date`.
- [ ] **Step 2:** Run the three test files. Expected: FAIL (modules not found).
- [ ] **Step 3:** Implement the helpers (a small 32-bit seeded generator; `seedFromCrypto` uses the platform crypto source and is not used in tests).
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(lib): numeric helpers, seeded rng and clock port`.

### Task 1.2: Confidence scoring

**Files:** create `lib/scoring.ts`; test `tests/unit/scoring.test.ts`.

- [ ] **Step 1: Write failing tests** (per docs/18 §1).
  - Vectors with stake 10, mercy 1: confidence 0.5 → 0 and 0; 0.6 → +3.6 / −4.4; 0.8 → +8.4 / −15.6; 0.95 → +9.9 / −26.1; 1.0 → +10 / −30 (compare within 1e-9).
  - Mercy 0.5, wrong answers: 0.6 → −2.2; 0.8 → −7.8; 0.95 → −13.05; 1.0 → −15. Mercy 0.75: 0.6 → −3.3; 0.8 → −11.7; 0.95 → −19.575; 1.0 → −22.5.
  - Correct answers are never reduced by mercy.
  - Throws for confidence 0.49, 1.01, `NaN`; stake ≤ 0.
  - Bounds property (fast-check): payout is within `[−3·stake·mercy, stake]`.
  - Monotonic property: for correct, payout non-decreasing in confidence; for wrong, non-increasing.
  - Properness property (mercy 1): for true probability p in {0.55, 0.7, 0.8, 0.9}, the confidence that maximises expected payout over a 0.01 grid equals p (±0.01).
  - Optimal-with-mercy table: for mercy 0.5, p = 0.7 → best confidence within 0.01 of 0.824; mercy 0.75, p = 0.8 → 0.842.
  - Binary-guess bound: p = 0.5, mercy 0.5, best expected payout per unit stake within 0.005 of +0.083; mercy 0.75 → within 0.005 of +0.018.
  - `LEVEL_CONFIG` has easy (stake 5, mercy 0.5), intermediate (10, 0.75), advanced (20, 1.0); `EASY_CONFIDENCE` is 0.6, 0.8, 0.95.
- [ ] **Step 2:** Run `npm run test -- tests/unit/scoring.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `confidencePayout` exactly per docs/18 §1.2 (raw score against the 0.25 baseline, mercy applied only to negative results), plus the two config constants.
- [ ] **Step 4:** Run. Expected: PASS, with 100% branch coverage on the file (`npm run test:ci`).
- [ ] **Step 5:** Commit: `feat(lib): confidence scoring with mercy factor`.

### Task 1.3: Pass rule

**Files:** create `lib/pass.ts`; test `tests/unit/pass.test.ts`.

- [ ] **Step 1: Write failing tests** at 70%: hands/needed pairs 3/3, 4/3, 5/4, 6/5, 8/6, 10/7 (one below fails, exact passes); 0 correct fails; all correct passes; total below 3 throws; non-integer inputs throw.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement with integer arithmetic only (`correct × 100 ≥ total × passPercent`).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(lib): integer table pass rule`.

### Task 1.4: Pot and bank reducer (wallet only)

**Files:** create `lib/pot.ts`; test `tests/unit/pot.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/18 §3).
  - Worked example: Easy table net +18 passed → pot 18; double down; Intermediate net +25 passed with multiplier 1.5 → pot 65; cash out → bank increases by 65 and pot 0.
  - Failure: from pot 65, `TABLE_FAILED` → pot 0, bank unchanged.
  - Negative net: pot 10, net −25, passed → pot 0 (never negative).
  - Net +3 then cash out → bank +3.
  - Refill: `SESSION_START` with bank 2 and pot 0 → bank 50; with bank 2 and pot 2 (sum 4, below 5) → bank 50 and pot unchanged; with bank 3 and pot 2 (sum exactly 5) → unchanged; with bank 0 and pot 10 → unchanged; refill happens at most once per session.
  - Repeat-clear: `repeatClearNet(net)` halves a **positive** net only, rounded half away from zero (18 → 9, 7 → 4); a negative net is returned unchanged.
  - Failure isolation (wallet only): `TABLE_FAILED` never changes `bank`.
  - Property: over random event sequences, bank ≥ 0 and pot ≥ 0 always; chips only increase through table net, multiplier or refill.
  - (Idempotency by `tableAttemptId`, XP, cards and unlocks are tested in Task 3.4, where `applyTableResult` lives.)
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `potReduce`, `TABLE_MULTIPLIER` (intermediate 1.5, advanced 2, boss 3, first-in-run 1) and `repeatClearNet`.
- [ ] **Step 4:** Run. Expected: PASS with 100% branch coverage.
- [ ] **Step 5:** Commit: `feat(lib): pot and bank reducer`.

### Task 1.5: Mastery, stability and due-ness

**Files:** create `lib/mastery.ts`; test `tests/unit/mastery.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/18 §4.1–4.2).
  - From 0.5: five correct → 0.65, 0.755, 0.8285, 0.8800, 0.9160 (4 decimals); three wrong → 0.35, 0.245, 0.1715.
  - Value always within [0,1] (property).
  - Stability: correct doubles (cap 30), wrong halves (floor 0.5); starts at 1.
  - Due ratio: elapsed of 0.5, 1, 2, 3 stability-periods give due scores 0.25, 0.5, 1, 1; "due" is true from ratio 1.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `initialSkill`, `updateSkill` (α = 0.3) and `dueScore`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(lib): mastery ema and due-ness`.

### Task 1.6: Next-item selection

**Files:** create `lib/selection.ts`; test `tests/unit/selection.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/18 §4.3).
  - Items already in the current table are never returned; items with mastery above 0.9 answered correctly this session are excluded.
  - With ε = 0 the maximum-score item is always first; ties broken deterministically by the seeded RNG.
  - Same seed gives the same ordered selection; different seeds may differ only in the exploration branch.
  - Proximal band: when enough items have mastery in [0.3, 0.85] only those are used; otherwise it widens.
  - Statistical test: with ε = 0.1 over 5 000 draws, about 10% (±3 points) of first picks are not the top-score item.
  - Score formula check for one item: mastery 0.2, due 0.5, never seen → 0.5·0.8 + 0.3·0.5 + 0.15·1 = 0.70.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `selectItems` with options for ε and exclusions.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(lib): epsilon-greedy item selection`.

### Task 1.7: Calibration metrics

**Files:** create `lib/calibration.ts`; test `tests/unit/calibration.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/18 §6).
  - Worked example bins `(10, 0.60, 0.50)`, `(20, 0.80, 0.65)`, `(10, 0.95, 0.70)`: overconfidence 0.1625, ECE 0.1625, mean confidence 0.7875, accuracy 0.625.
  - Brier of a learner who always says 0.5 is 0.25; perfect confident-correct is 0.
  - Binning boundaries: 0.5 → bin 1, 0.6 → bin 2, 0.9 and 1.0 → bin 5.
  - `coachClass`: fewer than 10 answers → "too early"; |overconfidence| below 0.05 → well calibrated; 0.05–0.15 → slightly over; ≥ 0.15 → clearly over; mirrored negatives for under.
  - Counters stay consistent: total equals the sum of bin counts (property).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement counters-only calibration (no raw history) and the metric functions.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(lib): calibration metrics and coach classes`.

### Task 1.8: Population and risk maths

**Files:** create `lib/population.ts`, `lib/risk.ts`; tests `tests/unit/population.test.ts`, `tests/unit/risk.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/18 §7).
  - Case A (N 1000, prevalence 1%, sensitivity 90%, false-positive 9%): sick 10, TP 9, FN 1, healthy 990, FP 89, TN 901, positives 98, PPV 9/98 (≈ 0.0918), NPV 901/902.
  - Case B (prevalence 10%): sick 100, TP 90, FN 10, FP 81, TN 819, positives 171, PPV 90/171 (≈ 0.526).
  - Counts always add up (property); parameters outside (0,1) or N not in {100, 1000, 10000} throw; zero positives throws.
  - Odds cross-check for case A: pre-odds × (sensitivity / false-positive rate) converts to ≈ 9.2%.
  - Risk: 2/1000 → 1/1000 gives RRR 0.5, ARR 0.001, NNT 1000; 20/1000 → 10/1000 gives RRR 0.5, ARR 0.01, NNT 100; r1 ≥ r0 flagged as no benefit.
  - Herd coverage: R0 2 → 0.5; 5 → 0.8; 12 → 0.9167; with effectiveness 0.95 and R0 12 → 0.9649; effectiveness 0.90 and R0 12 → over 1 flagged "not achievable".
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement per docs/18 §7 (rounding chosen so counts add up).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(lib): natural frequencies, risk measures and herd model`.

### Task 1.9: XP, ranks, streaks and unlocks

**Files:** create `lib/progression.ts`; test `tests/unit/progression.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/18 §10–11).
  - XP: lesson 20, passed table 30, boss 100 on first time; repeats give floor(25%) = 5, 7, 25; failed table 0.
  - Rank boundaries: 0 → Intern; 149 → Intern; 150 → Resident; 399 → Resident; 400 → Attending; 799/800; 1499/1500.
  - Streak (injected local dates as strings): same day no change; next day +1; gap of one day with pause available keeps the streak and consumes the pause; gap without pause resets to 1; a backwards date never reduces it; days across a DST change are handled by calendar date.
  - Unlock rules: Easy needs prerequisites; Intermediate by Easy pass, placement, or successful challenge; Advanced likewise; unlocks never revert.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the four functions.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(lib): xp, ranks, streaks and level unlocking`.

### Task 1.10: Placement (should)

**Files:** create `lib/placement.ts`; test `tests/unit/placement.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/18 §5): start ability 1.0; first step on a difficulty-1.5 item correct → expected success 0.321 and ability 1.408 (3 decimals); ability clamped to [0,3]; a correct answer never lowers ability; stops after 5 items; result thresholds (below 1 easy, 1 to under 2 intermediate, 2 and above advanced); chooses the unseen item closest in difficulty (ties to the lower).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the three functions.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(lib): adaptive placement`.

### Task 1.11: Hold'em and wheel (could)

**Files:** create `lib/holdem.ts`, `lib/wheel.ts`; tests `tests/unit/holdem.test.ts`, `tests/unit/wheel.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/18 §8–9).
  - Hold'em: stage multipliers 3, 2, 1.5, 1; correct pays stake × multiplier; wrong costs exactly the stake; break-even beliefs 25%, 33.3%, 40%, 50%; `validateCase` rejects fewer than 4 options and multipliers above options − 1; blind-guess expected value is not positive for 4 options.
  - Wheel: example topics (mastery 0.2, 0.6, 0.9; due 0.5, 0, 0) give weights 1.35, 0.45, 0.15 and probabilities 0.692, 0.231, 0.077; probabilities sum to 1; every topic has p > 0; same seed gives the same pick; over 20 000 draws frequencies are within 0.02 of the probabilities; removing a picked topic renormalises.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(lib): holdem payouts and weighted review wheel`.

**Phase 1 acceptance (M1 covers Tasks 1.1–1.7 and 1.9; Tasks 1.8, 1.10 and 1.11 are accepted separately when built):** `npm run test:ci` passes; coverage thresholds from `docs/19` §12 met (core ≥ 90%, scoring and pot 100% branches); lint boundary rules prove `lib/` imports nothing from React or the DOM.

---

## Phase 2 — Content (Track B, H1–9)

### Task 2.1: Content schemas and validator

**Files:** create `content/schema.ts` (zod schemas per `docs/04`), `scripts/validate-content.ts`, `content/aliases.json` (empty map of `oldId → newId`; the validator checks that every target exists); tests `tests/unit/content.test.ts`; modify the CI workflow (stage 5 now real).

- [ ] **Step 1: Write failing tests** (docs/19 UT-CONTENT): a tiny valid fixture pack passes; invalid fixtures each fail with the expected message — missing source, missing text equivalent on a diagram step, unknown card id, a table with fewer than 4 hands, a correct option id that does not exist, a population item with typed numbers instead of parameters, a Hold'em case with fewer than 4 options, a draft lesson in production mode, an alias whose target does not exist.
- [ ] **Step 2:** Run `npm run test -- tests/unit/content.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the schemas and the validator (including id cross-checks and content version hash).
- [ ] **Step 4:** Run tests, then `npm run content:validate`. Expected: tests PASS; validator prints "0 errors" on the (still empty) content folder.
- [ ] **Step 5:** Commit: `feat(content): schemas, validator and content hash`.

### Task 2.2: Sources and the Easy lesson of Module 1

**Files:** create `content/sources.json`, `content/modules/immunite-vaccins.json`, `content/lessons/immunite-vaccins-easy.json`, `content/cards/antigene.json`, `content/cards/anticorps.json`, `content/cards/memoire-immunitaire.json`.

- [ ] **Step 1:** The content owner gathers at least two public, authoritative sources (public health authority or open educational text) and records title, publisher, real URL, licence and access date in `sources.json`. Do not invent URLs.
- [ ] **Step 2:** Author the Easy lesson from the example in `docs/04` (5 steps, 4–5 hands including one Card Flip), paraphrased from the sources, with a text equivalent for the diagram step and `reviewStatus: "draft"`.
- [ ] **Step 3:** Author the three cards with definitions, examples and sources.
- [ ] **Step 4:** Run `npm run content:validate`. Expected: PASS with 0 errors.
- [ ] **Step 5:** Commit: `feat(content): immunity module metadata, easy lesson and cards`.
- **Acceptance:** validator green; every statement traceable to a listed source.

### Task 2.3: Intermediate, Advanced, boss, claims and population item

**Files:** create `content/lessons/immunite-vaccins-intermediate.json`, `content/lessons/immunite-vaccins-advanced.json`, `content/claims/immunite-claims.json`, `content/lessons/sante-tests-easy.json` (path 2, population item), `content/paths/corps-humain.json`, `content/paths/comprendre-sa-sante.json`, locked-zone stubs.

- [ ] **Step 1:** Intermediate lesson (antibodies, memory, boosters) with 5 hands including 3–4 Bluff claims tagged with flaw types.
- [ ] **Step 2:** Advanced lesson (herd immunity formula, reading efficacy numbers) with figures taken **only from cited sources**; a boss table of 6 hands reusing the module's skills; one fictional Hold'em case with 4 options and four clue stages.
- [ ] **Step 3:** Path 2 Easy lesson "reading test results" with one population item defined by parameters (case A from `docs/18`).
- [ ] **Step 4:** Path files and 6–10 locked zone stubs (title, description, status "bientôt").
- [ ] **Step 5:** `npm run content:validate`. Expected: PASS. Commit: `feat(content): remaining levels, claims, path 2 and path stubs`.

### Task 2.4: Fallback texts (2.4a, needed before Task 7.6) and review pass (2.4b)

**Files:** create `content/fallbacks.json` (three calibration sentences for over-, under- and well-calibrated learners, the fixed medical-advice refusal text, one short encouraging line per tone, and a plain-level and standard-level rewrite of each lesson step for "Explain differently"); modify all lesson/card files (`reviewStatus`); modify `docs/09-risks-and-safety.md` review log. **Do Steps 3–4 (2.4a) as soon as Task 2.2 is done; Steps 1–2 (2.4b) last.**

- [ ] **Step 1:** The medical/biology reviewer checks every lesson against the checklist in `docs/19` §10; corrections are made in the files.
- [ ] **Step 2:** Mark each reviewed file `reviewStatus: "reviewed"` and add reviewer name and date to the review log in `docs/09`. If no reviewer exists, leave `draft` and rely on the visible banner mode (`ALLOW_DRAFT_CONTENT`).
- [ ] **Step 3 (2.4a):** Write the fallback file described above. Per-item feedback is **not** written separately: the fallback for `/ai/feedback` is the item's own `explanation` plus one calibration sentence (`docs/12` §4.1).
- [ ] **Step 4 (2.4a):** Extend the content test with a **fallback parity** check: every question, card flip, claim and case has a non-empty `explanation`, and every lesson step has plain and standard rewrites. Run `npm run test -- tests/unit/content.test.ts`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(content): review status and fallback texts`.

---

## Phase 3 — State and persistence (Track A, H4–8)

### Task 3.1: State types, defaults and migrations

**Files:** create `store/schema.ts` (zod root schema per `docs/11` §2), `store/defaults.ts`, `store/migrations.ts`; test `tests/unit/migrations.test.ts`.

- [ ] **Step 1: Write failing tests:** defaults validate against the schema; invariants from `docs/11` §5 hold for defaults (bank 50, pot 0, xp 0); `migrate` returns the same document when already current; a fixture of an older shape upgrades step by step and gains the new fields; a newer unknown version is flagged read-only; invalid documents throw typed errors.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement with `CURRENT_SCHEMA_VERSION = 1` and an empty migration chain plus the test fixture mechanism.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(store): schema, defaults and migrations`.

### Task 3.2: Persistence adapter

**Files:** create `store/persistence.ts`, `adapters/storage.ts` (a storage port with localStorage and in-memory adapters); test `tests/unit/persistence.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/19 UT-STATE): load valid state; corrupt JSON returns defaults and keeps a backup copy; a bad slice is repaired while other slices are kept; quota error trims the attempt log to 250 and retries once, then falls back to memory with a status flag; debounced save writes once after 250 ms of fake time; `flushState` writes immediately; export then import round-trips exactly; a tampered export fails the checksum; a future schema version loads read-only; a missing storage API (throwing getter) falls back to memory; reconciliation maps renamed content ids through `content/aliases.json` and archives progress for deleted content under `progress.orphans` instead of dropping it.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement per `docs/11` §3–4 and §11, with try/catch around every storage access.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(store): versioned persistence with repair, export and import`.

### Task 3.3: Store slices and hydration (3.3a first, 3.3b once Phase 1 lands)

**Files:** create `store/index.ts`, `store/slices/*.ts` (settings, profile, wallet and run, progress, mastery, calibration, collection, streak, meta), `store/selectors.ts`; test `tests/unit/store.test.ts`.

- [ ] **Step 1: Write failing tests:** each slice's actions call the pure reducers from `lib/` (spy-free: assert resulting state); `markHydrated` is false before load and true after; selectors `rank`, `levelUnlocked`, `lessonStatus`, `dueReviewCount` return expected values on a fixture state; cross-tab merge keeps the newer `updatedAt` per slice.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the store with persistence on change (debounced) and flush on page hide. **3.3a** (needed by Tasks 4.3 and 5.2): `settings`, `profile` and `meta` slices with hydration. **3.3b**: the remaining slices once Tasks 1.4–1.9 are green.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(store): slices, selectors and hydration flag`.

### Task 3.4: Applying a table result end to end

**Files:** create `lib/applyResult.ts`; modify `store/slices/wallet.ts`, `store/slices/progress.ts`; test `tests/unit/apply-result.test.ts`.

- [ ] **Step 1: Write failing tests:** a passed result updates wallet, XP, mastery, calibration, progress, earned card and unlocks in **one** state update; the same `tableAttemptId` applied twice yields identical state; a failed result changes only pot and attempt history and leaves bank, XP, cards and unlocked levels untouched; the applied-id list is capped at 100 with no duplicates; the persisted document after apply passes schema validation; property: any sequence of results keeps the invariants in `docs/11` §5.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `applyTableResult(root, result)` in `lib/applyResult.ts` by composing `potReduce`, `repeatClearNet`, `updateSkill`, `recordCalibration`, `xpForEvent`, `rankForXp` and `levelUnlocked`; the store slice only calls it.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(store): atomic table result application`.

### Task 3.5: Demo profile and test seed

**Files:** create `store/demo.ts`; modify `app/layout.tsx` (non-production loader); test `tests/unit/demo.test.ts`.

- [ ] **Step 1: Write failing tests:** with `NEXT_PUBLIC_DEMO_MODE=true` a "Charger le profil de démo" action loads a fixture state (path chosen, Easy level cleared, 120 chips in the bank, two cards, calibration over 12 answers) that validates against the root schema; `?seed=<n>` fixes the app RNG seed only outside production; in production both are inert even if the variable or the parameter is present.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(store): demo profile and deterministic seed for tests`.

---

## Phase 4 — UI foundation (Track C, H1–6)

### Task 4.1: Tokens, themes, layout, global live regions (needs the settings shape and storage key from Task 3.1)

**Files:** create `styles/tokens.css`, `styles/base.css`, `components/layout/*` (header, footer, nav, skip link, live region), modify `app/layout.tsx`.

- [ ] **Step 1:** Define colour roles, spacing, radius, typography, motion and focus tokens per `docs/17` §6 for light, dark, high-contrast and calm variants.
- [ ] **Step 2:** Add the pre-paint settings script in the document head (nonce-ready) that sets theme, calm, motion, contrast, text scale and `lang` attributes from localStorage with try/catch.
- [ ] **Step 3:** Build the layout: skip link first, header/nav/main/footer landmarks, one polite global live region, footer disclaimer text from `docs/09`.
- [ ] **Step 4:** Measure every token pair with a contrast checker (text ≥ 4.5:1, UI ≥ 3:1) in all themes; record results in the table at the end of `docs/06`.
- [ ] **Step 5:** Run `npm run lint && npm run build`; manually tab through the layout: skip link visible on focus. Commit: `feat(ui): tokens, themes, landmarks and live region`.
- **Acceptance:** contrast table filled with measured values; no flash of wrong theme on reload.

### Task 4.2: Core accessible components

**Files:** create `components/ui/{Button,IconButton,Banner,Switch,ProgressBar,Dialog,Toast,Disclosure}.tsx`; tests `tests/component/ui.test.tsx`.

- [ ] **Step 1: Write failing tests** per `docs/17` §7: Button and IconButton accessible names; Switch is a labelled checkbox that reports state; ProgressBar exposes min, max, now and text; Dialog traps focus, restores it, closes on Escape; Toast uses the polite region and never moves focus; Banner is a status region; every component has zero axe violations in light and dark.
- [ ] **Step 2:** Run `npm run test -- tests/component/ui.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement with native elements first and Radix primitives for Dialog and Toast.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(ui): accessible base components`.

### Task 4.3: Settings page, calm mode and motion preference (needs Task 3.3a)

**Files:** create `app/settings/page.tsx`, `hooks/useSettings.ts`, `hooks/useReducedMotion.ts`; tests `tests/component/settings.test.tsx`.

- [ ] **Step 1: Write failing tests:** every control has a label and visible state; toggling calm mode sets `data-calm` and persists; `useReducedMotion` returns true when the setting is on, when "auto" and the OS prefers reduced motion, and when calm mode is on; text scale changes the root size attribute; export and reset buttons exist and are keyboard reachable.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the page with all settings from `docs/11` §2.1 and a Diagnostics section stub (build id, content version, storage usage).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(ui): settings, calm mode and motion preference`.

### Task 4.4: Internationalisation and formatting (do alongside 4.1: every later component uses it)

**Files:** create `i18n/fr.json`, `i18n/en.json`, `i18n/index.ts`, `i18n/format.ts`; test `tests/unit/i18n.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/19 UT-I18N): French percent formats with a non-breaking space ("80 %"); thousands separator is a narrow no-break space; plural rules work for "1 jeton / 2 jetons"; a missing English key falls back to French; no key present in `en.json` is missing from `fr.json`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement typed `t()` and formatters on top of `Intl`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(i18n): dictionaries and formatters`.

### Task 4.5: Legal pages and status banners

**Files:** create `app/privacy/page.tsx`, `components/DisclaimerBanner.tsx`, `components/ReportError.tsx`, `components/ui/StatusBanners.tsx`; test `tests/component/legal.test.tsx`.

- [ ] **Step 1: Write failing tests:** the privacy page states that data stays in the browser, lists the sub-processors, and explains export and reset; the educational-only disclaimer from `docs/09` appears in the footer and on onboarding; a visible "Contenu en cours de relecture" banner appears only when the draft-content build flag is on; an offline banner appears when the browser is offline; a storage-unavailable banner with an Export button appears when `meta.storageStatus` is `memory`; a one-time notice appears after a state repair; `ReportError` warns users not to type personal data, posts to `/api/v1/report` (a stub until Task 7.8) and confirms politely without moving focus.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(legal): privacy page, disclaimers, status banners and report action`.

---

## Phase 5 — Journey (Track C, H4–7)

### Task 5.1: Content adapter, map (list view) and module page

**Files:** create `adapters/content.ts`, `app/map/page.tsx`, `app/module/[id]/page.tsx`, `components/map/{ZoneList,LevelRing}.tsx`; tests `tests/component/map.test.tsx`.

- [ ] **Step 1: Write failing tests:** the zone list renders headings and status text for available, completed and locked zones; locked text names the missing prerequisite; module page shows three levels with text badges ("Débutant · Petite mise"); the page title and single `<h1>` are correct.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement with server-rendered content and client-hydrated progress (skeletons of fixed size until hydrated).
- [ ] **Step 4:** Run. Expected: PASS. Manually tab through the map.
- [ ] **Step 5:** Commit: `feat(journey): content adapter, map list and module page`.

### Task 5.2: Onboarding

**Files:** create `app/onboarding/page.tsx`, `components/onboarding/*`; test `tests/component/onboarding.test.tsx`.

- [ ] **Step 1: Write failing tests:** path choice, level choice (or "passer le test de placement" link, disabled until Task 8.3), reading style, accessibility preferences; completing it writes the profile and settings and redirects to `/map`; keyboard-only completion works; privacy and disclaimer text are present with a working link to `/privacy` (Task 4.5).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(journey): onboarding`.

### Task 5.3: Lesson player

**Files:** create `app/lesson/[id]/page.tsx`, `components/lesson/{StepRenderer,TextEquivalent,ReadingToggle,Stepper}.tsx`; tests `tests/component/lesson.test.tsx`.

- [ ] **Step 1: Write failing tests:** steps render in order with a progress indicator ("Étape 2 sur 5"); step change moves focus to the new step heading; every diagram has an adjacent "Voir la version texte" control revealing the equivalent; reading-level toggle switches between plain and standard text; the sources list renders; finishing shows the "Jouer la Table" link; resume restores `stepIndex`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement with `generateStaticParams` over validated content.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(journey): lesson player`.
- **Acceptance (M2):** onboarding → map → Easy lesson works with keyboard only.

### Task 5.4: Atlas SVG (should)

**Files:** create `components/map/AtlasMap.tsx`.

- [ ] **Step 1:** Write a failing test: the SVG is hidden from assistive tech and every clickable zone exists in the list view with identical status text.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement the illustration as an enhancement over the list. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(journey): atlas illustration`.

### Task 5.5: Timeline view (la frise 2006–2046)

**Files:** create `app/timeline/page.tsx`, `components/timeline/{TimelineList,EraFilter}.tsx`; test `tests/component/timeline.test.tsx`.

- [ ] **Step 1: Write failing tests:** exhibits are listed in ascending year order, each with year, title, wing and a text badge "Réel" or "Futur imaginé"; filters by wing and by real/imagined are labelled controls and update the list without moving focus; a data-table equivalent is available; no information is conveyed by colour alone; the page has one `<h1>` and a unique title; imagined entries show the fixed fiction label; exhibits of locked wings are not listed.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement as a static page with client-side filtering. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(journey): timeline view`.

---

## Phase 6 — The Table (Track C, H5–9)

### Task 6.1: Table session state machine

**Files:** create `lib/tableMachine.ts` (pure reducer exporting `initialTableState`, `tableReduce`, `resolvePendingForfeit`), `hooks/useTableSession.ts` (skeleton); test `tests/unit/table-machine.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/11 §6.1, docs/19 UT-SESSION): legal transition sequence idle → loading → answering → betting → revealed → next → … → summary → decision → done; illegal events are ignored (for example `REVEAL` without an answer or confidence); a second `REVEAL` on the same hand is ignored; accuracy at summary uses integer pass rule (4 of 5 passes, 3 of 5 fails); the session snapshot restores from a stored value; abandoning with at least one answered hand while the pot is at risk resolves as failed on next load; abandoning before any answer clears the marker without penalty.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the reducer and the hook skeleton (persists to sessionStorage after every transition; effects fire after transitions).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(table): session state machine and forfeit rule`.

### Task 6.2: Table components

**Files:** create `components/table/{AnswerGroup,ConfidenceBet,RevealPanel,ChipCounter,PotBanner,HandHeader}.tsx`; tests `tests/component/table.test.tsx`.

- [ ] **Step 1: Write failing tests** per the contracts in `docs/17` §7: AnswerGroup is a fieldset with a legend and arrow-key selection; Easy ConfidenceBet shows Low, Medium and "All in" with the potential gain and loss in text; the slider variant keeps range and number inputs in sync and exposes `aria-valuetext` like "80 %, gain 8, perte 16 si faux"; typed values below 50 or above 100 are rejected; RevealPanel moves focus to its heading and sends exactly one polite message; reduced motion removes transitions; ChipCounter announces once per hand; axe clean in both themes.
- [ ] **Step 2:** Run `npm run test -- tests/component/table.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement using `confidencePayout` for the displayed potential gain/loss.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(table): answer, bet and reveal components`.

### Task 6.3: Table screen assembly, shortcuts and calm variant

**Files:** create `app/table/[id]/page.tsx`, `app/boss/[id]/page.tsx` (same screen with boss rules), `components/table/TableScreen.tsx`, `hooks/useShortcuts.ts`; test `tests/component/table-screen.test.tsx`.

- [ ] **Step 1: Write failing tests:** the DOM outline in `docs/17` §8 (landmarks, headings, order); the Reveal button stays focusable with `aria-disabled` and an explanation until an answer and a confidence are chosen; after reveal focus is on the result heading; "Main suivante" focuses the next legend; shortcuts 1–4, Enter, N, ? work only while focus is inside the Table region and can be turned off in Settings; calm mode shows "points" instead of "jetons" and removes casino styling; `/boss/[id]` renders the same screen titled "High Roller" and the decision text shows the boss multiplier.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the screen and shortcut manager.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(table): screen assembly, shortcuts and calm variant`.

### Task 6.4: Summary, decision dialog and rewards

**Files:** create `components/table/{Summary,DecisionDialog}.tsx`; modify `hooks/useTableSession.ts`; test `tests/component/decision.test.tsx`.

- [ ] **Step 1: Write failing tests:** summary announces accuracy, chips and the calibration note class; a passed table opens the decision only after a user action; the dialog states the exact risk ("Vous risquez X jetons…"); Escape closes it without choosing and it can be reopened; **Encaisser** moves the pot to the bank and unlocks the next level; **Quitte ou double** keeps the pot at risk and opens the next level's table as a challenge attempt (Decision D1: its lesson need not be completed first; passing unlocks the level); a failed table shows "Bust — votre progression est en sécurité" plus review items and offers a retry with new variants; rewards (card, XP) are applied once even if the page is refreshed on the summary.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement using `applyTableResult` with the table attempt id.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(table): summary, decision dialog and rewards`.

### Task 6.5: Resume and two-tab guard

**Files:** modify `hooks/useTableSession.ts`; create `adapters/locks.ts`; test `tests/component/resume.test.tsx`.

- [ ] **Step 1: Write failing tests:** refresh mid-table resumes the same hand and state; when the Web Locks API exists, a second tab sees "Un autre onglet joue une Table" with a take-over action; when it does not exist, idempotent application still prevents double rewards.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(table): resume and cross-tab guard`.
- **Acceptance (M3):** play Easy lesson → Table → pass → cash out and → double down → fail, entirely by keyboard; refresh at each state is safe.

### Task 6.6: Walking-skeleton end-to-end test in CI

**Files:** create `tests/e2e/walking-skeleton.spec.ts`; modify the CI workflow (stage 11 now real).

- [ ] **Step 1: Write the test:** using the demo profile and a fixed `?seed=`, open the Easy lesson, play the Table answering every hand correctly and revealing each, reach the summary, cash out, and assert the bank increased and the next level is unlocked; a second case answers wrongly and asserts the pot is lost while bank, XP and cards are unchanged. Include an axe scan after reveal.
- [ ] **Step 2:** Run `npm run e2e -- tests/e2e/walking-skeleton.spec.ts` against the preview build. Expected: PASS (fix integration bugs found, each with its own commit).
- [ ] **Step 3:** Make the e2e stage a required check on `main` from now on.
- [ ] **Step 4:** Commit: `test(e2e): walking skeleton in CI`.
- **Acceptance:** the test runs on every pull request; Task 10.1 only extends it.

---

## Phase 7 — Server and AI (Track D, H2–9)

### Task 7.1: Config validation, logger and health endpoints

**Files:** create `server/config.ts`, `server/logger.ts`, `app/api/v1/health/route.ts`, `app/api/v1/health/ready/route.ts`; tests `tests/unit/server-config.test.ts`, `tests/unit/logger.test.ts`.

- [ ] **Step 1: Write failing tests:** config rejects a session secret shorter than 32 bytes, an inconsistent bucket (cost above capacity), a missing required variable in production, and `LLM_PROVIDER=fake` in production unless `ALLOW_FAKE_PROVIDER=true` is set explicitly (previews only); accepts defaults and the fake provider in development; AI key absent yields `ai: "missing"` not an error; logger redacts keys named authorization, token, key, secret and truncates strings over 500 characters; health returns ok; ready reports `degraded` (still 200) when Redis is missing.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement, including the provider selector that returns the fake adapter from Task 7.5 when allowed. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(server): config validation, logger and health`.

### Task 7.2: Session tokens

**Files:** create `server/session.ts`, `app/api/v1/session/route.ts`; test `tests/unit/session.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/19 UT-TOKEN): a minted token verifies and yields its `sid`; modified payload fails; modified signature fails; unknown `kid` fails; expired fails; 60 s skew allowed, 61 s not; the previous key still verifies during rotation; the comparison helper is the constant-time one; the endpoint rate-limits minting (6th mint in a burst returns 429).
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement per `docs/12` §3. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(server): signed anonymous session tokens`.

### Task 7.3: Token bucket and middleware

**Files:** create `server/ratelimit/{bucket,memory-store,redis-store}.ts`, `middleware.ts`; test `tests/unit/ratelimit.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/13 §4, docs/19 UT-RL): capacity 10, refill 0.05/s: ten cost-1 requests allowed, the eleventh denied with retry-after 20 s; a cost-2 request at zero tokens denied with 40 s; time to full from empty is 200 s; a denial consumes nothing and a request denied by the second limiter refunds the first; property: allowed units never exceed capacity plus rate times elapsed time; the in-memory store with a fake clock behaves identically; middleware adds the security headers from `docs/15` §4, rejects cross-site origins with 403, and applies the L1 limit (61st rapid request returns 429); when Redis is unavailable the memory store runs at 50% of normal capacity (`docs/13` §12).
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement the bucket (atomic script for Redis, same semantics in memory) and the middleware; IP determined only from the trusted platform header and hashed with the daily salt. Send the CSP from `docs/15` §4 in **report-only** mode from the first deploy that includes this middleware. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(server): token bucket limiter, headers and origin checks`.

### Task 7.4: Cache, singleflight, budget, breaker and bulkhead

**Files:** create `server/{cache,singleflight,budget,breaker,bulkhead}.ts`; tests `tests/unit/{cache,singleflight,budget,breaker,bulkhead}.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/13 §6–11, docs/19): cache stores only validated outputs, key changes with prompt version and content version, TTL jitter stays within ±10%, stale entries are served inside the soft window; 20 concurrent identical misses make exactly one provider call; budget soft threshold (80%) disables variant, explain and ask only, hard threshold disables all, per-role caps apply, counters roll over by UTC date; breaker opens after at least 6 requests with at least 50% failures, stays open for its jittered duration (fixed seed), half-open allows one probe, doubles on re-open up to 5 minutes, honours a provider retry-after; bulkhead denies the eleventh concurrent call without queueing.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement each module with injected clock and RNG. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(server): cache, singleflight, budget, breaker and bulkhead`.

### Task 7.5: Validators, pre-filter, prompt builder and fake provider

**Files:** create `server/ai/{validate,prefilter,prompts,provider,fake-provider}.ts`; tests `tests/unit/ai-validate.test.ts`, `tests/unit/prefilter.test.ts`.

- [ ] **Step 1: Write failing tests** (docs/19 UT-VALID, UT-PREFILTER): each fake-provider mode (`malformed`, `wrongNumber`, `wrongAnswer`, `banned`, `html`, `english`, `oversize`, `injectionEcho`) is rejected with its specific reason; `ok` passes; numbers outside the allowed list are rejected; a variant whose correct option changed meaning is rejected; text with dose or diagnosis phrasing is rejected; the pre-filter refuses "quelle dose…", "ai-je…" style requests without calling the provider and lets harmless questions through; the prompt builder takes only an item id and level and includes the allowed numbers and the shared system rules from `docs/05`.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(server): output validators, medical-advice filter and prompt builder`.

### Task 7.6: Feedback and variant endpoints

**Files:** create `app/api/v1/ai/feedback/route.ts`, `app/api/v1/ai/variant/route.ts`, `server/ai/pipeline.ts`; tests `tests/contract/ai-feedback.test.ts`, `tests/contract/ai-variant.test.ts`.

- [ ] **Step 1: Write failing contract tests** (docs/19 §6): valid request returns 200 with the envelope and `meta.source`; confidence 0.5 and 1.0 accepted, 0.49 rejected with a problem+json 400; unknown field rejected; a malformed item id (not matching the slug pattern) → 400; a well-formed but unknown item id → 404 (`not_found`); forged and expired tokens → 401; cross-site origin → 403; oversized body → 413; seeds 0 and 7 accepted, 8 rejected; second identical request returns `source: "cache"`; every fake-provider failure mode returns 200 with `source: "fallback"` and the right `degradedReason`; content-version mismatch returns a fallback with `content_mismatch`; burst beyond the session bucket returns 429 with `Retry-After` while cache hits do not consume AI-cost units.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement the pipeline per Decision D2: validate → verify token → (L1 limiter already applied by middleware) → cache lookup → on a miss only: AI-cost limiter → budget → singleflight → breaker → bulkhead → provider → validate output → cache set. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(api): feedback and variant endpoints`.

### Task 7.7: Browser AI client and Table integration

**Files:** create `adapters/ai-client.ts`, `adapters/fallback-bank.ts`, `hooks/useAi.ts`; modify `components/table/RevealPanel.tsx`, `hooks/useTableSession.ts`; tests `tests/unit/ai-client.test.ts`, `tests/component/ai-reveal.test.tsx`.

- [ ] **Step 1: Write failing tests:** client times out at 5 s (feedback) and 6 s (variant) and returns the local fallback; 401 triggers one re-mint and one retry; 429 sets a cooldown and disables the AI control until it expires with a polite message; offline or `aiEnabled = false` never touches the network; reveal shows the pre-written explanation immediately and appends AI text later without moving focus; AI text carries the "Généré par IA…" label and a "Signaler une erreur" action; a hand's text never changes after it is shown; variants are prefetched for the next hand and fall back to the static item on failure.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(ai): browser client, fallback bank and table integration`.
- **Acceptance (M4):** with the key removed or the provider failing, E2E-02 behaves identically; with a key, feedback text appears after reveal.

### Task 7.8: Report endpoint (**must**) and Task 7.9: Calibration, explain and bluff endpoints (should)

**Files:** 7.8: `app/api/v1/report/route.ts`; 7.9: `app/api/v1/ai/{calibration,explain,bluff}/route.ts`; tests under `tests/contract/`. The report endpoint is a must because the AI label and the "Signaler une erreur" action are required by `CLAUDE.md`; build it right after Task 7.6.

- [ ] **Step 1:** (7.8 = the report assertions at the end of this list; 7.9 = the rest.) Write failing contract tests: calibration accepts only bounded stats (n 5–10 000, ranges), rounds them for the cache key, and falls back to the template by overconfidence sign; explain accepts lesson id, step index and target level; bluff `pitch` never reveals the verdict; report validates length, dedupes for 10 minutes, rate-limits to 5/hour/session, returns 202, never echoes the message.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(api): calibration, explain, bluff and report endpoints`.

---

## Phase 8 — Should and could features (Track C, H8–11)

### Task 8.1: Card Flip and Bluff tables

**Files:** create `components/table/{CardFlipHand,BluffHand}.tsx`; tests `tests/component/hands.test.tsx`.

- [ ] **Step 1: Write failing tests:** Card Flip toggles by Enter/Space, hidden face is `aria-hidden`, reduced motion removes the 3D transform; Bluff offers solid/bluff then the flaw choice; both reuse `confidencePayout` and the same reveal flow.
- [ ] **Step 2–5:** Run (FAIL) → implement → run (PASS) → commit `feat(table): card flip and bluff hands`.

### Task 8.2: Collection, glossary and card earning

**Files:** create `app/collection/page.tsx`, `components/cards/{ConceptCard,CollectionGrid}.tsx`; tests `tests/component/collection.test.tsx`.

- [ ] **Step 1: Write failing tests:** earned cards show tier text (bronze, argent, or) and definition; unearned cards appear as locked entries with text; glossary links from lessons open the matching card; the grid is a list with headings and labelled filters.
- [ ] **Step 2–5:** FAIL → implement → PASS → commit `feat(cards): collection and glossary`.

### Task 8.3: Placement UI

**Files:** create `app/onboarding/placement/page.tsx`; modify onboarding; tests `tests/component/placement.test.tsx`.

- [ ] **Step 1: Write failing tests:** five adaptive questions using `placementStep`; result shown as a suggestion with a manual override; skipping is always available; keyboard-complete.
- [ ] **Step 2–5:** FAIL → implement → PASS → commit `feat(onboarding): adaptive buy-in placement`.

### Task 8.4: Hold'em, Lucky Review and Population Deck

**Files:** create `components/table/HoldemHand.tsx`, `components/visuals/{Wheel,DotGrid}.tsx`, `app/review/page.tsx`; tests `tests/component/visuals.test.tsx`.

- [ ] **Step 1: Write failing tests:** Hold'em reveals clues stage by stage with commit buttons showing the multiplier; the wheel computes its result from the RNG **before** animating and shows a weights table; reduced motion yields an instant result; DotGrid shows a sentence and a table whose numbers equal case A (10 sick, 9 true positives, 89 false positives, 901 true negatives).
- [ ] **Step 2–5:** FAIL → implement → PASS → commit `feat(table): holdem, review wheel and population deck`.

### Task 8.5: Profile and calibration chart

**Files:** create `app/profile/page.tsx`, `components/visuals/ReliabilityChart.tsx`; tests `tests/component/profile.test.tsx`.

- [ ] **Step 1: Write failing tests:** chips, rank, XP, streak and badges are shown as text; the reliability chart has a table equivalent matching the stored bins; with fewer than 10 answers the page says it is too early to judge.
- [ ] **Step 2–5:** FAIL → implement → PASS → commit `feat(profile): stats and calibration chart`.

---

## Phase 9 — Polish and bonus (Track E and C, H9–11)

### Task 9.1: Themed 404 and easter eggs

**Files:** create `app/not-found.tsx`, `components/fun/Jackpot.tsx`, modify the Easy ConfidenceBet copy ("All in"), loading lines ("On bat les cartes…"); tests `tests/component/fun.test.tsx`.

- [ ] **Step 1: Write failing tests:** 404 has an `<h1>`, a title and a link home; typing "jackpot" outside inputs shows a calm, non-flashing message; "All in" button label present; none of it appears in calm mode except the 404 text.
- [ ] **Step 2–5:** FAIL → implement → PASS → commit `feat(fun): themed 404 and easter eggs`.

### Task 9.2: Sounds with mute

**Files:** create `adapters/audio.ts`, `public/sounds/*`; tests `tests/unit/audio.test.ts`.

- [ ] **Step 1: Write failing tests:** off by default; no audio before a user gesture; one sound per event; muted in calm mode and when the tab is hidden; volume capped.
- [ ] **Step 2–5:** FAIL → implement → PASS → commit `feat(audio): optional sounds with mute`.

### Task 9.3: House-edge page

**Files:** create `app/house-edge/page.tsx`.

- [ ] **Step 1:** Write a failing test for the page heading, an explanation that casino games have a negative expected value (with one worked example computed by code), and a link to the risk lessons.
- [ ] **Step 2–5:** FAIL → implement → PASS → commit `feat(fun): house edge explainer`.

### Task 9.4: Service worker and offline (should)

**Files:** create `public/sw.js` generation config, `components/ServiceWorkerRegistrar.tsx`, `app/offline/page.tsx`; test `tests/e2e/offline.spec.ts`.

- [ ] **Step 1: Write the failing e2e test:** load online once, go offline, reload: app shell, lesson and Table work; AI shows fallback; an update shows a notice and applies only after confirmation and never mid-Table.
- [ ] **Step 2:** Run `npm run e2e -- tests/e2e/offline.spec.ts`. Expected: FAIL. **Step 3:** Implement the strategies in `docs/14` §9 including the kill switch. **Step 4:** Run. Expected: PASS. **Step 5:** Commit: `feat(pwa): offline support and update flow`.

### Task 9.5: (moved) Privacy, disclaimers and the report action are Task 4.5; the AI label is part of Task 7.7

**Files:** none.

- [ ] **Step 1:** Nothing to build here; confirm the Task 4.5 and 7.7 tests pass in CI.

---

## Phase 10 — Hardening and release (Track E, H10–12)

### Task 10.1: End-to-end suite

**Files:** create `tests/e2e/*.spec.ts` for E2E-01 … E2E-20 (`docs/19` §7); modify the CI workflow (stage 11).

- [ ] **Step 1:** Extend the walking skeleton from Task 6.6 with the other scenarios that exist (skip unbuilt ones with an explicit reason string); include an axe scan at map, lesson, Table before and after reveal, decision dialog and settings.
- [ ] **Step 2:** Run `npm run e2e`. Expected: initial failures reveal integration bugs.
- [ ] **Step 3:** Fix bugs found (each with its own test and commit).
- [ ] **Step 4:** Run until green on the preview build; commit `test(e2e): end-to-end scenarios with axe scans`.
- **Acceptance:** E2E-02, 03, 04, 05, 06, 07, 10, 12 pass, plus E2E-09 if the PWA (Task 9.4) shipped; otherwise E2E-09 is replaced by the AI-offline fallback check.

### Task 10.2: Accessibility pass

**Files:** modify `docs/06-accessibility.md` (result log), fix defects in components.

- [ ] **Step 1:** Run the manual protocol in `docs/19` §8: keyboard, NVDA with Firefox/Chrome, VoiceOver, 200% and 400% zoom, forced colours, reduced motion, grayscale check, touch targets, one real user. If no teammate has NVDA or VoiceOver, use Windows Narrator or the platform's built-in screen reader and record which one was used.
- [ ] **Step 2:** Log each check with date, tester and result in `docs/06`; open a fix task per failure.
- [ ] **Step 3:** Fix all serious issues; rerun axe and Lighthouse (accessibility ≥ 95).
- [ ] **Step 4:** Commit: `docs(a11y): test log and fixes`.
- **Acceptance (M5):** zero serious axe issues on core screens; log complete.

### Task 10.3: Performance budgets

**Files:** create `lighthouserc` config and a bundle budget check script; modify the CI workflow (stages 8 and 12).

- [ ] **Step 1:** Set budgets from `docs/16` §10; run the build and analyzer; fix overages (lazy-load wheel, dot grid, audio).
- [ ] **Step 2:** Run Lighthouse against the preview with mobile throttling; record LCP, INP proxy (TBT), CLS.
- [ ] **Step 3:** Test on one real mid-range phone; note results in the README.
- [ ] **Step 4:** Commit: `perf: budgets enforced in CI`.

### Task 10.4: Security verification

**Files:** modify CSP configuration; record results in `docs/15`.

- [ ] **Step 1:** The CSP has been in report-only mode since Task 7.3; review the collected reports, fix violations, switch to enforcing and re-run the walking-skeleton test.
- [ ] **Step 2:** Run the checklist in `docs/15` §14: header scan, token tamper tests, origin tests, schema fuzzing, injection categories from §14.1, inert rendering of `<script>` in AI text, client bundle scan for secret names, history secret scan, dependency audit.
- [ ] **Step 3:** Fix findings; commit `chore(security): enforce csp and record verification`.

### Task 10.5: Load, abuse, warm-up and spend caps

**Files:** create `scripts/warmup.ts` (cache warm-up), load scenario files under `tests/load/`; modify `docs/13` results table.

- [ ] **Step 1:** Set the provider-side spend cap and `AI_DAILY_BUDGET_CALLS` from real pricing; configure alerts, the one-page dashboard from `docs/16` §7 (using the hosting provider's log tools) and the external uptime check on `/api/v1/health` and `/`.
- [ ] **Step 2:** Run the warm-up task (it mints a session token and sends the current content version) to populate feedback entries for every `(item, answer, confidence band)` of the demo module (about 180 entries); verify the hit ratio.
- [ ] **Step 3:** Run smoke, ramp, spike, abuse (single token, token farming, cache-busting), provider-outage and Redis-outage scenarios from `docs/13` §18.2 against a preview deployed with `LLM_PROVIDER=fake` and `ALLOW_FAKE_PROVIDER=true`; run one small test with the real provider.
- [ ] **Step 4:** Record p50/p95, 429 and fallback ratios in the README; adjust limits if criteria fail.
- [ ] **Step 5:** Commit: `chore(ops): warm-up task, load results and spend caps`.

### Task 10.6: README, docs sync, rehearsal, freeze and tag (M6)

**Files:** modify `README.md`, `CLAUDE.md` (status), `docs/08-demo-script.md`.

- [ ] **Step 1:** Fill the README sections listed in `docs/08` (screenshots, how it meets the challenge, architecture, AI evaluation, accessibility log, load results, sources, roadmap, team).
- [ ] **Step 2:** Update `CLAUDE.md` status and open items; ensure docs match what was built (scoring numbers, limits, schemas).
- [ ] **Step 3:** Run the full checklist in `docs/14` §17 and exit criteria in `docs/19` §15.
- [ ] **Step 4:** Rehearse the 3-minute demo twice on the production URL with the seeded demo profile; record a backup video.
- [ ] **Step 5:** Feature freeze at T-2 h, code freeze at T-45 min; tag `v1.0-submission`; write the URL and commit SHA in the README.
- **Acceptance (M6):** all exit criteria met or each exception written down in the README under "Known limitations".

---

## Schedule (12-hour example for 4–5 people)

| Hour | Track A Engine | Track B Content | Track C Front | Track D Server/AI | Track E Platform/QA |
|---|---|---|---|---|---|
| 0–2 | 1.1, 1.2, 3.1 | 2.1, sources | 4.1, 4.4 | 7.1 | **0.1–0.3 (M0)** |
| 2–4 | 1.3, 1.4, 3.2, 3.3a | 2.2 | 4.2 | 7.2, 7.3 | 4.5 |
| 4–6 | 1.5, 1.6, 1.7, 6.1 | 2.4a, start 2.3 | 4.3, 5.1 | 7.4, 7.5 | 6.2 |
| 6–8 | 1.9, 3.3b, 3.4 (**M1** at H7) | 2.3 | 5.2, 5.3 (**M2**) | 7.6, 7.8 | 6.3 |
| 8–10 | 3.5, 1.8, 1.10, 1.11 | 2.4b review | 6.4, 6.5 (**M3**) | 7.7 with Front (**M4**), 7.9 | 6.6 walking-skeleton e2e |
| 10–11 | 8.3, bug fixes | content fixes | 8.1, 8.2, 8.5 | 10.5 | 10.2 (**M5**), 9.1–9.3 |
| 11–12 | 8.4 if time, bug fixes | content fixes | polish | 10.5 | 10.1, 10.3, 10.4, 10.6 (**M6**), 9.4 only if ahead |

Ordering constraints to respect: Task 3.1 before 4.1 (storage key and settings shape); 3.3a before 4.3 and 5.2; 2.4a before 7.6; 6.1 before 6.3; 7.8 (report) before the report action in 4.5 goes live. The Engine role takes the pure table machine (6.1) and the engine-side tasks so that the Front role stays on screens.

---

## Self-review

### Spec coverage

| Requirement (source) | Covered by |
|---|---|
| Challenge: integrated, valuable feature | Tasks 5.x, 6.x (Table drives progression) |
| Casino mechanic: confidence chips, cash out/double down | 1.2, 1.4, 6.2–6.5 |
| Other tables (Card Flip, Bluff, Hold'em, Wheel, Population) | 1.8, 1.11, 8.1, 8.4 |
| AI with fallback, grounded, validated | 7.1–7.8, 2.4 |
| No real money; ethical rules | 1.4 (bounded), 6.4 (copy), 9.5 |
| Three levels and unlocking | 1.9, 2.2–2.3, 5.1 |
| Accessibility (keyboard, text equivalents, reduced motion, calm mode) | 4.1–4.3, 5.3, 6.2–6.3, 8.4, 10.2 |
| Bonus: casino references | 9.1–9.3 |
| Bonus: demo (deployed, one-command run, fallback) | 0.3, 7.7, 10.6 |
| State, persistence, migrations, export, demo seed | 3.1–3.5 |
| Rate limiting, budgets, cache, breaker, bulkhead | 7.3, 7.4, 10.5 |
| Security headers, tokens, validation | 7.2, 7.3, 7.5, 10.4 |
| Privacy notice, disclaimers, report | 4.5, 7.7, 7.8 |
| Observability, health | 7.1, `docs/16` (dashboard created at 10.5) |
| Performance budgets | 10.3 |
| Offline PWA | 9.4 |
| Testing gates | 0.3, 10.1 |

**Known gaps (explicit):** the diagnostics panel is a stub in Task 4.3 and is completed only if time allows; English translation is optional and not scheduled; the schedule has little slack and relies on cut lines decided at the H6 checkpoint.

### Placeholder scan
None of those phrases remain. Phase 8 and 9 tasks use the shorthand "FAIL → implement → PASS → commit" for the same five-step loop; their exact assertions are listed in Step 1 of each task. These tasks are thinner than Phase 1 because they are "should/could" items.

### Type and name consistency
Function and module names in later tasks match the interface contract in §0.6 (`confidencePayout`, `tablePassed`, `potReduce`, `applyTableResult`, `updateSkill`, `selectItems`, `recordCalibration`, `naturalFrequencies`, `placementStep`, `wheelPick`, `AiClient`). Endpoint paths match `docs/12` (`/api/v1/...`); cache seeds are 0–7 everywhere; Hold'em mercy is 1.0 everywhere. After the review, the pipeline order follows `docs/13` in `docs/10`, `docs/12` and this plan (Decision D2), `applyTableResult` lives in `lib/applyResult.ts` (Task 3.4) and the table machine in `lib/tableMachine.ts` (Task 6.1).
