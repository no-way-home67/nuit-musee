import type * as Three from "three";
import { buildExhibitModel } from "@/components/three/exhibit-models";
import { WINGS as CONTENT_WINGS } from "@/content/museum";
import { fr } from "@/i18n/fr";
import { SPINE_BACK, SPINE_HALF, WALL_H, WINGS } from "../layout";
import { addBox } from "../shell";
import type { BuildCtx } from "../types";

/** Hall d'accueil (Hygie, title, wing banners) and the end of the gallery (2046, wings to come). */
export function buildHall(ctx: BuildCtx): void {
  const { THREE, kit, root } = ctx;
  const marble = kit.std("#f4f2fa", { roughness: 0.3 });
  const gold = kit.std("#e2bd72", { roughness: 0.3, metalness: 0.85 });
  const text = fr.galerie;

  // ---------- Hygie on her plinth ----------
  const statue = new THREE.Group();
  statue.position.set(0, 0, 3);
  root.add(statue);
  for (const [r, h, y] of [[1.7, 0.2, 0.1], [1.45, 0.25, 0.32]] as const) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.08, h, 48), marble);
    step.position.y = y;
    statue.add(step);
  }
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 1.3), marble);
  pedestal.position.y = 0.9;
  statue.add(pedestal);
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.4), gold);
  frieze.position.y = 1.38;
  statue.add(frieze);
  // The Winged Victory of Samothrace when the model is available, a stylised bust otherwise.
  const victory = ctx.model("victory");
  let bust: Three.Object3D;
  if (victory) {
    bust = kit.fit(kit.merge(victory), 2.2, true);
    bust.position.y = 1.42;
  } else {
    bust = kit.merge(buildExhibitModel(THREE, "bust"));
    bust.scale.setScalar(1.15);
    bust.position.y = 2.75;
  }
  statue.add(bust);
  const plaque = kit.sign(
    1.1,
    0.34,
    kit.text([{ text: victory ? text.lobby.plaque : fr.hero.pin.split(" · ")[0]!, size: 34, color: "#1a1306", display: true, weight: 600, align: "center" }], {
      w: 440,
      h: 136,
      bg: "#e2bd72",
      align: "center",
      pad: 8,
    }),
  );
  plaque.position.set(0, 0.95, 0.67);
  statue.add(plaque);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.22, 64), kit.basic("#e2bd72", { side: THREE.DoubleSide, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.02, 3);
  root.add(ring);
  const beam = kit.beam("#fff2dc", WALL_H, 2.1, 0.12);
  beam.position.set(0, 0, 3);
  root.add(beam);
  ctx.station("hall-hygie", statue);
  ctx.obstacle(0, 3, 1.75);
  ctx.animate(({ now, reduced }) => {
    if (!reduced && !victory) bust.rotation.y = Math.sin(now / 4200) * 0.35;
  });

  // ---------- Title banner hanging over the first doors ----------
  const banner = kit.sign(
    8.6,
    1.9,
    kit.text(
      [
        { text: fr.brand, size: 150, color: "#e2bd72", display: true, weight: 700, align: "center", gap: 4 },
        { text: `${fr.museumName} · ${fr.span}`, size: 46, color: "#ffffff", display: true, weight: 600, align: "center", gap: 6 },
        { text: fr.tagline, size: 34, color: "#bdb4a5", weight: 500, align: "center" },
      ],
      { w: 1664, h: 368, bg: "#12100d", align: "center", pad: 20, border: { color: "#e2bd72", width: 12 } },
    ),
  );
  banner.position.set(0, WALL_H - 1.05, -0.2);
  root.add(banner);
  for (const dx of [-4.6, 4.6]) {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 6), kit.std("#c9a46a", { metalness: 0.8, roughness: 0.3 }));
    cable.position.set(dx, WALL_H - 0.35, -0.2);
    root.add(cable);
  }
  addBox(THREE, root, [SPINE_HALF * 2, 0.25, 0.3], marble, [0, WALL_H - 0.12, -0.2]);

  // ---------- A banner per wing along the walls: a preview of what is inside ----------
  const glyphs = { sante: "⚕", table: "♠", chiffres: "%", frise: "→", futur: "◇", acces: "☉" } as const;
  WINGS.forEach((wing, i) => {
    const info = text.wings[wing.id];
    const z = 9.2 - Math.floor(i / 2) * 3.3 + (i % 2 === 0 ? 0 : 0);
    const x = wing.side * (SPINE_HALF - 0.24);
    const poster = kit.sign(
      1.9,
      3.1,
      kit.text(
        [
          { text: glyphs[wing.id], size: 130, color: "#ffffff", weight: 700, align: "center", gap: 0 },
          { text: info.name, size: 44, color: "#ffffff", display: true, weight: 700, align: "center", gap: 8 },
          { text: info.part, size: 30, color: "#ffffffdd", weight: 500, align: "center" },
        ],
        { w: 380, h: 620, bg: wing.accent === "#e2bd72" ? "#6f4b00" : mix(wing.accent), align: "center", pad: 18, border: { color: wing.accent, width: 10 } },
      ),
    );
    poster.position.set(x, 2.9, z);
    poster.rotation.y = -wing.side * (Math.PI / 2);
    root.add(poster);
  });

  // Benches along the walls: nothing to bump into, a place to rest.
  const wood = kit.std("#8a5a33", { roughness: 0.6 });
  for (const x of [-4.7, 4.7]) {
    addBox(THREE, root, [0.7, 0.1, 2.2], wood, [x, 0.5, 5.2]);
    addBox(THREE, root, [0.6, 0.5, 0.1], kit.std("#2a2f45"), [x, 0.25, 4.3]);
    addBox(THREE, root, [0.6, 0.5, 0.1], kit.std("#2a2f45"), [x, 0.25, 6.1]);
  }

  // ---------- The end of the gallery: 2046 and the wings that will open later ----------
  const end = new THREE.Group();
  root.add(end);
  const back = SPINE_BACK + 0.25;
  const year = kit.sign(
    9,
    2.8,
    kit.text(
      [
        { text: "2046", size: 190, color: "#c9a8ff", display: true, weight: 700, align: "center", gap: 0 },
        { text: text.finale.sign, size: 40, color: "#ffffff", weight: 600, align: "center" },
      ],
      { w: 1440, h: 448, bg: null, align: "center", pad: 10 },
    ),
    true,
  );
  year.position.set(0, 4.7, back);
  end.add(year);

  const locked = CONTENT_WINGS.filter((wing) => wing.status === "locked");
  const spacing = 2.2;
  locked.forEach((wing, i) => {
    const x = (i - (locked.length - 1) / 2) * spacing;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.1, 0.12), kit.std("#2a2f66", { roughness: 0.5 }));
    frame.position.set(x, 1.55, back - 0.05);
    end.add(frame);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.85, 0.1), kit.std("#15183a", { roughness: 0.6 }));
    door.position.set(x, 1.45, back + 0.02);
    end.add(door);
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.1), gold);
    lock.position.set(x, 1.4, back + 0.1);
    end.add(lock);
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 20, Math.PI), gold);
    shackle.position.set(x, 1.55, back + 0.1);
    end.add(shackle);
    const name = kit.sign(
      1.8,
      0.62,
      kit.text([{ text: wing.title, size: 34, color: "#ffffff", weight: 600, align: "center" }], { w: 360, h: 124, bg: "#12100d", align: "center", pad: 8 }),
    );
    name.position.set(x, 2.55, back + 0.1);
    end.add(name);
  });
  ctx.station("hall-finale", end);
}

/** A dark version of an accent colour for poster backgrounds. */
function mix(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (shift: number) => Math.round(((n >> shift) & 255) * 0.42);
  return `rgb(${c(16)}, ${c(8)}, ${c(0)})`;
}
