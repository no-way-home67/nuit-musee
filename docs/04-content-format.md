# 04 — Content format

Content is **data, not code**. Adding a lesson means adding a file. All files are JSON in `content/`, validated by a schema (zod) at load time and in CI. Every item carries its **source** and a **review status**.

## Folder layout

```
content/
  paths/
    corps-humain.json
    comprendre-sa-sante.json
  modules/
    immunite-vaccins.json
  lessons/
    immunite-vaccins-easy.json
    immunite-vaccins-intermediate.json
    immunite-vaccins-advanced.json
  cards/
    antigene.json
  claims/
    immunite-claims.json
  sources.json
  aliases.json          # oldId → newId map for renamed content ids (see docs/11 §10)
```

## Types (TypeScript sketch)

```ts
type Level = "easy" | "intermediate" | "advanced";
type ReviewStatus = "draft" | "reviewed";

interface Source {
  id: string;
  title: string;
  publisher: string;      // e.g. a public health authority or open textbook
  url?: string;           // only real, verified URLs
  licence?: string;
  accessed: string;       // ISO date
}

interface Path {
  id: string;
  title: { fr: string; en?: string };
  audience: "lycee" | "public" | "students";
  modules: string[];      // module ids in order
}

interface Module {
  id: string;
  title: { fr: string; en?: string };
  system: "immune" | "heart" | "nerves" | "lungs" | "genetics" | "nutrition" | "mind" | "firstaid" | "risk";
  lessons: Record<Level, string>;   // lesson id per level
  boss?: string;                    // table id
  prerequisites?: string[];         // module ids
}

interface Lesson {
  id: string;
  moduleId: string;
  level: Level;
  title: { fr: string; en?: string };
  readingLevel: "plain" | "standard" | "technical";
  durationMin: number;
  steps: Step[];
  table: Table;
  cardId: string;                   // card earned on completion
  sources: string[];                // Source ids
  reviewStatus: ReviewStatus;
}

type Step =
  | { type: "text"; body: { fr: string; en?: string }; plain?: { fr: string } }
  | { type: "diagram"; id: string; alt: { fr: string }; textEquivalent: { fr: string } }
  | { type: "interactive"; kind: "slider" | "sort" | "label"; spec: unknown; textEquivalent: { fr: string } }
  | { type: "check"; questionId: string };

interface Table {
  id: string;
  kind: "confidence" | "cardflip" | "bluff" | "holdem" | "population" | "boss";
  passThreshold: number;            // default 0.7
  hands: Hand[];
}

type Hand = Question | CardFlip | Claim | Case | PopulationItem;

interface Question {
  type: "question";
  id: string;
  skill: string;                    // mastery key
  prompt: { fr: string };
  options: { id: string; text: { fr: string } }[];
  correctId: string;
  explanation: { fr: string };
  variantsAllowed: boolean;         // may AI rephrase/vary?
  source: string;                   // Source id
}

interface CardFlip {
  type: "cardflip";
  id: string; skill: string;
  front: { fr: string }; back: { fr: string };
  distractors: { fr: string }[];
  source: string;
}

interface Claim {
  type: "claim";
  id: string; skill: string;
  text: { fr: string };
  verdict: "solid" | "bluff";
  flaw?: "cherry-picking" | "relative-risk" | "correlation-causation" | "small-sample" | "anecdote" | "outdated";
  explanation: { fr: string };
  source: string;
}

interface Case {                    // Hold'em
  type: "case";
  id: string; skill: string;
  stages: { fr: string }[];         // 4 clue stages
  options: { id: string; text: { fr: string } }[];
  correctId: string;
  explanation: { fr: string };
  source: string;
}

interface PopulationItem {          // numbers computed by code, never typed
  type: "population";
  id: string; skill: string;
  params: { prevalence: number; sensitivity: number; falsePositiveRate: number; population: number };
  question: "ppv";                  // what to ask for
  story: { fr: string };            // wording; AI may rewrite, numbers injected by code
}

interface ConceptCard {
  id: string;
  term: { fr: string };
  tier: Level;                      // bronze/silver/gold
  system: Module["system"];
  definition: { fr: string };
  example: { fr: string };
  related: string[];                // card ids
  source: string;
  reviewStatus: ReviewStatus;
}
```

## Rules for authors

1. **Every fact has a source** (`sources.json`). No source, no publish.
2. Paraphrase in your own words. Do not copy text. Check licences.
3. **Plain language for Easy.** One idea per step. Short sentences. Define every technical term (link to its card).
4. **Numbers in `population` and risk items are parameters**, never typed into prose by hand; the app computes and injects them.
5. Provide a **text equivalent** for every diagram and interactive step.
6. Mark new content `reviewStatus: "draft"`. Only a named reviewer sets `"reviewed"`.
7. Questions need plausible distractors and an explanation that teaches, not just "B is correct".
8. Cases and patients are **fictional**. No real patients, no identifiable data.
9. No dosing, treatment decisions or anything the learner could apply to their own health as advice.
10. Write all user-facing strings in French; add `en` when available.

## Example: Immunity and vaccines, Easy lesson

> **Medical review needed.** Wording below is a draft for structure. Add real source ids from `sources.json` before publishing, and have a reviewer check every statement.

```json
{
  "id": "immunite-vaccins-easy",
  "moduleId": "immunite-vaccins",
  "level": "easy",
  "title": { "fr": "Comment un vaccin entraîne ton corps" },
  "readingLevel": "plain",
  "durationMin": 4,
  "reviewStatus": "draft",
  "sources": ["TODO-source-1", "TODO-source-2"],
  "cardId": "antigene",
  "steps": [
    {
      "type": "text",
      "body": { "fr": "Ton corps a une équipe de défense : le système immunitaire. Quand un germe (virus ou bactérie) entre dans ton corps, cette équipe essaie de le reconnaître et de le combattre." }
    },
    {
      "type": "text",
      "body": { "fr": "Chaque germe porte des « étiquettes » à sa surface. Ces étiquettes s'appellent des antigènes. Ton système immunitaire les utilise pour reconnaître le germe." }
    },
    {
      "type": "text",
      "body": { "fr": "Un vaccin montre à ton corps une version inoffensive du germe, ou un morceau de celui-ci. Ton corps s'entraîne : il fabrique des anticorps et garde un souvenir du germe." }
    },
    {
      "type": "text",
      "body": { "fr": "Plus tard, si le vrai germe arrive, ton corps le reconnaît plus vite et réagit plus fort. C'est la mémoire immunitaire." }
    },
    {
      "type": "diagram",
      "id": "vaccine-training",
      "alt": { "fr": "Schéma en trois étapes : le vaccin montre un antigène, le corps fabrique des anticorps, le corps garde une mémoire." },
      "textEquivalent": { "fr": "Étape 1 : le vaccin présente un antigène. Étape 2 : le corps fabrique des anticorps. Étape 3 : des cellules mémoire gardent le souvenir du germe pour une rencontre future." }
    },
    { "type": "check", "questionId": "q-easy-1" }
  ],
  "table": {
    "id": "table-immunite-easy",
    "kind": "confidence",
    "passThreshold": 0.7,
    "hands": [
      {
        "type": "question",
        "id": "q-easy-1",
        "skill": "immunite.principe-vaccin",
        "prompt": { "fr": "Que « apprend » un vaccin à ton système immunitaire ?" },
        "options": [
          { "id": "a", "text": { "fr": "À reconnaître un germe avant de le rencontrer" } },
          { "id": "b", "text": { "fr": "À détruire tous les germes pour toujours" } },
          { "id": "c", "text": { "fr": "À remplacer les globules blancs" } },
          { "id": "d", "text": { "fr": "À rendre la peau imperméable" } }
        ],
        "correctId": "a",
        "explanation": { "fr": "Le vaccin entraîne le système immunitaire à reconnaître un germe grâce à ses antigènes, avant qu'il ne rencontre le vrai germe." },
        "variantsAllowed": true,
        "source": "TODO-source-1"
      },
      {
        "type": "question",
        "id": "q-easy-2",
        "skill": "immunite.antigene",
        "prompt": { "fr": "Qu'est-ce qu'un antigène ?" },
        "options": [
          { "id": "a", "text": { "fr": "Une « étiquette » à la surface d'un germe que le système immunitaire reconnaît" } },
          { "id": "b", "text": { "fr": "Un médicament contre la fièvre" } },
          { "id": "c", "text": { "fr": "Un type d'os" } },
          { "id": "d", "text": { "fr": "Une vitamine" } }
        ],
        "correctId": "a",
        "explanation": { "fr": "Les antigènes sont des molécules que le système immunitaire utilise pour identifier un germe." },
        "variantsAllowed": true,
        "source": "TODO-source-1"
      },
      {
        "type": "question",
        "id": "q-easy-3",
        "skill": "immunite.memoire",
        "prompt": { "fr": "Pourquoi le corps réagit-il plus vite à un germe qu'il a déjà « rencontré » (par la maladie ou le vaccin) ?" },
        "options": [
          { "id": "a", "text": { "fr": "Grâce à la mémoire immunitaire" } },
          { "id": "b", "text": { "fr": "Parce que le germe devient plus faible tout seul" } },
          { "id": "c", "text": { "fr": "Parce que la peau devient plus épaisse" } },
          { "id": "d", "text": { "fr": "Parce que le sang change de couleur" } }
        ],
        "correctId": "a",
        "explanation": { "fr": "Des cellules mémoire gardent le souvenir du germe, ce qui permet une réponse plus rapide et plus forte." },
        "variantsAllowed": true,
        "source": "TODO-source-2"
      },
      {
        "type": "cardflip",
        "id": "cf-easy-1",
        "skill": "immunite.anticorps",
        "front": { "fr": "Anticorps" },
        "back": { "fr": "Protéine fabriquée par le corps qui se fixe sur un antigène pour aider à neutraliser un germe." },
        "distractors": [
          { "fr": "Un morceau du germe injecté dans le vaccin" },
          { "fr": "Une cellule qui transporte l'oxygène" }
        ],
        "source": "TODO-source-1"
      }
    ]
  }
}
```

## Example: concept card

```json
{
  "id": "antigene",
  "term": { "fr": "Antigène" },
  "tier": "easy",
  "system": "immune",
  "definition": { "fr": "Molécule à la surface d'un germe que le système immunitaire reconnaît." },
  "example": { "fr": "Un vaccin présente un antigène pour entraîner le corps à reconnaître le vrai germe." },
  "related": ["anticorps", "memoire-immunitaire"],
  "source": "TODO-source-1",
  "reviewStatus": "draft"
}
```

## Example: population item (numbers computed by code)

```json
{
  "type": "population",
  "id": "pop-1",
  "skill": "sante.test-resultats",
  "params": { "prevalence": 0.01, "sensitivity": 0.9, "falsePositiveRate": 0.09, "population": 1000 },
  "question": "ppv",
  "story": { "fr": "Dans une ville fictive, une maladie touche 1 personne sur 100. Un test repère 90 % des malades mais donne un résultat positif à tort chez 9 % des personnes en bonne santé. Sur 1 000 personnes testées, parmi celles dont le test est positif, combien sont réellement malades ?" }
}
```

Computed by `lib/population.ts`: 10 sick, 9 true positives, about 89 false positives, 98 positives in total, about 9% truly sick. The UI shows the dot grid and a table with these numbers.

## Ideas for the Intermediate and Advanced lessons (to write and review)

| Level | Lesson | Table |
|---|---|---|
| Intermediate | Antibodies, memory and why boosters exist; innate vs adaptive immunity | Confidence + Bluff on myths |
| Advanced | Herd immunity and reading vaccine data: herd-immunity threshold `1 − 1/R0`, efficacy numbers | Hold'em outbreak case + High Roller boss |

Fill the numbers from cited sources only; do not rely on memory.

## Museum fields (added by the re-scope, `docs/23`)

Every **lesson** (UI: exhibit) and every **card** gains these fields; the content validator enforces the rules.

| Field | Type | Meaning | Rule |
|---|---|---|---|
| `wingId` | string | Wing (path) the exhibit belongs to, e.g. `sante` | Must exist; locked wings may have no exhibits |
| `year` | integer 2006–2046 | Year the exhibit is about | Outside the range → invalid |
| `realness` | `"real"` \| `"imagined"` | Real history or fiction | `year` ≤ 2026 ⇒ `real`; `year` ≥ 2027 ⇒ `imagined` |
| `blurb` | `{ fr, en? }` | One-sentence curator text shown on the plan and timeline | ≤ 160 characters |
| `fictionNote` | `{ fr, en? }` | Human-written note explaining that the exhibit is imagined and what real idea inspires it | **Required** when `realness = "imagined"`, forbidden otherwise |
| `sources` | string[] | Source ids | **Required (≥ 1)** when `realness = "real"`; optional for imagined |

Additional rules:
1. Imagined exhibits must not contain dosing, treatment, diagnosis or "you should" phrasing, nor the phrases that present an item as real or available (list in `docs/23` §8); the validator flags them.
2. Questions on imagined exhibits test reasoning and vocabulary, never "facts" about the real future.
3. Claims used by the « Réel ou imaginé ? » Bluff hand carry `realness` and reuse the exhibit's explanation (real) or `fictionNote` (imagined).
4. The fiction label itself ("Futur imaginé — œuvre de fiction") is a fixed UI string, not content data.

## Validation checklist (CI)

- [ ] All files parse and match the schema
- [ ] Every referenced id exists (cards, sources, questions)
- [ ] Every `diagram` and `interactive` step has a `textEquivalent`
- [ ] Every item has a `source`
- [ ] No lesson published with `reviewStatus: "draft"` in production mode
- [ ] Each table has at least 4 hands and the correct option exists
