import type { Metadata } from "next";
import { MuseumGallery } from "@/components/museum3d/gallery";
import { fr } from "@/i18n/fr";

export const metadata: Metadata = {
  title: { absolute: `${fr.brand} · ${fr.museumName}` },
  description: fr.galerie.metaDescription,
};

/** The home page is the museum itself: a full-screen, walkable 3D visit (no website around it). */
export default function MuseumHome() {
  return <MuseumGallery />;
}
