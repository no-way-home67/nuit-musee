/*
 * Floor plan of the 3D museum, in metres. Pure data and pure functions (no three.js), so the
 * React layer (minimap, menus) and the engine (collisions, routes) share one source of truth.
 *
 *            z = +12   ┌──────────── Hall d'accueil ────────────┐   (Hygie, title, start)
 *                      │                                         │
 *            z = -4    │ Santé (left)   ║ Grande galerie ║ La Table (right)
 *                      │ Chiffres       ║    (the spine) ║ La Frise
 *                      │ Futur imaginé  ║                ║ Accessibilité
 *            z = -58   └──────────── 2046 + ailes à venir ──────┘
 *
 * Every wing is built in its own local frame: `u` runs from the door into the wing (0 → 20) and
 * `v` runs across it (-8 → 8). Left wings are the same room turned by 180°.
 */

export type WingId = "sante" | "table" | "chiffres" | "frise" | "futur" | "acces";
export type RoomId = WingId | "hall" | "gallery";

export const SPINE_HALF = 6;
export const SPINE_FRONT = 12;
export const SPINE_BACK = -58;
export const HALL_END = -4;
export const WING_DEPTH = 20;
export const WING_HALF = 8;
export const WALL_H = 6.5;
export const DOOR_HALF = 2.5;
export const DOOR_H = 4.6;
export const EYE = 1.65;
export const BODY = 0.4;
export const START = { x: 0, z: 9.5 } as const;

export interface WingLayout {
  id: WingId;
  /** -1: left of the gallery, +1: right. */
  side: -1 | 1;
  /** Centre of the door along z. */
  cz: number;
  accent: string;
  wall: string;
  dado: string;
}

export const WINGS: readonly WingLayout[] = [
  { id: "sante", side: -1, cz: -12, accent: "#7fc8b4", wall: "#e6eee9", dado: "#a9c4b8" },
  { id: "table", side: 1, cz: -12, accent: "#d8574b", wall: "#2a0f12", dado: "#170709" },
  { id: "chiffres", side: -1, cz: -30, accent: "#7aa2ff", wall: "#121a2b", dado: "#0a0f1c" },
  { id: "frise", side: 1, cz: -30, accent: "#d9a441", wall: "#efe6d3", dado: "#b8955c" },
  { id: "futur", side: -1, cz: -48, accent: "#a48cff", wall: "#17122f", dado: "#0d0a20" },
  { id: "acces", side: 1, cz: -48, accent: "#e58a6c", wall: "#f3ece4", dado: "#d6b6a6" },
];

export function wingLayout(id: WingId): WingLayout {
  return WINGS.find((w) => w.id === id)!;
}

/** Local wing coordinates (u into the wing, v across) to world x/z. */
export function localToWorld(wing: WingLayout | null, u: number, v: number): { x: number; z: number } {
  if (!wing) return { x: u, z: v };
  return wing.side === 1
    ? { x: SPINE_HALF + u, z: wing.cz + v }
    : { x: -SPINE_HALF - u, z: wing.cz - v };
}

/** World yaw offset of a wing's local frame (left wings are turned 180°). */
export const wingRotation = (wing: WingLayout) => (wing.side === 1 ? 0 : Math.PI);

interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

const inside = (r: Rect, x: number, z: number) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;

function wingRect(wing: WingLayout, inset = 0): Rect {
  const a = localToWorld(wing, inset, -WING_HALF + inset);
  const b = localToWorld(wing, WING_DEPTH - inset, WING_HALF - inset);
  return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) };
}

const spineRect = (inset = 0): Rect => ({
  x0: -SPINE_HALF + inset,
  x1: SPINE_HALF - inset,
  z0: SPINE_BACK + inset,
  z1: SPINE_FRONT - inset,
});

/** Which room a point is in. */
export function roomAt(x: number, z: number): RoomId | null {
  for (const wing of WINGS) if (inside(wingRect(wing), x, z)) return wing.id;
  if (inside(spineRect(), x, z)) return z > HALL_END ? "hall" : "gallery";
  return null;
}

/** True when a body of radius BODY fits at (x, z): inside a room or a doorway, away from the walls. */
export function walkable(x: number, z: number): boolean {
  if (inside(spineRect(BODY), x, z)) return true;
  for (const wing of WINGS) {
    if (inside(wingRect(wing, BODY), x, z)) return true;
    // The doorway: a short passage through the spine wall.
    const door: Rect = {
      x0: wing.side === 1 ? SPINE_HALF - BODY - 0.05 : -SPINE_HALF - BODY - 0.05,
      x1: wing.side === 1 ? SPINE_HALF + BODY + 0.05 : -SPINE_HALF + BODY + 0.05,
      z0: wing.cz - DOOR_HALF + BODY,
      z1: wing.cz + DOOR_HALF - BODY,
    };
    if (inside(door, x, z)) return true;
  }
  return false;
}

export interface Point2 {
  x: number;
  z: number;
}

/** Waypoints from `from` to `to`, going through the doorways of the wings on the way. */
export function routeThroughDoors(from: Point2, to: Point2): Point2[] {
  const a = roomAt(from.x, from.z);
  const b = roomAt(to.x, to.z);
  const out: Point2[] = [];
  const wingA = WINGS.find((w) => w.id === a);
  const wingB = WINGS.find((w) => w.id === b);
  if (a === b && wingA) return [to];
  if (wingA) {
    out.push({ x: wingA.side * (SPINE_HALF + 1.8), z: wingA.cz }, { x: wingA.side * (SPINE_HALF - 1.8), z: wingA.cz });
  }
  if (wingB) {
    out.push({ x: wingB.side * (SPINE_HALF - 1.8), z: wingB.cz }, { x: wingB.side * (SPINE_HALF + 1.8), z: wingB.cz });
  }
  out.push(to);
  return out;
}

/** Pulls a point that is not walkable back into the nearest room. */
export function clampToWalkable(p: Point2): Point2 {
  if (walkable(p.x, p.z)) return p;
  const room = roomAt(p.x, p.z);
  const wing = WINGS.find((w) => w.id === room);
  const rect = wing ? wingRect(wing, BODY) : spineRect(BODY);
  return {
    x: Math.min(rect.x1, Math.max(rect.x0, p.x)),
    z: Math.min(rect.z1, Math.max(rect.z0, p.z)),
  };
}
