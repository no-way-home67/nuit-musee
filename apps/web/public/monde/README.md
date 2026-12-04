# Le Monde — the 3D world at `/monde`

An explorable Three.js world. The visitor drives a rover through 2026, wakes ECHO, saves six fading
memories in 2046, flies a shuttle back to 2026 and lands at the Museum of humanity's achievements.
The museum has six wings, 25 exhibits, the Discovery Wheel (Casino challenge) and one board per team project.

It is plain static files served by Next from `apps/web/public`. There is no build step, no npm
dependency and no bundler: `index.html` loads Three.js 0.170 and cannon-es 0.20 from jsDelivr through an importmap.

## Run it

```powershell
cd apps/web
npm run dev
```

Open <http://localhost:3000/monde/>. Any static server pointed at `apps/web/public` works too.

- **Reset progress:** `?` → *Recommencer l'aventure*, or clear `monde-progress-v1` in localStorage.
- **Skip ahead while testing:** in the browser console, set
  `localStorage['monde-progress-v1'] = JSON.stringify({ phase: 'museum' })` and reload.
  `phase` is `earth` (2026 park), `future` (2046) or `museum`.

## Links between the site and the world

**Site → world.** Both links below skip the story and go straight to the museum.

- `/monde/?to=room:<slug>` drops the rover at a wing's doorway.
- `/monde/?to=exhibit:<slug>` drops it in front of that pedestal and lights its beacon.

`deepLink` in `ui.js` reads the parameter before the islands load, then removes it from the URL.
`focusOn()` in `museum.js` places the rover. Room and exhibit pages build these links with
`worldLink` from `apps/web/src/lib/challenges.ts`.

**World → site.**

| In the world | Opens |
|---|---|
| Inspect panel of an exhibit | `/exhibits/<slug>` |
| Hall kiosks FRISE, VISITES, DÉFIS | `/timeline`, `/tours`, `/defis` |
| Empty pedestal | `/proposer` |
| Casino board (hall) | `/casino` |
| Cyber Escape board and red door (Archives wing) | `/archives/escape` |
| Decathlon board (Sport wing) | `/sport` |
| MCP board (IA wing) | `/defis/ia-qua-demander` |
| Museum board (by the landing pad), *Version texte* button | `/` |

Challenge routes are listed twice: `CHALLENGES` in `apps/web/src/lib/challenges.ts` and `PROJECTS` in
`js/projects.js`. Keep both in step.

## The story, and where its words live

**All visible text lives in [`js/story.js`](js/story.js):**

- `ECHO`: everything ECHO says.
- `CHAPTERS`: the six objective-pill goals.
- `TITLES`: the big centred titles.
- `PROMPTS`: the labels next to the E key.

Change the story there; no other file needs touching. Exhibit titles, years and summaries come from
the site's `content/*.json` (see *Data* below).

| # | Chapter | Where | Goal | Moves on when |
|---|---------|-------|------|---------------|
| 1 | Le parc · 2026 | island 1 | Reach and touch the blinking terminal | `wakeDevice()` finishes the time shift |
| 2 | La ville · 2046 | island 1 | Drive over 6 memory shards (one hidden, no light column) | all 6 taken |
| 3 | Le départ | island 1 | Board the shuttle | `board()` → 14 s flight |
| 4 | Le musée · 2026 | island 2 | Drive into the hall: shards fly to their pedestals | nothing left to deposit |
| 5 | Les ailes | island 2 | Inspect exhibits (n/25) | all 25 seen |
| 6 | L'archive est complète | island 2 | Propose the next achievement (`/proposer`) | — |

[`js/guide.js`](js/guide.js) works out the chapter from saved progress every frame. It shows it in
the top pill and points the yellow ground arrow at the next target, so there is no quest state to keep in sync.

## Files

| File | What it owns |
|------|--------------|
| `index.html`, `style.css` | Canvas plus the HTML overlays: HUD, objective pill, ECHO bubble, prompt, inspect panel, quiz card, dialogs, touch controls |
| `js/main.js` | Boot, spawn by saved phase, the frame loop, environment blending, island rims |
| `js/core.js` | Renderer, painted material (`toon`/`glow`), sky, fog, post-processing, physics helpers, model loading (`loadModel`, `fit`), shockwaves |
| `js/nature.js` | Islands, sea, wind-blown grass, foliage trees |
| `js/rover.js` | Space Kit rover, driving, keyboard/touch input, camera (follow, intro shot, overrides), ECHO orb |
| `js/interact.js` | Proximity spots (E / Enter / tap / click), enter/exit zones, raycast picking |
| `js/island-earth.js` | Chapters 1–3: park, terminal, time shift, 2046 towers and Space Kit outskirts, memory shards, launch pad |
| `js/journey.js` | Shuttle, ground crew, flight between islands, carried shards orbiting the rover |
| `js/museum.js` | Chapters 4–6: hall, Discovery Wheel and quiz, wings, pedestals, inspect mode, memory deposit, return to hall |
| `js/exhibit-models.js` | Exhibits modelled in code (`BUILDERS`, one function per slug) |
| `js/projects.js` | One painted board per team project (`PROJECTS`) |
| `js/guide.js` | Objective pill and ground arrow |
| `js/story.js` | Every visible sentence |
| `js/ui.js` | Saved progress, ECHO typewriter, prompt, peek, inspect panel, quiz card, cards dialog, fade, synth sound |
| `js/data.js` | Generated copy of `content/rooms.json` and `content/exhibits.json` |

## Common changes

**Add or edit an exhibit.** Edit `content/exhibits.json` (the site and the world share it). Then
run `node monde/dev/build-data.mjs` from `apps/web/public`. The exhibit appears on a pedestal in its
room's wing, sorted by year. For its 3D object:

- *A downloaded model:* save it as `apps/web/public/models/<slug>.glb`. Add it to `SKETCHFAB` in
  `dev/build-credits.mjs` and run that script.
- *A model built in code:* add a function to `js/exhibit-models.js` returning `{ obj, update(t, dt) }`.
  Register it in `BUILDERS` under the slug. Keep the object about 3 units tall, standing on y = 0.
- *Neither:* the pedestal shows a wireframe hologram.

**Add a project board.** Add an entry to `PROJECTS` in `js/projects.js` with these fields:

- `id`, `title`, `tag`, `color`
- `lines`: three short lines painted on the board
- `story`: the side-panel text
- `link`: `{ href, label }`, or `null`
- `place()`: returns `{ pos, face }`
- `echo`: the line ECHO says the first time

`wingSpot(slug, side)` places a board inside a wing.

**Change a line of dialogue.** Edit `js/story.js`.

- A string is one bubble.
- An array is several bubbles in a row.
- Functions build lines from live numbers.

**Swap a world model.** All models go through `loadModel(url)`, which queues, caches and repaints
them in the world's style. Then `fit(obj, size, { by: 'max' | 'height' })` scales the object and
puts it on the ground. Kit models live in `/models/kit/`.

## Models and credits

- `/models/*.glb` are from Sketchfab (CC Attribution or Free Standard).
- `/models/kit/*.glb` are from Quaternius's *Ultimate Space Kit* (CC0).
- 10 exhibits are built in code.

`dev/build-credits.mjs` regenerates `/models/CREDITS.json` and `credits.html`; re-run it whenever a
model changes. The in-world plaque next to the wheel opens `credits.html`.

**Dev gallery:** [`/monde/dev/models.html`](dev/models.html) renders every credited model under one
light, with its file size and triangle count. Filter it with `?only=kit/rover-1,james-webb`.

## Look and feel

- **Painted shading.** `toon(color)` patches a Lambert material: soft terminator, shadows tinted
  toward `ENV.*.shadow`, a ground bounce and no tone mapping. Use it for everything solid and `glow()`
  for lights.
- **Environments.** `ENV.earth`, `ENV.future`, `ENV.space` and `ENV.museum` in `core.js` set sky,
  fog, light and ground colours. `main.js` blends them by `earth.shift` and flight progress.
- **Transitions.**
  - `shockwave(pos, opts)`: expanding ring.
  - `fade(fn, opts)`: covers the screen, runs `fn`, uncovers.
  - `cam.override = { pos, look }`: cinematic shot.
  - `cam.intro = 1`: opening dolly.
- **Reduced motion.** `prefers-reduced-motion` shortens the time shift and the flight, removes
  the shockwaves and the intro shot, and disables CSS animation.

## Debugging

- Shader errors: in the console, `(await import('/monde/js/core.js')).renderer.info.programs.filter(p => !p.diagnostics?.runnable)`.
  GLSL reserves words like `cast` and `half`: do not use them as variable names in patched shaders.
- Move the rover anywhere: `const R = await import('/monde/js/rover.js'); R.placeRover(x, z, yaw); R.snapCamera();`
  Island 1 is centred on (0, -60), the museum on (0, -600).
- Timers run on the frame clock, capped at 1/20 s per frame, so a background tab plays in slow motion.
