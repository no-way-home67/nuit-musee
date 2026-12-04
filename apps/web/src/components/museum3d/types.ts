import type * as Three from "three";
import type { Exhibit } from "@/content/types";
import type { Kit, ThreeNS } from "./kit";
import type { WingLayout } from "./layout";
import type { ModelName } from "./models";

export interface Obstacle {
  x: number;
  z: number;
  r: number;
}

export interface FrameInfo {
  /** Milliseconds, from performance.now(). */
  now: number;
  /** Seconds since the previous frame. */
  dt: number;
  reduced: boolean;
  hovered: string | null;
}

/** What a builder (one per wing, plus the hall) can do. Coordinates are local: u into the wing, v across. */
export interface BuildCtx {
  THREE: ThreeNS;
  kit: Kit;
  /** The room's group, in its local frame. */
  root: Three.Group;
  wing: WingLayout | null;
  exhibits: Exhibit[];
  /** Makes `object` a clickable station (hover label, walk-up, panel) and gives it a floating marker. */
  station(id: string, object: Three.Object3D): void;
  obstacle(u: number, v: number, r: number): void;
  animate(fn: (frame: FrameInfo) => void): void;
  /** A fresh copy of a downloaded model, or null when it is not available. */
  model(name: ModelName): Three.Object3D | null;
}

/** Counts shown by the dot wall of the Chiffres wing (computed by the engine package, never typed). */
export interface InstallationCounts {
  tp: number;
  fn: number;
  fp: number;
  tn: number;
  positives: number;
  ppvPercent: string;
}

export interface InstallationApi {
  update(counts: InstallationCounts): void;
}

export interface CalmApi {
  setCalm(calm: boolean): void;
}
