# 00 — The challenge

Source: https://www.nuitdelinfo.com/defis/01a231bc-3fea-7c6d-a36e-69908c2c7d69
(Translated and summarised from the French page.)

## Basics

- **Title:** "All in sur l'expérience utilisateur"
- **Sponsor:** CGI (IT and management consulting firm, founded 1976, celebrating 50 years)
- **Theme:** *Ergonomie et accessibilité*
- **Hub:** UFR de mathématique et d'informatique, Strasbourg
- **Prizes:** Amazon gift cards for the top three teams: EUR 500, EUR 200, EUR 100

## Mission

Integrate into your Nuit de l'Info project an **original feature inspired by the casino world** (roulette, chips, cards, jackpot, bluff, probabilities...) that improves the user experience.

## Requirements

Your work must:
1. Be **directly integrated** into the main project.
2. Bring **real added value** to the user.
3. Use **at least one casino-inspired mechanic**.
4. Include an **artificial intelligence component**, used intelligently.
5. Involve **no real money**.

> "Adding a slot machine in a corner of your site will not be enough." The feature must make sense in your application.

## Suggested ideas from the organisers

- A wheel of fortune that personalises the experience or recommendations.
- A chip system that rewards engagement or learning.
- Cards to flip, with an AI that adapts their content.
- An AI that bluffs, advises, or plays against the user.
- A probability game that makes a concept clear and intuitive.
- A trading card game (TCG) themed on the site's content.

## Grading

| Criterion | What they look for |
|---|---|
| Relevance | Makes sense in the app and gives the user something |
| Integration | Part of the main project, not set beside it |
| Casino mechanic | Well used and diverted in an original way |
| AI component | Useful and well thought out, not merely decorative |
| Experience quality | Design, fluidity, clarity |
| Technical quality | Code and architecture choices |
| **Casino bonus** | +1 per extra theme reference (easter eggs, themed 404, random mode, themed avatars, sounds...) |
| **Demo bonus** | +1 if they can run the project or reach a hosted site |

They judge what they see and study in the submission and compliance with the instructions.

## How MuséOdds maps to it

| Criterion | Our answer |
|---|---|
| Relevance | Health-risk literacy and medical learning are real needs; quiz tables test knowledge and calibration |
| Integration | The Table is the assessment engine of the whole learning journey; progression, cards and rank all depend on it |
| Casino mechanic | **Confidence chips** scored by a proper scoring rule, **cash out or double down**, Hold'em clinical clues, Bluff claims, weighted Lucky Review wheel, TCG concept cards |
| AI | Grounded question variants, adaptive next-item selection, calibration coach, "explain differently", placement buy-in, bluffing opponent; always with a fallback |
| Experience | Calm mode, reduced motion, text equivalents, keyboard-first, French UI, three difficulty levels |
| Technical quality | Pure tested logic modules, schema-validated content packs, server-side AI proxy, separation of logic and UI |
| Casino bonus | See `docs/03-casino-mechanics.md` (easter eggs list) |
| Demo bonus | Deploy early; one-command local run; seeded demo data; offline AI fallback |

## Reading note: accessibility is the theme but not an explicit criterion

The grading list does not name accessibility. We treat it as a differentiator anyway (the theme is stated on the page) and make it visible in the demo.

## Main project (resolved)

The feature must be integrated **into the team's Nuit de l'Info project**. The main project is **Subject 1, the museum of humanity's successes 2006–2046** (`LaNuitDeLInfo2026-Sujet-1-Musee-2026.pdf`). We build a museum with a medical wing, and the casino feature is how visitors move through and are tested on the museum. Full details, vocabulary and rules: `docs/23-museum-rescope.md`. The PDF contains no grading criteria or deadlines; they must still be obtained from the event organisers.
