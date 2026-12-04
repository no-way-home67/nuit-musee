"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EXHIBITS, getExhibit } from "@/content/museum";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { fr } from "@/i18n/fr";
import { useRouter } from "next/navigation";
import { DraftBadge, FictionLabel, RealnessBadge } from "../badges";
import { HALLS, createMuseum, type HoverInfo, type MuseumHandle } from "./museum-engine";

/**
 * The walkable 3D museum with its HTML layer: where you are, a label under the pointer,
 * an information panel for the work you walked up to (with read-aloud), and menus that let
 * keyboard and screen-reader users jump to any hall or work.
 */
export function MuseumVisit() {
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<MuseumHandle | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const reduced = useReducedMotion();
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [hall, setHall] = useState(HALLS[0]!.id);
  const [failed, setFailed] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    createMuseum(
      host,
      { mode: "walk", reducedMotion: reduced, exhibits: EXHIBITS },
      {
        onHover: setHover,
        onFocus: setFocused,
        onHall: setHall,
        onInstallation: () => router.push("/"),
      },
    )
      .then((handle) => {
        if (disposed) handle.dispose();
        else handleRef.current = handle;
      })
      .catch(() => setFailed(true));
    return () => {
      disposed = true;
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, [reduced, router]);

  const stopSpeaking = useCallback(() => {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // No speech synthesis in this browser.
    }
    setSpeaking(false);
  }, []);

  // Move keyboard focus into the panel when a work is opened.
  useEffect(() => {
    if (focused) headingRef.current?.focus();
  }, [focused]);

  useEffect(() => stopSpeaking, [stopSpeaking]);

  const exhibit = focused ? getExhibit(focused) : undefined;
  const hovered = hover?.id.startsWith("special:") ? null : hover ? getExhibit(hover.id) : undefined;
  const hoverText =
    hover?.id === "special:statue" ? fr.visit3d.statue : hover?.id === "special:installation" ? fr.visit3d.installation : null;
  const hallTitle = HALLS.find((h) => h.id === hall)?.title ?? "";

  const close = () => {
    stopSpeaking();
    setFocused(null);
    hostRef.current?.focus();
  };

  const listen = () => {
    if (!exhibit) return;
    if (speaking) {
      stopSpeaking();
      return;
    }
    try {
      const text = [exhibit.title, exhibit.teaser, ...exhibit.visit.express].join(". ");
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "fr-FR";
      const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("fr"));
      if (voice) utterance.voice = voice;
      utterance.onend = () => setSpeaking(false);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
      setSpeaking(true);
    } catch {
      setSpeaking(false);
    }
  };

  if (failed) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-lg">{fr.visit3d.noWebgl}</p>
        <Link href="/#plan-texte" className="btn btn-accent mt-6">
          {fr.galerie.intro.textPlan}
        </Link>
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100svh-4.25rem)] min-h-[32rem] w-full overflow-hidden bg-[#0b0d21]">
      <div
        ref={hostRef}
        tabIndex={0}
        aria-label={`${fr.visit3d.pageTitle}. ${fr.visit3d.help}`}
        className="absolute inset-0 outline-none focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-[#ffd23f]"
      />

      {/* Where you are */}
      <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-2">
        <h1 className="font-display rounded-lg bg-[#120f2b]/85 px-3 py-1 text-xl text-white">{fr.visit3d.pageTitle}</h1>
        <p className="pill w-fit border-[#120f2b] bg-[#ffd23f] text-[#1a1300]" aria-live="polite">
          {fr.visit3d.hall} : {hallTitle}
        </p>
      </div>

      {/* Menus: every hall and every work, reachable without the mouse */}
      <div className="absolute right-4 top-4 flex max-w-[calc(100%-2rem)] flex-wrap justify-end gap-2">
        <details className="group relative">
          <summary className="btn btn-ghost min-h-11 cursor-pointer list-none px-4 py-2 text-sm">{fr.visit3d.halls}</summary>
          <ul className="absolute right-0 z-10 mt-2 w-72 rounded-xl border-2 border-[var(--line)] bg-[var(--bg-raised)] p-2">
            {HALLS.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  className="min-h-11 w-full cursor-pointer rounded-lg px-3 text-left text-sm hover:bg-[var(--tag-bg)]"
                  onClick={() => handleRef.current?.goToHall(h.id)}
                >
                  {h.title}
                </button>
              </li>
            ))}
          </ul>
        </details>
        <details className="group relative">
          <summary className="btn btn-accent min-h-11 cursor-pointer list-none px-4 py-2 text-sm">{fr.visit3d.works}</summary>
          <ul className="absolute right-0 z-10 mt-2 w-80 rounded-xl border-2 border-[var(--line)] bg-[var(--bg-raised)] p-2">
            {EXHIBITS.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  className="min-h-11 w-full cursor-pointer rounded-lg px-3 text-left text-sm hover:bg-[var(--tag-bg)]"
                  onClick={() => handleRef.current?.focus(e.id)}
                >
                  <strong>{e.year}</strong> · {e.title}
                  {e.realness === "imagined" && <span className="text-[var(--future)]"> ({fr.exhibit.imagined})</span>}
                </button>
              </li>
            ))}
          </ul>
        </details>
      </div>

      {/* Label under the pointer */}
      {(hovered || hoverText) && hover && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 max-w-xs rounded-lg border-2 border-[#120f2b] bg-white px-3 py-2 text-sm text-[#12142b] shadow-[0_4px_0_#120f2b]"
          style={{ left: hover.x + 16, top: hover.y + 16 }}
        >
          {hovered ? (
            <>
              <strong>{hovered.year}</strong> · {hovered.title}
              <br />
              <span className="text-[#474c70]">
                {hovered.realness === "real" ? "◆ Réel et sourcé" : `◇ ${fr.exhibit.fictionLabel}`}
              </span>
            </>
          ) : (
            hoverText
          )}
        </div>
      )}

      {/* The work you walked up to */}
      {exhibit && (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby="visit-panel-title"
          onKeyDown={(e) => e.key === "Escape" && close()}
          className="absolute bottom-4 right-4 top-20 z-20 flex w-[min(26rem,calc(100%-2rem))] flex-col overflow-y-auto rounded-2xl border-2 border-[var(--line)] border-b-[6px] bg-[var(--bg-raised)] p-5"
        >
          <p className="eyebrow">{fr.levels[exhibit.level].visit}</p>
          <h2 id="visit-panel-title" ref={headingRef} tabIndex={-1} className="font-display mt-1 text-3xl outline-none">
            {exhibit.title}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <RealnessBadge exhibit={exhibit} />
            <DraftBadge exhibit={exhibit} />
          </div>
          {exhibit.realness === "imagined" && (
            <div className="mt-3">
              <FictionLabel exhibit={exhibit} />
            </div>
          )}
          <p className="mt-3 text-lg">{exhibit.teaser}</p>
          <div className="mt-3 space-y-2 text-[var(--ink-muted)]">
            {exhibit.visit.express.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/lesson/${exhibit.id}`} className="btn btn-accent">
              {fr.exhibit.visit}
            </Link>
            <Link href={`/table/${exhibit.id}`} className="btn btn-ghost">
              <span aria-hidden="true" className="casino-only">♠</span> {fr.exhibit.play}
            </Link>
            <button type="button" className="btn btn-ghost" onClick={listen} aria-pressed={speaking}>
              <span aria-hidden="true">{speaking ? "■" : "🔊"}</span> {speaking ? fr.visit3d.stopListening : fr.visit3d.listen}
            </button>
            <button type="button" className="btn btn-ghost" onClick={close}>
              {fr.visit3d.close}
            </button>
          </div>
          <p className="mt-4 text-xs text-[var(--ink-muted)]">{fr.footer.disclaimer}</p>
        </section>
      )}

      {/* How to move */}
      <p className="pointer-events-none absolute bottom-4 left-4 max-w-[min(40rem,calc(100%-2rem))] rounded-lg bg-[#120f2b]/85 px-3 py-2 text-sm text-white">
        {fr.visit3d.help}
        <span className="sr-only"> {fr.visit3d.textAlternative}</span>
      </p>
    </div>
  );
}
