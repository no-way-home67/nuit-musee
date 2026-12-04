"use client";

import { useEffect, useState } from "react";
import type { Lang } from "../_lib/types";
import type { T } from "./i18n";

const VOICES: Record<string, string> = { fr: "fr-FR", en: "en-GB", ar: "ar" };

// Reads the summary aloud with the browser's speech synthesis (no server call).
export default function AudioButton({ t, lang, text, highlight }: { t: T; lang: Lang; text: string; highlight?: boolean }) {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
  }, []);

  useEffect(() => {
    if (!supported) return undefined;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    return () => window.speechSynthesis.cancel();
  }, [text, supported]);

  if (!supported || !text) return null;

  const toggle = () => {
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = VOICES[lang] || "fr-FR";
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  };

  return (
    <button type="button" className={`btn btn--audio${highlight ? " btn--accent" : ""}`} onClick={toggle} aria-pressed={speaking}>
      <span aria-hidden="true">{speaking ? "■" : "🔊"}</span> {speaking ? t("stop") : t("listen")}
    </button>
  );
}
