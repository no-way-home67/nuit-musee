"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { announce } from "@/components/announcer";
import { CoinIcon } from "@/components/icons";
import type { InstallationResult } from "@/components/population-installation";
import { EXHIBITS } from "@/content/museum";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { fr } from "@/i18n/fr";
import { pickUpChip, useMuseum } from "@/store/museum-store";
import { createGallery, type GalleryHandle, type HoverInfo } from "./engine";
import { WINGS, type RoomId, type WingId } from "./layout";
import { Minimap } from "./minimap";
import { StationPanel } from "./panels";
import { TextPlan } from "./text-plan";
import { HERO_STATION, HUNT_SPOTS, getStation, stationsOfWing } from "./stations";

const G = fr.galerie;
const percent = (value: number) => new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 0 }).format(value);

function roomName(room: RoomId): string {
  if (room === "hall" || room === "gallery") return G.rooms[room];
  return G.wings[room].name;
}

/**
 * The 3D museum and its HTML layer: a start card, where you are, a "go to" menu and a guided tour
 * (keyboard and screen-reader users reach every station without the mouse), a live floor plan,
 * a label under the pointer and the information panel of the station you walked up to.
 */
export function MuseumGallery() {
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<GalleryHandle | null>(null);
  const poseRef = useRef<((x: number, z: number, yaw: number) => void) | null>(null);
  const reduced = useReducedMotion();
  const { settings, foundChips } = useMuseum();

  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [phase, setPhase] = useState<"intro" | "visit">("intro");
  const [room, setRoom] = useState<RoomId>("hall");
  const [panelId, setPanelId] = useState<string | null>(null);
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tour, setTour] = useState<number | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const enterRef = useRef<HTMLButtonElement>(null);
  const planCloseRef = useRef<HTMLButtonElement>(null);

  // The engine is created once; later changes are pushed to it by the effects below.
  const latest = useRef({ reduced, calm: settings.calm, found: foundChips });
  useEffect(() => {
    latest.current = { reduced, calm: settings.calm, found: foundChips };
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    createGallery(
      host,
      {
        mode: "attract",
        reducedMotion: latest.current.reduced,
        calm: latest.current.calm,
        exhibits: EXHIBITS,
        foundChips: latest.current.found,
      },
      {
        onHover: setHover,
        onStation: (id) => {
          setPanelId(id);
          if (id) setTour(null);
        },
        onRoom: setRoom,
        onChip: (id) => {
          const total = HUNT_SPOTS.length;
          const count = pickUpChip(id);
          announce(count >= total ? fr.hunt.complete : fr.hunt.found(count, total));
        },
        onPose: (x, z, yaw) => poseRef.current?.(x, z, yaw),
      },
    )
      .then((handle) => {
        if (disposed) {
          handle.dispose();
          return;
        }
        handleRef.current = handle;
        setReady(true);
      })
      .catch(() => setFailed(true));
    return () => {
      disposed = true;
      handleRef.current?.dispose();
      handleRef.current = null;
      setReady(false);
    };
  }, []);

  useEffect(() => {
    if (ready) handleRef.current?.setReducedMotion(reduced);
  }, [ready, reduced]);
  useEffect(() => {
    if (ready) handleRef.current?.setCalm(settings.calm);
  }, [ready, settings.calm]);
  useEffect(() => {
    if (ready) handleRef.current?.setFoundChips(foundChips);
  }, [ready, foundChips]);

  const focusHost = () => hostRef.current?.focus({ preventScroll: true });

  // Keyboard focus follows what is on screen: the start card, then the text plan when it opens.
  useEffect(() => {
    if (ready && phase === "intro" && !planOpen) enterRef.current?.focus({ preventScroll: true });
  }, [ready, phase, planOpen]);
  const planWasOpen = useRef(false);
  useEffect(() => {
    if (planOpen) planCloseRef.current?.focus({ preventScroll: true });
    else if (planWasOpen.current && phase === "visit") focusHost();
    planWasOpen.current = planOpen;
  }, [planOpen, phase]);

  const enter = useCallback(() => {
    handleRef.current?.setMode("walk");
    setPhase("visit");
    focusHost();
  }, []);

  const go = useCallback((stationId: string) => {
    handleRef.current?.goToStation(stationId);
    setPanelId(stationId);
    setMenuOpen(false);
  }, []);

  const goWing = useCallback((wing: WingId) => {
    go(HERO_STATION[wing]);
  }, [go]);

  const closePanel = useCallback(() => {
    setPanelId(null);
    focusHost();
  }, []);

  const visitTourStep = useCallback((index: number) => {
    const wing = WINGS[index];
    if (!wing) return;
    setTour(index);
    handleRef.current?.goToWing(wing.id);
    setPanelId(HERO_STATION[wing.id]);
    setMenuOpen(false);
  }, []);

  const startTour = useCallback(() => {
    if (phase === "intro") enter();
    visitTourStep(0);
  }, [phase, enter, visitTourStep]);

  const toggleTour = () => {
    if (tour === null) startTour();
    else setTour(null);
  };

  const nextStep = () => {
    if (tour === null) return;
    if (tour >= WINGS.length - 1) {
      setTour(null);
      announce(G.tour.end);
    } else visitTourStep(tour + 1);
  };

  const goHall = () => {
    handleRef.current?.goToHall();
    setPanelId(null);
    setMenuOpen(false);
    setTour(null);
  };

  const onInstallation = useCallback((result: InstallationResult) => {
    handleRef.current?.setInstallation({
      tp: result.tp,
      fn: result.fn,
      fp: result.fp,
      tn: result.tn,
      positives: result.positives,
      ppvPercent: percent(result.ppv),
    });
  }, []);

  const station = panelId ? getStation(panelId) : undefined;
  const hovered = hover ? (hover.id.startsWith("chip:") ? null : getStation(hover.id)) : null;
  const found = foundChips.length;
  const iconButton = "btn btn-ghost min-h-11 px-4 py-2 text-sm";

  if (failed) {
    return (
      <div className="fixed inset-0 overflow-y-auto bg-[var(--bg)]">
        <div className="mx-auto max-w-2xl px-4 pt-16 text-center">
          <h1 className="extruded text-6xl">{fr.brand}</h1>
          <p className="mt-6 text-lg">{G.noWebgl}</p>
        </div>
        <TextPlan />
      </div>
    );
  }

  return (
    <section
      aria-label={G.pageTitle}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        if (planOpen) setPlanOpen(false);
        else if (menuOpen) setMenuOpen(false);
        else if (panelId) closePanel();
        else if (tour !== null) setTour(null);
      }}
      className="fixed inset-0 h-[100svh] w-screen overflow-hidden bg-[#0f0e0c] text-[var(--ink)]"
    >
      <div
        ref={hostRef}
        tabIndex={0}
        role="group"
        aria-label={G.canvasLabel}
        className="absolute inset-0 outline-none focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-[var(--focus)]"
      />

      {/* Soft vignette so the interface reads well over any room. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(8,7,6,0.55))]" />

      {/* Brand and where you are */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex flex-col items-start gap-2 sm:left-6 sm:top-5">
        <h1 className="glass-panel px-4 py-2 leading-tight">
          <span className="font-display block text-2xl text-[var(--accent)]">{fr.brand}</span>
          <span className="block text-xs font-bold uppercase tracking-[0.18em] text-[var(--ink-muted)]">{fr.museumName}</span>
        </h1>
        {phase === "visit" && (
          <p className="pill" aria-live="polite">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--accent)]" />
            {G.you} : <strong>{roomName(room)}</strong>
          </p>
        )}
      </div>

      {/* Loading */}
      {!ready && (
        <div className="absolute inset-0 z-20 grid place-items-center bg-[#0f0e0c]">
          <div className="text-center">
            <p aria-hidden="true" className="extruded text-6xl">
              {fr.brand}
            </p>
            <p role="status" className="mt-4 text-[var(--ink-muted)]">
              {G.loading}
            </p>
          </div>
        </div>
      )}

      {/* Start card */}
      {ready && phase === "intro" && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[radial-gradient(ellipse_at_center,rgba(15,14,12,0.35),rgba(15,14,12,0.9))] px-4">
          <div className="glass-panel max-h-[92svh] w-full max-w-2xl overflow-y-auto px-6 py-8 text-center sm:px-10 sm:py-10">
            <p className="eyebrow">{G.intro.kicker}</p>
            <p aria-hidden="true" className="extruded mt-4 text-[clamp(3.4rem,9vw,6.5rem)]">
              {fr.brand}
            </p>
            <p className="font-display mt-3 text-[clamp(1.2rem,2.4vw,1.7rem)]">
              {fr.museumName} · {fr.span}
            </p>
            <p className="mx-auto mt-4 max-w-xl text-lg text-[var(--ink-muted)]">{G.intro.lead}</p>
            <ul className="mx-auto mt-5 max-w-md space-y-1.5 text-left">
              {G.intro.points.map((point) => (
                <li key={point} className="flex gap-3">
                  <span aria-hidden="true" className="text-[var(--accent)]">
                    ◆
                  </span>
                  {point}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button ref={enterRef} type="button" className="btn btn-accent text-lg" onClick={enter}>
                {G.intro.enter}
              </button>
              <button type="button" className="btn btn-ghost text-lg" onClick={startTour}>
                {G.intro.tour}
              </button>
              <button type="button" className="btn btn-ghost text-lg" onClick={() => setPlanOpen(true)}>
                {G.intro.textPlan}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top-right actions */}
      {ready && phase === "visit" && (
        <div className="absolute right-4 top-4 z-30 flex max-w-[calc(100%-2rem)] flex-wrap items-start justify-end gap-2 sm:right-6 sm:top-5">
          <button type="button" className={iconButton} onClick={() => setPlanOpen(true)}>
            {G.menu.plan}
          </button>
          <button type="button" className={iconButton} onClick={toggleTour} aria-pressed={tour !== null}>
            {tour === null ? G.tour.start : G.tour.stop}
          </button>
          <div className="relative">
            <button
              type="button"
              className="btn btn-accent min-h-11 px-4 py-2 text-sm"
              aria-expanded={menuOpen}
              aria-controls="goto-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {G.menu.go}
            </button>
            {menuOpen && (
              <div id="goto-menu" className="glass-panel absolute right-0 mt-2 max-h-[72svh] w-[min(23rem,calc(100vw-2rem))] overflow-y-auto p-2">
                <button
                  type="button"
                  className="min-h-11 w-full cursor-pointer rounded-xl px-3 text-left font-bold hover:bg-[var(--tag-bg)]"
                  onClick={goHall}
                >
                  {G.menu.hall}
                </button>
                {WINGS.map((wing) => (
                  <div key={wing.id} className="mt-1 border-t border-[var(--line)] pt-1">
                    <button
                      type="button"
                      className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left hover:bg-[var(--tag-bg)]"
                      onClick={() => goWing(wing.id)}
                    >
                      <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ background: wing.accent }} />
                      <span>
                        <span className="font-display block text-lg leading-tight">{G.wings[wing.id].name}</span>
                        <span className="block text-xs text-[var(--ink-muted)]">{G.wings[wing.id].part}</span>
                      </span>
                    </button>
                    <ul>
                      {stationsOfWing(wing.id)
                        .filter((s) => s.id !== HERO_STATION[wing.id] && !s.id.startsWith("fx:"))
                        .map((s) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              className="min-h-11 w-full cursor-pointer rounded-xl py-1 pl-9 pr-3 text-left text-sm hover:bg-[var(--tag-bg)]"
                              onClick={() => go(s.id)}
                            >
                              {s.title}
                            </button>
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floor plan */}
      {ready && phase === "visit" && (
        <div className="glass-panel absolute bottom-4 left-4 z-10 hidden p-2 sm:bottom-5 sm:left-6 sm:block">
          <Minimap poseRef={poseRef} current={room} onGoWing={goWing} />
        </div>
      )}

      {/* Help, tour bar, lost chips */}
      {ready && phase === "visit" && (
        <>
          {tour !== null ? (
            <div className="glass-panel absolute bottom-4 left-1/2 z-20 flex w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 items-center gap-2 p-2 sm:bottom-5">
              <button type="button" className={iconButton} disabled={tour === 0} onClick={() => visitTourStep(tour - 1)}>
                <span aria-hidden="true">←</span>
                <span className="sr-only">{G.tour.previous}</span>
              </button>
              <p className="flex-1 text-center text-sm" aria-live="polite">
                <span className="text-[var(--ink-muted)]">{G.tour.step(tour + 1, WINGS.length)}</span>
                <span className="font-display block text-lg leading-tight">{G.wings[WINGS[tour]!.id].name}</span>
              </p>
              <button type="button" className="btn btn-accent min-h-11 px-4 py-2 text-sm" onClick={nextStep}>
                {tour >= WINGS.length - 1 ? G.tour.stop : G.tour.next} <span aria-hidden="true">→</span>
              </button>
            </div>
          ) : (
            <p className="pill pointer-events-none absolute bottom-4 left-1/2 hidden max-w-[min(44rem,calc(100%-22rem))] -translate-x-1/2 text-center font-normal md:flex sm:bottom-5">
              {G.help}
            </p>
          )}
          {!settings.calm && (
            <p className="casino-only pill pointer-events-none absolute bottom-4 right-4 z-10 sm:bottom-5 sm:right-6">
              <CoinIcon className="h-5 w-5" />
              {fr.hunt.label}
              <strong className="text-[var(--accent)]">
                {found}/{HUNT_SPOTS.length}
              </strong>
            </p>
          )}
        </>
      )}

      {/* Label under the pointer */}
      {hover && (hovered || hover.id.startsWith("chip:")) && (
        <div
          aria-hidden="true"
          className="glass-panel pointer-events-none absolute z-30 max-w-xs px-3 py-2 text-sm"
          style={{ left: hover.x + 18, top: hover.y + 18 }}
        >
          {hovered ? (
            <>
              <strong className="font-display text-base">{hovered.title}</strong>
              <br />
              <span className="text-[var(--ink-muted)]">{G.hint.work}</span>
            </>
          ) : (
            G.hint.chip
          )}
        </div>
      )}

      {/* The station you walked up to */}
      {station && phase === "visit" && !planOpen && (
        <StationPanel station={station} onClose={closePanel} onGo={go} onStartTour={startTour} onInstallation={onInstallation} />
      )}

      {/* The whole museum as text: the equivalent of the 3D visit, without WebGL or a mouse. */}
      {planOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="plan-titre"
          className="absolute inset-0 z-40 overflow-y-auto bg-[var(--bg)]/95 backdrop-blur-md"
        >
          <div className="sticky top-0 z-10 flex justify-end p-4 sm:p-6">
            <button ref={planCloseRef} type="button" className="btn btn-accent" onClick={() => setPlanOpen(false)}>
              {G.panel.close}
            </button>
          </div>
          <div className="-mt-16">
            <TextPlan />
          </div>
        </div>
      )}
    </section>
  );
}
