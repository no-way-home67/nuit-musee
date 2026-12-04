import type * as Three from "three";
import { FIRST_YEAR, LAST_YEAR, PRESENT_YEAR } from "@/content/museum";
import { fr } from "@/i18n/fr";
import { FRISE_U, friseV, friseY, getStation } from "../stations";
import type { BuildCtx } from "../types";
import { addBox } from "../shell";
import { placeOnWall, poster } from "./props";

const VIOLET = "#a885ff";

/** Aile de la Frise: 2006 → 2046 along the far wall; the portal of 2026 splits the real from the imagined. */
export function buildFrise(ctx: BuildCtx): void {
  const { THREE, kit, root, wing } = ctx;
  const gold = wing!.accent;
  const text = fr.galerie.wings.frise;
  const ribbonY = 2.0;

  // ---------- The ribbon ----------
  const ribbon = new THREE.Group();
  root.add(ribbon);
  addBox(THREE, ribbon, [0.06, 0.09, 7.2], kit.glow(gold, 1.4), [FRISE_U + 0.1, ribbonY, friseV(2016)]);
  const dashes = 24;
  for (let i = 0; i < dashes; i++) {
    const v = (i + 0.5) * (7 / dashes);
    addBox(THREE, ribbon, [0.06, 0.09, 0.16], kit.glow(VIOLET, 1.6), [FRISE_U + 0.1, ribbonY, v]);
  }
  for (let year = FIRST_YEAR; year <= LAST_YEAR; year += 5) {
    const v = friseV(year);
    const real = year <= PRESENT_YEAR;
    addBox(THREE, ribbon, [0.06, 0.34, 0.06], kit.glow(real ? gold : VIOLET, 1.3), [FRISE_U + 0.1, ribbonY, v]);
    const label = kit.sign(
      0.9,
      0.34,
      kit.text([{ text: String(year), size: 52, color: real ? "#7a5200" : "#5b2fc4", display: true, weight: 700, align: "center" }], {
        w: 360,
        h: 136,
        bg: null,
        align: "center",
        pad: 4,
      }),
      true,
    );
    label.position.set(FRISE_U + 0.1, ribbonY - 0.42, v);
    label.rotation.y = -Math.PI / 2;
    root.add(label);
  }

  kit.merge(ribbon);

  // ---------- One card and one diamond per exhibit ----------
  const diamond = kit.once("frise-diamond", () => new THREE.OctahedronGeometry(0.2));
  for (const exhibit of ctx.exhibits) {
    const station = getStation(`fx:${exhibit.id}`)!;
    const v = friseV(exhibit.year);
    const y = friseY(exhibit.id);
    const real = exhibit.realness === "real";
    const group = new THREE.Group();
    group.position.set(FRISE_U, 0, v);
    root.add(group);
    const card = kit.sign(
      1.5,
      0.95,
      kit.text(
        [
          { text: String(exhibit.year), size: 62, color: real ? "#7a5200" : "#c9a8ff", display: true, weight: 700, gap: 2 },
          { text: exhibit.title, size: 29, color: real ? "#12142b" : "#ffffff", weight: 700, gap: 4 },
          { text: real ? `◆ ${fr.timeline.pastSide}` : `◇ ${fr.exhibit.imagined}`, size: 22, color: real ? "#474c70" : "#d9ccf7", weight: 600 },
        ],
        { w: 480, h: 304, bg: real ? "#fffdf6" : "#1d1245", pad: 22, border: { color: real ? gold : VIOLET, width: 8, dash: real ? [] : [20, 12] } },
      ),
    );
    card.position.set(-0.04, y, 0);
    card.rotation.y = -Math.PI / 2;
    group.add(card);
    const stem = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, Math.abs(y - ribbonY) - 0.45, 0.03),
      kit.glow(real ? gold : VIOLET, 1),
    );
    stem.position.set(0, (y + ribbonY) / 2 + (y > ribbonY ? -0.02 : 0.02), 0);
    group.add(stem);
    const gem = new THREE.Mesh(diamond, real ? kit.glow(gold, 1.5) : kit.std("#1d1245", { emissive: VIOLET, emissiveIntensity: 0.9 }));
    gem.position.set(0.05, ribbonY, 0);
    gem.scale.set(0.5, 1, 1);
    group.add(gem);
    ctx.station(station.id, group);
  }

  // ---------- 2026: the beam and its label ----------
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, WALL_TO_CEILING, 0.1),
    new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, toneMapped: false }),
  );
  beam.position.set(FRISE_U + 0.12, WALL_TO_CEILING / 2, 0);
  root.add(beam);
  const today = kit.sign(
    3,
    0.62,
    kit.text([{ text: fr.timeline.today, size: 52, color: "#12142b", display: true, weight: 700, align: "center" }], {
      w: 600,
      h: 124,
      bg: "#ffffff",
      align: "center",
      pad: 8,
      border: { color: "#12142b", width: 6 },
    }),
  );
  placeOnWall(today, "far", 0, 5.95);
  root.add(today);
  for (const [v, color, label] of [
    [-3.5, "#7a5200", `← ${fr.timeline.pastSide}`],
    [3.5, "#5b2fc4", `${fr.exhibit.imagined} →`],
  ] as const) {
    const side = kit.sign(
      3.4,
      0.55,
      kit.text([{ text: label, size: 50, color: "#ffffff", display: true, weight: 700, align: "center" }], {
        w: 680,
        h: 110,
        bg: color,
        align: "center",
        pad: 8,
      }),
    );
    placeOnWall(side, "far", v, 5.95);
    root.add(side);
  }

  // ---------- The portal of 2026, in the middle of the room ----------
  const hero = getStation("frise-hero")!;
  const portal = new THREE.Group();
  portal.position.set(hero.pos[0], 0, hero.pos[1]);
  portal.rotation.y = -Math.PI / 2; // local x runs along v.
  root.add(portal);
  const R = 2.0;
  const archGold = new THREE.Mesh(new THREE.TorusGeometry(R, 0.14, 14, 40, Math.PI / 2), kit.glow(gold, 1.6));
  archGold.position.y = 2.2;
  archGold.rotation.z = Math.PI / 2;
  portal.add(archGold);
  const archViolet = new THREE.Mesh(new THREE.TorusGeometry(R, 0.14, 14, 40, Math.PI / 2), kit.glow(VIOLET, 1.8));
  archViolet.position.y = 2.2;
  portal.add(archViolet);
  for (const side of [-1, 1]) {
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 14), kit.glow(side < 0 ? gold : VIOLET, 1.6));
    column.position.set(side * R, 1.1, 0);
    portal.add(column);
    ctx.obstacle(hero.pos[0], -side * R, 0.4);
  }
  const shape = new THREE.Shape();
  shape.moveTo(-R, 0);
  shape.lineTo(R, 0);
  shape.lineTo(R, 2.2);
  shape.absarc(0, 2.2, R, 0, Math.PI, false);
  shape.lineTo(-R, 0);
  const veilTexture = kit.canvas(256, 8, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(255,210,63,0.55)");
    g.addColorStop(0.5, "rgba(255,255,255,0.12)");
    g.addColorStop(1, "rgba(168,133,255,0.6)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  veilTexture.repeat.set(1 / (2 * R), 1);
  veilTexture.offset.set(0.5, 0);
  veilTexture.wrapS = veilTexture.wrapT = THREE.ClampToEdgeWrapping;
  const veil = new THREE.Mesh(
    new THREE.ShapeGeometry(shape, 32),
    new THREE.MeshBasicMaterial({ map: veilTexture, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
  );
  portal.add(veil);
  const portalSign = kit.sign(
    2.6,
    0.55,
    kit.text([{ text: text.portal, size: 48, color: "#ffffff", display: true, weight: 700, align: "center" }], {
      w: 520,
      h: 110,
      bg: "#12142b",
      align: "center",
      pad: 8,
      border: { color: "#ffffff", width: 6 },
    }),
  );
  portalSign.position.set(0, 4.75, 0);
  portal.add(portalSign);
  const portalSignBack = portalSign.clone();
  portalSignBack.rotation.y = Math.PI;
  portal.add(portalSignBack);
  ctx.station(hero.id, portal);
  ctx.animate(({ now, reduced }) => {
    (veil.material as Three.MeshBasicMaterial).opacity = reduced ? 0.8 : 0.72 + Math.sin(now / 1500) * 0.1;
  });


  // ---------- Walls ----------
  const intro = poster(
    ctx,
    [4.8, 2.3],
    [
      { text: text.name, size: 46, color: "#7a5200", display: true, weight: 700, gap: 8 },
      { text: fr.timeline.intro, size: 28, color: "#3a2a08", weight: 500 },
    ],
    { bg: "#fff8e6", border: gold, w: 1056, h: 506, pad: 30 },
  );
  placeOnWall(intro, "left", 7, 3.6);
  root.add(intro);
  const imagined = poster(
    ctx,
    [4.8, 2.3],
    [
      { text: fr.exhibit.fictionLabel, size: 42, color: "#c9a8ff", display: true, weight: 700, gap: 8 },
      { text: text.fictionNote, size: 28, color: "#efe9ff", weight: 500 },
    ],
    { bg: "#1d1245", border: VIOLET, w: 1056, h: 506, pad: 30 },
  );
  placeOnWall(imagined, "right", 7, 3.6);
  root.add(imagined);
}

const WALL_TO_CEILING = 6.5;
