import type { Metadata } from "next";
import SportShell from "./_components/SportShell";
// Every rule in sport.css is scoped under .sport-root, so it cannot restyle the rest of the museum.
import "./sport.css";

export const metadata: Metadata = {
  title: "Decathlon Smart Description · Musée",
  description: "Fiches produit adaptatives : niveau, accessibilité, avis triés selon votre profil.",
};

export default function SportLayout({ children }: LayoutProps<"/sport">) {
  return <SportShell>{children}</SportShell>;
}
