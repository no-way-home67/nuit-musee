/**
 * A tiny pixel-art raster. Shapes are drawn with 2D distance tests, then an outline and a simple
 * light (top-left) / shade (bottom-right) pass give every sprite the same hand-made pixel look.
 * Pure and deterministic: the same code always draws the same picture (safe for server render).
 */
export type Colour = string;

export interface ShapeStyle {
  fill: Colour;
  /** Darker tone used on the bottom-right edge. */
  shade?: Colour;
  /** Lighter tone used on the top-left edge. */
  light?: Colour;
}

export class Raster {
  readonly width: number;
  readonly height: number;
  private readonly pixels: (Colour | null)[];

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.pixels = new Array<Colour | null>(width * height).fill(null);
  }

  get(px: number, py: number): Colour | null {
    const x = Math.floor(px), y = Math.floor(py);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return null;
    return this.pixels[y * this.width + x] ?? null;
  }

  set(px: number, py: number, colour: Colour | null): void {
    const x = Math.floor(px), y = Math.floor(py);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.pixels[y * this.width + x] = colour;
  }

  /** Fills every pixel whose centre passes `inside`, with optional edge light and shade. */
  shape(inside: (x: number, y: number) => boolean, style: ShapeStyle): this {
    const mask: boolean[] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) mask.push(inside(x + 0.5, y + 0.5));
    }
    const at = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < this.width && y < this.height && mask[y * this.width + x];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (!at(x, y)) continue;
        let colour = style.fill;
        if (style.shade && (!at(x + 1, y) || !at(x, y + 1))) colour = style.shade;
        else if (style.light && (!at(x - 1, y) || !at(x, y - 1))) colour = style.light;
        this.set(x, y, colour);
      }
    }
    return this;
  }

  disc(cx: number, cy: number, r: number, style: ShapeStyle): this {
    return this.shape((x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r, style);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, style: ShapeStyle): this {
    return this.shape((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, style);
  }

  rect(x0: number, y0: number, w: number, h: number, style: ShapeStyle): this {
    return this.shape((x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h, style);
  }

  /** A thick segment (a "capsule") from (x0, y0) to (x1, y1). */
  capsule(x0: number, y0: number, x1: number, y1: number, r: number, style: ShapeStyle): this {
    const dx = x1 - x0, dy = y1 - y0;
    const len2 = dx * dx + dy * dy || 1;
    return this.shape((x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2));
      return (x - x0 - dx * t) ** 2 + (y - y0 - dy * t) ** 2 <= r * r;
    }, style);
  }

  /** Adds a dark outline around everything drawn so far. */
  outline(colour: Colour): this {
    const add: [number, number][] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y) !== null) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) add.push([x, y]);
      }
    }
    for (const [x, y] of add) this.set(x, y, colour);
    return this;
  }

  /** Horizontal runs of one colour, ready to draw as SVG rectangles or canvas fills. */
  runs(): { x: number; y: number; w: number; colour: Colour }[] {
    const out: { x: number; y: number; w: number; colour: Colour }[] = [];
    for (let y = 0; y < this.height; y++) {
      let x = 0;
      while (x < this.width) {
        const colour = this.get(x, y);
        if (colour === null) {
          x++;
          continue;
        }
        let w = 1;
        while (this.get(x + w, y) === colour) w++;
        out.push({ x, y, w, colour });
        x += w;
      }
    }
    return out;
  }
}

/** Small seeded generator (mulberry32) so the scenery is the same on every render. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
