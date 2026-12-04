import type * as Three from "three";

export type ThreeNS = typeof import("three");

/*
 * Drawing and material helpers for the 3D museum. Everything is generated at start-up (canvas
 * textures, procedural floors, signs), so the museum needs no image file and loads instantly.
 */

export interface Fonts {
  body: string;
  display: string;
}

/** The page's own fonts (next/font exposes them as CSS variables), so 3D signs match the site. */
export function readFonts(): Fonts {
  const style = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: string) => {
    const value = style.getPropertyValue(name).trim();
    return value ? `${value}, ${fallback}` : fallback;
  };
  return {
    body: get("--font-atkinson", "system-ui, sans-serif"),
    display: get("--font-fraunces", "Georgia, serif"),
  };
}

export async function loadFonts(fonts: Fonts): Promise<void> {
  try {
    await Promise.race([
      Promise.all([document.fonts.load(`700 48px ${fonts.display}`), document.fonts.load(`600 48px ${fonts.body}`)]),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  } catch {
    // System fonts are fine.
  }
}

export interface TextBlock {
  text: string;
  size: number;
  color: string;
  weight?: number;
  display?: boolean;
  /** Extra space after the block, in px. */
  gap?: number;
  align?: "left" | "center";
  upper?: boolean;
}

export interface TextOptions {
  w: number;
  h: number;
  bg?: string | null;
  pad?: number;
  align?: "left" | "center";
  valign?: "top" | "middle";
  border?: { color: string; width: number; dash?: number[] };
}

export type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

export type FloorKind = "marble" | "tile" | "carpet" | "grid" | "wood" | "oak" | "futur";

export class Kit {
  readonly THREE: ThreeNS;
  readonly fonts: Fonts;
  private cache = new Map<string, Three.Material>();
  private shared = new Map<string, unknown>();
  private mergeGeometries: ((geometries: Three.BufferGeometry[]) => Three.BufferGeometry | null) | null = null;

  constructor(THREE: ThreeNS, fonts: Fonts) {
    this.THREE = THREE;
    this.fonts = fonts;
  }

  /** Gives the kit three's geometry-merging helper (loaded on demand with the addons). */
  useMerge(fn: (geometries: Three.BufferGeometry[]) => Three.BufferGeometry | null): void {
    this.mergeGeometries = fn;
  }

  /**
   * Static batching: bakes every plain mesh under `root` into one mesh per material, so a model
   * with 80 small parts costs a handful of draw calls. `root` keeps its own transform. Meshes
   * flagged `userData.keep`, instanced meshes and multi-material meshes are left alone.
   */
  merge<T extends Three.Object3D>(root: T): T {
    const { THREE, mergeGeometries } = this;
    if (!mergeGeometries) return root;
    root.updateMatrixWorld(true);
    const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const buckets = new Map<Three.Material, Three.BufferGeometry[]>();
    const merged: Three.Mesh[] = [];
    root.traverse((object) => {
      const mesh = object as Three.Mesh;
      if (object === root || !mesh.isMesh || (mesh as Three.InstancedMesh).isInstancedMesh) return;
      if (Array.isArray(mesh.material) || mesh.userData.keep) return;
      let geometry = mesh.geometry.clone();
      if (geometry.index) geometry = geometry.toNonIndexed();
      for (const name of Object.keys(geometry.attributes)) {
        if (name !== "position" && name !== "normal" && name !== "uv") geometry.deleteAttribute(name);
      }
      if (!geometry.attributes.normal) geometry.computeVertexNormals();
      if (!geometry.attributes.uv) {
        geometry.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(geometry.attributes.position!.count * 2), 2));
      }
      geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld));
      const list = buckets.get(mesh.material) ?? [];
      list.push(geometry);
      buckets.set(mesh.material, list);
      merged.push(mesh);
    });
    for (const mesh of merged) mesh.removeFromParent();
    for (const [material, geometries] of buckets) {
      const geometry = geometries.length === 1 ? geometries[0]! : mergeGeometries(geometries);
      if (geometry) root.add(new THREE.Mesh(geometry, material));
    }
    return root;
  }

  /** Scales and centres a model so its largest side is `size`; `floor` puts its base at y = 0. */
  fit(object: Three.Object3D, size: number, floor = false): Three.Group {
    const { THREE } = this;
    const outer = new THREE.Group();
    outer.add(object);
    const box = new THREE.Box3().setFromObject(object);
    const dims = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    object.position.sub(centre);
    if (floor) object.position.y += centre.y - box.min.y;
    outer.scale.setScalar(size / Math.max(dims.x, dims.y, dims.z, 1e-6));
    return outer;
  }

  /** Lazily built, shared geometries and other one-offs. */
  once<T>(key: string, make: () => T): T {
    if (!this.shared.has(key)) this.shared.set(key, make());
    return this.shared.get(key) as T;
  }

  std(color: string, options: Three.MeshStandardMaterialParameters = {}): Three.MeshStandardMaterial {
    const cacheable = !("map" in options);
    const key = `std:${color}:${JSON.stringify(options)}`;
    if (cacheable && this.cache.has(key)) return this.cache.get(key) as Three.MeshStandardMaterial;
    const material = new this.THREE.MeshStandardMaterial({ color, roughness: 0.6, ...options });
    if (cacheable) this.cache.set(key, material);
    return material;
  }

  glow(color: string, intensity = 1.6): Three.MeshStandardMaterial {
    return this.std(color, { emissive: color, emissiveIntensity: intensity, roughness: 0.4 });
  }

  basic(color: string, options: Three.MeshBasicMaterialParameters = {}): Three.MeshBasicMaterial {
    const cacheable = !("map" in options);
    const key = `basic:${color}:${JSON.stringify(options)}`;
    if (cacheable && this.cache.has(key)) return this.cache.get(key) as Three.MeshBasicMaterial;
    const material = new this.THREE.MeshBasicMaterial({ color, ...options });
    if (cacheable) this.cache.set(key, material);
    return material;
  }

  canvas(w: number, h: number, draw: Draw, repeat?: [number, number]): Three.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext("2d")!, w, h);
    const texture = new this.THREE.CanvasTexture(canvas);
    texture.colorSpace = this.THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    if (repeat) {
      texture.wrapS = texture.wrapT = this.THREE.RepeatWrapping;
      texture.repeat.set(repeat[0], repeat[1]);
    }
    return texture;
  }

  font(block: Pick<TextBlock, "size" | "weight" | "display">): string {
    return `${block.weight ?? 600} ${block.size}px ${block.display ? this.fonts.display : this.fonts.body}`;
  }

  /** Word-wraps blocks of text onto a canvas (labels, signs, cartels). */
  text(blocks: TextBlock[], options: TextOptions): Three.CanvasTexture {
    const { w, h, bg = null, pad = 28, align = "left", valign = "middle", border } = options;
    return this.canvas(w, h, (ctx) => {
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
      }
      const laid = blocks.map((block) => {
        ctx.font = this.font(block);
        const text = block.upper ? block.text.toUpperCase() : block.text;
        const lines: string[] = [];
        let current = "";
        for (const word of text.split(" ")) {
          const attempt = current ? `${current} ${word}` : word;
          if (ctx.measureText(attempt).width > w - pad * 2 && current) {
            lines.push(current);
            current = word;
          } else current = attempt;
        }
        lines.push(current);
        return { block, lines };
      });
      const total = laid.reduce((sum, { block, lines }) => sum + lines.length * block.size * 1.2 + (block.gap ?? 10), 0);
      let y = valign === "middle" ? Math.max(pad * 0.6, (h - total) / 2) : pad;
      ctx.textBaseline = "top";
      for (const { block, lines } of laid) {
        ctx.font = this.font(block);
        ctx.fillStyle = block.color;
        const blockAlign = block.align ?? align;
        ctx.textAlign = blockAlign;
        for (const line of lines) {
          ctx.fillText(line, blockAlign === "center" ? w / 2 : pad, y);
          y += block.size * 1.2;
        }
        y += block.gap ?? 10;
      }
      if (border) {
        ctx.strokeStyle = border.color;
        ctx.lineWidth = border.width;
        ctx.setLineDash(border.dash ?? []);
        ctx.strokeRect(border.width / 2, border.width / 2, w - border.width, h - border.width);
      }
    });
  }

  /** A flat, unlit sign: crisp text that stays readable in every light. */
  sign(width: number, height: number, texture: Three.Texture, transparent = false): Three.Mesh {
    return new this.THREE.Mesh(
      new this.THREE.PlaneGeometry(width, height),
      new this.THREE.MeshBasicMaterial({ map: texture, transparent, toneMapped: false }),
    );
  }

  /** A soft cone of light (fake spotlight) and its pool on the floor. Cheap: no real light. */
  beam(color: string, height: number, radius: number, opacity = 0.16): Three.Group {
    const { THREE } = this;
    const group = new THREE.Group();
    const gradient = this.once(`beam:${color}`, () =>
      this.canvas(8, 256, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "rgba(255,255,255,0.9)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }),
    );
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.12, radius, height, 32, 1, true),
      new THREE.MeshBasicMaterial({
        map: gradient,
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    cone.position.y = height / 2;
    group.add(cone);
    const pool = this.once(`pool:${color}`, () =>
      this.canvas(128, 128, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        g.addColorStop(0, "rgba(255,255,255,0.85)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }),
    );
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 1.05, 40),
      new THREE.MeshBasicMaterial({
        map: pool,
        color,
        transparent: true,
        opacity: opacity * 2.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.012;
    group.add(floor);
    return group;
  }

  // ---------- Floors ----------

  floor(kind: FloorKind, repeat: [number, number]): Three.MeshStandardMaterial {
    const S = 512;
    const draw: Record<FloorKind, Draw> = {
      marble: (ctx) => {
        const half = S / 2;
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = (Math.floor(i / 2) + (i % 2)) % 2 ? "#16140f" : "#2e2a23";
          ctx.fillRect((i % 2) * half, Math.floor(i / 2) * half, half, half);
        }
        ctx.globalAlpha = 0.16;
        ctx.strokeStyle = "#a89880";
        for (let i = 0; i < 16; i++) {
          ctx.lineWidth = 1 + (i % 3);
          ctx.beginPath();
          let x = (i * 89) % S;
          let y = 0;
          ctx.moveTo(x, y);
          while (y < S) {
            x += Math.sin(y * 0.03 + i) * 12;
            y += 16;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "rgba(216,179,106,0.35)";
        ctx.lineWidth = 3;
        ctx.strokeRect(0, 0, half, half);
        ctx.strokeRect(half, half, half, half);
      },
      tile: (ctx) => {
        const t = S / 2;
        for (let y = 0; y < 2; y++)
          for (let x = 0; x < 2; x++) {
            ctx.fillStyle = (x + y) % 2 ? "#dcebf7" : "#f7fbff";
            ctx.fillRect(x * t, y * t, t, t);
          }
        ctx.strokeStyle = "#9db8d0";
        ctx.lineWidth = 4;
        ctx.strokeRect(0, 0, S, S);
        ctx.beginPath();
        ctx.moveTo(t, 0);
        ctx.lineTo(t, S);
        ctx.moveTo(0, t);
        ctx.lineTo(S, t);
        ctx.stroke();
        // A tiny red cross in two of the four tiles.
        ctx.fillStyle = "#ff6b7d";
        ctx.fillRect(t / 2 - 5, t / 2 - 20, 10, 40);
        ctx.fillRect(t / 2 - 20, t / 2 - 5, 40, 10);
        ctx.fillRect(t + t / 2 - 5, t + t / 2 - 20, 10, 40);
        ctx.fillRect(t + t / 2 - 20, t + t / 2 - 5, 40, 10);
      },
      carpet: (ctx) => {
        ctx.fillStyle = "#5a0f2a";
        ctx.fillRect(0, 0, S, S);
        ctx.strokeStyle = "#d9a441";
        ctx.lineWidth = 6;
        for (const [cx, cy] of [[S / 2, S / 2], [0, 0], [S, 0], [0, S], [S, S]] as const) {
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 150);
          ctx.lineTo(cx + 150, cy);
          ctx.lineTo(cx, cy + 150);
          ctx.lineTo(cx - 150, cy);
          ctx.closePath();
          ctx.stroke();
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 90);
          ctx.lineTo(cx + 90, cy);
          ctx.lineTo(cx, cy + 90);
          ctx.lineTo(cx - 90, cy);
          ctx.closePath();
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(255,255,255,0.04)";
        for (let i = 0; i < 400; i++) ctx.fillRect((i * 97) % S, (i * 53) % S, 2, 2);
      },
      grid: (ctx) => {
        ctx.fillStyle = "#070d1d";
        ctx.fillRect(0, 0, S, S);
        ctx.strokeStyle = "#1f8f7a";
        ctx.lineWidth = 3;
        ctx.strokeRect(0, 0, S, S);
        ctx.strokeStyle = "rgba(73,224,139,0.22)";
        ctx.lineWidth = 1.5;
        for (let i = 1; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo((i * S) / 4, 0);
          ctx.lineTo((i * S) / 4, S);
          ctx.moveTo(0, (i * S) / 4);
          ctx.lineTo(S, (i * S) / 4);
          ctx.stroke();
        }
      },
      wood: (ctx) => {
        const plank = S / 8;
        for (let i = 0; i < 8; i++) {
          const shade = 128 + ((i * 37) % 40);
          ctx.fillStyle = `rgb(${shade + 40}, ${shade - 10}, ${shade - 60})`;
          ctx.fillRect(0, i * plank, S, plank);
          ctx.strokeStyle = "rgba(60,30,10,0.35)";
          ctx.lineWidth = 3;
          ctx.strokeRect(0, i * plank, S, plank);
          ctx.strokeStyle = "rgba(60,30,10,0.12)";
          ctx.lineWidth = 1;
          for (let g = 0; g < 4; g++) {
            ctx.beginPath();
            ctx.moveTo(0, i * plank + 8 + g * 12);
            ctx.bezierCurveTo(S / 3, i * plank + 12 + g * 10, (2 * S) / 3, i * plank + 4 + g * 14, S, i * plank + 10 + g * 12);
            ctx.stroke();
          }
          const cut = (i * 211) % S;
          ctx.strokeStyle = "rgba(60,30,10,0.35)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cut, i * plank);
          ctx.lineTo(cut, (i + 1) * plank);
          ctx.stroke();
        }
      },
      oak: (ctx) => {
        const plank = S / 8;
        for (let i = 0; i < 8; i++) {
          const shade = 205 + ((i * 29) % 25);
          ctx.fillStyle = `rgb(${shade}, ${shade - 28}, ${shade - 70})`;
          ctx.fillRect(0, i * plank, S, plank);
          ctx.strokeStyle = "rgba(120,80,40,0.28)";
          ctx.lineWidth = 2;
          ctx.strokeRect(0, i * plank, S, plank);
        }
      },
      futur: (ctx) => {
        ctx.fillStyle = "#08051c";
        ctx.fillRect(0, 0, S, S);
        ctx.strokeStyle = "rgba(168,133,255,0.5)";
        ctx.lineWidth = 3;
        ctx.strokeRect(0, 0, S, S);
        ctx.strokeStyle = "rgba(168,133,255,0.14)";
        ctx.lineWidth = 1;
        for (let i = 1; i < 8; i++) {
          ctx.beginPath();
          ctx.moveTo((i * S) / 8, 0);
          ctx.lineTo((i * S) / 8, S);
          ctx.moveTo(0, (i * S) / 8);
          ctx.lineTo(S, (i * S) / 8);
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        for (let i = 0; i < 40; i++) ctx.fillRect((i * 131) % S, (i * 71) % S, 2, 2);
      },
    };
    const material: Record<FloorKind, Three.MeshStandardMaterialParameters> = {
      marble: { roughness: 0.14, metalness: 0.1 },
      tile: { roughness: 0.22, metalness: 0.02 },
      carpet: { roughness: 0.95 },
      grid: { roughness: 0.18, metalness: 0.4 },
      wood: { roughness: 0.5 },
      oak: { roughness: 0.55 },
      futur: { roughness: 0.1, metalness: 0.5 },
    };
    return this.std("#ffffff", { map: this.canvas(S, S, draw[kind], repeat), ...material[kind] });
  }
}
