// Hand-built exhibit pieces for ideas no stock model shows well (fusion, DNA, a black hole, a virus…).
// Each builder returns { obj, update(t, dt) } sized to stand ~3.3 units tall on a pedestal.
import { THREE, mesh, toon, glow, rbox, loadModel, fit } from './core.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const TAU = Math.PI * 2;
const add = (parent, geo, mat, x = 0, y = 0, z = 0) => mesh(geo, mat, { x, y, z, parent });
const additive = (color, opacity = 0.9) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

// 2022 · 192 lasers converge on a pea-sized capsule.
function ignitionFusion() {
  const g = new THREE.Group();
  const shell = add(g, new THREE.SphereGeometry(1.25, 48, 32, 0, TAU * 0.78), toon('#d9dde8', { side: THREE.DoubleSide }), 0, 1.6, 0);
  shell.rotation.y = 0.9;
  add(g, new THREE.CylinderGeometry(0.5, 0.8, 0.4, 32), toon('#3a3f5c'), 0, 0.2, 0);
  add(g, new THREE.CylinderGeometry(0.12, 0.12, 0.25, 12), toon('#3a3f5c'), 0, 0.45, 0);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU, e = (i % 2 ? 0.45 : -0.25);
    const p = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(1.3);
    const port = add(g, new THREE.CylinderGeometry(0.09, 0.12, 0.28, 12), toon('#8d93ad'), p.x, 1.6 + p.y, p.z);
    port.lookAt(0, 1.6, 0); port.rotateX(Math.PI / 2);
  }
  const beams = new THREE.Group(); beams.position.y = 1.6; g.add(beams);
  for (let i = 0; i < 24; i++) {
    const dir = new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.9, Math.random() - 0.5).normalize();
    const b = add(beams, new THREE.CylinderGeometry(0.012, 0.012, 1.2, 4), additive('#7ef7ff', 0.7));
    b.position.copy(dir.clone().multiplyScalar(0.62));
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }
  const core = add(g, new THREE.SphereGeometry(0.09, 16, 12), glow('#fff3c4', 3), 0, 1.6, 0);
  const flash = add(g, new THREE.SphereGeometry(0.3, 24, 16), additive('#ffb36b', 0.0), 0, 1.6, 0);
  return { obj: g, update(t) {
    const k = (t % 3) / 3;
    beams.children.forEach((b) => (b.material.opacity = k < 0.6 ? 0.15 + k : 0.05));
    flash.material.opacity = k > 0.6 && k < 0.75 ? 1 - (k - 0.6) / 0.15 : 0;
    flash.scale.setScalar(1 + (k > 0.6 ? (k - 0.6) * 8 : 0));
    core.scale.setScalar(1 + (k > 0.6 && k < 0.75 ? 1.5 : 0));
  } };
}

// 2041 · a tokamak: a torus of magnets holding a ribbon of plasma.
function fusionPlant() {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(1.7, 1.8, 0.3, 48), toon('#3a3f5c'), 0, 0.15, 0);
  const torus = add(g, new THREE.TorusGeometry(1.05, 0.42, 32, 64), toon('#cfd5e6'), 0, 1.35, 0);
  torus.rotation.x = Math.PI / 2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    const coil = add(g, new THREE.TorusGeometry(0.5, 0.07, 10, 24), toon(i % 2 ? '#f2a640' : '#e07b2f'), Math.cos(a) * 1.05, 1.35, Math.sin(a) * 1.05);
    coil.rotation.y = -a;
  }
  const plasma = add(g, new THREE.TorusGeometry(1.05, 0.16, 16, 96), additive('#ff6ad5', 0.95), 0, 1.35, 0);
  plasma.rotation.x = Math.PI / 2;
  const halo = add(g, new THREE.TorusGeometry(1.05, 0.3, 16, 96), additive('#8f7bff', 0.25), 0, 1.35, 0);
  halo.rotation.x = Math.PI / 2;
  add(g, new THREE.CylinderGeometry(0.3, 0.36, 2.2, 24), toon('#8d93ad'), 0, 1.4, 0);
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.26, 0.38, 1.2, 24), toon('#e8ecf5'), s * 1.55, 0.9, -0.9);
  return { obj: g, update(t) {
    plasma.rotation.z = t * 2;
    plasma.material.opacity = 0.75 + Math.sin(t * 9) * 0.2;
    halo.scale.setScalar(1 + Math.sin(t * 4) * 0.04);
  } };
}

// 2034 · kelp forests farmed in the open ocean.
function oceanFarm() {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(1.7, 1.7, 0.25, 48), toon('#2e7fa8'), 0, 0.12, 0);
  const water = add(g, new THREE.CylinderGeometry(1.68, 1.68, 2.6, 48, 1, true), new THREE.MeshBasicMaterial({ color: '#6fd6e8', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }), 0, 1.55, 0);
  water.castShadow = false;
  add(g, new THREE.CylinderGeometry(1.7, 1.7, 0.04, 48), new THREE.MeshBasicMaterial({ color: '#bff6ff', transparent: true, opacity: 0.45, depthWrite: false }), 0, 2.85, 0);
  const ropes = [];
  for (let r = -1; r <= 1; r++) {
    add(g, new THREE.CylinderGeometry(0.02, 0.02, 2.8, 6), toon('#e9d9b5'), r * 0.8, 2.75, 0).rotation.z = Math.PI / 2;
    for (const s of [-1.3, 1.3]) add(g, new THREE.SphereGeometry(0.14, 16, 12), toon('#ff8a3d'), r * 0.8, 2.85, s);
    for (let k = 0; k < 6; k++) {
      const blade = new THREE.Group();
      blade.position.set(r * 0.8 + (Math.random() - 0.5) * 0.2, 2.7, -1.1 + k * 0.45);
      g.add(blade);
      for (let s = 0; s < 6; s++) {
        const leaf = add(blade, new THREE.PlaneGeometry(0.22, 0.42), toon(s % 2 ? '#7fae3a' : '#a3c94a', { side: THREE.DoubleSide }), 0, -0.2 - s * 0.38, 0);
        leaf.rotation.y = s * 0.9;
      }
      ropes.push(blade);
    }
  }
  return { obj: g, update(t) { ropes.forEach((b, i) => { b.rotation.x = Math.sin(t * 1.2 + i) * 0.12; b.rotation.z = Math.cos(t * 0.9 + i * 0.7) * 0.1; }); } };
}

// 2012 · CRISPR: a chunky double helix, with Cas9 opening a gap to cut it.
function crispr() {
  const g = new THREE.Group();
  const helix = new THREE.Group(); helix.position.y = 0.3; g.add(helix);
  const bases = ['#ff6b6b', '#ffd23f', '#3de0d0', '#8f7bff'];
  const N = 22;
  for (let i = 0; i < N; i++) {
    const y = i * 0.13, a = i * 0.48;
    const p1 = new THREE.Vector3(Math.cos(a) * 0.55, y, Math.sin(a) * 0.55), p2 = p1.clone().setX(-p1.x).setZ(-p1.z);
    add(helix, new THREE.SphereGeometry(0.085, 16, 12), toon('#f3f0ff'), p1.x, p1.y, p1.z);
    add(helix, new THREE.SphereGeometry(0.085, 16, 12), toon('#f3f0ff'), p2.x, p2.y, p2.z);
    if (i >= 10 && i <= 11) continue; // the cut
    const rung = add(helix, new THREE.CylinderGeometry(0.04, 0.04, 1.1, 8), toon(bases[i % 4]), 0, y, 0);
    rung.rotation.z = Math.PI / 2; rung.rotation.y = -a;
  }
  // Cas9: a soft two-lobed protein clamping the strand.
  const cas = new THREE.Group(); cas.position.y = 0.3 + 10.5 * 0.13; g.add(cas);
  const l1 = add(cas, new THREE.SphereGeometry(0.42, 32, 24), toon('#ff7a45'), 0.35, 0, 0);
  const l2 = add(cas, new THREE.SphereGeometry(0.36, 32, 24), toon('#ffb067'), -0.35, 0.05, 0);
  l1.scale.set(1, 0.8, 1.1); l2.scale.set(1, 0.85, 1);
  const guide = add(cas, new THREE.TorusGeometry(0.5, 0.025, 8, 40, Math.PI * 1.4), glow('#3de0d0', 1.8), 0, 0, 0);
  guide.rotation.x = Math.PI / 2;
  return { obj: g, update(t) {
    helix.rotation.y = t * 0.4;
    const s = Math.sin(t * 2);
    l1.position.x = 0.35 + s * 0.06; l2.position.x = -0.35 - s * 0.06;
    guide.rotation.z = t * 1.5;
  } };
}

// 2031 · a flu virus covered in spikes, with universal antibodies latched on.
function fluVirus() {
  const g = new THREE.Group();
  const v = new THREE.Group(); v.position.y = 1.6; g.add(v);
  add(v, new THREE.IcosahedronGeometry(0.85, 4), toon('#ffcf9a'));
  const pts = new THREE.IcosahedronGeometry(1, 2).attributes.position;
  const seen = new Set();
  for (let i = 0; i < pts.count; i++) {
    const p = new THREE.Vector3().fromBufferAttribute(pts, i).normalize();
    const key = p.toArray().map((n) => n.toFixed(2)).join();
    if (seen.has(key)) continue; seen.add(key);
    const spike = new THREE.Group(); spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p); v.add(spike);
    const isNA = seen.size % 5 === 0;
    add(spike, new THREE.CylinderGeometry(0.03, 0.04, 0.3, 8), toon('#e85d75'), 0, 0.95, 0);
    add(spike, isNA ? new THREE.BoxGeometry(0.14, 0.14, 0.14) : new THREE.SphereGeometry(0.075, 12, 10), toon(isNA ? '#8f7bff' : '#ff6b6b'), 0, 1.12, 0);
    if (seen.size % 7 === 0) { // antibody: a little Y
      const ab = new THREE.Group(); ab.position.y = 1.3; spike.add(ab);
      add(ab, new THREE.CylinderGeometry(0.025, 0.025, 0.25, 6), toon('#3de0d0'), 0, 0.12, 0);
      for (const s of [-1, 1]) { const arm = add(ab, new THREE.CylinderGeometry(0.025, 0.025, 0.2, 6), toon('#3de0d0'), s * 0.07, 0.3, 0); arm.rotation.z = -s * 0.6; }
    }
  }
  return { obj: g, update(t) { v.rotation.y = t * 0.3; v.rotation.x = Math.sin(t * 0.4) * 0.2; v.position.y = 1.6 + Math.sin(t * 1.3) * 0.08; } };
}

// 2019 · a black hole: a dark shadow inside a glowing, Doppler-bright ring.
function blackHole() {
  const g = new THREE.Group();
  const c = new THREE.Group(); c.position.y = 1.7; c.rotation.x = 0.35; g.add(c);
  add(c, new THREE.SphereGeometry(0.55, 48, 32), new THREE.MeshBasicMaterial({ color: '#000000' }));
  const diskMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float uTime; varying vec3 vP;
      void main(){
        float r = length(vP.xy); float a = atan(vP.y, vP.x);
        float band = smoothstep(0.62, 0.75, r) * (1. - smoothstep(1.0, 1.55, r));
        float swirl = 0.65 + 0.35 * sin(a * 6. - uTime * 3. + r * 10.);
        float doppler = 0.55 + 0.75 * max(0., cos(a));
        vec3 col = mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.92, 0.7), smoothstep(1.2, 0.7, r));
        gl_FragColor = vec4(col * band * swirl * doppler * 2.2, band);
      }`,
  });
  const disk = add(c, new THREE.RingGeometry(0.6, 1.6, 128, 4), diskMat);
  disk.rotation.x = -Math.PI / 2 + 0.05;
  const photon = add(c, new THREE.TorusGeometry(0.62, 0.035, 12, 96), additive('#ffd9a0', 1));
  photon.rotation.x = -0.35;
  add(g, new THREE.CylinderGeometry(0.06, 0.12, 1.2, 12), toon('#3a3f5c'), 0, 0.6, 0);
  return { obj: g, update(t) { diskMat.uniforms.uTime.value = t; } };
}

// 2015 · a booster returns and lands upright on a floating platform.
function reusableRocket() {
  const g = new THREE.Group();
  add(g, rbox(2.6, 0.25, 1.8, 0.08), toon('#3a3f5c'), 0, 0.12, 0);
  const pad = add(g, new THREE.RingGeometry(0.4, 0.55, 32), glow('#ffd23f', 1.6), 0, 0.26, 0); pad.rotation.x = -Math.PI / 2;
  const r = new THREE.Group(); g.add(r);
  add(r, new THREE.CylinderGeometry(0.22, 0.22, 2.4, 32), toon('#f4f4f8'), 0, 1.55, 0);
  add(r, new THREE.CylinderGeometry(0.225, 0.225, 0.25, 32), toon('#1d1a2f'), 0, 2.55, 0);
  add(r, new THREE.CylinderGeometry(0.26, 0.24, 0.3, 32), toon('#3a3f5c'), 0, 0.4, 0);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const leg = add(r, new THREE.BoxGeometry(0.06, 0.9, 0.12), toon('#1d1a2f'), Math.cos(a) * 0.42, 0.4, Math.sin(a) * 0.42);
    leg.rotation.z = Math.cos(a) * 0.5; leg.rotation.x = -Math.sin(a) * 0.5;
    const fin = add(r, new THREE.BoxGeometry(0.28, 0.03, 0.22), toon('#8d93ad'), Math.cos(a) * 0.3, 2.62, Math.sin(a) * 0.3);
    fin.rotation.y = -a;
  }
  const flame = add(r, new THREE.ConeGeometry(0.2, 0.9, 16, 1, true), additive('#ffb347', 0.9), 0, -0.15, 0);
  flame.rotation.x = Math.PI;
  return { obj: g, update(t) {
    const k = (t % 6) / 6;
    const h = k < 0.55 ? (1 - k / 0.55) ** 2 * 2.2 : 0;
    r.position.y = h;
    flame.visible = k < 0.58;
    flame.scale.y = 0.7 + Math.random() * 0.5;
  } };
}

// 2036 · Séléné, the permanent lunar base, built from the space kit.
function moonBase() {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(1.75, 1.85, 0.3, 48), toon('#b9bcc8'), 0, 0.15, 0);
  for (let i = 0; i < 6; i++) { const cr = add(g, new THREE.RingGeometry(0.1, 0.18, 20), toon('#9a9daa'), Math.cos(i * 1.7) * 1.3, 0.31, Math.sin(i * 2.3) * 1.2); cr.rotation.x = -Math.PI / 2; }
  const parts = [['base-large-1', 1.3, -0.3, 0.3, 0], ['geodesic-dome-1', 0.9, 0.9, -0.5, 0], ['solar-panel-structure-1', 0.9, -0.9, -0.9, 0.6], ['roof-radar-1', 0.6, 0.9, 0.9, 0]];
  for (const [name, size, x, z, ry] of parts) {
    loadModel(`/models/kit/${name}.glb`).then((m) => { const o = fit(m.scene.clone(), size); o.position.set(x, 0.3, z); o.rotation.y = ry; g.add(o); }).catch(() => {});
  }
  let mixer = null;
  loadModel('/models/kit/astronaut-1.glb').then((m) => {
    const a = SkeletonUtils.clone(m.scene);
    const o = fit(a, 0.7, { by: 'height' }); o.position.set(0.2, 0.3, 1.1); g.add(o);
    const clip = m.animations.find((c) => /wave/i.test(c.name)) || m.animations[0];
    if (clip) { mixer = new THREE.AnimationMixer(a); mixer.clipAction(clip).play(); }
  }).catch(() => {});
  const earth = add(g, new THREE.SphereGeometry(0.3, 32, 24), toon('#4f8fe0'), -1.2, 2.9, -0.6);
  add(earth, new THREE.SphereGeometry(0.31, 32, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.25 }));
  return { obj: g, update(t, dt) { mixer?.update(dt); earth.rotation.y = t * 0.3; } };
}

// 2030 · real-time translation: two earbuds and a sentence changing language between them.
function translation() {
  const g = new THREE.Group();
  const bud = (x, color) => {
    const b = new THREE.Group(); b.position.set(x, 1.5, 0); g.add(b);
    add(b, new THREE.SphereGeometry(0.32, 32, 24), toon(color));
    const stem = add(b, new THREE.CapsuleGeometry(0.1, 0.5, 8, 16), toon(color), 0, -0.4, 0.05); stem.rotation.x = 0.2;
    add(b, new THREE.CylinderGeometry(0.16, 0.16, 0.06, 24), toon('#1d1a2f'), 0, 0, 0.3).rotation.x = Math.PI / 2;
    return b;
  };
  const a = bud(-1.1, '#f4f4f8'), b = bud(1.1, '#f4f4f8');
  a.rotation.y = 0.6; b.rotation.y = -0.6;
  const words = ['Bonjour', 'Hello', 'Hola', 'Ciao', 'Hallo', 'Olá'];
  const tex = words.map((w) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 96;
    const x = c.getContext('2d'); x.fillStyle = '#fff8ee'; x.beginPath(); x.roundRect(4, 4, 248, 80, 40); x.fill();
    x.fillStyle = '#1d1a2f'; x.font = '800 44px ui-rounded, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(w, 128, 46);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  const bubble = add(g, new THREE.PlaneGeometry(1.1, 0.41), new THREE.MeshBasicMaterial({ map: tex[0], transparent: true }), 0, 2.35, 0);
  const waves = [];
  for (let i = 0; i < 4; i++) { const w = add(g, new THREE.TorusGeometry(0.2, 0.02, 8, 32, Math.PI), additive('#3de0d0', 0.8), 0, 1.55, 0); w.rotation.z = -Math.PI / 2; waves.push(w); }
  add(g, new THREE.CylinderGeometry(0.06, 0.1, 1.2, 12), toon('#3a3f5c'), -1.1, 0.6, 0);
  add(g, new THREE.CylinderGeometry(0.06, 0.1, 1.2, 12), toon('#3a3f5c'), 1.1, 0.6, 0);
  return { obj: g, update(t) {
    bubble.material.map = tex[Math.floor(t / 1.6) % tex.length];
    bubble.position.x = Math.sin(t * 1.96) * 0.15;
    waves.forEach((w, i) => { const k = ((t * 0.8 + i / 4) % 1); w.position.x = -0.8 + k * 1.6; w.material.opacity = Math.sin(k * Math.PI) * 0.9; w.scale.setScalar(0.6 + k); });
  } };
}

// 2012 · deep learning: layers of neurons lighting up above a GPU chip.
function deepLearning() {
  const g = new THREE.Group();
  add(g, rbox(2.4, 0.3, 2.4, 0.08), toon('#1d1a2f'), 0, 0.15, 0);
  add(g, rbox(1.2, 0.18, 1.2, 0.06), toon('#3a3f5c'), 0, 0.38, 0);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
    add(g, new THREE.BoxGeometry(0.08, 0.05, 0.4), toon('#ffd23f'), -0.9 + i * 0.26, 0.3, s * 1.05);
    add(g, new THREE.BoxGeometry(0.4, 0.05, 0.08), toon('#ffd23f'), s * 1.05, 0.3, -0.9 + i * 0.26);
  }
  const layers = [4, 6, 6, 3];
  const nodes = [];
  layers.forEach((n, li) => {
    for (let k = 0; k < n; k++) {
      const p = new THREE.Vector3((k - (n - 1) / 2) * 0.42, 1.0 + li * 0.55, 0);
      nodes.push({ m: add(g, new THREE.SphereGeometry(0.09, 16, 12), glow('#3de0d0', 1.2), p.x, p.y, p.z), li, p });
    }
  });
  const lines = [];
  for (const a of nodes) for (const b of nodes) if (b.li === a.li + 1) {
    const geo = new THREE.BufferGeometry().setFromPoints([a.p, b.p]);
    const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#8f7bff', transparent: true, opacity: 0.35 }));
    g.add(l); lines.push({ l, li: a.li });
  }
  return { obj: g, update(t) {
    const wave = (t * 1.5) % 5;
    nodes.forEach((n) => n.m.material.color.set('#3de0d0').multiplyScalar(Math.abs(n.li - wave) < 0.6 ? 3 : 1));
    lines.forEach((x) => (x.l.material.opacity = Math.abs(x.li + 0.5 - wave) < 0.6 ? 0.9 : 0.25));
  } };
}

export const BUILDERS = {
  'ignition-fusion': ignitionFusion,
  'centrale-fusion': fusionPlant,
  'fermes-oceaniques': oceanFarm,
  'crispr-cas9': crispr,
  'vaccin-grippe-universel': fluVirus,
  'image-trou-noir': blackHole,
  'atterrissage-fusee': reusableRocket,
  'base-lunaire': moonBase,
  'traduction-universelle': translation,
  'deep-learning-imagenet': deepLearning,
};
