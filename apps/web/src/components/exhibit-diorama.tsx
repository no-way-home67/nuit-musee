import type { Exhibit } from "@/content/types";
import { ExhibitObject } from "./three/exhibit-object";

const STAGE: Record<string, string> = {
  immunite: "from-[#47c8ff] to-[#1d2a6b]",
  genes: "from-[#ff7ab6] to-[#3a1f6b]",
  futur: "from-[#5b2fc4] to-[#0b0d21]",
};

/** The exhibit on a lit stage: its 3D model turning slowly above a soft shadow. */
export function ExhibitDiorama({ exhibit, className = "" }: { exhibit: Exhibit; className?: string }) {
  return (
    <figure
      className={`relative overflow-hidden rounded-2xl border-2 border-[#120f2b] border-b-[8px] bg-gradient-to-b ${
        STAGE[exhibit.roomId] ?? STAGE.immunite
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className="font-display absolute left-4 top-4 z-10 rounded-lg border-2 border-[#120f2b] bg-[#ffd23f] px-3 text-2xl text-[#1a1300]"
      >
        {exhibit.year}
      </span>
      <ExhibitObject id={exhibit.sculpture} alt={exhibit.sculptureAlt} className="absolute inset-[6%] h-[88%] w-[88%]" />
      <span aria-hidden="true" className="absolute bottom-[7%] left-1/2 h-5 w-1/2 -translate-x-1/2 rounded-[50%] bg-black/30 blur-sm" />
    </figure>
  );
}
