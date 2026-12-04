import { buildExhibitModel } from "@/components/three/exhibit-models";
import { getRoom } from "@/content/museum";
import { fr } from "@/i18n/fr";
import { getStation } from "../stations";
import type { BuildCtx } from "../types";
import { bench, exhibitCase, placeOnWall } from "./props";

/** Aile Santé: the medical content. A giant DNA helix, five real exhibits in two rooms. */
export function buildSante(ctx: BuildCtx): void {
  const { THREE, kit, root, wing } = ctx;
  const accent = wing!.accent;
  const text = fr.galerie.wings.sante;
  const marble = kit.std("#f4f2fa", { roughness: 0.3 });

  // ---------- The helix at the heart of the wing ----------
  const hero = getStation("sante-hero")!;
  const group = new THREE.Group();
  group.position.set(hero.pos[0], 0, hero.pos[1]);
  root.add(group);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 0.4, 56), marble);
  base.position.y = 0.2;
  group.add(base);
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.04, 8, 64), kit.glow(accent, 1.6));
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.4;
  group.add(baseRing);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.9, 20), kit.std("#cfd6e8", { metalness: 0.6, roughness: 0.3 }));
  post.position.y = 0.85;
  group.add(post);
  const helix = new THREE.Group();
  helix.position.y = 3.0;
  const model = buildExhibitModel(THREE, "helix");
  model.scale.setScalar(1.55);
  helix.add(kit.merge(model));
  group.add(helix);
  group.add(kit.beam("#bfe8ff", 6.3, 1.7, 0.1));
  ctx.station(hero.id, group);
  ctx.obstacle(hero.pos[0], hero.pos[1], 1.65);
  ctx.animate(({ dt, reduced, hovered }) => {
    if (!reduced) helix.rotation.y += dt * (hovered === hero.id ? 1.2 : 0.35);
  });

  // ---------- The five real exhibits ----------
  for (const id of ["hpv-2006", "arnm-2020", "paludisme-2021", "crispr-2012", "casgevy-2023"]) {
    exhibitCase(ctx, id, accent);
  }

  // ---------- Walls ----------
  const far = kit.sign(
    9.2,
    2.3,
    kit.text(
      [
        { text: text.name, size: 132, color: "#12304f", display: true, weight: 700, align: "center", gap: 4 },
        { text: text.tagline, size: 40, color: "#2a5b8a", weight: 600, align: "center" },
      ],
      { w: 1472, h: 368, bg: null, align: "center", pad: 16 },
    ),
    true,
  );
  placeOnWall(far, "far", 0, 3.7);
  root.add(far);

  const rooms: [string, "left" | "right"][] = [
    ["immunite", "left"],
    ["genes", "right"],
  ];
  for (const [roomId, wall] of rooms) {
    const room = getRoom(roomId)!;
    const sign = kit.sign(
      5.4,
      1.5,
      kit.text(
        [
          { text: `${fr.wing.room} ${room.number} · ${room.title}`, size: 46, color: "#ffffff", display: true, weight: 700, gap: 6 },
          { text: room.intro, size: 26, color: "#e6f3ff", weight: 500 },
        ],
        { w: 1188, h: 330, bg: "#1d4f7a", pad: 26, border: { color: accent, width: 8 } },
      ),
    );
    placeOnWall(sign, wall, 10, 3.75);
    root.add(sign);
  }

  // A sourcing reminder on the door wall side, where the visitor comes in.
  const notice = kit.sign(
    4.2,
    1.2,
    kit.text(
      [
        { text: "◆ " + text.notice, size: 34, color: "#12142b", weight: 700, gap: 4 },
        { text: fr.footer.disclaimer, size: 22, color: "#474c70", weight: 500 },
      ],
      { w: 924, h: 264, bg: "#fff8d6", pad: 24, border: { color: "#d99a00", width: 8 } },
    ),
  );
  placeOnWall(notice, "right", 4, 2.6);
  root.add(notice);

  bench(ctx, 10, 3.9, "u");
  bench(ctx, 10, -3.9, "u");
}
