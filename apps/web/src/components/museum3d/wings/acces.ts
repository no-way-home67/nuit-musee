import type * as Three from "three";
import { fr } from "@/i18n/fr";
import { getStation } from "../stations";
import type { BuildCtx, CalmApi } from "../types";
import { addBox } from "../shell";
import { bench, placeOnWall, poster } from "./props";

/** Letters of « MUSÉE » in six-dot braille: dots 1-3 on the left column, 4-6 on the right. */
const BRAILLE: number[][] = [
  [1, 3, 4], // M
  [1, 3, 6], // U
  [2, 3, 4], // S
  [1, 2, 3, 4, 5, 6], // É
  [1, 5], // E
];
const DOT_POS: Record<number, [number, number]> = {
  1: [-0.22, 0.46],
  2: [-0.22, 0],
  3: [-0.22, -0.46],
  4: [0.22, 0.46],
  5: [0.22, 0],
  6: [0.22, -0.46],
};

/** Aile Accessibilité: the challenge theme. Aa, braille, a keyboard and the calm-mode switch. */
export function buildAcces(ctx: BuildCtx): CalmApi {
  const { THREE, kit, root, wing } = ctx;
  const accent = wing!.accent;
  const text = fr.galerie.wings.acces;
  const teal = kit.std("#0f5a56", { roughness: 0.5 });

  // ---------- "Aa": text that adapts ----------
  const hero = getStation("acces-hero")!;
  const aa = new THREE.Group();
  aa.position.set(hero.pos[0], 0, hero.pos[1]);
  root.add(aa);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.4, 48), kit.std("#f4fbfa", { roughness: 0.3 }));
  base.position.y = 0.2;
  aa.add(base);
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.04, 8, 56), kit.glow(accent, 1.4));
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.4;
  aa.add(baseRing);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 12), kit.std("#cfd6e8", { metalness: 0.6, roughness: 0.3 }));
  mast.position.y = 1.1;
  aa.add(mast);
  const spinner = new THREE.Group();
  spinner.position.y = 3.0;
  const aaTexture = kit.text(
    [
      { text: "Aa", size: 330, color: "#0b1f1e", display: true, weight: 700, align: "center", gap: 0 },
      { text: text.aaCaption, size: 42, color: "#0f5a56", weight: 700, align: "center" },
    ],
    { w: 720, h: 520, bg: "#ffffff", align: "center", pad: 16, border: { color: accent, width: 14 } },
  );
  for (const flip of [0, Math.PI]) {
    const face = kit.sign(3.2, 2.31, aaTexture);
    face.rotation.y = flip;
    face.position.z = flip === 0 ? 0.03 : -0.03;
    spinner.add(face);
  }
  aa.add(spinner);
  aa.add(kit.beam("#e8fffd", 6.3, 1.7, 0.1));
  ctx.station(hero.id, aa);
  ctx.obstacle(hero.pos[0], hero.pos[1], 1.3);
  ctx.animate(({ now, reduced }) => {
    spinner.rotation.y = reduced ? 0.35 : Math.sin(now / 3200) * 0.9;
  });

  // ---------- Braille wall ----------
  const brailleStation = getStation("acces-braille")!;
  const wall = new THREE.Group();
  wall.position.set(19.68, 0, brailleStation.pos[1]);
  wall.rotation.y = -Math.PI / 2; // local x runs along v, +z points into the room.
  root.add(wall);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.2, 0.1), kit.std("#0b3f3c", { roughness: 0.5 }));
  panel.position.set(0, 2.6, -0.06);
  wall.add(panel);
  const panelEdge = new THREE.Mesh(new THREE.BoxGeometry(7, 3.4, 0.05), kit.glow(accent, 1));
  panelEdge.position.set(0, 2.6, -0.12);
  wall.add(panelEdge);
  const raised = new THREE.SphereGeometry(0.13, 16, 12);
  const flat = new THREE.SphereGeometry(0.035, 8, 6);
  const dotMat = kit.std("#ffffff", { roughness: 0.3 });
  const flatMat = kit.std("#2f6f6a", { roughness: 0.6 });
  const brailleDots = new THREE.Group();
  wall.add(brailleDots);
  BRAILLE.forEach((dots, cell) => {
    const cx = (cell - 2) * 1.2;
    for (let n = 1; n <= 6; n++) {
      const [dx, dy] = DOT_POS[n]!;
      const on = dots.includes(n);
      const dot = new THREE.Mesh(on ? raised : flat, on ? dotMat : flatMat);
      dot.position.set(cx + dx, 2.5 + dy, on ? 0.05 : 0);
      brailleDots.add(dot);
    }
  });
  kit.merge(brailleDots);
  const brailleCaption = kit.sign(
    6.6,
    0.8,
    kit.text(
      [{ text: text.brailleCaption, size: 52, color: "#ffffff", display: true, weight: 700, align: "center" }],
      { w: 1056, h: 128, bg: "#0b3f3c", align: "center", pad: 10, border: { color: accent, width: 8 } },
    ),
  );
  brailleCaption.position.set(0, 4.55, 0.02);
  wall.add(brailleCaption);
  ctx.station(brailleStation.id, wall);

  // ---------- Keyboard on a desk ----------
  const keyStation = getStation("acces-keys")!;
  const desk = new THREE.Group();
  desk.position.set(keyStation.pos[0], 0, keyStation.pos[1]);
  root.add(desk);
  const wood = kit.std("#c89b6a", { roughness: 0.5 });
  addBox(THREE, desk, [2.8, 0.08, 1.4], wood, [0, 0.78, 0]);
  for (const [x, z] of [[-1.2, -0.55], [1.2, -0.55], [-1.2, 0.55], [1.2, 0.55]] as const) {
    addBox(THREE, desk, [0.08, 0.75, 0.08], kit.std("#2a2f45"), [x, 0.375, z]);
  }
  addBox(THREE, desk, [2.2, 0.06, 0.8], kit.std("#1f2433", { roughness: 0.5 }), [0, 0.85, 0]);
  const keyGeo = kit.once("key-geo", () => new THREE.BoxGeometry(0.15, 0.05, 0.15));
  const rows = [12, 12, 11, 10];
  const lit = new Set(["0-0", "1-0", "2-10", "3-7", "3-8", "3-9"]); // Échap, Tab, Entrée, flèches
  const keyboard = new THREE.Group();
  desk.add(keyboard);
  rows.forEach((n, r) => {
    for (let k = 0; k < n; k++) {
      const on = lit.has(`${r}-${k}`);
      const key = new THREE.Mesh(keyGeo, on ? kit.glow("#e2bd72", 1.5) : kit.std("#e9ecf7", { roughness: 0.5 }));
      key.position.set(-0.98 + k * 0.178, 0.9, -0.27 + r * 0.18);
      keyboard.add(key);
    }
  });
  kit.merge(keyboard);
  addBox(THREE, desk, [0.9, 0.05, 0.15], kit.std("#e9ecf7"), [-0.2, 0.9, 0.45 + 0.0]);
  const caps = ["Tab", "Entrée", "Échap"];
  const floaters: Three.Mesh[] = [];
  caps.forEach((label, i) => {
    const cap = kit.sign(
      0.95,
      0.95,
      kit.text([{ text: label, size: label.length > 4 ? 76 : 96, color: "#12142b", display: true, weight: 700, align: "center" }], {
        w: 256,
        h: 256,
        bg: "#fff8d6",
        align: "center",
        pad: 8,
        border: { color: "#d99a00", width: 14 },
      }),
    );
    cap.position.set(-0.95 + i * 0.95, 2.1, 0);
    cap.rotation.y = 0;
    desk.add(cap);
    floaters.push(cap);
  });
  desk.add(kit.beam("#fff6d0", 6.2, 1.5, 0.09));
  ctx.station(keyStation.id, desk);
  ctx.obstacle(keyStation.pos[0], keyStation.pos[1], 1.5);
  ctx.animate(({ now, reduced }) => {
    floaters.forEach((cap, i) => {
      cap.position.y = 2.1 + (reduced ? 0 : Math.sin(now / 900 + i) * 0.07);
    });
  });

  // ---------- The calm-mode switch ----------
  const calmStation = getStation("acces-calm")!;
  const pedestal = new THREE.Group();
  pedestal.position.set(calmStation.pos[0], 0, calmStation.pos[1]);
  root.add(pedestal);
  addBox(THREE, pedestal, [1.1, 1.1, 1.1], teal, [0, 0.55, 0]);
  addBox(THREE, pedestal, [1.16, 0.06, 1.16], kit.glow(accent, 1.2), [0, 1.12, 0]);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.5), kit.std("#e9ecf7", { metalness: 0.5, roughness: 0.3 }));
  plate.position.y = 1.17;
  pedestal.add(plate);
  const lever = new THREE.Group();
  lever.position.y = 1.2;
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 10), kit.std("#cfd6e8", { metalness: 0.7, roughness: 0.3 }));
  stick.position.y = 0.35;
  lever.add(stick);
  const knobMaterial = new THREE.MeshStandardMaterial({ color: "#ff4f6d", emissive: "#ff4f6d", emissiveIntensity: 1.4, roughness: 0.4 });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), knobMaterial);
  knob.position.y = 0.72;
  lever.add(knob);
  pedestal.add(lever);
  const switchSign = kit.sign(
    1.5,
    0.8,
    kit.text(
      [
        { text: text.calmSign, size: 58, color: "#ffffff", display: true, weight: 700, align: "center", gap: 2 },
        { text: `${text.calmOff}  ◀  ▶  ${text.calmOn}`, size: 34, color: "#bff6f1", weight: 600, align: "center" },
      ],
      { w: 600, h: 320, bg: "#0b3f3c", align: "center", pad: 10, border: { color: accent, width: 8 } },
    ),
  );
  switchSign.position.set(0, 0.55, 0.57);
  switchSign.rotation.y = Math.PI;
  pedestal.add(switchSign);
  pedestal.add(kit.beam("#bff6f1", 6.2, 1.1, 0.09));
  ctx.station(calmStation.id, pedestal);
  ctx.obstacle(calmStation.pos[0], calmStation.pos[1], 0.9);

  let calm = false;
  let leverAngle = -0.7;
  ctx.animate(({ dt, reduced }) => {
    const target = calm ? 0.7 : -0.7;
    leverAngle = reduced ? target : leverAngle + (target - leverAngle) * Math.min(1, dt * 8);
    lever.rotation.z = leverAngle;
    knobMaterial.color.set(calm ? "#49e08b" : "#ff4f6d");
    knobMaterial.emissive.set(calm ? "#49e08b" : "#ff4f6d");
  });

  // ---------- Walls ----------
  const title = kit.sign(
    6.4,
    2.3,
    kit.text(
      [
        { text: text.name, size: 110, color: "#0b3f3c", display: true, weight: 700, align: "center", gap: 4 },
        { text: text.tagline, size: 38, color: "#0f5a56", weight: 600, align: "center" },
      ],
      { w: 1408, h: 506, bg: null, align: "center", pad: 14 },
    ),
    true,
  );
  placeOnWall(title, "far", -3.8, 3.9);
  root.add(title);
  const checks = poster(
    ctx,
    [5.8, 3.0],
    [
      { text: text.checksTitle, size: 44, color: "#0b3f3c", display: true, weight: 700, gap: 10 },
      ...text.checks.map((check) => ({ text: `✓ ${check}`, size: 27, color: "#12303a", weight: 600, gap: 5 })),
    ],
    { bg: "#ffffff", border: accent, w: 1276, h: 660, pad: 30 },
  );
  placeOnWall(checks, "right", 12, 3.4);
  root.add(checks);
  const contrast = poster(
    ctx,
    [4.2, 2.2],
    [
      { text: text.contrastTitle, size: 40, color: "#ffffff", display: true, weight: 700, gap: 8 },
      { text: text.contrast, size: 28, color: "#d8fffb", weight: 500 },
    ],
    { bg: "#0b3f3c", border: accent, w: 924, h: 484, pad: 28 },
  );
  placeOnWall(contrast, "left", 8, 3.5);
  root.add(contrast);
  bench(ctx, 14, 3.4, "u", "#c89b6a");

  return {
    setCalm(value: boolean) {
      calm = value;
    },
  };
}
