import { Raster, seeded } from "../pixel/raster";
import { P, sprite } from "../pixel/sprites";

/*
 * 8-bit science explainers: tiny looping pixel animations, one idea each, drawn frame by frame
 * on a 96 × 54 grid. Every scene has a text caption (src/i18n) that says what it shows.
 * No flashing: nothing changes brightness across the whole screen, only small things move.
 */

export const SCENE_W = 96;
export const SCENE_H = 54;
export const SCENE_FPS = 8;

export type SceneId =
  | "immune"
  | "shell"
  | "chrono"
  | "mrna"
  | "nucleus"
  | "mosquito"
  | "cas9"
  | "sickle"
  | "baseline"
  | "printer"
  | "portal";

interface Scene {
  frames: number;
  /** The frame shown when motion is reduced: the one that tells the story best. */
  keyFrame: number;
  draw: (r: Raster, f: number) => void;
}

const NAVY = "#10163a";
const CELL = "#24306e";

function fill(r: Raster, colour: string) {
  r.rect(0, 0, SCENE_W, SCENE_H, { fill: colour });
}

function dust(r: Raster, seed: number, colour = "#1d2a6b") {
  const rand = seeded(seed);
  for (let i = 0; i < 40; i++) r.set(Math.floor(rand() * SCENE_W), Math.floor(rand() * SCENE_H), colour);
}

function stamp(r: Raster, source: Raster, ox: number, oy: number) {
  for (const run of source.runs()) {
    for (let i = 0; i < run.w; i++) r.set(Math.round(ox) + run.x + i, Math.round(oy) + run.y, run.colour);
  }
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));
const tri = (t: number) => 1 - Math.abs(((t % 2) + 2) % 2 - 1);

/** A small Y-shaped antibody pointing in direction `angle`. */
function antibody(r: Raster, x: number, y: number, angle: number) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const style = { fill: P.yellow };
  r.capsule(x - c * 3, y - s * 3, x, y, 0.7, style);
  r.capsule(x, y, x + c * 2 - s * 2, y + s * 2 + c * 2, 0.7, style);
  r.capsule(x, y, x + c * 2 + s * 2, y + s * 2 - c * 2, 0.7, style);
}

function immuneCell(r: Raster, x: number, y: number, learnt: boolean) {
  r.disc(x, y, 7, { fill: P.marble, shade: P.marbleShade, light: P.white });
  r.set(x - 2, y - 1, P.ink);
  r.set(x + 2, y - 1, P.ink);
  r.rect(x - 1, y + 2, 3, 1, { fill: P.ink });
  if (learnt) r.shape((px, py) => Math.abs(Math.hypot(px - x, py - y) - 8.5) < 0.6, { fill: P.yellow });
}

const SCENES: Record<SceneId, Scene> = {
  immune: {
    frames: 64,
    keyFrame: 54,
    draw(r, f) {
      fill(r, NAVY);
      dust(r, 1);
      if (f < 30) stamp(r, sprite("syringe"), lerp(-24, 4, f / 14), 12);
      for (let i = 0; i < 4; i++) {
        const t = (f - 14 - i * 2) / 10;
        if (t > 0 && t < 1) r.disc(lerp(10, 36, t), lerp(36, 28, t), 1.2, { fill: P.blue });
      }
      if (f >= 18) immuneCell(r, 40, 28, f >= 24);
      if (f >= 30) stamp(r, sprite("virus"), lerp(96, 62, (f - 30) / 10), 16);
      for (let i = 0; i < 3; i++) {
        const t = (f - 40 - i * 3) / 8;
        if (t <= 0) continue;
        const angle = -0.6 + i * 0.6;
        const tx = 74 - Math.cos(angle) * 11;
        const ty = 28 - Math.sin(angle) * 11;
        antibody(r, lerp(48, tx, t), lerp(28, ty, t), angle);
      }
    },
  },

  shell: {
    frames: 64,
    keyFrame: 50,
    draw(r, f) {
      fill(r, NAVY);
      dust(r, 2);
      stamp(r, sprite("virus"), 36, 15);
      // The genetic material leaves the virus, which stays an empty shell.
      const rand = seeded(9);
      for (let i = 0; i < 7; i++) {
        const angle = rand() * Math.PI * 2;
        const t = Math.max(0, (f - 12) / 18);
        const d = t * 40;
        if (t < 1) r.disc(48 + Math.cos(angle) * d, 27 + Math.sin(angle) * d * 0.6, 1, { fill: P.yellow });
      }
      if (f >= 20) r.disc(48, 27, 3.5, { fill: "#a3203c" });
      for (let i = 0; i < 3; i++) {
        const t = (f - 34 - i * 4) / 8;
        if (t <= 0) continue;
        const angle = Math.PI * (0.8 + i * 0.2);
        antibody(r, lerp(6, 48 + Math.cos(angle) * 11, t), lerp(10 + i * 16, 27 - Math.sin(angle) * 11, t), angle + Math.PI);
      }
    },
  },

  chrono: {
    frames: 48,
    keyFrame: 24,
    draw(r, f) {
      fill(r, NAVY);
      dust(r, 3);
      // Hourglass.
      const sand = f / 48;
      r.shape((x, y) => y >= 6 && y <= 36 && Math.abs(x - 48) <= Math.abs(y - 21) * 0.6 + 1, { fill: "#3a4aa8" });
      r.shape((x, y) => y >= 6 + sand * 13 && y < 20 && Math.abs(x - 48) <= Math.abs(y - 21) * 0.6, { fill: P.yellow });
      r.shape((x, y) => y > 36 - sand * 12 && y <= 36 && Math.abs(x - 48) <= Math.abs(y - 21) * 0.6, { fill: P.yellow });
      if (f % 2 === 0) r.set(48, 21 + (f % 6), P.yellow);
      r.rect(38, 4, 21, 2, { fill: P.brown });
      r.rect(38, 37, 21, 2, { fill: P.brown });
      // A timeline 2006 → 2046 with a "?" sliding along it.
      r.rect(8, 46, 80, 1, { fill: P.grey });
      for (let i = 0; i <= 8; i++) r.rect(8 + i * 10, 44, 1, 5, { fill: i === 4 ? P.white : P.greyShade });
      const mx = Math.round(lerp(10, 86, tri(f / 24)));
      r.rect(mx - 1, 39, 3, 1, { fill: P.white });
      r.rect(mx + 1, 40, 1, 1, { fill: P.white });
      r.rect(mx, 41, 1, 1, { fill: P.white });
      r.rect(mx, 43, 1, 1, { fill: P.white });
    },
  },

  mrna: {
    frames: 64,
    keyFrame: 58,
    draw(r, f) {
      fill(r, NAVY);
      r.ellipse(48, 28, 42, 23, { fill: CELL, shade: P.violetShade, light: P.violet });
      const length = Math.min(52, f * 2.2);
      for (let x = 0; x < length; x++) {
        const px = 10 + x;
        r.set(px, Math.round(30 + 2 * Math.sin(px / 3)), P.yellow);
        if (x % 4 === 0) r.set(px, Math.round(31 + 2 * Math.sin(px / 3)), P.green);
      }
      if (f >= 20 && f < 50) {
        const x = lerp(12, 58, (f - 20) / 28);
        r.ellipse(x, 26, 4, 3, { fill: P.grey, shade: P.greyShade });
        r.ellipse(x, 33, 5, 3, { fill: P.grey, shade: P.greyShade });
      }
      const spikes = Math.max(0, Math.min(8, Math.floor((f - 40) / 2)));
      for (let i = 0; i < spikes; i++) {
        const a = -Math.PI / 2 + (i - 3.5) * 0.32;
        const bx = 48 + Math.cos(a) * 42, by = 28 + Math.sin(a) * 23;
        r.capsule(bx, by, bx + Math.cos(a) * 4, by + Math.sin(a) * 4, 0.6, { fill: P.redShade });
        r.disc(bx + Math.cos(a) * 5, by + Math.sin(a) * 5, 1.4, { fill: P.red });
      }
    },
  },

  nucleus: {
    frames: 64,
    keyFrame: 22,
    draw(r, f) {
      fill(r, NAVY);
      r.ellipse(48, 28, 44, 24, { fill: CELL, shade: P.violetShade, light: P.violet });
      r.disc(66, 28, 13, { fill: "#1a2560", shade: P.blueShade, light: P.blue });
      for (let y = 18; y <= 38; y++) {
        r.set(Math.round(66 + 4 * Math.sin(y * 0.6)), y, P.blue);
        r.set(Math.round(66 - 4 * Math.sin(y * 0.6)), y, P.pink);
      }
      if (f < 36) {
        // Goes towards the nucleus, bounces off its border, comes back.
        const x = f < 18 ? lerp(10, 44, f / 18) : lerp(44, 22, (f - 18) / 18);
        for (let i = 0; i < 8; i++) r.set(Math.round(x + i), Math.round(28 + Math.sin((x + i) / 2)), P.yellow);
        if (f >= 16 && f <= 20) {
          r.set(51, 24, P.white);
          r.set(51, 32, P.white);
          r.set(52, 28, P.white);
        }
      } else {
        // Then it breaks down into pieces that disappear.
        const left = Math.max(0, 8 - Math.floor((f - 36) / 3));
        for (let i = 0; i < left; i++) r.set(22 + i * 3, 28 + ((i * 7 + f) % 5) - 2, P.yellow);
      }
    },
  },

  mosquito: {
    frames: 64,
    keyFrame: 52,
    draw(r, f) {
      fill(r, NAVY);
      dust(r, 4);
      r.rect(0, 42, SCENE_W, 12, { fill: "#ffcf9f", light: "#ffe3c4" }); // skin
      r.ellipse(82, 48, 10, 5, { fill: "#8a2f3c", shade: "#5c1f28" }); // liver
      const landed = f >= 20;
      const mx = landed ? 34 : lerp(-6, 34, f / 20);
      const my = landed ? 36 : lerp(8, 36, f / 20) + Math.sin(f) * 2;
      r.capsule(mx - 5, my, mx + 4, my, 1.5, { fill: "#3a2f2f" });
      r.capsule(mx + 4, my, mx + 9, my + 4, 0.5, { fill: "#3a2f2f" }); // proboscis
      const wing = f % 2 === 0 || landed ? -4 : -2;
      r.ellipse(mx - 1, my + wing, 4, 1.6, { fill: "#d8f3ff" });
      for (let i = -1; i <= 1; i++) r.capsule(mx + i * 3, my, mx + i * 3 - 1, my + 5, 0.4, { fill: "#3a2f2f" });
      const shield = f >= 40;
      for (let i = 0; i < 5; i++) {
        const t = (f - 24 - i * 3) / 14;
        if (t <= 0) continue;
        const stopAt = shield && i >= 2 ? 0.7 : 1;
        const tt = Math.min(t, stopAt);
        if (tt >= 1) continue;
        r.disc(lerp(43, 80, tt), 46 + Math.sin(tt * 9 + i) * 1.5, 1, { fill: P.red });
      }
      if (shield) r.shape((x, y) => Math.abs(Math.hypot(x - 82, (y - 48) * 1.6) - 14) < 0.9 && y < 54, { fill: P.cyan });
    },
  },

  cas9: {
    frames: 64,
    keyFrame: 44,
    draw(r, f) {
      fill(r, NAVY);
      dust(r, 5);
      const cut = f >= 36;
      const drift = cut ? Math.min(4, (f - 36) / 3) : 0;
      for (let x = 0; x < SCENE_W; x++) {
        const gap = cut && x >= 46 && x <= 50;
        if (gap) continue;
        const dx = x < 48 ? -drift : drift;
        r.set(Math.round(x + dx), 22, P.blue);
        r.set(Math.round(x + dx), 33, P.pink);
        if (x % 4 === 0) r.rect(Math.round(x + dx), 23, 1, 10, { fill: x === 48 ? P.white : (x / 4) % 2 ? P.yellow : P.green });
      }
      if (!cut || f < 44) {
        const x = lerp(90, 48, f / 24);
        r.ellipse(x, 27, 9, 8, { fill: P.violet, shade: P.violetShade, light: P.violetLight });
        r.rect(x - 4, 26, 9, 2, { fill: P.yellow }); // guide RNA
      }
      if (f >= 26 && f < 40) {
        const open = Math.max(0, 6 - (f - 26));
        r.capsule(48, 12, 48 - open, 4, 1, { fill: P.grey });
        r.capsule(48, 12, 48 + open, 4, 1, { fill: P.grey });
      }
    },
  },

  sickle: {
    frames: 64,
    keyFrame: 50,
    draw(r, f) {
      fill(r, NAVY);
      const wall = { fill: "#c22b4c" };
      r.shape((x, y) => y < 12 + (Math.abs(x - 48) < 8 ? 7 : 0), wall);
      r.shape((x, y) => y > 42 - (Math.abs(x - 48) < 8 ? 7 : 0), wall);
      const treated = f >= 32;
      for (let i = 0; i < 6; i++) {
        let x = ((f * 2 + i * 18) % 120) - 12;
        const y = 27 + ((i * 5) % 7) - 3;
        if (!treated) {
          x = Math.min(x, 36 - i * 2); // sickled cells pile up at the narrow part
          r.shape((px, py) => Math.hypot(px - x, py - y) < 5 && Math.hypot(px - x - 3, py - y + 2) > 4, {
            fill: P.red,
            shade: P.redShade,
          });
        } else {
          r.ellipse(x, y, 5, 3.4, { fill: P.red, shade: P.redShade, light: P.redLight });
          r.ellipse(x, y, 1.8, 1, { fill: P.redShade });
        }
      }
      if (f >= 30 && f <= 36) {
        for (const [x, y] of [[20, 20], [60, 16], [76, 36]] as const) {
          r.set(x, y - 1, P.yellow);
          r.set(x - 1, y, P.yellow);
          r.set(x + 1, y, P.yellow);
          r.set(x, y + 1, P.yellow);
        }
      }
    },
  },

  baseline: {
    frames: 64,
    keyFrame: 52,
    draw(r, f) {
      fill(r, NAVY);
      r.rect(0, 22, SCENE_W, 12, { fill: "#1d2152" }); // usual zone
      const alarm = f >= 40;
      let previous = 28;
      for (let x = 0; x < SCENE_W; x++) {
        const t = x + f * 2;
        const lift = alarm ? Math.min(12, (x - 40) * 0.4) : 0;
        const period = alarm && x > 40 ? 14 : 24;
        const beat = t % period;
        let y = 28 - (x > 40 ? Math.max(0, lift) : 0);
        if (beat === 3) y -= 9;
        if (beat === 4) y += 4;
        for (let yy = Math.min(previous, y); yy <= Math.max(previous, y); yy++) r.set(x, Math.round(yy), P.green);
        previous = y;
      }
      stamp(r, sprite("ring"), 70, 0);
      if (alarm) {
        r.rect(58, 2, 9, 11, { fill: P.white });
        r.rect(62, 4, 1, 5, { fill: P.red });
        r.rect(62, 10, 1, 1, { fill: P.red });
      }
    },
  },

  printer: {
    frames: 64,
    keyFrame: 56,
    draw(r, f) {
      fill(r, NAVY);
      r.rect(10, 4, 76, 3, { fill: P.grey, shade: P.greyShade });
      r.rect(10, 48, 76, 3, { fill: P.grey, shade: P.greyShade });
      const top = Math.max(10, 47 - Math.floor(f * 0.65));
      const inHeart = (px: number, py: number) => {
        const x = (px - 48) / 17;
        const y = -(py - 27) / 17;
        return (x * x + y * y - 1) ** 3 - x * x * y ** 3 <= 0;
      };
      r.shape((x, y) => y >= top && inHeart(x, y), { fill: P.pink, shade: P.pinkShade });
      for (let y = top; y < 48; y += 2) {
        for (let x = 0; x < SCENE_W; x++) if (r.get(x, y) === P.pink) r.set(x, y, "#f064a5");
      }
      const hx = Math.round(lerp(24, 72, tri(f / 6)));
      r.rect(hx - 4, Math.max(7, top - 8), 9, 5, { fill: P.marble, shade: P.marbleShade });
      r.rect(hx, Math.max(12, top - 3), 1, 2, { fill: P.pink });
      r.rect(hx, 7, 1, Math.max(0, top - 15), { fill: P.greyShade });
    },
  },

  portal: {
    frames: 48,
    keyFrame: 20,
    draw(r, f) {
      fill(r, NAVY);
      r.rect(0, 0, 48, SCENE_H, { fill: "#16224f" });
      r.rect(48, 0, 48, SCENE_H, { fill: "#241757" });
      dust(r, 6, "#3a4aa8");
      stamp(r, sprite("portal"), 32, 12);
      stamp(r, sprite("syringe"), 2, 22 + (f % 8 < 4 ? 0 : 1));
      stamp(r, sprite("ring"), 70, 22 + (f % 8 < 4 ? 1 : 0));
      for (let i = 0; i < 6; i++) {
        const x = (f * 1.5 + i * 16) % 96;
        r.set(Math.floor(x), 8 + ((i * 11) % 38), x < 48 ? P.yellow : P.violetLight);
      }
    },
  },
};

export function sceneInfo(id: SceneId): { frames: number; keyFrame: number } {
  const scene = SCENES[id];
  return { frames: scene.frames, keyFrame: scene.keyFrame };
}

export function drawScene(id: SceneId, frame: number): Raster {
  const raster = new Raster(SCENE_W, SCENE_H);
  SCENES[id].draw(raster, frame);
  return raster;
}
