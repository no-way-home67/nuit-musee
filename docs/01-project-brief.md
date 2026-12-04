# 01 — Project brief

> **Re-scoped (2026-12-03):** the main project is the Nuit de l'Info 2026 museum subject. Read this brief through `docs/23-museum-rescope.md`: "path/module/lesson" become wing/room/exhibit in the UI, the medical learning content becomes the **medical wing** of the museum, and exhibits are real (2006–2026) or imagined (2027–2046). The personas, scope priorities and principles below still apply.

## One-line pitch

A medical learning journey where you prove what you know at a casino-style table, betting on how sure you are, and learn to judge risk and your own certainty.

## Problem

- Medical and health concepts are taught in dense, passive formats. Lycéens and beginners disengage; students memorise without knowing what they don't know.
- People of all levels misread health numbers and claims (relative vs absolute risk, what a positive test means, misleading headlines).
- Most learning platforms test recall only. They do not train **calibration**: knowing how sure you should be.

## Solution

A journey-based learning platform (inspired by Codedex, TryHackMe, Hack The Box):

- **Paths and modules** by audience, with **three levels** each: Easy, Intermediate, Advanced.
- Short **lessons** with interactive steps and plain language.
- **The Table**: casino-style quizzes where learners bet confidence chips.
- **Cash out or double down** after each passed table.
- **Concept cards**, XP, ranks and badges.
- **AI** that adapts questions, explains mistakes and coaches calibration, grounded in curated content.

## Audiences and personas

| Persona | Needs | Design consequence |
|---|---|---|
| **Sofia, 19, student** — trusts confident-sounding health claims on social media | Fast, mobile, not preachy; spot misleading claims | Bluff table, short lessons, mobile-first |
| **Marc, 58** — received a "slightly elevated" test result | Calm, plain language; understand numbers | Plain reading level, no time pressure, calm mode, large text |
| **Amina, 34** — low vision / screen-reader user | Every visual has a text equivalent; keyboard-only | Accessibility as a design constraint from day one |
| **Léo, 17, lycéen in a science track** | Understand immunity, genetics, circulation | Lycée path, Easy then Intermediate |
| **Inès, 20, first-year health student** | Fast review, clinical reasoning | Advanced level, Hold'em cases, keyboard shortcuts |

(Personas are hypotheses. If time allows, validate with 2-3 real people: ask "when a test result or health statistic confuses you, what do you do?")

## Scope

### Must (tonight)
- Profile onboarding (path, level, reading style, language, accessibility prefs)
- Journey map with locked/unlocked zones
- **One fully built module** (Immunity and vaccines): Easy, Intermediate, Advanced lessons + Tables + a High Roller boss
- Confidence betting with scoring; chips, XP, rank
- Cash out / double down logic
- AI quiz variation + feedback with offline fallback
- Accessibility basics and calm mode
- Deployed skeleton

### Should
- Second path, first lesson (reading test results, Population Deck)
- Concept-card collection
- Buy-in placement quiz
- Bluff table; one Hold'em case
- "Explain differently"

### Could
- Lucky Review wheel
- Streak (gentle), English version
- Opt-in hardcore mode (reset only that run)
- Third path stub

### Bonus
- Themed 404, easter eggs, mute-able sounds, house-edge page

### Out of scope
- Accounts and server-side persistence
- Real money, payments, public leaderboards
- Personal medical advice, symptom checkers
- Dosage games or anything that could mislead on dosing

## Learning paths (draft)

| Path | Audience | Modules |
|---|---|---|
| **Corps humain et santé** | Lycéens | Immunity and vaccines, heart and circulation, nervous system, genetics, nutrition, mental health, first aid |
| **Comprendre sa santé** | Everyone | Reading test results, understanding risk numbers, spotting misinformation |
| **Prépa santé** | Students | Anatomy, physiology, pharmacology, biostatistics, clinical reasoning |

Tonight: Module 1 of path 1 fully built; first lesson of path 2; the rest shown as locked "coming soon" on the map.

## Success criteria

- A juror can open the app, do a lesson, play a table, cash out or double down, and understand the value in under 3 minutes.
- Works by keyboard only and with a screen reader for the core flow.
- Works with the AI disabled.
- Medical content in the built module is sourced and reviewed.
- Hosted online or runnable with one command.

## Principles

1. Casino is the **quiz style**, never a barrier to learning.
2. Fail safely: progress is never lost.
3. Teach reasoning under uncertainty, not gambling.
4. Plain language first, detail on request.
5. Accessibility and ergonomics are the product, not a layer on top.

## Open questions

- ~~Is this our main Nuit de l'Info project or an add-on?~~ Resolved: the main project is the museum subject (`docs/23`).
- Who can review medical content?
- Final stack and hosting.
