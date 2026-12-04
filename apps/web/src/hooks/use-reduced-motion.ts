"use client";

import { useSyncExternalStore } from "react";
import { useMuseum } from "@/store/museum-store";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(listener: () => void): () => void {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

const getSnapshot = () => window.matchMedia(QUERY).matches;
const assumeReduced = () => true;
const assumeMotion = () => false;

/**
 * True when motion should be reduced: the visitor's setting wins, otherwise the system setting.
 * `serverValue` is what the server render assumes: `true` keeps canvases still before hydration;
 * scroll scenes pass `false` so their first paint already has the animated layout (at rest).
 */
export function useReducedMotion(serverValue = true): boolean {
  const system = useSyncExternalStore(subscribe, getSnapshot, serverValue ? assumeReduced : assumeMotion);
  const { settings } = useMuseum();
  if (settings.motion === "reduce") return true;
  if (settings.motion === "full") return false;
  return system;
}
