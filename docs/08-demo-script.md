# 08 — Demo script and submission

> **Museum re-scope (`docs/23`):** open the demo at the **museum plan and the 2006–2046 timeline**, enter the *Aile Santé*, visit one real exhibit and one imagined exhibit (point out the fiction label), then play the Table and the « Réel ou imaginé ? » hand. The rest of the script (cash out / double down, AI feedback with fallback, accessibility, bonus items) is unchanged; read "lesson" as "exhibit" and "Dr. Croupier" as "Mémo".

## Goal

In about 3 minutes, show a juror: it makes sense (relevance), it is part of the product (integration), the casino mechanic is original, the AI does real work, it is accessible, and it runs.

## Before the demo

- [ ] Deployed URL works on a phone and a laptop
- [ ] A **demo profile** is pre-seeded (shortcut button or URL param) so nothing blocks the story
- [ ] AI works; **fallback verified** by unsetting the key once
- [ ] Sound off, browser zoom 100%, a clean browser profile
- [ ] Screen reader (NVDA/VoiceOver) ready for the accessibility moment
- [ ] README has run instructions and screenshots
- [ ] A backup screen recording in case the network fails

## The 3-minute story

| Time | Show | Say |
|---|---|---|
| 0:00 | Landing + onboarding (pick path, level, accessibility prefs) | "MuséOdds is a medical learning journey. We teach concepts and also teach you to judge how sure you are." |
| 0:20 | Journey map (atlas + list), locked zones | "A body atlas. Each module has three levels: low, mid and high stakes." |
| 0:35 | Easy lesson: 2-3 steps, reading-level toggle | "Short lessons in plain language, sourced." |
| 0:55 | **The Table**: answer, bet confidence ("All in" button), reveal | "The quiz is a casino table. You bet how sure you are. Chips measure calibration, not luck." |
| 1:20 | AI feedback on a mistake | "The AI explains your mistake at your level. Facts come from curated content; numbers are computed by code." |
| 1:40 | Debrief: **cash out or double down** | "Pass and you choose: bank your chips or risk them on a harder table. Fail and you lose only the pot, never your progress." |
| 2:00 | Quick Bluff or Hold'em hand (if built) | "Dr. Croupier bluffs with health claims; you call it." |
| 2:15 | **Accessibility:** keyboard-only through a hand; reduced motion; calm mode; screen-reader reading of a result | "Everything works by keyboard and screen reader; calm mode removes the casino styling." |
| 2:40 | Bonus: 404 page, "jackpot" easter egg | "Plus a few casino touches." |
| 2:50 | README / architecture slide / tests | "Pure tested logic, schema-validated content, server-side AI with fallback." |

## Answers to likely jury questions

| Question | Answer |
|---|---|
| Is this just a quiz with a casino skin? | The mechanic changes the learning: chips are scored by a proper scoring rule so you learn calibration, and cash-out/double-down teaches risk judgement. |
| Why a casino for medicine? | Medicine is decisions under uncertainty. Betting makes your confidence explicit. We use mechanics, not gambling: no real money, no loot boxes, bounded losses. |
| Where is the AI and why is it needed? | Adaptive selection, variant questions, personalised explanations, calibration coaching. Without it the quiz is a fixed list. |
| Could the AI say something wrong medically? | Grounded in sourced content, numbers computed by code, validated output, labelled, refuses advice, fallback to reviewed text. |
| How do you handle accessibility? | Keyboard, text equivalents, reduced motion, calm mode, no timers, contrast, tested with axe and a screen reader. |
| Is it integrated? | The Table is the assessment engine of the whole journey: progression, cards, ranks and AI personalisation all depend on it. |
| Does it work without internet or an API key? | Yes: static fallback content. |

## Submission checklist

- [ ] Public repo link (or zip) with `README.md`
- [ ] Hosted URL (demo bonus) or one-command local run
- [ ] README includes: pitch, features, how to run, architecture, **AI notes and evaluation**, **accessibility results**, sources and licences, team
- [ ] Screenshots or short video in the README
- [ ] No secrets committed; `.env.example` provided
- [ ] Medical disclaimer visible in the app and README
- [ ] Bonus items listed (404, easter eggs, sounds, avatars, house-edge page)
- [ ] Known limitations and roadmap documented (honest scope)

## README sections to fill in last

1. Screenshots (map, lesson, Table, debrief, calm mode)
2. "How it meets the challenge" table (see `docs/00-challenge.md`)
3. Architecture diagram (content packs → engine → UI; AI proxy + fallback)
4. AI evaluation notes (10 variants checked, 5 refusal tests)
5. Accessibility test log (keyboard, NVDA/VoiceOver, axe, zoom, reduced motion)
6. Roadmap: more modules, paths, classroom mode, English, Hold'em cases, teacher dashboard

## If something breaks live

- AI fails: continue; mention the fallback ("this is the pre-written explanation").
- Network fails: play the backup recording; show the local build if available.
- Time is short: skip Bluff/Hold'em; keep Table + cash out/double down + accessibility.
