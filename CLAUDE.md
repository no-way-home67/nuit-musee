# CLAUDE.md — MuséOdds

Project context for anyone (human or Claude) working in this repo. Read this first, then the docs it links.

## What this is

**MuséOdds** (working title; "Bet on what you know") is our answer to **Nuit de l'Info 2026, Subject 1: a museum of humanity's successes between 2006 and 2046**, open to everyone and accessible to as many people as possible. We build **a museum with a medical wing**: wings → rooms → exhibits, each exhibit ending with a casino-style **Table** (Path → Module → Lesson → Table → Boss internally; Aile → Salle → Œuvre → Table → Salle des coffres in the UI). Exhibits are **real (2006–2026, sourced)** or **imagined (2027–2046, fiction)**.
The **quiz layer is casino-style**; the rest of the museum is a normal, calm visit. **Read `docs/23-museum-rescope.md` first**: it explains the re-scope, the vocabulary mapping and the fiction rules.

It is our entry for the **CGI challenge "All in sur l'expérience utilisateur"** at the Nuit de l'Info (theme: *Ergonomie et accessibilité*). See `docs/00-challenge.md`.

Status: **product and technical design done (docs 00–24, re-scoped to the museum subject and reconciled with the team repository).** The repository has the monorepo scaffold, a Prisma schema and rooms/exhibits endpoints; there is no game, AI or museum UI code yet. Update this line as work progresses.

## Audiences

- **Everyone** (the subject's constraint): lycéens (about 15-18), general public, health students, people with disabilities, older visitors. Each room has three visit depths: Visite express (Easy) / curieuse (Intermediate) / experte (Advanced).
- UI language: **French first**, English if time remains. Set `lang="fr"` on the document.

## Core decisions (do not re-litigate without a reason)

1. The casino is the **quiz style**, not the whole platform. A **calm mode** must turn the Table into a plain quiz.
2. **Chips = confidence chips.** Payout uses a proper scoring rule so honest confidence earns the most. See `docs/03-casino-mechanics.md`.
3. **Cash out or double down** instead of "lose everything": a failed table loses only the *pot* (this run's chips). Banked chips, completed lessons, cards and rank are never lost. Double down is a challenge attempt on the next level's table (its lesson need not be read first; passing unlocks the level).
4. **Three levels per module:** Easy (Low-Stakes), Intermediate (Mid-Stakes), Advanced (High-Stakes / High Roller).
5. **No real money, ever.** No variable-reward loot boxes. Chips never run out (refill). No public leaderboards by default.
6. Bets are only ever on **fictional cases**, never the user's own health.
7. **Museum framing (D4):** main project = the museum; only the **medical wing** is fully built tonight, other wings are locked stubs. Every exhibit has a `year` and a `realness`; `year` ≤ 2026 ⇒ real and sourced, `year` ≥ 2027 ⇒ imagined with a fixed fiction label (`docs/23` §8).
8. **Stack (D5):** NestJS + Prisma + PostgreSQL for museum content and the API; reviewed JSON is the source of truth with a web snapshot fallback; learner state stays in the browser; AI quiz items come from bundled content so a database outage never breaks Tables or AI.

## Non-negotiable rules

### Medical safety
- **Never let the AI invent medical facts or statistics.** All facts come from curated content files in `content/`, each with a cited source.
- **Numbers are computed by code**, not by the LLM. The LLM writes wording; a validator checks that numbers in generated text match the computed ones.
- The AI **refuses personal medical advice or diagnosis** and points to a professional.
- Show an "educational, not medical advice" notice and an "AI-generated" label on generated content, with a "report an error" action.
- All patients and cases are **fictional**. No real patient data.
- Content marked `reviewStatus: "draft"` must not be shown as final. See `docs/09-risks-and-safety.md`.
- **Imagined (2027–2046) exhibits are fiction:** always shown with the fixed, human-written label "Futur imaginé — œuvre de fiction" (never AI-generated, never hidden by calm mode), never phrased as real, never containing dosing, treatment or advice.

### Accessibility (this is the challenge theme, treat it as a hard requirement)
- Target **WCAG 2.2 AA** (and keep RGAA in mind). Checklist in `docs/06-accessibility.md`.
- Everything works by **keyboard alone**. Visible focus. Logical focus order.
- Respect `prefers-reduced-motion`: wheels and card flips become instant with a text result.
- Every visual (dot grid, wheel, map) has a **text/table equivalent**. Results are announced in an ARIA live region.
- Never rely on **colour alone**. Contrast at least 4.5:1 for text.
- **No flashing** more than 3 times per second. Sound **off by default** with a mute toggle. No timers by default.
- Touch targets at least 44x44 px on mobile.

### AI
- Always keep a **static fallback** (pre-written questions and feedback) so the demo works with no API key or network.
- The LLM key lives **server-side only** (API route/proxy). Never ship it to the browser.
- Treat user-typed text sent to the AI as untrusted (prompt injection). See `docs/05-ai-design.md`.

## Planned stack

Decision **D5** (`docs/24-stack-reconciliation.md`): we build on the team repository `no-way-home67/nuit-musee`.

- **Monorepo (npm workspaces):** `apps/web` (Next.js 16, React 19, Tailwind, TypeScript strict), `apps/api` (NestJS 11, Prisma 6, PostgreSQL), `packages/engine` (pure game engine), `packages/content` (zod schemas, reviewed JSON data, validator, snapshot exporter).
- **Learner state:** browser localStorage (no accounts, no personal data). Wrap reads/writes in try/catch.
- **Museum content:** reviewed JSON in `packages/content` → idempotent seed into PostgreSQL → committed snapshot used by the web when the API is down.
- **AI, sessions, rate limiting, reports:** Nest modules; the AI pipeline order is owned by `AiPipelineService` (cache lookup before the cost limiter).
- **CORS:** exact-origin allowlist from `CORS_ORIGIN`, no credentials; the API refuses to start in production without it.
- **Tests:** Jest + supertest in `apps/api`; Vitest, Testing Library, fast-check and Playwright elsewhere; e2e against the compose stack.
- **Run and deploy:** `docker compose up` (db, redis, api, web, seeded, AI in fake/fallback mode); web on a static/serverless host, API on a container host, managed PostgreSQL. Deploy a skeleton early (demo bonus).

## Structure (D5 monorepo; details in `docs/24` §4–5)

```
package.json          workspaces: apps/*, packages/*  (single lockfile; migration needs the API author's OK)
docker-compose.yml    db, redis, api, web
apps/web/src          app, components, hooks, store, adapters, i18n, styles   (Next.js)
apps/api/src          content, proposals, session, security, ratelimit, ai, report, health, logger, prisma   (Nest modules)
apps/api/prisma       schema.prisma, migrations, seed
packages/engine/src   scoring, pot, applyResult, tableMachine, mastery, selection, calibration, population, risk, progression, placement, holdem, wheel, rng, clock, numeric, types
packages/content      data/*.json, src/schemas + validate + snapshot
docs/                 project documents
```

The older single-app layout below (`docs/17` §2) is kept for reference; map it with `docs/24` §5 (`lib` → `packages/engine/src`, web folders → `apps/web/src`, `server` → `apps/api/src/<module>`).

## Older single-app layout (reference)

```
/app                 routes and screens (map, lesson, table, profile, settings, 404)
/components          UI components (accessible by default)
/hooks               useTableSession, useJourney, useSettings, useAi, useReducedMotion
/store               root store, slices, persistence + migrations, selectors
/adapters            content repo, AI client + fallback bank, clock, audio, storage
/server              server-only: session tokens, rate limiter, budget, breaker, cache, validators, LLM adapter
/i18n                fr.json, en.json, formatters
/lib
  scoring.ts         confidence/chip payout (pure, tested)
  pot.ts             cash-out / double-down rules (pure, tested)
  mastery.ts         per-skill mastery and next-item selection (pure, tested)
  population.ts      natural-frequency / base-rate calculations (pure, tested)
  content.ts         load + validate content packs
  ai/                prompts, validators, fallback
/content             paths, modules, lessons, questions, claims, cards (JSON)
/docs                project docs (this folder's links below)
/tests
```

Keep **logic separate from UI**. Anything involving chips, scoring or probability must be a pure function with unit tests.

## Docs index

| File | Purpose |
|---|---|
| `docs/00-challenge.md` | Challenge brief, requirements, grading, how we map to it |
| `docs/01-project-brief.md` | Vision, audiences, scope, success criteria |
| `docs/02-design-journey-and-ux.md` | Journey map, lesson player, screens, progression |
| `docs/03-casino-mechanics.md` | Tables, chips, scoring rule, cash-out/double-down |
| `docs/04-content-format.md` | Content schema and a full example lesson |
| `docs/05-ai-design.md` | AI roles, guardrails, prompts, fallback |
| `docs/06-accessibility.md` | Accessibility requirements and test protocol |
| `docs/07-tasks-and-schedule.md` | Backlog, owners, priorities, night schedule |
| `docs/08-demo-script.md` | 3-minute demo, jury map, README checklist |
| `docs/09-risks-and-safety.md` | Risks, medical content policy, ethical casino rules |
| `docs/10-system-architecture.md` | System design: C4 views, layering rules, flows, failure modes, capacity |
| `docs/11-data-model-and-state.md` | Storage layout, entities, migrations, invariants, state machines, Phase 2 schema |
| `docs/12-api-spec.md` | API v1 contract: sessions, AI endpoints, errors, limits |
| `docs/13-rate-limiting-and-resilience.md` | Token buckets, budgets, cache, singleflight, breaker, bulkhead, abuse cases |
| `docs/14-infrastructure-and-deployment.md` | Environments, hosting, env vars, CI/CD, secrets, runbooks, event checklist |
| `docs/15-security-and-privacy.md` | Threat model, headers, validation, LLM security, RGPD, incident response |
| `docs/16-observability-and-performance.md` | Logs, metrics, SLOs, diagnostics panel, performance budgets |
| `docs/17-frontend-architecture.md` | Structure, state, design tokens, component contracts, focus and motion rules |
| `docs/18-algorithms.md` | Exact formulas and test vectors for scoring, pot, mastery, population, wheel |
| `docs/19-testing-strategy.md` | Test pyramid, catalogue, e2e scenarios, accessibility and AI evaluation, gates |
| `docs/20-adr.md` | Architecture decision records (ADR-001…017) |
| `docs/21-concepts-glossary.md` | Every engineering/learning concept used and where |
| `docs/22-implementation-plan.md` | Phased, task-by-task build plan with TDD steps, milestones, schedule and cut lines |
| `docs/23-museum-rescope.md` | **Read first:** museum subject summary, decision D4, vocabulary mapping, wings, fiction rules, content plan |
| `docs/24-stack-reconciliation.md` | **Read second:** decision D5, team repository vs our design, monorepo layout, Prisma schema, API, CORS, compose, CI |

## Conventions

- Commits: small, descriptive. Do not commit secrets (`.env*`).
- UI text lives in one place per language, not hardcoded in components.
- Prefer boring, readable code over clever code: the jury reads it.
- When unsure about a medical fact, **mark it `draft` and flag it**, do not guess.

## Open items (update as resolved)

- [x] Main project resolved (2026-12-03): Subject 1, the museum; we build a museum with a medical wing (`docs/23`).
- [ ] Get the official grading criteria, deadlines and rules of the main subject (not in the PDF) and record them here.
- [ ] Decide who authors/reviews the imagined exhibits and who sources the real ones.
- [ ] Confirm the product name (MuséOdds is a placeholder).
- [ ] Agree with the API author: npm workspaces and a single lockfile, JSON seed as source of truth, direct CORS calls, Jest/Vitest split (`docs/24` §17).
- [ ] Choose and own the hosting accounts for web, API, PostgreSQL and Redis; verify free-tier limits and regions.
- [ ] Decide whether the public `POST /proposals` endpoint ships tonight (could) or the model stays unused.
- [ ] Remove the repository's default CORS behaviour (reflects every origin when `CORS_ORIGIN` is unset) and confirm `.env` files are git-ignored in both apps.
- [ ] Name a medical/biology reviewer for the first module.
- [ ] Confirm final stack with the team.
- [ ] Confirm unlock threshold (default 70% accuracy) and refill rules.
- [ ] Choose the LLM provider/model; record its rate limits and price; set `AI_DAILY_BUDGET_CALLS` and the provider-side spend cap (`docs/13`, `docs/14`).
- [ ] Decide whether to use Redis (Upstash) or in-memory limits for the event (`docs/13` §12).
- [ ] Pick the hosting region (Paris/Frankfurt recommended) and verify free-tier limits (`docs/14`).
- [ ] Decide whether the offline PWA ships tonight (`ADR-009`).
- [ ] Verify colour-contrast ratios for every token pair and record them in `docs/06`.

## Working rules for this phase

- The stack is the team repository's (D5). Follow `docs/24` §13 (package boundaries) and `docs/17` §15 (conventions); the AI-generated `AGENTS.md` in `apps/web` says to read the installed Next.js docs in `node_modules` before writing web code, which is good practice here.
- Land the workspace migration (`docs/24` §4.1) as the first pull request, then the Prisma extension, seed and snapshot (plan tasks 2.5–2.7).
- Any change to scoring, pot, limits or schemas must update `docs/18`, `docs/13` or `docs/11`/`docs/04` in the same change, together with the test vectors.
