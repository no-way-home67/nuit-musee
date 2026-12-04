// The shuttle: board it on either island and fly physically between 2046 and the museum.
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { THREE, scene, mesh, toon, glow, loadModel, fit, ease, clamp01, reducedMotion, shockwave } from './core.js';
import { rover, roverBody, roverState, input, cam, placeRover } from './rover.js';
import { addSpot, interactState } from './interact.js';
import { say, toast, save, persist, sfx, setYear, refreshHud, fade } from './ui.js';
import { PAD1, earth, SHARD_LIST, shardsLeft } from './island-earth.js';
import { ECHO, TITLES, PROMPTS } from './story.js';

export const MUSEUM = new THREE.Vector3(0, 0, -600);
export const PAD2 = new THREE.Vector3(0, 0, -520);

export const flight = { active: false, p: 0, from: null, to: null, dir: 'toMuseum' };

// ---------- Ship ----------
const ship = new THREE.Group();
scene.add(ship);
const fallback = new THREE.Group();
const hull = mesh(new THREE.CapsuleGeometry(3, 8, 6, 16), toon('#fff8ee'), { y: 4, parent: fallback });
hull.rotation.x = Math.PI / 2;
mesh(new THREE.SphereGeometry(2, 16, 12), toon('#1d1a2f'), { y: 5.4, z: -3.5, parent: fallback });
ship.add(fallback);
loadModel('/models/kit/spaceship-4.glb').then((g) => {
  const m = fit(g.scene.clone(), 13);
  m.rotation.y = Math.PI;
  ship.add(m);
  ship.remove(fallback);
}).catch(() => {});
const flames = [];
for (const s of [-1.6, 1.6]) {
  const f = mesh(new THREE.ConeGeometry(1, 5, 12, 1, true), glow('#ffb347', 1.8), { x: s, y: 1, z: 0, parent: ship, cast: false });
  f.rotation.x = Math.PI;
  f.visible = false;
  flames.push(f);
}
// Boarding ramp: glowing chevrons on the ground in front of the ship.
const ramp = new THREE.Group();
for (let i = 0; i < 3; i++) {
  const c = mesh(new THREE.RingGeometry(1.2, 1.6, 3, 1), glow('#ffd23f', 1.4), { z: 9.5 + i * 2.2, y: 0.7, parent: ramp, cast: false });
  c.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + Math.PI);
}
ship.add(ramp);

// Ground crew: one astronaut per pad waves the rover in, then idles.
const crew = [];
function crewMember(pad, x, z, rot) {
  const holder = new THREE.Group();
  holder.position.set(pad.x + x, 0.6, pad.z + z);
  holder.rotation.y = rot;
  scene.add(holder);
  loadModel('/models/kit/astronaut-2.glb').then((g) => {
    const a = SkeletonUtils.clone(g.scene);
    a.traverse((o) => { if (/pistol|gun/i.test(o.name)) o.visible = false; });
    holder.add(fit(a, 2.2, { by: 'height' }));
    const mixer = new THREE.AnimationMixer(a);
    const clip = (re) => g.animations.find((c) => re.test(c.name));
    const wave = clip(/|wave$/i), idle = clip(/|idle$/i);
    const action = mixer.clipAction(wave || idle || g.animations[0]);
    action.play();
    crew.push({ holder, mixer, wave: wave && mixer.clipAction(wave), idle: idle && mixer.clipAction(idle), waving: true });
  }).catch(() => {});
  return holder;
}
crewMember(PAD1, 9, 8, -0.6);
crewMember(PAD2, -9, 8, 0.6);
function updateCrew(dt) {
  for (const c of crew) {
    const near = c.holder.position.distanceTo(rover.position) < 40;
    // Wave while the rover approaches, idle once it is close or far away.
    const wantWave = near && c.holder.position.distanceTo(rover.position) > 12;
    if (c.wave && c.idle && wantWave !== c.waving) {
      c.waving = wantWave;
      const [from, to] = wantWave ? [c.idle, c.wave] : [c.wave, c.idle];
      to.reset().play(); from.crossFadeTo(to, 0.4, false);
    }
    c.mixer.update(dt);
    c.holder.visible = !flight.active && (c.holder.position.z < -400 || earth.shift > 0.9);
  }
}

function parkAt(pad) { ship.position.set(pad.x, 0.6, pad.z); ship.rotation.set(0, 0, 0); }
parkAt(save.phase === 'museum' ? PAD2 : PAD1);

const boardSpot = addSpot({
  get pos() { return ship.position; },
  radius: 14, meshes: [ship],
  enabled: () => !flight.active && ship.visible,
  label: () => (onMuseumSide() ? PROMPTS.boardFuture : PROMPTS.boardMuseum),
  act: () => board(),
  far: ECHO.shipFar,
});

const carried0 = () => save.shards.length === 0;
function onMuseumSide() { return ship.position.z < -400; }

function board() {
  const toMuseum = !onMuseumSide();
  if (toMuseum) {
    const carried = save.shards.length;
    if (carried === 0) say(ECHO.boardEmpty, { interrupt: true });
  }
  flight.active = true;
  flight.p = 0;
  flight.dir = toMuseum ? 'toMuseum' : 'toFuture';
  flight.from = ship.position.clone();
  flight.to = (toMuseum ? PAD2 : PAD1).clone().setY(0.6);
  interactState.blocked = true;
  input.locked = true;
  rover.visible = false;
  sfx.launch();
  if (toMuseum) say(ECHO.boardMuseum, { interrupt: !carried0() });
  else say(ECHO.boardFuture, { interrupt: true });
}

const DURATION = reducedMotion ? 3 : 14;
const tmp = new THREE.Vector3();
const lookTmp = new THREE.Vector3();
export function updateJourney(dt, t) {
  updateCrew(dt);
  ship.visible = onMuseumSide() || earth.shift > 0.9 || flight.active;
  ramp.visible = !flight.active;
  ramp.children.forEach((c, i) => (c.material.color.set('#ffd23f').multiplyScalar(1 + Math.max(0, Math.sin(t * 5 - i)) * 0.8)));

  // Carried memories orbit the rover like little moons.
  updateOrbiters(t);

  if (!flight.active) return;
  flight.p = Math.min(1, flight.p + dt / DURATION);
  const p = flight.p;
  // Takeoff (0–.2), cruise along an arc (.2–.8), landing (.8–1).
  const lift = 55;
  let y, h;
  if (p < 0.2) { const k = ease(p / 0.2); y = 0.6 + k * lift; h = 0; }
  else if (p < 0.8) { const k = (p - 0.2) / 0.6; y = lift + Math.sin(k * Math.PI) * 25; h = ease(k); }
  else { const k = ease((p - 0.8) / 0.2); y = lift * (1 - k) + 0.6; h = 1; }
  tmp.lerpVectors(flight.from, flight.to, h);
  ship.position.set(tmp.x, y, tmp.z);
  const heading = flight.to.z < flight.from.z ? 0 : Math.PI;
  ship.rotation.y = heading;
  ship.rotation.x = p > 0.2 && p < 0.8 ? -0.15 * Math.sin(((p - 0.2) / 0.6) * Math.PI) * (heading ? -1 : 1) : 0;
  flames.forEach((f) => { f.visible = true; f.scale.y = 0.8 + Math.random() * 0.5; });

  const back = heading ? -1 : 1;
  cam.override = {
    pos: lookTmp.set(ship.position.x + 26, ship.position.y + 12, ship.position.z + 30 * back).clone(),
    look: ship.position.clone(),
  };
  const toMuseum = flight.dir === 'toMuseum';
  setYear(Math.round(toMuseum ? 2046 - 20 * clamp01((p - 0.2) / 0.6) : 2026 + 20 * clamp01((p - 0.2) / 0.6)));
  if (p > 0.45 && p - dt / DURATION <= 0.45) {
    fade(null, { color: '#ffffff', max: 0.9, hold: 180 });
    toast(...(toMuseum ? TITLES.flightToMuseum : TITLES.flightToFuture));
    if (toMuseum && save.shards.length) say(ECHO.midFlight);
  }

  if (p >= 1) land();
}

function land() {
  flight.active = false;
  shockwave(ship.position, { color: '#ffd23f', radius: 22, dur: 1.1 });
  flames.forEach((f) => (f.visible = false));
  cam.override = null;
  input.locked = false;
  interactState.blocked = false;
  rover.visible = true;
  const toMuseum = flight.dir === 'toMuseum';
  // Exit the ramp facing away from the ship.
  if (toMuseum) {
    placeRover(PAD2.x, PAD2.z - 18, 0);
    save.phase = 'museum'; persist();
    toast(...TITLES.landMuseum);
    say(ECHO.landMuseum(save.shards.some((s) => !save.preserved.includes(s))), { interrupt: true });
  } else {
    placeRover(PAD1.x, PAD1.z + 20, Math.PI);
    save.phase = 'future'; persist();
    setYear(2046);
    toast(...TITLES.landFuture);
    say(ECHO.landFuture(shardsLeft()), { interrupt: true });
  }
  refreshHud();
}

// ---------- Orbiting memories ----------
const orbGeo = new THREE.OctahedronGeometry(0.35, 0);
const orbiters = new Map();
export function updateOrbiters(t) {
  const carried = save.shards.filter((s) => !save.preserved.includes(s));
  for (const slug of carried) {
    if (!orbiters.has(slug)) {
      const m = mesh(orbGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color('#9ffcff').multiplyScalar(1.5), toneMapped: false }), { cast: false });
      orbiters.set(slug, m);
    }
  }
  [...orbiters.keys()].forEach((slug, i) => {
    const m = orbiters.get(slug);
    if (!carried.includes(slug) || !rover.visible) { m.visible = false; return; }
    m.visible = true;
    const a = t * 1.4 + (i / Math.max(1, carried.length)) * Math.PI * 2;
    m.position.set(rover.position.x + Math.cos(a) * 2.6, 2.4 + Math.sin(t * 3 + i) * 0.3, rover.position.z + Math.sin(a) * 2.6);
    m.rotation.y = t * 3;
  });
}
export function orbiterPosition(slug) { return orbiters.get(slug)?.position.clone(); }
export function dropOrbiter(slug) { const m = orbiters.get(slug); if (m) { scene.remove(m); orbiters.delete(slug); } }
export { SHARD_LIST };
export const shipPosition = () => ship.position;
