import type * as Three from "three";
import { FALSE_POSITIVE_RATE, POPULATION, SENSITIVITY } from "@/content/installation";
import { fr } from "@/i18n/fr";
import { getStation } from "../stations";
import type { BuildCtx, InstallationApi, InstallationCounts } from "../types";
import { placeOnWall, poster } from "./props";

const COLS = 50;
const DOT = { tp: "#e2bd72", fn: "#ff8a9b", fp: "#c9a8ff", tn: "#3a4690" } as const;
const SCALE = { tp: 1.35, fn: 1.1, fp: 1.0, tn: 0.6 } as const;

/** Aile des Chiffres: 1 000 visitors take a test, as a wall of dots that follows the interactive panel. */
export function buildChiffres(ctx: BuildCtx): InstallationApi {
  const { THREE, kit, root, wing } = ctx;
  const accent = wing!.accent;
  const text = fr.galerie.wings.chiffres;
  const hero = getStation("chiffres-hero")!;

  // ---------- The wall of dots ----------
  const wall = new THREE.Group();
  wall.position.set(19.7, 0, 0);
  wall.rotation.y = -Math.PI / 2; // local x runs along v, local +z points back into the room.
  root.add(wall);
  const backing = new THREE.Mesh(new THREE.BoxGeometry(14.2, 5.9, 0.12), kit.std("#04070f", { roughness: 0.4 }));
  backing.position.set(0, 3.35, -0.08);
  wall.add(backing);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(14.5, 6.2, 0.06), kit.glow(accent, 1.1));
  frame.position.set(0, 3.35, -0.15);
  wall.add(frame);

  const dots = new THREE.InstancedMesh(
    new THREE.CircleGeometry(0.075, 12),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    POPULATION,
  );
  const positions: [number, number][] = [];
  for (let i = 0; i < POPULATION; i++) {
    positions.push([(-(COLS - 1) / 2 + (i % COLS)) * 0.27, 4.85 - Math.floor(i / COLS) * 0.22]);
  }
  dots.position.z = 0.0;
  wall.add(dots);

  const stripTexture = kit.canvas(2048, 176, () => {});
  const strip = kit.sign(13.6, 13.6 * (176 / 2048), stripTexture);
  strip.position.set(0, 5.72, 0.01);
  wall.add(strip);

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();

  const drawStrip = (counts: InstallationCounts) => {
    const canvas = stripTexture.image as HTMLCanvasElement;
    const c = canvas.getContext("2d")!;
    const w = canvas.width;
    const h = canvas.height;
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#04070f";
    c.fillRect(0, 0, w, h);
    c.textBaseline = "top";
    c.textAlign = "center";
    c.fillStyle = "#ffffff";
    c.font = kit.font({ size: 64, weight: 700, display: true });
    c.fillText(fr.population.verdict(counts.tp, counts.positives, counts.ppvPercent), w / 2, 12, w - 60);
    const legend: [string, keyof typeof DOT, string][] = [
      ["●", "tp", fr.population.tp],
      ["●", "fp", fr.population.fp],
      ["●", "fn", fr.population.fn],
      ["●", "tn", fr.population.tn],
    ];
    c.font = kit.font({ size: 26, weight: 500 });
    c.textAlign = "left";
    const gap = 28;
    const widths = legend.map(([, , label]) => c.measureText(label).width + 56);
    let x = (w - widths.reduce((a, b) => a + b, 0) - gap * (legend.length - 1)) / 2;
    legend.forEach(([, key, label], i) => {
      c.fillStyle = DOT[key];
      c.beginPath();
      c.arc(x + 14, 134, 10 * SCALE[key], 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#dfe4ff";
      c.fillText(label, x + 42, 120);
      x += widths[i]! + gap;
    });
    stripTexture.needsUpdate = true;
  };

  const update = (counts: InstallationCounts) => {
    const order: (keyof typeof DOT)[] = [];
    (["tp", "fn", "fp", "tn"] as const).forEach((key) => {
      for (let k = 0; k < counts[key]; k++) order.push(key);
    });
    for (let i = 0; i < POPULATION; i++) {
      const key = order[i] ?? "tn";
      const [x, y] = positions[i]!;
      position.set(x, y, 0);
      scale.setScalar(SCALE[key]);
      matrix.compose(position, quaternion, scale);
      dots.setMatrixAt(i, matrix);
      dots.setColorAt(i, color.set(DOT[key]));
    }
    dots.instanceMatrix.needsUpdate = true;
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
    drawStrip(counts);
  };

  // A first state before the React panel reports its own (1 % of sick people).
  const sick = Math.round(POPULATION * 0.01);
  const tp = Math.round(SENSITIVITY * sick);
  const fp = Math.round(FALSE_POSITIVE_RATE * (POPULATION - sick));
  update({ tp, fn: sick - tp, fp, tn: POPULATION - sick - fp, positives: tp + fp, ppvPercent: `${Math.round((tp / (tp + fp)) * 100)} %` });

  ctx.station(hero.id, wall);

  // ---------- The test gate: visitors walk through it ----------
  const gate = new THREE.Group();
  gate.position.set(3.6, 0, 0);
  root.add(gate);
  const steel = kit.std("#2b3550", { metalness: 0.7, roughness: 0.35 });
  for (const side of [-1, 1]) {
    const column = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.1, 0.4), steel);
    column.position.set(0, 2.05, side * 2.4);
    gate.add(column);
    ctx.obstacle(3.6, side * 2.4, 0.4);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 5.2), steel);
  lintel.position.y = 4.35;
  gate.add(lintel);
  const gateSign = kit.sign(
    3.6,
    0.7,
    kit.text([{ text: text.gate, size: 50, color: "#49e08b", display: true, weight: 700, align: "center" }], { w: 720, h: 140, bg: "#04070f", align: "center", pad: 8, border: { color: accent, width: 8 } }),
  );
  gateSign.position.set(-0.28, 4.35, 0);
  gateSign.rotation.y = -Math.PI / 2;
  gate.add(gateSign);
  const scan = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 0.08),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.8, side: THREE.DoubleSide, toneMapped: false }),
  );
  scan.rotation.y = Math.PI / 2;
  gate.add(scan);
  ctx.animate(({ now, reduced }) => {
    scan.position.y = reduced ? 2 : 0.3 + ((now / 2600) % 1) * 3.6;
    (scan.material as Three.MeshBasicMaterial).opacity = reduced ? 0.6 : 0.8 * Math.sin(Math.PI * ((now / 2600) % 1));
  });

  // ---------- The test console ----------
  const consoleStation = getStation("chiffres-test")!;
  const podium = new THREE.Group();
  podium.position.set(consoleStation.pos[0], 0, consoleStation.pos[1]);
  root.add(podium);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.95, 0.8), kit.std("#0e1a2e", { roughness: 0.4, metalness: 0.4 }));
  body.position.y = 0.475;
  podium.add(body);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.05, 0.84), kit.glow(accent, 1.4));
  edge.position.y = 0.96;
  podium.add(edge);
  const screen = kit.sign(
    1.36,
    0.8,
    kit.text(
      [
        { text: text.consoleTitle, size: 50, color: "#49e08b", display: true, weight: 700, gap: 6 },
        { text: `${Math.round(SENSITIVITY * 100)} % ${text.consoleSick}`, size: 32, color: "#ffffff", weight: 600, gap: 2 },
        { text: `${Math.round(FALSE_POSITIVE_RATE * 100)} % ${text.consoleHealthy}`, size: 32, color: "#ffffff", weight: 600 },
      ],
      { w: 544, h: 320, bg: "#04101c", pad: 22, border: { color: accent, width: 6 } },
    ),
  );
  screen.position.set(0, 1.28, -0.05);
  screen.rotation.set(-0.5, Math.PI, 0, "YXZ");
  podium.add(screen);
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 24), kit.glow("#ff4f6d", 1.8));
  button.position.set(0, 1.01, -0.28);
  podium.add(button);
  podium.add(kit.beam("#7dffc0", 6, 1.0, 0.08));
  ctx.station(consoleStation.id, podium);
  ctx.obstacle(consoleStation.pos[0], consoleStation.pos[1], 1.0);
  ctx.animate(({ now, reduced }) => {
    button.scale.y = reduced ? 1 : 1 + Math.sin(now / 500) * 0.25;
  });

  // ---------- Posters ----------
  const intro = poster(
    ctx,
    [4.6, 2.5],
    [
      { text: text.posterTitle, size: 44, color: "#49e08b", display: true, weight: 700, gap: 10 },
      { text: fr.population.intro, size: 28, color: "#e6fff1", weight: 500 },
    ],
    { bg: "#0a1b2c", border: accent, w: 1012, h: 550, pad: 30 },
  );
  placeOnWall(intro, "right", 6, 3.5);
  root.add(intro);
  const lesson = poster(
    ctx,
    [4.6, 2.5],
    [
      { text: text.lessonTitle, size: 44, color: "#e2bd72", display: true, weight: 700, gap: 10 },
      { text: fr.population.lesson, size: 28, color: "#fff6d6", weight: 500 },
    ],
    { bg: "#0a1b2c", border: "#e2bd72", w: 1012, h: 550, pad: 30 },
  );
  placeOnWall(lesson, "right", 14, 3.5);
  root.add(lesson);

  return { update };
}
