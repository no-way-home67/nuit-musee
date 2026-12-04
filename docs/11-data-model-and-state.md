# 11 — Data model and state

> **D5 (`docs/24`):** learner state below is unchanged (browser only, never sent to the database). **Museum content now also lives in PostgreSQL** (Prisma): wings, rooms, exhibits with `year`, `realness`, `fictionNote` and `level`, sources, cards, claims, tours, `ContentMeta`, and visitor `Proposal`s, which are the only visitor data stored server-side. Full model, CHECK constraints, migration plan and seed rules: `docs/24` §7. Curated tables are rebuilt from `packages/content` by an idempotent seed; only proposals are not reproducible. The Phase 2 schema in §12.2 would extend this same database. Redis keys are unchanged.

The client owns all learner data. This document defines every stored entity, the storage layout, migrations, invariants, state machines, idempotency rules, and the (future) server-side schema. No code: field tables and rules only.

## 1. Storage inventory

| Store | Key | Contents | Lifetime | Approx. size |
|---|---|---|---|---|
| `localStorage` | `mediodds:state` | **Root state** (settings, profile, wallet, progress, mastery, calibration, cards, badges, streak, run) in **one JSON document** for atomic writes | Until user clears data | < 200 KB |
| `localStorage` | `mediodds:attempts` | Append-only **attempt log** (ring buffer, max 500 entries) | Same | < 300 KB |
| `localStorage` | `mediodds:sid` | Anonymous session id for the API (random, no personal data) | Same | < 1 KB |
| `localStorage` | `mediodds:backup:v{N}` | Pre-migration backup of the root state | Kept 1 version back | < 200 KB |
| `sessionStorage` | `mediodds:table-session` | In-progress table session (for resume after refresh) | Tab lifetime | < 20 KB |
| `sessionStorage` | `mediodds:api-token` | Current API token (short-lived) | Tab lifetime | < 1 KB |
| Cache Storage | `mediodds-static-v{buildId}`, `mediodds-content-v{contentVersion}` | Service-worker caches | Until evicted/updated | 2–5 MB |

Why **one root key**: `localStorage` has no multi-key transactions. A single document gives atomic updates of related fields (e.g. wallet + progress + mastery after a table). The attempt log is separate because it grows and is non-critical.

Quota handling: browsers typically allow ~5 MB per origin for `localStorage`. On `QuotaExceededError`: trim the attempts log to 250 entries and retry once; if it still fails, keep state in memory and show a non-blocking notice offering export.

## 2. Entities

Types are written as `name: type (constraints) = default`.

### 2.1 Settings

| Field | Type | Default | Notes |
|---|---|---|---|
| `language` | `"fr" \| "en"` | `"fr"` | |
| `calmMode` | boolean | `false` | Master switch: plain quiz, no animation/sound/casino styling, chips shown as "points" |
| `reducedMotion` | `"auto" \| "on" \| "off"` | `"auto"` | `auto` follows `prefers-reduced-motion` |
| `textScale` | `1 \| 1.125 \| 1.25 \| 1.5` | `1` | Applied via root font size |
| `dyslexiaFont` | boolean | `false` | |
| `contrast` | `"auto" \| "high"` | `"auto"` | |
| `theme` | `"system" \| "light" \| "dark"` | `"system"` | |
| `soundEnabled` | boolean | `false` | **Off by default** |
| `soundVolume` | number 0–1 | `0.5` | |
| `shortcutsEnabled` | boolean | `true` | Table keyboard shortcuts |
| `readingLevel` | `"plain" \| "standard" \| "technical"` | from profile | |
| `streaksEnabled` | boolean | `true` | Can be disabled |
| `aiEnabled` | boolean | `true` | User can turn AI off entirely |
| `updatedAt` | number (epoch ms) | now | Cross-tab LWW |

### 2.2 Profile

| Field | Type | Notes |
|---|---|---|
| `createdAt` | number | |
| `pathId` | string | Selected path |
| `startLevel` | `Level` | From buy-in or manual |
| `placement` | object \| null | `{ completedAt, itemsAnswered, estimatedLevel, confidence }` |
| `displayName` | string \| null (≤ 24 chars) | Optional nickname; never required; never sent to the server |
| `avatarId` | string | Cosmetic |

### 2.3 Wallet

| Field | Type | Constraint |
|---|---|---|
| `bank` | integer | ≥ 0 |
| `pot` | integer | ≥ 0 |
| `lifetimeEarned` | integer | monotonic non-decreasing |
| `lastRefillAt` | number | |
| `unlockedCosmetics` | string[] | set semantics |

### 2.4 Run (active pot context)

A *run* is a sequence of tables played with the same pot.

| Field | Type | Notes |
|---|---|---|
| `runId` | string (uuid) | |
| `startedAt` | number | |
| `tableIds` | string[] | Tables completed in this run (in order) |
| `pendingTableId` | string \| null | Table currently being attempted when pot is at risk |
| `pendingStartedAt` | number \| null | Persisted **before** the first hand is shown (see §6.3 forfeit rule) |
| `multiplierChain` | number[] | Multipliers applied so far |
| `status` | `"idle" \| "inProgress" \| "awaitingDecision"` | |

### 2.5 Progress

Per lesson (`progress.lessons[lessonId]`):

| Field | Type | Notes |
|---|---|---|
| `status` | `"locked" \| "available" \| "inProgress" \| "completed"` | `locked` is derived, not stored (see §7) |
| `stepIndex` | integer | Resume position |
| `completedAt` | number \| null | |
| `bestAccuracy` | number 0–1 | Best table accuracy |
| `attempts` | integer | Table attempts |
| `lastAttemptAt` | number \| null | |

Per module level (`progress.levels["moduleId:level"]`): `{ unlockedAt, clearedAt, bossClearedAt }`.

Derived, not stored: map state, rank, "next recommended".

### 2.6 Mastery (per skill)

`mastery[skillId]`:

| Field | Type | Notes |
|---|---|---|
| `value` | number 0–1 | EMA mastery, init `0.5` |
| `n` | integer | Observations |
| `lastSeenAt` | number | |
| `stabilityDays` | number > 0 | Memory-stability proxy for due-ness (init 1) |
| `dueAt` | number | `lastSeenAt + stabilityDays × 86 400 000` |

### 2.7 Calibration

| Field | Type | Notes |
|---|---|---|
| `bins` | 5 objects | Confidence bins `[0.5,0.6) [0.6,0.7) [0.7,0.8) [0.8,0.9) [0.9,1.0]`, each `{ n, sumConf, nCorrect }` |
| `brierSum` | number | Σ of Brier scores |
| `n` | integer | Total answers |
| `bySkillGroup[group]` | same shape | e.g. `risk`, `immunite` (for coach feedback) |

Aggregated counters (no raw history) so the root document stays small.

### 2.8 Attempt (event log entry)

Stored in `mediodds:attempts` as an ordered array (oldest dropped past 500):

| Field | Type | Notes |
|---|---|---|
| `id` | string (uuid) | |
| `at` | number | |
| `tableAttemptId` | string | Groups hands of one table attempt |
| `itemId` | string | Content id (variants store the *base* item id + `variantHash`) |
| `skill` | string | |
| `level` | `Level` | |
| `answerId` | string | |
| `correct` | boolean | |
| `confidence` | number 0.5–1 | |
| `payout` | number | Chips delta (float; displayed rounded) |
| `source` | `"static" \| "ai-variant" \| "fallback"` | |
| `contentVersion` | string | |

Purpose: recompute aggregates if state is repaired, power the profile chart, and support export. The log is **derivable-from, not the sole source** of aggregates (aggregates live in the root state).

### 2.9 Cards, badges, streak

| Entity | Fields |
|---|---|
| `cards[cardId]` | `{ earnedAt, tier }`; set semantics (only grows) |
| `badges[badgeId]` | `{ earnedAt }` |
| `streak` | `{ current, best, lastActiveDay (local YYYY-MM-DD), pausedUntil }` |
| `xp` | integer, monotonic |
| `appliedTableAttempts` | string[] (last 100 ids) – idempotency set (see §6.2) |

### 2.10 Root document

```
{ schemaVersion, contentVersion, createdAt, updatedAt,
  settings, profile, wallet, run, progress, mastery, calibration,
  cards, badges, streak, xp, appliedTableAttempts }
```

## 3. Schema versioning and migrations

- `schemaVersion` is an integer starting at **1**.
- A **migration** is a pure function `vN → vN+1`. The loader applies them in sequence until `schemaVersion === CURRENT`.
- Before migrating, write the raw old document to `mediodds:backup:v{N}`.
- After migrating, validate with the schema. If validation fails: restore from backup, mark `migrationFailed`, and offer **export + reset** (never silently wipe).
- A document with `schemaVersion` **greater** than the app's (user downgraded/another tab ahead) is treated read-only and the user is told to refresh.
- Each migration has a unit test with a fixture of the old shape.

## 4. Loading, validating, repairing

Load sequence:
1. Read `mediodds:state` inside try/catch (access may throw).
2. `JSON.parse` inside try/catch.
3. Migrate if needed.
4. Validate **per slice**. A bad slice is replaced by its default; other slices are kept (repair, not reset). Log `slice_repaired` locally.
5. Reconcile with content: remove references to content ids that no longer exist (use the alias map for renames, see §10); never delete earned cards.
6. Enforce invariants (§5); clamp values.
7. Build derived selectors lazily.

## 5. Invariants (tested as properties)

1. `wallet.bank ≥ 0` and `wallet.pot ≥ 0` always.
2. `xp`, `lifetimeEarned` never decrease.
3. `cards` and `badges` only grow (set union).
4. `mastery[*].value ∈ [0,1]`; `stabilityDays > 0`.
5. `confidence ∈ [0.5, 1]` for every stored attempt.
6. Unlocked levels never become locked.
7. For any table attempt: `wallet` change = pot rules applied to the sum of payouts, exactly once.
8. `calibration.n` equals the sum of bin counts.
9. `appliedTableAttempts` contains no duplicates.
10. Running the reducer with the same `tableAttemptId` twice yields the same state as running it once (idempotency).

## 6. State machines

### 6.1 Table session (client, per attempt)

| State | Meaning | Enter | Exit events |
|---|---|---|---|
| `idle` | No session | start | `START` |
| `loading` | Resolve hands (static + optional variants) | `START` | `LOADED`, `LOAD_FAILED → fallback hands` |
| `answering` | Hand shown | `LOADED`, `NEXT` | `SELECT(answerId)` |
| `betting` | Answer chosen, confidence input | `SELECT` | `SET_CONFIDENCE`, `REVEAL` (needs answer + confidence) |
| `revealed` | Result + explanation shown; payout applied to session totals | `REVEAL` | `NEXT` (if more hands), `FINISH` (if last) |
| `summary` | Accuracy, chips, calibration note | `FINISH` | `PASS`, `FAIL` (accuracy vs threshold) |
| `decision` | Cash out or double down | `PASS` | `CASH_OUT`, `DOUBLE_DOWN` |
| `done` | Rewards applied | `CASH_OUT` / `DOUBLE_DOWN` / `FAIL` | `EXIT` |
| `aborted` | User left mid-table | `ABORT` | `EXIT` |

Guards: `REVEAL` requires an answer and a confidence ∈ [0.5,1]; `NEXT` only from `revealed`; `PASS` iff `correct/total ≥ passThreshold`; each hand may be revealed **once** (re-submitting is ignored).

The session lives in `sessionStorage` after every transition so a refresh resumes at the same state. It is **not** part of the root state until `done`.

### 6.2 Applying results exactly once

On `done`, the reducer `applyTableResult(state, result)` runs where `result` carries a `tableAttemptId`.
- If `tableAttemptId ∈ appliedTableAttempts`, it is a **no-op** (protects against double-fire, double tabs, refresh on summary).
- Otherwise: update wallet via pot rules, XP, mastery, calibration, progress, cards, unlocks, badges; add the id to `appliedTableAttempts` (keep last 100).
- All of this is a single reducer call followed by **one** persistence write.

### 6.3 Forfeit rule (anti-refresh exploit during a double-down)

When the pot is at risk (`run.status = inProgress` with a non-zero pot), the app persists `pendingTableId` and `pendingStartedAt` **before showing the first hand**. If the learner leaves after answering at least one hand and does not finish:
- On next load, the pending table is resolved as **failed**: pot lost, bank unaffected, review offered with new variants.
- If they leave **before answering any hand**, the pending marker is cleared with no penalty.

This keeps the risk meaningful without punishing accidental closes before play begins. The rule is shown in the double-down confirmation.

### 6.4 Run / pot reducer

Pure function `potReduce(state, event)`; events: `TABLE_PASSED(net, level)`, `TABLE_FAILED`, `CASH_OUT`, `DOUBLE_DOWN`, `SESSION_START (refill)`. Rules and formulas in `docs/18-algorithms.md` §3. Pot never goes below 0; refill applies only at session start and only when `bank + pot < minStake`.

## 7. Derived data (selectors)

| Selector | Formula / rule |
|---|---|
| `rank(xp)` | Highest rank whose threshold ≤ xp (thresholds in config) |
| `levelUnlocked(moduleId, level)` | Easy: prerequisites met; Intermediate: Easy cleared (or placement ≥ intermediate); Advanced: Intermediate cleared (or placement ≥ advanced) |
| `lessonStatus` | `completed` if `completedAt`; `inProgress` if `stepIndex > 0`; `available` if level unlocked; else `locked` |
| `ece`, `brier`, `overconfidence` | From calibration bins (see `docs/18`) |
| `nextRecommended` | Output of next-item selection; falls back to the first uncompleted lesson |
| `dueReviewCount` | Count of skills with `dueAt ≤ now` |
| `mapZoneState` | Aggregate of lesson/level states per body-system zone |

## 8. Time handling

- All stored times are **UTC epoch milliseconds** from the injected `Clock`.
- **Streak days** use the learner's **local calendar day** (`YYYY-MM-DD` from the local timezone at the time of activity), stored as strings. A day boundary is local midnight; DST transitions can make a day 23 or 25 hours, so day arithmetic uses calendar dates, never `ms / 86400000`.
- Clock skew/backwards clock: if `now < lastActiveAt`, treat as same day; never reduce streak because of a clock change.
- Streak **pause**: 1 free pause per 7 days; no punishing copy. Streaks can be disabled in settings.

## 9. Cross-tab behaviour

| Concern | Rule |
|---|---|
| State sync | Listen to the `storage` event on `mediodds:state`; merge **per slice by `updatedAt`** (last write wins); settings changes apply live |
| Concurrent tables | Acquire a **Web Lock** named `mediodds:table` when starting a table; a second tab shows "Un autre onglet joue une Table" with a button to take over. If the Web Locks API is unavailable, skip locking (idempotent apply still protects consistency) |
| Wallet writes | Re-read latest state immediately before applying a table result; reducer applied to the freshest state |
| Service worker updates | New version waits; user is prompted; reload applies |

## 10. Content versioning and id stability

- Content ids are **stable slugs** and are never reused for different meaning.
- Renames are recorded in `content/aliases.json` (`oldId → newId`); the loader resolves aliases when reading saved progress.
- `contentVersion` (hash) is stored in state; if it differs on load, run reconciliation (§4 step 5).
- Deleting content: progress entries are archived under `progress.orphans` rather than dropped, so a later restore doesn't lose history.
- AI variants are **ephemeral**: they are never stored as content; attempts reference the base `itemId` plus a `variantHash`.

## 11. Export / import

- **Export:** downloads `mediodds-backup-YYYYMMDD.json` = `{ format: "mediodds-export", version: 1, exportedAt, state, attempts, checksum }`, where `checksum` is SHA-256 over the canonical JSON (sorted keys) of `state + attempts`.
- **Import:** validate format/version/checksum and schema; show a diff summary (bank, XP, cards, lessons completed); require explicit confirmation; **replace** (no merge) after writing a backup of the current state.
- Both flows are fully keyboard-accessible and announce success/failure in a live region.
- The file contains no personal data beyond an optional nickname.

## 12. Server-side data

### 12.1 Ephemeral keys (Redis)

| Purpose | Key pattern | Type | TTL | Notes |
|---|---|---|---|---|
| Per-session bucket | `rl:s:{sid}` | hash (tokens, ts) | 1 h | Token bucket (see `docs/13`) |
| Per-IP bucket | `rl:ip:{ipHash}` | hash | 1 h | `ipHash` = HMAC(daily salt, IP) – raw IPs never stored |
| Session mint counter | `rl:mint:{ipHash}` | counter | 1 h | Limits token minting |
| Daily budget | `budget:{YYYYMMDD}` | counter | 48 h | Calls (and optionally tokens) |
| Role budget | `budget:{YYYYMMDD}:{role}` | counter | 48 h | Per-role caps |
| Response cache | `cache:{promptVersion}:{sha256(inputs)}` | string (JSON) | role-specific | Validated outputs only |
| Singleflight lock | `lock:{sha256(inputs)}` | string | 15 s | Optional cross-instance coalescing |
| Report dedupe | `rep:{sha256(sid+contentId+msg)}` | flag | 10 min | |
| Breaker state (optional) | `cb:{provider}` | hash | 60 s | Per-instance by default |

Nothing durable and no personal data is stored. Key sizes are small (< 2 KB values).

### 12.2 Phase 2 relational schema (future, for accounts and classrooms)

```mermaid
erDiagram
  USER ||--o{ ATTEMPT_EVENT : generates
  USER ||--|| WALLET : owns
  USER ||--o{ MASTERY : has
  USER ||--o{ CARD_EARNED : collects
  USER }o--o{ CLASSROOM : joins
  CLASSROOM }o--|| TEACHER : managed_by
  USER {
    uuid id PK
    text pseudonym
    date birth_year_band
    timestamptz created_at
  }
  ATTEMPT_EVENT {
    uuid id PK
    uuid user_id FK
    uuid table_attempt_id
    text item_id
    text skill
    text level
    text answer_id
    boolean correct
    real confidence
    real payout
    timestamptz at
  }
  WALLET {
    uuid user_id PK
    int bank
    int pot
    int xp
  }
  MASTERY {
    uuid user_id FK
    text skill
    real value
    real stability_days
    timestamptz due_at
  }
```

Principles for Phase 2: **append-only attempt events** are the source of truth; wallet/mastery/progress are projections (rebuildable); unique constraint on `(user_id, table_attempt_id)` gives server-side idempotency; indexes on `(user_id, at)` and `(user_id, skill)`; row-level security by `user_id`; minors' data handling reviewed before launch.

## 13. Privacy summary

- No personal data is required; the optional nickname stays on the device.
- Only the anonymous `sid` and non-identifying content ids/answers/confidence reach the server.
- `localStorage` use is **strictly necessary** for the service the user requests (saving progress); document it in the privacy note ("Tout reste dans votre navigateur"). Details in `docs/15`.
