// The objective: one pill at the top of the screen (chapter, goal, counter) and one glowing arrow
// on the ground around the rover that points to the next place to go. Both are derived from saved
// progress every frame, so there is no separate quest state to keep in sync.
import { THREE, scene, glow } from './core.js';
import { rover } from './rover.js';
import { save, EXHIBITS, sfx } from './ui.js';
import { CHAPTERS } from './story.js';
import { earth, DEVICE, deviceZone, shardObjs, shardsLeft, SHARD_LIST } from './island-earth.js';
import { flight, shipPosition } from './journey.js';
import { HALL, nextUnseen, onMuseumIsland } from './museum.js';

// ---------- Which chapter are we in, and where should the visitor go? ----------
export function objective() {
  if (flight.active) return null;
  if (!onMuseumIsland()) {
    if (earth.shift < 1) return { id: 'arrival', ctx: { near: deviceZone.inside }, target: earth.shifting ? null : DEVICE };
    const left = shardsLeft();
    if (left > 0) {
      return { id: 'signal', ctx: { left }, count: [SHARD_LIST.length - left, SHARD_LIST.length], target: nearestShard() };
    }
    return { id: 'shuttle', ctx: {}, target: shipPosition() };
  }
  const carried = save.shards.filter((s) => !save.preserved.includes(s)).length;
  if (carried) return { id: 'museum', ctx: {}, count: null, target: HALL.center };
  if (save.seen.length < EXHIBITS.length) {
    return { id: 'exhibits', ctx: {}, count: [save.seen.length, EXHIBITS.length], target: nextUnseen(rover.position) };
  }
  return { id: 'finale', ctx: {}, target: HALL.propose };
}
function nearestShard() {
  let best = null, bd = Infinity;
  const left = shardsLeft();
  for (const o of shardObjs) {
    // The hidden memory has no light column; the arrow only gives it away once it is the last one.
    if (o.taken || (o.hidden && left > 1)) continue;
    const d = (o.x - rover.position.x) ** 2 + (o.z - rover.position.z) ** 2;
    if (d < bd) { bd = d; best = o; }
  }
  return best ? new THREE.Vector3(best.x, 0, best.z) : null;
}

// ---------- Pill ----------
const el = document.getElementById('goal');
const chEl = document.getElementById('goal-ch'), textEl = document.getElementById('goal-text'), countEl = document.getElementById('goal-count');
let shown = '';
function renderPill(o) {
  const key = o ? `${o.id}|${CHAPTERS[o.id].goal(o.ctx)}|${o.count?.join('/') ?? ''}` : '';
  if (key === shown) return;
  const chapterChanged = shown.split('|')[0] !== (o?.id ?? '');
  shown = key;
  el.hidden = !o;
  if (!o) return;
  const ch = CHAPTERS[o.id];
  chEl.textContent = `${ch.n}/6 · ${ch.title}`;
  textEl.textContent = ch.goal(o.ctx);
  countEl.textContent = o.count ? `${o.count[0]}/${o.count[1]}` : '';
  countEl.hidden = !o.count;
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  if (chapterChanged && document.readyState === 'complete' && performance.now() > 4000) sfx.tick();
}

// ---------- Ground arrow ----------
const shape = new THREE.Shape();
shape.moveTo(0, 1.1); shape.lineTo(0.95, -0.35); shape.lineTo(0.42, -0.35); shape.lineTo(0.42, -1); shape.lineTo(-0.42, -1); shape.lineTo(-0.42, -0.35); shape.lineTo(-0.95, -0.35);
const arrow = new THREE.Mesh(new THREE.ShapeGeometry(shape), glow('#ffd23f', 1.6));
arrow.material.transparent = true;
arrow.material.depthWrite = false;
arrow.material.depthTest = false; // draw over the grass blades
arrow.rotation.x = -Math.PI / 2;
arrow.renderOrder = 2;
const arrowPivot = new THREE.Group();
arrowPivot.add(arrow);
arrow.position.set(0, 0, -6.5); // ahead of the rover, along the pivot's -Z
arrow.scale.setScalar(1.5);
scene.add(arrowPivot);
let arrowFade = 0;

export function updateGuide(dt, t) {
  const o = objective();
  renderPill(o);
  const target = o?.target;
  let want = 0;
  if (target && rover.visible) {
    const dx = target.x - rover.position.x, dz = target.z - rover.position.z;
    const d = Math.hypot(dx, dz);
    want = d > 16 ? 1 : 0;
    // Pivot -Z points at the target.
    const yaw = Math.atan2(-dx, -dz);
    const cur = arrowPivot.rotation.y;
    const diff = Math.atan2(Math.sin(yaw - cur), Math.cos(yaw - cur));
    arrowPivot.rotation.y = cur + diff * Math.min(1, dt * 8);
  }
  arrowFade += (want - arrowFade) * Math.min(1, dt * 4);
  arrowPivot.visible = arrowFade > 0.02;
  arrowPivot.position.set(rover.position.x, 0.12, rover.position.z);
  arrow.position.z = -6.5 - Math.sin(t * 4) * 0.45;
  arrow.material.opacity = arrowFade * (0.75 + Math.sin(t * 4) * 0.2);
}
