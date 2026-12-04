import type { SculptureId } from "@/content/types";
import { Raster } from "./raster";

/** The museum's pixel palette (original artwork, drawn in code). */
export const P = {
  ink: "#120f2b",
  white: "#ffffff",
  marble: "#eceaf7",
  marbleShade: "#b4b0d4",
  marbleLight: "#ffffff",
  grey: "#c9cde8",
  greyShade: "#8a90b8",
  yellow: "#ffd23f",
  yellowShade: "#d99a00",
  yellowLight: "#fff3b0",
  orange: "#ff9f1c",
  red: "#ff4f6d",
  redShade: "#c22b4c",
  redLight: "#ff9aac",
  pink: "#ff7ab6",
  pinkShade: "#d1478a",
  blue: "#47c8ff",
  blueShade: "#2f7bd9",
  blueLight: "#b8ecff",
  deepBlue: "#2f4bff",
  violet: "#9b6bff",
  violetShade: "#6a3fd6",
  violetLight: "#cdb6ff",
  green: "#6ee27a",
  greenShade: "#2f9e5a",
  greenLight: "#b8f5a8",
  cyan: "#9ff3ff",
  brown: "#a0643c",
  brownShade: "#6b3f22",
} as const;

export type SpriteId = SculptureId | "memo" | "coin" | "lock" | "museum" | "portal" | "flower" | "tree";

const glass = { fill: P.blueLight, shade: P.blue, light: P.white };
const metal = { fill: P.grey, shade: P.greyShade, light: P.white };
const marble = { fill: P.marble, shade: P.marbleShade, light: P.marbleLight };

function syringe(): Raster {
  const r = new Raster(24, 24);
  r.capsule(3, 21, 8, 16, 0.6, metal); // needle
  r.capsule(7, 17, 9, 15, 1.3, metal); // hub
  r.capsule(9, 15, 16, 8, 3, glass); // barrel
  r.capsule(10, 14, 13, 11, 2, { fill: P.blue, shade: P.blueShade }); // vaccine
  r.capsule(14, 6, 18, 10, 1, metal); // flange
  r.capsule(16, 8, 19, 5, 0.8, metal); // rod
  r.capsule(17, 3, 21, 7, 1.2, { fill: P.yellow, shade: P.yellowShade }); // thumb rest
  return r.outline(P.ink);
}

function virus(): Raster {
  const r = new Raster(24, 24);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const cx = 12 + Math.cos(a) * 9.2;
    const cy = 12 + Math.sin(a) * 9.2;
    r.capsule(12 + Math.cos(a) * 6, 12 + Math.sin(a) * 6, cx, cy, 0.6, { fill: P.redShade });
    r.disc(cx, cy, 1.6, { fill: P.yellow, shade: P.yellowShade });
  }
  r.disc(12, 12, 6.2, { fill: P.red, shade: P.redShade, light: P.redLight });
  r.disc(10, 10, 1.2, { fill: P.redShade });
  r.disc(14.5, 13.5, 1.4, { fill: P.redShade });
  r.disc(11, 15, 0.9, { fill: P.redShade });
  return r.outline(P.ink);
}

function vial(): Raster {
  const r = new Raster(24, 24);
  r.shape((x, y) => x >= 7 && x <= 17 && y >= 9 && y <= 21 && !((x < 8 || x > 16) && (y < 10 || y > 20)), glass);
  r.rect(8, 14, 9, 7, { fill: P.yellow, shade: P.yellowShade, light: P.yellowLight }); // vaccine
  r.rect(9, 6, 6, 4, glass); // neck
  r.rect(8, 2, 8, 5, { fill: P.violet, shade: P.violetShade, light: P.violetLight }); // cap
  for (let x = 9; x < 16; x += 2) r.set(x, 4, P.violetShade); // ridges
  r.rect(9, 11, 2, 2, { fill: P.white }); // glint
  return r.outline(P.ink);
}

function helix(): Raster {
  const r = new Raster(24, 24);
  const strand = (phase: number, front: boolean, style: { fill: string; shade: string }) => {
    for (let y = 2; y <= 21; y += 0.5) {
      const angle = y * 0.42 + phase;
      if (Math.cos(angle) > 0 !== front) continue;
      r.disc(12 + Math.sin(angle) * 6.5, y, 1.4, style);
    }
  };
  strand(Math.PI, false, { fill: P.pinkShade, shade: P.pinkShade });
  strand(0, false, { fill: P.blueShade, shade: P.blueShade });
  for (let y = 3; y <= 21; y += 3) {
    const angle = y * 0.42;
    r.capsule(12 + Math.sin(angle) * 6.5, y, 12 + Math.sin(angle + Math.PI) * 6.5, y, 0.5, { fill: P.yellow });
  }
  strand(0, true, { fill: P.blue, shade: P.blueShade });
  strand(Math.PI, true, { fill: P.pink, shade: P.pinkShade });
  return r.outline(P.ink);
}

function cell(): Raster {
  const r = new Raster(24, 24);
  r.ellipse(12, 12, 10, 7, { fill: P.red, shade: P.redShade, light: P.redLight });
  r.ellipse(12, 12, 4.5, 2.6, { fill: P.redShade });
  r.ellipse(11, 11.4, 2.5, 1.2, { fill: "#a3203c" });
  r.rect(6, 8, 2, 1, { fill: P.white });
  return r.outline(P.ink);
}

function ring(): Raster {
  const r = new Raster(24, 24);
  r.shape(
    (x, y) => {
      const outer = ((x - 12) / 9) ** 2 + ((y - 15) / 6) ** 2 <= 1;
      const inner = ((x - 12) / 6) ** 2 + ((y - 15.5) / 3.3) ** 2 <= 1;
      return outer && !inner;
    },
    { fill: P.yellow, shade: P.yellowShade, light: P.yellowLight },
  );
  r.shape((x, y) => Math.abs(x - 12) + Math.abs(y - 6) <= 4.2, { fill: P.cyan, shade: P.blue, light: P.white });
  r.set(11, 4, P.white);
  return r.outline(P.ink);
}

function heart(): Raster {
  const r = new Raster(24, 24);
  r.shape(
    (px, py) => {
      const x = (px - 12) / 8.5;
      const y = -(py - 11) / 8.5;
      return (x * x + y * y - 1) ** 3 - x * x * y ** 3 <= 0;
    },
    { fill: P.pink, shade: P.pinkShade, light: "#ffc2dd" },
  );
  // Printing layers: every other row slightly darker.
  for (let y = 4; y < 22; y += 2) {
    for (let x = 0; x < 24; x++) if (r.get(x, y) === P.pink) r.set(x, y, "#f064a5");
  }
  r.capsule(13, 4, 15, 1, 1, { fill: P.redShade }); // vessel
  return r.outline(P.ink);
}

function bust(): Raster {
  const r = new Raster(24, 24);
  r.rect(5, 20, 14, 4, { fill: P.violet, shade: P.violetShade, light: P.violetLight }); // plinth
  r.ellipse(12, 18, 8.5, 3.6, marble); // shoulders
  r.rect(10, 11, 4, 5, marble); // neck
  r.ellipse(12, 7.5, 4.2, 5, marble); // head
  r.ellipse(12, 3.6, 4.6, 2.4, { fill: P.marbleShade, shade: "#8d88b5" }); // hair
  r.disc(16, 4, 1.8, { fill: P.marbleShade, shade: "#8d88b5" }); // bun
  r.set(10, 7, P.ink); // eyes
  r.set(14, 7, P.ink);
  r.set(12, 10, P.marbleShade);
  r.capsule(4, 19, 8, 15, 0.7, { fill: P.green, shade: P.greenShade }); // Hygieia's snake
  return r.outline(P.ink);
}

function memo(): Raster {
  const r = new Raster(16, 16);
  r.rect(7, 0, 2, 2, { fill: P.yellow }); // antenna light
  r.rect(7.5, 2, 1, 2, { fill: P.grey });
  r.rect(2, 4, 12, 8, { fill: P.marble, shade: P.marbleShade, light: P.white }); // head
  r.rect(4, 6, 8, 4, { fill: P.blue }); // screen
  r.set(6, 7, P.white);
  r.set(9, 7, P.white);
  r.rect(6, 9, 4, 1, { fill: P.cyan }); // smile
  r.rect(5, 12, 6, 3, { fill: P.violet, shade: P.violetShade }); // body
  r.rect(4, 15, 2, 1, { fill: P.grey });
  r.rect(10, 15, 2, 1, { fill: P.grey });
  return r.outline(P.ink);
}

function coin(): Raster {
  const r = new Raster(16, 16);
  r.disc(8, 8, 6.5, { fill: P.yellow, shade: P.yellowShade, light: P.yellowLight });
  r.shape((x, y) => {
    const d = Math.hypot(x - 8, y - 8);
    return d > 3.8 && d < 4.8;
  }, { fill: P.yellowShade });
  r.rect(7, 6, 2, 4, { fill: P.yellowShade });
  return r.outline(P.ink);
}

function lock(): Raster {
  const r = new Raster(16, 16);
  r.shape((x, y) => {
    const d = Math.hypot(x - 8, y - 7);
    return y < 8 && d > 2.6 && d < 4.4;
  }, metal);
  r.rect(3, 7, 10, 8, { fill: P.yellow, shade: P.yellowShade, light: P.yellowLight });
  r.rect(7, 10, 2, 3, { fill: P.ink });
  return r.outline(P.ink);
}

/** The museum building: steps, columns and a pediment with a medical cross. */
function museum(): Raster {
  const r = new Raster(48, 32);
  r.rect(4, 28, 40, 4, marble); // steps
  r.rect(7, 25, 34, 3, marble);
  r.shape((x, y) => y >= 3 && y < 12 && Math.abs(x - 24) <= (y - 3) * 2.4 + 1, marble); // pediment
  r.rect(6, 11, 36, 3, { fill: P.marbleShade, shade: "#8d88b5" }); // entablature
  for (let i = 0; i < 6; i++) r.rect(9 + i * 5.6, 14, 3, 11, marble); // columns
  r.rect(22, 6, 4, 4, { fill: P.red, shade: P.redShade }); // cross (vertical)
  r.rect(20.5, 7.3, 7, 1.4, { fill: P.red });
  r.rect(21, 17, 6, 8, { fill: P.violetShade }); // door
  return r.outline(P.ink);
}

/** The 2026 portal between the real and the imagined. */
function portal(): Raster {
  const r = new Raster(32, 32);
  r.shape((x, y) => {
    const d = Math.hypot((x - 16) / 13, (y - 16) / 14);
    return d <= 1 && y < 30;
  }, { fill: P.violet, shade: P.violetShade, light: P.violetLight });
  r.shape((x, y) => Math.hypot((x - 16) / 9.5, (y - 17) / 10.5) <= 1 && y < 30, { fill: P.deepBlue });
  r.shape((x, y) => Math.hypot((x - 16) / 6, (y - 18) / 7) <= 1 && y < 30, { fill: P.blue });
  r.shape((x, y) => Math.hypot((x - 16) / 2.5, (y - 19) / 3.5) <= 1, { fill: P.cyan });
  r.rect(2, 29, 28, 3, { fill: P.grey, shade: P.greyShade });
  for (const [x, y] of [[7, 6], [24, 9], [5, 18], [27, 20]] as const) r.set(x, y, P.yellow);
  return r.outline(P.ink);
}

function flower(): Raster {
  const r = new Raster(8, 8);
  r.rect(3.5, 4, 1, 4, { fill: P.greenShade });
  r.disc(4, 3, 2.2, { fill: P.pink, shade: P.pinkShade });
  r.set(4, 3, P.yellow);
  return r;
}

function tree(): Raster {
  const r = new Raster(16, 24);
  r.rect(7, 18, 2, 6, { fill: P.brown, shade: P.brownShade });
  for (let i = 0; i < 4; i++) {
    const top = 2 + i * 4;
    r.shape((x, y) => y >= top && y < top + 6 && Math.abs(x - 8) <= (y - top) * 1.1 + 1, {
      fill: P.green,
      shade: P.greenShade,
      light: P.greenLight,
    });
  }
  return r.outline(P.ink);
}

const BUILDERS: Record<SpriteId, () => Raster> = {
  bust,
  syringe,
  virus,
  vial,
  helix,
  cell,
  ring,
  heart,
  memo,
  coin,
  lock,
  museum,
  portal,
  flower,
  tree,
};

const cache = new Map<SpriteId, Raster>();

export function sprite(id: SpriteId): Raster {
  let raster = cache.get(id);
  if (!raster) {
    raster = BUILDERS[id]();
    cache.set(id, raster);
  }
  return raster;
}
