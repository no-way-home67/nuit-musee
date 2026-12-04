// One interaction system for the whole world: proximity zones, key/tap/click activation, raycast picking.
import { THREE, camera, canvas } from './core.js';
import { rover, wasDrag } from './rover.js';
import { setPrompt, say } from './ui.js';

const spots = [];   // { pos, radius, label(), act(), enabled(), meshes[] }
const zones = [];   // { pos, radius, enter(), exit(), inside }

export function addSpot(spot) {
  spot.enabled ??= () => true;
  spot.meshes ??= [];
  spots.push(spot);
  for (const m of spot.meshes) m.traverse((o) => (o.userData.spot = spot));
  return spot;
}
export function addPickable(spot, obj) { spot.meshes.push(obj); obj.traverse((o) => (o.userData.spot = spot)); }
export function addZone(zone) { zone.inside = false; zones.push(zone); return zone; }

export const interactState = { current: null, blocked: false };

function dist2(p) { const dx = p.x - rover.position.x, dz = p.z - rover.position.z; return dx * dx + dz * dz; }

export function updateInteractions() {
  for (const z of zones) {
    const inside = dist2(z.pos) < z.radius * z.radius;
    if (inside !== z.inside) { z.inside = inside; (inside ? z.enter : z.exit)?.(); }
    if (inside) z.stay?.();
  }
  if (interactState.blocked) { setPrompt(null); interactState.current = null; return; }
  let best = null, bd = Infinity;
  for (const s of spots) {
    if (!s.enabled()) continue;
    const d = dist2(s.pos);
    if (d < s.radius * s.radius && d < bd) { bd = d; best = s; }
  }
  interactState.current = best;
  if (best) setPrompt(typeof best.label === 'function' ? best.label() : best.label, () => activate(best));
  else setPrompt(null);
}

export function activate(spot = interactState.current) {
  if (!spot || interactState.blocked) return;
  spot.act();
}

addEventListener('keydown', (e) => {
  if ((e.code === 'KeyE' || e.key === 'Enter') && !e.repeat && (e.target === canvas || e.target === document.body)) { e.preventDefault(); activate(); }
});
document.getElementById('touch-action')?.addEventListener('click', () => activate());

// Clicking an object: interact if close, otherwise ECHO tells you to come closer.
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
canvas.addEventListener('click', (e) => {
  if (wasDrag() || interactState.blocked) return;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const meshes = spots.filter((s) => s.enabled()).flatMap((s) => s.meshes);
  const hit = ray.intersectObjects(meshes, true)[0];
  const spot = hit?.object.userData.spot;
  if (!spot) return;
  if (dist2(spot.pos) < (spot.radius + 4) ** 2) spot.act();
  else say(spot.far ?? 'Rapproche-toi en rover, je ne capte rien d’ici.', { interrupt: true });
});
let lastHover = 0;
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || performance.now() - lastHover < 120) return;
  lastHover = performance.now();
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const meshes = spots.filter((s) => s.enabled()).flatMap((s) => s.meshes);
  canvas.style.cursor = meshes.length && ray.intersectObjects(meshes, true).length ? 'pointer' : '';
});
