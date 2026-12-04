"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { VisitDepths } from "@/content/types";
import { fr } from "@/i18n/fr";

const DEPTHS = ["express", "curieuse", "experte"] as const;
type Depth = (typeof DEPTHS)[number];

/**
 * Visit depth as an ARIA tab list: arrow keys move between tabs, Home/End jump to the ends,
 * and only the selected tab is in the tab order (WAI-ARIA Authoring Practices "Tabs").
 */
export function VisitDepthTabs({ visit }: { visit: VisitDepths }) {
  const [selected, setSelected] = useState<Depth>("express");
  const tabRefs = useRef<Record<Depth, HTMLButtonElement | null>>({ express: null, curieuse: null, experte: null });
  const baseId = useId();

  const focusTab = (depth: Depth) => {
    setSelected(depth);
    tabRefs.current[depth]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = DEPTHS.length - 1;
    let target: number | null = null;
    if (event.key === "ArrowRight") target = index === last ? 0 : index + 1;
    if (event.key === "ArrowLeft") target = index === 0 ? last : index - 1;
    if (event.key === "Home") target = 0;
    if (event.key === "End") target = last;
    if (target !== null) {
      event.preventDefault();
      focusTab(DEPTHS[target]!);
    }
  };

  return (
    <div>
      <div role="tablist" aria-label={fr.exhibit.depths} className="flex flex-wrap gap-2 border-b border-[var(--line)] pb-3">
        {DEPTHS.map((depth, index) => {
          const active = depth === selected;
          return (
            <button
              key={depth}
              ref={(element) => {
                tabRefs.current[depth] = element;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${depth}`}
              aria-selected={active}
              aria-controls={`${baseId}-panel-${depth}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setSelected(depth)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`min-h-11 cursor-pointer rounded-full px-4 py-2 font-semibold transition-colors ${
                active
                  ? "bg-[var(--accent)] text-[var(--bg)]"
                  : "border border-[var(--line)] text-[var(--ink)] hover:border-[var(--accent)]"
              }`}
            >
              <span aria-hidden="true" className="mono mr-2">
                {"●".repeat(index + 1)}
                {"○".repeat(2 - index)}
              </span>
              {fr.exhibit.depth[depth]}
            </button>
          );
        })}
      </div>
      {DEPTHS.map((depth) => (
        <div
          key={depth}
          role="tabpanel"
          id={`${baseId}-panel-${depth}`}
          aria-labelledby={`${baseId}-tab-${depth}`}
          hidden={depth !== selected}
          tabIndex={0}
          className="mt-6 space-y-4 text-lg leading-relaxed"
        >
          {visit[depth].map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      ))}
    </div>
  );
}
