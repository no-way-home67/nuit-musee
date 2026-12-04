# 24 — Stack reconciliation with the team repository (Decision D5)

On 2026-12-03 the team's repository `no-way-home67/nuit-musee` already contained a monorepo (Next.js web app, NestJS API, Prisma schema for PostgreSQL). Our earlier documents (`docs/10`–`22`) assumed a **database-free, Next.js-only** architecture. This document reconciles the two. **Where it conflicts with `docs/10`–`22`, this document wins for architecture, hosting, repository layout and tooling.** Product framing is in `docs/23`; rules for medical safety, accessibility, AI, rate limiting and scoring are unchanged.

## 1. What the repository contained when we read it

| Area | Found (read via the team's GitHub access, 4 commits, one branch `main`) |
|---|---|
| Layout | `apps/web` and `apps/api`; no root `package.json`; each app has its own lockfile |
| Web | Next.js 16.5, React 19, Tailwind 4, TypeScript; placeholder home page; `lang="fr"`; a generated `AGENTS.md` telling agents to read the framework docs in `node_modules` before writing code |
| API | NestJS 11, Prisma 6, PostgreSQL, `@nestjs/config`, Jest + supertest tooling; controllers for `rooms` and `exhibits`; CORS from `CORS_ORIGIN` |
| Models | `Room` (slug, name, description, color, order), `Exhibit` (slug, title, year, summary, story, inventor, imageUrl, imageAlt, room), `Tour` / `TourStep` (guided visits), `Proposal` (visitor-suggested exhibit with a status) |
| Endpoints | `GET /rooms`, `/rooms/:slug`, `/exhibits` (filters `q`, `room`, `year`), `/exhibits/:slug` |
| Missing | Tests, CI, seed data, validation pipe, pagination, rate limiting, global prefix/versioning, any casino/AI feature, a documented way to run everything |

## 2. Decision D5 and what it changes

| Topic | Before (docs 10–22) | After (D5) |
|---|---|---|
| Repository | Single Next.js app | **npm-workspaces monorepo**: `apps/web`, `apps/api`, `packages/engine`, `packages/content` |
| Server code | Next route handlers + `server/` | **NestJS modules** in `apps/api` |
| Museum content serving | JSON bundled into the web build | **PostgreSQL via Prisma**, served by the API; JSON seed remains the reviewed source of truth (§6) |
| Learner progress | localStorage | **Unchanged** (localStorage; no accounts, no personal data) |
| AI items source | Bundled content | **Unchanged**: the API loads quiz items from the bundled `packages/content`, not from the database, so a DB outage does not break AI or Tables |
| Hosting | Serverless web + API routes | **Web** on a static/serverless host, **API** on a container host, **managed PostgreSQL**, optional Redis |
| CORS | Same-origin only | **Strict allowlist CORS**, no wildcard, no credentials (§8.4) |
| Engine | `lib/` inside the web app | **`packages/engine`** shared by web (and API for server-side checks) |
| Tests | Vitest everywhere | **Jest + supertest** in `apps/api` (already configured); **Vitest** in web, engine and content |
| Demo | One command, works offline | **`docker compose up`** starts db, redis, api, web with seeded data; web falls back to a static snapshot if the API is down |

Unchanged: the casino/quiz rules (`docs/03`, `docs/18`), AI design and guardrails (`docs/05`), accessibility (`docs/06`, `docs/17`), security principles (`docs/15`), rate-limit and budget design (`docs/13`), observability (`docs/16`), scoring, fiction rules (`docs/23` §8).

## 3. Target architecture

```mermaid
flowchart TB
  subgraph Browser
    Web[Next.js web app<br/>UI + engine + localStorage]
  end
  subgraph WebHost[Web host]
    SSG[Static pages + snapshot.json]
  end
  subgraph ApiHost[API host - container]
    API[NestJS API<br/>content, session, AI, report, health]
  end
  PG[(PostgreSQL<br/>museum content + proposals)]
  R[(Redis<br/>limits, budget, cache)]
  LLM[LLM provider]
  Web --> SSG
  Web -->|CORS allowlist, /api/v1| API
  SSG -.->|build time, if API_URL set| API
  API --> PG
  API --> R
  API --> LLM
```

### 3.1 Data ownership

| Data | Owner | Reason |
|---|---|---|
| Curated museum content (wings, rooms, exhibits, sources, cards, claims, tables) | **JSON seed in `packages/content`** (reviewed in pull requests) → loaded into PostgreSQL → exported to a snapshot for the web | Review workflow, validation, offline fallback |
| Runtime museum data served to the web | PostgreSQL (read-only for visitors) | Query, filter, timeline, tours |
| Visitor proposals | PostgreSQL only | The only visitor-generated data |
| Quiz hands used by Tables and AI | Bundled `packages/content` (import) in web and API | Works without DB; server rebuilds prompts from ids |
| Learner state (progress, chips, mastery) | Browser localStorage | Privacy, no accounts |
| Rate-limit counters, budgets, AI cache | Redis (or in-memory when absent) | Ephemeral |

## 4. Repository layout and tooling

```
nuit-musee/
  package.json              workspaces: apps/*, packages/*  (single root lockfile)
  docker-compose.yml        db, redis, api, web (spec in §11.3)
  .github/workflows/        CI (spec in §12)
  docs/                     all project documents (this folder, added by pull request)
  CLAUDE.md, README.md
  apps/
    web/                    Next.js (src/app, src/components, src/hooks, src/store, src/adapters, src/i18n, src/styles)
    api/                    NestJS (src/<module>, prisma/, scripts/)
  packages/
    engine/                 pure TypeScript game engine (docs/18); Vitest
    content/                zod schemas, JSON seed data, validator, snapshot exporter; Vitest
```

### 4.1 Workspace migration (needs the API author's agreement)

1. Add a root `package.json` declaring `workspaces: ["apps/*", "packages/*"]` and root scripts that delegate to workspaces.
2. Delete the two per-app lockfiles **only after** the owner of the repo agrees, then run one root install to create a single lockfile; commit it in the same pull request.
3. Add `packages/engine` and `packages/content` with their own `package.json` (name, `main`/`types`, a `build` or direct TypeScript source consumption configured in both apps' TypeScript settings).
4. Verify: `npm run build` at the root builds all workspaces; `npm run test` runs every workspace's tests.

Risk: this touches files the teammate is actively editing. Do it as the **first** pull request after agreeing, and ask everyone to rebase.

### 4.2 Root scripts (names fixed so docs and CI agree)

| Script | Does |
|---|---|
| `lint`, `typecheck`, `build`, `test`, `test:ci` | Run the same script in every workspace that defines it |
| `content:validate` | Validate `packages/content` data (schemas, ids, fiction rules, sources) |
| `content:snapshot` | Export the validated content to `apps/web/src/content/snapshot.json` (and write its hash) |
| `db:migrate` | `prisma migrate deploy` for `apps/api` |
| `db:seed` | Idempotent seed from `packages/content` |
| `e2e` | Playwright against the compose stack |
| `dev` | Run web and API together (documented in README) |

### 4.3 Test tooling split

| Workspace | Runner | Why |
|---|---|---|
| `apps/api` | Jest + supertest (already configured, `*.spec.ts` under `src`, e2e under `test`) | Nest's default; no churn |
| `apps/web`, `packages/engine`, `packages/content` | Vitest, Testing Library, fast-check; Playwright for e2e | Matches `docs/19` |

## 5. Path mapping (older documents → repository)

| Older docs say | Now means |
|---|---|
| `lib/<name>.ts` | `packages/engine/src/<name>.ts` |
| `tests/unit/<name>.test.ts` for engine code | `packages/engine/test/<name>.test.ts` |
| `store/`, `hooks/`, `adapters/`, `components/`, `i18n/`, `styles/`, `public/`, `app/` (pages) | `apps/web/src/<same>` (public assets in `apps/web/public`) |
| `content/` | `packages/content/` (`data/` for JSON, `src/` for schemas and scripts) |
| `server/<name>` and `app/api/v1/...` | `apps/api/src/<module>/...` (see §9) |
| `tests/component`, `tests/e2e` for web | `apps/web/tests/...` |
| `tests/contract`, server unit tests | `apps/api/src/**/*.spec.ts` and `apps/api/test/*.e2e-spec.ts` (Jest) |
| `scripts/validate-content.ts`, `scripts/warmup.ts` | `packages/content/src/validate.ts` and `apps/api/scripts/warmup.ts` |
| `middleware.ts` (Next, for the API) | Nest middleware, guards and a global exception filter |
| Vercel route handlers, `maxDuration` | Nest controllers; request timeout set in the API host and in the LLM adapter (8 s) |

## 6. Content: one source of truth, three consumers

```mermaid
flowchart LR
  A[packages/content/data/*.json<br/>reviewed in PRs] --> V[validate: schemas, ids, fiction rules, sources]
  V --> S[db:seed -> PostgreSQL]
  V --> N[content:snapshot -> apps/web/src/content/snapshot.json]
  V --> B[bundled import for engine, Tables and AI]
  S --> API[API museum endpoints]
  API --> Web1[Web: live data]
  N --> Web2[Web: fallback and static build]
```

Rules:
1. Authors edit **JSON**; reviewers review JSON diffs; CI validates (`docs/04`, `docs/23` §8).
2. `db:seed` is **idempotent** (upsert by `slug`) and aborts on validation errors. It never deletes visitor proposals.
3. `content:snapshot` output is committed; CI fails if the committed snapshot's hash differs from a fresh export (**freshness check**).
4. The web build prefers `API_URL` (build-time fetch). If `API_URL` is unset or unreachable, it uses the snapshot. At runtime, the web calls the API for live data and **falls back to the snapshot** on network error or 5xx.
5. `contentVersion` (hash of the validated data) is stored in the database (`ContentMeta`) and sent as `X-Content-Version` so client and API can detect drift (`docs/12`).
6. The database is therefore **rebuildable from the repository** except for proposals.

## 7. Prisma schema: target model

Existing models are kept; additions are marked **new**. The existing initial migration stays; changes are made in new migrations (expand → backfill → constrain).

### 7.1 Enums (new)

`Realness { REAL, IMAGINED }`, `Level { EASY, INTERMEDIATE, ADVANCED }`, `ReviewStatus { DRAFT, REVIEWED }`, `WingStatus { BUILT, LOCKED }`, `ProposalStatus { PENDING, APPROVED, REJECTED }`.

### 7.2 Models

| Model | Fields | Notes |
|---|---|---|
| **Wing** (new) | `id`, `slug` unique, `name`, `description`, `order`, `status: WingStatus` | `LOCKED` wings have no exhibits |
| **Room** (extend) | existing `id`, `slug` unique, `name`, `description`, `color`, `order`; **new** `wingId` (FK Wing), `blurb` | `color` must never be the only signal in the UI |
| **Exhibit** (extend) | existing `id`, `slug` unique, `title`, `year`, `summary`, `story`, `inventor`, `imageUrl?`, `imageAlt?`, `roomId`; **new** `level: Level`, `realness: Realness`, `fictionNote?`, `blurb` (≤ 160), `readingLevel`, `durationMin`, `reviewStatus`, `stepsJson` (Json, lesson steps per `docs/04`), `tableJson` (Json, Table hands per `docs/04`), `cardSlug` | `@@unique([roomId, level])`; indexes on `year`, `roomId`; for imagined exhibits `inventor` must be a fictional name |
| **Source** (new) | `id`, `slug` unique, `title`, `publisher`, `url?`, `licence?`, `accessedAt` | Only real, verified URLs |
| **ExhibitSource** (new) | `exhibitId`, `sourceId` (composite key) | Many-to-many |
| **Card** (new) | `id`, `slug` unique, `term`, `tier: Level`, `definition`, `example`, `exhibitId` | One card earned per exhibit |
| **Claim** (new) | `id`, `slug` unique, `text`, `realness`, `flaw?`, `explanation`, `exhibitId?`, `sourceId?` | For « Réel ou imaginé ? » and Bluff hands |
| **Tour / TourStep** (existing) | unchanged; add `Tour.level: Level?` | Guided visits by Mémo |
| **ContentMeta** (new) | `id` (singleton), `contentVersion`, `seededAt` | Drift detection |
| **Proposal** (extend) | existing `id`, `title`, `year`, `description`, `status`, `createdAt`; **new** `status` becomes enum `ProposalStatus`, `updatedAt`, `moderationNote?` | Public submit only creates `PENDING`; never public until `APPROVED` |

### 7.3 Constraints that Prisma cannot express (added in a raw-SQL migration)

1. `CHECK (year BETWEEN 2006 AND 2046)` on `Exhibit` and `Proposal`.
2. `CHECK ((year <= 2026 AND realness = 'REAL') OR (year >= 2027 AND realness = 'IMAGINED'))` on `Exhibit` (the date rule, `docs/23` §8).
3. `CHECK ((realness = 'IMAGINED') = (fictionNote IS NOT NULL))` on `Exhibit`.
4. `CHECK (imageUrl IS NULL OR imageAlt IS NOT NULL)` on `Exhibit` (alt text required with an image).
5. `CHECK (char_length(blurb) <= 160)`.
6. Real exhibits need at least one `ExhibitSource`: enforced by the validator and the seed (not by a DB constraint).
7. Indexes: `Exhibit(year)`, `Exhibit(roomId)`, `Proposal(status, createdAt)`, unique slugs.

### 7.4 Migration plan from the existing schema

1. **Expand:** add enums, `Wing`, new nullable columns, new tables.
2. **Backfill:** create the `sante` wing and locked wings; set `Room.wingId`; set defaults for existing rows (`level = EASY`, `realness` from `year`, `blurb` from `summary` truncated).
3. **Constrain:** make `wingId`, `level`, `realness`, `blurb` NOT NULL; add the raw-SQL CHECKs and unique constraints.
4. Each step is its own migration; all are **backward compatible** with the previous API release (expand/contract), so the API can be deployed before or after.
5. Verify in CI: migrate from scratch; `prisma migrate diff` shows no drift; seed runs; constraints reject bad rows (tests in §15).

### 7.5 Seed behaviour

Reads and validates `packages/content/data`, then in one transaction upserts wings, rooms, sources, exhibits (with join rows), cards, claims, tours, and `ContentMeta`. Refuses to run in production unless `ALLOW_SEED=true`. Idempotent: running twice leaves identical data and does not touch `Proposal`.

## 8. API surface

### 8.1 Prefix, versioning, format

- Global prefix **`/api/v1`** (the existing controllers are mounted under it; unversioned routes are removed once the web is updated).
- JSON only; errors as RFC 9457 problem details through a **global exception filter** (`docs/12` §1.4); no stack traces or Prisma errors leak.
- **Validation:** zod schemas shared from `packages/content` / the API's own DTO module through a small `ZodValidationPipe` (no class-validator, so web and API share one schema language). Unknown fields rejected; ids slug-patterned.
- Response envelope for AI endpoints as in `docs/12`; plain JSON with `Cache-Control` for museum reads.

### 8.2 Museum content endpoints (public, read-only)

| Method | Path | Query | Notes |
|---|---|---|---|
| GET | `/wings` | — | Wings with status and room counts |
| GET | `/wings/:slug` | — | Wing with rooms |
| GET | `/rooms` | `wing` | Rooms ordered by `order` |
| GET | `/rooms/:slug` | — | Room with exhibits by year; no `stepsJson`/`tableJson` in the list |
| GET | `/exhibits` | `q` (≤ 80 chars), `room`, `wing`, `year` (2006–2046), `realness`, `level`, `limit` (≤ 50, default 20), `cursor` | Cursor pagination on `(year, id)`; returns summary fields only |
| GET | `/exhibits/:slug` | — | Full exhibit including steps, sources, card, fiction fields; `tableJson` **not** returned (Tables come from the bundled content) |
| GET | `/timeline` | `wing`, `realness` | All exhibits ordered by year with minimal fields (title, year, realness, wing, slug) |
| GET | `/tours`, `/tours/:slug` | — | Guided visits with ordered steps |
| GET | `/content/version` | — | `{ contentVersion, seededAt }` |

Caching: `Cache-Control: public, max-age=60, s-maxage=300, stale-while-revalidate=600` and an `ETag`; the web treats 5xx as "use snapshot".

### 8.3 Other endpoints (as `docs/12`, now Nest controllers)

`POST /session`, `POST /ai/feedback`, `/ai/variant`, `/ai/calibration`, `/ai/explain`, `/ai/bluff`, `/ai/ask` (optional), `POST /report`, `GET /health`, `GET /health/ready` (now also pings Postgres). Behaviour, limits, errors and cost weights are unchanged.

**Visitor proposals (could):** `POST /proposals` with `title` (≤ 80), `year` (2006–2046), `description` (≤ 600), plus an empty honeypot field; creates `PENDING`; rate limit 3 per hour per session and per IP hash; text normalised, control characters rejected, treated as plain text everywhere it is displayed; `202` response with no echo of content. `GET /proposals` is **not public**. Moderation is done by the team directly in the database (no admin UI tonight). Approved proposals become exhibits only through the seed workflow (reviewed JSON), never automatically.

### 8.4 CORS and browser calls

- The browser calls the API directly at `NEXT_PUBLIC_API_URL` (needed for accurate per-client rate limiting and to avoid an extra proxy hop).
- Nest `enableCors` with **exact origins** from `CORS_ORIGIN` (comma list), `methods: GET, POST`, headers `Content-Type, Authorization, X-Request-Id, X-Content-Version`, **no credentials**, `maxAge` 600 s. If `CORS_ORIGIN` is unset, the API refuses to start in production and allows only `http://localhost:3000` in development (fixing the current default of reflecting every origin).
- An **origin guard** additionally rejects state-changing and AI requests whose `Origin` is missing or not in the allowlist (403 `forbidden_origin`). This replaces the earlier "same-origin only" rule: `Sec-Fetch-Site: cross-site` is now normal for web → API calls, so the Fetch-Metadata check is dropped for this API.
- Web CSP: `connect-src 'self'` plus the exact API origin.
- Client IP: the API trusts forwarded headers only for `TRUSTED_PROXY_HOPS` hops from its own platform proxy; otherwise it uses the socket address (`docs/13` §15).

## 9. Nest module layout and request pipeline

| Module | Responsibility |
|---|---|
| `ConfigModule` | Env loading and **fail-fast validation** (`docs/14` §3, plus the variables in §11.2) |
| `PrismaModule` | Prisma client, connection lifecycle, statement timeout |
| `ContentModule` | Wings, rooms, exhibits, timeline, tours, version; read-only |
| `ProposalsModule` (could) | Submit-only endpoint, validation, moderation status |
| `SessionModule` | HMAC session tokens (mint and verify), key rotation |
| `SecurityModule` | Security headers middleware, CORS/origin guard, global exception filter, request-id middleware |
| `RateLimitModule` | Token-bucket store (Redis and in-memory), L1 guard, weighted cost API used by the AI service |
| `AiModule` | `AiPipelineService`, providers (real and fake), validators, pre-filter, prompt builder, cache, singleflight, budget, breaker, bulkhead |
| `ReportModule` | `POST /report` |
| `HealthModule` | Liveness and readiness (DB, Redis, config) |
| `LoggerModule` | JSON structured logs with redaction (`docs/16`) |

### 9.1 Request lifecycle in Nest terms

Nest runs **middleware → guards → interceptors → pipes → handler**. Our required order (Decision D2: validate → token → L1 limiter → cache lookup → on miss only: cost limiter → budget → singleflight → breaker → bulkhead → provider → validate output → cache set) cannot be expressed purely with guards, because guards run **before** pipes. Therefore:

| Stage | Where |
|---|---|
| Request id, security headers | Middleware |
| Origin check, L1 request limiter, session verification | Guards (cheap, no body parsing) |
| Body validation (zod) | Pipe |
| Cache lookup, then cost limiter, budget, singleflight, breaker, bulkhead, provider, output validation, cache set | **Inside `AiPipelineService.run(role, input, session)`** called by the controller |
| Problem+json mapping | Global exception filter |
| Latency/log line | Interceptor |

Because the service owns the order, tests can assert it directly (cache hits never consume AI-cost units).

## 10. Web ↔ API integration

| Concern | Rule |
|---|---|
| Env | `API_URL` (server-side fetch at build/SSR), `NEXT_PUBLIC_API_URL` (browser calls) |
| Data fetching | Server Components/SSG fetch museum content with `API_URL`; on failure use the snapshot. Client components calling AI use the `AiClient` adapter (`docs/17` §12) against `NEXT_PUBLIC_API_URL` |
| Types | The web imports types and zod schemas from `packages/content` and `packages/engine`, never Prisma types |
| Timeouts | 5–6 s for AI (unchanged); 3 s for live museum reads, then snapshot |
| Offline | Service worker precaches the snapshot-based pages; API calls are network-only |
| Cross-origin | CORS rules in §8.4; no cookies, so `credentials: omit` |

## 11. Infrastructure

### 11.1 Environments and hosting

| Environment | Web | API | Database | Redis |
|---|---|---|---|---|
| local | `next dev` or compose | `nest start --watch` or compose | Compose Postgres | Compose Redis (optional) |
| preview (PR) | Preview deployment | Shared staging API (or none: preview uses the snapshot) | Staging DB | Staging Redis |
| production | Static/serverless host, CDN | Container host (one or two instances, health-checked) | Managed PostgreSQL with backups | Managed Redis (optional) |

Hosting choices are made by the team (**verify** free-tier limits and regions; prefer EU, close to users). The API is long-lived (a container), not a serverless function.

### 11.2 New or changed environment variables

| Variable | Scope | Notes |
|---|---|---|
| `DATABASE_URL` | api, **secret** | Connection string; app role with least privilege |
| `DATABASE_MIGRATE_URL` | CI/release, **secret** | Separate migrator role (DDL); not given to the running app |
| `DB_POOL_MAX`, `DB_STATEMENT_TIMEOUT_MS` | api | e.g. pool 10, timeout 3000 |
| `CORS_ORIGIN` | api | Exact origins, comma-separated; required in production |
| `PORT` | api | Default 3001 |
| `API_URL`, `NEXT_PUBLIC_API_URL` | web | See §10 |
| `ALLOW_SEED` | api | `true` only in non-production or deliberate one-off |
| `SEED_ON_START` | compose/dev only | Runs migrate and seed at container start |
| All variables in `docs/14` §3 | api | Previously web-server variables now belong to the **API** (LLM, session secrets, Redis, budgets, limits, `TRUSTED_PROXY_HOPS`); the web keeps only `NEXT_PUBLIC_*` and build flags |

### 11.3 Compose stack (specification)

| Service | Image/build | Ports | Depends on | Health |
|---|---|---|---|---|
| `db` | PostgreSQL | 5432 (internal) | — | `pg_isready` |
| `redis` | Redis (password) | 6379 (internal) | — | `PING` |
| `api` | Build `apps/api` | 3001 | db (healthy), redis | `GET /api/v1/health` |
| `web` | Build `apps/web` | 3000 | api | `GET /` |

Startup: `api` runs `prisma migrate deploy` then the seed when `SEED_ON_START=true`. One command (`docker compose up`) must yield a working, seeded museum with AI in **fake or fallback mode** (no key needed). The README documents it; this is the demo-bonus path.

### 11.4 Release order and rollback

1. Run migrations with the migrator role (expand/contract only: each release's schema works with the previous API).
2. Deploy the API; wait for `/health/ready`.
3. Deploy the web.
4. Roll back by re-deploying the previous API/web images; never roll back migrations destructively (forward-fix instead).

### 11.5 Backup and recovery

Content is reproducible from the repository (seed). **Proposals** are the only data not reproducible: rely on the managed database's automated backups; RPO = the provider's backup interval; RTO = restore or re-provision + migrate + seed (< 30 minutes). Document the restore steps in the runbook.

## 12. CI/CD changes

| Job | Runs | Fails when |
|---|---|---|
| install | One root install from the single lockfile | Lockfile out of date |
| lint + typecheck | Every workspace | Any error |
| boundaries | Import rules (§13) | Forbidden import |
| content | `content:validate`, snapshot freshness | Any violation |
| unit (engine, content, web) | Vitest with coverage thresholds from `docs/19` §12 | Test or threshold fails |
| api | Jest unit + supertest e2e with a **Postgres service container**: migrate from scratch, seed, constraint tests | Any failure |
| prisma | `prisma validate`, drift check (`migrate diff`) | Schema/migration mismatch |
| build | Build all workspaces; bundle budgets (`docs/16`); client-bundle secret scan | Failure/exceeded |
| security | Dependency audit, secret scan | High/critical finding |
| e2e | Playwright against the **compose stack** (self-contained, deterministic, fake AI) | Test or axe failure |
| deploy preview/staging | Web preview; API staging if configured | Failure |
| smoke | `/api/v1/health/ready`, one museum read, one fallback path | Failure |
| promote | On `main`: release order of §11.4 | Any check red |

## 13. Boundary rules (updated)

| Package | May import | Must not import |
|---|---|---|
| `packages/engine` | Nothing outside itself (no React, DOM, Node I/O, `Date.now`, `Math.random`) | web, api, content |
| `packages/content` | zod; `packages/engine` types only | web, api, Prisma |
| `apps/web` | `packages/engine`, `packages/content` | `apps/api`, Prisma, `server-only` secrets |
| `apps/api` | `packages/engine`, `packages/content`, Prisma | `apps/web` |

The web never receives API secrets; the API never renders UI.

## 14. Security addenda (see also `docs/15`)

| Concern | Control |
|---|---|
| SQL injection | Prisma parameterised queries only; no string-built SQL; any raw SQL is limited to migrations |
| Least privilege | Separate DB roles: `migrator` (DDL, used in CI/release) and `app` (DML only); no superuser in the app |
| Heavy queries | Pagination limit ≤ 50; `q` ≤ 80 chars; statement timeout; `year` range validated; ILIKE search is acceptable at this scale (tens of rows) but revisit if content grows |
| Visitor-generated content | Proposals: strict schema, plain-text only, never auto-published, honeypot, rate limit, no personal data requested, UI warning not to enter personal data, retention 90 days for rejected items |
| CORS | Exact allowlist, no credentials, refuse start without `CORS_ORIGIN` in production |
| Error leakage | Global exception filter returns problem+json; Prisma and stack details are logged server-side only |
| Secrets | `DATABASE_URL` never logged; separate per environment; rotated on leak |
| Security headers | Applied by API middleware (API responses) and by the web host/Next config (pages, CSP with the API origin in `connect-src`) |
| Seed safety | `ALLOW_SEED` required in production; seeding never deletes proposals |

## 15. Observability and testing addenda

**Observability:** add `db.error` and `db.slow` log events, a readiness check for Postgres (`SELECT 1` ≤ 300 ms), and database latency and pool-usage lines in the dashboard (`docs/16` §7). Alerts: DB errors sustained, readiness `degraded` for > 2 minutes.

**Testing:**

| Area | Tests |
|---|---|
| Migrations | Apply from an empty database; no schema drift; each CHECK rejects bad rows (year 2005 and 2047; real exhibit with year 2030; imagined without `fictionNote`; image without alt; blurb > 160) |
| Seed | Idempotent (twice = same rows); aborts on invalid content; never deletes proposals; production requires `ALLOW_SEED` |
| Endpoints | Filters, pagination cursor stability, `limit` > 50 rejected, `q` > 80 rejected, 404 for unknown slug, problem+json shape, cache headers/ETag |
| CORS/origin | Allowed origin passes preflight; unknown origin rejected; missing `CORS_ORIGIN` fails startup in production |
| Pipeline order | Cache hit consumes zero AI-cost units; miss consumes weighted units (service-level tests) |
| Fallback | API down or 5xx → web serves the snapshot; snapshot hash matches seed export |
| Proposals | Valid → 202 and `PENDING`; honeypot filled → silently dropped; over rate limit → 429; list endpoint not public |
| Compose | `docker compose up` yields a healthy, seeded stack (smoke in CI) |

## 16. Failure modes added by the database

| Failure | Effect | Response |
|---|---|---|
| Postgres down | Museum content endpoints return 503; readiness `degraded` | Web uses the snapshot; AI and Tables unaffected (they use bundled content) |
| Slow query | Latency spike | Statement timeout, pagination, log `db.slow` |
| Bad migration | API fails to start | Do not deploy; roll back images; forward-fix migration |
| Content drift (DB vs bundle) | Mismatched ids/text | `contentVersion` mismatch → fallback; reseed |
| Seed in production by mistake | Overwrites curated rows | `ALLOW_SEED` guard; seed is idempotent and only upserts curated tables |

## 17. Decisions that need the team's agreement

1. **Workspaces and a single lockfile** (changes files the API author owns). Recommended.
2. **JSON seed as the source of truth** with the snapshot fallback (versus editing content directly in the database). Recommended for review, validation and offline demo.
3. **Direct browser → API with CORS allowlist** (recommended) versus proxying through the web host.
4. **Jest in `apps/api`, Vitest elsewhere** (recommended; no churn) versus unifying.
5. **Where to host** web, API, Postgres and Redis, and who owns the accounts.
6. **Proposals:** build the public submit endpoint tonight (could) or leave the model unused.

## 18. Impact on the documents

| Document | Treatment |
|---|---|
| `docs/10`, `11`, `12`, `13`, `14`, `15`, `16`, `17`, `19` | Callout at the top and a **D5 addendum** at the end; conflicting statements are superseded by this document (CORS in `docs/12`, hosting in `docs/14`, server paths everywhere) |
| `docs/20` | ADR-018 to ADR-022 added; ADR-001, 002, 008 marked amended |
| `docs/21` | New concepts added |
| `docs/22` | Decision D5 with path mapping and the changed/added tasks; cut line added |
| `docs/07` | Pointer to `docs/22` for the current backlog |
| `CLAUDE.md`, `README.md`, `docs/23` | Stack, structure and open items updated |
