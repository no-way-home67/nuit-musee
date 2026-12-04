import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Musée des réussites de l'Humanité",
  description: "Les inventions et découvertes de 2006 à 2046",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a href="#contenu">Aller au contenu</a>
        <header>
          <nav aria-label="Navigation principale">
            <ul>
              <li><a href="/monde/index.html">Musée en 3D</a></li>
              <li><Link href="/salles">Salles</Link></li>
              <li><Link href="/timeline">Frise</Link></li>
              <li><Link href="/tours">Visites guidées</Link></li>
              <li><Link href="/proposer">Proposer une réussite</Link></li>
              <li><Link href="/ia">Demandez à votre IA</Link></li>
            </ul>
          </nav>
        </header>
        <main id="contenu">{children}</main>
      </body>
    </html>
  );
}
