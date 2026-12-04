import type { Metadata } from "next";
import { MuseumVisit } from "@/components/three/museum-visit";
import { fr } from "@/i18n/fr";

export const metadata: Metadata = { title: fr.visit3d.title, description: fr.visit3d.intro };

export default function VisitPage() {
  return <MuseumVisit />;
}
