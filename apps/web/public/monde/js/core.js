// Shared rendering context, painted materials, sky/fog, post-processing, physics and asset management.
// Look: soft "painted" shading with tinted (never black) shadows, a screen-space gradient sky that the fog
// melts into, gentle bloom on emissives and a tilt-shift blur. Techniques inspired by Bruno Simon's
// MIT-licensed folio-2025, reimplemented here for WebGL.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export { THREE, CANNON };

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || matchMedia('(pointer: coarse)').matches;

// ---------- Renderer / scene ----------
export const canvas = document.getElementById('scene');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, lowPower ? 1 : 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

export const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#ffffff', 90, 230);

export const camera = new THREE.PerspectiveCamera(25, innerWidth / innerHeight, 1, 1600);

// ---------- Shared uniforms: one set drives every material ----------
export const U = {
  uTime: { value: 0 },
  uRes: { value: new THREE.Vector2(innerWidth, innerHeight) },
  uLightDir: { value: new THREE.Vector3(-0.55, 0.75, -0.4).normalize() },
  uLightColor: { value: new THREE.Color('#fff0dc') },
  uLightIntensity: { value: 1.15 },
  uShadowColor: { value: new THREE.Color('#6b4cff') },
  uGround: { value: new THREE.Color('#a6c94a') },
  uSkyA: { value: new THREE.Color('#9ce8ff') },
  uSkyB: { value: new THREE.Color('#ffc7a8') },
  uStars: { value: 0 },
};

// GLSL shared by everything: the screen gradient that is both the sky and the fog colour.
const SKY_GLSL = /* glsl */`
  uniform vec2 uRes; uniform vec3 uSkyA; uniform vec3 uSkyB;
  vec3 skyGradient(vec2 frag) {
    vec2 uv = frag / uRes;
    float d = length((uv - vec2(0.5, 1.05)) * vec2(uRes.x / uRes.y, 1.0) * 0.8);
    return mix(uSkyA, uSkyB, smoothstep(0.15, 1.1, d));
  }`;
const FOG_GLSL = /* glsl */`
  #ifdef USE_FOG
    float fogF = smoothstep(fogNear, fogFar, vFogDepth);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, skyGradient(gl_FragCoord.xy), fogF);
  #endif`;

function linkUniforms(shader, extra = {}) { Object.assign(shader.uniforms, U, extra); }

// The painted material: unlit colour × warm light, soft terminator, tinted cast shadows, ground bounce.
function patchPaint(mat, { foliage = false, emissiveBoost = 0 } = {}) {
  mat.onBeforeCompile = (shader) => {
    linkUniforms(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWNormal; varying vec3 vWPos; uniform float uTime;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${foliage ? `{ vec4 wq = modelMatrix * vec4(transformed, 1.0);
          float w = sin(uTime * 1.7 + wq.x * 0.35 + wq.z * 0.2) * 0.5 + sin(uTime * 2.9 + wq.z * 0.5) * 0.3;
          transformed += vec3(w, 0.0, w * 0.6) * 0.09 * max(0.0, position.y + 1.5); }` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wp = vec4(transformed, 1.0); vec3 wn = objectNormal;
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp; wn = mat3(instanceMatrix) * wn;
          #endif
          vWPos = (modelMatrix * wp).xyz; vWNormal = normalize(mat3(modelMatrix) * wn); }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWNormal; varying vec3 vWPos;
        uniform vec3 uLightDir; uniform vec3 uLightColor; uniform float uLightIntensity;
        uniform vec3 uShadowColor; uniform vec3 uGround; ${SKY_GLSL}`)
      .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <opaque_fragment>', `
        #define SHADOW_MIX ${foliage ? '0.5' : '0.78'}
        vec3 base = diffuseColor.rgb;
        vec3 N = normalize(vWNormal) * (gl_FrontFacing ? 1.0 : -1.0);
        float bounce = smoothstep(-1.0, 1.0, dot(N, vec3(0.0, -1.0, 0.0))) * pow(max(0.0, (1.6 - max(0.0, vWPos.y)) / 1.6), 2.0);
        vec3 col = mix(base, base * uGround * 1.6, bounce * 0.55);
        col *= uLightColor * uLightIntensity;
        float core = smoothstep(1.0, -0.25, dot(N, uLightDir));
        float castSh = 1.0;
        #ifdef USE_SHADOWMAP
          castSh = getShadowMask();
        #endif
        float s = max(core, 1.0 - castSh);
        col = mix(col, base * uShadowColor, s * SHADOW_MIX);
        col += totalEmissiveRadiance * ${(1 + emissiveBoost).toFixed(2)};
        gl_FragColor = vec4(col, diffuseColor.a);`)
      .replace('#include <fog_fragment>', FOG_GLSL);
  };
  mat.customProgramCacheKey = () => `paint${foliage ? 'F' : ''}`;
  return mat;
}
// Unlit materials (glows, painted text, water) still share the gradient fog.
export function patchFog(mat) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, r) => {
    prev?.call(mat, shader, r);
    linkUniforms(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SKY_GLSL}`)
      .replace('#include <fog_fragment>', FOG_GLSL);
  };
  mat.customProgramCacheKey = () => 'fogged' + (mat.type);
  return mat;
}

const matCache = new Map();
// `toon` kept as the name used across modules: it now returns the painted material.
export function toon(color, opts = {}) {
  const { unique, foliage, ...rest } = opts;
  const key = color + JSON.stringify(opts);
  if (!unique && matCache.has(key)) return matCache.get(key);
  const m = patchPaint(new THREE.MeshLambertMaterial({ color, ...rest }), { foliage });
  if (!unique) matCache.set(key, m);
  return m;
}
export const paint = toon;
// Emissive: HDR colour above 1 so only these bloom.
export function glow(color, intensity = 1.6) {
  return patchFog(new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), toneMapped: false }));
}

// Downloaded models get the same painted shading as the rest of the world.
export function toonify(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = false;
    o.receiveShadow = true;
    const conv = (m) => {
      const t = patchPaint(new THREE.MeshLambertMaterial({
        color: m.color ? m.color.clone() : new THREE.Color('#ffffff'),
        map: m.map || null,
        emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0), emissiveMap: m.emissiveMap || null,
        transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, side: m.side,
        vertexColors: m.vertexColors,
      }));
      if (m.emissiveIntensity !== undefined) t.emissiveIntensity = m.emissiveIntensity;
      return t;
    };
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
  });
  return root;
}

// ---------- Light (drives the shadow map; colour/shading come from uniforms) ----------
export const sun = new THREE.DirectionalLight('#ffffff', 1);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 220 });
sun.shadow.bias = -0.001;
sun.shadow.normalBias = 0.08;
sun.shadow.radius = 3;
scene.add(sun, sun.target);
export function followSun(p) {
  const d = U.uLightDir.value;
  sun.position.set(p.x + d.x * 90, d.y * 90, p.z + d.z * 90);
  sun.target.position.set(p.x, 0, p.z);
}

// ---------- Sky: gradient by screen position + stars by direction ----------
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: U,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `${SKY_GLSL} uniform float uStars; uniform float uTime; varying vec3 vP;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
    void main(){
      vec3 c = skyGradient(gl_FragCoord.xy);
      vec3 g = floor(vP * 260.);
      float s = step(0.9965, h(g)) * smoothstep(0.0, 0.25, vP.y) * uStars;
      s *= 0.55 + 0.45 * sin(uTime * 2. + h(g + 1.) * 30.);
      gl_FragColor = vec4(c + s * 1.4, 1.);
      #include <colorspace_fragment>
    }`,
});
export const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 16), skyMat);
sky.renderOrder = -1;
sky.frustumCulled = false;
scene.add(sky);

// Environment presets, lerped by the world state.
export const ENV = {
  earth:  { skyA: '#a5ecff', skyB: '#ffc9a3', light: '#fff1de', lightI: 1.12, shadow: '#6c52ff', ground: '#a8c94c', stars: 0, near: 90, far: 240 },
  future: { skyA: '#4a2fd6', skyB: '#ff5fb8', light: '#ffd2ef', lightI: 1.05, shadow: '#3b148f', ground: '#5c4bb0', stars: 0.6, near: 80, far: 230 },
  space:  { skyA: '#04082a', skyB: '#2b1868', light: '#cfd8ff', lightI: 1.0, shadow: '#1d0b63', ground: '#2a2f66', stars: 1, near: 140, far: 520 },
  museum: { skyA: '#283ea8', skyB: '#ffb07a', light: '#ffe4c6', lightI: 1.12, shadow: '#4b2aa0', ground: '#9cbf45', stars: 0.75, near: 90, far: 240 },
};
const _a = new THREE.Color(), _b = new THREE.Color();
function mixC(target, k, A, B, t) { target.copy(_a.set(A[k])).lerp(_b.set(B[k]), t); }
export const envState = { ground: U.uGround.value };
export function applyEnv(A, B, t, elapsed) {
  mixC(U.uSkyA.value, 'skyA', A, B, t);
  mixC(U.uSkyB.value, 'skyB', A, B, t);
  mixC(U.uLightColor.value, 'light', A, B, t);
  mixC(U.uShadowColor.value, 'shadow', A, B, t);
  mixC(U.uGround.value, 'ground', A, B, t);
  U.uLightIntensity.value = THREE.MathUtils.lerp(A.lightI, B.lightI, t);
  U.uStars.value = THREE.MathUtils.lerp(A.stars, B.stars, t);
  U.uTime.value = elapsed;
  scene.fog.near = THREE.MathUtils.lerp(A.near, B.near, t);
  scene.fog.far = THREE.MathUtils.lerp(A.far, B.far, t);
}

// ---------- Post-processing: gentle bloom + tilt-shift ----------
export const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.32, 0.55, 0.95);
composer.addPass(bloom);
const tiltShift = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uRes: { value: U.uRes.value }, uAmount: { value: lowPower ? 0 : 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uAmount; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float k = smoothstep(0.22, 0.52, abs(vUv.y - 0.5)) * uAmount;
      if (k < 0.01) { gl_FragColor = c; return; }
      vec4 acc = vec4(0.); float r = k * 0.0045;
      for (int i = 0; i < 12; i++) {
        float a = h(vUv + float(i)) * 6.2831; float d = sqrt(h(vUv * 1.7 + float(i))) * r;
        acc += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a) * uRes.x / uRes.y) * d);
      }
      gl_FragColor = mix(c, acc / 12., k);
    }`,
});
composer.addPass(new OutputPass());
export function render() { lowPower ? renderer.render(scene, camera) : composer.render(); }

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  U.uRes.value.set(innerWidth, innerHeight);
});
// Gradient maths runs on gl_FragCoord, which is in device pixels.
U.uRes.value.set(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio());
addEventListener('resize', () => U.uRes.value.set(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio()));

// ---------- Geometry helpers ----------
export function mesh(geo, mat, { x = 0, y = 0, z = 0, cast = true, receive = true, parent = scene } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent?.add(m);
  return m;
}
// Soft-edged box: nothing in this world has a hard corner.
export function rbox(w, h, d, r = 0.18) {
  const rad = Math.max(0.01, Math.min(r, Math.min(w, h, d) / 2 - 0.005));
  return new RoundedBoxGeometry(w, h, d, 3, rad);
}

// Text painted on the ground, like road markings.
export function floorText(text, { x = 0, z = 0, rot = 0, size = 3, color = '#ffffff', font = 900, width, parent = scene, opacity = 0.9 } = {}) {
  const lines = String(text).split('\n');
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const px = 128;
  const f = `${font} ${px}px ui-rounded, "Nunito", "Segoe UI", system-ui, sans-serif`;
  ctx.font = f;
  const w = width ?? Math.max(...lines.map((l) => ctx.measureText(l).width)) + 40;
  c.width = Math.ceil(w); c.height = Math.ceil(px * 1.25 * lines.length + 20);
  ctx.font = f;
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, c.width / 2, px * 0.68 + 10 + i * px * 1.25));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const h = size * lines.length * 1.25;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * c.width / c.height, h),
    patchFog(new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })));
  m.rotation.set(-Math.PI / 2, 0, rot);
  m.position.set(x, 0.04, z);
  m.renderOrder = 1;
  parent.add(m);
  return m;
}

// Soft round alpha blob used by foliage quads.
export const blobTexture = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 4, 32, 32, 31);
  grd.addColorStop(0, '#fff'); grd.addColorStop(0.65, '#fff'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.beginPath();
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2, r = 26 + (i % 2) * 5; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
  g.fill();
  const t = new THREE.CanvasTexture(c);
  return t;
})();

// ---------- Physics ----------
export const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -25, 0) });
world.broadphase = new CANNON.SAPBroadphase(world);
world.allowSleep = true;
export const groundMat = new CANNON.Material('ground');
export const propMat = new CANNON.Material('prop');
export const roverMat = new CANNON.Material('rover');
world.addContactMaterial(new CANNON.ContactMaterial(groundMat, propMat, { friction: 0.35, restitution: 0.2 }));
world.addContactMaterial(new CANNON.ContactMaterial(roverMat, groundMat, { friction: 0, restitution: 0 }));
world.addContactMaterial(new CANNON.ContactMaterial(roverMat, propMat, { friction: 0.05, restitution: 0.3 }));
const ground = new CANNON.Body({ mass: 0, material: groundMat, shape: new CANNON.Plane() });
ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
world.addBody(ground);

export function staticBox(x, y, z, hx, hy, hz, rotY = 0) {
  const b = new CANNON.Body({ mass: 0, material: groundMat, shape: new CANNON.Box(new CANNON.Vec3(hx, hy, hz)) });
  b.position.set(x, y, z);
  b.quaternion.setFromEuler(0, rotY, 0);
  world.addBody(b);
  return b;
}
export function staticCylinder(x, z, r, h) {
  const b = new CANNON.Body({ mass: 0, material: groundMat, shape: new CANNON.Cylinder(r, r, h, 10) });
  b.position.set(x, h / 2, z);
  world.addBody(b);
  return b;
}

export const props = [];
export function addProp(obj, body) {
  body.material = propMat;
  body.allowSleep = true;
  body.sleepSpeedLimit = 0.3;
  world.addBody(body);
  const p = { obj, body, home: body.position.clone(), homeQ: body.quaternion.clone() };
  props.push(p);
  return p;
}
export function syncProps() {
  for (const p of props) {
    p.obj.position.copy(p.body.position);
    p.obj.quaternion.copy(p.body.quaternion);
    if (p.body.position.y < -20) resetProp(p);
  }
}
export function resetProp(p) {
  p.body.position.copy(p.home);
  p.body.quaternion.copy(p.homeQ);
  p.body.velocity.setZero();
  p.body.angularVelocity.setZero();
}

// ---------- Assets ----------
const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);
const gltfCache = new Map();
let pending = 0;
const loadListeners = new Set();
export function onLoadingChange(fn) { loadListeners.add(fn); }
function notify() { loadListeners.forEach((fn) => fn(pending)); }
const queue = [];
let active = 0;
function pump() {
  while (active < 3 && queue.length) {
    const job = queue.shift();
    active++;
    gltfLoader.load(job.url, (g) => { active--; job.resolve(g); pump(); }, undefined, (e) => { active--; job.reject(e); pump(); });
  }
}
export function loadModel(url) {
  if (!gltfCache.has(url)) {
    pending++; notify();
    const p = new Promise((resolve, reject) => { queue.push({ url, resolve, reject }); pump(); })
      .then((g) => { toonify(g.scene); return g; })
      .finally(() => { pending--; notify(); });
    gltfCache.set(url, p);
  }
  return gltfCache.get(url);
}
export function fit(obj, size, { by = 'max' } = {}) {
  const box = new THREE.Box3().setFromObject(obj);
  const s = box.getSize(new THREE.Vector3());
  const ref = by === 'height' ? s.y : Math.max(s.x, s.y, s.z);
  obj.scale.multiplyScalar(size / (ref || 1));
  box.setFromObject(obj);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= box.min.y;
  const g = new THREE.Group();
  g.add(obj);
  return g;
}

let font = null;
export async function loadFont() {
  if (font) return font;
  font = await new FontLoader().loadAsync('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/fonts/helvetiker_bold.typeface.json');
  return font;
}
// Big extruded letters the rover can knock over.
export function physicsWord(word, { x, z, size = 3, color = '#ff7a45', rot = 0, spacing = 0.25, mass = 1 }) {
  const items = [];
  if (!font) return items;
  const letters = [...word];
  const geos = letters.map((ch) => {
    if (ch === ' ') return null;
    const g = new TextGeometry(ch, { font, size, depth: size * 0.5, curveSegments: 10, bevelEnabled: true, bevelThickness: size * 0.09, bevelSize: size * 0.07, bevelSegments: 5 });
    g.computeBoundingBox();
    g.center();
    g.computeVertexNormals();
    return g;
  });
  const widths = geos.map((g) => (g ? g.boundingBox.max.x - g.boundingBox.min.x : size * 0.5));
  const total = widths.reduce((a, b) => a + b, 0) + spacing * size * (letters.length - 1);
  let cursor = -total / 2;
  const dir = new THREE.Vector3(Math.cos(rot), 0, -Math.sin(rot));
  geos.forEach((g, i) => {
    const w = widths[i];
    const off = cursor + w / 2;
    cursor += w + spacing * size;
    if (!g) return;
    const bb = g.boundingBox;
    const m = mesh(g, toon(color));
    const hy = (bb.max.y - bb.min.y) / 2, hz = (bb.max.z - bb.min.z) / 2;
    const body = new CANNON.Body({ mass, shape: new CANNON.Box(new CANNON.Vec3(w / 2, hy, hz)) });
    body.position.set(x + dir.x * off, hy + 0.01, z + dir.z * off);
    body.quaternion.setFromEuler(0, rot, 0);
    items.push(addProp(m, body));
  });
  return items;
}

// ---------- Small utilities ----------
export const clock = new THREE.Clock();
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const clamp01 = (t) => Math.min(1, Math.max(0, t));
export function rand(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---------- Shockwaves: flat glowing rings that expand and fade (time shift, landing, pickups) ----------
const waves = [];
const waveGeo = new THREE.RingGeometry(0.92, 1, 96);
export function shockwave(pos, { color = '#3de0d0', radius = 12, dur = 1.2, y = 0.15 } = {}) {
  if (reducedMotion) return;
  const m = new THREE.Mesh(waveGeo, glow(color, 1.6));
  m.material.transparent = true; m.material.depthWrite = false; m.material.side = THREE.DoubleSide;
  m.rotation.x = -Math.PI / 2;
  m.position.set(pos.x, y, pos.z);
  m.renderOrder = 3;
  scene.add(m);
  waves.push({ m, radius, dur, t: 0 });
}
export function updateFx(dt) {
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i];
    w.t += dt / w.dur;
    const k = Math.min(1, w.t);
    w.m.scale.setScalar(0.5 + (1 - Math.pow(1 - k, 3)) * w.radius);
    w.m.material.opacity = 1 - k;
    if (k >= 1) { scene.remove(w.m); w.m.material.dispose(); waves.splice(i, 1); }
  }
}
