import type * as Three from "three";
import { naturalFrequencies } from "@nuit-musee/engine";
import type { Exhibit } from "@/content/types";
import { buildExhibitModel } from "./exhibit-models";

/*
 * The walkable 3D medical wing (three.js). Original implementation; the interaction model
 * (drag to look, click the floor to walk, hover for a label, click a work to walk up to it)
 * follows common web 3D-gallery conventions.
 *
 * Layout: a straight enfilade of halls along -z, joined by doorways at x ∈ (-2, 2).
 *   Entrée → Salle 1 Immunité → Salle 2 Gènes → Salle 3 Chiffres → [2026 portal] → Salle 4 Futur
 */

type ThreeNS = typeof import("three");

export interface Hall {
  id: string;
  title: string;
  z0: number;
  z1: number;
  accent: string;
  wall: string;
}

export const HALLS: Hall[] = [
  { id: "entree", title: "Entrée · Aile Santé", z0: 6, z1: -12, accent: "#ffd23f", wall: "#f3f1fb" },
  { id: "immunite", title: "Salle 1 · Immunité et vaccins", z0: -12, z1: -30, accent: "#2f7bd9", wall: "#eef5ff" },
  { id: "genes", title: "Salle 2 · Les gènes réparés", z0: -30, z1: -44, accent: "#d1478a", wall: "#fff0f6" },
  { id: "chiffres", title: "Salle 3 · Lire les chiffres de la santé", z0: -44, z1: -54, accent: "#2f9e5a", wall: "#effaf2" },
  { id: "futur", title: "Salle 4 · Médecine imaginée, 2027–2046", z0: -54, z1: -70, accent: "#9b6bff", wall: "#2a1a5e" },
];

const HALF_WIDTH = 7;
const WALL_HEIGHT = 6;
const DOOR_HALF = 2;
const DOOR_HEIGHT = 4.2;
const EYE = 1.65;
const WALK_SPEED = 4;
const BODY = 0.45;

export interface HoverInfo {
  id: string;
  /** Pointer position relative to the museum canvas. */
  x: number;
  y: number;
}

export interface MuseumCallbacks {
  onHover?: (info: HoverInfo | null) => void;
  onFocus?: (exhibitId: string | null) => void;
  onHall?: (hallId: string) => void;
  onInstallation?: () => void;
}

export interface MuseumOptions {
  /** "walk": full controls. "attract": slow guided drift that follows the mouse (home page). */
  mode: "walk" | "attract";
  reducedMotion: boolean;
  exhibits: Exhibit[];
}

export interface MuseumHandle {
  focus(exhibitId: string): void;
  goToHall(hallId: string): void;
  dispose(): void;
}

interface Placed {
  exhibit: Exhibit;
  position: Three.Vector3;
  stand: Three.Vector3;
  turntable: Three.Group;
  ring: Three.Mesh;
  spot: Three.SpotLight;
}

/** Text drawn on a canvas, used for wall labels and hall signs. */
function labelTexture(
  THREE: ThreeNS,
  lines: { text: string; size: number; color: string; weight?: number }[],
  background: string,
  width = 512,
  height = 320,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  let y = 40;
  for (const line of lines) {
    ctx.fillStyle = line.color;
    ctx.font = `${line.weight ?? 600} ${line.size}px Lexend, system-ui, sans-serif`;
    const words = line.text.split(" ");
    let current = "";
    for (const word of words) {
      const attempt = current ? `${current} ${word}` : word;
      if (ctx.measureText(attempt).width > width - 64 && current) {
        ctx.fillText(current, 32, y + line.size);
        y += line.size * 1.25;
        current = word;
      } else current = attempt;
    }
    ctx.fillText(current, 32, y + line.size);
    y += line.size * 1.25 + 14;
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function marbleTexture(THREE: ThreeNS) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const half = size / 2;
  const tones = ["#f2f0f7", "#c9c6d6"];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = tones[(Math.floor(i / 2) + (i % 2)) % 2]!;
    ctx.fillRect((i % 2) * half, Math.floor(i / 2) * half, half, half);
  }
  // Soft veins.
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = "#6d6a85";
  for (let i = 0; i < 14; i++) {
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    let x = (i * 97) % size;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < size) {
      x += Math.sin(y * 0.03 + i) * 14;
      y += 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(60,55,90,0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, half, half);
  ctx.strokeRect(half, half, half, half);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(7, 38);
  texture.anisotropy = 8;
  return texture;
}

export async function createMuseum(
  container: HTMLElement,
  options: MuseumOptions,
  callbacks: MuseumCallbacks = {},
): Promise<MuseumHandle> {
  const THREE = await import("three");
  const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "absolute inset-0 h-full w-full";
  canvas.style.touchAction = "none";
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b0d21");
  scene.fog = new THREE.Fog("#0b0d21", 26, 70);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;

  const camera = new THREE.PerspectiveCamera(65, 1, 0.05, 200);
  camera.rotation.order = "YXZ";
  const player = new THREE.Vector3(0, EYE, 4);
  let yaw = 0;
  let pitch = -0.03;
  let targetYaw = yaw;
  let targetPitch = pitch;

  scene.add(new THREE.HemisphereLight("#ffffff", "#3a2f7a", 0.9));

  // ---------- Building ----------
  const disposables: { dispose(): void }[] = [environment, pmrem];
  const wallMaterial = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const marble = new THREE.MeshStandardMaterial({ color: "#f4f2fa", roughness: 0.35 });
  const brass = new THREE.MeshStandardMaterial({ color: "#ffd23f", roughness: 0.3, metalness: 0.8 });
  const length = HALLS[0]!.z0 - HALLS[HALLS.length - 1]!.z1;
  const centreZ = (HALLS[0]!.z0 + HALLS[HALLS.length - 1]!.z1) / 2;

  const floorTexture = marbleTexture(THREE);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(HALF_WIDTH * 2, length),
    new THREE.MeshStandardMaterial({ map: floorTexture, roughness: 0.18, metalness: 0.05 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = centreZ;
  floor.name = "floor";
  scene.add(floor);
  disposables.push(floorTexture);

  const pickables: Three.Object3D[] = [floor];

  for (const hall of HALLS) {
    const depth = hall.z0 - hall.z1;
    const mid = (hall.z0 + hall.z1) / 2;
    const material = wallMaterial(hall.wall);
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.3, WALL_HEIGHT, depth), material);
      wall.position.set(side * (HALF_WIDTH + 0.15), WALL_HEIGHT / 2, mid);
      scene.add(wall);
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.18, depth),
        new THREE.MeshStandardMaterial({ color: hall.accent, roughness: 0.4 }),
      );
      band.position.set(side * (HALF_WIDTH - 0.02), 3.9, mid);
      scene.add(band);
      const skirting = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, depth), marble);
      skirting.position.set(side * (HALF_WIDTH - 0.02), 0.1, mid);
      scene.add(skirting);
    }
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF_WIDTH * 2, depth),
      new THREE.MeshStandardMaterial({ color: hall.id === "futur" ? "#120a33" : "#ffffff", roughness: 1 }),
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, WALL_HEIGHT, mid);
    scene.add(ceiling);
    // Skylight strip and a soft light of the hall's colour.
    const skylight = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, depth - 2),
      new THREE.MeshBasicMaterial({ color: hall.id === "futur" ? "#5b3cc4" : "#fffaf0" }),
    );
    skylight.rotation.x = Math.PI / 2;
    skylight.position.set(0, WALL_HEIGHT - 0.01, mid);
    scene.add(skylight);
    const fill = new THREE.PointLight(hall.id === "futur" ? "#b9a0ff" : "#fff6e8", 40, depth * 1.6, 1.6);
    fill.position.set(0, WALL_HEIGHT - 0.6, mid);
    scene.add(fill);
  }

  // Walls between halls, with a doorway, and the hall name above it.
  for (let i = 1; i < HALLS.length; i++) {
    const hall = HALLS[i]!;
    const z = hall.z0;
    const material = wallMaterial(HALLS[i - 1]!.wall);
    for (const side of [-1, 1]) {
      const width = HALF_WIDTH - DOOR_HALF;
      const piece = new THREE.Mesh(new THREE.BoxGeometry(width, WALL_HEIGHT, 0.3), material);
      piece.position.set(side * (DOOR_HALF + width / 2), WALL_HEIGHT / 2, z);
      scene.add(piece);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(DOOR_HALF * 2, WALL_HEIGHT - DOOR_HEIGHT, 0.3), material);
    lintel.position.set(0, DOOR_HEIGHT + (WALL_HEIGHT - DOOR_HEIGHT) / 2, z);
    scene.add(lintel);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 0.9),
      new THREE.MeshBasicMaterial({
        map: labelTexture(THREE, [{ text: hall.title, size: 44, color: "#ffffff", weight: 700 }], hall.accent, 1024, 200),
      }),
    );
    sign.position.set(0, DOOR_HEIGHT + 0.7, z + 0.17);
    scene.add(sign);
  }
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(HALF_WIDTH * 2, WALL_HEIGHT, 0.3), wallMaterial("#2a1a5e"));
  backWall.position.set(0, WALL_HEIGHT / 2, HALLS[HALLS.length - 1]!.z1);
  scene.add(backWall);
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(HALF_WIDTH * 2, WALL_HEIGHT, 0.3), wallMaterial("#f3f1fb"));
  frontWall.position.set(0, WALL_HEIGHT / 2, HALLS[0]!.z0);
  scene.add(frontWall);

  // The 2026 portal between the real and the imagined.
  const futur = HALLS.find((h) => h.id === "futur")!;
  const portalRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.16, 16, 64, Math.PI),
    new THREE.MeshStandardMaterial({ color: "#9b6bff", emissive: "#9b6bff", emissiveIntensity: 1.4 }),
  );
  portalRing.position.set(0, 2.1, futur.z0 + 0.2);
  scene.add(portalRing);
  const portalVeil = new THREE.Mesh(
    new THREE.PlaneGeometry(DOOR_HALF * 2, DOOR_HEIGHT),
    new THREE.MeshBasicMaterial({ color: "#9b6bff", transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }),
  );
  portalVeil.position.set(0, DOOR_HEIGHT / 2, futur.z0);
  scene.add(portalVeil);
  // Stars on the ceiling of the imagined future.
  {
    const count = 400;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() * 2 - 1) * HALF_WIDTH;
      positions[i * 3 + 1] = WALL_HEIGHT - 0.05 - Math.random() * 0.4;
      positions[i * 3 + 2] = futur.z1 + Math.random() * (futur.z0 - futur.z1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    scene.add(new THREE.Points(geometry, new THREE.PointsMaterial({ color: "#ffffff", size: 0.05 })));
  }

  // ---------- The statue in the entrance ----------
  const statue = new THREE.Group();
  statue.position.set(0, 0, -5);
  scene.add(statue);
  const statuePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 1.6), marble);
  statuePlinth.position.y = 0.65;
  statue.add(statuePlinth);
  const bust = buildExhibitModel(THREE, "bust");
  bust.scale.setScalar(1.3);
  bust.position.y = 1.3 + 1.3;
  statue.add(bust);
  const statueSpot = new THREE.SpotLight("#fff2dc", 120, 12, 0.45, 0.6, 1.4);
  statueSpot.position.set(0, WALL_HEIGHT - 0.2, -3);
  statueSpot.target = bust;
  scene.add(statueSpot);
  statue.traverse((o) => (o.userData.special = "statue"));
  pickables.push(statue);

  // ---------- Installation screen in Salle 3 ----------
  {
    const hall = HALLS.find((h) => h.id === "chiffres")!;
    const result = naturalFrequencies({ population: 1000, prevalence: 0.01, sensitivity: 0.9, falsePositiveRate: 0.09 });
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 640;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#0b0d21";
    ctx.fillRect(0, 0, 1024, 640);
    const cells: string[] = [];
    for (let i = 0; i < result.tp; i++) cells.push("#ffd23f");
    for (let i = 0; i < result.fn; i++) cells.push("#ff8a9b");
    for (let i = 0; i < result.fp; i++) cells.push("#c9a8ff");
    for (let i = 0; i < result.tn; i++) cells.push("#2a2f66");
    cells.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(60 + (i % 40) * 23, 60 + Math.floor(i / 40) * 17, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 34px Lexend, sans-serif";
    ctx.fillText(`${result.positives} tests positifs, ${result.tp} vrais malades`, 60, 520);
    ctx.font = "400 26px Lexend, sans-serif";
    ctx.fillStyle = "#aab0d9";
    ctx.fillText("Cliquez pour ouvrir l'installation interactive", 60, 570);
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.75), new THREE.MeshBasicMaterial({ map: texture }));
    screen.position.set(-HALF_WIDTH + 0.02, 2.4, (hall.z0 + hall.z1) / 2);
    screen.rotation.y = Math.PI / 2;
    screen.userData.special = "installation";
    scene.add(screen);
    pickables.push(screen);
  }

  // ---------- Exhibits: plinth, glass case, turning model, spotlight, wall label ----------
  const placed: Placed[] = [];
  const glass = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.02,
    transparent: true,
    opacity: 0.12,
    clearcoat: 1,
    depthWrite: false,
  });
  for (const hall of HALLS) {
    const inHall = options.exhibits.filter((e) => e.roomId === hall.id);
    inHall.forEach((exhibit, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const depth = hall.z0 - hall.z1;
      const z = hall.z0 - (depth / (inHall.length + 1)) * (i + 1);
      const position = new THREE.Vector3(side * 4.3, 0, z);
      const group = new THREE.Group();
      group.position.copy(position);
      scene.add(group);

      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 1, 48), marble);
      plinth.position.y = 0.5;
      group.add(plinth);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.76, 0.03, 8, 64),
        new THREE.MeshStandardMaterial({ color: hall.accent, emissive: hall.accent, emissiveIntensity: 0.4 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.0;
      group.add(ring);
      const case_ = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 1.5), glass);
      case_.position.y = 1.8;
      group.add(case_);
      const frame = new THREE.LineSegments(
        new THREE.EdgesGeometry(case_.geometry),
        new THREE.LineBasicMaterial({ color: "#c9cde8" }),
      );
      frame.position.copy(case_.position);
      group.add(frame);

      const turntable = new THREE.Group();
      turntable.position.y = 1.75;
      const model = buildExhibitModel(THREE, exhibit.sculpture);
      model.scale.setScalar(0.55);
      turntable.add(model);
      group.add(turntable);

      const spot = new THREE.SpotLight("#fff6e6", 70, 9, 0.38, 0.55, 1.3);
      spot.position.set(position.x * 0.6, WALL_HEIGHT - 0.2, z + 0.6);
      spot.target = turntable;
      scene.add(spot);

      const real = exhibit.realness === "real";
      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 0.94),
        new THREE.MeshBasicMaterial({
          map: labelTexture(
            THREE,
            [
              { text: String(exhibit.year), size: 54, color: hall.accent, weight: 800 },
              { text: exhibit.title, size: 34, color: "#12142b", weight: 700 },
              { text: real ? "◆ Réel et sourcé" : "◇ Futur imaginé — œuvre de fiction", size: 24, color: "#474c70" },
            ],
            "#ffffff",
          ),
        }),
      );
      label.position.set(side * (HALF_WIDTH - 0.02), 1.6, z + 1.7);
      label.rotation.y = -side * (Math.PI / 2);
      scene.add(label);

      for (const object of [group, label]) {
        object.traverse((o) => (o.userData.exhibitId = exhibit.id));
        pickables.push(object);
      }
      const stand = new THREE.Vector3(side * 1.6, EYE, z);
      placed.push({ exhibit, position: position.clone().setY(1.75), stand, turntable, ring, spot });
    });
  }

  // ---------- Optional downloaded models (see /models/README.md) ----------
  void (async () => {
    try {
      const response = await fetch("/models/manifest.json");
      if (!response.ok) return;
      const manifest = (await response.json()) as Record<string, string | null>;
      if (!manifest.statue) return;
      const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
      const gltf = await new GLTFLoader().loadAsync(manifest.statue);
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      model.scale.setScalar(2.4 / Math.max(size.y, 0.001));
      const fitted = new THREE.Box3().setFromObject(model);
      model.position.sub(fitted.getCenter(new THREE.Vector3())).setY(1.3 - fitted.min.y + model.position.y);
      bust.visible = false;
      model.traverse((o) => (o.userData.special = "statue"));
      statue.add(model);
    } catch {
      // Keep the built-in statue.
    }
  })();

  // ---------- Movement, collisions, routes through doorways ----------
  const minZ = HALLS[HALLS.length - 1]!.z1 + 0.8;
  const maxZ = HALLS[0]!.z0 - 0.8;
  const boundaries = HALLS.slice(1).map((h) => h.z0);
  const obstacles = [
    { x: 0, z: -5, r: 1.3 },
    ...placed.map((p) => ({ x: p.position.x, z: p.position.z, r: 1.15 })),
  ];

  const constrain = (from: Three.Vector3, to: Three.Vector3): Three.Vector3 => {
    const next = to.clone();
    next.x = Math.max(-HALF_WIDTH + BODY + 0.3, Math.min(HALF_WIDTH - BODY - 0.3, next.x));
    next.z = Math.max(minZ, Math.min(maxZ, next.z));
    for (const b of boundaries) {
      const crossing = (from.z - b) * (next.z - b) <= 0 && from.z !== next.z;
      if (crossing && Math.abs(next.x) > DOOR_HALF - BODY) {
        next.z = b + Math.sign(from.z - b || 1) * (BODY + 0.1);
      }
    }
    for (const o of obstacles) {
      const dx = next.x - o.x;
      const dz = next.z - o.z;
      const d = Math.hypot(dx, dz);
      if (d < o.r) {
        const k = o.r / (d || 1);
        next.x = o.x + dx * k;
        next.z = o.z + dz * k;
      }
    }
    return next;
  };

  /** Waypoints to `target`, going through the doorways of every wall in between. */
  const route = (target: Three.Vector3): Three.Vector3[] => {
    const points: Three.Vector3[] = [];
    const going = target.z < player.z ? -1 : 1;
    const crossed = boundaries
      .filter((b) => (player.z - b) * (target.z - b) < 0)
      .sort((a, b) => (going < 0 ? b - a : a - b));
    for (const b of crossed) {
      points.push(new THREE.Vector3(0, EYE, b - going * 1.2), new THREE.Vector3(0, EYE, b + going * 1.2));
    }
    points.push(target.clone().setY(EYE));
    // Walk around plinths and the statue instead of through them.
    const withDetours: Three.Vector3[] = [];
    let from = player.clone();
    for (const to of points) {
      const segment = to.clone().sub(from);
      const lengthSq = segment.lengthSq() || 1;
      for (const o of obstacles) {
        const t = Math.max(0, Math.min(1, ((o.x - from.x) * segment.x + (o.z - from.z) * segment.z) / lengthSq));
        const cx = from.x + segment.x * t;
        const cz = from.z + segment.z * t;
        const d = Math.hypot(cx - o.x, cz - o.z);
        if (d < o.r && t > 0 && t < 1) {
          const side = Math.abs(cx - o.x) < 0.01 ? 1 : Math.sign(cx - o.x);
          withDetours.push(new THREE.Vector3(o.x + side * (o.r + 0.5), EYE, o.z));
        }
      }
      withDetours.push(to);
      from = to;
    }
    return withDetours;
  };

  let waypoints: Three.Vector3[] = [];
  let stuck = 0;
  let lookTarget: Three.Vector3 | null = null;
  const keys = new Set<string>();

  const lookAt = (point: Three.Vector3, from = player) => {
    const d = point.clone().sub(from);
    targetYaw = Math.atan2(-d.x, -d.z);
    targetPitch = Math.max(-0.5, Math.min(0.5, Math.atan2(d.y, Math.hypot(d.x, d.z))));
    // Turn the short way round.
    while (targetYaw - yaw > Math.PI) targetYaw -= Math.PI * 2;
    while (targetYaw - yaw < -Math.PI) targetYaw += Math.PI * 2;
  };

  const walkTo = (target: Three.Vector3, look?: Three.Vector3) => {
    waypoints = route(target);
    lookTarget = look ?? null;
    if (options.reducedMotion) {
      const last = waypoints[waypoints.length - 1]!;
      player.copy(last);
      waypoints = [];
      if (look) {
        lookAt(look);
        yaw = targetYaw;
        pitch = targetPitch;
      }
    }
  };

  const focus = (id: string) => {
    const item = placed.find((p) => p.exhibit.id === id);
    if (!item) return;
    walkTo(item.stand, item.position);
    callbacks.onFocus?.(id);
  };

  const goToHall = (hallId: string) => {
    const hall = HALLS.find((h) => h.id === hallId);
    if (!hall) return;
    const z = hall.z0 - 2;
    walkTo(new THREE.Vector3(0, EYE, z), new THREE.Vector3(0, EYE, hall.z1));
  };

  // ---------- Pointer and keyboard ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pick = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(pickables, true)[0];
  };

  let down: { x: number; y: number; yaw: number; pitch: number } | null = null;
  let dragging = false;
  let hovered: string | null = null;
  let attractMouse = { x: 0, y: 0 };

  const setHovered = (id: string | null, x = 0, y = 0) => {
    if (id !== hovered) {
      hovered = id;
      canvas.style.cursor = id ? "pointer" : options.mode === "walk" ? "grab" : "default";
    }
    callbacks.onHover?.(id ? { id, x, y } : null);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (options.mode !== "walk") return;
    down = { x: e.clientX, y: e.clientY, yaw, pitch };
    dragging = false;
    canvas.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (options.mode === "attract") {
      const rect = canvas.getBoundingClientRect();
      attractMouse = {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((e.clientY - rect.top) / rect.height) * 2 - 1,
      };
      return;
    }
    if (down) {
      const dx = e.clientX - down.x;
      const dy = e.clientY - down.y;
      if (!dragging && Math.hypot(dx, dy) > 5) {
        dragging = true;
        canvas.style.cursor = "grabbing";
        lookTarget = null;
      }
      if (dragging) {
        // The scene follows the pointer, like dragging a map.
        yaw = targetYaw = down.yaw + dx * 0.0035;
        pitch = targetPitch = Math.max(-0.6, Math.min(0.6, down.pitch + dy * 0.0035));
      }
      return;
    }
    const hit = pick(e.clientX, e.clientY);
    const id = (hit?.object.userData.exhibitId as string | undefined) ?? null;
    const special = hit?.object.userData.special as string | undefined;
    const rect = canvas.getBoundingClientRect();
    setHovered(id ?? (special ? `special:${special}` : null), e.clientX - rect.left, e.clientY - rect.top);
  };
  const onPointerUp = (e: PointerEvent) => {
    if (options.mode !== "walk" || !down) return;
    const wasDrag = dragging;
    down = null;
    dragging = false;
    canvas.style.cursor = hovered ? "pointer" : "grab";
    if (wasDrag) return;
    const hit = pick(e.clientX, e.clientY);
    if (!hit) return;
    const id = hit.object.userData.exhibitId as string | undefined;
    const special = hit.object.userData.special as string | undefined;
    if (id) focus(id);
    else if (special === "installation") callbacks.onInstallation?.();
    else if (special === "statue") walkTo(new THREE.Vector3(0, EYE, -2.4), new THREE.Vector3(0, 2.9, -5));
    else if (hit.object.name === "floor") {
      callbacks.onFocus?.(null);
      walkTo(new THREE.Vector3(hit.point.x, EYE, hit.point.z));
    }
  };
  const onWheel = (e: WheelEvent) => {
    if (options.mode !== "walk") return;
    e.preventDefault();
    const step = Math.max(-2, Math.min(2, -e.deltaY * 0.01));
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    waypoints = [];
    lookTarget = null;
    player.copy(constrain(player, player.clone().addScaledVector(forward, step)));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (options.mode !== "walk") return;
    const key = e.key.toLowerCase();
    if (["w", "a", "s", "d", "z", "q", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
      e.preventDefault();
      keys.add(key);
      waypoints = [];
      lookTarget = null;
    }
    if (key === "escape") callbacks.onFocus?.(null);
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointerleave", () => setHovered(null));
  canvas.addEventListener("wheel", onWheel, { passive: false });
  container.addEventListener("keydown", onKeyDown);
  container.addEventListener("keyup", onKeyUp);
  if (options.mode === "walk") canvas.style.cursor = "grab";

  // ---------- Loop ----------
  const resize = () => {
    const { width, height } = container.getBoundingClientRect();
    renderer.setSize(Math.max(1, width), Math.max(1, height), false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  };
  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  let visible = true;
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
  });
  visibility.observe(container);

  let currentHall = "";
  let last = performance.now();
  let frame = 0;
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();

  const step = (now: number) => {
    frame = requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible) return;

    if (options.mode === "attract") {
      // A slow walk up and down the enfilade, turning with the mouse.
      const t = options.reducedMotion ? 0.15 : (Math.sin(now / 16000 - Math.PI / 2) + 1) / 2;
      player.set(Math.sin(now / 9000) * (options.reducedMotion ? 0 : 0.8), EYE, 4 - t * 40);
      yaw += (attractMouse.x * -0.5 - yaw) * 0.05;
      pitch += (attractMouse.y * -0.18 - pitch) * 0.05;
    } else {
      // Keyboard walking.
      forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      right.set(Math.cos(yaw), 0, -Math.sin(yaw));
      const move = new THREE.Vector3();
      if (keys.has("w") || keys.has("z") || keys.has("arrowup")) move.add(forward);
      if (keys.has("s") || keys.has("arrowdown")) move.sub(forward);
      if (keys.has("d")) move.add(right);
      if (keys.has("a") || keys.has("q")) move.sub(right);
      if (keys.has("arrowleft")) targetYaw = yaw += dt * 1.8;
      if (keys.has("arrowright")) targetYaw = yaw -= dt * 1.8;
      if (move.lengthSq() > 0) {
        move.normalize().multiplyScalar(WALK_SPEED * dt);
        player.copy(constrain(player, player.clone().add(move)));
      }
      // Following a route (click to walk, click a work).
      if (waypoints.length > 0) {
        const goal = waypoints[0]!;
        const delta = goal.clone().sub(player);
        const distance = delta.length();
        const stride = WALK_SPEED * dt;
        if (distance <= stride) {
          player.copy(goal);
          waypoints.shift();
        } else {
          const before = player.clone();
          player.copy(constrain(player, player.clone().addScaledVector(delta.normalize(), stride)));
          // Give up on a goal that cannot be reached (behind a wall or a plinth).
          stuck = player.distanceTo(before) < stride * 0.2 ? stuck + 1 : 0;
          if (stuck > 12) {
            waypoints = [];
            stuck = 0;
          }
          if (!lookTarget) lookAt(goal);
        }
      }
      if (lookTarget) lookAt(lookTarget);
      yaw += (targetYaw - yaw) * Math.min(1, dt * 6);
      pitch += (targetPitch - pitch) * Math.min(1, dt * 6);
    }

    camera.position.copy(player);
    camera.rotation.set(pitch, yaw, 0);

    if (!options.reducedMotion) {
      for (const item of placed) {
        const isHovered = hovered === item.exhibit.id;
        item.turntable.rotation.y += dt * (isHovered ? 1.6 : 0.4);
        const ringMaterial = item.ring.material as Three.MeshStandardMaterial;
        ringMaterial.emissiveIntensity += ((isHovered ? 2.2 : 0.4) - ringMaterial.emissiveIntensity) * 0.15;
        item.spot.intensity += ((isHovered ? 140 : 70) - item.spot.intensity) * 0.15;
      }
      bust.rotation.y = Math.sin(now / 4000) * 0.3;
      (portalVeil.material as Three.MeshBasicMaterial).opacity = 0.16 + Math.sin(now / 900) * 0.05;
    }

    const hall = HALLS.find((h) => player.z <= h.z0 && player.z > h.z1)?.id ?? HALLS[0]!.id;
    if (hall !== currentHall) {
      currentHall = hall;
      callbacks.onHall?.(hall);
    }
    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(step);

  return {
    focus,
    goToHall,
    dispose() {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibility.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      container.removeEventListener("keydown", onKeyDown);
      container.removeEventListener("keyup", onKeyUp);
      scene.traverse((object) => {
        const mesh = object as Three.Mesh;
        mesh.geometry?.dispose();
        const material = mesh.material as Three.Material | Three.Material[] | undefined;
        (Array.isArray(material) ? material : material ? [material] : []).forEach((m) => {
          (m as Three.MeshBasicMaterial).map?.dispose();
          m.dispose();
        });
      });
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      canvas.remove();
    },
  };
}
