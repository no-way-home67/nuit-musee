# MuséOdds

> Misez sur ce que vous savez. (Bet on what you know.)

A museum of humanity's successes between 2006 and 2046, open to everyone and built to be accessible to as many people as possible. Visit the wings and rooms (our first fully built wing is **Santé**), read each exhibit, then prove it at **the Table**: a casino-style quiz where you bet on how sure you are. Exhibits up to 2026 are real and sourced; exhibits from 2027 to 2046 are imagined and always labelled as fiction. The better your judgement of your own knowledge, the more chips you earn, and your guide **Mémo** (an AI from 2046) helps you fix memories that are fading.

Built for the Nuit de l'Info, CGI challenge **"All in sur l'expérience utilisateur"** (theme: ergonomics and accessibility).

> **Educational use only.** MuséOdds teaches concepts with fictional cases. It does not give medical advice or diagnoses. Always consult a health professional about your own health. No real money is involved.

## How it works

1. Open the **museum plan**, pick a **wing** (for example *Aile Santé*) and explore its rooms, or browse the **timeline 2006–2046**.
2. Each **room** (salle) has three visit depths: express (Low-Stakes), curious (Mid-Stakes) and expert (High-Stakes).
3. Read a short **exhibit** (œuvre), then play its **Table**: answer, bet your confidence, see the reveal. Some hands ask you to tell **real from imagined**.
4. After passing a Table, **cash out** your chips or **double down** on the next, harder Table. A failed Table loses only the pot, never your progress.
5. Collect **exhibit cards** in your collection, earn XP and ranks, and let **Mémo** replay the exhibits whose memory is fading.

## Features

- Museum floor plan and a 2006–2046 timeline; exhibits with interactive steps and three visit depths
- Casino-style quiz tables: Confidence, Card Flip, « Réel ou imaginé ? » (Bluff), Hold'em (staged clues), the memory-fading review wheel
- AI that generates grounded question variants, explains mistakes and coaches calibration (with a full offline fallback)
- Accessibility first: keyboard, screen-reader text equivalents, reduced motion, calm mode, French UI

## Getting started

> The commands below describe the **target** setup from `docs/24` (monorepo with `apps/web`, `apps/api`, `packages/engine`, `packages/content`). They are not all in place yet; the compose file and root scripts are tasks 0.2 and 0.4 of `docs/22`.

Planned one-command run (database, cache, API and web, seeded, AI in fake/fallback mode, no API key needed):

```bash
docker compose up
```

Planned local development (root scripts delegate to the workspaces):

```bash
npm install
npm run db:migrate && npm run db:seed
npm run dev
```

Without an LLM key the app uses pre-written questions and feedback. If the API or database is down, the web app serves a static snapshot of the museum content.

## Project layout

See [CLAUDE.md](CLAUDE.md) for the structure, rules and conventions, and the [docs](docs/) folder for the full design.

## Documentation

- [Museum re-scope (read first)](docs/23-museum-rescope.md)
- [Stack reconciliation with the team repository](docs/24-stack-reconciliation.md)
- [Challenge brief](docs/00-challenge.md)
- [Project brief](docs/01-project-brief.md)
- [Design: journey and UX](docs/02-design-journey-and-ux.md)
- [Casino mechanics](docs/03-casino-mechanics.md)
- [Content format](docs/04-content-format.md)
- [AI design](docs/05-ai-design.md)
- [Accessibility](docs/06-accessibility.md)
- [Tasks and schedule](docs/07-tasks-and-schedule.md)
- [Demo script](docs/08-demo-script.md)
- [Risks and safety](docs/09-risks-and-safety.md)

Technical design:

- [System architecture](docs/10-system-architecture.md)
- [Data model and state](docs/11-data-model-and-state.md)
- [API specification](docs/12-api-spec.md)
- [Rate limiting and resilience](docs/13-rate-limiting-and-resilience.md)
- [Infrastructure and deployment](docs/14-infrastructure-and-deployment.md)
- [Security and privacy](docs/15-security-and-privacy.md)
- [Observability and performance](docs/16-observability-and-performance.md)
- [Frontend architecture](docs/17-frontend-architecture.md)
- [Algorithms and formulas](docs/18-algorithms.md)
- [Testing strategy](docs/19-testing-strategy.md)
- [Architecture decision records](docs/20-adr.md)
- [Concepts glossary](docs/21-concepts-glossary.md)
- [Implementation plan](docs/22-implementation-plan.md)

## Team

_Fill in names and roles._

## Credits and sources

_List the sources used for lesson content (with licences) here._
