# 03 — Casino mechanics

The casino is the **quiz style**. Its job is to teach calibration and risk reasoning, not to gamble. All numbers here are **tunable defaults**: put them in one config file and cover the logic with unit tests.

## Principles

1. Chips measure **calibration** (how well your confidence matches reality), not luck.
2. Failure is bounded and explained: you lose the pot, never your progress.
3. No real money, no randomness that affects rewards, no loot boxes.
4. Everything can be turned into a plain quiz (calm mode).

## Chips and the scoring rule

Each hand has a **base stake** `S` (Easy 5, Intermediate 10, Advanced 20 chips).

The learner chooses an answer and a **confidence** `c` in `[0.5, 1.0]` = how likely they think their chosen answer is right. (For items with more than two options, confidence is still "probability my chosen answer is right", minimum 50% in the UI to keep it simple.)

Let `o = 1` if correct, `0` if wrong. Brier score `B = (c − o)²`. Reference score of a 50% guess: `B0 = 0.25`.

```
raw     = (B0 − B) / B0                 # +1 at best, negative when confidently wrong
payout  = S × raw          if raw ≥ 0
payout  = S × raw × m      if raw < 0   # m = mercy factor (loss softening)
```

Mercy factor `m`: Easy 0.5, Intermediate 0.75, Advanced 1.0. (This slightly rewards overconfidence at low levels; deliberate leniency. Document in code and tests.)

Reference payouts for `S = 10`, before mercy:

| Confidence | If correct | If wrong |
|---|---|---|
| 50% | 0 | 0 |
| 60% | +3.6 | −4.4 |
| 80% | +8.4 | −15.6 |
| 95% | +9.9 | −26.1 |
| 100% | +10 | −30 |

Properties to test:
- Honest confidence maximises expected payout when `m = 1`.
- 50% always pays 0.
- Max loss per hand is `3 × S × m`.
- Rounding: round to integers for display, keep floats in the engine.

**Easy-level UI** uses three buttons mapped to confidences: Low = 60%, Medium = 80%, **All in** = 95%.

## Passing a table

A table is **passed** when accuracy ≥ **70%** (number of correct answers over hands), independent of chips. A **calibration note** (not a blocker) tells the learner if they were overconfident or underconfident.

Skipping ahead is always possible via the buy-in placement or a "challenge this level" option.

## Pot, bank, cash out, double down

Two stores of chips:

| Store | Meaning | Can it be lost? |
|---|---|---|
| **Bank** | Safe chips | Never |
| **Pot** | Chips won in the current run | Yes, on a failed table |

Flow:

1. Table result: net chips of the table are added to the pot (the pot never goes below 0).
2. **If passed**, choose:
   - **Cash out (Encaisser):** pot moves to the bank. Next level unlocks as normal.
   - **Double down (Quitte ou double):** keep the pot at risk and go to the next, harder table. The next table is played as a **challenge attempt**: the learner need not have completed that level's lesson, and passing unlocks the level (`docs/18` §11). On pass, `pot = (pot + table net) × multiplier`.
3. **If failed:** the **pot is lost**. Banked chips, completed lessons, cards, XP and rank stay. The AI shows what to review. The learner retries with **new question variants**.

Multipliers (tunable): Easy → Intermediate ×1.5, Intermediate → Advanced ×2, High Roller boss ×3.

Guards:
- If `bank + pot < minimum stake`, refill the bank to 50 chips at the next session start.
- A visible summary before double-down: "You risk X chips. If you fail you lose them, not your progress."
- Double-down is **never forced** and never nagged.

Chips buy: hints (price rises with how much they reveal), cosmetic unlocks (card backs, avatars). Never gate learning content behind chips.

## Tables (quiz formats)

| Table | Format | Level | Used for |
|---|---|---|---|
| **Confidence Table** (default) | Answer, bet confidence, reveal | All | Any factual item |
| **Card Flip** | Flip a card (question), answer, reveal | Easy | Vocabulary and definitions |
| **Population Deck** | Deck of 1,000 fictional people; sort/flip to see base rates | Intermediate/Public path | Sensitivity, specificity, base rates |
| **Bluff** | A claim is shown; call "solid" or "bluff" and name the flaw | Intermediate | Misinformation, flaw types |
| **Hold'em** | Clinical clues revealed in stages; commit early or wait | Advanced | Clinical reasoning |
| **Lucky Review** | Wheel (weighted) picks the next review item | All | Spaced review |
| **High Roller** | Boss round: harder mixed hands, higher stakes | End of module | Mastery check |

### Hold'em details

- A fictional case reveals **4 stages** of clues (like flop, turn, river).
- The learner may commit to a diagnosis after any stage; earlier commitment pays a bigger multiplier.
- Stage multipliers (tunable): ×3, ×2, ×1.5, ×1.
- Wrong commit costs exactly the base stake: the mercy factor is **1.0 in Hold'em** so blind guessing is never profitable (every case needs at least 4 options and multipliers ≤ options − 1; see `docs/18` §8). After a wrong commit the rest of the clues are still shown for learning.
- Cases are educational, textbook-level, **fictional** and sourced.
- Teaches: weigh evidence, update beliefs, accept uncertainty.

### Lucky Review wheel

- Slice weights `w_i ∝ (1 − mastery_i) + due_i + ε`, where `due_i` grows with time since last review.
- The weights are **shown in a table** ("honestly rigged to help you learn").
- With reduced motion, the wheel is replaced by an instant pick plus the explanation.

### Bluff

- Claims come from a vetted bank. Each is tagged with a flaw type: cherry-picked data, relative-risk-only, correlation as causation, tiny sample, anecdote, outdated or none ("solid").
- The learner says solid/bluff, then names the flaw (multiple choice).
- Dr. Croupier explains why. The adaptive engine serves more of the flaw types the learner misses.

### Population Deck

- Natural-frequency display ("out of 1,000 people..."): grid of dots with text and table equivalents.
- Example parameters: prevalence 1%, sensitivity 90%, false-positive rate 9% → about 10 sick, 9 detected, about 89 false positives among 990 healthy → about 9% of positives truly sick. **Computed by code in `lib/population.ts`.**

## Mastery model

Per skill/concept `mastery ∈ [0,1]`:

```
mastery ← mastery + α × (correct − mastery)      # α = 0.3 to start
```

Optionally extend later to Bayesian knowledge tracing. Next-item selection prefers items with low mastery or due for review and avoids repeats. Calibration is tracked separately as a running Brier score and a binned reliability curve.

## Progression numbers (defaults)

| Item | Value |
|---|---|
| Pass threshold | 70% accuracy |
| Starting bank | 50 chips |
| Refill floor | 50 chips |
| XP per lesson | 20 |
| XP per passed table | 30 |
| XP per boss | 100 |
| Ranks | Intern 0, Resident 150, Attending 400, Chief 800, High Roller 1500 XP |

## Casino-bonus checklist (+1 each)

- [ ] Themed 404: "Vous avez couché. Page introuvable."
- [ ] Typing "jackpot" (or Konami code) triggers an easter egg
- [ ] "All in" button for max confidence
- [ ] House-edge page: why casinos always win (probability), tied to risk literacy
- [ ] Loading line: "On bat les cartes…"
- [ ] "Lucky mode": random lesson/review
- [ ] Themed avatars (Dr. Croupier, patient cards styled as J/Q/K)
- [ ] Sounds: chip clink, card flip (off by default, mute toggle, never the only signal)
- [ ] Card back designs unlockable with chips
- [ ] Badges named after poker hands
- [ ] Gentle "Bust" screen for a failed table: "Bust — not broke. Your progress is safe."
- [ ] Opt-in hardcore "ironman run": reset only that run's points (optional, off by default)

## What we deliberately do not do

- Slot-machine reels or blackjack dosage games.
- Random card packs with variable rewards.
- Public leaderboards, countdown pressure, or "you're about to lose your streak" nags.
- Bets about the learner's own health.
