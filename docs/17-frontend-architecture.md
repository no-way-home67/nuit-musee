# 17 — Frontend architecture

> **D5 (`docs/24` §5, §10):** the web app lives in `apps/web/src` (everything under `app/`, `components/`, `hooks/`, `store/`, `adapters/`, `i18n/`, `styles/` below); the engine (`lib/`) is `packages/engine/src`; `content/` is `packages/content`. There is no `server/` folder and no API route handler in the web app; they are Nest modules in `apps/api`. Museum data comes from the API (`API_URL` on the server, `NEXT_PUBLIC_API_URL` in the browser) with a 3 s timeout and a fallback to `snapshot.json`. CSP `connect-src` must list the exact API origin. Component contracts, focus and motion rules and design tokens are unchanged.

How the UI is organised, how state flows, the design system contract, and the accessibility behaviours that must be implemented the same way everywhere. UX intent is in `docs/02`; accessibility requirements in `docs/06`; this document makes them buildable.

## 1. Stack and policies

| Concern | Choice | Policy |
|---|---|---|
| Framework | Next.js App Router, React, TypeScript (**strict**) | Pin major versions; keep the lockfile |
| Styling | Tailwind CSS + CSS variables (design tokens) | No runtime CSS-in-JS |
| State | Zustand (small store) with custom, versioned persistence | One root store, slices (see §5) |
| Validation | zod for content, API payloads and persisted state | Single source of schema truth |
| UI primitives | Native HTML controls first; Radix UI primitives for Dialog, Popover/Tooltip, Toast | Use only where native lacks accessible behaviour |
| Icons | Inline SVG set; every icon-only control has an accessible name | |
| Forms | Native controls; no form library | Small forms only |
| Dates/numbers | `Intl` APIs | No date library |
| Testing | See `docs/19` | |
| Lint | ESLint with the `jsx-a11y` rules, React hooks rules, import-boundary rules | Warnings fail CI for a11y rules |

## 2. Project structure

```
app/
  layout.tsx            root layout: landmarks, skip link, global live regions, pre-paint settings script
  page.tsx              landing
  onboarding/
  map/
  module/[id]/
  lesson/[id]/
  table/[id]/
  boss/[id]/
  collection/
  profile/
  settings/             includes Diagnostics
  house-edge/
  not-found.tsx         themed 404
  error.tsx             route error boundary
  api/v1/...            route handlers (server)
components/
  ui/                   buttons, inputs, dialog, toast, banner, progress, disclosure (generic)
  table/                answer group, confidence bet, reveal panel, pot banner, chip counter, hand header
  lesson/               step renderers, text-equivalent, reading-level toggle
  map/                  atlas SVG, zone list, level rings
  cards/                concept card, card flip, collection grid
  visuals/              dot grid, wheel, diagrams (each with text/table equivalent)
  layout/               header, footer, nav, page shell
hooks/                  useTableSession, useJourney, useSettings, useAi, useReducedMotion, useFocusOnMount, useLiveAnnounce
store/                  root store, slices, persistence adapter, migrations, selectors
lib/                    pure engine (scoring, pot, mastery, population, calibration, rng, format)
adapters/               content repo, ai client + fallback bank, clock, audio, storage
server/                 session tokens, rate limiter, budget, breaker, cache, prompt builder, validators, llm provider adapters (server-only)
content/                JSON content packs (see docs/04)
i18n/                   fr.json, en.json, typed keys, formatters
styles/                 tokens.css, base.css, themes
public/                 icons, manifest, sounds (compressed), illustrations
tests/                  unit, component, e2e, fixtures
docs/
```

Rules: see `docs/10` §7 (dependency boundaries). `server/` is imported only by `app/api` and carries the server-only marker.

## 3. Routing and rendering

| Route | Type | Layout | Data | Page `<title>` pattern | Focus target on arrival |
|---|---|---|---|---|---|
| `/` | Static | Shell | none | `MuséOdds — Apprendre la santé en jouant` | `<h1>` |
| `/onboarding` | Static shell + client | Shell | local | `Bienvenue — MuséOdds` | `<h1>` |
| `/map` | Static shell + client progress | Shell | content + store | `Votre parcours — MuséOdds` | `<h1>` |
| `/module/[id]` | SSG | Shell | content | `{Module} — MuséOdds` | `<h1>` |
| `/lesson/[id]` | SSG + client | Shell | content | `{Lesson} — Leçon — MuséOdds` | `<h1>` |
| `/table/[id]` | RSC shell + client session | Shell (minimal) | content + store | `La Table : {Lesson} — MuséOdds` | Table `<h1>` |
| `/boss/[id]` | same as table | Shell | | `High Roller — {Module}` | `<h1>` |
| `/collection` | Static shell + client | Shell | content + store | `Mes cartes — MuséOdds` | `<h1>` |
| `/profile` | Static shell + client | Shell | store | `Profil — MuséOdds` | `<h1>` |
| `/settings` | Static shell + client | Shell | store | `Réglages — MuséOdds` | `<h1>` |
| `/house-edge` | Static | Shell | none | `L'avantage de la maison — MuséOdds` | `<h1>` |
| `not-found` | Static | Shell | none | `Page introuvable — MuséOdds` | `<h1>` |

Every route has a unique, descriptive title and exactly one `<h1>`. Each route segment provides `loading` (skeleton with `aria-busy`) and `error` boundaries.

`generateStaticParams` builds pages for every module and lesson id present in content (draft content excluded in production).

## 4. Server vs client components

- Default: **Server Components**. Content text, headings, static layout and metadata are rendered on the server so the lesson text is readable even before hydration.
- `"use client"` only for: the Table session, interactive lesson widgets, settings controls, wheel, card flip, map interactions, store hydration, service-worker registration.
- Pass only serialisable props from server to client components; heavy content objects are imported by the server and trimmed to what the island needs.
- `<noscript>` message: lessons are readable; the Table and progress need JavaScript.

## 5. State architecture

### 5.1 Slices

| Slice | State | Key actions |
|---|---|---|
| `settings` | See `docs/11` §2.1 | `setSetting`, `resetSettings` |
| `profile` | Path, level, placement, nickname | `completeOnboarding`, `setPlacement` |
| `wallet` + `run` | bank, pot, run | `applyTableResult`, `cashOut`, `doubleDown`, `refillIfNeeded`, `forfeitPending` |
| `progress` | lessons, levels | `setStep`, `completeLesson`, `unlockLevel` |
| `mastery` | per-skill mastery | `recordAnswer` |
| `calibration` | bins, Brier | `recordAnswer` |
| `collection` | cards, badges | `earnCard`, `earnBadge` |
| `streak` | days | `touchToday`, `pause` |
| `meta` | schema/content versions, hydrated flag, storage status | `markHydrated`, `setStorageStatus` |

All state transitions that involve chips, XP, mastery or unlocks go through **pure reducers in `lib/`**; slice actions only call them and set the result. This keeps the rules testable without React.

### 5.2 Persistence

| Aspect | Design |
|---|---|
| Medium | Single localStorage key for the root document, a second for the attempt log (see `docs/11`) |
| Write timing | Debounced 250 ms after any change; **flush immediately** on `visibilitychange` (hidden) and `pagehide`; flush synchronously after `applyTableResult` |
| Failure | try/catch around every access; on failure switch to in-memory mode and show a polite, dismissible notice |
| Hydration | The server renders the static shell; the store hydrates in an effect and sets `meta.hydrated`. Personalised regions show fixed-size skeletons until then (no layout shift, no SSR/CSR mismatch) |
| Pre-paint settings | A tiny inline script (allowed by CSP nonce) in the document head reads settings and sets attributes on `<html>`: `data-theme`, `data-calm`, `data-motion`, `data-contrast`, font-size scale, `lang`. Prevents a flash of wrong theme or motion |
| Cross-tab | `storage` event listener merges per slice (LWW); Web Lock for active Table |
| Migrations | Versioned, tested (`docs/11` §3) |

### 5.3 Table session module

- A **pure reducer** over the state machine in `docs/11` §6.1 (states, events, guards).
- The hook `useTableSession(tableId)` wires: reducer state, `sessionStorage` persistence on every transition, content hands, the AI client (non-blocking enrichments), keyboard shortcuts, and live-region announcements.
- Side effects (persist, announce, sounds, AI requests, audio) are triggered **after** a transition by the hook, not inside the reducer.
- Variants: when `variantsAllowed`, the hook requests an AI variant per hand **ahead of time** (prefetch next hand) with a 6 s timeout; on failure it uses the static item. A hand's text never changes after it is shown.
- The reveal is immediate and local: correctness, payout, explanation come from content and `lib/scoring`; AI feedback appends later.

## 6. Design tokens

All tokens are CSS variables defined in `styles/tokens.css`, referenced by Tailwind. Themes override variables, not components.

| Token group | Tokens | Rules |
|---|---|---|
| Colour roles | `--bg`, `--surface`, `--surface-2`, `--text`, `--text-muted`, `--border`, `--primary`, `--on-primary`, `--accent`, `--on-accent`, `--success`, `--warning`, `--danger`, `--focus`, `--link` | Each text/background and UI-boundary pair must be **measured** with a contrast checker (text ≥ 4.5:1, UI components/focus ≥ 3:1) in light, dark and high-contrast themes; results recorded in a table in `docs/06`. Hue families: deep casino green (primary), warm gold (accent, never as text on light), red and green status colours always paired with an icon and text |
| Spacing | 4 px base scale: 4, 8, 12, 16, 24, 32, 48, 64 | Layout uses the scale only |
| Radius | 4, 8, 12, 999 | |
| Elevation | 3 levels | Not used as the only separator |
| Typography | Base 16–18 px; scale 0.875, 1, 1.125, 1.25, 1.5, 2, 2.5 rem; line height 1.5 body, 1.2 headings; max line length 65 ch | Respect user `textScale` |
| Motion | `--dur-fast` 120 ms, `--dur-base` 200 ms, `--dur-slow` 320 ms; easing standard + decelerate | All set to 0 in reduced motion/calm mode |
| Layers | z-index scale: base 0, sticky 10, dialog 100, toast 200 | |
| Breakpoints (min-width) | sm 480, md 768, lg 1024, xl 1280 | Mobile-first; the layout reflows without horizontal scroll at 320 px and 400% zoom |
| Hit area | `--target-min: 44px` | Applied to all interactive elements on touch |
| Focus ring | 2 px solid `--focus`, 2 px offset, never removed, visible on both themes | |

Themes matrix: {light, dark} × {default, high-contrast} × {casino styling, calm}. Calm mode swaps decorative tokens (felt textures, gold accents, chip imagery) for neutral ones and zeroes motion tokens.

## 7. Component contracts

Every component has a documented contract: role/semantics, keyboard, focus, announcements, motion. Implementation must satisfy it; tests assert it.

| Component | Semantics | Keyboard | Focus/announcements | Motion |
|---|---|---|---|---|
| **Button** | `<button>` | Enter/Space | Visible focus; `aria-disabled` + explanation when unavailable | None |
| **IconButton** | `<button>` + `aria-label` | Same | Tooltip on focus and hover (Esc closes) | None |
| **AnswerGroup** | `<fieldset>` + `<legend>` (question) with native radios styled as cards | Arrow keys move, Space selects (native) | Group label read with question | Subtle selection highlight |
| **ConfidenceBet** (Easy) | Radio group of three buttons: Low/Medium/All in with visible numbers of potential gain/loss | Arrow keys / Tab | Selected state in text | None |
| **ConfidenceBet** (Intermediate/Advanced) | Native `<input type="range">` + linked `<input type="number">` + preset buttons | Arrows, Home/End, typing | `aria-valuetext` e.g. "80 %, gain 8, perte 16 si faux" | None |
| **RevealPanel** | Region with `<h2>` result heading, explanation text, source list | Reveal button then focus to the heading (`tabindex="-1"`) | Live message summarising outcome and chips | Reduced: instant; default: 200 ms fade |
| **ChipCounter** | `<output>`/text with units; visually animated number | n/a | Updates announced politely, debounced (one message per hand) | Count-up only if motion allowed |
| **PotBanner** | Text: "Mise en jeu : X jetons. Banque : Y." | n/a | Changes announced politely | None |
| **DecisionDialog** (cash out / double down) | Modal `dialog` with title, risk explanation, two buttons | Focus trapped; Esc closes the dialog **without choosing** (the decision stays pending and can be reopened) | Focus to title on open; restore on close | None |
| **ProgressBar** | `role="progressbar"` with `aria-valuenow/min/max` and text "Main 3 sur 5" | n/a | n/a | Width transition (reduced: none) |
| **Stepper** | Ordered list, `aria-current="step"` | Links/buttons | Step title announced on change | None |
| **TextEquivalent** | Native `<details>/<summary>` or a disclosure button | Enter/Space | Always provided as an adjacent, visible control "Voir la version texte" (no assistive-technology detection) | None |
| **DotGrid** | SVG `role="img"` + `aria-labelledby` → sentence; adjacent table | n/a | n/a | None (state changes are class swaps) |
| **Wheel** | SVG + table of weights; "Tourner" button | Enter/Space | Result in live region and heading | Computed result first; animate to the angle; reduced/calm: instant |
| **CardFlip** | `<button aria-pressed>` or disclosure; both faces in DOM, the hidden face `aria-hidden` | Enter/Space | Back content announced on flip | 3D flip → reduced: crossfade or instant |
| **ConceptCard** | `<article>` with heading, definition, example, source link | n/a | n/a | Hover lift only if motion allowed |
| **AtlasMap** | SVG illustration `aria-hidden` + **list of zones** as the accessible interface (headings, status text, links); optional clickable zones as buttons with labels | Tab through list | Status in text ("Verrouillé : terminez …") | None |
| **LevelRing** | Text badge "Niveau Débutant · 2/3" + visual ring | n/a | n/a | None |
| **Toast / LiveRegion** | Single global `aria-live="polite"` region; assertive used only for errors blocking progress | n/a | Never steals focus; auto-dismiss ≥ 6 s with pause on hover/focus, or persist for errors | Slide (reduced: none) |
| **Banner** (draft content / AI label / offline / storage) | `role="status"` | Dismiss button | Not repeated every route | None |
| **Switch** (settings) | Native checkbox styled as switch with visible label and state text | Space | State announced natively | Reduced: none |
| **Tooltip** | Supplementary only (never essential info) | Shown on focus and hover; Esc dismiss | `aria-describedby` | Fade (reduced: none) |

## 8. Table screen DOM outline (so nothing is left to guess)

```
<header> site header (skip link target before it)
<main id="main">
  <h1>La Table : {lesson title}  — niveau Débutant · Petite mise</h1>
  <section aria-label="Progression">
    ProgressBar "Main 3 sur 5"   PotBanner / ChipCounter (calm mode: "points")
  </section>
  <section aria-labelledby="q-title">
    <h2 id="q-title" class="visually-hidden">Question</h2>
    <fieldset>
      <legend>{question text}</legend>
      AnswerGroup (radios)
    </fieldset>
    <fieldset>
      <legend>Quelle est votre confiance ?</legend>
      ConfidenceBet (+ text of potential gain/loss)
    </fieldset>
    <button>Révéler la réponse</button>   (disabled with explanation until answer + confidence chosen)
  </section>
  <section id="result" aria-labelledby="r-title" tabindex="-1">   <!-- focus target after reveal -->
    <h2 id="r-title">Correct ! +8 jetons</h2>  or  "Incorrect. La bonne réponse était …"
    explanation, source list, AI-generated label if applicable, "Signaler une erreur"
    <button>Main suivante</button>
  </section>
  <div aria-live="polite" class="visually-hidden"> (global, in layout) </div>
</main>
<footer> disclaimer
```

Behaviours:
1. On arrival: focus the `<h1>`.
2. When the answer and confidence are set, the Reveal button becomes enabled; before that it stays focusable with `aria-disabled` and an explanatory description (so keyboard users learn why).
3. On reveal: render result, move focus to `#result` heading, send one live message.
4. "Main suivante" moves focus to the new question's legend (or the `<h1>` on a new hand with a changed heading).
5. At the end: summary heading receives focus; decision dialog opens only on user action ("Choisir : encaisser ou quitte ou double") to avoid focus theft.
6. Shortcuts (when enabled and focus is inside the Table region): `1`–`4` choose answers, `Enter` confirm/reveal, `N` next, `?` list shortcuts. WCAG 2.1.4: single-key shortcuts are active only while the Table region has focus and can be disabled in Settings.

## 9. Focus management rules (global)

| Event | Focus goes to |
|---|---|
| Route change | The page `<h1>` (programmatic focus, `tabindex="-1"`); title updated; announced politely |
| Dialog open | Dialog title (or first focusable); trap inside; Esc closes (unless the decision is pending); restore focus to the trigger on close |
| Toast | **Never** moves focus |
| Error shown after submit | The error summary heading |
| Step change in lesson | The new step heading |
| Content removed under focus | A sensible parent heading, never `<body>` |

Landmarks on every page: header (banner), nav, main (single), footer (contentinfo). A **skip link** is the first focusable element. Heading levels never skip.

## 10. Motion, sound, haptics

- **Source of truth for motion:** `useReducedMotion()` returns true when `settings.reducedMotion === "on"`, or `"auto"` and the OS prefers reduced motion, or calm mode is on. The same logic sets `data-motion` on `<html>` so CSS can respond without JavaScript.
- **Outcome before animation:** randomness and results are computed first (via the injected `Rng`, `lib/`), then animations *depict* them. A reduced-motion path simply skips the depiction. Tests can check results without animations.
- No flashing; no continuous loops; confetti/particle effects are not used.
- **Sound:** off by default. Enabling requires a user gesture (also unlocks the audio context). Short compressed sounds, one per event, max volume capped, muted when the tab is hidden. Sound is **never** the only signal. Settings has a mute toggle and a volume slider.
- No haptics.

## 11. Internationalisation and formatting

| Topic | Rule |
|---|---|
| Dictionaries | `fr.json` (default) and `en.json`, namespaced by screen; typed keys; missing English keys fall back to French |
| Content | `{ fr, en? }` fields; fallback to `fr` |
| No string concatenation | Use parameterised messages; plurals via `Intl.PluralRules` |
| Numbers | `Intl.NumberFormat` (`fr-FR`: decimal comma, narrow no-break space for thousands); percentages with a non-breaking space ("80 %") |
| Dates | `Intl.DateTimeFormat` |
| Language attributes | `lang` on `<html>`; `lang="en"` on English fragments inside French pages |
| Text expansion | Layouts tolerate +30% length |
| Direction | LTR only (no RTL in scope); logical CSS properties used so RTL could be added |
| Medical terms | Glossary links to concept cards; terms defined on first use per lesson |

## 12. Data fetching (AI client)

- A single `AiClient` adapter with: timeout via `AbortController`, `problem+json` parsing, lazy token mint and single refresh, in-flight dedupe per hand, cooldown after 429/503, and local fallback bank lookup on any failure.
- `useAi(role, params)` returns `{ status: "idle|loading|ready|fallback", text, source, cooldownUntil }`. UI uses `source` only for a subtle label.
- No global fetch library, no polling, no automatic retries (see `docs/13` §10).

## 13. Error, loading and offline UX

| State | UX |
|---|---|
| Loading content | Fixed-size skeleton, `aria-busy="true"`; no spinner-only states |
| AI pending | Base explanation already visible; subtle "Conseil en préparation…" line; replaced politely |
| AI unavailable | Pre-written text shown; optional small hint "texte pré-rédigé"; **no error dialog** |
| Offline | Banner "Hors ligne : vos leçons et Tables fonctionnent toujours" |
| Storage unavailable | Banner with explanation and Export button |
| Corrupt state repaired | One-time notice with what was reset and a link to Export |
| Route error | Error boundary with "Réessayer" and "Exporter ma progression" |
| Draft content (demo/preview) | Persistent banner "Contenu en cours de relecture" |

## 14. Browser support and progressive enhancement

- Supported: last 2 versions of Chrome, Edge, Firefox, Safari; iOS Safari 16+.
- Lesson text is server-rendered and readable without JavaScript; interactive features require JS (stated in `<noscript>`).
- Feature detection with graceful degradation for: Web Locks, BroadcastChannel, `structuredClone`, service workers, `Intl` features, `prefers-*` media queries (default to the safest behaviour when unsupported: reduced motion on).
- No reliance on hover; no drag-only interactions; no pointer-only gestures.

## 15. Code conventions

| Topic | Convention |
|---|---|
| Files | One component per file, `PascalCase`; hooks `useX`; pure logic `camelCase` modules |
| Size | Components ≲ 150 lines; extract hooks/logic otherwise |
| Props | Explicit types; no `any`; discriminated unions for variants |
| Side effects | Only in hooks/adapters; pure functions elsewhere |
| Comments | Explain **why**, not what; each non-obvious formula links to `docs/18` |
| Errors | Typed result objects at boundaries; throw only for programmer errors |
| Strings | Never hard-coded in components; use dictionaries |
| Test ids | Prefer roles/labels in tests; `data-testid` only when no accessible hook exists |
| Feature flags | Environment-driven, centralised, documented |
| Non-prod helpers | `?seed=` query (fixed RNG) and `DEMO_MODE`, disabled in production |
| Accessibility lint | `jsx-a11y` rules as errors |

## 16. Definition of done for UI work

- Matches the component contract (§7) and DOM outline where applicable
- Keyboard, screen-reader and zoom checks done (`docs/06` §test protocol)
- Reduced-motion and calm-mode paths implemented and tested
- Strings in dictionaries (FR, EN when available)
- No new third-party requests; within bundle budgets
- Unit/component tests added; axe clean
