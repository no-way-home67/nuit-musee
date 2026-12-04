import { EXHIBITS } from "@/content/museum";
import { fr } from "@/i18n/fr";
import type { WingId } from "./layout";

/*
 * Every clickable thing in the museum ("station"). One table: positions (local wing frame, or
 * world x/z in the hall and the gallery), where the visitor stands, where they look, and which
 * information panel opens. The 3D builders, the menus and the panels all read it.
 */

export type StationWing = WingId | "hall";

export type PanelId =
  | "lobby"
  | "wing"
  | "exhibit"
  | "chips"
  | "vault"
  | "ethics"
  | "installation"
  | "frise"
  | "fiction"
  | "access"
  | "finale";

export interface Station {
  id: string;
  wing: StationWing;
  panel: PanelId;
  title: string;
  exhibitId?: string;
  /** Object position: [u, v] in the wing frame (hall: [x, z]). */
  pos: readonly [number, number];
  /** Where the visitor stands: [u, v]. */
  stand: readonly [number, number];
  /** What they look at: [u, y, v]. */
  look: readonly [number, number, number];
  /** Height of the floating marker above the floor. */
  marker: number;
}

const G = fr.galerie.stations;

/** Wall positions of the exhibits on the timeline of the Frise wing. */
export const FRISE_LEVEL: Record<string, number> = { "arnm-2020": 4.35, "paludisme-2021": 0.85 };
export const FRISE_U = 19.5;
export const friseV = (year: number) => ((year - 2026) / 20) * 7;
export const friseY = (id: string) => FRISE_LEVEL[id] ?? 3.3;

const plinthStands: Record<string, readonly [number, number]> = {
  "hpv-2006": [4.5, -5.5],
  "arnm-2020": [9.5, -6.2],
  "paludisme-2021": [14.5, -5.5],
  "crispr-2012": [14.5, 5.5],
  "casgevy-2023": [9.5, 6.2],
  "bague-2034": [10, -5],
  "coeur-2041": [10, 5],
};

const exhibitStations: Station[] = EXHIBITS.flatMap((exhibit) => {
  const pos = plinthStands[exhibit.id]!;
  const wing: WingId = exhibit.realness === "real" ? "sante" : "futur";
  const toAisle = Math.sign(-pos[1]) * 2.8;
  const plinth: Station = {
    id: `ex:${exhibit.id}`,
    wing,
    panel: "exhibit",
    exhibitId: exhibit.id,
    title: `${exhibit.year} · ${exhibit.title}`,
    pos,
    stand: [pos[0], pos[1] + toAisle],
    look: [pos[0], 2.1, pos[1]],
    marker: 3.35,
  };
  const v = friseV(exhibit.year);
  const marker: Station = {
    id: `fx:${exhibit.id}`,
    wing: "frise",
    panel: "exhibit",
    exhibitId: exhibit.id,
    title: `${exhibit.year} · ${exhibit.title}`,
    pos: [FRISE_U, v],
    stand: [15.8, Math.max(-5.8, Math.min(5.8, v))],
    look: [FRISE_U, friseY(exhibit.id), v],
    marker: friseY(exhibit.id) + 0.95,
  };
  return [plinth, marker];
});

export const STATIONS: readonly Station[] = [
  // Hall and gallery
  { id: "hall-hygie", wing: "hall", panel: "lobby", title: G.hygie, pos: [0, 3], stand: [0, 7.2], look: [0, 2.6, 3], marker: 4.9 },
  { id: "hall-finale", wing: "hall", panel: "finale", title: G.finale, pos: [0, -57.6], stand: [0, -51], look: [0, 3.2, -57.6], marker: 5.6 },

  // Aile Santé
  { id: "sante-hero", wing: "sante", panel: "wing", title: G.santeHero, pos: [10, 0], stand: [6.2, 0], look: [10, 2.8, 0], marker: 5.3 },
  // Aile de La Table
  { id: "table-hero", wing: "table", panel: "wing", title: G.tableHero, pos: [10, 0], stand: [5.4, 0], look: [10, 1.0, 0], marker: 3.0 },
  { id: "table-chips", wing: "table", panel: "chips", title: G.tableChips, pos: [10, -1.7], stand: [10, -5.2], look: [10, 1.2, -1.7], marker: 2.4 },
  { id: "table-wheel", wing: "table", panel: "ethics", title: G.tableWheel, pos: [15, 5.5], stand: [12.4, 5.5], look: [15, 2.3, 5.5], marker: 4.4 },
  { id: "table-vault", wing: "table", panel: "vault", title: G.tableVault, pos: [19.6, 0], stand: [16.4, 0], look: [19.6, 2.4, 0], marker: 4.5 },
  // Aile des Chiffres
  { id: "chiffres-hero", wing: "chiffres", panel: "installation", title: G.chiffresHero, pos: [19.6, 0], stand: [12, 0], look: [19.6, 3.3, 0], marker: 6.1 },
  { id: "chiffres-test", wing: "chiffres", panel: "installation", title: G.chiffresTest, pos: [7, 5], stand: [7, 2.4], look: [7, 1.4, 5], marker: 2.5 },
  // Aile de la Frise
  { id: "frise-hero", wing: "frise", panel: "frise", title: G.friseHero, pos: [13, 0], stand: [9.2, 0], look: [13, 2.4, 0], marker: 5.1 },
  // Aile du Futur imaginé
  { id: "futur-hero", wing: "futur", panel: "fiction", title: G.futurHero, pos: [19.6, 0], stand: [14.8, 0], look: [19.6, 3.7, 0], marker: 5.9 },
  // Aile Accessibilité
  { id: "acces-hero", wing: "acces", panel: "access", title: G.accesHero, pos: [10.5, 0], stand: [7, 0], look: [10.5, 2.6, 0], marker: 4.9 },
  { id: "acces-braille", wing: "acces", panel: "access", title: G.accesBraille, pos: [19.6, 3.8], stand: [15.8, 3.8], look: [19.6, 2.6, 3.8], marker: 4.7 },
  { id: "acces-keys", wing: "acces", panel: "access", title: G.accesKeys, pos: [14, -5.5], stand: [14, -2.8], look: [14, 1.3, -5.5], marker: 2.5 },
  { id: "acces-calm", wing: "acces", panel: "access", title: G.accesCalm, pos: [6, 5.5], stand: [6, 2.9], look: [6, 1.5, 5.5], marker: 2.9 },

  ...exhibitStations,
];

export function getStation(id: string): Station | undefined {
  return STATIONS.find((s) => s.id === id);
}

export function stationsOfWing(wing: StationWing): Station[] {
  return STATIONS.filter((s) => s.wing === wing);
}

/** The "hero" station of each wing: what the guided tour walks up to. */
export const HERO_STATION: Record<WingId, string> = {
  sante: "sante-hero",
  table: "table-hero",
  chiffres: "chiffres-hero",
  frise: "frise-hero",
  futur: "futur-hero",
  acces: "acces-hero",
};

/** Lost chips hidden in the museum (one in the hall, one per wing). */
export const HUNT_SPOTS: { id: string; wing: StationWing; pos: readonly [number, number] }[] = [
  { id: "hall", wing: "hall", pos: [4.2, 9] },
  { id: "sante", wing: "sante", pos: [18.5, 6.8] },
  { id: "table", wing: "table", pos: [4, -6.8] },
  { id: "chiffres", wing: "chiffres", pos: [4.5, -6.8] },
  { id: "frise", wing: "frise", pos: [17.5, 6.8] },
  { id: "futur", wing: "futur", pos: [17, -7] },
  { id: "acces", wing: "acces", pos: [18.5, -7] },
];
