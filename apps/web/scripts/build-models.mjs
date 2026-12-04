// Converts the downloaded CGTrader models into small, web-ready GLB files for the 3D museum.
//
// Usage: node apps/web/scripts/build-models.mjs <assets-dir>
//   <assets-dir> holds the unpacked downloads (see public/models/CREDITS.md for the sources).
//   Output: apps/web/public/models/*.glb
//
// Uses only the three.js already installed in the workspace: the official loaders, the glTF
// exporter, and a simple vertex-clustering decimator (fast, good enough at museum distances).
// Textures are dropped (materials keep their colours) except for models copied as-is.

import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";

// ---------- Node polyfills for the exporter and loaders ----------
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = `data:${blob.type || "application/octet-stream"};base64,${Buffer.from(buffer).toString("base64")}`;
      this.onloadend?.();
    });
  }
};
globalThis.ProgressEvent ??= class extends Event {
  constructor(type, init = {}) {
    super(type);
    Object.assign(this, init);
  }
};
// FBXLoader reads the window size for cameras.
globalThis.window ??= { innerWidth: 1920, innerHeight: 1080 };
// No images in Node: texture loads resolve to empty textures.
THREE.TextureLoader.prototype.load = function () {
  return new THREE.Texture();
};
THREE.ImageLoader.prototype.load = function () {
  return {};
};

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, "../public/models");
const assets = process.argv[2];
if (!assets) {
  console.error("usage: node build-models.mjs <assets-dir>");
  process.exit(1);
}
const src = (...parts) => path.join(assets, ...parts);

// ---------- Helpers ----------

/** Merges vertices that fall in the same grid cell; drops collapsed triangles. */
function cluster(geometry, cell) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const pos = g.attributes.position;
  const keys = new Map();
  const sums = [];
  const remap = new Uint32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
    let id = keys.get(key);
    if (id === undefined) {
      id = sums.length;
      keys.set(key, id);
      sums.push([0, 0, 0, 0]);
    }
    const s = sums[id];
    s[0] += x;
    s[1] += y;
    s[2] += z;
    s[3] += 1;
    remap[i] = id;
  }
  const positions = new Float32Array(sums.length * 3);
  sums.forEach((s, i) => positions.set([s[0] / s[3], s[1] / s[3], s[2] / s[3]], i * 3));
  const index = [];
  for (let t = 0; t < pos.count; t += 3) {
    const a = remap[t];
    const b = remap[t + 1];
    const c = remap[t + 2];
    if (a !== b && b !== c && a !== c) index.push(a, b, c);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  out.setIndex(index);
  out.computeVertexNormals();
  return out;
}

const triangles = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

/** Decimates every mesh so the whole model ends near `target` triangles. */
function decimate(root, target) {
  const meshes = [];
  root.traverse((o) => o.isMesh && meshes.push(o));
  const total = meshes.reduce((sum, m) => sum + triangles(m.geometry), 0);
  if (total <= target) return total;
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3()).length();
  let cell = size / 400;
  let result = total;
  for (let attempt = 0; attempt < 12; attempt++) {
    const trial = meshes.map((m) => cluster(m.geometry, cell / Math.max(1e-6, m.getWorldScale(new THREE.Vector3()).x)));
    result = trial.reduce((sum, g) => sum + triangles(g), 0);
    if (result <= target * 1.15 || attempt === 11) {
      meshes.forEach((m, i) => (m.geometry = trial[i]));
      break;
    }
    cell *= Math.sqrt(result / target) * 1.05;
  }
  return result;
}

/** Removes lights and cameras that some files ship with. */
function stripExtras(root) {
  const extras = [];
  root.traverse((o) => (o.isLight || o.isCamera) && extras.push(o));
  extras.forEach((o) => o.removeFromParent());
}

/** Plain PBR materials with the original colours, no textures. */
function cleanMaterials(root, override) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const fresh = list.map((m, i) => {
      const color = override?.(o, m, i) ?? m?.color?.getHex?.() ?? 0xcccccc;
      return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.1, name: m?.name ?? "" });
    });
    o.material = Array.isArray(o.material) ? fresh : fresh[0];
  });
}

/** Centres the model on the floor (y = 0) and scales it to `height` metres. */
function normalise(root, height) {
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const scale = height / Math.max(size.y, 1e-6);
  const wrapper = new THREE.Group();
  root.scale.multiplyScalar(scale);
  wrapper.add(root);
  const fitted = new THREE.Box3().setFromObject(wrapper);
  const centre = fitted.getCenter(new THREE.Vector3());
  root.position.x -= centre.x;
  root.position.z -= centre.z;
  root.position.y -= fitted.min.y;
  return wrapper;
}

async function exportGlb(root, name) {
  const exporter = new GLTFExporter();
  const glb = await exporter.parseAsync(root, { binary: true });
  const file = path.join(OUT, name);
  await writeFile(file, Buffer.from(glb));
  console.log(`${name.padEnd(22)} ${(glb.byteLength / 1024).toFixed(0).padStart(6)} KB`);
}

const toArrayBuffer = (buffer) => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);

async function loadObj(file) {
  return new OBJLoader().parse(await readFile(file, "utf8"));
}

async function loadGltf(file) {
  const json = JSON.parse(await readFile(file, "utf8"));
  // Inline external buffers as data URIs so the loader needs no file server.
  for (const buffer of json.buffers ?? []) {
    if (buffer.uri && !buffer.uri.startsWith("data:")) {
      const data = await readFile(path.join(path.dirname(file), buffer.uri));
      buffer.uri = `data:application/octet-stream;base64,${data.toString("base64")}`;
    }
  }
  return new Promise((resolve, reject) => new GLTFLoader().parse(JSON.stringify(json), "", (gltf) => resolve(gltf.scene), reject));
}

async function loadGlb(file) {
  const data = await readFile(file);
  return new Promise((resolve, reject) => new GLTFLoader().parse(toArrayBuffer(data), "", (gltf) => resolve(gltf.scene), reject));
}

// ---------- Jobs ----------

await mkdir(OUT, { recursive: true });

// Futuristic Smart Ring: already a clean, textured GLB — copied as-is.
await copyFile(src("ring", "x", "Ring.glb"), path.join(OUT, "ring.glb"));
console.log("ring.glb               copied");

{
  const model = await loadGlb(src("vial", "Vial_and_Syringe.glb"));
  // The file ships with a presentation floor, wall and lamps: keep only the props.
  const drop = [];
  model.traverse((o) => {
    if (/floor|wall|plane|plano|light|lamp|backdrop/i.test(o.name)) drop.push(o);
  });
  drop.forEach((o) => o.removeFromParent());
  cleanMaterials(model);
  decimate(model, 20000);
  await exportGlb(normalise(model, 1), "vial-syringe.glb");
}

{
  const model = await loadObj(src("virus", "cov.obj"));
  cleanMaterials(model, () => 0xe8506a);
  decimate(model, 30000);
  await exportGlb(normalise(model, 1), "virus.glb");
}

{
  const model = await loadObj(src("vault", "x", "Bank.obj"));
  cleanMaterials(model, () => 0x9aa3b5);
  await exportGlb(normalise(model, 3.2), "vault.glb");
}

{
  const model = await loadObj(src("heart", "x", "HEART.obj"));
  cleanMaterials(model, () => 0xc8344c);
  decimate(model, 40000);
  await exportGlb(normalise(model, 1), "heart.glb");
}

{
  const model = new FBXLoader().parse(toArrayBuffer(await readFile(src("table", "blackjack_table.fbx"))), "");
  stripExtras(model);
  cleanMaterials(model, (_mesh, material) => {
    const name = `${material?.name ?? ""}`.toLowerCase();
    if (/felt|cloth|green|fabric/.test(name)) return 0x1d6b47;
    if (/leather|cushion|rail|black/.test(name)) return 0x241612;
    if (/gold|brass|metal|chrome/.test(name)) return 0xc9a46a;
    return material?.color?.getHex?.() ?? 0x5a3420;
  });
  decimate(model, 40000);
  await exportGlb(normalise(model, 0.95), "poker-table.glb");
}

{
  const model = await loadGltf(src("victory", "full_sculpture.gltf"));
  cleanMaterials(model, () => 0xf1ece2);
  decimate(model, 120000);
  await exportGlb(normalise(model, 2.6), "victory.glb");
}
