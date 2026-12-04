# 21 — Concepts glossary

Every engineering and learning-science concept used in MuséOdds, with a one-line definition and where it appears. Useful for onboarding teammates and for explaining the architecture to the jury.

## Architecture and design

| Concept | Meaning | Where used |
|---|---|---|
| Quality attributes / drivers | The ranked non-functional goals that shape design | `docs/10` §2 |
| C4 model | Context → containers → components diagrams | `docs/10` §4–6 |
| Layered architecture | Code divided into layers with allowed dependency directions | `docs/10` §7 |
| Ports and adapters (hexagonal) | Core logic depends on interfaces; I/O lives in swappable adapters | `docs/10` §8 |
| Dependency injection | Passing clock, RNG, storage in instead of importing them | `lib/` rules |
| Pure function | Same input → same output, no side effects | Engine (`docs/18`) |
| Determinism | Reproducible behaviour (seeded RNG, fake clock) | Tests, wheel |
| Finite state machine | Explicit states, events, guards | Table session (`docs/11` §6) |
| Idempotency | Repeating an operation has the same effect as doing it once | Reward application, AI endpoints |
| Light event sourcing | Append-only attempt log from which aggregates can be rebuilt | `docs/11` §2.8 |
| Projection | State derived from events | Phase 2 schema |
| Client-authoritative state | The browser owns progress | ADR-001 |
| Server-side rendering / static generation | Pre-rendered HTML for speed and accessibility | `docs/10` §11 |
| Hydration | Attaching interactivity to server-rendered HTML | `docs/17` §5.2 |
| Islands | Small interactive client components in a server-rendered page | `docs/17` §4 |
| Progressive enhancement | Core content works without JS or advanced features | `docs/17` §14 |
| Feature flags / kill switches | Config to turn features off quickly | `AI_ENABLED`, `SW_KILL` |
| Twelve-factor config | Configuration via environment variables | `docs/14` §3 |
| Architecture decision record | Short document explaining a decision | `docs/20` |

## Resilience and operations

| Concept | Meaning | Where used |
|---|---|---|
| Graceful degradation | Reduced functionality instead of failure | Fallback chain, `docs/10` §9.4 |
| Fail-safe vs fail-open | What a control does when it breaks | `docs/13` §12 |
| Timeout | Upper bound on waiting | `docs/13` §10 |
| Retry with exponential backoff and jitter | Spacing retries randomly to avoid storms | Session mint |
| Retry budget | Cap on extra calls from retries | `docs/13` §10 |
| Circuit breaker | Stop calling a failing dependency for a while | `docs/13` §9 |
| Bulkhead | Limit concurrency to isolate failures | `docs/13` §11 |
| Load shedding / backpressure | Refuse work to protect the system | 429, fallback |
| Request coalescing (singleflight) | One upstream call for many identical requests | `docs/13` §8 |
| Cache stampede | Many misses at once overload the origin | TTL jitter, SWR, singleflight |
| Stale-while-revalidate | Serve stale data while refreshing | Cache, service worker |
| Cache warm-up | Pre-populating the cache | Event prep |
| TTL jitter | Randomised expiry times | `docs/13` §7 |
| Little's law | Concurrency = arrival rate × latency | Capacity estimate |
| Capacity planning | Estimating load and cost from assumptions | `docs/10` §16 |
| Immutable assets | Content-hashed files cached forever | `docs/14` §8 |
| CDN | Edge cache for static files | `docs/14` |
| Blue/green-style rollback | Re-promote the previous deployment | `docs/14` §5 |
| Runbook | Step-by-step incident procedure | `docs/14` §15 |
| SLI / SLO / error budget | Measured indicator, target, tolerated failure | `docs/16` §5 |
| RED metrics | Rate, errors, duration | `docs/16` §4 |
| Structured logging | JSON logs with fixed fields | `docs/16` §2 |
| Correlation id | Id tying a request across components | `X-Request-Id` |
| Chaos testing | Injecting failures to verify behaviour | `docs/16` §13 |

## Rate limiting

| Concept | Meaning | Where used |
|---|---|---|
| Fixed window | Count per time window; edge bursts | Rejected, `docs/13` §3 |
| Sliding window | Smoother window counting | L1 alternative |
| Leaky bucket | Constant outflow smoothing | Rejected |
| Token bucket | Capacity + refill rate; allows bursts | `docs/13` §4 |
| GCRA | Timestamp-based equivalent of a token bucket | Alternative |
| Weighted cost | Different endpoints consume different amounts | `docs/13` §5 |
| Refund on denial | A request denied by a later limiter is not charged by an earlier one | `docs/13` §4 |
| `Retry-After` / RateLimit headers | Tell clients when to retry | `docs/12` §1.2 |
| Budget (spend cap) | Total allowed expensive operations per period | `docs/13` §6 |
| Defence in depth | Multiple independent protective layers | `docs/13` §2 |

## Security and privacy

| Concept | Meaning | Where used |
|---|---|---|
| Threat modelling (STRIDE) | Systematic threat categories per component | `docs/15` §2 |
| Least privilege | Minimum access needed | Keys, repo, hosting |
| HMAC | Keyed hash proving integrity/authenticity | Session tokens |
| Constant-time comparison | Avoids timing leaks | Token verification |
| Key rotation with overlap | Accept old and new keys briefly | `docs/12` §3, `docs/14` §6 |
| CSP with nonces | Restricts script execution to approved scripts | `docs/15` §4 |
| HSTS, nosniff, COOP/CORP, frame-ancestors | Browser hardening headers | `docs/15` §4 |
| Same-origin policy / Fetch Metadata | Reject cross-site requests | `docs/12` §1 |
| Input validation / strict schemas | Reject unexpected input | `docs/15` §5 |
| Output encoding | Render untrusted text as text | `docs/15` §5 |
| Prompt injection | Untrusted text trying to steer the model | `docs/15` §6 |
| Grounding | Constraining a model to supplied facts | `docs/05` |
| Output validation | Checking model output against rules | `docs/05`, `docs/15` |
| Excessive agency | Models acting beyond text output | Avoided: no tools |
| Supply-chain security | Trusting dependencies and build | `docs/15` §7 |
| Data minimisation | Collect only what is needed | `docs/15` §10 |
| Privacy by design | Privacy as default architecture | No accounts/cookies |
| Pseudonymisation (hashing with salt) | Replacing identifiers with salted hashes | `ipHash`, `sidHash` |
| GDPR/RGPD, CNIL | EU/French privacy regulation and regulator | `docs/15` §10 |

## Frontend and accessibility

| Concept | Meaning | Where used |
|---|---|---|
| WCAG POUR | Perceivable, Operable, Understandable, Robust | `docs/06` |
| RGAA | French accessibility reference framework | `docs/06` |
| ARIA live regions | Announce dynamic changes to assistive tech | Results, toasts |
| Focus management | Deciding where keyboard focus goes after changes | `docs/17` §9 |
| Landmarks and headings | Page structure for navigation | `docs/17` §8 |
| Reduced motion | Respecting `prefers-reduced-motion` | Wheel, flip |
| Forced colours | High-contrast OS mode support | `docs/19` §8 |
| Design tokens | Named design values as variables | `docs/17` §6 |
| Core Web Vitals (LCP, INP, CLS) | User-centric performance metrics | `docs/16` |
| Code splitting / lazy loading | Load code only when needed | `docs/16` §11 |
| Service worker / PWA | Background script enabling offline | `docs/14` §9 |
| Cache strategies (cache-first, network-first) | How to choose between cache and network | Service worker |
| Web Locks API | Cross-tab mutual exclusion | Active Table |
| Last-write-wins | Simple conflict resolution by timestamp | Cross-tab merge |
| Schema versioning and migrations | Evolving persisted data safely | `docs/11` §3 |
| Internationalisation (`Intl`) | Locale-aware formatting | `docs/17` §11 |

## Learning science and algorithms

| Concept | Meaning | Where used |
|---|---|---|
| Proper scoring rule | Reward that is maximised by honest probabilities | `docs/18` §1 |
| Brier score | Mean squared error of probability forecasts | Scoring, calibration |
| Calibration | Agreement between stated confidence and accuracy | Core theme |
| ECE (expected calibration error) | Weighted gap between confidence and accuracy per bin | `docs/18` §6 |
| Overconfidence | Mean confidence minus accuracy | Coach |
| Exponential moving average | Recency-weighted average | Mastery |
| Spaced repetition / forgetting curve | Reviewing items just before forgetting | Stability and due-ness |
| Elo / item response theory (lite) | Estimating ability from item difficulty | Placement |
| ε-greedy | Mostly exploit, sometimes explore | Item selection |
| Zone of proximal development | Tasks neither too easy nor too hard | Selection band |
| Retrieval practice / testing effect | Recalling strengthens memory | The Table |
| Mastery learning | Retry until understood; failure is safe | Pot/bank design |
| Natural frequencies | "Out of 1,000 people" framing to improve Bayesian reasoning | Population Deck |
| Bayes' rule, PPV, NPV, likelihood ratio | Updating beliefs from test results | `docs/18` §7 |
| Relative vs absolute risk, NNT | Different ways of expressing effect sizes | Risk module |
| Herd-immunity threshold | `1 − 1/R0` in the simple model | Advanced lesson |
| Weighted random sampling | Drawing with unequal probabilities | Lucky Review |
| Break-even odds | Probability at which a bet has zero expected value | Hold'em |
| Gamification without harm | Using game mechanics without exploitative patterns | `docs/09` |

## Testing and delivery

| Concept | Meaning | Where used |
|---|---|---|
| Test pyramid | Many fast tests, fewer slow ones | `docs/19` §2 |
| Property-based testing | Assert invariants over many generated inputs | Engine |
| Mutation testing | Check that tests detect injected bugs | Scoring, pot |
| Contract tests | Verify an API matches its specification | `docs/19` §6 |
| Golden (snapshot) tests | Compare outputs to approved recordings | AI evaluation |
| Test doubles (fake, stub) | Stand-ins for real dependencies | Fake provider |
| Seeded randomness / fake timers | Make time- and chance-dependent tests stable | `docs/19` §3 |
| Trunk-based development | Short-lived branches into `main` | `docs/14` §4 |
| Continuous integration / delivery | Automated checks and deploys | `docs/14` §4 |
| Semantic/additive API versioning | Compatible changes only within a version | `docs/12` §8 |
| RFC 9457 problem details | Standard JSON error format | `docs/12` §1.4 |
| Definition of done | Shared completion criteria | Docs 06, 07, 17 |

## Added by the stack reconciliation (D5)

| Concept | Meaning | Where used |
|---|---|---|
| Monorepo / npm workspaces | Several packages in one repository with one lockfile | `docs/24` §4 |
| ORM and migrations (Prisma) | Typed database access and versioned schema changes | `docs/24` §7 |
| Expand / backfill / constrain | Backward-compatible schema change in three steps | `docs/24` §7.4 |
| Idempotent seed | Loading data so that repeating it changes nothing | `docs/24` §7.5 |
| Source of truth vs serving layer | Reviewed files as origin, database as read model | `docs/24` §6 |
| Snapshot fallback | Committed static copy used when the API is down | `docs/24` §6 |
| Freshness check | CI check that a generated artefact matches its source | `docs/24` §6, §12 |
| CHECK constraint | Database-enforced rule on a row | Date and fiction rules |
| Least-privilege database roles | Separate migration and application accounts | `docs/24` §14 |
| CORS allowlist | Only listed origins may call the API from a browser | `docs/24` §8.4 |
| NestJS lifecycle (middleware, guards, pipes, interceptors) | Order in which request code runs | `docs/24` §9.1 |
| User-generated content moderation | Treating visitor submissions as untrusted until approved | Proposals |
| Cursor pagination | Paging by a stable key instead of an offset | `docs/24` §8.2 |
| Docker Compose | One-command multi-service local stack | `docs/24` §11.3 |
