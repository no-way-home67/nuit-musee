# 12 — API specification (v1)

> **D5 (`docs/24`):** the API is a NestJS app under the same `/api/v1` prefix. Museum read endpoints (`/wings`, `/rooms`, `/exhibits`, `/timeline`, `/tours`, `/content/version`), the optional visitor `POST /proposals`, and the **CORS allowlist rule** are specified in `docs/24` §8. Read "route handler" as "Nest controller". The pipeline in §4 is implemented inside `AiPipelineService` with the cache lookup **before** the AI-cost limiter (Decision D2). `GET /health/ready` also checks PostgreSQL (`SELECT 1`, ≤ 300 ms); a database failure is `degraded` (still 200) because AI and Tables do not depend on it.

The API is small on purpose: session, AI proxy, error report, health. The **game engine runs in the browser**; the API only provides optional AI text. The zod schemas in the codebase are the executable source of truth; this document is the contract that contract tests and the client are written against.

## 1. Conventions

| Item | Rule |
|---|---|
| Base path | `/api/v1` (path versioning; breaking changes → `/api/v2`) |
| Format | JSON, UTF-8, `Content-Type: application/json` on request bodies |
| Methods | `GET` for reads without body, `POST` for everything else; no PUT/DELETE tonight |
| Auth | Anonymous **signed session token** in `Authorization: Bearer <token>` (see §3). Not a user identity |
| Idempotency | AI endpoints are **idempotent by cache**: identical inputs return the same validated output within the TTL. No idempotency keys required |
| Caching | All responses carry `Cache-Control: no-store` (server-side cache is internal) |
| CORS | **Strict allowlist (D5, replaces "same-origin only").** Exact origins from `CORS_ORIGIN`, no wildcard, no credentials, `GET`/`POST` only, preflight cache 600 s; the API refuses to start in production without `CORS_ORIGIN`. State-changing and AI requests also require an allowed `Origin` (403 `forbidden_origin`). The `Sec-Fetch-Site` check is dropped because web → API calls are cross-site by design |
| Content types | Only `application/json` accepted; others → 415 |
| Body size | Max 4 KB (16 KB for `/ai/calibration`); larger → 413 |
| Unknown fields | Rejected (strict schemas) → 400 `invalid_request` |
| Time | Server time in ISO 8601 UTC; durations in ms or seconds as named |
| Compatibility | Within v1 only **additive** changes (new optional fields, new endpoints) |

### 1.1 Common request headers

| Header | Required | Notes |
|---|---|---|
| `Authorization: Bearer <token>` | All except `/health`, `/session` | |
| `X-Request-Id` | No | Client UUID; server generates one if missing and echoes it |
| `X-Content-Version` | AI endpoints | The client's `contentVersion`; mismatch → server uses fallback and says so |
| `Accept-Language` | No | Informational |

### 1.2 Common response headers

| Header | When | Notes |
|---|---|---|
| `X-Request-Id` | Always | |
| `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` | Rate-limited endpoints | Follows the IETF RateLimit header fields draft (seconds until reset) |
| `Retry-After` | 429 and 503 | Seconds |
| `Server-Timing` | AI endpoints | e.g. `cache;desc="miss", llm;dur=1840` |
| Security headers | Always | See `docs/15` |

### 1.3 Success envelope

```
{
  "data": { ...endpoint specific },
  "meta": {
    "requestId": "uuid",
    "source": "ai" | "cache" | "fallback",
    "degraded": false,
    "degradedReason": null | "budget" | "breaker_open" | "provider_error" | "validation_failed" | "content_mismatch" | "ai_disabled" | "timeout",
    "model": "string | null",
    "promptVersion": "string",
    "latencyMs": 123
  }
}
```

A response with `source: "fallback"` is still **HTTP 200** and fully usable; clients render it exactly like AI text but may show a subtle "texte pré-rédigé" hint.

### 1.4 Error format (RFC 9457 problem details)

`Content-Type: application/problem+json`

| Field | Meaning |
|---|---|
| `type` | URI-like identifier, e.g. `https://mediodds.example/errors/rate-limited` |
| `title` | Short human summary |
| `status` | HTTP status |
| `code` | Stable machine code (table below) |
| `detail` | Human-readable explanation (no secrets, no internals) |
| `requestId` | For support/logs |
| `retryAfterSeconds` | Present for 429/503 |
| `errors` | For 400: array of `{ path, message }` |

| Code | HTTP | Meaning | Client behaviour |
|---|---|---|---|
| `invalid_request` | 400 | Schema/limits violated | Do not retry; treat as bug; use fallback |
| `unauthorized` | 401 | Missing/invalid/expired token | Re-mint session once, retry once, else fallback |
| `forbidden_origin` | 403 | Origin/Fetch-Metadata check failed | Fallback |
| `not_found` | 404 | Unknown item id | Fallback |
| `payload_too_large` | 413 | Body too big | Fallback |
| `unsupported_media_type` | 415 | Wrong content type | Fallback |
| `rate_limited` | 429 | Bucket empty | Fallback now; disable the AI button for `retryAfterSeconds` |
| `internal_error` | 500 | Unexpected | Fallback |
| `service_unavailable` | 503 | Budget exhausted / maintenance | Fallback; honour `Retry-After` |

Errors that are **not** errors: provider failure, timeout, invalid LLM output → handled server-side and returned as **200 + fallback**.

## 2. Endpoint catalogue

| Method | Path | Purpose | Auth | Cost weight | Cache TTL | Priority |
|---|---|---|---|---|---|---|
| GET | `/health` | Liveness | No | 0 | — | Must |
| GET | `/health/ready` | Readiness (Redis, config) | No | 0 | — | Should |
| POST | `/session` | Mint anonymous session token | No | 0 (separate mint limit) | — | Must |
| POST | `/ai/feedback` | Explain a result at the learner's level | Yes | 1 | 7 d | Must |
| POST | `/ai/variant` | Rewrite a question keeping the same fact | Yes | 2 | 24 h | Must |
| POST | `/ai/calibration` | Advice from calibration stats | Yes | 1 | 1 h | Should |
| POST | `/ai/explain` | Re-explain a lesson step at another level | Yes | 2 | 30 d | Should |
| POST | `/ai/bluff` | Dr. Croupier pitch/reveal for a claim | Yes | 1 | 30 d | Should |
| POST | `/ai/ask` | Grounded Q&A on the current lesson | Yes | 4 | 1 h | Could |
| POST | `/report` | Report a content error | Yes | 0 (own limit) | — | Should |
| POST | `/telemetry` | Anonymous web-vitals (optional, off by default) | Yes | 0 | — | Could |

Not an endpoint: **placement (buy-in)** runs entirely in the browser from a fixed item bank (no LLM needed). **Content** is bundled and served as static files, not via API.

## 3. Sessions and tokens

### 3.1 Purpose
Give each browser a stable identity for **rate limiting and abuse control**. It is not authentication of a person and carries no personal data.

### 3.2 `POST /api/v1/session`

Request: empty body.

Response `data`:

| Field | Type | Notes |
|---|---|---|
| `token` | string | See format below |
| `expiresAt` | ISO datetime | TTL default **2 h** |
| `limits` | object | Informational: per-role burst/refill so the client can pre-throttle |

Server behaviour:
1. Check the **mint limit** per IP hash (default 20 per hour; burst 5). Over limit → 429.
2. Generate `sid` = 16 random bytes (base64url).
3. Build payload `{ v:1, kid, sid, iat, exp }`.
4. Sign: `token = "v1." + b64url(payload) + "." + b64url(HMAC-SHA256(secretFor(kid), "v1." + b64url(payload)))`.
5. Return the token. **Nothing is stored server-side.**

### 3.3 Verification (every protected request)
1. Split into 3 parts; check version `v1`.
2. Look up the secret by `kid` (current and previous accepted → **zero-downtime rotation**).
3. Recompute HMAC and compare with a **constant-time** comparison.
4. Check `exp > now` (allow 60 s skew).
5. Expose `sid` to the handler. Failure → 401 `unauthorized`.

### 3.4 Client handling
- Request lazily on first AI use; keep in memory and `sessionStorage`.
- Refresh at **80%** of the TTL.
- On 401: mint once, retry the original request once, then fallback.

### 3.5 Security note
Tokens can be minted by any script. That is acceptable because (a) minting is IP-limited, (b) every AI request is **also** limited per IP hash, (c) a global budget caps total spend. The token only prevents a *single* browser from monopolising capacity and allows per-session limits and cooldown UX. Optional hardening (Phase 2): proof-of-work or a privacy-friendly bot challenge on `/session`.

## 4. AI endpoints

General rules for **all** `/ai/*` endpoints:

1. **Request fields are ids and enums, never free-form question text**, except `/ai/ask` (bounded, treated as untrusted).
2. The server loads the item from the bundled content by id and builds the prompt itself.
3. If `X-Content-Version` ≠ server's `contentVersion` → respond 200 with fallback and `degradedReason: "content_mismatch"`.
4. Pipeline order: validate → verify token → (L1 limiter, already applied in middleware) → cache lookup → **on a miss only:** AI-cost limiter → budget → singleflight → breaker → LLM → validate output → cache set (see `docs/10` §6.2, `docs/13`, `docs/05`). Cache hits never consume AI-cost units.
5. Timeouts: server→LLM **8 s**; route `maxDuration` **10 s**; client gives up at **5–6 s** and uses its local fallback (the server may still complete and populate the cache).
6. Output is plain text (no HTML/Markdown links); the client renders it as text.

### 4.1 `POST /ai/feedback`

Request:

| Field | Type | Constraints |
|---|---|---|
| `itemId` | string | slug `^[a-z0-9-]{1,64}$`; must exist |
| `level` | enum | `easy \| intermediate \| advanced` |
| `answerId` | string | one of the item's option ids |
| `confidence` | number | 0.5–1.0 |

(The server derives `correct` from content; the client's claim is never trusted.)

Response `data`:

| Field | Type | Notes |
|---|---|---|
| `feedback` | string | ≤ 600 chars, French |
| `tone` | enum | `encourage \| neutral \| challenge` |
| `sourceIds` | string[] | Source ids from the item |

Cache key: `sha256(promptVersion | itemId | level | answerId | confidenceBand)` where `confidenceBand ∈ {low <0.7, mid 0.7–0.9, high >0.9}` — **bands, not raw values**, to raise the hit rate.
Fallback: the item's pre-written `explanation` + a templated calibration sentence.

### 4.2 `POST /ai/variant`

Request:

| Field | Type | Constraints |
|---|---|---|
| `itemId` | string | slug `^[a-z0-9-]{1,64}$`; must exist |
| `level` | enum | `easy \| intermediate \| advanced` |
| `readingLevel` | enum | `plain \| standard \| technical` |
| `seed` | integer | 0–7; the small range bounds the cache key space so random seeds cannot force unlimited LLM calls (`docs/13` §7.1) |

Response `data`:

| Field | Type | Notes |
|---|---|---|
| `variantId` | string | `sha256` prefix of the variant content |
| `prompt` | string | |
| `options` | `{id,text}[]` | same count as the original |
| `correctId` | string | |
| `explanation` | string | |

Rules: `variantsAllowed` must be true for the item (else 400). The validator enforces: same option count, exactly one correct option, correct option **semantically unchanged** (checked via the per-option `answerKey` in content), numbers ⊆ allowed numbers, no banned patterns.
Cache key includes `seed`, so the same seed returns the same variant.
Fallback: the original item (`source: "fallback"`).

### 4.3 `POST /ai/calibration`

Request:

| Field | Type | Constraints |
|---|---|---|
| `n` | integer | 5–10 000 |
| `brier` | number | 0–1 |
| `ece` | number | 0–1 |
| `overconfidence` | number | −1–1 (mean confidence − accuracy) |
| `weakGroups` | string[] | ≤ 3 skill-group slugs from content |
| `level` | enum | |

Response: `{ advice: string (≤ 280 chars) }`. Cache key: bucketed stats (rounded to 0.05) + groups + level.
Fallback: template selected by sign/size of `overconfidence`.

### 4.4 `POST /ai/explain`

Request: `lessonId`, `stepIndex`, `target (plain|standard|technical)`.
Response: `{ text: string (≤ 900 chars) }`. Fallback: pre-written variant if present, else the original step text.

### 4.5 `POST /ai/bluff`

Request: `claimId`, `phase (pitch|reveal)`.
Response: `{ text: string }`. For `pitch`, the verdict is **not** revealed. Fallback: raw claim text / the claim's explanation.

### 4.6 `POST /ai/ask` (optional)

Request: `lessonId`, `question` (string, 3–280 chars, Unicode-normalised, control characters rejected).
Pipeline additions:
1. Deterministic **pre-filter** for medical-advice patterns → returns the fixed refusal text with `source: "fallback"`, no LLM call.
2. Prompt wraps the question as untrusted data.
3. Retrieval is trivial: the whole lesson content (small) is included as context.
4. Output validator requires that factual claims map to the lesson content (heuristic: answer must cite at least one `sourceId` from the lesson; otherwise return "Je ne trouve pas cette information dans la leçon.").

Response: `{ answer: string (≤ 700 chars), sourceIds: string[] }`. Cost weight 4; stricter limits (see `docs/13`).

## 5. Other endpoints

### 5.1 `GET /health`
`200 { status: "ok", version, time }`. No dependencies checked.

### 5.2 `GET /health/ready`
Checks: Redis ping (≤ 300 ms), AI config presence (not a live LLM call), content version loaded.
`200 { status: "ready" | "degraded", checks: { redis: "ok|down", ai: "configured|missing|disabled", content: "ok" } }`. `degraded` is still 200 (the app works).

### 5.3 `POST /report`

Request:

| Field | Type | Constraints |
|---|---|---|
| `contentId` | string | slug, must exist (or `"app"`) |
| `kind` | enum | `content_error \| accessibility \| other` |
| `message` | string | 5–500 chars |
| `contentVersion` | string | |

Behaviour: validate, rate limit (5/hour/session), dedupe (10 min), log as a structured event, optionally forward to a webhook (env-configured). Response `202 { received: true }`. **No personal data requested.** Never echo `message` back unescaped.

### 5.4 `POST /telemetry` (optional, default off)
Accepts `{ name: "LCP|INP|CLS", value, route, navType }`, sampled client-side at 10%, no identifiers beyond the session id (not stored). Returns 204.

## 6. Limits summary

Authoritative numbers and rationale are in `docs/13`. Summary of defaults:

| Scope | Limit |
|---|---|
| L1 request rate, every request (cache hit or miss), per IP hash | Token bucket, capacity 60, refill 2/s |
| L5 AI cost, **charged on cache miss only**, per session | Capacity 10 weighted units, refill 3 units/min |
| L5 AI cost, charged on cache miss only, per IP hash | Capacity 60 units, refill 12 units/min (class mode: 150 / 30 per min) |
| Session minting | Capacity 5, refill 20/hour per IP hash |
| `/ai/ask` extra bucket | Capacity 3, refill 10/hour per session |
| `/report` | Capacity 5, refill 5/hour per session |
| Global | Daily call budget with soft (80%) and hard (100%) thresholds |
| Concurrency | Max 10 concurrent LLM calls per instance (no queue) |

## 7. Contract tests

- Each endpoint has a test using the request/response schemas: valid, boundary, and invalid cases (see `docs/19`).
- A recorded-fixture provider verifies: output validator accepts good output; rejects wrong numbers, changed correct answer, banned patterns, wrong language, oversize.
- Error mapping tests assert status code + problem+json shape + `Retry-After` presence.
- A **fallback parity** test ensures every AI role has a non-empty fallback for every item id in content.

## 8. Versioning and deprecation

- v1 is stable for the event. Additive changes only.
- If a breaking change is unavoidable: ship `/api/v2`, keep v1 for one release, send `Deprecation` and `Sunset` headers on v1 responses.
- `promptVersion` (e.g. `feedback@3`) is separate from API version; bump it whenever prompt text changes (it is part of the cache key, so old cache entries are not reused).
