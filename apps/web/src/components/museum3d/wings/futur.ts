import type * as Three from "three";
import { fr } from "@/i18n/fr";
import { WALL_H, WING_DEPTH, WING_HALF } from "../layout";
import { getStation } from "../stations";
import type { BuildCtx } from "../types";
import { exhibitCase, placeOnWall, poster } from "./props";

/** Aile du Futur imaginé: fiction from 2027 to 2046, always labelled as such. */
export function buildFutur(ctx: BuildCtx): void {
  const { THREE, kit, root, wing } = ctx;
  const accent = wing!.accent;
  const text = fr.galerie.wings.futur;

  // ---------- Stars on the ceiling ----------
  const count = 520;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = Math.random() * WING_DEPTH;
    positions[i * 3 + 1] = WALL_H - 0.04 - Math.random() * 0.01;
    positions[i * 3 + 2] = (Math.random() * 2 - 1) * WING_HALF;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  root.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: "#ffffff", size: 0.06, toneMapped: false })));

  // ---------- A veil over the doorway ----------
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(5, 4.4),
    new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  veil.rotation.y = Math.PI / 2;
  veil.position.set(0.45, 2.2, 0);
  root.add(veil);

  // ---------- The two imagined exhibits ----------
  for (const id of ["bague-2034", "coeur-2041"]) exhibitCase(ctx, id, accent, true);

  // ---------- A floating crystal and its satellites (decoration) ----------
  const crystal = new THREE.Group();
  crystal.position.set(12.5, 2.6, 0);
  root.add(crystal);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.75), kit.std("#1d1245", { emissive: accent, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.2 }));
  crystal.add(core);
  const cage = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1.05)), new THREE.LineBasicMaterial({ color: "#c9a8ff" }));
  crystal.add(cage);
  const orbit = new THREE.Group();
  crystal.add(orbit);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shard = new THREE.Mesh(new THREE.TetrahedronGeometry(0.14), kit.glow(i % 2 ? "#c9a8ff" : "#7fd8ff", 1.6));
    shard.position.set(Math.cos(a) * 1.6, Math.sin(a * 2) * 0.3, Math.sin(a) * 1.6);
    orbit.add(shard);
  }
  ctx.obstacle(12.5, 0, 1.2);
  ctx.animate(({ now, dt, reduced }) => {
    if (reduced) return;
    core.rotation.y += dt * 0.5;
    cage.rotation.y -= dt * 0.25;
    orbit.rotation.y += dt * 0.4;
    crystal.position.y = 2.6 + Math.sin(now / 1800) * 0.12;
  });

  // ---------- The neon sign: the fixed fiction label ----------
  const hero = getStation("futur-hero")!;
  const neon = kit.canvas(1536, 384, (c, w, h) => {
    c.fillStyle = "#0a0620";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#a885ff";
    c.lineWidth = 10;
    c.shadowColor = "#a885ff";
    c.shadowBlur = 28;
    c.strokeRect(20, 20, w - 40, h - 40);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#ffffff";
    c.font = kit.font({ size: 92, weight: 700, display: true });
    c.shadowBlur = 36;
    c.fillText("FUTUR IMAGINÉ", w / 2, h / 2 - 62);
    c.font = kit.font({ size: 70, weight: 600, display: true });
    c.fillStyle = "#e4d8ff";
    c.fillText("œuvre de fiction", w / 2, h / 2 + 30);
    c.shadowBlur = 0;
    c.font = kit.font({ size: 38, weight: 500 });
    c.fillStyle = "#c9bdf0";
    c.fillText("2027 → 2046", w / 2, h / 2 + 118);
  });
  const sign = kit.sign(9, 2.25, neon);
  placeOnWall(sign, "far", 0, 3.7);
  root.add(sign);
  ctx.station(hero.id, sign);
  ctx.animate(({ now, reduced }) => {
    (sign.material as Three.MeshBasicMaterial).color.setScalar(reduced ? 1 : 0.92 + Math.sin(now / 1100) * 0.08);
  });

  // ---------- Posters: what these works are not ----------
  const rules = poster(
    ctx,
    [5.4, 2.7],
    [
      { text: text.rulesTitle, size: 44, color: "#c9a8ff", display: true, weight: 700, gap: 10 },
      ...text.rules.map((rule) => ({ text: `◇ ${rule}`, size: 28, color: "#ffffff", weight: 500, gap: 6 })),
    ],
    { bg: "#150d38", border: accent, w: 1188, h: 594, pad: 30 },
  );
  placeOnWall(rules, "right", 12, 3.6);
  root.add(rules);
  const reals = poster(
    ctx,
    [4.4, 2.0],
    [
      { text: text.basedOnTitle, size: 40, color: "#7fd8ff", display: true, weight: 700, gap: 8 },
      { text: text.basedOn, size: 27, color: "#ffffff", weight: 500 },
    ],
    { bg: "#150d38", border: "#7fd8ff", w: 968, h: 440, pad: 28 },
  );
  placeOnWall(reals, "left", 4.5, 3.6);
  root.add(reals);
}
