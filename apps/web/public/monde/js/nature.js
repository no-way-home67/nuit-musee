// Islands, sea, grass and trees: the soft natural layer of the world.
import { THREE, scene, mesh, toon, U, blobTexture, staticCylinder, rand, lowPower } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SAND = '#ffd09a';
export const islands = []; // { x, z, r }

// ---------- Island: flat painted top, sand rim, beach sloping into the sea ----------
export function makeIsland({ x, z, r, color }) {
  islands.push({ x, z, r });
  const top = mesh(new THREE.CircleGeometry(r, 160), toon(color, { unique: true }), { x, y: 0, z, cast: false });
  top.rotation.x = -Math.PI / 2;
  const rim = mesh(new THREE.RingGeometry(r - 3, r + 0.02, 160), toon(SAND), { x, y: 0.012, z, cast: false });
  rim.rotation.x = -Math.PI / 2;
  mesh(new THREE.CylinderGeometry(r, r + 10, 2.6, 160, 1, true), toon(SAND), { x, y: -1.3, z, cast: false });
  waterUniforms.uIsl.value[islands.length - 1].set(x, z, r + 10 * (0.5 / 2.6), 0);
  return top;
}

// ---------- Sea: depth-gradient water with shore foam and ripple contours ----------
const waterUniforms = {
  uIsl: { value: [new THREE.Vector4(0, 0, -999, 0), new THREE.Vector4(0, 0, -999, 0)] },
  uShallow: { value: new THREE.Color('#47d6c8') },
  uDeep: { value: new THREE.Color('#183c86') },
  uSand: { value: new THREE.Color(SAND) },
};
const water = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000, 1, 1), new THREE.ShaderMaterial({
  fog: true,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
  vertexShader: `varying vec3 vW; varying float vFogDepth;
    void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vec4 mv = viewMatrix * w; vFogDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `
    uniform vec4 uIsl[2]; uniform vec3 uShallow; uniform vec3 uDeep; uniform vec3 uSand; uniform float uTime;
    uniform vec3 uLightColor; uniform float uLightIntensity; uniform vec3 uShadowColor;
    uniform vec2 uRes; uniform vec3 uSkyA; uniform vec3 uSkyB; uniform float fogNear; uniform float fogFar;
    varying vec3 vW; varying float vFogDepth;
    vec3 skyGradient(vec2 frag){ vec2 uv = frag/uRes; float d = length((uv - vec2(0.5,1.05)) * vec2(uRes.x/uRes.y,1.) * 0.8); return mix(uSkyA, uSkyB, smoothstep(0.15,1.1,d)); }
    void main(){
      float d = 1e5;
      for (int i = 0; i < 2; i++) d = min(d, length(vW.xz - uIsl[i].xy) - uIsl[i].z);
      float n = sin(vW.x * 0.21 + uTime * 0.9) * sin(vW.z * 0.19 - uTime * 0.7);
      float depth = clamp(d / 55., 0., 1.);
      vec3 col = mix(uShallow, uDeep, smoothstep(0.02, 0.85, depth + n * 0.03));
      col = mix(uSand * 0.92, col, smoothstep(-0.5, 1.8, d));
      float foam = 1. - smoothstep(0.4, 1.4 + n * 0.5, d);
      float rip = smoothstep(0.86, 0.9, fract(d * 0.11 - uTime * 0.28 + n * 0.06)) * (1. - smoothstep(3., 26., d)) * step(1.6, d);
      float glint = smoothstep(0.985, 1., sin(vW.x * 0.9 + uTime * 1.3) * sin(vW.z * 0.8 - uTime)) * 0.5;
      col = mix(col, vec3(1.), clamp(foam * 0.95 + rip * 0.55 + glint, 0., 1.));
      col *= uLightColor * uLightIntensity * 0.92;
      col = mix(col, col * uShadowColor * 1.4, smoothstep(0.3, 1., depth) * 0.25);
      gl_FragColor = vec4(col, 1.);
      float fogF = smoothstep(fogNear, fogFar, vFogDepth);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, skyGradient(gl_FragCoord.xy), fogF);
      #include <colorspace_fragment>
    }`,
}));
Object.assign(water.material.uniforms, waterUniforms, U);
water.rotation.x = -Math.PI / 2;
water.position.y = -0.5;
water.receiveShadow = false;
scene.add(water);
export function followWater(p) { water.position.x = p.x; water.position.z = p.z; }

// ---------- Grass: a wrapping field of camera-facing blades around the rover ----------
export const grassMask = { holes: [], segs: [] }; // holes: [x,z,r]  segs: [x1,z1,x2,z2,halfWidth]
const N = lowPower ? 140 : 210;
const SIZE = 84;
const grassUniforms = {
  uCenter: { value: new THREE.Vector3() },
  uRover: { value: new THREE.Vector3() },
  uCamPos: { value: new THREE.Vector3() },
  uHeight: { value: 0.75 },
  uIslG: { value: [new THREE.Vector4(), new THREE.Vector4()] },
  uHoles: { value: Array.from({ length: 24 }, () => new THREE.Vector3(0, 0, -1)) },
  uSegs: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 0, 0)) },
  uSegW: { value: Array.from({ length: 12 }, () => 0) },
  uTint: { value: new THREE.Color('#ffffff') },
};
function buildGrass() {
  const count = N * N;
  const blade = new Float32Array(count * 3 * 3);
  const corner = new Float32Array(count * 3);
  const r = rand(99);
  for (let i = 0; i < count; i++) {
    const bx = ((i % N) + r()) / N * SIZE - SIZE / 2;
    const bz = (Math.floor(i / N) + r()) / N * SIZE - SIZE / 2;
    const rr = r();
    for (let k = 0; k < 3; k++) {
      blade.set([bx, bz, rr], (i * 3 + k) * 3);
      corner[i * 3 + k] = k;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 9), 3));
  g.setAttribute('aBlade', new THREE.BufferAttribute(blade, 3));
  g.setAttribute('aCorner', new THREE.BufferAttribute(corner, 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...grassUniforms, ...U },
    vertexShader: `
      attribute vec3 aBlade; attribute float aCorner;
      uniform vec3 uCenter; uniform vec3 uRover; uniform vec3 uCamPos; uniform float uHeight; uniform float uTime;
      uniform vec4 uIslG[2]; uniform vec3 uHoles[24]; uniform vec4 uSegs[12]; uniform float uSegW[12];
      varying float vTip; varying float vFogDepth; varying float vShade;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float segDist(vec2 p, vec2 a, vec2 b){ vec2 pa = p-a, ba = b-a; float h = clamp(dot(pa,ba)/max(dot(ba,ba),1e-4), 0., 1.); return length(pa - ba*h); }
      float mask(vec2 p){
        float g = 0.;
        for (int i = 0; i < 2; i++) g = max(g, 1. - smoothstep(uIslG[i].z - 6., uIslG[i].z - 3.5, length(p - uIslG[i].xy)));
        for (int i = 0; i < 24; i++) if (uHoles[i].z > 0.) g *= smoothstep(uHoles[i].z - 0.6, uHoles[i].z + 0.8, length(p - uHoles[i].xy));
        for (int i = 0; i < 12; i++) if (uSegW[i] > 0.) g *= smoothstep(uSegW[i] - 0.4, uSegW[i] + 0.9, segDist(p, uSegs[i].xy, uSegs[i].zw));
        return g;
      }
      void main(){
        float hs = ${(SIZE / 2).toFixed(1)};
        vec2 p = mod(aBlade.xy - uCenter.xz + hs, ${SIZE.toFixed(1)}) - hs + uCenter.xz;
        float G = mask(p);
        float h = uHeight * (0.45 + 0.55 * aBlade.z) * (0.55 + 0.9 * noise(p * 0.08)) * G;
        vec2 toCam = normalize(p - uCamPos.xz + 1e-4);
        vec2 side = vec2(-toCam.y, toCam.x);
        vec3 pos;
        if (aCorner < 0.5) {
          pos = vec3(p.x, h, p.y);
          vec2 wind = vec2(1., 0.4) * (sin(uTime * 1.6 + p.x * 0.18 + p.y * 0.11) * 0.5 + noise(p * 0.05 + uTime * 0.25) - 0.25);
          pos.xz += wind * h * 0.7;
          vec2 away = p - uRover.xz; float k = 1. - smoothstep(0.5, 3.2, length(away));
          pos.xz += normalize(away + 1e-4) * k * h * 1.3; pos.y *= 1. - k * 0.6;
          vTip = 1.;
        } else {
          float s = aCorner < 1.5 ? -1. : 1.;
          pos = vec3(p.x + side.x * s * 0.075, 0., p.y + side.y * s * 0.075);
          vTip = 0.;
        }
        if (G < 0.35) pos.y = -80.;
        vShade = noise(p * 0.3);
        vec4 mv = viewMatrix * vec4(pos, 1.);
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uGround; uniform vec3 uShadowColor; uniform vec3 uLightColor; uniform float uLightIntensity; uniform vec3 uTint;
      uniform vec2 uRes; uniform vec3 uSkyA; uniform vec3 uSkyB; uniform float fogNear; uniform float fogFar;
      varying float vTip; varying float vFogDepth; varying float vShade;
      vec3 skyGradient(vec2 frag){ vec2 uv = frag/uRes; float d = length((uv - vec2(0.5,1.05)) * vec2(uRes.x/uRes.y,1.) * 0.8); return mix(uSkyA, uSkyB, smoothstep(0.15,1.1,d)); }
      void main(){
        vec3 base = uGround * uTint * (0.92 + vShade * 0.16);
        vec3 col = base * uLightColor * uLightIntensity * 1.08;
        col = mix(base * uShadowColor, col, smoothstep(0.0, 0.9, vTip) * 0.85 + 0.15);
        gl_FragColor = vec4(col, 1.);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, skyGradient(gl_FragCoord.xy), smoothstep(fogNear, fogFar, vFogDepth));
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false;
  scene.add(m);
  return m;
}
export const grass = buildGrass();
export function setGrassMask() {
  islands.forEach((s, i) => grassUniforms.uIslG.value[i].set(s.x, s.z, s.r, 0));
  grassMask.holes.slice(0, 24).forEach((h, i) => grassUniforms.uHoles.value[i].set(h[0], h[1], h[2]));
  grassMask.segs.slice(0, 12).forEach((s, i) => { grassUniforms.uSegs.value[i].set(s[0], s[1], s[2], s[3]); grassUniforms.uSegW.value[i] = s[4]; });
}
export function updateGrass(center, roverPos, camPos, { height = 0.75, tint } = {}) {
  grassUniforms.uCenter.value.copy(center);
  grassUniforms.uRover.value.copy(roverPos);
  grassUniforms.uCamPos.value.copy(camPos);
  grassUniforms.uHeight.value = height;
  if (tint) grassUniforms.uTint.value.copy(tint);
}

// ---------- Trees: soft clusters of leaf quads with radial normals, instanced ----------
function leafCluster() {
  const r = rand(5);
  const quads = [];
  for (let i = 0; i < 90; i++) {
    const q = new THREE.PlaneGeometry(1.7, 1.7);
    const dir = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    const c = dir.clone().multiplyScalar(2.1 * (1 - Math.pow(r(), 3)));
    q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r() * 6.28, r() * 6.28, r() * 6.28)));
    q.translate(c.x, c.y, c.z);
    const n = q.attributes.normal;
    const radial = c.clone().normalize();
    for (let k = 0; k < n.count; k++) {
      const v = new THREE.Vector3(n.getX(k), n.getY(k), n.getZ(k)).lerp(radial, 0.85).normalize();
      n.setXYZ(k, v.x, v.y, v.z);
    }
    quads.push(q);
  }
  return mergeGeometries(quads);
}
const LEAF = leafCluster();
const TRUNK = new THREE.CylinderGeometry(0.28, 0.45, 3.2, 12).translate(0, 1.6, 0);
const leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: blobTexture, alphaTest: 0.35 });

export function forest(spots, { colors = ['#b8c23a', '#d6cf46', '#9fbf3a'], trunk = '#a0704f', colliders = true } = {}) {
  const groups = colors.map((c) => ({ c, items: [] }));
  const r = rand(spots.length * 13 + 1);
  spots.forEach((s, i) => groups[i % colors.length].items.push(s));
  const trunks = new THREE.InstancedMesh(TRUNK, toon(trunk), spots.length);
  trunks.castShadow = trunks.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  spots.forEach((s, i) => {
    trunks.setMatrixAt(i, m4.compose(pos.set(s.x, 0, s.z), q.identity(), sc.setScalar(s.s)));
    if (colliders) staticCylinder(s.x, s.z, 0.55 * s.s, 3);
  });
  scene.add(trunks);
  const leaves = [];
  for (const g of groups) {
    if (!g.items.length) continue;
    const mat = toon(g.c, { foliage: true, alphaMap: blobTexture, alphaTest: 0.35, side: THREE.DoubleSide, unique: true });
    const im = new THREE.InstancedMesh(LEAF, mat, g.items.length * 2);
    im.customDepthMaterial = leafDepth;
    im.castShadow = im.receiveShadow = true;
    let k = 0;
    for (const s of g.items) {
      im.setMatrixAt(k++, m4.compose(pos.set(s.x, 4.4 * s.s, s.z), q.setFromEuler(new THREE.Euler(0, r() * 6, 0)), sc.setScalar(s.s * 1.05)));
      im.setMatrixAt(k++, m4.compose(pos.set(s.x + 0.6 * s.s, 6.0 * s.s, s.z - 0.3 * s.s), q.setFromEuler(new THREE.Euler(0, r() * 6, 0)), sc.setScalar(s.s * 0.72)));
    }
    scene.add(im);
    leaves.push({ im, mat, base: new THREE.Color(g.c) });
  }
  return { trunks, leaves };
}
