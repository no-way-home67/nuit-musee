# 20 — Architecture decision records (ADRs)

Each record: **Status**, **Context**, **Decision**, **Alternatives considered**, **Consequences**. Status values: Proposed, Accepted, Superseded. Add new records at the end; never rewrite history — supersede instead.

## ADR-001 — No backend database; client-owned state in localStorage
- **Status:** Accepted, amended by ADR-018 (only learner state is client-owned; museum content is in PostgreSQL)
- **Context:** One-night build, no accounts, no personal data, must be easy to demo and to run locally.
- **Decision:** All learner state lives in the browser (single root localStorage document plus an attempt log). The server stores nothing durable.
- **Alternatives:** Postgres + accounts (slow to build, privacy and minors' data implications); IndexedDB (more capacity, more complexity, not needed at < 500 KB); cookies (sent on every request, no benefit).
- **Consequences:** No cross-device sync; clearing site data erases progress → mitigated by JSON export/import. Client is authoritative → no leaderboards (ADR-014). Excellent privacy and offline story. Growth path in `docs/11` §12.2.

## ADR-002 — Next.js (App Router) with TypeScript strict
- **Status:** Accepted, amended by ADR-018 (the server layer is NestJS; Next.js is the web app only)
- **Context:** Need SSG for fast, accessible content pages, API routes for the AI proxy, and a familiar stack.
- **Decision:** Next.js App Router, React Server Components by default, client islands for interaction, route handlers for the API.
- **Alternatives:** Vite SPA + separate server (two deployables, no SSG by default); SvelteKit/Remix/Astro (viable; chosen only if the team knows them better); plain static site (cannot host the secure AI proxy).
- **Consequences:** Single repo and deployable; server-rendered lesson text works without JS; framework upgrade discipline needed (pin majors). The architecture remains portable (ports/adapters).

## ADR-003 — Content as JSON, validated by schema at build time
- **Status:** Accepted
- **Context:** Medical accuracy and accessibility require enforceable rules (sources, text equivalents, review status).
- **Decision:** Lessons, cards, claims and tables are JSON files validated by a schema in CI and at build; invalid content fails the build; production refuses `draft` content.
- **Alternatives:** Markdown/MDX (harder to validate structure); headless CMS (extra service, auth, latency); database (needless).
- **Consequences:** Adding content = adding files; reviewers work in pull requests; tooling can compute `contentVersion`. Rich formatting is limited by design (plain-language rule).

## ADR-004 — Brier-based confidence scoring with a mercy factor
- **Status:** Accepted
- **Context:** The casino mechanic must teach calibration, not reward luck.
- **Decision:** Payout from a proper scoring rule normalised to a 50% baseline, with a loss-softening mercy factor per level (`docs/18` §1).
- **Alternatives:** Fixed win/lose stakes (rewards bold guessing); logarithmic scoring (unbounded loss at c = 1, harsh for beginners); three discrete bands with hand-tuned payouts (not provably honest).
- **Consequences:** Honest reporting is optimal at `m = 1`; leniency at lower levels slightly rewards overconfidence (quantified and tested). Needs a short in-product explanation of the rule.

## ADR-005 — Cash out or double down with a pot/bank split
- **Status:** Accepted
- **Context:** "Lose everything on failure" was proposed; it conflicts with accessibility, anxiety and learning research, but the tension is attractive.
- **Decision:** Chips are split into a safe bank and an at-risk pot. Passing offers cash-out or double-down; failing loses only the pot. Progress, XP, cards and rank are never lost. Optional opt-in hardcore mode is a stretch goal.
- **Alternatives:** Full reset on failure (harmful, high drop-off); no risk at all (no tension); timed pressure (excluded by accessibility).
- **Consequences:** Bounded, explainable risk; forfeit rule needed to stop refresh exploits (`docs/11` §6.3); config-driven multipliers.

## ADR-006 — LLM is grounded, validated and always optional
- **Status:** Accepted
- **Context:** Medical misinformation is the highest-impact failure; the demo must survive provider outages.
- **Decision:** The LLM only rewrites wording from curated content; numbers are computed by code; outputs pass schema, number, answer-preservation, language and safety validators; every role has a pre-written fallback; no tools or agency; refusal pre-filter for medical advice.
- **Alternatives:** Free-form chatbot (unsafe, unbounded cost); no AI (fails the challenge); fine-tuned model (out of scope).
- **Consequences:** Less "magic", much safer; validators and fallbacks cost build time; quality evaluated against golden sets (`docs/19` §9).

## ADR-007 — Redis-backed token buckets, cache and budgets
- **Status:** Accepted
- **Context:** Serverless instances do not share memory; limits and cache must be consistent enough to bound spend.
- **Decision:** Upstash Redis (HTTP) with an atomic token-bucket script, cost-weighted limits charged on cache miss, per-role budgets and a response cache; in-memory degraded mode with stricter caps.
- **Alternatives:** In-memory only (inaccurate across instances); platform-native rate limiting (less control over weights/budgets); database counters (slower, heavier).
- **Consequences:** One more dependency and failure mode (handled); clear cost ceiling; cache warm-up task before the event.

## ADR-008 — Vercel-style serverless hosting, with a container path
- **Status:** Accepted, partly superseded by ADR-018 (API on a container host, managed PostgreSQL)
- **Context:** Fast deploys, preview per PR, instant rollback, plus the jury's "run it" bonus.
- **Decision:** Primary: serverless platform in a Paris/Frankfurt region. Secondary: a documented container build with Redis via compose for local/VPS runs. Contingency: static export in AI-off mode.
- **Alternatives:** VPS only (slower setup, you operate it); other PaaS (equivalent).
- **Consequences:** Vendor-specific features avoided (portable code); function time limits shape timeouts (8 s LLM, 10 s route).

## ADR-009 — Service worker for offline and repeat visits
- **Status:** Accepted (scope may be cut to "should")
- **Context:** Content is static and the engine is local, so the app can work fully offline; supports the resilience story.
- **Decision:** Precache the shell and content; network-only for the API; update notice that never interrupts a Table; kill switch.
- **Alternatives:** No offline (simpler, weaker resilience); full workbox runtime caching of API (stale AI responses, complexity).
- **Consequences:** Caching bugs are possible; mitigated by versioned caches, update flow and kill switch.

## ADR-010 — Zustand with custom versioned persistence
- **Status:** Accepted
- **Context:** Small, slice-based global state with controlled persistence and migrations.
- **Decision:** Zustand store; business rules in pure reducers under `lib/`; persistence adapter with debounce, flush on `pagehide`, versioned migrations, per-slice repair.
- **Alternatives:** Redux Toolkit (heavier), React Context + reducer (re-render pitfalls at scale), generic persist middleware (less control over repair/migrations).
- **Consequences:** Small bundle; custom persistence code needs thorough tests (`UT-STATE`).

## ADR-011 — Tailwind with CSS-variable design tokens and theme matrix
- **Status:** Accepted
- **Context:** Need consistent themes (light/dark/high-contrast × casino/calm) with measurable contrast.
- **Decision:** Tokens as CSS variables; themes swap variables; Tailwind references tokens; no runtime CSS-in-JS.
- **Alternatives:** CSS Modules (fine, less ergonomic for tokens); component-library theming (heavier, harder to control a11y).
- **Consequences:** Contrast must be verified per token pair per theme and recorded (`docs/06`).

## ADR-012 — Testing stack and gates
- **Status:** Accepted
- **Context:** Rules must be provable; accessibility is the theme.
- **Decision:** Vitest + fast-check (unit/property), Testing Library + axe (components), Playwright + axe (e2e), fake provider and fake clock/RNG, k6-style load plans, CI gates in `docs/19` §12.
- **Alternatives:** Jest (equivalent), Cypress (equivalent), manual only (insufficient).
- **Consequences:** Initial setup cost; strong evidence for the jury.

## ADR-013 — Anonymous HMAC-signed session tokens
- **Status:** Accepted
- **Context:** Need a stable key for per-browser rate limiting without accounts or cookies.
- **Decision:** Stateless tokens (`sid`, `iat`, `exp`, `kid`) signed with HMAC-SHA256, 2 h TTL, dual-key rotation, minting rate-limited per IP hash.
- **Alternatives:** Cookies (ambient credentials, CSRF surface, consent considerations); IP-only limiting (breaks for classrooms/NAT); CAPTCHA (accessibility harm); server-side session store (state, cost).
- **Consequences:** Tokens are mintable by scripts; mitigated by IP limits and a global budget (`docs/12` §3.5).

## ADR-014 — No accounts and no public leaderboards
- **Status:** Accepted
- **Context:** Minors, privacy, accessibility and the absence of server-side validation.
- **Decision:** No accounts and no public rankings in this version; private progress only.
- **Alternatives:** Leaderboards (need server validation and moderation, discourage beginners); accounts (data protection scope).
- **Consequences:** Simpler and safer; revisit with Phase 2 design if classroom mode is added.

## ADR-015 — "The game never waits on the AI"
- **Status:** Accepted
- **Context:** LLM latency and failures are unpredictable; the learner's flow must stay smooth.
- **Decision:** Correctness, payouts and base explanations are local and immediate; AI output enhances later or not at all; all AI calls have short timeouts and local fallbacks.
- **Alternatives:** Block on AI (fragile, slow); stream AI (complexity, accessibility of streaming text).
- **Consequences:** The UI supports late-arriving text politely (live regions); fallback content must be good.

## ADR-016 — AI endpoints accept ids, not text
- **Status:** Accepted
- **Context:** Free-form client text enables prompt injection, cache-busting and cost abuse.
- **Decision:** `/ai/*` endpoints take content ids and bounded enums; the server rebuilds prompts from bundled content. The only free-text endpoint (`/ai/ask`) is optional, strictly bounded and separately limited.
- **Alternatives:** Client sends question text (simpler, unsafe).
- **Consequences:** Client and server must share content versions (`X-Content-Version`); tiny, boundable cache key space.

## ADR-017 — Single root localStorage document
- **Status:** Accepted
- **Context:** localStorage has no transactions.
- **Decision:** Keep related state in one JSON document for atomic writes; attempts in a separate capped key.
- **Alternatives:** One key per slice (risk of partial writes, inconsistent wallet/progress).
- **Consequences:** Whole-document rewrites (small, debounced); per-slice repair logic needed.

## ADR-018 — Adopt the team's NestJS + Prisma + PostgreSQL stack (D5)
- **Status:** Accepted (pending the team's confirmation of the items in `docs/24` §17)
- **Context:** The repository `nuit-musee` already contained a Next.js web app, a NestJS API and a Prisma/PostgreSQL schema when our earlier database-free design was reconciled with it.
- **Decision:** Build on that stack. Museum content is served from PostgreSQL; learner state stays in the browser; AI, sessions, rate limiting and reports are Nest modules.
- **Alternatives:** Rewrite to a database-free Next.js app (discards a teammate's work, no benefit for the subject); static-only museum (loses visitor proposals, tours and filtering).
- **Consequences:** More moving parts (database, API host); the demo needs `docker compose`; mitigated by the snapshot fallback and fake-AI mode. Supersedes parts of ADR-001, 002 and 008.

## ADR-019 — Reviewed JSON seed as the source of truth, with a web snapshot
- **Status:** Accepted
- **Context:** Medical and fiction rules need reviewable, validated content; the demo must work when the API or database is down.
- **Decision:** Curated content is JSON in `packages/content`, validated in CI, seeded idempotently into PostgreSQL and exported as a committed snapshot that the web uses when the API is unreachable. A freshness check keeps the snapshot equal to the seed.
- **Alternatives:** Edit content directly in the database (no review, no offline fallback); fetch-only web (breaks when the API fails).
- **Consequences:** Two representations to keep in sync (enforced by CI); proposals are the only data that is database-only.

## ADR-020 — Shared pure engine and content packages (workspaces)
- **Status:** Accepted
- **Context:** The rules (scoring, pot, mastery) and the content schemas are needed by both web and API.
- **Decision:** `packages/engine` (pure, dependency-free) and `packages/content` (zod schemas, data, validator) in an npm-workspaces monorepo with a single lockfile.
- **Alternatives:** Duplicate code in both apps (drift); publish packages (overkill).
- **Consequences:** Requires a coordinated change to the existing per-app lockfiles (`docs/24` §4.1); boundary lint rules enforce the dependency directions.

## ADR-021 — Direct browser-to-API calls with a strict CORS allowlist
- **Status:** Accepted
- **Context:** The API is now a separate origin; per-client rate limiting needs the real client IP.
- **Decision:** The browser calls the API directly; exact-origin CORS, no credentials, an origin guard on state-changing and AI routes; the API refuses to start in production without `CORS_ORIGIN`.
- **Alternatives:** Proxy through the web host (hides the API but obscures client IPs and adds a hop); wildcard CORS (the unsafe default found in the repository).
- **Consequences:** CSP `connect-src` lists the API origin; the Fetch-Metadata same-origin check is dropped.

## ADR-022 — Test tooling split: Jest in the API, Vitest elsewhere
- **Status:** Accepted
- **Context:** The API already ships with Jest and supertest; web, engine and content benefit from Vitest.
- **Decision:** Keep Jest in `apps/api`; use Vitest, Testing Library, fast-check and Playwright for the rest.
- **Alternatives:** Unify on one runner (migration churn for no product benefit).
- **Consequences:** Two configurations; CI runs both; shared fixtures live in `packages/content`.

## ADR template

```
## ADR-0NN — Title
- Status: Proposed | Accepted | Superseded by ADR-0MM
- Context: what forces are at play
- Decision: what we do
- Alternatives: what we did not choose and why
- Consequences: good, bad, follow-ups
```
