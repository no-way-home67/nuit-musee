import { fr } from "@/i18n/fr";
import { getStation } from "../stations";
import type { BuildCtx } from "../types";
import { addBox } from "../shell";
import { placeOnWall, poster } from "./props";

const CHIP_COLORS = ["#2f4bff", "#1d9a5a", "#ff4f6d", "#1a1a1a"] as const;

/** La Table: the casino-style quiz. Felt table, confidence chips, a wheel and the vault. */
export function buildTable(ctx: BuildCtx): void {
  const { THREE, kit, root, wing } = ctx;
  const accent = wing!.accent;
  const text = fr.galerie.wings.table;
  const gold = kit.std("#e2bd72", { roughness: 0.3, metalness: 0.85 });
  const wood = kit.std("#3a1f12", { roughness: 0.45 });
  const hero = getStation("table-hero")!;
  const [tu, tv] = hero.pos;

  // ---------- The felt table ----------
  const table = new THREE.Group();
  table.position.set(tu, 0, tv);
  root.add(table);
  const feltTexture = kit.canvas(1024, 1024, (ctx2d, w, h) => {
    const g = ctx2d.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w / 2);
    g.addColorStop(0, "#27895c");
    g.addColorStop(1, "#14583a");
    ctx2d.fillStyle = g;
    ctx2d.fillRect(0, 0, w, h);
    ctx2d.strokeStyle = "#e2bd72";
    ctx2d.lineWidth = 8;
    for (const r of [470, 440]) {
      ctx2d.beginPath();
      ctx2d.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      ctx2d.stroke();
    }
    // Four betting circles: the four confidence levels.
    const levels = fr.confidence.other;
    levels.forEach((level, i) => {
      const angle = (i / levels.length) * Math.PI * 2 + Math.PI / 4;
      const x = w / 2 + Math.cos(angle) * 300;
      const y = h / 2 + Math.sin(angle) * 300;
      ctx2d.beginPath();
      ctx2d.arc(x, y, 92, 0, Math.PI * 2);
      ctx2d.stroke();
      ctx2d.fillStyle = "#ffffff";
      ctx2d.font = kit.font({ size: 54, weight: 700, display: true });
      ctx2d.textAlign = "center";
      ctx2d.textBaseline = "middle";
      ctx2d.fillText(level.short, x, y);
    });
    ctx2d.fillStyle = "#e2bd72";
    ctx2d.font = kit.font({ size: 64, weight: 700, display: true });
    ctx2d.fillText("MISEZ VOTRE", w / 2, h / 2 - 34);
    ctx2d.fillText("CONFIANCE", w / 2, h / 2 + 34);
  });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.0, 0.9, 64), wood);
  rim.position.y = 0.45;
  table.add(rim);
  const felt = new THREE.Mesh(
    new THREE.CircleGeometry(2.95, 64),
    new THREE.MeshStandardMaterial({ map: feltTexture, roughness: 0.95 }),
  );
  felt.rotation.x = -Math.PI / 2;
  felt.position.y = 0.915;
  table.add(felt);
  const cushion = new THREE.Mesh(new THREE.TorusGeometry(3.02, 0.17, 12, 72), kit.std("#5b1a1a", { roughness: 0.5 }));
  cushion.rotation.x = Math.PI / 2;
  cushion.position.y = 0.95;
  table.add(cushion);
  // A fan of cards.
  const cardTexture = kit.canvas(128, 192, (c) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, 128, 192);
    c.strokeStyle = "#12142b";
    c.lineWidth = 4;
    c.strokeRect(2, 2, 124, 188);
    c.fillStyle = "#c9183a";
    c.font = "700 56px serif";
    c.textAlign = "center";
    c.fillText("♥", 64, 118);
    c.font = "700 30px serif";
    c.fillText("A", 24, 40);
  });
  for (let i = 0; i < 5; i++) {
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 0.62), [
      kit.std("#ffffff"),
      kit.std("#ffffff"),
      new THREE.MeshStandardMaterial({ map: cardTexture, roughness: 0.6 }),
      kit.std("#2f4bff"),
      kit.std("#ffffff"),
      kit.std("#ffffff"),
    ]);
    card.position.set(-0.4 + i * 0.2, 0.935 + i * 0.013, 1.3);
    card.rotation.y = (i - 2) * 0.22;
    table.add(card);
  }
  // A chandelier of warm bulbs above the table.
  const chandelier = new THREE.Group();
  chandelier.position.set(tu, 5.35, tv);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 8, 48), gold);
  hoop.rotation.x = Math.PI / 2;
  chandelier.add(hoop);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), kit.glow("#ffd9a8", 2.2));
    bulb.position.set(Math.cos(a) * 1.5, -0.08, Math.sin(a) * 1.5);
    chandelier.add(bulb);
  }
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), kit.std("#8a7a50"));
  chain.position.y = 0.65;
  chandelier.add(chain);
  root.add(chandelier);
  ctx.station(hero.id, table);
  ctx.obstacle(tu, tv, 3.6);

  // ---------- Four stacks of chips: the four confidence levels ----------
  const chips = new THREE.Group();
  root.add(chips);
  const chipGeo = kit.once("chip-geo", () => new THREE.CylinderGeometry(0.3, 0.3, 0.05, 28));
  const stripeGeo = kit.once("chip-stripe", () => new THREE.TorusGeometry(0.3, 0.012, 6, 28));
  const chipsStation = getStation("table-chips")!;
  CHIP_COLORS.forEach((color, i) => {
    const stack = new THREE.Group();
    stack.position.set(chipsStation.pos[0] - 1.65 + i * 1.1, 0.94, chipsStation.pos[1]);
    const height = 3 + i * 2;
    for (let k = 0; k < height; k++) {
      const chip = new THREE.Mesh(chipGeo, kit.std(color, { roughness: 0.4 }));
      chip.position.y = 0.025 + k * 0.052;
      chip.rotation.y = k * 0.3;
      stack.add(chip);
      const stripe = new THREE.Mesh(stripeGeo, kit.std("#ffffff"));
      stripe.rotation.x = Math.PI / 2;
      stripe.position.y = 0.025 + k * 0.052 + 0.026;
      stack.add(stripe);
    }
    const tag = kit.sign(
      0.62,
      0.3,
      kit.text([{ text: fr.confidence.other[i]!.short, size: 70, color: "#ffffff", display: true, weight: 700, align: "center" }], {
        w: 248,
        h: 120,
        bg: "#12100dcc",
        align: "center",
        pad: 6,
      }),
      true,
    );
    tag.position.set(0, height * 0.052 + 0.36, 0);
    tag.rotation.y = Math.PI;
    stack.add(tag);
    chips.add(kit.merge(stack));
  });
  ctx.station(chipsStation.id, chips);

  // ---------- Wheel of confidence ----------
  const wheelStation = getStation("table-wheel")!;
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(wheelStation.pos[0], 0, wheelStation.pos[1]);
  root.add(wheelGroup);
  const wheelTexture = kit.canvas(1024, 1024, (c, w, h) => {
    const sectors = 8;
    for (let i = 0; i < sectors; i++) {
      c.beginPath();
      c.moveTo(w / 2, h / 2);
      c.arc(w / 2, h / 2, w / 2 - 20, (i / sectors) * Math.PI * 2, ((i + 1) / sectors) * Math.PI * 2);
      c.closePath();
      c.fillStyle = CHIP_COLORS[i % 4]!;
      c.fill();
      c.strokeStyle = "#e2bd72";
      c.lineWidth = 8;
      c.stroke();
      const mid = ((i + 0.5) / sectors) * Math.PI * 2;
      c.save();
      c.translate(w / 2 + Math.cos(mid) * 330, h / 2 + Math.sin(mid) * 330);
      c.rotate(mid + Math.PI / 2);
      c.fillStyle = "#ffffff";
      c.font = kit.font({ size: 64, weight: 700, display: true });
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(fr.confidence.other[i % 4]!.short, 0, 0);
      c.restore();
    }
    c.beginPath();
    c.arc(w / 2, h / 2, 70, 0, Math.PI * 2);
    c.fillStyle = "#e2bd72";
    c.fill();
    c.lineWidth = 12;
    c.strokeStyle = "#12142b";
    c.beginPath();
    c.arc(w / 2, h / 2, w / 2 - 14, 0, Math.PI * 2);
    c.stroke();
  });
  const wheelFace = new THREE.Mesh(
    new THREE.CircleGeometry(1.25, 64),
    new THREE.MeshStandardMaterial({ map: wheelTexture, roughness: 0.4, side: THREE.DoubleSide }),
  );
  wheelFace.position.y = 2.4;
  wheelFace.rotation.y = -Math.PI / 2;
  wheelGroup.add(wheelFace);
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.07, 10, 64), gold);
  wheelRim.position.y = 2.4;
  wheelRim.rotation.y = -Math.PI / 2;
  wheelGroup.add(wheelRim);
  const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 3), kit.glow("#ffffff", 1));
  pointer.position.set(-0.1, 3.78, 0);
  pointer.rotation.set(0, 0, Math.PI);
  wheelGroup.add(pointer);
  for (const dz of [-0.8, 0.8]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.4, 10), kit.std("#2a2f45", { metalness: 0.5 }));
    leg.position.set(0.1, 1.2, dz);
    leg.rotation.x = -dz * 0.25;
    wheelGroup.add(leg);
  }
  wheelGroup.add(kit.beam("#ffe7a8", 6.2, 1.5, 0.1));
  ctx.station(wheelStation.id, wheelGroup);
  ctx.obstacle(wheelStation.pos[0], wheelStation.pos[1], 1.3);
  ctx.animate(({ dt, reduced }) => {
    if (!reduced) wheelFace.rotation.z += dt * 0.35;
  });

  // ---------- The vault ----------
  const vaultStation = getStation("table-vault")!;
  const vault = new THREE.Group();
  vault.position.set(vaultStation.pos[0], 2.4, vaultStation.pos[1]);
  vault.rotation.y = -Math.PI / 2;
  root.add(vault);
  const steel = kit.std("#aeb6c8", { metalness: 0.9, roughness: 0.28 });
  const frame = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.2, 16, 64), steel);
  vault.add(frame);
  const door = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.34, 64), kit.std("#7c869c", { metalness: 0.85, roughness: 0.35 }));
  door.rotation.x = Math.PI / 2;
  door.position.z = 0.1;
  vault.add(door);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 12), steel);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(a) * 1.4, Math.sin(a) * 1.4, 0.3);
    vault.add(bolt);
  }
  const wheelHandle = new THREE.Group();
  wheelHandle.position.z = 0.35;
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), gold);
    spoke.rotation.z = (i / 3) * Math.PI;
    wheelHandle.add(spoke);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 24), gold);
  hub.rotation.x = Math.PI / 2;
  wheelHandle.add(hub);
  const handleRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 36), gold);
  wheelHandle.add(handleRing);
  vault.add(wheelHandle);
  const vaultSign = kit.sign(
    4.2,
    0.9,
    kit.text(
      [{ text: text.vaultSign, size: 52, color: "#e2bd72", display: true, weight: 700, align: "center" }],
      { w: 840, h: 180, bg: "#150810", align: "center", pad: 12, border: { color: "#e2bd72", width: 8 } },
    ),
  );
  vaultSign.position.set(0, 2.55, 0.3);
  vault.add(vaultSign);
  // Gold bars on both sides of the door.
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      for (let k = 0; k < 3 - row; k++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.3), gold);
        bar.position.set(vaultStation.pos[0] - 0.7 + row * 0.12, 0.08 + row * 0.16, side * (2.4 + k * 0.5 + row * 0.25));
        root.add(bar);
      }
    }
  }
  // The downloaded bank-vault door replaces the procedural one when it is available.
  const vaultModel = ctx.model("vault");
  if (vaultModel) {
    for (const child of [...vault.children]) if (child !== vaultSign) child.removeFromParent();
    const door = kit.fit(kit.merge(vaultModel), 3.4, true);
    door.position.y = -2.4;
    door.rotation.y = Math.PI; // the model is authored facing away from the room
    vault.add(door);
    vaultSign.position.y = 1.55;
  } else {
    kit.merge(wheelHandle);
  }
  ctx.station(vaultStation.id, vault);

  // A blackjack table on the side: the casino look, from a real model.
  const poker = ctx.model("poker-table");
  if (poker) {
    const dealer = kit.fit(kit.merge(poker), 2.6, true);
    dealer.position.set(15.2, 0, -5.2);
    dealer.rotation.y = Math.PI;
    root.add(dealer);
    ctx.obstacle(15.2, -5.2, 1.6);
  }
  ctx.animate(({ dt, reduced }) => {
    if (!reduced) wheelHandle.rotation.z += dt * 0.25;
  });

  // ---------- Marquee and posters ----------
  const marquee = kit.sign(
    7.4,
    1.1,
    kit.text(
      [{ text: text.name.toUpperCase(), size: 92, color: "#e2bd72", display: true, weight: 700, align: "center" }],
      { w: 1184, h: 176, bg: "#150810", align: "center", pad: 8, border: { color: "#ff4f6d", width: 12 } },
    ),
  );
  placeOnWall(marquee, "far", 0, 5.6);
  root.add(marquee);
  // Three groups of bulbs pulsing slowly out of phase (well under 3 flashes per second).
  const bulbMaterials = [0, 1, 2].map(
    () => new THREE.MeshStandardMaterial({ color: "#ffd9a8", emissive: "#ffcf7a", emissiveIntensity: 2 }),
  );
  const bulbGroup = new THREE.Group();
  root.add(bulbGroup);
  const bulbGeo = kit.once("bulb-geo", () => new THREE.SphereGeometry(0.07, 8, 6));
  const bulbCount = 30;
  for (let i = 0; i < bulbCount; i++) {
    const t = i / bulbCount;
    const perimeter = 2 * (7.6 + 1.3);
    const d = t * perimeter;
    let vv: number;
    let y: number;
    if (d < 7.6) {
      vv = -3.8 + d;
      y = 5.6 + 0.65;
    } else if (d < 7.6 + 1.3) {
      vv = 3.8;
      y = 5.6 + 0.65 - (d - 7.6);
    } else if (d < 15.2 + 1.3) {
      vv = 3.8 - (d - 8.9);
      y = 5.6 - 0.65;
    } else {
      vv = -3.8;
      y = 5.6 - 0.65 + (d - 16.5);
    }
    const bulb = new THREE.Mesh(bulbGeo, bulbMaterials[i % 3]!);
    bulb.position.set(19.74, y, vv);
    bulbGroup.add(bulb);
  }
  kit.merge(bulbGroup);
  ctx.animate(({ now, reduced }) => {
    bulbMaterials.forEach((material, i) => {
      material.emissiveIntensity = reduced ? 2 : 1.4 + Math.sin(now / 900 + (i * Math.PI * 2) / 3) * 0.7;
    });
  });

  fr.howTo.steps.forEach((step, i) => {
    const card = poster(
      ctx,
      [3.4, 2.1],
      [
        { text: `${i + 1}. ${step.title}`, size: 40, color: "#e2bd72", display: true, weight: 700, gap: 8 },
        { text: step.text, size: 26, color: "#ffeef2", weight: 500 },
      ],
      { bg: "#2a0a18", border: accent, w: 748, h: 462, pad: 28 },
    );
    placeOnWall(card, "left", 5 + i * 5, 3.5);
    root.add(card);
  });
  const promises = poster(
    ctx,
    [5.6, 2.4],
    [
      { text: text.promisesTitle, size: 44, color: "#e2bd72", display: true, weight: 700, gap: 10 },
      ...fr.howTo.promises.map((promise) => ({ text: `✓ ${promise}`, size: 29, color: "#ffffff", weight: 500, gap: 6 })),
    ],
    { bg: "#2a0a18", border: "#e2bd72", w: 1232, h: 528, pad: 30 },
  );
  placeOnWall(promises, "right", 10, 3.5);
  root.add(promises);

  // Velvet ropes in front of the vault.
  for (const dz of [-1.6, 1.6]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1, 12), gold);
    post.position.set(17.6, 0.5, dz);
    root.add(post);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), gold);
    knob.position.set(17.6, 1.02, dz);
    root.add(knob);
  }
  addBox(THREE, root, [0.04, 0.05, 3.2], kit.std("#b3122f", { roughness: 0.5 }), [17.6, 0.85, 0]);
}
