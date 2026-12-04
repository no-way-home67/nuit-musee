"use client";

import { useEffect, type MutableRefObject } from "react";
import { fr } from "@/i18n/fr";
import { SPINE_BACK, SPINE_FRONT, SPINE_HALF, WING_DEPTH, WING_HALF, WINGS, type WingId } from "./layout";

type PoseListener = (x: number, z: number, yaw: number) => void;

/**
 * Floor plan with a live "you are here" arrow. It is a mouse and touch shortcut: the real,
 * keyboard-accessible way to reach every wing is the "Aller à…" menu, so the SVG is hidden from
 * assistive technology.
 */
export function Minimap({
  poseRef,
  current,
  onGoWing,
}: {
  poseRef: MutableRefObject<PoseListener | null>;
  current: string;
  onGoWing: (wing: WingId) => void;
}) {
  useEffect(() => {
    const arrow = document.getElementById("minimap-you");
    poseRef.current = (x, z, yaw) => {
      arrow?.setAttribute("transform", `translate(${x.toFixed(2)} ${z.toFixed(2)}) rotate(${((-yaw * 180) / Math.PI).toFixed(1)})`);
    };
    return () => {
      poseRef.current = null;
    };
  }, [poseRef]);

  const pad = 2;
  const x0 = -(SPINE_HALF + WING_DEPTH) - pad;
  const w = (SPINE_HALF + WING_DEPTH) * 2 + pad * 2;
  const y0 = SPINE_BACK - pad;
  const h = SPINE_FRONT - SPINE_BACK + pad * 2;

  return (
    <svg
      aria-hidden="true"
      viewBox={`${x0} ${y0} ${w} ${h}`}
      className="h-44 w-auto sm:h-52"
    >
      <rect x={-SPINE_HALF} y={SPINE_BACK} width={SPINE_HALF * 2} height={SPINE_FRONT - SPINE_BACK} fill="#3b362e" />
      <text x="0" y={SPINE_FRONT - 3} textAnchor="middle" fontSize="3.4" fill="#bdb4a5">
        {fr.galerie.rooms.hall}
      </text>
      {WINGS.map((wing) => {
        const x = wing.side === 1 ? SPINE_HALF + 0.6 : -SPINE_HALF - WING_DEPTH + 0.6 - 0.6;
        const name = fr.galerie.wings[wing.id].name;
        const active = current === wing.id;
        return (
          <g key={wing.id} onClick={() => onGoWing(wing.id)} className="cursor-pointer">
            <title>{fr.galerie.map.goTo(name)}</title>
            <rect
              x={x}
              y={wing.cz - WING_HALF}
              width={WING_DEPTH - 0.6}
              height={WING_HALF * 2}
              fill={wing.accent}
              fillOpacity={active ? 0.75 : 0.32}
              stroke={wing.accent}
              strokeWidth={active ? 1 : 0.5}
            />
            <text
              x={x + (WING_DEPTH - 0.6) / 2}
              y={wing.cz + 1.2}
              textAnchor="middle"
              fontSize="3.3"
              fontWeight="700"
              fill={active ? "#0f0e0c" : "#f4efe6"}
            >
              {name}
            </text>
          </g>
        );
      })}
      <g id="minimap-you" transform={`translate(0 ${SPINE_FRONT - 2.5})`}>
        <circle r="3.2" fill="#e2bd72" stroke="#0f0e0c" strokeWidth="0.8" />
        <path d="M0 -7 L3 -2 L-3 -2 Z" fill="#e2bd72" stroke="#0f0e0c" strokeWidth="0.8" />
      </g>
    </svg>
  );
}
