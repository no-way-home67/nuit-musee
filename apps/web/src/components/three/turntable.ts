import type * as Three from "three";
import type { SculptureId } from "@/content/types";
import { buildExhibitModel } from "./exhibit-models";

/*
 * One shared WebGL renderer draws every small exhibit view on the page (cards, nodes, the
 * exhibit page), then copies each picture into that view's own 2D canvas. Browsers allow only a
 * handful of WebGL contexts, so sharing one keeps the page safe and light.
 */

interface View {
  canvas: HTMLCanvasElement;
  id: SculptureId;
  visible: boolean;
  still: boolean;
  drawn: boolean;
  angle: number;
}

interface Shared {
  THREE: typeof import("three");
  renderer: Three.WebGLRenderer;
  scene: Three.Scene;
  camera: Three.PerspectiveCamera;
  models: Map<SculptureId, { group: Three.Group; radius: number }>;
}

let shared: Promise<Shared | null> | null = null;
const views = new Set<View>();
let running = false;
let last = 0;

async function setup(): Promise<Shared | null> {
  try {
    const THREE = await import("three");
    const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.add(new THREE.HemisphereLight("#ffffff", "#3a2f7a", 0.8));
    const key = new THREE.DirectionalLight("#fff4e0", 2.2);
    key.position.set(2, 3, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight("#9fb0ff", 1.4);
    rim.position.set(-3, 1, -2);
    scene.add(rim);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    return { THREE, renderer, scene, camera, models: new Map() };
  } catch {
    return null;
  }
}

function model(s: Shared, id: SculptureId) {
  let entry = s.models.get(id);
  if (!entry) {
    const group = buildExhibitModel(s.THREE, id);
    const sphere = new s.THREE.Box3().setFromObject(group).getBoundingSphere(new s.THREE.Sphere());
    group.position.sub(sphere.center);
    const pivot = new s.THREE.Group();
    pivot.add(group);
    pivot.visible = false;
    s.scene.add(pivot);
    entry = { group: pivot, radius: sphere.radius };
    s.models.set(id, entry);
  }
  return entry;
}

function draw(s: Shared, view: View) {
  const width = view.canvas.clientWidth;
  const height = view.canvas.clientHeight;
  if (width === 0 || height === 0) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(width * dpr);
  const h = Math.round(height * dpr);
  if (view.canvas.width !== w || view.canvas.height !== h) {
    view.canvas.width = w;
    view.canvas.height = h;
  }
  s.renderer.setSize(w, h, false);
  s.models.forEach((m) => (m.group.visible = false));
  const entry = model(s, view.id);
  entry.group.visible = true;
  entry.group.rotation.y = view.angle;
  s.camera.aspect = w / h;
  const distance = entry.radius / Math.sin((s.camera.fov * Math.PI) / 360) * 1.05;
  s.camera.position.set(0, entry.radius * 0.25, distance);
  s.camera.lookAt(0, 0, 0);
  s.camera.updateProjectionMatrix();
  s.renderer.render(s.scene, s.camera);
  const ctx = view.canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(s.renderer.domElement, 0, 0, w, h);
  view.drawn = true;
}

function loop(now: number) {
  if (views.size === 0) {
    running = false;
    return;
  }
  requestAnimationFrame(loop);
  if (now - last < 33) return; // about 30 frames per second
  const dt = (now - last) / 1000;
  last = now;
  void shared?.then((s) => {
    if (!s) return;
    for (const view of views) {
      if (!view.visible) continue;
      if (view.still) {
        if (!view.drawn) draw(s, view);
        continue;
      }
      view.angle += Math.min(dt, 0.1) * 0.6;
      draw(s, view);
    }
  });
}

/** Starts drawing `id` into `canvas`; returns a function that stops it. */
export function attachTurntable(canvas: HTMLCanvasElement, id: SculptureId, still: boolean): () => void {
  shared ??= setup();
  const view: View = { canvas, id, visible: false, still, drawn: false, angle: 0.6 };
  views.add(view);
  const observer = new IntersectionObserver(([entry]) => {
    view.visible = entry?.isIntersecting ?? false;
    if (view.visible) view.drawn = false;
  });
  observer.observe(canvas);
  const resize = new ResizeObserver(() => {
    view.drawn = false;
  });
  resize.observe(canvas);
  if (!running) {
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
  }
  return () => {
    observer.disconnect();
    resize.disconnect();
    views.delete(view);
  };
}
