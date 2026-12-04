# 18 — Algorithms and formulas

Exact definitions for every rule in the game engine (`lib/`). Pure functions only: **no clock, no randomness, no I/O inside** — those are injected (`docs/10` §8). Each section gives definitions, formulas, worked examples and the properties the tests must check. All example numbers in this document were derived by hand from the formulas and must be reproduced by unit tests (they double as test vectors).

## 0. Numeric conventions

| Topic | Rule |
|---|---|
| Chips | **Integers** in state. Hand payouts are floats in the engine; a table's net is rounded **once per table**, not per hand, to avoid drift |
| Probabilities | Floats in `[0,1]`; confidence in `[0.5, 1]` |
| Rounding | Half away from zero: `round(2.5) = 3`, `round(−2.5) = −3`; implemented as `sign(x) × floor(|x| + 0.5)` |
| Validity | Reject non-finite inputs (`NaN`, `±Infinity`) at function boundaries; clamp where the spec says so |
| Comparison | Pass/fail uses integer arithmetic (see §2); never compare accumulated floats with `==` |
| Time | Injected `Clock` returns epoch ms |
| Randomness | Injected `Rng` returns floats in `[0,1)` from a small seeded 32-bit generator (mulberry32/sfc32 class); production seed from `crypto.getRandomValues`; tests use fixed seeds |

## 1. Confidence scoring (chips per hand)

### 1.1 Definitions
- `S` = base stake of the hand (Easy 5, Intermediate 10, Advanced 20).
- `c ∈ [0.5, 1]` = learner's stated probability that their chosen answer is correct.
- `o ∈ {0,1}` = 1 if correct.
- Brier score of the hand: `B = (c − o)²`.
- Baseline `B0 = 0.25` (a 50% forecast).
- Mercy factor `m`: Easy 0.5, Intermediate 0.75, Advanced 1.0.

### 1.2 Formula
```
raw    = (B0 − B) / B0                     range [−3, +1]
payout = S × raw            if raw ≥ 0
payout = S × raw × m        if raw < 0
```
Wrong answers cost `3·S·m` at most (at `c = 1`). The banked wallet is **not debited per hand**; stakes are notional (see §3).

### 1.3 Test vectors (`S = 10`)

| c | Correct | Wrong, m=1 | Wrong, m=0.75 | Wrong, m=0.5 |
|---|---|---|---|---|
| 0.50 | 0 | 0 | 0 | 0 |
| 0.60 | +3.6 | −4.4 | −3.3 | −2.2 |
| 0.80 | +8.4 | −15.6 | −11.7 | −7.8 |
| 0.95 | +9.9 | −26.1 | −19.575 | −13.05 |
| 1.00 | +10 | −30 | −22.5 | −15 |

### 1.4 Properness (why honest confidence is optimal)
With true probability `p` of being right and `m = 1`, expected payout (per unit `S`) is
`E(c) = [p(B0 − (1−c)²) + (1−p)(B0 − c²)] / B0`.
`dE/dc = 2[p(1−c) − (1−p)c] / B0 = 2(p − c)/B0`, zero at `c = p`; `d²E/dc² < 0`, so `c = p` is the **unique maximum**. Reporting honestly maximises chips.

With mercy `m < 1` the maximiser shifts upward: `c* = p / (p + (1−p)m)` (clamped to `[0.5, 1]`).

| True p | c* (m=1) | c* (m=0.75) | c* (m=0.5) |
|---|---|---|---|
| 0.55 | 0.55 | 0.620 | 0.710 |
| 0.70 | 0.70 | 0.757 | 0.824 |
| 0.80 | 0.80 | 0.842 | 0.889 |
| 0.90 | 0.90 | 0.923 | 0.947 |

This is the intended trade-off: lower levels are deliberately lenient. Document it in code and tests.

### 1.5 Guessing safeguards
- At `c = 0.5` payout is always 0, so blind guessing among 3+ options earns nothing.
- For **binary** items (e.g. Bluff solid/bluff) with `m = 0.5`, a blind 50% guesser can gain slightly: at `p = 0.5`, `c* = 0.667`, expected payout ≈ **+0.083·S** per hand (≈ +0.4 chips at `S = 5`). With `m = 0.75` it is ≈ +0.018·S. Accepted for the Easy level; tests assert these bounds so they cannot grow unnoticed.
- Easy-level buttons map to confidence: Low 0.60, Medium 0.80, All in 0.95.

### 1.6 Properties to test
1. `payout(c = 0.5, any o) = 0`.
2. Monotonic: for `o = 1`, payout is non-decreasing in `c`; for `o = 0`, non-increasing.
3. Bounds: `−3·S·m ≤ payout ≤ S`.
4. Properness for `m = 1`: for any `p`, argmax over a grid of `c` equals `p` within grid resolution.
5. All test vectors above.
6. Rejects `c < 0.5`, `c > 1`, non-finite.

## 2. Passing a table

`passed ⇔ correct × 100 ≥ total × passPercent` (integers; `passPercent = 70`).

| Hands | Correct needed (70%) |
|---|---|
| 3 | 3 |
| 4 | 3 |
| 5 | 4 |
| 6 | 5 |
| 8 | 6 |
| 10 | 7 |

Hand counts per table: lessons 4–5; boss rounds 6–8. Any table with fewer than 4 hands is invalid (content validation); the 3-hand row below is kept only to document the pass rule's integer edge cases.

## 3. Pot and bank (state machine arithmetic)

### 3.1 State
`bank ≥ 0` (safe), `pot ≥ 0` (at risk), `run` (see `docs/11`).
Stakes are notional: **the bank is never debited while playing**. Only the pot changes with results, floored at 0.

### 3.2 Table net
`net = roundHalfAwayFromZero( Σ payouts over the table's hands )` — may be negative.

### 3.3 Transitions

| Event | Rule |
|---|---|
| Table finished, **failed** | `pot ← 0`; bank unchanged; run closed; learner reviews and may retry with new variants |
| Table finished, **passed** (first table of a run) | `pot ← max(0, pot + net)`; go to Decision |
| Table finished, **passed** (continuing a doubled-down run) | `pot ← round( max(0, pot + net) × M )` where `M` is the multiplier of **this** table's level; go to Decision |
| **Cash out** | `bank ← bank + pot`; `pot ← 0`; run closed; next level unlocks |
| **Double down** | `pot` unchanged and now at risk; next table starts with `run.pendingTableId` set (forfeit rule, `docs/11` §6.3) |
| **Session start refill** | If `bank + pot < 5` (minimum stake), `bank ← 50` (once per session) |

Multipliers by the level of the table being passed in a doubled-down run: Intermediate table `×1.5`, Advanced table `×2`, boss `×3`. A first-in-run table has `M = 1`. These are config values.

### 3.4 Worked example
1. Easy table: net `+18`, passed → `pot = 18`. Learner doubles down.
2. Intermediate table: net `+25`, passed → `pot = round((18 + 25) × 1.5) = round(64.5) = 65`. Learner cashes out → `bank = bank + 65`, `pot = 0`.
3. Alternative branch at step 2: table **failed** → `pot = 0`, bank unchanged (the 18 chips are lost; lessons, XP, cards, rank remain).
4. Alternative: step 1 net `+3`, learner cashes out → bank `+3`.
5. Negative net: pot 10, table net `−25`, passed (accuracy ok but overconfident) → `pot = max(0, 10 − 25) = 0`.

### 3.5 Repeat-clear diminishing returns
A **positive** table net for an already-cleared table is multiplied by 0.5 and rounded half away from zero (for example 18 → 9, 7 → 4); a negative net is not reduced. Variants differ, so it is still practice; XP rules are in §10. This prevents grinding Easy tables for chips without blocking practice or softening losses.

### 3.6 Properties to test
1. `bank ≥ 0` and `pot ≥ 0` after any event sequence.
2. Failure never changes `bank`, XP, cards, unlocked levels.
3. Cash out moves exactly `pot` to bank.
4. Applying the same `tableAttemptId` twice equals applying once (idempotency).
5. Sequences cannot create chips except via table net, multipliers, or refill.
6. Worked-example numbers above.

## 4. Mastery, due-ness and next-item selection

### 4.1 Mastery (per skill)
Exponential moving average: `m ← m + α (o − m)`, `α = 0.3`, initial `m = 0.5`.

Trajectories (test vectors):
- 5 correct from 0.5: 0.65, 0.755, 0.8285, 0.8800, 0.9160 (rounded to 4 decimals).
- 3 wrong from 0.5: 0.35, 0.245, 0.1715.

### 4.2 Stability and due-ness
Per skill `stabilityDays` (init 1):
- on correct: `stability ← min(30, stability × 2)`
- on wrong: `stability ← max(0.5, stability × 0.5)`

`dueAt = lastSeenAt + stabilityDays × 86 400 000 ms`.
Overdue ratio `r = (now − lastSeenAt) / (stabilityDays × 86 400 000)`; **due** when `r ≥ 1`. Due-ness score `due = min(r, 2) / 2 ∈ [0, 1]`.

(An exponential-forgetting model; deliberately simple and explainable.)

### 4.3 Item score and selection
For each candidate item `i` with skill mastery `m_i`:

`score_i = 0.5·(1 − m_i) + 0.3·due_i + 0.15·novelty_i`

`novelty_i = 1` if the skill was never answered, else 0.

Hard exclusions: items already in the current table; items answered correctly in the current session with `m_i > 0.9`.

Proximal-difficulty preference: first consider items with `0.3 ≤ m_i ≤ 0.85`; if fewer than needed, widen to all.

Choice: **ε-greedy**, `ε = 0.1`: with probability 0.9 take the top score (ties broken by `Rng`); with probability 0.1 pick uniformly from the top 5. Output is deterministic for a given seed.

Properties: never returns an excluded item; with `ε = 0`, always returns the maximum-score item; same seed → same sequence; all scores in `[0, 0.95]`.

### 4.4 "Ready to advance" suggestion
Show a gentle suggestion to try the next level if, over the last 10 answers at this level, accuracy ≥ 0.8 **and** overconfidence ≤ 0.10. Never forced.

## 5. Placement (buy-in)

Fixed bank: 3 items per level (9 total), item difficulty `b = 0.5 (easy), 1.5 (intermediate), 2.5 (advanced)`. Learner ability `a ∈ [0, 3]`, start `a = 1.0`.

- Expected success: `P = 1 / (1 + exp(−1.5 (a − b)))`.
- After each answer: `a ← clamp(a + K (o − P), 0, 3)`, `K = 0.6` for the first 3 items, `0.4` afterwards.
- Next item: the unseen item with `b` closest to `a` (ties: lower `b`).
- Stop after **5 items**. Result: easy if `a < 1`, intermediate if `1 ≤ a < 2`, advanced if `a ≥ 2`.

Worked step: first item `b = 1.5`, `a = 1.0` → `P = 1 / (1 + e^{0.75}) = 0.321`; if correct: `a = 1.0 + 0.6 × (1 − 0.321) = 1.408`.

The result is a **suggestion**: the learner can always choose a level manually or change it later. The estimate is rough (5 items) and says so.

## 6. Calibration metrics

Bins: `[0.5,0.6) [0.6,0.7) [0.7,0.8) [0.8,0.9) [0.9,1.0]`. Per bin: `n_b`, mean confidence `conf_b`, accuracy `acc_b`.

- Brier: `(1/N) Σ (c_i − o_i)²` (reference 0.25 for always saying 50%).
- ECE: `Σ_b (n_b / N) · |acc_b − conf_b|`.
- Overconfidence: `mean(c) − accuracy` (negative = underconfident).

Worked example (test vector): bins `(n=10, conf=0.60, acc=0.50)`, `(20, 0.80, 0.65)`, `(10, 0.95, 0.70)`:
- `N = 40`; mean confidence `= (6 + 16 + 9.5) / 40 = 0.7875`; accuracy `= (5 + 13 + 7) / 40 = 0.625`.
- Overconfidence `= 0.1625`.
- ECE `= 0.25×0.10 + 0.50×0.15 + 0.25×0.25 = 0.1625`.

Coach rules (minimum 10 answers, otherwise "encore trop tôt pour juger"):

| Condition | Message class |
|---|---|
| `|overconfidence| < 0.05` | Well calibrated |
| `0.05 ≤ overconfidence < 0.15` | Slightly overconfident |
| `overconfidence ≥ 0.15` | Clearly overconfident |
| `−0.15 < overconfidence ≤ −0.05` | Slightly underconfident |
| `overconfidence ≤ −0.15` | Clearly underconfident |

The numbers are computed by code; the AI only phrases the message (`docs/05`). The profile chart (reliability curve) always has a text/table equivalent.

## 7. Population, test results and risk numbers (`lib/population`)

### 7.1 Natural frequencies
Given `N`, prevalence `P`, sensitivity `Se`, false-positive rate `f`:
```
sick     = round(P × N)
healthy  = N − sick
TP       = round(Se × sick)        FN = sick − TP
FP       = round(f × healthy)      TN = healthy − FP
positives = TP + FP
PPV = TP / positives               NPV = TN / (TN + FN)
```
Rounding is chosen so counts add up (`TP+FN = sick`, `FP+TN = healthy`); the UI says "environ".

Test vectors:

| Case | N | P | Se | f | sick | TP | FN | FP | TN | positives | PPV | NPV |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 1000 | 1% | 90% | 9% | 10 | 9 | 1 | 89 | 901 | 98 | 9/98 ≈ 9.2% | 901/902 ≈ 99.9% |
| B | 1000 | 10% | 90% | 9% | 100 | 90 | 10 | 81 | 819 | 171 | 90/171 ≈ 52.6% | 819/829 ≈ 98.8% |

Cross-check by odds: case A pre-odds `0.01/0.99 = 0.0101`, `LR+ = Se/f = 10`, post-odds `0.101` → probability `0.101/1.101 = 9.2%` ✓.

Parameter validation: `P, Se, f ∈ (0,1)`; `N ∈ {100, 1000, 10000}`; reject combinations where `positives = 0`.

### 7.2 Relative vs absolute risk
`RRR = 1 − r1/r0`, `ARR = r0 − r1`, `NNT = 1 / ARR`.
- `2/1000 → 1/1000`: RRR 50%, ARR 0.1 percentage point (1 per 1000), NNT 1000.
- `20/1000 → 10/1000`: RRR 50%, ARR 1 percentage point, NNT 100.

### 7.3 Herd immunity (illustrative model, Advanced lesson)
Simple model assuming homogeneous mixing: threshold `= 1 − 1/R0`. With vaccine effectiveness `E`: required coverage `= (1 − 1/R0) / E`.

| R0 | Threshold | Coverage needed with E = 0.95 | with E = 0.90 |
|---|---|---|---|
| 2 | 50.0% | 52.6% | 55.6% |
| 5 | 80.0% | 84.2% | 88.9% |
| 12 | 91.7% | 96.5% | 101.9% (not achievable) |
| 18 | 94.4% | 99.4% | — |

Teaching notes: the model is a simplification (mixing, waning, vaccine type). **Real R0 and efficacy values must come from cited sources** in lesson content; the table above is only a formula check.

## 8. Hold'em (staged clues)

- 4 stages with multipliers `M = [3, 2, 1.5, 1]`.
- Commit at stage `s` with `k` answer options: correct → `+S × M_s`; wrong → `−S` (mercy factor **1.0** in Hold'em, always).
- Break-even belief: `p* = 1 / (M_s + 1)` = 25%, 33.3%, 40%, 50% for the four stages.
- **Design constraint:** blind guessing must not be profitable. Blind guess probability is `1/k`; break-even is `1/(M+1)`; so require `M ≤ k − 1` for every stage. With `k = 4` options the largest allowed multiplier is 3 (satisfied; guessing at stage 1 is exactly neutral). Content validation rejects cases with fewer than 4 options or multipliers violating the rule.
- After a commit, remaining stages are revealed for learning.

## 9. Lucky Review wheel (weighted sampling)

Weights per topic: `w_i = (1 − m_i) + due_i + 0.05`; probabilities `p_i = w_i / Σ w`.

Example (test vector): `m = (0.2, 0.6, 0.9)`, `due = (0.5, 0, 0)` → `w = (1.35, 0.45, 0.15)`, `Σ = 1.95`, `p = (0.692, 0.231, 0.077)`.

Sampling: draw `u = Rng()` in `[0,1)`; walk cumulative sums to find the slice (n ≤ ~50 so linear search is fine). For multiple picks, remove the chosen topic and renormalise. The slice angle is `360° × p_i`. The **accessible table lists each topic with its probability in %**. The visual rotation is derived from the already-chosen result (outcome first, then animation).

Properties: probabilities sum to 1; every topic has `p > 0`; same seed → same pick; empirical frequencies over many draws approximate `p_i` (statistical test with generous tolerance).

## 10. XP, ranks, streaks

| Event | XP |
|---|---|
| Lesson completed (first time) | 20 |
| Table passed (first pass) | 30 |
| Boss passed (first pass) | 100 |
| Repeat pass of an already-passed table/boss | `floor(0.25 × base)` |
| Failed table | 0 (never negative) |

Ranks (XP): Intern 0, Resident 150, Attending 400, Chief 800, High Roller 1500. XP is monotonic.

Streak (optional feature): increments when activity occurs on a new **local calendar day**; same day → no change; a gap of exactly one missed day consumes the free pause if available; otherwise resets to 1. A backwards clock never reduces a streak.

## 11. Level unlocking

| Level | Unlock condition |
|---|---|
| Easy | Module prerequisites met (or none) |
| Intermediate | Easy table passed, **or** placement ≥ intermediate, **or** "challenge this level" succeeded |
| Advanced | Intermediate table passed, **or** placement = advanced, **or** challenge succeeded |

"Challenge this level": play that level's table directly, without having completed its lesson. Started from the map it carries **no pot at risk**; started through **double down** (`docs/03`) the pot is at risk. Passing unlocks the level in both cases and the lesson stays available. Unlocks are monotonic.

## 12. Complexity and performance

| Operation | Complexity | Typical size |
|---|---|---|
| Scoring, pot reducer | O(1) | — |
| Next-item selection | O(n log n) | n ≤ ~100 items |
| Wheel draw | O(n) | n ≤ ~50 |
| Calibration update | O(1) (bin counters) | — |
| Population grid compute | O(1) arithmetic; rendering O(N) | N ≤ 1000 |
| State load/validate | O(size of state) | < 200 KB |

All engine calls are microsecond to low-millisecond; none requires workers.

## 13. Property-based test list (summary)

| Area | Properties |
|---|---|
| Scoring | Bounds, monotonicity, properness (m=1), zero at 0.5, vectors |
| Pot | Non-negativity, idempotent apply, failure isolation, conservation, vectors |
| Mastery | Stays in [0,1], converges toward observed rate, vectors |
| Selection | Exclusions respected, determinism, ε=0 greedy |
| Placement | `a` stays in [0,3], correct answers never lower `a`, result thresholds |
| Calibration | ECE ∈ [0,1], Brier ∈ [0,1], vectors |
| Population | Counts add up, PPV ∈ [0,1], vectors, odds cross-check |
| Hold'em | Guessing never profitable for `k ≥ 4` and `M ≤ k−1` |
| Wheel | Probabilities sum to 1, deterministic per seed, frequency test |
| XP/streak | Monotonic XP, streak unaffected by clock going backwards |
