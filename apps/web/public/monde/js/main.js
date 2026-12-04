// Boot: one renderer, one physics world, one loop. Everything else is environments reacting to the rover.
import { THREE, renderer, scene, camera, world, clock, syncProps, props, resetProp, applyEnv, ENV, followSun, loadFont, loadModel, onLoadingChange, canvas, render, updateFx, reducedMotion } from './core.js';
import { setGrassMask, updateGrass, followWater } from './nature.js';
import { rover, roverBody, roverState, updateRover, updateEcho, updateCamera, snapCamera, placeRover, echoState, cam, input } from './rover.js';
import { updateInteractions } from './interact.js';
import { deepLink } from './ui.js';
import { save, refreshHud, setYear, tickEcho, echoUi, engineHum, loader, loaderDone, loaderError, say, sfx, anyDialogOpen, closeDialogs } from './ui.js';
import { ISLAND1, START, updateEarth, earth, buildLetters, shardsLeft } from './island-earth.js';
import { ECHO } from './story.js';
import { flight, updateJourney, PAD2, MUSEUM } from './journey.js';
import { ISLAND2, updateMuseum, onMuseumIsland, returnToHall, preloadMuseum, isInspecting, focusOn } from './museum.js';
import { updateProjects, isProjectOpen } from './projects.js';
import { updateGuide } from './guide.js';

setGrassMask();

window.__worldBooted = true;

// ---------- Spawn according to saved progress ----------
if (save.phase === 'museum') {
  placeRover(PAD2.x, PAD2.z - 18, 0);
  setYear(2026);
} else {
  placeRover(START.x, START.z, 0);
  setYear(save.phase === 'future' ? 2046 : 2026);
}
const linked = deepLink && focusOn(deepLink.kind, deepLink.slug);
echoState.awake = save.phase !== 'earth';
snapCamera();
refreshHud();

// ---------- Keys that aren't driving ----------
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input,textarea,button,a') && e.key !== 'Escape') return;
  if (e.code === 'KeyH') returnToHall();
  if (e.code === 'KeyR' && !flight.active && !isInspecting() && !isProjectOpen()) {
    roverBody.velocity.setZero();
    roverBody.position.y = 1.05;
    // Also tidy the toys nearby, in case they got stuck around the rover.
    for (const p of props) if (p.body.position.distanceTo(roverBody.position) < 12) resetProp(p);
  }
  if (e.key === 'Escape' && anyDialogOpen()) closeDialogs();
});
const hallBtn = document.getElementById('btn-hall');
hallBtn.addEventListener('click', returnToHall);

// ---------- Keep the rover on its island (soft rim) ----------
function keepOnIsland(body, island, margin = 3) {
  const dx = body.position.x - island.x, dz = body.position.z - island.z;
  const d = Math.hypot(dx, dz), max = island.r - margin;
  if (d > max) {
    const nx = dx / d, nz = dz / d;
    body.position.x = island.x + nx * max;
    body.position.z = island.z + nz * max;
    const vn = body.velocity.x * nx + body.velocity.z * nz;
    if (vn > 0) { body.velocity.x -= nx * vn * 1.6; body.velocity.z -= nz * vn * 1.6; }
    return true;
  }
  return false;
}
let rimWarned = 0;
let introAz = 0;

// ---------- Environment blending ----------
function env(t) {
  if (flight.active) {
    const toMuseum = flight.dir === 'toMuseum';
    const from = toMuseum ? ENV.future : ENV.museum, to = toMuseum ? ENV.museum : ENV.future;
    const p = flight.p;
    if (p < 0.5) applyEnv(from, ENV.space, Math.min(1, p / 0.35), t);
    else applyEnv(ENV.space, to, Math.min(1, (p - 0.5) / 0.4), t);
  } else if (onMuseumIsland()) applyEnv(ENV.museum, ENV.museum, 0, t);
  else applyEnv(ENV.earth, ENV.future, earth.shift, t);
}

// ---------- Loop ----------
let acc = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 1 / 20);
  const t = clock.elapsedTime;

  updateRover(dt, t);
  acc += dt;
  while (acc >= 1 / 60) { world.step(1 / 60); acc -= 1 / 60; }
  acc = Math.min(acc, 1 / 60);
  if (!flight.active) {
    const island = roverBody.position.z < -400 ? ISLAND2 : ISLAND1;
    if (keepOnIsland(roverBody, island) && t - rimWarned > 20) { rimWarned = t; say(ECHO.rim); sfx.bump(); }
  }
  for (const p of props) keepOnIsland(p.body, p.body.position.z < -400 ? ISLAND2 : ISLAND1, 1);
  syncProps();

  updateEarth(dt, t);
  updateJourney(dt, t);
  updateMuseum(dt, t);
  updateProjects(t);
  updateGuide(dt, t);
  updateFx(dt);
  // The opening shot also swings round to the usual angle.
  if (introAz > 0) { const s = Math.min(introAz, dt * 0.5 * (0.2 + introAz * 2)); cam.azimuth -= s; introAz -= s; }
  updateEcho(dt, t);
  echoState.talking = echoUi.talking;
  tickEcho(dt);
  if (!flight.active) updateInteractions();
  engineHum(input.locked ? 0 : roverState.speed);

  hallBtn.hidden = !onMuseumIsland() || flight.active;
  env(t);
  followSun(flight.active ? camera.position : rover.position);
  updateCamera(dt);
  const onM = onMuseumIsland();
  updateGrass(cam.target, rover.position, camera.position, { height: onM ? 0.6 : 0.78 - earth.shift * 0.28 });
  followWater(camera.position);
  render();
  requestAnimationFrame(frame);
}

// ---------- Boot sequence: only what the first island needs, the rest streams in ----------
(async () => {
  try {
    loader(0.2, 'Le rover chauffe…');
    await loadFont();
    loader(0.5, 'Le parc pousse…');
    buildLetters();
    const firstModels = save.phase === 'museum' ? [] : ['/models/world-ai-device.glb'];
    await Promise.race([Promise.allSettled(firstModels.map(loadModel)), new Promise((r) => setTimeout(r, 6000))]);
    loader(1, 'Prêt');
    if (!reducedMotion) { cam.intro = 1; cam.azimuth += 0.5; introAz = 0.5; snapCamera(); }
    requestAnimationFrame(frame);
    setTimeout(loaderDone, 250);
    canvas.focus({ preventScroll: true });
    if (save.phase === 'museum') preloadMuseum();
    // Greeting depends on where the visitor resumes.
    setTimeout(() => {
      if (save.phase === 'earth') {
        if (!save.said.includes('device-near')) {
          // ECHO is still asleep: the device just pulses. Nothing is explained yet.
        }
      } else if (save.phase === 'future') say(ECHO.resumeFuture(shardsLeft()));
      else if (!linked) say(ECHO.resumeMuseum);
    }, 1200);
  } catch (err) {
    console.error(err);
    loaderError('Le monde n’a pas pu se charger.');
  }
})();

// Stream in the museum during the flight so it is ready on landing.
let museumQueued = false;
onLoadingChange(() => {});
setInterval(() => {
  if (!museumQueued && (flight.active && flight.dir === 'toMuseum')) { museumQueued = true; preloadMuseum(); }
}, 500);

void THREE; void rover; void cam; void MUSEUM;
