"use client";

import { useEffect, useRef } from "react";
import type { SculptureId } from "@/content/types";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { attachTurntable } from "./turntable";

/** A small 3D view of an exhibit, turning slowly (still with reduced motion). */
export function ExhibitObject({ id, alt, className = "" }: { id: SculptureId; alt?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    return attachTurntable(canvas, id, reduced);
  }, [id, reduced]);

  return (
    <canvas
      ref={ref}
      role={alt ? "img" : undefined}
      aria-label={alt}
      aria-hidden={alt ? undefined : true}
      className={`block ${className}`}
    />
  );
}
