"use client";

import { useEffect } from "react";
import { dispatchPot, sessionId, useMuseum } from "@/store/museum-store";

/**
 * Applies the visitor's settings to <html> (calm mode, motion, text size, theme) and starts
 * the session once, which refills the bank if it ran out (single refill per session).
 */
export function AppEffects() {
  const { settings } = useMuseum();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.calm = String(settings.calm);
    root.dataset.theme = settings.theme;
    root.dataset.text = settings.textSize;
    if (settings.motion === "system") {
      delete root.dataset.motion;
    } else {
      root.dataset.motion = settings.motion;
    }
  }, [settings]);

  useEffect(() => {
    dispatchPot({ type: "SESSION_START", sessionId: sessionId(), now: Date.now() });
  }, []);

  return null;
}
