# 06 — Accessibility

Accessibility and ergonomics are the **theme of the challenge**. They are a hard requirement for every component, not a final polish pass.

**Target:** WCAG 2.2 level AA; keep the French RGAA in mind (the jury is French).

## Casino-specific risks and our answer

| Casino element | Risk | Our approach |
|---|---|---|
| Spinning wheel (Lucky Review) | Motion discomfort; screen readers miss the result | `prefers-reduced-motion` → instant pick; result in text and live region; weights shown as a table |
| Card flip | Mouse-only; vestibular triggers | Cards are `<button>`s; Enter/Space flips; reduced-motion = fade or instant |
| Win/lose colours | Colour-blind users miss it | Icon + text + colour; never colour alone |
| Jackpot / win effects | Flashing | None above 3 flashes/second; default to subtle effects |
| Sounds | Annoying, inaccessible | Off by default, mute toggle, never the only signal, no autoplay |
| Timers | Motor/cognitive barriers | **No timers** by default |
| Pressure nudges | Harmful for vulnerable users | None; calm mode removes casino styling |
| Dot grid (Population Deck) | Invisible to screen readers | Text sentence + data table equivalent |
| Slider bet | Hard for some users | Also allow typed input and preset buttons; show values as text |

## Global requirements

### Perceivable
- [ ] Text contrast ≥ 4.5:1 (3:1 for large text and UI components) in **both light and dark** themes
- [ ] Information never conveyed by colour alone
- [ ] Alt text for meaningful images; decorative images `alt=""`
- [ ] Every diagram/interactive has a **text equivalent**
- [ ] Text resizes to 200% without loss; layout reflows at 320 px width
- [ ] No text in images
- [ ] Optional dyslexia-friendly font, adjustable text size and line spacing
- [ ] `lang="fr"` on the document (and `lang` on any English snippets)

### Operable
- [ ] **Everything works with the keyboard alone**; no keyboard traps
- [ ] Visible focus indicator (≥ 3:1 contrast), logical focus order
- [ ] Skip link to main content
- [ ] Touch targets ≥ 44×44 px (WCAG 2.2 minimum is 24×24)
- [ ] No time limits; no auto-advancing content
- [ ] Motion and animation honour `prefers-reduced-motion`
- [ ] No flashing more than 3 times per second
- [ ] Keyboard shortcuts can be turned off and don't clash with assistive tech
- [ ] Drag-and-drop interactions have a non-drag alternative (WCAG 2.2: dragging movements)

### Understandable
- [ ] Plain language at Easy level; glossary links for terms
- [ ] Reading-level toggle (plain/standard)
- [ ] Consistent navigation and component behaviour
- [ ] Clear errors and instructions; labels on every input
- [ ] Results and state changes explained in words

### Robust
- [ ] Semantic HTML first; ARIA only where needed
- [ ] Results announced with `aria-live="polite"` (not assertive)
- [ ] Focus management on route change and after "Reveal" (move focus to the result heading)
- [ ] Works with NVDA/VoiceOver on the core flow
- [ ] Forms use native controls (radio groups, buttons)

## Component notes

### Confidence bet
- Radio group for answers, then a labelled control for confidence.
- Slider: native `<input type="range">` with `aria-valuetext` ("80 %, gain 8, perte 16 si faux"), plus preset buttons.
- Show gain/loss numbers in text near the control.

### Reveal / result
- Button "Révéler la réponse". After activation, focus moves to the result heading.
- Live region message: "Correct. Vous gagnez 8 jetons." / "Incorrect. La bonne réponse était : … Vous perdez 4 jetons."

### Journey map
- Primary navigation is a **list view** with proper headings and status text; the atlas is an enhancement (SVG with `role="img"` + the list as its text equivalent, or interactive with buttons and `aria-label`).
- Locked states have text, not just dimming.

### Concept cards and card flip
- `<button aria-pressed>` or a disclosure; the back content is in the DOM and exposed correctly.
- Collection grid is a list with headings; filter controls are labelled.

### Population Deck
- Visual: dot grid (shapes + colours).
- Text: "Sur 1 000 personnes : 10 sont malades, 9 de ces 10 ont un test positif ; 990 sont en bonne santé, environ 89 ont un test positif à tort."
- Table: rows sick/healthy, columns positive/negative.

### Lucky Review wheel
- Reduced motion or screen reader: no animation, instant result.
- Table listing topics and their weights.

### Calm mode
- One setting that: disables animations, hides casino imagery and sounds, renames chips to points, simplifies the Table to a standard quiz. Persist in localStorage; also respect `prefers-reduced-motion` as the default.

## Settings screen (accessibility)

- Calm mode
- Reduced motion (auto/on/off)
- Text size (S/M/L/XL) and spacing
- Dyslexia-friendly font
- High-contrast theme / dark mode
- Sound (off by default) and volume
- Keyboard shortcuts on/off
- Reading level default
- Language (FR/EN)

## Test protocol (run before the demo)

1. **Keyboard only:** complete onboarding → lesson → table → cash out, without a mouse.
2. **Screen reader (NVDA on Windows or VoiceOver):** open the map, read a lesson, answer a hand, hear the result.
3. **Zoom to 200% and 400% / 320 px width:** no horizontal scroll, nothing overlapping.
4. **Reduced motion:** enable OS setting; confirm wheel and card flip are instant.
5. **Colour:** use a grayscale filter or colour-blindness simulator; check results still readable.
6. **Automated:** run axe (browser extension or `@axe-core/playwright`) and Lighthouse accessibility; fix all serious/critical.
7. **Contrast:** check key pairs in both themes.
8. **Real user (if possible):** ask one person unfamiliar with the app to try the Table.

Record the results (and screenshots) in the README under "Accessibility".

## Definition of done for any UI work

- Keyboard reachable and operable
- Visible focus
- Text equivalent for any visual
- Passes axe with no serious issues
- Works at 320 px and 200% zoom
- Respects reduced motion and calm mode
