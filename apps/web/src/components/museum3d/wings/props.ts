import type * as Three from "three";
import { buildExhibitModel } from "@/components/three/exhibit-models";
import { fr } from "@/i18n/fr";
import { EXHIBIT_MODEL } from "../models";
import { getStation } from "../stations";
import type { BuildCtx } from "../types";

/** A wall sign facing inwards, on a side wall (`v = ±8`), the far wall (`u = 20`), or the door wall. */
export function placeOnWall(
  sign: Three.Object3D,
  wall: "left" | "right" | "far",
  along: number,
  y: number,
): void {
  // Local frame: left wall is v = -8 (faces +v), right wall is v = +8 (faces -v), far wall is u = 20 (faces -u).
  if (wall === "left") {
    sign.position.set(along, y, -7.93);
    sign.rotation.y = 0;
  } else if (wall === "right") {
    sign.position.set(along, y, 7.93);
    sign.rotation.y = Math.PI;
  } else {
    sign.position.set(19.78, y, along);
    sign.rotation.y = -Math.PI / 2;
  }
}

/** Tints the shared glass so cases look the same everywhere. */
function glassMaterial(ctx: BuildCtx): Three.MeshPhysicalMaterial {
  return ctx.kit.once("glass", () =>
    new ctx.THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      roughness: 0.02,
      transparent: true,
      opacity: 0.1,
      clearcoat: 1,
      depthWrite: false,
    }),
  );
}

/** A plinth, glass case, turning 3D model, cartel and light cone for one exhibit. */
export function exhibitCase(ctx: BuildCtx, exhibitId: string, accent: string, dark = false): void {
  const { THREE, kit } = ctx;
  const exhibit = ctx.exhibits.find((e) => e.id === exhibitId);
  const station = getStation(`ex:${exhibitId}`);
  if (!exhibit || !station) return;
  const [u, v] = station.pos;
  const group = new THREE.Group();
  group.position.set(u, 0, v);
  ctx.root.add(group);

  const stone = kit.std(dark ? "#1c1540" : "#f4f2fa", { roughness: dark ? 0.25 : 0.35, metalness: dark ? 0.4 : 0 });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 1, 48), stone);
  plinth.position.y = 0.5;
  group.add(plinth);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.03, 8, 64), kit.glow(accent, 1.2));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.0;
  group.add(ring);

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 1.5), glassMaterial(ctx));
  box.position.y = 1.8;
  group.add(box);
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), new THREE.LineBasicMaterial({ color: dark ? accent : "#c9cde8" }));
  frame.position.copy(box.position);
  group.add(frame);

  const turntable = new THREE.Group();
  turntable.position.y = 1.75;
  // A downloaded model when there is one, otherwise the procedural one; batched either way.
  const modelName = EXHIBIT_MODEL[exhibitId];
  const downloaded = modelName ? ctx.model(modelName) : null;
  let model: Three.Object3D;
  if (downloaded) {
    model = kit.fit(kit.merge(downloaded), 1.1);
  } else {
    model = buildExhibitModel(THREE, exhibit.sculpture);
    model.scale.setScalar(0.55);
    kit.merge(model);
  }
  turntable.add(model);
  group.add(turntable);

  // The cartel, tilted on the aisle side of the plinth.
  const real = exhibit.realness === "real";
  const toAisle = v < 0 ? 1 : -1;
  const cartel = kit.sign(
    1.15,
    0.74,
    kit.text(
      [
        { text: String(exhibit.year), size: 58, color: dark ? "#c9a8ff" : "#7a5200", display: true, weight: 700, gap: 2 },
        { text: exhibit.title, size: 30, color: dark ? "#ffffff" : "#12142b", weight: 700, gap: 6 },
        { text: real ? `◆ ${fr.exhibit.real} et sourcé` : `◇ ${fr.exhibit.fictionLabel}`, size: 22, color: dark ? "#c9bdf0" : "#474c70", weight: 600 },
      ],
      { w: 460, h: 296, bg: dark ? "#150f33" : "#ffffff", pad: 22, valign: "middle", border: { color: accent, width: 8, dash: real ? [] : [18, 10] } },
    ),
  );
  cartel.position.set(0, 0.62, toAisle * 0.88);
  cartel.rotation.set(-0.35, toAisle === 1 ? 0 : Math.PI, 0, "YXZ");
  group.add(cartel);

  const beam = kit.beam(dark ? "#b9a0ff" : "#fff6e6", 6.4, 1.05, 0.11);
  group.add(beam);

  ctx.station(station.id, group);
  ctx.obstacle(u, v, 1.15);
  ctx.animate(({ dt, reduced, hovered }) => {
    if (reduced) return;
    turntable.rotation.y += dt * (hovered === station.id ? 1.6 : 0.45);
    (ring.material as Three.MeshStandardMaterial).emissiveIntensity += ((hovered === station.id ? 2.4 : 1.2) - (ring.material as Three.MeshStandardMaterial).emissiveIntensity) * 0.15;
  });
}

/** Draws a colour onto a darker translucent plane behind text (poster look). */
export function poster(
  ctx: BuildCtx,
  size: [number, number],
  blocks: Parameters<BuildCtx["kit"]["text"]>[0],
  options: { bg: string; border?: string; w?: number; h?: number; pad?: number; align?: "left" | "center" },
): Three.Mesh {
  const [w, h] = size;
  const px = options.w ?? Math.round(w * 220);
  const py = options.h ?? Math.round(h * 220);
  return ctx.kit.sign(
    w,
    h,
    ctx.kit.text(blocks, {
      w: px,
      h: py,
      bg: options.bg,
      pad: options.pad ?? 26,
      align: options.align ?? "left",
      border: options.border ? { color: options.border, width: 8 } : undefined,
    }),
  );
}

export function bench(ctx: BuildCtx, u: number, v: number, along: "u" | "v" = "u", color = "#8a5a33"): void {
  const { THREE, kit, root } = ctx;
  const group = new THREE.Group();
  group.position.set(u, 0, v);
  if (along === "v") group.rotation.y = Math.PI / 2;
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.65), kit.std(color, { roughness: 0.6 }));
  top.position.y = 0.5;
  group.add(top);
  for (const x of [-0.9, 0.9]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.55), kit.std("#2a2f45"));
    leg.position.set(x, 0.25, 0);
    group.add(leg);
  }
  root.add(group);
}
