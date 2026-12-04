import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Fraunces, JetBrains_Mono } from "next/font/google";
import { Announcer } from "@/components/announcer";
import { AppEffects } from "@/components/app-effects";
import { SiteChrome } from "@/components/site-chrome";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { fr } from "@/i18n/fr";
import "./globals.css";

/** Atkinson Hyperlegible: designed by the Braille Institute for readers with low vision. */
const body = Atkinson_Hyperlegible({
  variable: "--font-atkinson",
  subsets: ["latin"],
  weight: ["400", "700"],
});

/** Fraunces: a soft, high-contrast serif for titles and the signs inside the museum. */
const display = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const mono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "600"],
});

export const metadata: Metadata = {
  title: {
    default: `${fr.brand} · ${fr.museumName}`,
    template: `%s · ${fr.brand}`,
  },
  description: `${fr.museumName}, ${fr.span}. ${fr.tagline}`,
};

export const viewport: Viewport = {
  themeColor: "#0f0e0c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      data-theme="night"
      className={`${body.variable} ${display.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <a href="#contenu" className="skip-link">
          {fr.skipLink}
        </a>
        <AppEffects />
        <SiteChrome>
          <SiteHeader />
        </SiteChrome>
        <main id="contenu" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <SiteChrome>
          <SiteFooter />
        </SiteChrome>
        <Announcer />
      </body>
    </html>
  );
}
