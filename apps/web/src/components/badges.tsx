import type { Exhibit } from "@/content/types";
import { fr } from "@/i18n/fr";

/** "Réel · 2006" or "Futur imaginé · 2034": text and icon, never colour alone. */
export function RealnessBadge({ exhibit }: { exhibit: Exhibit }) {
  const real = exhibit.realness === "real";
  return (
    <span className={`badge ${real ? "badge-real" : "badge-imagined"}`}>
      <span aria-hidden="true">{real ? "◆" : "◇"}</span>
      {real ? fr.exhibit.real : fr.exhibit.imagined} · {exhibit.year}
    </span>
  );
}

export function DraftBadge({ exhibit }: { exhibit: Exhibit }) {
  if (exhibit.reviewStatus !== "draft") return null;
  return (
    <span className="badge badge-draft" title={fr.exhibit.draftExplain}>
      <span aria-hidden="true">✎</span>
      {fr.exhibit.draft}
    </span>
  );
}

/** The fixed, human-written fiction label (docs/23 section 8). Never hidden, never generated. */
export function FictionLabel({ exhibit }: { exhibit: Exhibit }) {
  if (exhibit.realness !== "imagined") return null;
  return (
    <p className="fiction-label">
      <span aria-hidden="true">◇</span>
      {fr.exhibit.fictionLabel}
    </p>
  );
}
