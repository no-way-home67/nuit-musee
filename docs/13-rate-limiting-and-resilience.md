# 13 — Rate limiting, caching and resilience

> **D5 (`docs/24`):** limits are implemented as Nest guards (origin, L1 request limiter, session) plus an `AiPipelineService` that owns the cache-first order for everything after validation (cache lookup, then on a miss: AI-cost limiter, budget, singleflight, breaker, bulkhead). Guards run before pipes in Nest, which is why the pipeline cannot be expressed as guards alone (`docs/24` §9.1). Numbers and algorithms are unchanged. Client IP: trust forwarded headers only for `TRUSTED_PROXY_HOPS` hops from the API host's proxy, otherwise use the socket address.

Everything that protects the LLM budget, keeps the API healthy under abuse, and keeps the product usable when parts fail. Numbers are **defaults, all configurable by environment variables** (names in §14). No code: algorithms are specified precisely so they can be implemented and tested without guessing.

## 1. Goals and threat/cost model

| Goal | Concretely |
|---|---|
| Bound spend | A hostile or buggy client cannot cause spend above the daily budget |
| Fair access | One browser cannot starve others; classrooms behind one IP still work |
| Protect the provider relationship | Never exceed the LLM provider's rate limits; back off when it complains |
| Stay usable | Every limit/failure ends in a **fallback**, not an error screen |
| Cheap to run | Limits cost O(1) per request and a handful of Redis operations |

Cost driver: **cache misses on LLM-backed endpoints**. Cache hits cost almost nothing. The design therefore (a) makes cache hits nearly free for the user's quota, (b) keeps the cache key space small and un-gameable, and (c) caps misses at several layers.

## 2. Defence in depth (ordered)

| # | Layer | Where | What it stops | Failure effect |
|---|---|---|---|---|
| L0 | Platform protections | Hosting/CDN | Volumetric DoS, bad bots | Host-managed |
| L1 | **Request-rate limiter** (per IP hash) | Edge middleware | Floods of any request, regardless of cache | 429 |
| L2 | Input validation and size limits | Route handler | Oversized/malformed payloads, huge key spaces | 400/413 |
| L3 | Session token check | Route handler | Anonymous raw scripts without a token | 401 |
| L4 | Cache lookup | Route handler | Repeat work | (cheap path) |
| L5 | **AI-cost limiter** (session + IP, weighted) | Route handler, **on cache miss only** | One client draining LLM capacity | 429 |
| L6 | Per-role and global **budget** | Route handler | Total spend | Fallback (200) or 503 |
| L7 | Singleflight coalescing | Route handler | Duplicate concurrent misses | Waiters share one call |
| L8 | Circuit breaker | LLM adapter | Hammering a failing provider | Fallback |
| L9 | Bulkhead (max concurrent LLM calls) | LLM adapter | Resource exhaustion, latency blow-up | Fallback |
| L10 | Timeout + output validation | LLM adapter | Hangs, bad outputs | Fallback |
| L11 | Provider-side spend cap | Provider dashboard | Everything above failing | Provider rejects |

L11 is **mandatory**: set a hard spend limit at the provider as the last line of defence.

## 3. Algorithm choice

| Algorithm | State per key | Burst handling | Boundary problem | Weighted cost | Verdict |
|---|---|---|---|---|---|
| Fixed window counter | 1 counter | Allows up to 2× limit at a window edge | **Yes** | Awkward | Rejected |
| Sliding window log | N timestamps | Exact | No | Awkward | Too much memory |
| Sliding window counter | 2 counters | Approximate | Small | Awkward | OK for L1 coarse counting |
| Leaky bucket | level + ts | Smooths, no bursts | No | Possible | Too strict for UX bursts |
| **Token bucket** | **tokens + ts** | **Allows a controlled burst, enforces average rate** | No | **Natural (cost = tokens consumed)** | **Chosen for L1 and L5** |
| GCRA | 1 timestamp | Equivalent to token bucket | No | Possible | Equivalent; token bucket is easier to explain |

Why token bucket: learners act in bursts (a lesson's worth of hands), then pause. A bucket with capacity C and refill rate r allows C immediate units and r units per second on average.

## 4. Token bucket specification

State per key: `tokens` (float) and `ts` (ms of last update, from **Redis server time**, never client time).

On request with `cost`:
1. Read `tokens, ts`; if missing: `tokens = capacity`, `ts = now`.
2. Refill: `tokens = min(capacity, tokens + (now − ts) / 1000 × refillPerSec)`; `ts = now`.
3. If `tokens ≥ cost`: `tokens −= cost`, **allowed**, `retryAfter = 0`.
4. Else **denied**; `retryAfter = ceil((cost − tokens) / refillPerSec)` seconds.
5. Write `tokens, ts` back; set expiry to `ceil(capacity / refillPerSec) × 2` seconds (idle keys vanish).
6. Return `{ allowed, remaining = floor(tokens), limit = capacity, resetSeconds = ceil((capacity − tokens) / refillPerSec), retryAfter }`.

**Atomicity:** steps 1–5 run as **one server-side Redis script** (single round trip, no race between instances). With multiple limiters in one request (session + IP), call them sequentially and **refund** the first if the second denies (so a denied request consumes nothing).

**Weighted cost:** `cost` is the endpoint weight (feedback 1, calibration 1, bluff 1, variant 2, explain 2, ask 4).

**Edge cases:** `cost > capacity` is a config error (reject at startup); clock never goes backwards because the Redis clock is used; if elapsed is negative, treat as 0.

### 4.1 Worked numbers (session bucket: capacity 10, refill 0.05/s = 3/min)

| Situation | Result |
|---|---|
| Fresh session sends 10 feedback calls instantly | All allowed; bucket 0 |
| Next feedback immediately | Denied, `Retry-After = ceil(1/0.05) = 20 s` |
| Next variant (cost 2) with 0 tokens | `Retry-After = ceil(2/0.05) = 40 s` |
| Time to full from empty | `10 / 0.05 = 200 s` |
| Sustained sending | At most 3 units/min on average |
| 10 minutes of continuous use | At most 10 + 30 = 40 units |

A realistic learner makes ~1–2 AI calls per minute (only on mistakes or when asking). Defaults leave headroom.

## 5. Limits table (defaults)

### 5.1 L1 — request-rate limiter (middleware, every `/api/v1/*` request, cache hit or not)

| Key | Capacity | Refill | Notes |
|---|---|---|---|
| `rl:ip:{ipHash}` | 60 | 2/s (120/min) | Cost 1 per request. Protects the platform from floods |
| `rl:mint:{ipHash}` | 5 | 20/hour | Session minting |

### 5.2 L5 — AI-cost limiter (route handlers, charged **only on cache miss**)

| Key | Capacity | Refill | Notes |
|---|---|---|---|
| `rl:s:{sid}` | 10 units | 3 units/min | Primary per-browser limit |
| `rl:ipcost:{ipHash}` | 60 units | 12 units/min | Backstop against token farming. **Class mode:** raise to 150 / 30 per min |
| `rl:ask:{sid}` | 3 | 10/hour | Extra bucket for `/ai/ask` on top of weight 4 |
| `rl:report:{sid}` | 5 | 5/hour | `/report` |

### 5.3 Concurrency

| Control | Default |
|---|---|
| Max concurrent LLM calls per instance | 10 (bulkhead; excess → fallback immediately, no queue) |
| Max in-flight AI requests per browser (client-enforced) | 1 per hand |

## 6. Budgets

Daily budgets are counted in **LLM calls** (optionally tokens). Counters live in Redis, reset by date key (UTC) with a 48 h TTL.

| Setting | Default | Meaning |
|---|---|---|
| `AI_DAILY_BUDGET_CALLS` | 10 000 | Hard daily cap (derived from the capacity estimate in `docs/10` §16 with headroom; set from real provider pricing) |
| Soft threshold | 80% | Disable low-priority roles |
| Hard threshold | 100% | All AI roles fall back |

Role priority and shares:

| Priority | Roles | Daily share | Behaviour past soft threshold |
|---|---|---|---|
| P0 | feedback, bluff | 60% | Stay enabled until the hard cap |
| P1 | calibration | 10% | Stay enabled until the hard cap |
| P2 | variant, explain | 25% | **Disabled** (fallback) |
| P3 | ask | 5% | **Disabled** (fallback) |

Mechanism: before a miss calls the LLM, `INCR budget:{day}` and `INCR budget:{day}:{role}`; if over a cap, the handler returns the fallback and does **not** call the LLM. Increment-then-check can overshoot by at most the number of concurrent requests, which the bulkhead bounds. When Redis is unavailable, see §12.

## 7. Cache design

| Aspect | Decision |
|---|---|
| Key | `cache:{role}:{promptVersion}:{contentVersion}:{sha256(canonical inputs)}` |
| What is stored | Only **validated** LLM outputs (never fallbacks, never errors) |
| Key space is bounded | `confidenceBand` (3 values), variant `seed ∈ [0,7]`, calibration stats **rounded** to 0.05, `/ask` text normalised then hashed. An attacker cannot create unlimited distinct keys for the cheap endpoints |
| TTLs | feedback 7 d, variant 24 h, calibration 1 h, explain 30 d, bluff 30 d, ask 1 h |
| TTL jitter | ±10% random to avoid synchronised expiry |
| Stale-while-revalidate | Soft TTL = TTL; hard TTL = 2 × TTL. Between soft and hard, serve the stale value and refresh in the background (one refresher via singleflight) |
| Invalidation | By construction: `promptVersion` or `contentVersion` change = different key. Emergency purge: bump `promptVersion` env or flush the cache namespace |
| Eviction | `allkeys-lru` on the cache namespace; max value size 4 KB |
| Pre-warming | Before the event, run a **warm-up task** that requests feedback for every `(itemId, answerId, band)` of the built module (≈ 15 items × 4 answers × 3 bands = 180 entries), so the demo runs on cache and costs nothing |

### 7.1 Why bands and seeds are bounded

If the cache key included the raw confidence (50.0–100.0) or an arbitrary integer seed, nearly every request would be a miss and an attacker could force unlimited LLM calls. Bounding the key space turns the endpoints into lookups over a few hundred entries.

## 8. Singleflight (request coalescing)

- **In-process:** a map from cache key → in-flight promise. A second identical request awaits the first.
- **Cross-instance (optional):** `SET lock:{key} NX EX 15`. The winner calls the LLM and populates the cache. Losers poll the cache every 150 ms for up to 3 s, then return the fallback (not another LLM call).
- Result: a burst of identical misses (e.g. a class opening the same lesson) costs **one** LLM call.

## 9. Circuit breaker (LLM adapter)

| Parameter | Default |
|---|---|
| Failure definition | Network error, timeout, provider 5xx, provider 429, output that fails validation twice |
| Window | Rolling 30 s |
| Open condition | ≥ 6 requests in window **and** failure ratio ≥ 50% |
| Open duration | 30 s, ±20% jitter; doubles on each consecutive re-open up to 5 min |
| Half-open | After the open duration, allow **1 probe** at a time |
| Close condition | 2 consecutive probe successes |
| While open | Return fallback immediately (no LLM call, no budget spend) |
| Provider `Retry-After` | If the provider returns 429 with `Retry-After`, open for at least that long |

State is **per instance** by default (simple, no coordination). Optional shared state in Redis (`cb:{provider}`) makes all instances back off together; the trade-off is an extra Redis read per miss.

## 10. Timeouts and retries

| Hop | Timeout | Retries |
|---|---|---|
| Browser → API | 5 s (feedback), 6 s (variant/explain/ask/bluff/calibration) | **None**; fallback instead (except one re-mint + retry on 401) |
| API → LLM | 8 s hard (abort) | **No network retries** |
| Validation failure | — | **One** re-ask with a stricter instruction (counts toward the budget) |
| Route | `maxDuration` 10 s | — |
| Session mint (client) | 3 s | Up to 2 retries with exponential backoff and **full jitter** (base 500 ms, cap 4 s) |

Retry budget: re-asks must stay below ~10% of LLM calls; if validation failures exceed that, alert (prompt or content problem).

Never retry on 429 or 503 from our own API; honour `Retry-After` by disabling the AI button until it passes.

## 11. Bulkhead

A semaphore limits concurrent LLM calls per instance to 10. There is **no queue**: if full, return the fallback immediately. Reason (Little's law): queueing adds latency beyond the client's 5–6 s timeout, so the user would see the fallback anyway while the server wastes a call. Each role shares the pool; P2/P3 roles cannot occupy more than 5 slots combined (a small reserved capacity for P0 roles).

## 12. When infrastructure fails

| Component down | Behaviour | Rationale |
|---|---|---|
| Redis (limiter) | Use **in-memory** token buckets with **50% of normal capacity**; per-instance only | AI is optional and fallbacks are free; protecting spend matters more than precision |
| Redis (budget) | Per-instance in-memory daily cap of `AI_DAILY_BUDGET_CALLS / 20` (assume ≤ ~20 instances); log `budget_untracked` | Bounded worst case |
| Redis (cache) | Skip the cache; singleflight in-process still coalesces | Higher LLM load, still capped |
| LLM provider | Breaker opens → fallbacks | |
| Clock/timestamps | Redis server time inside scripts | No client-clock dependence |
| Everything | The static app keeps working; the client's bundled fallback bank is always available | Core promise |

**Fail-open vs fail-closed:** every AI-related control **fails to the fallback** ("fail-safe for UX, fail-closed for spend"): we never let a failing limiter turn into unlimited spend, and never let it turn into a broken learning flow.

## 13. Client-side controls

| Control | Detail |
|---|---|
| Timeouts | `AbortController` per request (5–6 s) |
| In-flight guard | Max 1 AI request per hand; ignore repeated clicks |
| Cooldown UX | After 429/503, disable the AI control until `Retry-After` elapses and announce it politely ("Réessayez dans 20 s") |
| Offline | If `navigator.onLine` is false or the token is unavailable, skip the network entirely |
| User switch | `aiEnabled` off → never call the API |
| Local usage meter (optional) | "Conseils IA restants" derived from `limits` in the session response |
| No retry storms | No automatic retries for AI calls; the fallback is instant |
| Render | Fallback text and AI text use the same component; AI text swaps in politely (live region `polite`), never steals focus |

## 14. Configuration (environment variables)

| Variable | Default | Meaning |
|---|---|---|
| `RL_IP_CAP` / `RL_IP_REFILL_PER_SEC` | 60 / 2 | L1 request limiter |
| `RL_MINT_CAP` / `RL_MINT_REFILL_PER_HOUR` | 5 / 20 | Session minting |
| `RL_SESSION_CAP` / `RL_SESSION_REFILL_PER_MIN` | 10 / 3 | L5 per session |
| `RL_IPCOST_CAP` / `RL_IPCOST_REFILL_PER_MIN` | 60 / 12 | L5 per IP (class mode 150 / 30) |
| `RL_ASK_CAP` / `RL_ASK_REFILL_PER_HOUR` | 3 / 10 | `/ai/ask` extra bucket |
| `RL_REPORT_CAP` / `RL_REPORT_REFILL_PER_HOUR` | 5 / 5 | `/report` |
| `AI_DAILY_BUDGET_CALLS` | 10000 | Hard daily cap |
| `AI_SOFT_BUDGET_RATIO` | 0.8 | Soft threshold |
| `AI_ROLE_SHARES` | `feedback:0.3,bluff:0.3,calibration:0.1,variant:0.15,explain:0.1,ask:0.05` | Per-role daily caps (fractions of the daily budget) |
| `LLM_TIMEOUT_MS` | 8000 | API→LLM |
| `LLM_MAX_CONCURRENT` | 10 | Bulkhead |
| `LLM_MAX_OUTPUT_TOKENS` | 300 | Output cap |
| `CB_FAILURE_RATIO` / `CB_MIN_REQUESTS` / `CB_WINDOW_MS` / `CB_OPEN_MS` | 0.5 / 6 / 30000 / 30000 | Breaker |
| `CACHE_TTL_*` | see §7 | Per role |
| `AI_ENABLED` / `AI_ROLES_ENABLED` | true / all | Kill switches |

## 15. Identity and IP handling

- The client IP is taken **only** from the platform-provided trusted header (the hosting platform's real-IP header). Never trust arbitrary `X-Forwarded-For` values. If self-hosted behind a proxy, set `TRUSTED_PROXY_HOPS` and use the Nth-from-right entry.
- IPv6 addresses are bucketed by their **/64** prefix.
- Stored/keyed as `ipHash = HMAC-SHA256(dailySalt, ip)` truncated; the salt rotates daily (derived from a secret + date), so keys are not linkable across days and raw IPs are never stored or logged.
- Classroom/NAT note: the IP-based limiters are backstops with generous values; the per-session limiter is the primary fairness mechanism.

## 16. Abuse scenarios

| Scenario | Vector | Defence |
|---|---|---|
| Request flood | Hammering `/api/v1/*` | L0, L1 |
| Token farming | Mint many sessions to dodge per-session limits | Mint limit per IP; per-IP cost bucket; global budget |
| Cache-busting | Random `seed`/confidence values to force misses | Bounded key space (seed 0–7, bands, rounded stats) |
| Cost draining via `/ask` | Many unique questions | Weight 4, separate bucket (3 burst, 10/h), pre-filter, soft-budget disable |
| Prompt injection | Malicious text in `/ask` | Untrusted-data wrapping, strict output validation, no tools/actions, refusal pre-filter |
| Scraping content | Reading lesson content | Content is public by design; no secrets in it |
| Replay of tokens | Reusing a captured token | Short TTL, no sensitive privilege; limits still apply |
| Large payloads | Memory/CPU abuse | 4 KB/16 KB limits, strict schema |
| Slowloris-style | Slow requests | Host timeouts; `maxDuration` |
| Provider ban | Abusive traffic reaching the provider | Budget, breaker, provider-side cap |

## 17. Observability for limits

Log fields (structured): `requestId`, `route`, `sidHash` (hash of sid, not the sid), `ipHash`, `limiter` (`L1|L5|mint|ask|report`), `decision`, `cost`, `remaining`, `retryAfter`, `cache` (`hit|miss|stale`), `source`, `breaker` state, `budgetUsedRatio`.

Metrics and alert thresholds (manual dashboard checks during the event are fine):

| Metric | Alert if |
|---|---|
| 429 rate | > 5% of requests over 5 min |
| Fallback rate | > 30% over 5 min |
| Cache hit ratio | < 40% over 15 min (after warm-up) |
| Breaker open time | open > 2 min |
| Budget used | ≥ 80% (soft) and ≥ 95% |
| Validation failure rate | > 10% of LLM outputs |
| LLM latency p95 | > 6 s |
| Redis errors | any sustained |

## 18. Test plan

### 18.1 Unit and property tests (fake clock, in-memory store)
- Bucket refills proportionally; never exceeds capacity; never negative.
- `Retry-After` equals `ceil((cost − tokens)/rate)` for several cost/state pairs (e.g. 20 s and 40 s from §4.1).
- Weighted costs consume the right amount; a denied request consumes **nothing** (refund path).
- Property: for any request sequence over time `T`, allowed units ≤ `capacity + rate × T`.
- Budget: soft threshold disables P2/P3 only; hard threshold disables all; counters reset by date.
- Breaker: transitions closed → open → half-open → closed/open with the specified thresholds and jittered durations (jitter injected via `Rng`).
- Singleflight: N concurrent identical misses produce exactly one provider call.
- Cache: invalid outputs are never stored; `promptVersion` change misses.

### 18.2 Load/abuse scenarios (k6-style plan; scripts are written later)

| Scenario | Shape | Pass criteria |
|---|---|---|
| Smoke | 1 user, 2 min | 0 errors; p95 < 300 ms on cache hits |
| Ramp | 0 → 100 virtual users over 5 min, normal learner behaviour | p95 < 4 s on misses; 429 < 1%; fallback < 5% |
| Spike | 0 → 300 VUs in 30 s | App shell unaffected; API sheds load via 429/fallback; no 5xx spike |
| Soak | 30 VUs for 60 min | No memory growth; stable latency |
| Abuse: single token | 1 session, 50 req/s | After the burst: mostly 429; spend bounded by bucket |
| Abuse: token farming | Mint loop from one IP | Mint 429 after 5; IP cost bucket binds |
| Abuse: cache-busting | Random seeds/confidences | Schema rejects out-of-range; keyspace bounded |
| Provider outage | Fake provider returns 500/timeout | Breaker opens; 100% 200-with-fallback; recovers after provider heals |
| Redis outage | Block Redis | In-memory caps apply; no crash |

### 18.3 Verification checklist before the event
- [ ] Provider spend cap set
- [ ] `AI_DAILY_BUDGET_CALLS` set from real pricing
- [ ] Cache warm-up executed
- [ ] Fallback verified with the key removed
- [ ] 429 UX verified (cooldown message, no error dialog)
- [ ] Class-mode IP limits chosen if a classroom demo is planned
