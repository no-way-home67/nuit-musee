# 23 — Museum re-scope (Nuit de l'Info 2026, Subject 1)

Decision **D4:** the main project is the **museum of humanity's successes (2006–2046)** from the official subject, built as **a museum with a medical wing**. The learning journey, Tables, chips, cards and AI we designed become the way visitors move through and are tested on the museum. This document is the bridge between the earlier design (`docs/00`–`22`) and the new framing. Where it conflicts with an older document, **this document wins** for product naming and framing; technical rules in `docs/10`–`21` still apply.

## 1. What the subject says (and does not say)

Source: `LaNuitDeLInfo2026-Sujet-1-Musee-2026.pdf` (one page of narrative; text read from the PDF on 2026-12-03).

| Topic | Content |
|---|---|
| Edition | 20th Nuit de l'Info, three subjects this year (two old, one new); this is "Sujet 1: Musée" |
| Story | You typed anything into an obscure AI's prompt and were thrown 20 years into the future; you saw the inventions, discoveries and innovations of 2046; you are back in 2026 and your memories of the future are **fading** ("le temps presse") |
| Mission | Create the **museum of humanity's successes**: what happened between **2006 and 2046**, which inventions, discoveries and innovations, which human adventures deserve to be remembered and exhibited |
| Format ideas | Guided visits, themed rooms, unusual collections, permanent or temporary exhibitions |
| Key constraint | A museum **"ouvert à toutes et tous, accessible au plus grand nombre"** — open to everyone and accessible to as many people as possible |
| Tone | Imagination, creativity, fun ("faites-nous rêver", "n'oubliez pas de vous amuser") |
| **Not in the PDF** | Grading criteria, deadlines, technical constraints, team size, hosting rules, how the main subject itself is judged. Get these from the event site or organisers and record them in `CLAUDE.md` |

## 2. Consequences

1. **Integration is now concrete.** The CGI challenge requires the casino feature to be part of the main project. The museum is the main project, so the Table, chips, cards and AI must be woven into the museum visit, not appear as a separate app.
2. **Accessibility is now double-weighted.** The subject itself demands a museum accessible to as many people as possible, and the CGI theme is ergonomics and accessibility.
3. **Content gets a time dimension.** Every exhibit has a **year (2006–2046)** and is either **real** (2006–2026, sourced) or **imagined** (2027–2046, fiction). This also gives us a new, on-theme mechanic: telling real from imagined.
4. **Scope is broader but we still build one wing deeply.** The museum shows several wings; only the **medical wing** is fully built tonight.
5. **The fading-memory story maps onto spaced review.** "Your memories of the future are fading" is exactly our mastery decay and due-ness model.

## 3. Product concept

| Item | Decision |
|---|---|
| Working name | **MuséOdds** — *Le musée des succès de l'Humanité, 2006–2046* (name is a placeholder and can be changed; internal storage keys and identifiers stay lowercase `mediodds…` until a deliberate rename) |
| Tagline | *Misez sur ce que vous savez.* (English: *Bet on what you know.*) |
| Narrative | You are a time traveller whose memories of 2046 are fading. The museum is where you fix them. A guide from 2046, **Mémo**, accompanies you |
| Audiences | Everyone (the subject's constraint): lycéens, students, general public, people with disabilities, older visitors |
| Visit depth | Three levels per room: **Visite express** (Easy, "Petite mise"), **Visite curieuse** (Intermediate, "Mise moyenne"), **Visite experte** (Advanced, "Haute mise") |
| Casino role | The casino is the **quiz and collection style** of the museum, not the whole museum. **Calm mode** turns the Tables into a plain quiz and removes casino styling |

## 4. Structure and vocabulary

Internal (code and technical docs) names are **unchanged** to avoid breaking schemas, routes and tests; the UI uses museum vocabulary.

| Internal name (`docs/04`, `10`–`22`) | UI label (French) | Museum meaning |
|---|---|---|
| museum (root) | Le musée | The whole app |
| path | **Aile** (wing) | A thematic wing, e.g. *Aile Santé* |
| module | **Salle** (room) | A themed room inside a wing |
| lesson | **Œuvre** / **Pièce** (exhibit) | One exhibit with a short guided explanation |
| table | **La Table** | The casino-style quiz at the end of an exhibit |
| boss / High Roller | **La Salle des coffres** | A harder mixed Table that closes a room |
| card | **Pièce de collection** | Collectible exhibit card (the TCG) |
| collection | **Ma collection** | The visitor's card album; also the glossary |
| zone (map) | Salle sur le plan | Room on the museum floor plan |
| Dr. Croupier / Doc | **Mémo** | AI guide (curator + dealer) |
| Lucky Review | **La roue des souvenirs** | Weighted review wheel ("memories fading") |
| profile / rank | **Carnet du visiteur** / rang | Chips, XP, rank, badges |

Route names stay technical (`/map`, `/module/[id]`, `/lesson/[id]`, `/table/[id]`, `/collection`, `/profile`); page titles, headings and labels use the UI vocabulary. New route: **`/timeline`** (la frise 2006–2046).

## 5. The museum floor plan

### 5.1 Wings

| Wing (`path`) | Status tonight | Notes |
|---|---|---|
| **Aile Santé** (`sante`) | **Built** (see §7) | Real medical breakthroughs 2006–2026 plus imagined ones 2027–2046; includes the risk-literacy room |
| Climat et énergie | Locked stub | Title and description only ("bientôt") |
| Espace et exploration | Locked stub | |
| Numérique et intelligence artificielle | Locked stub | |
| Alimentation et agriculture | Locked stub | |
| Mobilités et villes | Locked stub | |

Stubs show the museum's ambition and are explicit about being unfinished (honest scope).

### 5.2 Views of the museum

| View | Purpose | Accessibility |
|---|---|---|
| **Plan du musée** (`/map`) | Wings and rooms with status | **List view is the primary interface**; the floor-plan SVG is an enhancement with identical status text |
| **La frise 2006–2046** (`/timeline`) | All exhibits ordered by year, filter by wing and by real/imagined | Rendered as an ordered list and a data table; filters are labelled controls; no information by colour alone |
| **Ma collection** (`/collection`) | Earned exhibit cards | Grid as a list with headings |
| **Visite guidée** | Mémo proposes the next exhibit from mastery and due-ness | Always optional; plain link list as alternative |

## 6. Casino mechanics, expressed in museum terms

All formulas and rules remain exactly as in `docs/03` and `docs/18`.

| Mechanic | In the museum | Teaches / does |
|---|---|---|
| **Confidence chips** | At the end of each exhibit, the Table asks questions; the visitor bets how sure they are | Calibration; chips are earned by honest confidence |
| **Cash out or double down** | After a passed Table: bank the chips or risk them on the next room's Table (challenge attempt, Decision D1) | Risk judgement; losing only the pot |
| **« Réel ou imaginé ? »** (Bluff table, new emphasis) | A claim about an exhibit is shown; the visitor bets on whether it is **real (2006–2026)** or **imagined (2027–2046)**, then names why (date, source, plausibility cues) | Critical thinking about innovations and the future; ties directly to the subject |
| **« Quelle année ? »** (Confidence Table variant) | A multiple-choice question on the decade or year of a real exhibit, with confidence betting | Chronology; uses the existing question type, no new engine |
| **Pièces de collection (TCG)** | Each exhibit gives a card; tier = visit depth; collection per wing; chips buy cosmetic card backs in the **boutique du musée** | Engagement and a visible record; earned, not random |
| **La roue des souvenirs** | A weighted wheel picks exhibits whose "memory is fading" (low mastery, due for review) | Spaced repetition; weights shown in a table |
| **La Salle des coffres (High Roller)** | A harder mixed Table that closes a room | Mastery check, higher stakes |
| **Hold'em (staged clues)** | For a few exhibits: identify the invention from progressive clues | Reasoning from incomplete information (Could) |
| **Mémo (AI)** | Curator + dealer: explains mistakes, rewrites questions, bluffs with claims, coaches calibration, proposes the next visit | See `docs/05`, persona updated |

## 7. Content plan for the medical wing (tonight)

Exhibit counts supersede the earlier lesson counts. Every real exhibit needs sources; every imagined exhibit is authored by the team and clearly labelled.

| Room (`module`) | Exhibits | Real / imagined | Levels | Table |
|---|---|---|---|---|
| **R1 — Immunité et vaccins** | 3 exhibits (the earlier Easy / Intermediate / Advanced lessons, reframed as exhibits about vaccination advances) | Real | Express / Curieuse / Experte | Confidence + Card Flip, Bluff on myths, boss in Advanced |
| **R2 — Lire les chiffres de la santé** | 1 exhibit (reading test results, population deck) | Real concept | Express | Population Deck + Confidence |
| **R3 — Médecine imaginée, 2027–2046** | 2 exhibits (imagined) | **Imagined** | Express / Curieuse | **« Réel ou imaginé ? »** Bluff, "Quelle année ?" not applicable (dates are fictional) |
| Five locked wings | titles only | — | — | — |

Total tonight: **6 exhibits** (3 + 1 + 2) plus stubs. If behind, cut R3 to one exhibit first, then R2 (see the cut lines in `docs/22`).

Candidate topics for real exhibits (**starting ideas only: confirm every fact and year from sources before writing; do not rely on this list**): how vaccines train the immune system; messenger-RNA vaccines; gene-editing (CRISPR) and its first approved therapies; low-cost genome sequencing; telemedicine and connected health; reading screening-test results and risk numbers.

Candidate themes for imagined exhibits (pure fiction, labelled as such): a wearable that warns of illness early; printed organs for transplants; an AI health assistant that explains your test results in plain language. They must **never** present themselves as real or as medical advice.

## 8. Fiction rules (real vs imagined)

1. **Date rule (validated in CI):** `year` ≤ 2026 ⇒ `realness: "real"` and **sources required**; `year` ≥ 2027 ⇒ `realness: "imagined"` and a `fictionNote` required. We never claim to know the real future.
2. Imagined exhibits carry a **fixed, human-written fiction label** ("Futur imaginé — œuvre de fiction") shown by the UI, **not generated by the AI**, and repeated in the text equivalent. It cannot be hidden by calm mode or reading-level toggles.
3. Imagined exhibits never contain dosing, treatment, diagnosis or "you should" language, and never use real patients or real people.
4. The AI may reword imagined exhibits but must keep them framed as imagined; the output validator rejects text that presents an imagined exhibit as real (heuristic: forbidden phrases such as "a été approuvé", "est disponible", "les médecins prescrivent" in imagined items; the UI label is always appended outside the LLM text).
5. Quiz questions about imagined exhibits test **reasoning and vocabulary** (what the invention would do, which concept it relies on), never "facts" about the real future.
6. « Réel ou imaginé ? » hands draw from both sets and always explain the verdict with the exhibit's source (real) or its fiction note (imagined).
7. Real exhibits follow all rules in `docs/09` (sources, review, paraphrase, no dosing).

## 9. Museum-specific accessibility

| Requirement | Approach |
|---|---|
| "Accessible to as many people as possible" | Everything works by keyboard; screen-reader order follows the museum structure; **no 3D/VR/panorama** unless a full text and keyboard equivalent exists |
| Images of exhibits | Meaningful alt text (what the object is and why it matters); decorative flourishes hidden from assistive tech |
| Audio guide (optional) | Text transcript always present; audio is never the only channel; off by default |
| Timeline | List and table equivalents; year and realness shown as text badges |
| Floor plan | The list view is canonical; SVG plan is supplementary |
| Reading levels | Plain / standard toggle per exhibit; Visite express uses plain language |
| Cognitive load | One idea per step; glossary cards; no timers |
| Language | French first, `lang` attributes, English optional |

## 10. Impact on existing documents

| Document | What changes |
|---|---|
| `CLAUDE.md` | Museum framing, decision D4, open items resolved/added |
| `README.md` | Pitch, how it works |
| `docs/00` | Main-project question resolved; subject summary |
| `docs/01` | Re-scope note; open question resolved |
| `docs/02` | Re-scope note: the map is the museum floor plan; timeline added |
| `docs/03` | Unchanged rules; museum names in this document |
| `docs/04` | New content fields: `year`, `realness`, `fictionNote`, `wingId`, `blurb` and their validation rules |
| `docs/05` | Persona and system prompt updated to **Mémo**; fiction rule |
| `docs/08` | Demo opens at the museum entrance and the timeline |
| `docs/09` | Fiction labelling policy added to the medical content policy |
| `docs/10`–`21` | Technical content unchanged; vocabulary mapping in §4 applies |
| `docs/22` | Decision D4 and a "Museum re-scope" task table: schema fields, wings, timeline, fiction badge, Réel-ou-imaginé hands |

All earlier documents keep internal identifiers (`path`, `module`, `lesson`, `lessonId`, `Dr. Croupier` as a role name in technical tables). If a role name still reads "Dr. Croupier" in a technical document, read it as **Mémo**.

## 11. Mapping to the subject and the CGI criteria

| Criterion | How the museum meets it |
|---|---|
| Subject: museum of 2006–2046 successes | Wings, rooms, exhibits, timeline; real and imagined exhibits |
| Subject: guided visits, themed rooms, collections | Mémo's guided visit; rooms; Ma collection |
| Subject: open to all, accessible | Accessibility-first design, calm mode, list views, text equivalents |
| CGI: integrated into the main project | The Table, chips, cards and AI are how you visit and are tested |
| CGI: casino mechanic, original | Calibration chips; cash out/double down; « Réel ou imaginé ? » as a bluff on innovation |
| CGI: useful AI | Mémo adapts, explains, bluffs, proposes the next visit, with fallback |
| CGI: quality, technical, bonus | As in `docs/19`, `docs/03` checklist (404 as a closed gallery, easter eggs, boutique du musée, sounds, avatars) |

## 12. Open questions

- What are the official **grading criteria, deadlines and rules** of the main subject? (Not in the PDF.)
- Are we also entering the other sponsor challenges? (Affects scope and feature overlap.)
- Who authors and reviews the **imagined** exhibits, and who sources the real ones?
- Final product name (MuséOdds is a placeholder).
- Do we want an optional audio guide (text transcript mandatory) or keep it out of scope?

## 13. Repository and stack (Decision D5)

The team repository already contains a Next.js web app, a NestJS API and a Prisma/PostgreSQL schema whose models (Room, Exhibit, Tour, TourStep, Proposal) match this museum's vocabulary. `docs/24-stack-reconciliation.md` adapts our architecture to it: a monorepo with shared engine and content packages, a reviewed JSON seed into PostgreSQL with a web snapshot fallback, learner state still in the browser, AI and rate limiting as Nest modules, a CORS allowlist, and a compose stack for the demo. The existing `Room` is a museum **room** and `Exhibit` an **exhibit**; the new `Wing` model sits above rooms.
