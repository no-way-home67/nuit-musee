// The visitor's hover-rover, its AI companion orb (ECHO), input and follow camera.
import { THREE, CANNON, scene, camera, world, roverMat, mesh, toon, glow, canvas, reducedMotion, loadModel, fit } from './core.js';

export const input = { fwd: 0, turn: 0, boost: false, stick: null, locked: false };

// ---------- Rover model (built from primitives, toy proportions) ----------
export const rover = new THREE.Group();
const body = new THREE.Group();
rover.add(body);
const shell = mesh(new THREE.CapsuleGeometry(1.05, 1.4, 6, 14), toon('#ff7a45'), { y: 1.05, parent: body });
shell.rotation.x = Math.PI / 2;
shell.scale.set(1, 1, 0.72);
const canopy = mesh(new THREE.SphereGeometry(0.75, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), toon('#1d1a2f', { transparent: true, opacity: 0.85 }), { y: 1.55, z: -0.15, parent: body });
canopy.scale.set(1, 0.8, 1.2);
mesh(new THREE.TorusGeometry(1.15, 0.18, 8, 28), toon('#fff8ee'), { y: 0.75, parent: body }).rotation.x = Math.PI / 2;
const skirt = mesh(new THREE.CylinderGeometry(1.0, 0.75, 0.25, 24), glow('#3de0d0', 1.2), { y: 0.42, parent: body, cast: false });
// Pods on the sides
for (const s of [-1, 1]) {
  const pod = mesh(new THREE.CapsuleGeometry(0.32, 1.1, 4, 10), toon('#fff8ee'), { x: s * 1.2, y: 0.85, z: 0.25, parent: body });
  pod.rotation.x = Math.PI / 2;
  mesh(new THREE.CircleGeometry(0.22, 16), glow('#ffd23f', 1.5), { x: s * 1.2, y: 0.85, z: -0.5, parent: body, cast: false }).rotation.y = Math.PI;
}
const antenna = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), toon('#1d1a2f'), { x: 0.5, y: 2.0, z: 0.7, parent: body });
mesh(new THREE.SphereGeometry(0.16, 10, 8), glow('#ff3d6e'), { x: 0.5, y: 2.6, z: 0.7, parent: body, cast: false });
antenna.rotation.x = 0.25;
// Soft blob shadow under the hover pad (reads well even far from the shadow camera).
const blob = mesh(new THREE.CircleGeometry(1.4, 24), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false }), { y: 0.02, cast: false, receive: false, parent: rover });
blob.rotation.x = -Math.PI / 2;
scene.add(rover);

// The real vehicle: the Space Kit rover. Primitives above stay as a fallback until it loads.
const wheels = [];
loadModel('/models/kit/rover-1.glb').then((g) => {
  const model = fit(g.scene.clone(), 3.4);
  model.rotation.y = Math.PI;
  model.position.y = -0.15;
  body.children.forEach((c) => (c.visible = false));
  body.add(model);
  model.updateMatrixWorld(true);
  // Re-pivot each wheel on its own centre so it can spin.
  const found = [];
  model.traverse((o) => { if (/^wheel/i.test(o.name) && o.isObject3D) found.push(o); });
  for (const w of found) {
    const box = new THREE.Box3().setFromObject(w);
    const centre = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const pivot = new THREE.Group();
    w.parent.add(pivot);
    pivot.position.copy(w.parent.worldToLocal(centre.clone()));
    pivot.attach(w);
    const axis = size.x <= size.y && size.x <= size.z ? 'x' : size.z <= size.y ? 'z' : 'y';
    wheels.push({ pivot, axis });
  }
}).catch(() => {});

// Physics: a sphere that never rotates; yaw is purely visual so the rover can't tip over.
export const roverBody = new CANNON.Body({ mass: 6, material: roverMat, shape: new CANNON.Sphere(1.05), fixedRotation: true, linearDamping: 0.05 });
roverBody.position.set(0, 1.05, 30);
roverBody.allowSleep = false;
world.addBody(roverBody);
export const roverState = { yaw: 0, speed: 0 };

// ---------- ECHO, the AI orb ----------
export const echoOrb = new THREE.Group();
const orbCore = mesh(new THREE.SphereGeometry(0.42, 24, 16), glow('#3de0d0', 1.3), { cast: false, parent: echoOrb });
const orbRing = mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 32), glow('#c8fff8', 1.2), { cast: false, parent: echoOrb });
const orbLight = new THREE.PointLight('#3de0d0', 6, 8, 2);
echoOrb.add(orbLight);
scene.add(echoOrb);
export const echoState = { awake: false, home: new THREE.Vector3(), talking: false };

// ---------- Keyboard ----------
const keys = new Set();
const map = { ArrowUp: 'f', KeyW: 'f', KeyZ: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', KeyQ: 'l', ArrowRight: 'r', KeyD: 'r' };
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input,textarea')) return;
  if (map[e.code]) { keys.add(map[e.code]); if (e.target === canvas || e.target === document.body) e.preventDefault(); }
  if (e.key === 'Shift') input.boost = true;
});
addEventListener('keyup', (e) => {
  if (map[e.code]) keys.delete(map[e.code]);
  if (e.key === 'Shift') input.boost = false;
});
addEventListener('blur', () => keys.clear());

// ---------- Touch joystick ----------
const stick = document.getElementById('stick');
const knob = document.getElementById('stick-knob');
if (stick) {
  let id = null;
  const move = (e) => {
    const r = stick.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy), max = r.width / 2;
    if (len > max) { dx *= max / len; dy *= max / len; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    input.stick = { x: dx / max, y: dy / max };
  };
  stick.addEventListener('pointerdown', (e) => { id = e.pointerId; stick.setPointerCapture(id); move(e); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  const end = () => { id = null; input.stick = null; knob.style.transform = ''; };
  stick.addEventListener('pointerup', end);
  stick.addEventListener('pointercancel', end);
}

// ---------- Camera rig ----------
export const cam = { azimuth: Math.PI * 0.22, dist: 54, elev: 0.6, target: new THREE.Vector3(0, 0, 30), override: null };
let drag = null;
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; });
addEventListener('pointermove', (e) => {
  if (!drag || cam.override) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  if (drag.moved > 6 && !cam.inspecting) {
    cam.azimuth -= dx * 0.005;
    cam.elev = THREE.MathUtils.clamp(cam.elev + dy * 0.003, 0.35, 1.2);
  }
  drag.x = e.clientX; drag.y = e.clientY;
});
addEventListener('pointerup', () => { setTimeout(() => (drag = null), 0); });
export const wasDrag = () => drag && drag.moved > 6;
canvas.addEventListener('wheel', (e) => { cam.dist = THREE.MathUtils.clamp(cam.dist + e.deltaY * 0.03, 28, 95); }, { passive: true });

const camPos = new THREE.Vector3(0, 20, 55);
const look = new THREE.Vector3();
export function updateCamera(dt) {
  const k = 1 - Math.pow(0.0015, dt);
  if (cam.override) {
    camPos.lerp(cam.override.pos, 1 - Math.pow(0.02, dt));
    look.lerp(cam.override.look, 1 - Math.pow(0.02, dt));
  } else {
    cam.target.lerp(rover.position, k);
    // Pull back a little at speed, like a long lens breathing.
    cam.zoom = THREE.MathUtils.lerp(cam.zoom ?? 1, 1 + 0.25 * THREE.MathUtils.smoothstep(Math.abs(roverState.speed), 6, 26), 1 - Math.pow(0.1, dt));
    // Opening shot: start high and far, settle behind the rover.
    if (cam.intro > 0) cam.intro = Math.max(0, cam.intro - dt / 3.2);
    const io = cam.intro > 0 ? cam.intro * cam.intro * (3 - 2 * cam.intro) : 0;
    const dist = cam.dist * cam.zoom * (1 + io * 1.8);
    const elev = cam.elev + io * 0.45;
    const h = Math.cos(elev) * dist, v = Math.sin(elev) * dist;
    const want = new THREE.Vector3(cam.target.x + Math.sin(cam.azimuth) * h, cam.target.y + v, cam.target.z + Math.cos(cam.azimuth) * h);
    camPos.lerp(want, k);
    look.lerp(cam.target, k);
  }
  camera.position.copy(camPos);
  camera.lookAt(look);
}
export function snapCamera() {
  cam.target.copy(rover.position);
  const io = cam.intro > 0 ? 1 : 0;
  const dist = cam.dist * (1 + io * 1.8), elev = cam.elev + io * 0.45;
  const h = Math.cos(elev) * dist, v = Math.sin(elev) * dist;
  camPos.set(rover.position.x + Math.sin(cam.azimuth) * h, v, rover.position.z + Math.cos(cam.azimuth) * h);
  look.copy(rover.position);
}

// ---------- Driving ----------
const MAX = 17, BOOST = 27;
export function updateRover(dt, t) {
  let throttle = 0, steer = 0;
  if (!input.locked) {
    throttle = (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0);
    steer = (keys.has('l') ? 1 : 0) - (keys.has('r') ? 1 : 0);
    if (input.stick && Math.hypot(input.stick.x, input.stick.y) > 0.2) {
      // Joystick points where to go on screen; rover turns toward that heading.
      const want = cam.azimuth + Math.atan2(-input.stick.x, -input.stick.y);
      let d = want - roverState.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      steer = THREE.MathUtils.clamp(d * 2.5, -1, 1);
      throttle = Math.min(1, Math.hypot(input.stick.x, input.stick.y)) * (Math.abs(d) > 2.2 ? 0.3 : 1);
    }
  }
  const max = input.boost ? BOOST : MAX;
  const turnRate = 2.6 * (0.35 + 0.65 * Math.min(1, Math.abs(roverState.speed) / 8));
  roverState.yaw += steer * turnRate * dt * (roverState.speed < -0.5 ? -1 : 1) + (steer && Math.abs(roverState.speed) < 0.5 ? steer * 1.6 * dt : 0);
  const target = throttle * (throttle < 0 ? max * 0.55 : max);
  roverState.speed += (target - roverState.speed) * (1 - Math.pow(throttle ? 0.15 : 0.02, dt));

  const fx = -Math.sin(roverState.yaw), fz = -Math.cos(roverState.yaw);
  const v = roverBody.velocity;
  // Blend physics velocity toward desired heading velocity, keeping collisions' push-back.
  const blend = 1 - Math.pow(0.0005, dt);
  v.x += (fx * roverState.speed - v.x) * blend;
  v.z += (fz * roverState.speed - v.z) * blend;
  if (input.locked) { v.x *= 0.8; v.z *= 0.8; }

  rover.position.set(roverBody.position.x, roverBody.position.y - 1.05, roverBody.position.z);
  rover.rotation.y = roverState.yaw;
  // Toy feel: hover bob, lean into turns, nose dips when accelerating.
  // Suspension: a small bounce that grows with speed.
  const bob = reducedMotion ? 0 : Math.sin(t * 14) * 0.025 * Math.min(1, Math.abs(roverState.speed) / 10);
  body.position.y = 0.15 + bob;
  for (const w of wheels) w.pivot.rotation[w.axis] -= roverState.speed * dt * 1.6;
  body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, -steer * Math.min(1, Math.abs(roverState.speed) / 10) * 0.22, 0.12);
  body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, -(target - roverState.speed) * 0.006, 0.1);
  skirt.material.color.setScalar(1).set('#3de0d0').multiplyScalar(1 + Math.abs(roverState.speed) / 12);
}

export function placeRover(x, z, yaw = roverState.yaw) {
  roverBody.position.set(x, 1.05, z);
  roverBody.velocity.setZero();
  roverState.yaw = yaw;
  roverState.speed = 0;
  rover.position.set(x, 0, z);
}

const tmp = new THREE.Vector3();
export function updateEcho(dt, t) {
  let goal;
  if (echoState.awake) {
    // Floats above-behind the rover's shoulder.
    goal = tmp.set(
      rover.position.x + Math.sin(roverState.yaw) * 1.6 + Math.cos(roverState.yaw) * 1.8,
      3.4 + Math.sin(t * 2.2) * 0.25,
      rover.position.z + Math.cos(roverState.yaw) * 1.6 - Math.sin(roverState.yaw) * 1.8);
    echoOrb.position.lerp(goal, 1 - Math.pow(0.01, dt));
  } else {
    echoOrb.position.copy(echoState.home).y += Math.sin(t * 1.5) * 0.15;
  }
  orbRing.rotation.x = t * 1.3;
  orbRing.rotation.y = t * 0.9;
  const s = echoState.talking ? 1 + Math.sin(t * 22) * 0.08 : 1;
  orbCore.scale.setScalar(s);
  orbLight.intensity = echoState.awake ? 6 : 3 + Math.sin(t * 3) * 2;
}
