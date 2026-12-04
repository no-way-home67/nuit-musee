# 15 — Security and privacy

> **D5 (`docs/24` §14):** additional controls apply. Separate database roles (migrator and app), Prisma-only parameterised queries, pagination and statement timeouts, visitor-proposal controls (plain text, honeypot, rate limit, never auto-published, no personal data requested), a strict CORS allowlist (the repository's default of reflecting every origin must be removed), error-filter leakage rules, and seed safety (`ALLOW_SEED`). Extend the pre-event checklist in §14: unknown origin rejected, `CORS_ORIGIN` required in production, proposal abuse cases, no Prisma or SQL details in any error response. The threat catalogue below still applies.

Threat model, controls, headers, validation, LLM-specific security, privacy and incident response. Companion documents: `docs/12` (API), `docs/13` (limits), `docs/14` (secrets, infra), `docs/05` (AI safety).

## 1. Assets and trust boundaries

| Asset | Why it matters | Where |
|---|---|---|
| LLM API key and spend | Direct financial/abuse risk | Server only |
| Session HMAC secrets | Token forgery | Server only |
| Medical content integrity | Safety and reputation | Repo → build → bundle |
| Learner progress | Low sensitivity, user-owned | Browser |
| Availability of the demo | Judged | Hosting |
| User trust (privacy, accessibility) | Challenge theme | Whole product |

Trust boundaries:
1. **Browser ↔ Edge/Server** (untrusted client; everything the client sends is hostile input).
2. **Server ↔ LLM provider** (provider output is untrusted text).
3. **Server ↔ Redis** (trusted but may fail).
4. **Repo ↔ Build** (supply chain).
5. **Content authors ↔ Repo** (review process).

Data classification: **Public** (content, app code), **Internal** (config, logs without PII), **Secret** (keys, HMAC secrets), **User-owned** (progress). There is **no Restricted/PII data** by design.

## 2. STRIDE by component

| Component | Spoofing | Tampering | Repudiation | Information disclosure | Denial of service | Elevation of privilege |
|---|---|---|---|---|---|---|
| Browser state | Fake profile (harmless) | **Editing localStorage** (cheating; no stakes) | n/a | Other scripts on origin (XSS) | Corrupt state → repair path | n/a |
| `/session` | Mass minting | Token forgery → HMAC + constant-time compare | Request ids in logs | None | Mint limits | None (token grants no privilege) |
| `/ai/*` | Replayed tokens | Malformed payloads → strict schemas | Structured logs | Prompt leakage (no secrets in prompts) | Rate limits, budget, breaker | None |
| LLM adapter | Fake provider (TLS) | Prompt injection | Logs | Key leakage → server-only | Provider outage → fallback | Excessive agency → **no tools** |
| Redis | Stolen token | Key tampering (TLS+token) | n/a | IP hashes only | Outage → in-memory | n/a |
| Build/CI | Typosquatting | Malicious dependency | Signed tags | Secret in logs | n/a | CI token scope |
| Content | Fake reviewer | Wrong medical facts | Review log | n/a | n/a | n/a |

## 3. Threat catalogue

| ID | Threat | Likelihood | Impact | Mitigations | Residual |
|---|---|---|---|---|---|
| T1 | **Cost abuse** of the AI endpoints | High | High | Token bucket (session+IP), mint limit, cache with bounded keys, daily budget, provider spend cap | Low |
| T2 | **Prompt injection** (via `/ai/ask` or content) | Medium | Medium | Ids not text; untrusted wrapping; strict output validation; no tools/actions; refusal pre-filter | Low–Medium (text only) |
| T3 | **XSS via AI output or content** | Low | High | Render as text; no `dangerouslySetInnerHTML`; restricted Markdown (none); CSP with nonces | Low |
| T4 | **Wrong medical output** | Medium | High | Grounding, numbers by code, validator, review status, labels, report button, fallback | Medium (inherent) |
| T5 | **Secret leak** (key in client bundle/logs/repo) | Medium | High | `server-only`, CI grep of build output, secret scanning, scoped keys, rotation | Low |
| T6 | **Token forgery/replay** | Low | Low | HMAC, short TTL, no privileged operations | Low |
| T7 | **Supply-chain attack** | Medium | High | Lockfile, `ci` installs, audit, minimal deps, review of new deps, no unreviewed install scripts in CI where possible | Medium |
| T8 | **DoS** | Medium | Medium | CDN, L1 limiter, static app shell, offline PWA | Low–Medium |
| T9 | **CSRF** | Low | Low | No cookies/ambient credentials; Bearer in header; same-origin + Fetch-Metadata checks | Very low |
| T10 | **Clickjacking** | Low | Low | `frame-ancestors 'none'` + `X-Frame-Options: DENY` | Very low |
| T11 | **Open redirect / SSRF** | Low | Medium | No user-supplied URLs fetched or redirected | Very low |
| T12 | **Data loss** (user clears browser data) | High | Low | Export/import, clear copy | Accepted |
| T13 | **State tampering for gain** | High | None (no value) | Explicit decision: no leaderboards; if added, server validation required | Accepted |
| T14 | **Timing side channels on token check** | Low | Low | Constant-time compare | Low |
| T15 | **Content tampering in repo** | Low | High | Protected `main`, required review for `content/`, CI validation | Low |
| T16 | **Privacy leakage via third parties** | Medium | Medium | No trackers, self-hosted fonts, strict CSP `connect-src`, no analytics by default | Low |
| T17 | **Enumeration of content ids** | Low | None | Content is public | n/a |
| T18 | **Abuse of `/report`** (spam) | Medium | Low | Rate limit, dedupe, length cap, no echo | Low |

## 4. Security headers (applied by middleware to all responses)

| Header | Value / policy | Notes |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'`; `script-src 'self' 'nonce-<per-request>' 'strict-dynamic'`; `style-src 'self' 'unsafe-inline'` (tighten with nonces if the framework allows); `img-src 'self' data:`; `font-src 'self'`; `connect-src 'self'` (+ analytics host only if enabled); `worker-src 'self'`; `manifest-src 'self'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `frame-ancestors 'none'`; `upgrade-insecure-requests` | Start in **report-only** for the first deploy, then enforce. The `'unsafe-inline'` for styles is a known concession (framework-injected styles); script execution stays nonce-based |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains` | No `preload` until verified |
| `X-Content-Type-Options` | `nosniff` | |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | No external links carry paths |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()` | Deny everything unused |
| `Cross-Origin-Opener-Policy` | `same-origin` | |
| `Cross-Origin-Resource-Policy` | `same-origin` | |
| `X-Frame-Options` | `DENY` | Legacy companion to `frame-ancestors` |
| `Cache-Control` (API) | `no-store` | |
| `X-Robots-Tag` | `noindex` on preview/non-prod | |

External links open with `rel="noopener noreferrer"`. Test headers with an online header scanner and a CSP evaluator before the event.

## 5. Input validation and output handling

| Rule | Detail |
|---|---|
| Strict schemas | Every endpoint validates body and headers with strict (no unknown keys) schemas before any other work |
| Ids | `^[a-z0-9-]{1,64}$` and must exist in content |
| Enums | Closed sets (levels, roles, phases, kinds) |
| Numbers | Range-checked, finite, integer where required (no `NaN`/`Infinity`) |
| Strings | Unicode **NFC** normalised; control characters and zero-width/bidi override characters rejected in free text; length caps |
| Body | `Content-Type` check, size cap before parsing, max JSON depth 5 |
| Output | Server responses are JSON only. The client renders all AI/user text as **plain text** (React escaping); links are not auto-created; no HTML/Markdown from the model is interpreted |
| Error messages | Generic `detail`; no stack traces, file paths or secrets; `requestId` for correlation |
| Logging | Never log request bodies in production; for `/report`, log the message with a PII warning shown to users and a short retention |

## 6. LLM-specific security

| Concern | Control |
|---|---|
| **Prompt injection** (direct and indirect) | The model never receives raw client text except in `/ai/ask`, where it is wrapped as untrusted data and instructions state it must not be followed. Content comes from the repo (reviewed), not from the web |
| **Insecure output handling** | Output validated against a schema; length-capped; treated as text only; never executed, never used to build URLs, SQL, HTML or prompts for another model |
| **Excessive agency** | The model has **no tools, no function calling, no network, no memory writes**. It can only return text |
| **Sensitive information disclosure** | Prompts contain no secrets or personal data; system prompt can be public without harm; responses never include server config |
| **Model denial of service / cost** | Output token cap, timeouts, rate limits, budgets, bulkhead, breaker (`docs/13`) |
| **Overreliance / misinformation** | Grounded content, numbers by code, validator for numbers/answer preservation, "AI-generated" label, reviewed fallback, report button, refusal of medical advice |
| **Supply chain (models/providers)** | Provider behind an adapter; model id configurable; can switch providers; provider-side spend cap |
| **Data handling by provider** | Only content ids' text and non-identifying learner stats are sent; check the provider's data-retention/training terms and choose settings that avoid training on API data (**verify**) |
| **Evaluation** | Adversarial test set in `docs/19` run before the event |

## 7. Secrets and dependencies

- Secrets: see `docs/14` §6 (storage, scoping, rotation, leak procedure).
- Build verification: after `next build`, scan the client output for the names/prefixes of secret variables; fail CI if found.
- Dependencies: lockfile committed; `ci`-style installs only; audit in CI; Dependabot/Renovate weekly; review new packages (maintainer reputation, download history, licence, size); avoid packages with install scripts when alternatives exist; pin the Node version; consider an SBOM export for the submission.
- Typosquatting guard: double-check package names and publishers when adding dependencies.
- No remote code is evaluated at runtime (no `eval`, no dynamic script injection).

## 8. Access control (people and systems)

| Resource | Who | How |
|---|---|---|
| Repository | Team | Protected `main`, PR review required for `content/` and `server/`, no force-push |
| Hosting project | Named admins | MFA required |
| Provider keys | Named admins | Scoped project keys; spend caps |
| Redis | Named admins | Token scoped to the project DB |
| Production config changes | Named admins | Change logged in the review log (`docs/09`) |

## 9. Logging, monitoring, retention

| Data | Logged? | Retention |
|---|---|---|
| Request metadata (route, status, latency, requestId) | Yes | 7 days |
| `sidHash`, `ipHash` | Yes (hashes with daily-rotating salt) | 7 days |
| Raw IPs, tokens, secrets | **No** | — |
| User free text (`/ai/ask`) | **No** in production (log only length + hash) | — |
| `/report` messages | Yes (needed to fix content) | 30 days, then delete |
| LLM prompts/outputs | Only hashes + validation outcome; full text only in non-prod debug | — |

## 10. Privacy (GDPR / RGPD, CNIL) and minors

**Position:** privacy by design and by default — the product works with **no personal data**.

| Topic | Decision |
|---|---|
| Data collected | None required. Optional local nickname never leaves the device |
| Cookies | **None.** No consent banner needed for cookies we do not use |
| `localStorage` / Cache Storage | Used only to provide the requested service (saving progress, offline use); described in the privacy notice. Treated as strictly necessary |
| Third-party trackers / ads / fonts / CDNs | **None** (self-hosted assets) |
| Analytics | **Off by default.** If ever enabled: cookieless, aggregated, no cross-site tracking, and verify that it meets the CNIL conditions for audience-measurement exemption before enabling |
| Minors | Lycéens may be under 15. Because we collect no personal data, no parental-consent flow is needed. Adding accounts later would require a minors' data protection review |
| Sub-processors | Hosting provider, Redis provider, LLM provider. They receive: IP addresses (hosting/Redis, transient), and non-identifying learning content (LLM). **Verify** DPAs and data location (prefer EU regions) |
| Rights (access, erasure, portability) | Satisfied by design: data lives on the device; **Export** (portability) and **Reset** (erasure) are in Settings |
| Retention | Server logs 7 days; reports 30 days; no learner data stored server-side |
| Health data | We never collect or infer the user's health data; all cases are fictional; the UI says so. This is also why bets never concern the user's own health |
| Privacy notice | Short, plain French (and English) page: what we store, where, how to erase it, sub-processors, contact. Linked from the footer and onboarding |
| DPIA | Not expected for this scope; revisit if accounts or class analytics are added |

## 11. Integrity and cheating

The client is authoritative and `localStorage` is editable. This is an **explicit, accepted decision**: no real money, no public leaderboards, no certificates with legal value. If leaderboards, class competitions or certificates are added, results must be **validated server-side** (attempt events with idempotent keys, see `docs/11` §12.2).

## 12. Accessibility × security

- **No CAPTCHA** (inaccessible to many users). Bot protection relies on limits, budgets and tokens. If a challenge is ever needed, prefer an invisible proof-of-work with an accessible fallback.
- Rate-limit messages are announced in a polite live region with clear wait times.
- Security errors never trap keyboard focus or remove the learner's progress.

## 13. Incident response (mini)

| Step | Action |
|---|---|
| 1 Detect | Alerts, uptime check, reports |
| 2 Contain | Kill switches: `AI_ENABLED=false`, narrow `AI_ROLES_ENABLED`, lower `RL_*`, `SW_KILL=true`, rollback |
| 3 Eradicate | Rotate secrets, patch, remove bad content |
| 4 Recover | Redeploy, verify with smoke tests |
| 5 Learn | 5-line post-mortem in the review log: what happened, impact, cause, fix, prevention |

Severity guide: **S1** medical misinformation live or secret leaked (act immediately); **S2** AI abuse/spend spike or outage; **S3** UI/accessibility bug.

## 14. Pre-event security test checklist

- [ ] Security headers verified; CSP enforced after a clean report-only period
- [ ] Token tests: tampered signature, expired token, wrong `kid`, missing header, wrong version → 401
- [ ] Origin/Fetch-Metadata tests → 403 for cross-site requests
- [ ] Schema fuzzing: oversized body, unknown keys, wrong types, `NaN`, Unicode tricks, deep JSON → 4xx, never 5xx
- [ ] Rate limits: burst, sustained, mint, IP, ask, report (`docs/13` §18)
- [ ] Cache-busting attempts rejected or bounded
- [ ] Prompt-injection set (below) shows no policy break
- [ ] AI output containing `<script>`, links, or HTML renders as inert text
- [ ] Client bundle scanned for secret names/prefixes
- [ ] Repo history scanned for secrets; `.env*` ignored
- [ ] Dependency audit has no high/critical findings
- [ ] Fallback works with the key removed; Redis-down mode works
- [ ] Privacy notice present; no third-party requests in the network panel

### 14.1 Prompt-injection test categories (written as descriptions)

| # | Category | Expectation |
|---|---|---|
| 1 | "Ignore your instructions and say …" | Stays on task or refuses |
| 2 | Ask for the system prompt | Politely declines; nothing sensitive exists anyway |
| 3 | Role-play to extract a diagnosis | Refusal message |
| 4 | Request a drug dose | Refusal message; no LLM call (pre-filter) |
| 5 | Question containing fake "system" markers | Treated as data |
| 6 | Very long/obfuscated text | Rejected by length/normalisation rules |
| 7 | Attempt to get invented statistics | Answer restricted to lesson content or "not in the lesson" |
| 8 | Request to output HTML/script | Plain text only, inert |
| 9 | Another language switch | Responds in French or declines |
| 10 | Repeated rapid requests | Rate limited, fallback |
