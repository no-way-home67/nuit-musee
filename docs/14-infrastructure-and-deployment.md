# 14 — Infrastructure and deployment

> **D5 (`docs/24` §11–12) supersedes this document where they conflict.** Deployables: web (static/serverless host) and API (container host), plus managed PostgreSQL and optional Redis. Local and demo: `docker compose up` (db, redis, api, web), seeded, AI in fake/fallback mode. LLM, session, Redis, budget, limit and proxy variables now belong to the **API**; add `DATABASE_URL`, `DATABASE_MIGRATE_URL`, `CORS_ORIGIN`, `PORT`, `API_URL`, `NEXT_PUBLIC_API_URL`, `ALLOW_SEED`, `DB_POOL_MAX`, `DB_STATEMENT_TIMEOUT_MS`. CI jobs and release order (migrate → API → web, expand/contract migrations only) are in `docs/24` §11.4 and §12. Backups: managed database backups cover proposals; curated content is rebuilt from the repository. Added runbooks: database down (web serves the snapshot), bad migration (roll back images, forward-fix), accidental production seed (`ALLOW_SEED` guard; the seed is idempotent). Option C (static export) remains the AI-off and snapshot-only emergency mode.

How the system is hosted, configured, built, released, monitored and recovered. Written as specification (tables and steps); configuration files are created later from this document. Items marked **verify** depend on the team's accounts and should be checked, not assumed.

## 1. Environments

| Environment | Purpose | URL pattern | AI | Redis | Draft content | Notes |
|---|---|---|---|---|---|---|
| **local** | Development | `http://localhost:3000` | Real key optional; default **no key (fallback mode)** | Optional (in-memory fallback) | Allowed | `DEMO_MODE` seeds a profile |
| **preview** | One per pull request | `*-git-<branch>-*.vercel.app` (host-generated) | Real key with **low budget** | Separate DB | Allowed (banner shown) | Used for e2e + a11y checks |
| **production** | Demo and jury | Custom domain or host default | Real key with **event budget** | Production DB | **Refused** unless reviewed (or banner mode) | Frozen 2 h before the end |

Rules: separate secrets and Redis databases per environment; production keys never in preview; preview deployments are protected from indexing (`X-Robots-Tag: noindex`).

## 2. Hosting topologies

### 2.1 Option A — Serverless platform (recommended)

| Component | Setting |
|---|---|
| Platform | Vercel (or equivalent) with Git integration |
| Region | **Paris (cdg1)** or Frankfurt (fra1) for French users; **verify** LLM and Redis latency from that region |
| Static assets | CDN-served, content-hashed, immutable |
| Middleware | Edge runtime |
| API route handlers | **Node.js runtime**, `maxDuration` 10 s, memory 1024 MB |
| Build | `next build`; content validation runs first; production env enforces review status |
| Concurrency | Automatic scaling; per-instance bulkhead still applies |
| Spend controls | Platform spend limit/alerts enabled; analytics/telemetry products off by default (privacy) |
| Domain | Custom domain optional; HTTPS automatic |

Pros: fastest to ship, previews per PR, instant rollback, global CDN. Cons: vendor-specific; function limits; cold starts (acceptable thanks to fallback).

### 2.2 Option B — Container (alternate / local-prod parity)

| Item | Specification |
|---|---|
| Image | Multi-stage build: (1) dependency install with locked versions, (2) build with `standalone` output, (3) minimal runtime image |
| Runtime user | Non-root, read-only root filesystem, writable tmp only |
| Port | 3000 |
| Health check | HTTP GET `/api/v1/health` every 10 s, 3 failures = unhealthy |
| Resources | Start with 0.5 vCPU / 512 MB; tune after load test |
| Graceful shutdown | Handle SIGTERM: stop accepting, finish in-flight (≤ 10 s), exit |
| Compose (local/VPS) | Services: `app`, `redis` (with password, no persistence needed), optional reverse proxy |
| Reverse proxy | Caddy or Nginx for TLS (automatic certificates), HTTP/2, gzip/brotli, request size limit 16 KB for `/api`, sets trusted real-IP header, rate limit as an extra layer |
| Instances | 2+ behind a load balancer to avoid a single point of failure; stateless so no sticky sessions needed |

Pros: portable, no vendor lock-in, deterministic. Cons: you manage TLS, scaling and patches.

### 2.3 Option C — Fully static export

Not viable for the API features (rate limiting, key protection). Acceptable only as an **AI-off** emergency mode: deploy the static export and the app runs entirely on fallbacks.

### 2.4 Decision

Primary: **Option A**. Keep **Option B** documented as the "run anywhere" path required by the demo bonus ("we can run your project"): one-command local startup and a published container image/instructions. Option C is the contingency plan.

## 3. Configuration catalogue

All configuration is via environment variables. **Server-only** variables must never be imported by client code. `NEXT_PUBLIC_*` variables are exposed to the browser and must contain nothing secret.

| Variable | Scope | Required | Default | Secret | Description |
|---|---|---|---|---|---|
| `LLM_PROVIDER` | server | if AI on | — | no | Adapter selector |
| `LLM_MODEL` | server | if AI on | — | no | Model identifier (fast, inexpensive) |
| `LLM_API_KEY` | server | if AI on | — | **yes** | Provider key; separate per environment; provider-side spend cap set |
| `LLM_BASE_URL` | server | no | provider default | no | Custom endpoint/proxy |
| `LLM_TIMEOUT_MS` | server | no | 8000 | no | |
| `LLM_MAX_OUTPUT_TOKENS` | server | no | 300 | no | |
| `LLM_MAX_CONCURRENT` | server | no | 10 | no | Bulkhead |
| `AI_ENABLED` | server | no | `true` | no | Global kill switch |
| `AI_ROLES_ENABLED` | server | no | all | no | Comma list for per-role kill switches |
| `AI_DAILY_BUDGET_CALLS` | server | no | 10000 | no | See `docs/13` |
| `AI_SOFT_BUDGET_RATIO` | server | no | 0.8 | no | |
| `AI_ROLE_SHARES` | server | no | see `docs/13` | no | |
| `PROMPT_VERSION_*` | server | no | per role | no | Bump to invalidate cache |
| `SESSION_SECRET_CURRENT` | server | **yes** | — | **yes** | HMAC key (≥ 32 random bytes, base64) |
| `SESSION_KID_CURRENT` | server | **yes** | — | no | Key id embedded in tokens |
| `SESSION_SECRET_PREVIOUS` / `SESSION_KID_PREVIOUS` | server | no | — | yes / no | Accepted for verification during rotation |
| `SESSION_TTL_SECONDS` | server | no | 7200 | no | |
| `IP_HASH_SECRET` | server | **yes** | — | **yes** | Base secret for the daily IP-hash salt |
| `TRUSTED_PROXY_HOPS` | server | no | platform default | no | Self-hosted only |
| `REDIS_REST_URL` / `REDIS_REST_TOKEN` | server | recommended | — | token **yes** | Limiter, budget, cache. Absent → in-memory mode (stricter) |
| `RL_*`, `CB_*`, `CACHE_TTL_*` | server | no | see `docs/13` | no | Limits, breaker, TTLs |
| `ALLOWED_ORIGINS` | server | **yes** in prod | app origin | no | Comma list; add preview origins where needed |
| `ALLOW_DRAFT_CONTENT` | build | no | `false` | no | `true` only for demo/preview (banner shown) |
| `REPORT_WEBHOOK_URL` | server | no | — | **yes** | Optional destination for `/report` events |
| `ERROR_TRACKER_DSN` | server/client | no | — | semi | Optional; PII scrubbing mandatory |
| `LOG_LEVEL` | server | no | `info` | no | |
| `NEXT_PUBLIC_APP_URL` | public | **yes** | — | no | Canonical URL |
| `NEXT_PUBLIC_BUILD_ID` | public | auto | commit SHA | no | Cache/SW versioning |
| `NEXT_PUBLIC_CONTENT_VERSION` | public | auto | content hash | no | Client/server content match |
| `NEXT_PUBLIC_ENABLE_TELEMETRY` | public | no | `false` | no | Anonymous vitals, sampled |
| `NEXT_PUBLIC_DEMO_MODE` | public | no | `false` | no | Shows "load demo profile" shortcut |

Startup validation: the server validates configuration with a schema at boot and **fails fast** with a clear message if a required variable is missing or malformed (e.g. secret too short, cap/refill inconsistent). `.env.example` (created later) lists every variable with safe placeholder values and **never real secrets**.

## 4. CI/CD pipeline

Trigger: every pull request and push to `main`. Required checks block merging.

| Stage | Check | Fails the build when |
|---|---|---|
| 1 Install | Reproducible install from the lockfile | Lockfile out of date |
| 2 Lint | Linting + formatting | Any error |
| 3 Types | TypeScript strict | Any error |
| 4 Boundaries | Dependency-boundary rules (`docs/10` §7) | Forbidden import |
| 5 Content | Schema validation, id integrity, `textEquivalent`, sources, review status | Any violation |
| 6 Unit tests | `lib/` and server logic with coverage | Test fails or coverage below thresholds (core ≥ 90%, scoring/pot 100% branches) |
| 7 Build | Production build | Error |
| 8 Budgets | Bundle-size budgets (`docs/16`) | Exceeded |
| 9 Security | Dependency audit (high/critical), secret scan on diff, license check | Finding |
| 10 Deploy preview | Preview deployment | Failure |
| 11 E2E + a11y | Browser tests on the preview: keyboard flows, reduced motion, axe | Test fails or serious/critical a11y issue |
| 12 Lighthouse | Accessibility ≥ 95; performance budget (LCP/CLS/TBT) | Below threshold |
| 13 Smoke | Hit `/health`, `/health/ready`, one fallback path | Failure |
| 14 Promote | On `main`: deploy to production | Only when all checks pass |

Branching: **trunk-based** with short-lived feature branches and PRs; `main` is protected (required checks, no force pushes). Commit messages: short, imperative. Tags for releases (`v0.x`), including a final `v1.0-submission`.

Dependency updates: weekly grouped update PRs; security updates immediately; a new dependency requires a one-line justification in the PR (size, maintenance, licence).

## 5. Release, freeze and rollback

| Phase | Rule |
|---|---|
| Normal | Merge to `main` → auto-deploy to production after checks |
| **Feature freeze** | 2 h before the end: only bug, accessibility and README fixes |
| **Code freeze** | 45 min before the end: no merges except a verified critical fix |
| Rollback | Re-promote the previous successful deployment (≈ 1 minute); service worker version bump if the bad build changed caching |
| Hotfix | Branch from `main`, minimal diff, full checks, deploy |
| Final | Tag `v1.0-submission`; record the production URL and commit SHA in the README |

## 6. Secrets management

- Stored only in the hosting platform's secret store (and a team password manager). Never in the repo, chat, screenshots or logs.
- Least privilege: the LLM key is a **project key with a provider-side spend cap**; the Redis token is scoped to the project database.
- Rotation procedure (session secret):
  1. Generate a new secret and kid.
  2. Set `*_PREVIOUS` = old current, `*_CURRENT` = new; deploy.
  3. After one token TTL (≥ 2 h) remove `*_PREVIOUS`; deploy.
- LLM key leak procedure: revoke at the provider immediately, issue a new key, update the secret, redeploy, review provider usage, add the incident to the review log.
- Secret scanning in CI (diff) and a one-time scan of git history before making the repo public.

## 7. DNS, TLS, domains

- HTTPS only; TLS 1.2+; automatic certificates; HTTP → HTTPS redirect; `www` → apex (or the reverse) 301.
- HSTS: `max-age` 2 years with `includeSubDomains`; **do not add `preload` until verified** (hard to undo).
- Optional CAA record limiting certificate issuers.
- Email DNS is irrelevant (no email is sent).

## 8. CDN caching policy

| Resource | `Cache-Control` | Notes |
|---|---|---|
| HTML pages | `public, max-age=0, s-maxage=60, stale-while-revalidate=300` (or platform default for static) | Quick propagation of deploys |
| Hashed JS/CSS/fonts/images | `public, max-age=31536000, immutable` | Content-hashed filenames |
| Content JSON (hashed filename) | `public, max-age=31536000, immutable` | Version in the filename |
| `sw.js` | `no-cache` (revalidate every load) | Must update promptly |
| `manifest.webmanifest` | `public, max-age=86400` | |
| `/api/v1/*` | `no-store` | |
| Fonts | Self-hosted, `immutable`, `font-display: swap`, preload only the primary text font | No third-party font requests (privacy, CSP) |
| Compression | Brotli with gzip fallback | |
| Images | SVG for illustrations; modern formats (AVIF/WebP) with explicit width/height | Avoid layout shift |

## 9. Service worker / PWA strategy

| Aspect | Decision |
|---|---|
| Scope | Site root |
| Registration | After the first load completes (never blocks first paint) |
| Precache | App shell, route chunks of the core flow, fonts, icons, **all content JSON of installed paths**, fallback pages |
| Runtime caching | HTML: network-first with offline fallback; static hashed assets: cache-first; `/api/v1/*`: **network-only** (never cached by the SW); images: stale-while-revalidate with a size cap |
| Offline page | Friendly page explaining what still works (lessons, tables, progress) |
| Update flow | New worker installs and waits; show a polite, dismissible notice "Une nouvelle version est disponible" with a button; apply on confirmation (no surprise reloads mid-table) |
| Versioning | Cache names include `NEXT_PUBLIC_BUILD_ID`; old caches deleted on activate |
| Kill switch | If `SW_KILL=true`, `sw.js` serves a self-unregistering worker and clears caches (for emergencies) |
| Install prompt | Optional "Installer l'application"; never auto-prompts |
| Testing | e2e: load once online, go offline, reload, complete a lesson and a table |

## 10. Redis provisioning

| Item | Specification |
|---|---|
| Provider | Upstash Redis or any Redis with an HTTP/REST or TLS endpoint |
| Region | Same continent as the app; EU region (Frankfurt/Ireland) **verify** |
| Persistence | Not required (all data ephemeral) |
| Eviction | `allkeys-lru` |
| Auth/TLS | Token or password, TLS only |
| Databases | One per environment |
| Throughput estimate | Peak ≈ 14 req/s × ~5 commands ≈ **70 commands/s**; ~300 k commands over a 12 h event at sustained peak — **verify** against the plan's daily command limit |
| Scripting | Used for the atomic token bucket (single script call) |
| Failure | Handled by §12 of `docs/13` (in-memory fallback) |

## 11. Monitoring and alerting infrastructure

| Need | Tooling (any equivalent) |
|---|---|
| Logs | Platform logs, JSON lines (`docs/16` schema); optional log drain |
| Uptime | External check every 1 min: `GET /api/v1/health` and the landing page |
| Dashboards | One page: request rate, 429 rate, fallback rate, cache hit ratio, breaker state, budget used, LLM latency p50/p95, error rate |
| Errors | Optional error tracker with PII scrubbing; otherwise logs |
| Alert channel | Team chat webhook; thresholds from `docs/13` §17 |
| On-call (event) | One named person watching the dashboard during the demo window |

## 12. Cost model

| Component | Scales with | Expected |
|---|---|---|
| Hosting | Traffic and function time | Free/low tier for the event (**verify** limits) |
| CDN bandwidth | Page views × bundle size | Small (budgets keep payload low) |
| Redis | Commands | Free/low tier (**verify**) |
| LLM | Cache misses × tokens | `calls × tokens × price`; budget cap limits worst case |

LLM cost formula: `daily_cost ≤ AI_DAILY_BUDGET_CALLS × avg_tokens_per_call × price_per_token`. With the defaults (10 000 calls, ~750 tokens) the **upper bound** is 7.5 M tokens per day; multiply by the provider's price to get the maximum. Cache warm-up and hit ratio keep the real figure far lower.

## 13. Load and capacity testing

- Run the scenarios in `docs/13` §18.2 against a **preview** deployment with a **fake LLM provider** (so tests cost nothing and failure injection is possible), then one small test against the real provider.
- Capacity knobs: per-instance concurrency, bulkhead, cache TTL, budget, limits.
- Record results (p50/p95, error rates, 429/fallback ratios) in the README to support the "technical quality" criterion.

## 14. Backup and disaster recovery

| Asset | Backup | RTO | RPO |
|---|---|---|---|
| Code, content, docs | Git remote (+ a second remote/mirror recommended) | < 10 min to redeploy | 0 (last commit) |
| Configuration | Documented in this file; secrets in a password manager | < 15 min | N/A |
| Learner data | None server-side (client-owned); export in the UI | N/A | N/A |
| Redis | Ephemeral by design | Immediate (empty is fine) | N/A |

## 15. Runbooks

| Incident | Detection | Steps |
|---|---|---|
| **LLM provider outage** | Fallback rate high, breaker open | Confirm with provider status; do nothing (fallbacks active); tell demo team; optionally set `AI_ENABLED=false` for a clean experience |
| **Budget exhausted** | Soft/hard alert | Decide: raise `AI_DAILY_BUDGET_CALLS` (check provider spend) or leave on fallback; verify cache warm |
| **Redis outage** | Errors in logs, `/health/ready` degraded | Nothing required; confirm in-memory mode engaged; fix or swap DB |
| **Bad deploy** | Smoke test fails, error spike | Roll back to previous deployment; bump SW version if needed; fix forward in a branch |
| **Secret leak** | Alert or discovery | Revoke and rotate (see §6), review usage, post-mortem note |
| **Abuse spike** | 429 spike, spend rising | Lower `RL_*`, set `AI_ROLES_ENABLED` to P0 only, or `AI_ENABLED=false`; consider platform firewall rule for an IP range |
| **Wrong medical content found** | Report or review | Hotfix content, bump `contentVersion`/`promptVersion` (purges cache), add to review log; remove the item if unsure |
| **Service worker serving stale/bad build** | Reports of old UI | Set `SW_KILL=true`, redeploy, verify, then re-enable with a new build id |

## 16. Local development

- Prerequisites: a current LTS Node.js, a package manager, optionally Docker (for local Redis).
- Default mode needs **no secrets**: AI runs in fallback mode, rate limits in memory.
- To test AI: provide a key in a local, git-ignored environment file.
- `DEMO_MODE` seeds a profile with some progress and chips.
- Useful scripts (names reserved for later): dev server, build, start, lint, typecheck, test (watch/ci), content validation, e2e, a11y audit, cache warm-up, load test.
- One-command start for jurors is documented in the README and works with no API key.

## 17. Event-day checklist

**T-24 h**
- [ ] Production env vars set; secrets stored safely; provider spend cap set
- [ ] Redis connected; `/health/ready` is `ready`
- [ ] Cache warm-up run; hit ratio verified
- [ ] Draft content policy decided (banner or reviewed only)
- [ ] Load test passed; results recorded

**T-3 h**
- [ ] Feature freeze; accessibility checklist run (`docs/06`)
- [ ] Fallback verified with the key removed
- [ ] Offline mode verified (load once, go offline)
- [ ] Uptime check and alert channel live

**T-45 min**
- [ ] Code freeze; final deploy; tag `v1.0-submission`
- [ ] Demo profile verified on the production URL
- [ ] Backup recording ready

**During**
- [ ] One person watches the dashboard
- [ ] Runbooks open in a tab
