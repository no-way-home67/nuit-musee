// Island 2: the museum. A central hall, six wings you can see and drive into, exhibits on pedestals,
// the Discovery Wheel, memory preservation and contextual links to the rest of the site.
import { shockwave } from './core.js';
import { THREE, CANNON, scene, mesh, toon, glow, rbox, floorText, staticBox, staticCylinder, addProp, loadModel, fit, ease, clamp01, rand, reducedMotion, camera, canvas } from './core.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { makeIsland, grassMask, forest } from './nature.js';
import { rover, input, cam, placeRover, snapCamera } from './rover.js';
import { addSpot, addZone, interactState } from './interact.js';
import { fade } from './ui.js';
import { say, toast, save, persist, addChips, sfx, peek, openInspect, closeInspect, quiz, giveCard, refreshHud, markVisited, ROOMS, EXHIBITS, roomOf } from './ui.js';
import { ECHO, TITLES, PROMPTS } from './story.js';
import { MUSEUM, PAD2, orbiterPosition, dropOrbiter } from './journey.js';
import { BUILDERS } from './exhibit-models.js';

const customUpdates = [];

const M = MUSEUM;
export const ISLAND2 = { x: M.x, z: M.z, r: 100 };
const HALL_R = 21;
const WING_D = 64;
const WING_R = 17;

// ---------- Island ----------
makeIsland({ x: M.x, z: M.z, r: ISLAND2.r, color: '#9cbf45' });
grassMask.holes.push([M.x, M.z, HALL_R + 1.2], [PAD2.x, PAD2.z, 15]);
grassMask.segs.push([PAD2.x, PAD2.z, M.x, M.z, 5.2]);
// Gardens between the wings, so the architecture sits in a park.
const rr = rand(4);
const gardenTrees = [];
for (const deg of [0, 60, -60, 120, -120]) {
  for (const [rad, n] of [[40, 2], [87, 3]]) {
    for (let k = 0; k < n; k++) {
      const a = THREE.MathUtils.degToRad(deg + (k - (n - 1) / 2) * (rad > 50 ? 9 : 12) + (rr() - 0.5) * 4);
      const d = rad + (rr() - 0.5) * 5;
      gardenTrees.push({ x: M.x + Math.sin(a) * d, z: M.z - Math.cos(a) * d, s: 0.9 + rr() * 0.5 });
    }
  }
}
forest(gardenTrees, { colors: ['#9fc23c', '#c9cf45', '#f0a34a'] });
// Promenade from the landing pad to the hall.
const promenade = mesh(new THREE.PlaneGeometry(9, PAD2.z - (M.z + HALL_R)), toon('#ffffff'), { x: M.x, y: 0.02, z: (PAD2.z + M.z + HALL_R) / 2, cast: false });
promenade.rotation.x = -Math.PI / 2;
mesh(new THREE.CylinderGeometry(13, 14, 0.6, 48), toon('#2c2a46'), { x: PAD2.x, y: 0.3, z: PAD2.z, cast: false });
floorText('HALL CENTRAL ↑', { x: M.x, z: M.z + HALL_R + 10, size: 2, color: '#6d5a8a' });

// ---------- Central hall ----------
const hallFloor = mesh(new THREE.CylinderGeometry(HALL_R, HALL_R, 0.3, 64), toon('#fff8ee'), { x: M.x, y: 0.15, z: M.z, cast: false });
const inlay = mesh(new THREE.RingGeometry(HALL_R - 3, HALL_R - 2.2, 64), toon('#6d5a8a'), { x: M.x, y: 0.32, z: M.z, cast: false });
inlay.rotation.x = -Math.PI / 2;

const dirOf = (a) => new THREE.Vector3(Math.sin(a), 0, -Math.cos(a));
const WING_ANGLES = [-150, -90, -30, 30, 90, 150].map((d) => THREE.MathUtils.degToRad(d));
const OPENINGS = [...WING_ANGLES, Math.PI]; // + the south entrance
// Columns around the rim, leaving gaps where corridors leave the hall.
for (let i = 0; i < 28; i++) {
  const a = (i / 28) * Math.PI * 2;
  if (OPENINGS.some((o) => Math.abs(Math.atan2(Math.sin(a - o), Math.cos(a - o))) < 0.2)) continue;
  const d = dirOf(a).multiplyScalar(HALL_R - 0.6).add(M);
  mesh(new THREE.CylinderGeometry(0.7, 0.8, 9, 12), toon('#fff8ee'), { x: d.x, y: 4.5, z: d.z });
  staticCylinder(d.x, d.z, 0.8, 9);
}
// Floating dome frame: the landmark you can see from anywhere on the island.
const dome = new THREE.Group();
dome.position.set(M.x, 9.5, M.z);
scene.add(dome);
mesh(new THREE.TorusGeometry(HALL_R - 0.6, 0.45, 10, 72), toon('#fff8ee'), { parent: dome }).rotation.x = Math.PI / 2;
for (let i = 0; i < 6; i++) {
  const arc = mesh(new THREE.TorusGeometry(HALL_R - 0.6, 0.22, 6, 48, Math.PI), toon('#6d5a8a'), { parent: dome });
  arc.rotation.y = (i / 6) * Math.PI;
}
const crown = mesh(new THREE.TorusGeometry(3, 0.35, 8, 32), glow('#ffd23f', 1.3), { y: HALL_R - 1, parent: dome, cast: false });
crown.rotation.x = Math.PI / 2;

// ---------- Discovery Wheel ----------
const wheel = new THREE.Group();
wheel.position.set(M.x, 0, M.z - 2);
scene.add(wheel);
mesh(new THREE.CylinderGeometry(3, 3.4, 1, 32), toon('#2c2a46'), { y: 0.5, parent: wheel });
mesh(rbox(0.8, 8, 0.8), toon('#2c2a46'), { y: 4.5, z: 0.6, parent: wheel });
staticCylinder(wheel.position.x, wheel.position.z, 3.2, 6);
const disc = new THREE.Group();
disc.position.set(0, 7.2, 1.3);
wheel.add(disc);
const SEG = ROOMS.length;
ROOMS.forEach((room, i) => {
  const seg = mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.5, 24, 1, false, (i / SEG) * Math.PI * 2, (Math.PI * 2) / SEG - 0.04), toon(room.color), { parent: disc });
  seg.rotation.x = Math.PI / 2;
});
mesh(new THREE.TorusGeometry(4.7, 0.25, 8, 48), toon('#fff8ee'), { parent: disc });
const bulbs = [];
for (let i = 0; i < 18; i++) {
  const a = (i / 18) * Math.PI * 2;
  bulbs.push(mesh(new THREE.SphereGeometry(0.18, 8, 6), glow('#ffd23f'), { x: Math.cos(a) * 4.7, y: Math.sin(a) * 4.7, z: 0.3, parent: disc, cast: false }));
}
mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.9, 20), toon('#fff8ee'), { parent: disc }).rotation.x = Math.PI / 2;
const pointer = mesh(new THREE.ConeGeometry(0.6, 1.4, 4), toon('#ff3d6e'), { y: 12.4, z: 1.7, parent: wheel });
pointer.rotation.z = Math.PI;
floorText('ROUE DES DÉCOUVERTES', { x: wheel.position.x, z: wheel.position.z + 7, size: 1.2, color: '#6d5a8a' });

const spin = { active: false, from: 0, to: 0, t: 0, dur: 4.2, lastTick: 0, room: null };
addSpot({
  pos: wheel.position, radius: 9, meshes: [disc],
  enabled: () => !spin.active && !quizOpen,
  label: PROMPTS.wheel,
  act: startSpin,
  far: ECHO.wheelFar,
});
let quizOpen = false;
function startSpin() {
  const idx = Math.floor(Math.random() * SEG);
  // A segment at cylinder angle θ ends up at screen angle θ − π/2 + rotation.z; the pointer sits at +π/2.
  const TAU = Math.PI * 2;
  const segCenter = ((idx + 0.5) / SEG) * TAU;
  const base = disc.rotation.z - (disc.rotation.z % TAU);
  spin.from = disc.rotation.z;
  spin.to = base + TAU * (reducedMotion ? 1 : 4) + (((Math.PI - segCenter) % TAU) + TAU) % TAU;
  spin.t = 0; spin.active = true; spin.room = ROOMS[idx];
  interactState.blocked = true;
  input.locked = true;
  say(ECHO.wheelSpin, { interrupt: true });
}
function endSpin() {
  spin.active = false;
  const room = spin.room;
  const pool = EXHIBITS.filter((e) => e.room === room.slug);
  const fresh = pool.filter((e) => !save.cards.includes(e.slug));
  const ex = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
  quizOpen = true;
  interactState.blocked = true;
  const q = makeQuestion(ex);
  const dots = pool.map((e) => save.cards.includes(e.slug));
  quiz({
    room, question: q.text, options: q.options, dots,
    explain: (opt) => (opt.correct ? ECHO.quizRight(ex) : ECHO.quizWrong(q.answer, ex)),
  }).then((opt) => {
    quizOpen = false;
    input.locked = false;
    // Unblock a beat later so the key that closed the card doesn't spin the wheel again.
    setTimeout(() => (interactState.blocked = false), 250);
    const isNew = giveCard(ex.slug);
    addChips(opt.correct ? 3 : 1);
    if (isNew) toast(...TITLES.newCard(ex));
    say(ECHO.quizFollow(room), { interrupt: true });
    setBeacon(ex.slug);
    canvas.focus({ preventScroll: true });
  });
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function makeQuestion(ex) {
  if (Math.random() < 0.55) {
    const years = new Set([ex.year]);
    while (years.size < 3) {
      const y = ex.year + (Math.random() < 0.5 ? -1 : 1) * (2 + Math.floor(Math.random() * 7));
      if (y >= 2006 && y <= 2046) years.add(y);
    }
    return {
      text: `En quelle année : « ${ex.title} » ?`,
      answer: `C’était en ${ex.year}.`,
      options: shuffle([...years].map((y) => ({ label: String(y), correct: y === ex.year }))),
    };
  }
  const others = shuffle(EXHIBITS.filter((e) => e.inventor !== ex.inventor)).slice(0, 2);
  return {
    text: `Qui est à l’origine de « ${ex.title} » ?`,
    answer: `C’était : ${ex.inventor}.`,
    options: shuffle([{ label: ex.inventor, correct: true }, ...others.map((o) => ({ label: o.inventor, correct: false }))]),
  };
}

// ---------- Hall extras ----------
// An empty pedestal that invites the visitor to propose the next achievement.
const proposePos = new THREE.Vector3(M.x + 11, 0, M.z + 9);
const proposeP = mesh(new THREE.CylinderGeometry(1.4, 1.6, 1.2, 24), toon('#fff8ee'), { x: proposePos.x, y: 0.9, z: proposePos.z });
const proposeQ = mesh(new THREE.TorusKnotGeometry(0.5, 0.16, 48, 8), glow('#ff7a45', 1.2), { x: proposePos.x, y: 2.6, z: proposePos.z, cast: false });
staticCylinder(proposePos.x, proposePos.z, 1.6, 2);
addSpot({
  pos: proposePos, radius: 4.5, meshes: [proposeP, proposeQ],
  label: PROMPTS.propose,
  act: () => { say(ECHO.propose, { interrupt: true }); setTimeout(() => (location.href = '/proposer'), 1600); },
});
// Credits plaque for the 3D models.
const plaquePos = new THREE.Vector3(M.x - 11, 0, M.z + 9);
const plaque = mesh(rbox(2.6, 1.8, 0.3), toon('#6d5a8a'), { x: plaquePos.x, y: 1.6, z: plaquePos.z });
plaque.rotation.y = 0.6;
staticBox(plaquePos.x, 1, plaquePos.z, 1.3, 1, 0.3, 0.6);
addSpot({
  pos: plaquePos, radius: 4, meshes: [plaque],
  label: PROMPTS.credits,
  act: () => window.open('/monde/credits.html', '_blank', 'noopener'),
});

// Kiosks that open the museum site's other ways to visit, on the free arc east of the wheel.
const KIOSKS = [
  { deg: 50, color: '#ff7a45', word: 'FRISE', href: '/timeline', label: PROMPTS.kioskTimeline, line: ECHO.kioskTimeline },
  { deg: 60, color: '#3de0d0', word: 'VISITES', href: '/tours', label: PROMPTS.kioskTours, line: ECHO.kioskTours },
  { deg: 70, color: '#ffd23f', word: 'DÉFIS', href: '/defis', label: PROMPTS.kioskDefis, line: ECHO.kioskDefis },
];
for (const k of KIOSKS) {
  const a = THREE.MathUtils.degToRad(k.deg);
  const p = dirOf(a).multiplyScalar(15).add(M);
  const g = new THREE.Group();
  g.position.copy(p);
  g.rotation.y = -a + Math.PI; // face the wheel
  scene.add(g);
  mesh(rbox(1.3, 2.6, 0.5, 0.2), toon('#fff8ee'), { y: 1.6, parent: g });
  mesh(rbox(1.5, 0.35, 0.7, 0.15), glow(k.color, 1.4), { y: 3.05, parent: g, cast: false });
  mesh(new THREE.CylinderGeometry(0.9, 1, 0.3, 24), toon('#6d5a8a'), { y: 0.3, parent: g });
  const toC = M.clone().sub(p).normalize();
  const label = floorText(k.word, { x: p.x + toC.x * 2.2, z: p.z + toC.z * 2.2, size: 0.75, color: k.color });
  label.rotation.z = Math.atan2(toC.x, toC.z);
  staticCylinder(p.x, p.z, 1, 3);
  addSpot({
    pos: p, radius: 3.2, meshes: [g],
    label: k.label,
    act: () => { say(k.line, { interrupt: true }); setTimeout(() => (location.href = k.href), 1200); },
  });
}

// ---------- Wings ----------
const wings = [];
const pedestals = [];
const loaders = [];
const mixers = [];
ROOMS.forEach((room, i) => {
  const a = WING_ANGLES[i];
  const d = dirOf(a);
  const C = d.clone().multiplyScalar(WING_D).add(M);
  const side = new THREE.Vector3(-d.z, 0, d.x);
  const col = new THREE.Color(room.color);
  const light = col.clone().lerp(new THREE.Color('#ffffff'), 0.72);
  const wing = { room, a, d, C, side, group: new THREE.Group(), loaded: false, anim: [] };
  scene.add(wing.group);

  // Corridor
  const c0 = HALL_R - 0.5, c1 = WING_D - WING_R + 0.5;
  grassMask.holes.push([C.x, C.z, WING_R + 1.5]);
  grassMask.segs.push([M.x, M.z, C.x, C.z, 5.4]);
  const corridor = mesh(new THREE.PlaneGeometry(8, c1 - c0), toon(light.getStyle()), { cast: false, parent: wing.group });
  const mid = d.clone().multiplyScalar((c0 + c1) / 2).add(M);
  corridor.position.set(mid.x, 0.04, mid.z);
  corridor.rotation.set(-Math.PI / 2, 0, -a);
  // Side rails with lamps along the corridor (navigation cue + room colour).
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const p = d.clone().multiplyScalar(c0 + 4 + k * ((c1 - c0 - 6) / 3)).add(M).addScaledVector(side, s * 5);
    mesh(new THREE.CylinderGeometry(0.15, 0.2, 2.2, 6), toon('#2c2a46'), { x: p.x, y: 1.1, z: p.z, parent: wing.group });
    mesh(new THREE.SphereGeometry(0.35, 10, 8), glow(room.color, 1.6), { x: p.x, y: 2.4, z: p.z, parent: wing.group, cast: false });
  }
  // Entrance arch at the hall edge, in the room colour, with its name painted on the floor.
  const archP = d.clone().multiplyScalar(HALL_R + 3).add(M);
  for (const s of [-1, 1]) {
    const p = archP.clone().addScaledVector(side, s * 4.6);
    mesh(rbox(1.2, 8, 1.2), toon(room.color), { x: p.x, y: 4, z: p.z, parent: wing.group });
    staticBox(p.x, 4, p.z, 0.6, 4, 0.6, -a);
  }
  const lintel = mesh(rbox(10.6, 1.4, 1.4), toon(room.color), { x: archP.x, y: 8.6, z: archP.z, parent: wing.group });
  lintel.rotation.y = -a;
  floorText(room.name.toUpperCase(), { x: archP.x + d.x * 5, z: archP.z + d.z * 5, rot: -a, size: 1.5, color: room.color, parent: wing.group });

  // Pavilion floor and rim wall with a gap facing the hall.
  const floor = mesh(new THREE.CylinderGeometry(WING_R, WING_R, 0.3, 56), toon(light.getStyle()), { x: C.x, y: 0.15, z: C.z, cast: false, parent: wing.group });
  for (let k = 0; k < 22; k++) {
    const b = (k / 22) * Math.PI * 2;
    const local = Math.atan2(Math.sin(b - (a + Math.PI)), Math.cos(b - (a + Math.PI)));
    if (Math.abs(local) < 0.42) continue; // doorway toward the hall
    const p = dirOf(b).multiplyScalar(WING_R).add(C);
    const h = room.slug === 'archives-2046' ? 1.5 + Math.random() * 3 : 2.4;
    const w = mesh(rbox(5, h, 0.8), toon(room.slug === 'archives-2046' ? '#4a3a33' : '#fff8ee'), { x: p.x, y: h / 2, z: p.z, parent: wing.group });
    w.rotation.y = -b;
    if (room.slug === 'archives-2046') w.rotation.z = (Math.random() - 0.5) * 0.25;
    staticBox(p.x, h / 2, p.z, 2.5, h / 2, 0.4, -b);
  }
  addZone({
    pos: C, radius: WING_R,
    enter: () => {
      toast(...TITLES.wing(room));
      say(room.description, { once: `wing-${room.slug}` });
      ensureWingLoaded(wing);
    },
  });
  addZone({ pos: C, radius: WING_R + 60, enter: () => ensureWingLoaded(wing) });

  // Signature architecture per wing.
  buildLandmark(wing);

  // Exhibits on pedestals along the far arc.
  const list = EXHIBITS.filter((e) => e.room === room.slug).sort((x, y) => x.year - y.year);
  const span = Math.min(2.4, 0.62 * (list.length - 1));
  list.forEach((ex, k) => {
    const off = list.length === 1 ? 0 : -span / 2 + (span * k) / (list.length - 1);
    const pd = dirOf(a + off);
    const P = pd.multiplyScalar(10.5).add(C);
    const ped = new THREE.Group();
    ped.position.copy(P);
    wing.group.add(ped);
    mesh(new THREE.CylinderGeometry(1.7, 1.9, 1.3, 28), toon('#fff8ee'), { y: 0.65, parent: ped });
    const ring = mesh(new THREE.TorusGeometry(1.75, 0.1, 6, 36), glow(room.color, 1.4), { y: 1.32, parent: ped, cast: false });
    ring.rotation.x = Math.PI / 2;
    staticCylinder(P.x, P.z, 1.9, 1.6);
    const yearLabel = floorText(String(ex.year), { x: P.x - pd.x * 0, z: P.z, size: 0.9, color: room.color, parent: wing.group });
    const toHall = M.clone().sub(P).normalize();
    yearLabel.position.set(P.x + toHall.x * 3, 0.33, P.z + toHall.z * 3);
    yearLabel.rotation.z = Math.atan2(toHall.x, toHall.z);

    const turntable = new THREE.Group();
    turntable.position.y = 1.35;
    ped.add(turntable);
    const holo = mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: room.color, wireframe: true, transparent: true, opacity: 0.6 }), { y: 1.6, parent: turntable, cast: false });
    const plate = { ex, room, wing, P, ped, ring, turntable, holo, model: null, preserved: save.preserved.includes(ex.slug) };
    pedestals.push(plate);
    addSpot({
      pos: P, radius: 5.2, meshes: [ped],
      label: PROMPTS.inspect(ex),
      act: () => inspect(plate),
      far: PROMPTS.inspectFar(ex),
    });
  });

  // Archives: the sealed door that leads to the escape game.
  if (room.activityUrl) {
    const doorP = d.clone().multiplyScalar(WING_R - 1.6).add(C);
    const door = new THREE.Group();
    door.position.copy(doorP);
    door.rotation.y = -a;
    wing.group.add(door);
    mesh(rbox(5, 7, 0.8), toon('#2c211c'), { y: 3.5, parent: door });
    const portal = mesh(new THREE.PlaneGeometry(3.6, 5.6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3d6e').multiplyScalar(1.4), toneMapped: false, transparent: true, opacity: 0.8 }), { y: 3, z: -0.45, parent: door, cast: false });
    portal.rotation.y = Math.PI;
    wing.anim.push((t) => { portal.material.opacity = 0.5 + Math.abs(Math.sin(t * 7) * Math.sin(t * 2.3)) * 0.5; });
    addSpot({
      pos: doorP, radius: 5.5, meshes: [door],
      label: PROMPTS.archives(room),
      // The door tells the Cyber Escape story on its board; the board links to the défi.
      act: () => import('./projects.js').then((m) => { m.openProject('escape'); say(ECHO.archivesDoor, { interrupt: true }); }),
    });
  }
  wings.push(wing);
});

function buildLandmark(w) {
  const { room, C, d, side, group } = w;
  const back = (k, s = 0) => d.clone().multiplyScalar(k).addScaledVector(side, s).add(C);
  const t = new THREE.Color(room.color);
  switch (room.slug) {
    case 'climat-energie': {
      for (const s of [-9, 0, 9]) {
        const p = back(WING_R + 7, s);
        mesh(new THREE.CylinderGeometry(0.35, 0.6, 16, 10), toon('#fff8ee'), { x: p.x, y: 8, z: p.z, parent: group });
        const hub = new THREE.Group();
        hub.position.set(p.x, 16, p.z);
        hub.rotation.y = -w.a;
        group.add(hub);
        for (let b = 0; b < 3; b++) {
          const blade = mesh(rbox(0.5, 6.5, 0.15), toon('#fff8ee'), { y: 3.2, parent: new THREE.Group() });
          blade.parent.rotation.z = (b / 3) * Math.PI * 2;
          hub.add(blade.parent);
        }
        w.anim.push((tt, dt) => (hub.rotation.z += dt * 1.2));
      }
      break;
    }
    case 'sante-vivant': {
      for (const s of [-7, 7]) {
        const p = back(-4, s);
        const tank = mesh(new THREE.CylinderGeometry(1.4, 1.4, 5, 20, 1, true), new THREE.MeshToonMaterial({ color: '#ffd6e6', transparent: true, opacity: 0.35, side: THREE.DoubleSide }), { x: p.x, y: 2.5, z: p.z, parent: group });
        staticCylinder(p.x, p.z, 1.4, 5);
        const bubbles = [];
        for (let k = 0; k < 8; k++) bubbles.push(mesh(new THREE.SphereGeometry(0.18, 8, 6), glow(room.color, 1.2), { x: p.x + (Math.random() - 0.5) * 1.6, y: Math.random() * 5, z: p.z + (Math.random() - 0.5) * 1.6, parent: group, cast: false }));
        w.anim.push((tt, dt) => bubbles.forEach((b) => { b.position.y = (b.position.y + dt * 1.4) % 5; }));
        tank.userData.keep = true;
      }
      break;
    }
    case 'espace': {
      const sys = new THREE.Group();
      sys.position.copy(C).setY(13);
      group.add(sys);
      mesh(new THREE.SphereGeometry(2.2, 24, 16), glow('#ffd23f', 1.3), { parent: sys, cast: false });
      [['#7f9cff', 6, 0.8], ['#ff8f6b', 9.5, 1.2], ['#cfe1ff', 13, 0.9]].forEach(([c, rad, sz], k) => {
        const pivot = new THREE.Group();
        sys.add(pivot);
        const pl = mesh(new THREE.SphereGeometry(sz, 18, 12), toon(c), { x: rad, parent: pivot });
        if (k === 1) mesh(new THREE.TorusGeometry(sz * 1.7, 0.12, 4, 32), toon('#ffe2bf'), { parent: pl }).rotation.x = 1.2;
        w.anim.push((tt, dt) => (pivot.rotation.y += dt * (0.5 - k * 0.12)));
      });
      break;
    }
    case 'ia-numerique': {
      const cols = [];
      for (let x = -2; x <= 2; x++) for (let z = -1; z <= 1; z++) {
        const p = back(-3 + z * 3.2, x * 3.2);
        if (Math.abs(x) <= 1 && z >= 0) continue;
        const c = mesh(rbox(1.1, 1, 1.1), toon('#1d1a2f'), { x: p.x, y: 0.5, z: p.z, parent: group });
        const top = mesh(rbox(1.15, 0.2, 1.15), glow(room.color, 1.5), { x: p.x, y: 1, z: p.z, parent: group, cast: false });
        cols.push({ c, top, phase: x * 0.7 + z });
      }
      w.anim.push((tt) => cols.forEach(({ c, top, phase }) => {
        const h = 1 + (Math.sin(tt * 2 + phase) * 0.5 + 0.5) * 3;
        c.scale.y = h; c.position.y = h / 2; top.position.y = h;
      }));
      break;
    }
    case 'sport': {
      const track = mesh(new THREE.RingGeometry(WING_R + 1.5, WING_R + 4.5, 64), toon('#e0663a'), { x: C.x, y: 0.05, z: C.z, cast: false, parent: group });
      track.rotation.x = -Math.PI / 2;
      for (let k = 0; k < 4; k++) {
        const lane = mesh(new THREE.RingGeometry(WING_R + 2.2 + k * 0.7, WING_R + 2.3 + k * 0.7, 64), toon('#ffffff'), { x: C.x, y: 0.06, z: C.z, cast: false, parent: group });
        lane.rotation.x = -Math.PI / 2;
      }
      // Hurdles you can knock over.
      for (let k = 0; k < 6; k++) {
        const p = back(-2, -6 + k * 2.4).addScaledVector(d, -4);
        const h = new THREE.Group();
        mesh(rbox(1.8, 0.25, 0.2), toon('#fff8ee'), { y: 0.45, parent: h });
        for (const s of [-0.8, 0.8]) mesh(rbox(0.15, 1, 0.15), toon(room.color), { x: s, parent: h });
        scene.add(h);
        const body = new CANNON.Body({ mass: 0.3, shape: new CANNON.Box(new CANNON.Vec3(0.9, 0.55, 0.15)), position: new CANNON.Vec3(p.x, 0.6, p.z) });
        body.quaternion.setFromEuler(0, -w.a, 0);
        addProp(h, body);
      }
      break;
    }
    case 'archives-2046': {
      const shards = [];
      for (let k = 0; k < 14; k++) {
        const p = back(-2 + (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 22);
        const b = mesh(rbox(1 + Math.random() * 2, 1 + Math.random() * 2, 1 + Math.random() * 2), toon('#5D4037'), { x: p.x, y: 3 + Math.random() * 8, z: p.z, parent: group });
        b.rotation.set(Math.random(), Math.random(), Math.random());
        shards.push(b);
      }
      w.anim.push((tt) => shards.forEach((b, k) => { b.visible = Math.sin(tt * 9 + k * 3) > -0.85; b.rotation.y += 0.003; }));
      break;
    }
  }
  void t;
}

// ---------- Exhibit models (lazy, per wing) ----------
function ensureWingLoaded(w) {
  if (w.loaded) return;
  w.loaded = true;
  for (const p of pedestals.filter((pp) => pp.wing === w)) {
    const build = BUILDERS[p.ex.slug];
    if (build) { const b = build(); attach(p, b.obj); if (b.update) customUpdates.push(b.update); continue; }
    loadModel(`/models/${p.ex.slug}.glb`).then((g) => {
      const inst = SkeletonUtils.clone(g.scene);
      const fitted = fit(inst, 3.3);
      attach(p, fitted);
      if (g.animations?.length) {
        const mixer = new THREE.AnimationMixer(inst);
        g.animations.forEach((clip) => mixer.clipAction(clip).play());
        mixers.push(mixer);
      }
    }).catch(() => { p.holo.material.color.set('#999'); });
  }
}
export function preloadMuseum() { wings.forEach(ensureWingLoaded); }
function attach(p, obj) {
  p.turntable.add(obj);
  p.model = obj;
  p.holo.visible = false;
  obj.scale.multiplyScalar(0.01);
  p.grow = 0;
}

// ---------- Beacons (follow the light) ----------
const beacons = new Map();
function setBeacon(slug) {
  const p = pedestals.find((pp) => pp.ex.slug === slug);
  if (!p || beacons.has(slug)) return;
  const b = mesh(new THREE.CylinderGeometry(0.6, 1.6, 60, 16, 1, true), new THREE.MeshBasicMaterial({ color: p.room.color, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }), { x: p.P.x, y: 30, z: p.P.z, cast: false });
  beacons.set(slug, b);
}
function clearBeacon(slug) { const b = beacons.get(slug); if (b) { scene.remove(b); beacons.delete(slug); } }

// ---------- Memory preservation ----------
const flyers = [];
addZone({
  pos: M, radius: HALL_R,
  enter: () => {
    const carried = save.shards.filter((s) => !save.preserved.includes(s));
    if (!carried.length) return;
    say([ECHO.deposit(carried.length), ECHO.afterDeposit], { interrupt: true });
    shockwave(M, { color: '#9ffcff', radius: HALL_R, dur: 1.6 });
    carried.forEach((slug, k) => {
      const p = pedestals.find((pp) => pp.ex.slug === slug);
      const from = orbiterPosition(slug) ?? rover.position.clone().setY(2.5);
      dropOrbiter(slug);
      save.preserved.push(slug);
      ensureWingLoaded(p.wing);
      const m = mesh(new THREE.OctahedronGeometry(0.5, 0), glow('#9ffcff', 1.6), { cast: false });
      m.position.copy(from);
      flyers.push({ m, from, to: p.P.clone().setY(3), t: -k * 0.35, p });
    });
    persist(); refreshHud();
    addChips(2 * carried.length);
  },
});

// ---------- Inspect ----------
const inspectState = { plate: null, drag: null, rotY: 0, rotX: 0 };
function inspect(plate) {
  inspectState.plate = plate;
  inspectState.openedAt = performance.now();
  inspectState.rotY = plate.turntable.rotation.y;
  inspectState.rotX = 0;
  interactState.blocked = true;
  input.locked = true;
  cam.inspecting = true;
  const toHall = M.clone().sub(plate.P).normalize();
  cam.override = {
    pos: plate.P.clone().addScaledVector(toHall, 12).setY(6.5),
    look: plate.P.clone().setY(2.8),
  };
  openInspect(plate.ex, plate.room, closeInspection);
  clearBeacon(plate.ex.slug);
  if (!save.seen.includes(plate.ex.slug)) {
    save.seen.push(plate.ex.slug); persist();
    markVisited(plate.ex.slug);
    addChips(1);
    const left = EXHIBITS.length - save.seen.length;
    if (save.seen.length === 1) say(ECHO.firstInspect, { interrupt: true });
    else if (left === 0) { say(ECHO.allSeen, { interrupt: true }); toast(...TITLES.archiveComplete); }
    else if (ECHO.milestone[save.seen.length]) say(ECHO.milestone[save.seen.length], { interrupt: true });
  }
}
function closeInspection() {
  if (!inspectState.plate) return;
  inspectState.plate = null;
  interactState.blocked = false;
  input.locked = false;
  cam.inspecting = false;
  cam.override = null;
  closeInspect();
  canvas.focus({ preventScroll: true });
}
canvas.addEventListener('pointerdown', (e) => { if (inspectState.plate) inspectState.drag = { x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', (e) => {
  const dr = inspectState.drag;
  if (!dr || !inspectState.plate) return;
  inspectState.rotY += (e.clientX - dr.x) * 0.01;
  inspectState.rotX = THREE.MathUtils.clamp(inspectState.rotX + (e.clientY - dr.y) * 0.006, -0.7, 0.7);
  dr.x = e.clientX; dr.y = e.clientY;
});
addEventListener('pointerup', () => (inspectState.drag = null));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && inspectState.plate) { closeInspection(); return; }
  if (!inspectState.plate) return;
  if (e.key === 'ArrowLeft') inspectState.rotY -= 0.25;
  if (e.key === 'ArrowRight') inspectState.rotY += 0.25;
  if (e.key === 'ArrowUp') inspectState.rotX = Math.max(-0.7, inspectState.rotX - 0.15);
  if (e.key === 'ArrowDown') inspectState.rotX = Math.min(0.7, inspectState.rotX + 0.15);
  if (e.code === 'KeyE' && !e.repeat && performance.now() - inspectState.openedAt > 200) closeInspection();
});
export const isInspecting = () => !!inspectState.plate;

// ---------- Return to hall ----------
export function onMuseumIsland() { return rover.position.z < -400; }
export function returnToHall() {
  if (!onMuseumIsland() || inspectState.plate) return;
  sfx.warp();
  fade(() => {
    placeRover(M.x, M.z + HALL_R - 6, 0);
    snapCamera();
    shockwave(rover.position, { color: '#ffd23f', radius: 10, dur: 0.9 });
    toast(...TITLES.hall);
  });
}

// ---------- Per-frame ----------
let peekTimer = 0;
export function updateMuseum(dt, t) {
  for (const w of wings) for (const f of w.anim) f(t, dt);
  for (const m of mixers) m.update(dt);
  for (const u of customUpdates) u(t, dt);
  dome.rotation.y += dt * 0.05;
  crown.position.y = HALL_R - 1 + Math.sin(t) * 0.4;
  bulbs.forEach((b, i) => b.material.color.set(i % 2 === Math.floor(t * 3) % 2 ? '#ffd23f' : '#ff7a45').multiplyScalar(1.6));

  if (spin.active) {
    spin.t += dt;
    const k = clamp01(spin.t / spin.dur);
    disc.rotation.z = spin.from + (spin.to - spin.from) * (1 - Math.pow(1 - k, 3));
    const tickIdx = Math.floor(disc.rotation.z / ((Math.PI * 2) / 18));
    if (tickIdx !== spin.lastTick) { spin.lastTick = tickIdx; sfx.tick(); }
    if (k >= 1) endSpin();
  }

  for (const p of pedestals) {
    if (p.model) {
      if (p.grow < 1) { p.grow = Math.min(1, p.grow + dt * 2); p.model.scale.setScalar(Math.max(0.01, ease(p.grow))); }
      if (inspectState.plate === p) {
        p.turntable.rotation.y += (inspectState.rotY - p.turntable.rotation.y) * 0.2;
        p.turntable.rotation.x += (inspectState.rotX - p.turntable.rotation.x) * 0.2;
      } else {
        p.turntable.rotation.y += dt * 0.35;
        p.turntable.rotation.x *= 0.9;
      }
    } else {
      p.holo.rotation.y = t; p.holo.rotation.x = t * 0.6;
    }
    p.ring.material.color.set(p.room.color).multiplyScalar(save.preserved.includes(p.ex.slug) ? 2.2 + Math.sin(t * 3) * 0.4 : 1.2);
  }
  for (const b of beacons.values()) b.material.opacity = 0.22 + Math.sin(t * 3) * 0.1;

  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i];
    f.t += dt / 2.2;
    const k = clamp01(f.t);
    f.m.position.lerpVectors(f.from, f.to, ease(k));
    f.m.position.y += Math.sin(k * Math.PI) * 12;
    f.m.rotation.y += dt * 6;
    if (k >= 1) { scene.remove(f.m); flyers.splice(i, 1); sfx.shard(); }
  }

  // Contextual label for the closest exhibit.
  peekTimer -= dt;
  if (peekTimer <= 0 && !inspectState.plate) {
    peekTimer = 0.15;
    let best = null, bd = 81;
    for (const p of pedestals) {
      const dd = (p.P.x - rover.position.x) ** 2 + (p.P.z - rover.position.z) ** 2;
      if (dd < bd) { bd = dd; best = p; }
    }
    peek(best?.ex, best?.room);
  }
}
void camera;
export const wingInfo = (slug) => wings.find((w) => w.room.slug === slug);
// Put the rover in front of a wing or an exhibit (deep links from the museum site).
export function focusOn(kind, slug) {
  if (kind === 'room') {
    const w = wings.find((x) => x.room.slug === slug);
    if (!w) return false;
    const p = w.C.clone().addScaledVector(w.d, -(WING_R - 5));
    placeRover(p.x, p.z, -w.a);
    ensureWingLoaded(w);
    say(ECHO.deepRoom(w.room), { interrupt: true });
    return true;
  }
  const plate = pedestals.find((x) => x.ex.slug === slug);
  if (!plate) return false;
  const toHall = M.clone().sub(plate.P).normalize();
  const p = plate.P.clone().addScaledVector(toHall, 7);
  placeRover(p.x, p.z, Math.atan2(toHall.x, toHall.z));
  ensureWingLoaded(plate.wing);
  setBeacon(slug);
  say(ECHO.deepExhibit(plate.ex), { interrupt: true });
  return true;
}
export const HALL = { center: M, radius: HALL_R, wheel: wheel.position, propose: proposePos };
// Where the next unseen exhibit is, for the objective arrow: nearest to the rover, in the closest wing.
export function nextUnseen(from) {
  let best = null, bd = Infinity;
  for (const p of pedestals) {
    if (save.seen.includes(p.ex.slug)) continue;
    const d = p.P.distanceToSquared(from);
    if (d < bd) { bd = d; best = p; }
  }
  return best?.P ?? null;
}
