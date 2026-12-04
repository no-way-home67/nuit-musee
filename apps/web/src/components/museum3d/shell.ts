import type * as Three from "three";
import { fr } from "@/i18n/fr";
import type { Kit } from "./kit";
import {
  DOOR_H,
  DOOR_HALF,
  SPINE_BACK,
  SPINE_FRONT,
  SPINE_HALF,
  WALL_H,
  WING_DEPTH,
  WING_HALF,
  WINGS,
  wingRotation,
  type WingId,
  type WingLayout,
} from "./layout";

/*
 * The architecture: the central gallery (hall d'accueil + grande galerie) and the shell of each
 * wing (floor, ceiling, walls, trim, light, doorway with its name above it).
 */

export function addBox(
  THREE: typeof import("three"),
  parent: Three.Object3D,
  size: [number, number, number],
  material: Three.Material,
  position: [number, number, number],
): Three.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

const FLOORS: Record<WingId, { kind: Parameters<Kit["floor"]>[0]; ceiling: string; light: string; intensity: number }> = {
  sante: { kind: "tile", ceiling: "#ffffff", light: "#f2f8ff", intensity: 90 },
  table: { kind: "carpet", ceiling: "#2a0a18", light: "#ffd9a8", intensity: 70 },
  chiffres: { kind: "grid", ceiling: "#050a16", light: "#7dffc0", intensity: 55 },
  frise: { kind: "wood", ceiling: "#fff8ea", light: "#fff0cf", intensity: 90 },
  futur: { kind: "futur", ceiling: "#0a0620", light: "#b9a0ff", intensity: 60 },
  acces: { kind: "oak", ceiling: "#ffffff", light: "#ffffff", intensity: 95 },
};

export interface Shell {
  wingRoots: Record<WingId, Three.Group>;
  /** Builders add their content here; the engine hides far-away wings. */
  wingProps: Record<WingId, Three.Group>;
  floors: Three.Mesh[];
  /** Walls and ceilings: they stop clicks from reaching things behind them. */
  blockers: Three.Object3D[];
}

export function buildShell(kit: Kit, scene: Three.Scene): Shell {
  const { THREE } = kit;
  const floors: Three.Mesh[] = [];
  const wallMat = kit.std("#2c2822", { roughness: 0.92 });
  const dadoMat = kit.std("#1b1813", { roughness: 0.6 });
  const trimMat = kit.std("#c9a46a", { roughness: 0.28, metalness: 0.85 });
  const stoneMat = kit.std("#4a443a", { roughness: 0.5 });
  // Everything that never moves is batched into a few draw calls at the end.
  const fixed = new THREE.Group();
  scene.add(fixed);
  const spineLength = SPINE_FRONT - SPINE_BACK;
  const spineMid = (SPINE_FRONT + SPINE_BACK) / 2;

  // ---------- Central gallery ----------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(SPINE_HALF * 2, spineLength), kit.floor("marble", [3, spineLength / 4]));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, spineMid);
  floor.userData.floor = true;
  scene.add(floor);
  floors.push(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(SPINE_HALF * 2, spineLength), kit.std("#14120f", { roughness: 1 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, WALL_H, spineMid);
  fixed.add(ceiling);
  const skylight = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, spineLength - 4),
    kit.basic("#ffe2b0", { toneMapped: false }),
  );
  skylight.rotation.x = Math.PI / 2;
  skylight.position.set(0, WALL_H - 0.02, spineMid);
  fixed.add(skylight);
  // Ceiling beams, one every 8 m.
  for (let z = SPINE_FRONT - 4; z > SPINE_BACK; z -= 8) {
    addBox(THREE, fixed, [SPINE_HALF * 2, 0.35, 0.4], stoneMat, [0, WALL_H - 0.17, z]);
  }

  // Side walls with a doorway for each wing.
  const doorZ = [...new Set(WINGS.map((w) => w.cz))].sort((a, b) => b - a);
  const segments: [number, number][] = [];
  let top = SPINE_FRONT;
  for (const cz of doorZ) {
    segments.push([top, cz + DOOR_HALF]);
    top = cz - DOOR_HALF;
  }
  segments.push([top, SPINE_BACK]);
  for (const side of [-1, 1]) {
    for (const [from, to] of segments) {
      const length = from - to;
      const z = (from + to) / 2;
      addBox(THREE, fixed, [0.4, WALL_H, length], wallMat, [side * SPINE_HALF, WALL_H / 2, z]);
      addBox(THREE, fixed, [0.06, 1.1, length], dadoMat, [side * (SPINE_HALF - 0.22), 0.55, z]);
      addBox(THREE, fixed, [0.08, 0.12, length], trimMat, [side * (SPINE_HALF - 0.22), 1.16, z]);
      addBox(THREE, fixed, [0.09, 0.18, length], stoneMat, [side * (SPINE_HALF - 0.22), 0.09, z]);
      // Pilasters.
      for (let p = Math.ceil(to / 6) * 6; p < from; p += 6) {
        if (p - to < 0.6 || from - p < 0.6) continue;
        addBox(THREE, fixed, [0.3, WALL_H - 0.3, 0.5], stoneMat, [side * (SPINE_HALF - 0.25), (WALL_H - 0.3) / 2, p]);
      }
    }
  }
  addBox(THREE, fixed, [SPINE_HALF * 2 + 0.8, WALL_H, 0.4], wallMat, [0, WALL_H / 2, SPINE_BACK - 0.2]);
  addBox(THREE, fixed, [SPINE_HALF * 2 + 0.8, WALL_H, 0.4], wallMat, [0, WALL_H / 2, SPINE_FRONT + 0.2]);
  addBox(THREE, fixed, [SPINE_HALF * 2, 0.12, 0.08], trimMat, [0, 1.16, SPINE_BACK + 0.04]);

  // Real lights along the gallery.
  // Few real lights: every light is paid for by every lit pixel.
  for (const z of [6, -22, -46]) {
    const light = new THREE.PointLight("#ffd9a0", 85, 34, 1.4);
    light.position.set(0, WALL_H - 0.8, z);
    scene.add(light);
  }

  // Doorways, with the wing's name above, and a hanging direction sign before each pair of doors.
  const names = fr.galerie.wings;
  for (const wing of WINGS) {
    const side = wing.side;
    const accent = kit.glow(wing.accent, 1.4);
    addBox(THREE, fixed, [0.4, WALL_H - DOOR_H, DOOR_HALF * 2], wallMat, [side * SPINE_HALF, DOOR_H + (WALL_H - DOOR_H) / 2, wing.cz]);
    for (const dz of [-1, 1]) {
      addBox(THREE, fixed, [0.8, DOOR_H, 0.3], stoneMat, [side * (SPINE_HALF - 0.2), DOOR_H / 2, wing.cz + dz * (DOOR_HALF + 0.05)]);
    }
    addBox(THREE, fixed, [0.12, 0.1, DOOR_HALF * 2], accent, [side * (SPINE_HALF - 0.22), DOOR_H - 0.02, wing.cz]);
    const nameTexture = kit.text(
      [
        { text: `${names[wing.id].kicker} · ${names[wing.id].part}`, size: 24, color: "#d4c7ae", weight: 700, gap: 4, upper: true },
        { text: names[wing.id].name, size: 64, color: wing.accent, display: true, weight: 600 },
      ],
      { w: 1024, h: 200, bg: "#12100d", align: "center", pad: 20, border: { color: wing.accent, width: 4 } },
    );
    const sign = kit.sign(DOOR_HALF * 2 - 0.1, 0.97, nameTexture);
    sign.position.set(side * (SPINE_HALF - 0.215), DOOR_H + 0.9, wing.cz);
    sign.rotation.y = -side * (Math.PI / 2);
    fixed.add(sign);
  }

  for (const cz of doorZ) {
    const z = cz + 3.9;
    addBox(THREE, fixed, [SPINE_HALF * 2, 0.22, 0.3], stoneMat, [0, WALL_H - 0.1, z]);
    for (const wing of WINGS.filter((w) => w.cz === cz)) {
      const x = wing.side * 3.1;
      const label = kit.text(
        [{ text: wing.side === -1 ? `←  ${names[wing.id].name}` : `${names[wing.id].name}  →`, size: 56, color: "#f4efe6", display: true, weight: 600 }],
        { w: 1024, h: 160, bg: "#12100d", align: "center", pad: 16, border: { color: wing.accent, width: 5 } },
      );
      const board = kit.sign(5.2, 0.81, label);
      board.position.set(x, WALL_H - 1.45, z);
      fixed.add(board);
      for (const dx of [-2.3, 2.3]) {
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), trimMat);
        cable.position.set(x + dx, WALL_H - 0.75, z);
        fixed.add(cable);
      }
    }
  }

  // ---------- Wings ----------
  kit.merge(fixed);
  const blockers: Three.Object3D[] = [fixed];
  const wingRoots = {} as Record<WingId, Three.Group>;
  const wingProps = {} as Record<WingId, Three.Group>;
  for (const wing of WINGS) {
    const root = new THREE.Group();
    root.position.set(wing.side * SPINE_HALF, 0, wing.cz);
    root.rotation.y = wingRotation(wing);
    scene.add(root);
    wingRoots[wing.id] = root;
    floors.push(buildWingShell(kit, wing, root, blockers));
    // Exhibits and decoration live in their own group, hidden when the visitor is far away.
    const props = new THREE.Group();
    root.add(props);
    wingProps[wing.id] = props;
  }
  return { wingRoots, wingProps, floors, blockers };
}

function buildWingShell(kit: Kit, wing: WingLayout, root: Three.Group, blockers: Three.Object3D[]): Three.Mesh {
  const { THREE } = kit;
  const spec = FLOORS[wing.id];
  const wall = kit.std(wing.wall, { roughness: 0.9 });
  const dado = kit.std(wing.dado, { roughness: 0.6 });
  const neon = kit.glow(wing.accent, 1.8);
  const baseboard = kit.std("#14120f", { roughness: 0.5 });
  const mid = WING_DEPTH / 2;
  const fixed = new THREE.Group();
  root.add(fixed);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(WING_DEPTH, WING_HALF * 2),
    kit.floor(spec.kind, [WING_DEPTH / 2, WING_HALF]),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(mid, 0, 0);
  floor.userData.floor = true;
  root.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(WING_DEPTH, WING_HALF * 2), kit.std(spec.ceiling, { roughness: 1 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(mid, WALL_H, 0);
  fixed.add(ceiling);

  // Far wall and the two side walls (the door wall is the gallery's wall).
  addBox(THREE, fixed, [0.4, WALL_H, WING_HALF * 2 + 0.8], wall, [WING_DEPTH + 0.2, WALL_H / 2, 0]);
  for (const side of [-1, 1]) {
    addBox(THREE, fixed, [WING_DEPTH + 0.4, WALL_H, 0.4], wall, [mid + 0.2, WALL_H / 2, side * (WING_HALF + 0.2)]);
    addBox(THREE, fixed, [WING_DEPTH, 1.1, 0.06], dado, [mid, 0.55, side * (WING_HALF - 0.03)]);
    addBox(THREE, fixed, [WING_DEPTH, 0.16, 0.07], baseboard, [mid, 0.08, side * (WING_HALF - 0.035)]);
    addBox(THREE, fixed, [WING_DEPTH, 0.09, 0.08], neon, [mid, 4.9, side * (WING_HALF - 0.04)]);
  }
  addBox(THREE, fixed, [0.06, 1.1, WING_HALF * 2], dado, [WING_DEPTH - 0.03, 0.55, 0]);
  addBox(THREE, fixed, [0.07, 0.16, WING_HALF * 2], baseboard, [WING_DEPTH - 0.035, 0.08, 0]);
  addBox(THREE, fixed, [0.08, 0.09, WING_HALF * 2], neon, [WING_DEPTH - 0.04, 4.9, 0]);

  // A light strip in the ceiling and the wing's real light.
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(WING_DEPTH - 4, 1.6),
    kit.basic(spec.light, { toneMapped: false }),
  );
  strip.rotation.x = Math.PI / 2;
  strip.position.set(mid, WALL_H - 0.02, 0);
  fixed.add(strip);
  kit.merge(fixed);
  blockers.push(fixed);
  const light = new THREE.PointLight(spec.light, spec.intensity, 26, 1.5);
  light.position.set(mid, WALL_H - 0.8, 0);
  root.add(light);
  return floor;
}
