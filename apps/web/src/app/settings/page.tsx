import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings-form";
import { fr } from "@/i18n/fr";

export const metadata: Metadata = { title: fr.settings.title };

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="extruded text-[clamp(3rem,8vw,5.5rem)]">{fr.settings.title}</h1>
      <p className="mt-8 text-lg text-[var(--ink-muted)]">{fr.settings.intro}</p>
      <SettingsForm />
    </div>
  );
}
