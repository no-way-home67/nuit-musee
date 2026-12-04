# 10 — System architecture

> **D5 (stack reconciliation, `docs/24`):** the server layer is now a **NestJS API** (`apps/api`) with **PostgreSQL**; the web app (`apps/web`) contains no server code. Read "Next.js route handlers", "`server/`" and "Edge middleware for the API" as Nest controllers, guards and middleware in `apps/api/src/<module>`; the engine lives in `packages/engine`.
>
> Containers now: web (Next.js, static/serverless host, learner state in the browser), API (NestJS, container host, stateless), managed PostgreSQL (museum content and visitor proposals), optional Redis (limits, budgets, AI cache), LLM provider behind an adapter, and the shared packages `packages/engine` and `packages/content`. New failure modes: Postgres down → museum endpoints 503, the web falls back to its snapshot, Tables and AI are unaffected (they use bundled content); bad migration → the API fails to start (do not deploy, forward-fix); content drift → `contentVersion` mismatch triggers fallback. Museum reads are cacheable (`s-maxage`), so database load is small. Layering rules are replaced by `docs/24` §13.

> **Museum re-scope (`docs/23`):** the technical architecture below is unchanged. Read `path` as a museum wing, `module` as a room, `lesson` as an exhibit and "Dr. Croupier" as the AI guide **Mémo**. New content fields (`year`, `realness`, `fictionNote`, `wingId`) are validated at build time (`docs/04`); a `/timeline` route is added (static, client-filtered).

Technical source of truth for how MuséOdds is built. Product intent lives in `docs/01`–`03`; this document says **how**. Where a value is a default to tune, it says so. Decisions and their alternatives are recorded in `docs/20-adr.md`.

## 1. Scope

In scope: the web app (learning journey, Table quiz, progression), the thin server layer that proxies the LLM, rate limiting and resilience, infrastructure, and quality attributes.
Out of scope for the event: user accounts, server-side progress storage, teacher/classroom mode (see §17 "Evolution path").

## 2. Architectural drivers

Ranked. When two drivers conflict, the higher one wins.

| # | Driver | Why it matters here |
|---|---|---|
| 1 | **Accessibility** | It is the challenge theme; a failure is visible to the jury |
| 2 | **Medical safety** | Wrong health content is the worst outcome; facts must be grounded and reviewable |
| 3 | **Resilience / graceful degradation** | The demo must work with no API key, no network, or a failing LLM |
| 4 | **Demo-ability** | Hosted URL or one-command run; no sign-up wall; seeded demo profile |
| 5 | **Cost control** | LLM calls cost money; the public URL can be abused |
| 6 | **Testability** | Chips, scoring and probability must be provable with unit tests |
| 7 | **Simplicity** | One night, small team: fewest moving parts that meet 1–6 |

## 3. Constraints and assumptions

- Duration: one night; team of unknown size (assume 3–5).
- No accounts, no database, no personal data.
- French-first UI; content authored in French.
- Free or low-tier hosting; one LLM provider configured by environment variables.
- Modern evergreen browsers (last 2 versions of Chrome, Edge, Firefox, Safari; iOS Safari 16+). No IE.
- Content volume is small (tens of items), bundled with the app.

## 4. System context (C4 level 1)

```mermaid
flowchart LR
  L[Learner<br/>lycéen / student / public] -->|uses via browser| M[MuséOdds web app]
  A[Content author / medical reviewer] -->|pull requests to content/| G[(Git repository)]
  G -->|CI build + deploy| M
  M -->|HTTPS, server-side only| P[LLM provider]
  M -->|rate limits, cache, budget| R[(Redis - Upstash)]
  M -.->|optional errors/telemetry| O[Error tracker / analytics]
  J[Jury] -->|opens hosted URL or runs locally| M
```

External dependencies and their failure impact:

| Dependency | Used for | If unavailable |
|---|---|---|
| LLM provider | AI wording, feedback, variants | Fallback content (pre-written); app fully usable |
| Redis | Rate-limit counters, budget, response cache | In-memory limits with stricter caps; cache disabled |
| Hosting/CDN | Serving the app | App down (mitigated by PWA offline cache for returning users and a local-run path) |
| Git host | Source and CI | No impact on running app |
| Error tracker (optional) | Diagnostics | No impact |

## 5. Containers (C4 level 2)

```mermaid
flowchart TB
  subgraph Browser
    SPA[Next.js client app<br/>React UI + engine + store]
    SW[Service worker<br/>precache + offline]
    LS[(localStorage / sessionStorage)]
  end
  subgraph Edge
    CDN[CDN / static assets<br/>JS, CSS, content JSON, fonts, SVG]
    MW[Edge middleware<br/>coarse IP limit, headers, origin check]
  end
  subgraph Server[Server - Node runtime, stateless]
    API[Route handlers /api/v1/*]
  end
  R[(Redis)]
  LLM[LLM provider API]
  SPA <--> LS
  SPA <--> SW
  SW --> CDN
  SPA -->|fetch /api/v1| MW --> API
  API --> R
  API --> LLM
```

| Container | Technology | Responsibility | State |
|---|---|---|---|
| Client app | Next.js (App Router), React, TypeScript, Tailwind | All UI, the **entire game engine** (scoring, pot, mastery), content rendering | Source of truth for learner progress (localStorage) |
| Service worker | Workbox-style (Serwist) | Precache app shell + content, offline navigation, runtime caching rules | Cache Storage |
| CDN / static | Hosting provider CDN | Hashed immutable assets, HTML, content JSON | None |
| Edge middleware | Next.js middleware (edge runtime) | Security headers, origin/`Sec-Fetch-Site` check, coarse per-IP limit | None (uses Redis) |
| API | Next.js route handlers, **Node runtime** | Session tokens, AI proxy, validation, caching, error reports, health | **Stateless**; ephemeral data in Redis |
| Redis | Upstash Redis (HTTP) | Token buckets, budget counters, response cache, dedupe keys | TTL-bound only |
| LLM provider | Any chat-completion API behind an adapter | Text generation | None |

Why Node runtime for the API (not Edge): needs `crypto` HMAC, longer timeouts, larger SDK compatibility. Why Edge for middleware: runs before the function cold start, cheap, close to the user.

## 6. Components (C4 level 3)

### 6.1 Browser

```mermaid
flowchart TB
  subgraph UI[UI layer - app/ and components/]
    Pages[Routes / screens]
    Comp[Accessible components]
  end
  subgraph Ctl[Controller layer - hooks/]
    H1[useTableSession]
    H2[useJourney]
    H3[useSettings]
    H4[useAi]
  end
  subgraph Store[State - store/]
    St[Root store + slices]
    Per[Persistence adapter]
  end
  subgraph Core[Core engine - lib/ - pure, no I/O]
    Sc[scoring]
    Po[pot]
    Ma[mastery + selection]
    Pop[population]
    Ca[calibration]
    Rng[seeded RNG]
  end
  subgraph Ad[Adapters]
    Cont[content repo]
    AiC[AI client + fallback bank]
    Aud[audio]
    Clk[clock]
  end
  Pages --> Comp
  Pages --> Ctl
  Ctl --> St
  Ctl --> Core
  Ctl --> Ad
  St --> Per
  Core -.->|no imports from| UI
```

### 6.2 Server

```mermaid
flowchart LR
  Req[Request] --> MW[Middleware<br/>headers, origin, coarse IP limit]
  MW --> H[Route handler]
  H --> V1[Parse + validate input - zod]
  V1 --> S[Verify session token]
  S --> CH{Cache hit?}
  CH -->|yes| Resp
  CH -->|no| RL[AI-cost limiter<br/>session + IP + cost weight]
  RL --> BG[Budget guard]
  BG --> SF[Singleflight]
  SF --> CB{Circuit breaker<br/>closed?}
  CB -->|open| FB[Fallback provider]
  CB -->|closed| PB[Prompt builder<br/>from content + ids only]
  PB --> LLM[LLM adapter<br/>timeout, bulkhead]
  LLM --> OV[Output validator<br/>schema, numbers, safety]
  OV -->|ok| CS[Cache set] --> Resp[Response envelope]
  OV -->|fail, retry once| LLM
  OV -->|fail again| FB --> Resp
  LLM -->|error/timeout| FB
```

Order matters and is fixed: **validate → authenticate → (L1 request limiter, already applied in middleware) → cache lookup → on a miss only: AI-cost limiter → budget → singleflight → breaker → bulkhead → generate → validate output → cache set → respond**. Cheap checks first; cache hits never consume AI-cost units (`docs/13` §2); the LLM is the last and most expensive step.

## 7. Layering and dependency rules

Allowed imports (✔) between source folders. Enforce with a dependency-boundary lint rule in CI so violations fail the build.

| From ↓ / To → | `app/` | `components/` | `hooks/` | `store/` | `lib/` (core) | `adapters/` | `content/` (data) |
|---|---|---|---|---|---|---|---|
| `app/` | — | ✔ | ✔ | ✔ | ✔ | ✔ | via adapters only |
| `components/` | ✘ | ✔ (same layer) | ✔ | ✘ | ✔ (types, pure helpers) | ✘ | ✘ |
| `hooks/` | ✘ | ✘ | ✔ | ✔ | ✔ | ✔ | ✘ |
| `store/` | ✘ | ✘ | ✘ | — | ✔ | ✘ | ✘ |
| `lib/` (core) | ✘ | ✘ | ✘ | ✘ | — | ✘ | ✘ |
| `adapters/` | ✘ | ✘ | ✘ | ✘ | ✔ | — | ✔ |
| server (`app/api`, `server/`) | — | ✘ | ✘ | ✘ | ✔ | server adapters | ✔ (read-only) |

Hard rules:
1. **`lib/` core imports nothing** from React, the DOM, `fetch`, `localStorage`, `Date.now`, `Math.random`. Time and randomness are **injected** (`Clock`, `Rng`).
2. **No component reads localStorage or calls `fetch` directly**; they go through hooks → adapters.
3. **The server never trusts client-supplied question text.** It accepts content **ids** and rebuilds prompts from the bundled content.
4. Secrets exist only in server code paths (`server/`), never in files imported by client bundles (enforced by the `server-only` import marker and a CI grep for the key's env var name in the client build output).

## 8. Ports and adapters

| Port (interface) | Production adapter | Test adapter | Purpose |
|---|---|---|---|
| `Clock` | System clock | Fake clock (controllable) | Streaks, due-ness, rate-limit refill |
| `Rng` | Seeded PRNG (mulberry32-class) seeded from `crypto.getRandomValues` | Fixed seed | Wheel, shuffles, variant selection |
| `ContentRepo` | Static JSON import (validated at build) | In-memory fixtures | Lessons, cards, claims |
| `ProgressStore` | localStorage adapter with migrations | In-memory map | Persistence |
| `AiClient` (browser) | `fetch` to `/api/v1/ai/*` with timeout → fallback | Stub returning canned values | AI features |
| `LlmProvider` (server) | Provider SDK/HTTP adapter | Recorded fixtures / fake | Text generation |
| `RateLimitStore` | Redis (token bucket) | In-memory map + fake clock | Limits |
| `CacheStore` | Redis | In-memory LRU | Response cache |
| `AudioPlayer` | Web Audio / HTMLAudio | No-op | Sounds |
| `Logger` | JSON to stdout | Capture array | Observability |

## 9. Key runtime flows

### 9.1 App boot

```mermaid
sequenceDiagram
  participant U as Browser
  participant SW as Service worker
  participant CDN
  participant API
  U->>CDN: GET / (HTML, hashed JS/CSS)
  CDN-->>U: App shell
  U->>SW: register (after first load)
  U->>U: load state from localStorage (migrate if needed)
  U->>U: apply settings (calm mode, reduced motion, theme, lang)
  U->>API: POST /api/v1/session (lazy, on first AI need)
  API-->>U: signed token (ttl 2h)
```

The session token is requested **lazily** (first time an AI feature is needed), so offline or AI-less use never touches the network.

### 9.2 One hand with AI feedback

```mermaid
sequenceDiagram
  participant UI
  participant Ctl as useTableSession
  participant Core as lib (scoring)
  participant AI as AiClient
  participant API
  participant R as Redis
  participant LLM
  UI->>Ctl: submit(answerId, confidence)
  Ctl->>Core: payout(c, correct, S, m)
  Core-->>Ctl: chips delta
  Ctl-->>UI: reveal + local explanation (instant, authoritative)
  Ctl->>AI: requestFeedback(itemId, answerId, confidence)
  AI->>API: POST /ai/feedback (timeout 5s)
  API->>R: cache lookup (AI-cost limit and budget are checked only on a miss)
  alt cache hit
    R-->>API: feedback
  else miss
    API->>LLM: prompt from content
    LLM-->>API: text
    API->>API: validate output
    API->>R: cache set
  end
  API-->>AI: feedback + meta.source
  AI-->>UI: enhance explanation (live region polite)
  note over UI: if timeout/error, the pre-written explanation stays; no spinner blocks the learner
```

Principle: **the game never waits on the AI.** Chips, correctness and the base explanation are local and instant; AI feedback is an enhancement that arrives later or not at all.

### 9.3 Cash out / double down

```mermaid
stateDiagram-v2
  [*] --> Playing
  Playing --> Summary: last hand revealed
  Summary --> Failed: accuracy < 70%
  Summary --> Decision: accuracy >= 70%
  Decision --> CashedOut: cash out (pot -> bank)
  Decision --> DoubledDown: double down (pot stays at risk)
  Failed --> Review: pot lost, bank kept
  DoubledDown --> Playing: next, harder table
  CashedOut --> [*]
  Review --> Playing: retry with new variants
```

The state transitions are implemented by the pure `pot` reducer (see `docs/18-algorithms.md`), applied exactly once per table attempt id (idempotent, see `docs/11`).

### 9.4 Degradation chain

1. LLM error/timeout/validation failure → **server fallback** (`meta.source = "fallback"`).
2. Server unreachable / 429 / 503 → **client fallback bank** (bundled with the app).
3. Offline → service worker serves the app shell and content; all engine features work; AI features show pre-written text.
4. Storage unavailable (private mode) → in-memory store for the session with a visible notice; export still works.

## 10. Build-time pipeline

```mermaid
flowchart LR
  C[content/*.json] --> V[Content validation<br/>schema + id integrity + review status]
  V --> H[Compute contentVersion hash]
  H --> B[Next build<br/>SSG for lessons and cards]
  B --> SWG[Generate service worker precache manifest]
  SWG --> D[Deploy artifacts]
```

- Invalid content **fails the build** (see the validation checklist in `docs/04`).
- Production builds refuse items with `reviewStatus: "draft"` unless `ALLOW_DRAFT_CONTENT=true` (set only for demo/preview, where the UI shows a visible "contenu en cours de relecture" banner).
- `contentVersion` (hash of all content) is embedded in the app and sent with AI requests so the server can detect client/server content mismatches and fall back safely.

## 11. Rendering strategy per route

| Route | Rendering | Why |
|---|---|---|
| `/` landing | Static (SSG) | No dynamic data; fastest LCP |
| `/onboarding` | Client component inside static shell | Reads local settings |
| `/map` | Static shell + client-hydrated progress | Content is static; progress is local |
| `/module/[id]` | SSG via `generateStaticParams` | Content known at build |
| `/lesson/[id]` | SSG + client interactivity | Same |
| `/table/[id]` | Client-rendered session (RSC shell) | Session is local state |
| `/collection`, `/profile`, `/settings` | Static shell + client state | Local data |
| `/house-edge`, 404 | Static | |
| `/api/v1/*` | Dynamic, `no-store` | Per-request |

No server-side rendering depends on user data. This makes every page cacheable at the CDN and the whole app precacheable by the service worker.

## 12. Data ownership and consistency

- **Client is the source of truth** for progress, wallet, settings, mastery. The server stores nothing durable.
- Consistency model: single-user, single-device; **last-write-wins** across tabs using per-slice `updatedAt`, with a Web Locks guard on an active table session (details in `docs/11`).
- Consequence to state openly: progress does not sync across devices; clearing browser data erases it. Mitigation: JSON **export/import** in Settings.

## 13. Quality-attribute scenarios

| Attribute | Scenario | Response measure |
|---|---|---|
| Resilience | LLM returns 500s for 5 minutes during the demo | 100% of hands complete; AI text replaced by fallback; no user-visible error dialog |
| Resilience | Network drops mid-lesson | Lesson/Table continue; progress saved locally; AI shows fallback |
| Security/cost | A script floods `/ai/feedback` | 429s after the burst; global budget cap prevents spend above the configured daily limit |
| Accessibility | Keyboard-only user plays a full table | All actions reachable; focus lands on result heading after reveal; axe: 0 serious issues |
| Performance | Mid-range phone on 4G opens the lesson | LCP ≤ 2.5 s; INP ≤ 200 ms; initial JS ≤ 170 KB gzip (route-level) |
| Safety | LLM output contains a number not in the allowed list | Validator rejects; retry once; else fallback; logged as `validation_failed` |
| Safety | User asks "what dose should I take?" | Refusal message; no LLM call made (deterministic pre-filter) |
| Maintainability | Author adds a new lesson | Only a JSON file changes; CI validates; no code change |
| Testability | Scoring rule changed | Property tests fail if properness or bounds are violated |
| Operability | Key rotation needed | Dual-key verification window; no downtime |

## 14. Non-functional targets (defaults)

| Area | Target |
|---|---|
| Availability during the event | ≥ 99% for static app; AI is best-effort |
| API latency (server-side, cache hit) | p95 < 150 ms |
| API latency (LLM miss) | p95 < 4 s; hard timeout 8 s (route `maxDuration` 10 s) |
| Client AI timeout | 5 s feedback, 6 s variant/explain, then fallback |
| LCP / INP / CLS | ≤ 2.5 s / ≤ 200 ms / ≤ 0.1 (75th percentile, mid-range mobile, 4G) |
| Initial JS (landing, map) | ≤ 170 KB gzip; lesson/table route ≤ 200 KB gzip including engine |
| Accessibility | WCAG 2.2 AA; axe 0 serious/critical; Lighthouse a11y ≥ 95 |
| Storage footprint | Core state < 200 KB; attempts log < 300 KB (ring buffer) |
| Test coverage | `lib/` core ≥ 90% lines and 100% of scoring/pot branches |
| Build time | < 3 min in CI |
| Cold start (API) | Tolerated: fallback shown if AI call exceeds client timeout |

## 15. Failure modes and degradation matrix

| Failure | Detection | User impact | Automatic response | Operator action |
|---|---|---|---|---|
| LLM timeout / 5xx | Adapter error, latency > 8 s | None (fallback text) | Circuit breaker counts failures | Check provider status |
| LLM output invalid | Validator | None | Retry once, then fallback | Review prompt/version |
| LLM quota/429 from provider | HTTP 429 | None | Breaker opens; backoff | Raise quota or leave on fallback |
| Redis down | Client error/timeouts | None | In-memory limits with 50% caps; cache off | Check Redis |
| Rate limit hit by user | Token bucket empty | Cooldown message on AI buttons | 429 + `Retry-After` | None |
| Global budget exhausted | Counter ≥ cap | AI replaced by fallback | Roles disabled by priority | Raise cap or wait for reset |
| Bad deploy | Health check / smoke test | Possible | Roll back to previous deployment | Instant rollback |
| Content error | Build validation | None (build fails) | Deployment blocked | Fix content |
| localStorage blocked | Try/catch on access | No persistence | In-memory fallback + banner | None |
| Corrupted saved state | Schema validation on load | Reset of affected slice | Backup kept; export offered | None |
| Service worker stale | Version mismatch | Old UI shown | Update prompt, `skipWaiting` on user consent | Bump version |

## 16. Capacity and scalability

Assumptions (adjust with real numbers): **500 learners in a busy hour**, **10 AI calls each** (feedback on mistakes, variants, explain).

- Calls per hour: 500 × 10 = **5,000** → average **1.39 req/s**. Assume a peak of 10× → **~14 req/s**.
- Expected cache hit ratio **60%** (feedback keyed by item/answer/level/confidence-band): LLM misses ≈ 5.6 req/s at peak.
- Concurrency (Little's law): in-flight LLM calls ≈ rate × latency ≈ 5.6 × 2 s ≈ **11** across the fleet.
- Tokens: ~750 tokens per call (≈600 in, ≈150 out). LLM calls per hour at 60% hit: 2,000 → **≈1.5 M tokens/hour**. Multiply by the provider's price to get an hourly cost, then set `AI_DAILY_BUDGET_CALLS` accordingly.
- The API is **stateless**; it scales horizontally by adding instances. Real bottlenecks, in order: LLM provider rate limits → LLM spend → Redis ops/s (≈ 3–6 ops per request: limiter, cache get/set, budget incr).
- Static assets are served from the CDN; the app shell is unaffected by API load.

Capacity safeguards: per-instance bulkhead (max 10 concurrent LLM calls), global budget, cache TTLs, request coalescing (singleflight) so identical concurrent misses cost one call. See `docs/13`.

## 17. Evolution path (not built tonight)

| Capability | What changes |
|---|---|
| Accounts + cross-device sync | Auth (OIDC/passwordless), Postgres, progress events API, conflict resolution (event log merge). Schema sketch in `docs/11` §12 |
| Classroom/teacher mode | Classes, join codes, aggregated (anonymised) progress, teacher dashboard; minors' data protection review |
| Content CMS | Move JSON to a headless CMS with review workflow; keep the build-time validation |
| Real-time tables | WebSocket/SSE for shared class tables |
| Analytics | Privacy-preserving, aggregated, opt-in |
| Moderation of "Ask Doc" | Add classifier stage and logging with consent |

## 18. Technology summary

| Concern | Choice | ADR |
|---|---|---|
| Framework | Next.js (App Router) + React + TypeScript strict | 002 |
| Styling | Tailwind + CSS variables (design tokens) | 011 |
| State | Zustand + custom versioned persistence | 010 |
| Content | JSON + zod validation at build | 003 |
| Persistence | localStorage (single root key) | 001 |
| AI | Provider adapter, grounded prompts, validators, fallback | 006 |
| Rate limiting/cache | Upstash Redis, token bucket | 007 |
| Hosting | Vercel (primary), container (alternate) | 008 |
| Offline | Service worker (PWA) | 009 |
| Tests | Vitest, fast-check, Testing Library, Playwright, axe | 012 |

## 19. Open technical questions

- Which LLM provider/model and what are its rate limits and price? (Fill `AI_*` env defaults in `docs/14`.)
- Is Redis (Upstash) acceptable on the team's accounts, or do we run in-memory only for the event? (Affects limit accuracy, see `docs/13` §9.)
- Final hosting region (Paris/Frankfurt recommended for French users).
- Do we ship the PWA offline mode tonight or list it as a roadmap item?
