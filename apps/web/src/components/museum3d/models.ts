import type * as Three from "three";
import type { ThreeNS } from "./kit";

/*
 * Real 3D models (free CGTrader models, credits in public/models/CREDITS.md), converted to small
 * GLB files by scripts/build-models.mjs. Every model is optional: if a file is missing or fails
 * to load, the wing keeps its procedural model, so the museum always opens.
 */

export type ModelName = "victory" | "vial-syringe" | "virus" | "heart" | "ring" | "poker-table" | "vault";

const NAMES: ModelName[] = ["victory", "vial-syringe", "virus", "heart", "ring", "poker-table", "vault"];

/** Which exhibit shows which model inside its glass case. */
export const EXHIBIT_MODEL: Partial<Record<string, ModelName>> = {
  "hpv-2006": "vial-syringe",
  "arnm-2020": "virus",
  "bague-2034": "ring",
  "coeur-2041": "heart",
};

export type ModelLibrary = Map<ModelName, Three.Object3D>;

export async function loadModels(THREE: ThreeNS): Promise<ModelLibrary> {
  const library: ModelLibrary = new Map();
  try {
    const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
    const loader = new GLTFLoader();
    const results = await Promise.allSettled(NAMES.map((name) => loader.loadAsync(`/models/${name}.glb`)));
    results.forEach((result, i) => {
      if (result.status !== "fulfilled") return;
      const scene = result.value.scene;
      scene.traverse((object) => {
        const mesh = object as Three.Mesh;
        if (!mesh.isMesh) return;
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          const standard = material as Three.MeshStandardMaterial;
          if (standard.map) standard.map.colorSpace = THREE.SRGBColorSpace;
          standard.envMapIntensity = 1.2;
        }
      });
      library.set(NAMES[i]!, scene);
    });
  } catch {
    // No models: the procedural ones are used.
  }
  return library;
}
