# 16 — Observability and performance

> **D5 (`docs/24` §15):** add log events `db.error` and `db.slow`, a PostgreSQL readiness check, and database latency and pool-usage panels. Alert when database errors are sustained or readiness stays `degraded` for more than 2 minutes. Museum reads are cacheable and the web falls back to its snapshot, so database trouble must not appear to visitors as a failed page.

How we see what the system is doing, what "healthy" means, and the performance budgets the build must respect. Privacy rules from `docs/15` apply: **no personal data in telemetry**.

## 1. Principles

1. **Every request is traceable** by a `requestId` (client → server → logs → response header).
2. **Logs are structured JSON lines**; humans and scripts can both read them.
3. **Metrics are derived from logs** if no metrics backend exists (acceptable for the event).
4. **Bounded cardinality:** labels such as route, role, source, decision — never ids, sids or free text.
5. **Telemetry is optional and off by default** on the client; server logs are the main source.
6. The product exposes its own state to users and testers through a **Diagnostics panel** (§8).

## 2. Log schema (server)

One JSON object per line.

| Field | Type | Notes |
|---|---|---|
| `ts` | ISO string | UTC |
| `level` | `debug|info|warn|error` | |
| `event` | string | From the catalogue (§3) |
| `requestId` | string | |
| `route` | string | e.g. `/api/v1/ai/feedback` (no query strings) |
| `method` | string | |
| `status` | integer | |
| `latencyMs` | integer | Total handler time |
| `sidHash` | string | Truncated hash of the session id (never the id) |
| `ipHash` | string | Daily-salted hash (never the IP) |
| `role` | string | AI role if applicable |
| `source` | `ai|cache|fallback` | |
| `cache` | `hit|miss|stale|skip` | |
| `degradedReason` | string \| null | Same enum as API meta |
| `limiter` / `decision` / `cost` / `remaining` / `retryAfter` | mixed | Rate-limit events |
| `breaker` | `closed|open|half_open` | |
| `budgetUsedRatio` | number | 0–1+ |
| `llm.model`, `llm.latencyMs`, `llm.tokensIn`, `llm.tokensOut` | mixed | If provider returns usage |
| `validation.result` | `ok|schema|numbers|answer|banned|language|length` | |
| `promptVersion`, `contentVersion`, `buildId` | string | |
| `err.code`, `err.message` | string | Sanitised, no secrets |

Redaction: a central logger strips keys named `authorization`, `token`, `key`, `secret`, `message` (except `/report` where it is intentionally kept) and truncates strings at 500 chars.

## 3. Event catalogue

| Event | Level | When |
|---|---|---|
| `api.request` | info | End of each request (one line) |
| `api.error` | error | Unhandled exception (5xx) |
| `session.minted` | info | New token (no sid) |
| `session.rejected` | warn | Invalid/expired token |
| `ratelimit.decision` | info/warn | Every denial; allowed decisions sampled at 5% |
| `budget.threshold` | warn | Crossing 80% and 95% and 100% |
| `breaker.transition` | warn | closed/open/half_open changes |
| `ai.generate` | info | LLM call finished (tokens, latency) |
| `ai.validate` | info/warn | Output validation result; warn on failure |
| `ai.fallback` | info | Fallback served, with reason |
| `cache.op` | debug | get/set outcomes (sampled) |
| `report.received` | info | `/report` accepted |
| `config.invalid` | error | Startup validation failure |
| `redis.error` | warn | Redis command failure (rate limited log) |
| `content.mismatch` | warn | Client/server content version mismatch |

## 4. Metrics catalogue

| Metric | Type | Labels (bounded) | Meaning |
|---|---|---|---|
| `http_requests_total` | counter | route, method, status class | Rate and errors |
| `http_request_duration_ms` | histogram | route, cache | Latency |
| `ai_requests_total` | counter | role, source, degradedReason | AI usage and degradation |
| `ai_llm_duration_ms` | histogram | role | Provider latency |
| `ai_tokens_total` | counter | role, direction (in/out) | Spend driver |
| `ai_validation_failures_total` | counter | role, result | Prompt/model quality |
| `cache_hits_total` / `cache_misses_total` | counter | role | Hit ratio |
| `ratelimit_denied_total` | counter | limiter | Pressure |
| `budget_used_ratio` | gauge | — | Spend vs cap |
| `breaker_state` | gauge | — | 0 closed, 1 half-open, 2 open |
| `bulkhead_in_use` | gauge | — | Concurrency |
| `redis_errors_total` | counter | op | Dependency health |

## 5. SLIs and SLOs (for the event)

| SLI | SLO | Measured by |
|---|---|---|
| Static app availability | ≥ 99% over the event | External uptime check on `/` |
| API success (non-5xx) | ≥ 99.5% | `api.request` |
| Cache-hit API latency p95 | < 150 ms | latency by `cache=hit` |
| LLM-miss API latency p95 | < 4 s | latency by `cache=miss` |
| Fallback ratio (normal operation) | < 20% | `ai.fallback` / AI requests |
| Validation failure ratio | < 10% of LLM outputs | `ai.validate` |
| Web vitals (mid-range mobile, 4G) | LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at p75 | Lighthouse/lab; optional RUM |
| Accessibility | axe: 0 serious/critical on core flows | CI |

**Error budget policy (event):** the budget is 0.5% failed API requests. If more than half is consumed in an hour, stop merging non-critical changes and investigate before the next deploy.

## 6. Tracing and correlation

- The client generates a UUID per AI request and sends it as `X-Request-Id`; the server echoes it and logs it.
- `Server-Timing` on AI responses: `cache;desc="hit|miss"`, `llm;dur=<ms>`, `validate;dur=<ms>`.
- Full distributed tracing is **not** required (one hop plus the LLM). If added later, use W3C Trace Context headers and the same `requestId` as an attribute.

## 7. Dashboards (single page)

| Panel | Query idea | Why |
|---|---|---|
| Request rate and error rate | `http_requests_total` by status class | Overall health |
| 429 rate | `ratelimit_denied_total` | Abuse/pressure |
| AI source mix | `ai_requests_total` by `source` | Cache vs LLM vs fallback |
| Cache hit ratio | hits / (hits+misses) | Cost control |
| LLM latency p50/p95 | `ai_llm_duration_ms` | Provider health |
| Budget used | `budget_used_ratio` | Spend guard |
| Breaker state timeline | `breaker_state` | Provider outage |
| Validation failures by reason | `ai_validation_failures_total` | Prompt quality |
| Redis errors | `redis_errors_total` | Dependency health |
| Uptime | External checks | Availability |

Thresholds: see `docs/13` §17.

## 8. Diagnostics panel (in-app, Settings → Diagnostic)

A read-only panel for testers and the team; also useful for support:

| Item | Shows |
|---|---|
| Build | `buildId`, `contentVersion`, `schemaVersion` |
| Environment | Prod/preview label; draft-content banner state |
| Service worker | Installed, version, update waiting, offline-ready |
| Storage | Bytes used by state and attempts, quota warnings, persistence status |
| AI | Enabled/disabled, last call `source` and `degradedReason`, remaining cooldown, session expiry |
| Accessibility | Detected OS preferences (reduced motion, contrast, color scheme), active overrides |
| Actions | Export data, reset data, clear caches, copy diagnostics (no personal data) |

The panel is keyboard- and screen-reader-accessible and contains **no secrets**.

## 9. Client-side error handling and optional telemetry

- Route-level **error boundaries** show a friendly message with "Réessayer" and "Exporter ma progression"; the error goes to the console and, if configured, the error tracker with PII scrubbing (no state dumps).
- Unhandled promise rejections are captured and treated as non-fatal when they come from AI calls (fallback already applied).
- Optional web-vitals reporting (`NEXT_PUBLIC_ENABLE_TELEMETRY`): 10% sampling, metrics only (LCP, INP, CLS), route name, navigation type; no identifiers; skipped when `navigator.doNotTrack` is set or when the user disabled it in Settings.

## 10. Performance budgets

Measured on the **production build**, per route, gzip/brotli transfer size. CI fails when exceeded (`docs/14` stage 8).

| Resource | Landing / map | Lesson / Table |
|---|---|---|
| First-load JavaScript | ≤ 170 KB | ≤ 200 KB (includes engine and store) |
| Lazy chunks | — | Wheel, DotGrid, diagram widgets, audio ≤ 40 KB each, loaded on demand |
| CSS | ≤ 30 KB | ≤ 30 KB |
| Fonts | ≤ 60 KB total (1–2 files: variable text font, subset for Latin with French accents) | same |
| Images above the fold | ≤ 100 KB, SVG preferred | ≤ 60 KB |
| Content JSON per lesson | ≤ 20 KB | ≤ 20 KB |
| Third-party requests | **0** | **0** |

| Metric (lab, mid-range Android profile) | Target |
|---|---|
| LCP | ≤ 2.5 s |
| INP | ≤ 200 ms |
| CLS | ≤ 0.1 |
| Total Blocking Time | ≤ 200 ms |
| Lighthouse accessibility | ≥ 95 |
| Lighthouse performance | ≥ 85 (target 90) |

## 11. Techniques

| Area | Technique |
|---|---|
| JavaScript | Server Components by default; `"use client"` only for interactive leaves; route-level splitting; dynamic import for heavy widgets; no large utility libraries; tree-shakeable imports; no date/maths mega-libraries (use `Intl`) |
| CSS | Tailwind with purge; design tokens as CSS variables; avoid runtime CSS-in-JS |
| Fonts | Self-hosted, subset, `font-display: swap`, size-adjusted fallback stack to prevent layout shift, preload only the main text font |
| Images | SVG for illustrations; explicit `width`/`height`; lazy-load below the fold; AVIF/WebP for any raster |
| Rendering | Static generation for pages; avoid layout thrash; reserve space for async content (skeletons with fixed sizes) |
| Interaction | Keep handlers short; engine functions are microsecond-scale pure functions; no long tasks (> 50 ms); debounce persistence (250 ms) and flush on `pagehide` |
| Lists | `content-visibility: auto` for the long collection grid; virtualisation not needed at this scale |
| Dot grid | 1 000 elements max; render once as a single SVG with CSS classes; update by class changes only; measure; fall back to a pattern/canvas only if profiling shows a problem (text/table equivalent is mandatory either way) |
| Animation | Only `transform` and `opacity`; `will-change` sparingly; all motion has a reduced-motion path |
| Network | HTTP/2+, Brotli, immutable caching for hashed assets, service worker precache for repeat visits, **no preconnect needed (same origin)** |
| Prefetch | Prefetch the next lesson's content on idle after a lesson is opened; never on slow connections (`saveData` or 2G) |
| Memory | Remove listeners/timers on unmount; abort in-flight requests on unmount; cap attempt log |
| Battery/CPU | No continuous animation loops; pause audio and animations when the tab is hidden |

## 12. Performance testing method

| Test | Tool/approach | When |
|---|---|---|
| Lab audit | Lighthouse CI against the preview build with mobile throttling (4× CPU slowdown, slow 4G) | Every PR |
| Bundle analysis | Bundle analyzer report | On budget failure |
| Real device | One real mid-range Android phone and one iPhone | Before freeze |
| Waterfall | Network panel review: 0 third-party requests, cache headers correct | Before freeze |
| CPU profile | Record a Table hand and the map render; look for long tasks | Once |
| Memory | Play 5 tables, check heap stability | Once |
| Offline | First load online, then offline: lesson and Table work | Before freeze |

Device/network matrix: desktop Chrome (fast), desktop Firefox, Safari iOS (recent), Android Chrome mid-range (CPU 4×), slow 4G profile, offline.

## 13. Resilience (chaos) tests

| Experiment | Expected |
|---|---|
| Kill the LLM key | All AI features serve fallbacks; no error UI |
| Provider latency of 10 s | Client times out at 5–6 s and shows fallback; server aborts at 8 s |
| Provider returns malformed output | Validator rejects; one re-ask; then fallback |
| Provider returns a wrong number | Rejected by the number check |
| Block Redis | In-memory limits; app continues |
| Corrupt `localStorage` JSON | Slice repair or reset prompt with export option |
| Fill `localStorage` quota | Attempt log trimmed; notice shown |
| Service-worker update mid-Table | Update waits until the Table ends |
| Two tabs play a Table | Second tab blocked by lock or idempotency protects the wallet |
| Clock set backwards | No streak loss, no negative durations |
| Network flaps | No duplicate rewards; progress intact |
