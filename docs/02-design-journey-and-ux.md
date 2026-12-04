# 02 — Design: journey and UX

> **Re-scoped (2026-12-03):** the map is now the **museum floor plan** (wings → rooms) with a **timeline view (2006–2046)** at `/timeline`. The "body atlas" below becomes the floor plan of the medical wing only. The AI guide is **Mémo** (replaces Dr. Croupier / Doc). UI vocabulary (Aile, Salle, Œuvre, La Table, Salle des coffres, Pièce de collection) is mapped in `docs/23` §4. All flows, the Table screen, progression and accessibility rules below remain valid.

## Structure

```
Path  →  Module  →  Lesson  →  Table (quiz)  →  Boss (High Roller)
```

| Layer | Meaning | Inspiration |
|---|---|---|
| Path | A route for an audience goal (e.g. *Corps humain et santé*) | Codedex course / TryHackMe path |
| Module | A topic (e.g. *Immunité et vaccins*) | TryHackMe room group |
| Lesson | A 3-5 minute learning step | Codedex lesson |
| Table | Casino-style quiz after each lesson (4-5 hands) | Our casino layer |
| Boss | Harder table at module end ("High Roller") | HTB challenge |

Each module has **three levels**: Easy (Low-Stakes), Intermediate (Mid-Stakes), Advanced (High-Stakes). Display both the plain name and the stakes name (e.g. "Débutant · Petite mise").

## World metaphor: body atlas

The journey map is a **body atlas**. Zones are body systems (Immune system, Heart and circulation, Brain and nerves, Lungs...). Locked zones are dimmed **and labelled in text** ("Verrouillé : terminez Immunité, niveau Intermédiaire"). Each zone shows three rings (levels) with progress.

The map is also available as a **plain list view** (required for accessibility and small screens).

## Information architecture

```
/                    Landing (what it is, start button, calm-mode toggle)
/onboarding          Profile: path, level (or buy-in), reading style, language, accessibility prefs
/map                 Journey map (atlas) + list view
/module/[id]         Module page: three levels, progress, cards earned
/lesson/[id]         Lesson player
/table/[id]          The Table (quiz)
/table/[id]/result   Debrief: score, calibration, AI feedback, cash out / double down
/boss/[id]           High Roller boss round
/collection          Concept cards (also the glossary)
/profile             Chips, rank, XP, streak, badges, calibration chart
/settings            Accessibility, language, sound, calm mode, data reset
/house-edge          Easter-egg explainer page
*                    Themed 404 ("Vous avez couché. Page introuvable.")
```

## Key flows

### First visit
1. Landing → Start.
2. Onboarding: choose path; optional **buy-in** placement (5 adaptive questions) or pick a level manually; reading style (plain / standard); language; accessibility preferences (reduced motion, calm mode, text size, sound).
3. Land on the map with the first unlocked zone highlighted.

### Learning loop
1. Open a zone → pick a level → **lesson** (steps).
2. End of lesson → "Play the Table".
3. Table: hands (answer, bet, reveal, short explanation).
4. Debrief: accuracy, chips won, calibration note, AI feedback.
5. If passed: **cash out** or **double down**. If failed: lose only the pot, review mistakes, retry with new variants.
6. Reward: concept card, XP, possible rank-up.

### Return visit
Map shows "Continue" and a daily **Lucky Review** suggestion (weighted toward weak spots).

## Lesson player

- Short steps: explanation, interactive element, mini check.
- Progress indicator ("Étape 2 sur 5") readable by screen readers.
- Reading-level toggle (plain / standard), text size control.
- Interactive elements (examples): label a diagram, move a slider, sort examples. **Each needs a keyboard path and a text equivalent.**
- Glossary terms are links to concept cards.
- Source list at the end of each lesson.

## The Table screen

Layout (single column on mobile):

1. Case / question (large text).
2. Answer options (radio group).
3. **Confidence bet**: Easy uses three buttons (Low / Medium / **All in**); Intermediate and Advanced use a slider 50-100% with a text readout and the potential gain/loss shown in numbers.
4. "Reveal" button. No auto-advance, no timer.
5. Reveal panel: correct answer, chips won/lost, explanation, source. Result also announced via ARIA live region.
6. Next hand.

**Calm mode** renders this as a normal quiz: no wheel or card animation, no casino styling or sounds. Chips become "points". The rules remain the same.

## Progression systems

| System | Detail |
|---|---|
| **XP / level** | Earned by completing lessons and tables; never lost |
| **Chips** | Earned at tables; banked chips never lost; used for hints and cosmetic unlocks |
| **Streak** | "Hot streak": gentle, with a pause feature and no guilt messaging; can be disabled |
| **Cards** | One concept card per lesson; tier bronze/silver/gold = Easy/Intermediate/Advanced; **earned, not random** |
| **Rank** | Intern → Resident → Attending → Chief → High Roller (thresholds tunable) |
| **Badges** | e.g. "Quinte flush royale" for a perfect module; "Full house" for 3 levels cleared in one module |
| **Certificate** | Per path, printable page |

No public leaderboards by default. A private "my progress" view replaces them.

## Visual and tone guidance

- Calm and trustworthy: medical context first, casino as flavour.
- Palette: light and dark themes; casino green and warm gold as accents only; check contrast on both themes. Colour is never the only signal.
- Typography: readable sans-serif, base size 16-18px, line height 1.5, optional dyslexia-friendly font.
- Motion: minimal and purposeful; all motion has a reduced version.
- Imagery: simple illustrations of body systems with text alternatives.
- Characters: **Dr. Croupier / Doc** (dealer-guide) with an optional avatar; can be turned off.
- Tone of copy: encouraging, plain, never shaming. A failed table says "Bust — your progress is safe. Here is what to review."

## French naming

| Concept | French UI |
|---|---|
| Table | La Table |
| Chips | Jetons |
| Cash out | Encaisser |
| Double down | Quitte ou double |
| All in | Tapis ! (or "All in") |
| Low / Mid / High stakes | Petite mise / Mise moyenne / Haute mise |
| Bluff | Bluff |
| Lucky Review | Révision chanceuse |
| Concept card | Carte concept |
| Calm mode | Mode calme |
| Boss | High Roller |

## Responsive behaviour

- Mobile-first (lycéens): 44px touch targets, single column, bottom-aligned primary actions.
- Desktop: map larger, side panel for module details; keyboard shortcuts for students (1-4 select answer, Enter confirm, N next). Shortcuts must be discoverable and not conflict with screen readers (use only when focus is in the Table region, allow turning off).

## Screens to wireframe first

1. Journey map (atlas + list)
2. Lesson player
3. Table (question, bet, reveal)
4. Debrief with cash out / double down
5. Settings (accessibility + calm mode)
