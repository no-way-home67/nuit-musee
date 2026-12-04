import type { Metadata } from "next";
import { Timeline } from "@/components/timeline";
import { fr } from "@/i18n/fr";

export const metadata: Metadata = { title: fr.timeline.eyebrow };

export default function TimelinePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <p className="eyebrow">{fr.timeline.eyebrow}</p>
      <h1 className="extruded mt-4 text-[clamp(3rem,8vw,6rem)]">{fr.span}</h1>
      <p className="font-display mt-8 text-3xl font-bold">{fr.timeline.title}</p>
      <p className="mt-3 max-w-2xl text-lg text-[var(--ink-muted)]">{fr.timeline.intro}</p>
      <Timeline withTable />
    </div>
  );
}
