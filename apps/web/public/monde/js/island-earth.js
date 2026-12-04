// Island 1: a calm 2026 park that turns into 2046 when the visitor wakes the strange device.
import { shockwave } from './core.js';
import { fade } from './ui.js';
import { THREE, CANNON, scene, mesh, toon, glow, rbox, floorText, staticBox, staticCylinder, addProp, physicsWord, loadModel, fit, envState, ease, clamp01, rand, reducedMotion } from './core.js';
import { makeIsland, forest, grassMask } from './nature.js';
import { rover, echoOrb, echoState, roverState } from './rover.js';
import { addSpot, addZone, interactState } from './interact.js';
import { say, toast, save, persist, addChips, refreshHud, sfx, setYear, EXHIBITS } from './ui.js';
import { ECHO, TITLES, PROMPTS } from './story.js';

export const ISLAND1 = { x: 0, z: -60, r: 125 };
export const DEVICE = new THREE.Vector3(0, 0, -12);
export const PAD1 = new THREE.Vector3(0, 0, -150);
export const START = new THREE.Vector3(0, 0, 32);

const state = { shift: save.phase === 'earth' ? 0 : 1, shifting: false };
export const earth = state;

// ---------- Ground ----------
const island = makeIsland({ x: ISLAND1.x, z: ISLAND1.z, r: ISLAND1.r, color: '#a8c94c' });
const groundMat = island.material;

// Paths: soft paved slabs from the start to the device, then on to the pad.
const pathMat = toon('#f6d9a8', { unique: true });
function path(x1, z1, x2, z2, w = 7) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const p = mesh(new THREE.PlaneGeometry(w, len), pathMat, { x: (x1 + x2) / 2, y: 0.02, z: (z1 + z2) / 2, cast: false });
  p.rotation.set(-Math.PI / 2, 0, Math.atan2(x2 - x1, z2 - z1));
  grassMask.segs.push([x1, z1, x2, z2, w / 2 + 0.3]);
  return p;
}
path(0, 44, 0, -4);
const dot = (x, z, r = 3.5) => { const d = mesh(new THREE.CircleGeometry(r, 64), pathMat, { x, y: 0.021, z, cast: false }); d.rotation.x = -Math.PI / 2; grassMask.holes.push([x, z, r + 0.3]); };
dot(0, 44); dot(DEVICE.x, DEVICE.z, 9);

// Road markings that teach the controls without a tutorial screen.
floorText('↑', { x: 0, z: 22, size: 5, color: '#ffffff' });
floorText('Z Q S D  ·  flèches', { x: 0, z: 40, size: 1.6, color: '#5f7d48', opacity: 0.85 });
floorText('Maj = turbo', { x: 0, z: 14, size: 1.1, color: '#5f7d48', opacity: 0.7 });

// ---------- Nature (procedural toy trees, flowers, rocks) ----------
const r = rand(7);
const trees = [];
for (let i = 0; i < 260 && trees.length < 78; i++) {
  const a = r() * Math.PI * 2, d = 22 + r() * (ISLAND1.r - 32);
  const x = ISLAND1.x + Math.cos(a) * d, z = ISLAND1.z + Math.sin(a) * d;
  if (Math.abs(x) < 10 && z > -165 && z < 52) continue;               // keep roads clear
  if (Math.hypot(x - DEVICE.x, z - DEVICE.z) < 17) continue;
  if (Math.hypot(x - PAD1.x, z - PAD1.z) < 24) continue;
  if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 6)) continue;
  trees.push({ x, z, s: 0.85 + r() * 0.55 });
}
// Clumps near the start so the first view is framed by foliage.
trees.push({ x: -17, z: 42, s: 1.1 }, { x: 15, z: 50, s: 1.25 }, { x: -24, z: 20, s: 0.95 }, { x: 26, z: 4, s: 1.05 });
const LEAF_DAY = ['#b8c23a', '#d8cd45', '#97b938'], LEAF_2046 = ['#3de0d0', '#ff6ad5', '#8f7bff'];
const nature = forest(trees, { colors: LEAF_DAY });

// Flowers: little dots of colour in the grass.
const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 10, 8), toon('#ffffff'), 320);
const fm = new THREE.Matrix4();
const fColor = new THREE.Color();
const FLOWER = ['#ff8fb1', '#ffe066', '#ffffff', '#c9a8ff'];
for (let i = 0; i < 320; i++) {
  const a = r() * Math.PI * 2, d = 10 + r() * (ISLAND1.r - 16);
  const x = ISLAND1.x + Math.cos(a) * d, z = ISLAND1.z + Math.sin(a) * d;
  fm.makeTranslation(x, Math.abs(x) < 5 && z > -165 && z < 48 ? -5 : 0.45, z);
  flowers.setMatrixAt(i, fm);
  flowers.setColorAt(i, fColor.set(FLOWER[i % 4]));
}
flowers.castShadow = true;
scene.add(flowers);

// A few knockable crates for the "toy" feeling.
for (const [x, z] of [[-14, 30], [16, 18], [-20, -2], [22, -30]]) {
  const m = mesh(rbox(1.6, 1.6, 1.6, 0.25), toon('#ffb84d'), {});
  addProp(m, new CANNON.Body({ mass: 0.6, shape: new CANNON.Box(new CANNON.Vec3(0.8, 0.8, 0.8)), position: new CANNON.Vec3(x, 0.8, z) }));
}
// Bowling-pin cones near the start: invitation to play.
for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) {
  const x = 18 + (i - row / 2) * 1.6, z = 34 - row * 1.5;
  const m = mesh(new THREE.CylinderGeometry(0.25, 0.55, 2, 10), toon('#fff8ee'));
  mesh(new THREE.TorusGeometry(0.42, 0.1, 6, 14), toon('#ff3d6e'), { y: 0.3, parent: m }).rotation.x = Math.PI / 2;
  addProp(m, new CANNON.Body({ mass: 0.25, shape: new CANNON.Cylinder(0.25, 0.55, 2, 8), position: new CANNON.Vec3(x, 1, z) }));
}

// ---------- The strange device (AI terminal) ----------
const device = new THREE.Group();
device.position.copy(DEVICE);
scene.add(device);
const plinth = mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.8, 32), toon('#e8dcc6'), { y: 0.4, parent: device });
staticCylinder(DEVICE.x, DEVICE.z, 3.3, 3);
const pulse = mesh(new THREE.RingGeometry(4, 4.4, 48), glow('#3de0d0', 1.4), { y: 0.05, parent: device, cast: false });
pulse.rotation.x = -Math.PI / 2;
pulse.material.transparent = true;
const placeholder = mesh(rbox(1.6, 3.4, 1, 0.3), toon('#2c2a46'), { y: 2.5, parent: device });
loadModel('/models/world-ai-device.glb').then((g) => {
  const m = fit(g.scene.clone(), 4.2, { by: 'height' });
  m.position.y = 0.8;
  device.add(m);
  device.remove(placeholder);
}).catch(() => {});
echoState.home.set(DEVICE.x, 6.2, DEVICE.z);
echoOrb.position.copy(echoState.home);

addSpot({
  pos: DEVICE, radius: 9, meshes: [device],
  label: () => (state.shift === 0 ? PROMPTS.deviceTouch : PROMPTS.deviceTalk),
  act: () => (state.shift === 0 ? wakeDevice() : say(ECHO.hint(shardsLeft()), { interrupt: true })),
});

export const deviceZone = { inside: false };
addZone({
  pos: DEVICE, radius: 22,
  enter: () => { deviceZone.inside = true; if (state.shift === 0) say(ECHO.deviceNear, { once: 'device-near' }); },
  exit: () => { deviceZone.inside = false; },
});

function wakeDevice() {
  if (state.shifting) return;
  state.shifting = true;
  interactState.blocked = true;
  echoState.awake = true;
  sfx.warp();
  say(ECHO.wake, { interrupt: true });
  // Time ripples outward; the island transforms over a few seconds.
  shockwave(DEVICE, { color: '#3de0d0', radius: 40, dur: 1.4 });
  setTimeout(() => shockwave(DEVICE, { color: '#ff6ad5', radius: 150, dur: 4.8 }), 500);
  setTimeout(() => shockwave(DEVICE, { color: '#3de0d0', radius: 150, dur: 4.8 }), 1100);
  const t0 = performance.now();
  const dur = reducedMotion ? 200 : 5200;
  const step = () => {
    const k = clamp01((performance.now() - t0) / dur);
    state.shift = ease(k);
    setYear(Math.round(2026 + 20 * state.shift));
    if (k < 1) requestAnimationFrame(step);
    else {
      state.shifting = false;
      interactState.blocked = false;
      save.phase = 'future'; persist();
      fade(null, { color: '#ffffff', max: 0.75, hold: 60 });
      toast(...TITLES.shift);
      for (const p of year2026) p.body.applyImpulse(new CANNON.Vec3((Math.random() - 0.5) * 6, 9, (Math.random() - 0.5) * 6));
      setTimeout(() => dropYear2046(), 700);
      say(ECHO.afterShift);
    }
  };
  requestAnimationFrame(step);
}

// ---------- 2046: towers rise out of the park ----------
const city = new THREE.Group();
scene.add(city);
const towers = [];
const towerColors = ['#5b4bb7', '#7b5cd6', '#3d3a8f', '#ff6ad5', '#2fd3c4'];
const rc = rand(21);
for (let i = 0; i < 46; i++) {
  const a = rc() * Math.PI * 2, d = 32 + rc() * (ISLAND1.r - 42);
  const x = ISLAND1.x + Math.cos(a) * d, z = ISLAND1.z + Math.sin(a) * d;
  if (Math.abs(x) < 12 && z > -165 && z < 50) continue;
  if (Math.hypot(x - PAD1.x, z - PAD1.z) < 24 || Math.hypot(x - DEVICE.x, z - DEVICE.z) < 20) continue;
  if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 5)) continue;
  const w = 3 + rc() * 4, h = 8 + rc() * 26;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const c = towerColors[Math.floor(rc() * towerColors.length)];
  mesh(rbox(w, h, w, 0.6), toon(c), { y: h / 2, parent: g });
  // Window bands that glow at night.
  for (let y = 3; y < h - 1; y += 3.2) mesh(rbox(w + 0.1, 0.35, w + 0.1, 0.12), glow(rc() > 0.5 ? '#3de0d0' : '#ffd1f0', 1.1), { y, parent: g, cast: false });
  mesh(new THREE.CylinderGeometry(0.15, 0.15, 3, 5), toon('#1d1a2f'), { y: h + 1.5, parent: g });
  g.userData = { h, delay: rc() * 0.5, body: null, x, z, w };
  g.visible = false;
  city.add(g);
  towers.push(g);
}
// Hover lanes: glowing rings floating along the main road.
const lanes = [];
for (let z = 30; z > -140; z -= 14) {
  const ring = mesh(new THREE.TorusGeometry(5.5, 0.18, 6, 40), glow('#ff6ad5', 1.2), { x: 0, y: 6, z, cast: false });
  ring.visible = false;
  lanes.push(ring);
}
// 2046 outskirts: Space Kit habitats ring the island and alien trees sprout in the park.
const outskirts = [];
const ro = rand(33);
const HABITATS = [['building-l-1', 15], ['house-cylinder-1', 10], ['house-long-1', 12], ['geodesic-dome-1', 12], ['base-large-1', 14]];
const ALIEN_TREES = [['tree-spiral-1', 7], ['tree-floating-1', 8], ['tree-light-1', 6.5], ['tree-blob-1', 6]];
const clearOf = (x, z, gap) =>
  !(Math.abs(x) < 14 && z > -165 && z < 52) &&
  Math.hypot(x - PAD1.x, z - PAD1.z) > 28 && Math.hypot(x - DEVICE.x, z - DEVICE.z) > 22 && Math.hypot(x - START.x, z - START.z) > 24 &&
  !towers.some((g) => Math.hypot(g.userData.x - x, g.userData.z - z) < g.userData.w + gap) &&
  !outskirts.some((o) => Math.hypot(o.x - x, o.z - z) < o.size * 0.55 + gap);
for (let i = 0, n = 0; i < 200 && n < 16; i++) {
  const a = ro() * Math.PI * 2, d = 96 + ro() * 14;
  const x = ISLAND1.x + Math.cos(a) * d, z = ISLAND1.z + Math.sin(a) * d;
  const [name, size] = HABITATS[n % HABITATS.length];
  if (!clearOf(x, z, size * 0.6)) continue;
  // Face the island centre so the doors look inward.
  outskirts.push({ url: name, x, z, size, rot: Math.atan2(ISLAND1.x - x, ISLAND1.z - z), delay: 0.2 + ro() * 0.4, collide: size * 0.38 });
  n++;
}
for (let i = 0, n = 0; i < 300 && n < 26; i++) {
  const a = ro() * Math.PI * 2, d = 24 + ro() * 66;
  const x = ISLAND1.x + Math.cos(a) * d, z = ISLAND1.z + Math.sin(a) * d;
  if (!clearOf(x, z, 4) || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 5)) continue;
  const [name, size] = ALIEN_TREES[n % ALIEN_TREES.length];
  outskirts.push({ url: name, x, z, size: size * (0.8 + ro() * 0.5), rot: ro() * Math.PI * 2, delay: ro() * 0.5, collide: 0.7 });
  n++;
}
let outskirtsLoaded = false;
function ensureOutskirts() {
  if (outskirtsLoaded) return;
  outskirtsLoaded = true;
  for (const o of outskirts) {
    o.group = new THREE.Group();
    o.group.position.set(o.x, 0, o.z);
    o.group.rotation.y = o.rot;
    o.group.scale.setScalar(0.001);
    scene.add(o.group);
    loadModel(`/models/kit/${o.url}.glb`).then((g) => o.group.add(fit(g.scene.clone(), o.size, { by: o.url.startsWith('tree') ? 'height' : 'max' }))).catch(() => {});
  }
}
// Floor text that only appears in 2046.
const futureSigns = [
  floorText('PORT SPATIAL ↑', { x: 0, z: -60, size: 2.4, color: '#3de0d0' }),
  floorText('2046', { x: -10, z: 4, rot: 0.3, size: 3, color: '#ff6ad5' }),
];
futureSigns.forEach((s) => (s.visible = false));

// Big knockable year letters: 2026 explodes into the sky, 2046 rains down.
let year2026 = [];
const year2046 = [];
export function buildLetters() {
  if (state.shift === 0) year2026 = physicsWord('2026', { x: -14, z: 10, size: 3.2, color: '#ff7a45', rot: 0.25 });
  else dropYear2046(true);
}
function dropYear2046(instant) {
  if (year2046.length) return;
  for (const p of year2026) { scene.remove(p.obj); }
  year2046.push(...physicsWord('2046', { x: -14, z: 10, size: 3.2, color: '#ff6ad5', rot: 0.25 }));
  if (!instant) for (const p of year2046) p.body.position.y += 16 + Math.random() * 6;
}

// ---------- Memory shards (fading memories) ----------
const SHARDS = [
  { slug: 'smartphone-tactile', x: 30, z: -40, hint: 'Un téléphone… sans aucune touche ?' },
  { slug: 'crispr-cas9', x: -34, z: -70, hint: 'Des ciseaux… pour couper l’ADN ?' },
  { slug: 'atterrissage-fusee', x: 20, z: -110, hint: 'Une fusée qui revient se poser debout.' },
  { slug: 'chaussures-plaque-carbone', x: -46, z: -22, hint: 'Une chaussure qui rebondit comme un ressort.' },
  { slug: 'solaire-moins-cher', x: 58, z: -86, hint: 'Le soleil, moins cher que le charbon.' },
  // Hidden one: tucked behind the towers on the far west.
  { slug: 'image-trou-noir', x: -88, z: -118, hint: 'Une photo… d’un trou noir ?', hidden: true },
];
const shardGeo = new THREE.OctahedronGeometry(1, 0);
export const shardObjs = SHARDS.map((s) => {
  const m = mesh(shardGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color('#9ffcff').multiplyScalar(1.6), toneMapped: false, transparent: true }), { x: s.x, y: 2.4, z: s.z, cast: false });
  m.scale.set(0.8, 1.4, 0.8);
  const beam = mesh(new THREE.CylinderGeometry(0.08, 0.6, 40, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#9ffcff', transparent: true, opacity: 0.18, depthWrite: false }), { y: 20, parent: m, cast: false });
  beam.scale.set(1 / 0.8, 1 / 1.4, 1 / 0.8);
  if (s.hidden) beam.visible = false;
  m.visible = false;
  const ex = EXHIBITS.find((e) => e.slug === s.slug);
  const obj = { ...s, mesh: m, ex, taken: save.shards.includes(s.slug) };
  addZone({
    pos: new THREE.Vector3(s.x, 0, s.z), radius: 3.6,
    enter: () => {
      if (obj.taken || state.shift < 1) return;
      obj.taken = true;
      save.shards.push(s.slug); persist();
      sfx.shard(); addChips(1); refreshHud();
      shockwave({ x: s.x, z: s.z }, { color: '#9ffcff', radius: 7, dur: 0.8 });
      const n = save.shards.length;
      say(ECHO.shard(s.hint, ex, n, SHARDS.length), { interrupt: true });
      if (n === SHARDS.length) say(ECHO.shardAll);
      else if (n === SHARDS.length - 1 && !shardObjs.find((o) => o.hidden).taken) say(ECHO.shardHidden);
      else if (n === 1) say(ECHO.shardFirst);
    },
  });
  return obj;
});

export const shardsLeft = () => SHARDS.length - save.shards.length;

// ---------- Launch pad (the spaceship itself lives in journey.js) ----------
grassMask.holes.push([PAD1.x, PAD1.z, 15]);
const pad = mesh(new THREE.CylinderGeometry(13, 14, 0.6, 96), toon('#2c2a46'), { x: PAD1.x, y: 0.3, z: PAD1.z, cast: false });
const padRing = mesh(new THREE.RingGeometry(10.5, 11.3, 48), glow('#ffd23f', 1.3), { x: PAD1.x, y: 0.62, z: PAD1.z, cast: false });
padRing.rotation.x = -Math.PI / 2;
floorText('NAVETTE', { x: PAD1.x, z: PAD1.z + 17, size: 2.2, color: '#ffd23f' });
path(0, -4 - 9, 0, PAD1.z + 13, 7);

// ---------- Per-frame ----------
const towerBodies = [];
export function updateEarth(dt, t) {
  const s = state.shift;
  groundMat.color.copy(envState.ground);
  pathMat.color.set('#f6d9a8').lerp(new THREE.Color('#7a63d8'), s);
  nature.leaves.forEach((l, i) => l.mat.color.set(LEAF_DAY[i]).lerp(new THREE.Color(LEAF_2046[i]), s));

  flowers.visible = s < 0.6;

  for (const g of towers) {
    const k = clamp01((s - g.userData.delay * 0.6) / 0.45);
    g.visible = k > 0;
    g.scale.y = Math.max(0.001, ease(k));
    if (k >= 1 && !g.userData.body) {
      g.userData.body = staticBox(g.userData.x, g.userData.h / 2, g.userData.z, g.userData.w / 2, g.userData.h / 2, g.userData.w / 2);
      towerBodies.push(g.userData.body);
    }
  }
  lanes.forEach((l, i) => { l.visible = s > 0.8; l.rotation.y = Math.sin(t + i) * 0.2; });
  futureSigns.forEach((f) => (f.visible = s > 0.9));
  if (s > 0.3) ensureOutskirts();
  for (const o of outskirts) {
    if (!o.group) continue;
    const k = clamp01((s - 0.3 - o.delay * 0.5) / 0.35);
    o.group.visible = k > 0;
    o.group.scale.setScalar(Math.max(0.001, k < 1 ? ease(k) * (1 + Math.sin(k * Math.PI) * 0.12) : 1));
    if (k >= 1 && !o.body) o.body = staticCylinder(o.x, o.z, o.collide, o.size);
  }

  pulse.scale.setScalar(1 + ((t * 0.6) % 1) * (state.shift === 0 ? 1.4 : 0.3));
  pulse.material.opacity = 1 - ((t * 0.6) % 1);

  for (const o of shardObjs) {
    o.mesh.visible = s >= 1 && !o.taken;
    if (!o.mesh.visible) continue;
    o.mesh.rotation.y = t * 1.5;
    o.mesh.position.y = 2.4 + Math.sin(t * 2 + o.x) * 0.4;
    // Unstable: they flicker like a bad signal.
    const f = Math.sin(t * 13 + o.z) * Math.sin(t * 7.3 + o.x);
    o.mesh.material.opacity = f > 0.55 ? 0.15 : 0.95;
  }
  padRing.material.color.set('#ffd23f').multiplyScalar(1 + Math.sin(t * 4) * 0.4);
}

export function earthEnvBlend() { return state.shift; }
export const SHARD_LIST = SHARDS;
