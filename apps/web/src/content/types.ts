import type { Level } from "@nuit-musee/engine";
import type { SceneId } from "@/components/science/scenes";

/**
 * Museum content types for the web app.
 *
 * Temporary home: this content moves to `packages/content` (zod schemas, reviewed JSON,
 * validator, snapshot) in plan tasks 2.5–2.7. Keep the shape identical when it moves.
 */

export type Realness = "real" | "imagined";

/** Every real exhibit stays "draft" until the named medical reviewer signs it off (docs/09). */
export type ReviewStatus = "draft" | "reviewed";

export type SculptureId =
  | "bust"
  | "syringe"
  | "virus"
  | "vial"
  | "helix"
  | "cell"
  | "ring"
  | "heart";

export interface Source {
  label: string;
  /** Only set when the URL has been checked; otherwise the label must say where to find it. */
  url?: string;
}

export interface Hand {
  id: string;
  /** truefalse and realOrImagined are two-option hands; choice has three options. */
  kind: "truefalse" | "choice" | "realOrImagined";
  prompt: string;
  options: string[];
  /** Index of the right option. */
  answer: number;
  /** Shown after the bet, whatever the result. */
  explanation: string;
  /** The 8-bit animation that explains the idea, played with the explanation. */
  scene: SceneId;
}

export interface VisitDepths {
  /** Visite express: plain language (Easy). */
  express: string[];
  /** Visite curieuse (Intermediate). */
  curieuse: string[];
  /** Visite experte (Advanced). */
  experte: string[];
}

export interface Exhibit {
  id: string;
  roomId: string;
  title: string;
  year: number;
  realness: Realness;
  /** Level of this exhibit's Table: Easy / Intermediate / Advanced. */
  level: Level;
  sculpture: SculptureId;
  /** Text alternative for the ASCII sculpture: what it shows and why. */
  sculptureAlt: string;
  /** One-line teaser on the museum floor. */
  teaser: string;
  visit: VisitDepths;
  sources: Source[];
  /** Required for imagined exhibits (docs/23 section 8). */
  fictionNote?: string;
  reviewStatus: ReviewStatus;
  table: Hand[];
}

export interface Room {
  id: string;
  number: number;
  title: string;
  intro: string;
  exhibitIds: string[];
}

export interface Wing {
  id: string;
  title: string;
  blurb: string;
  status: "open" | "locked";
}
