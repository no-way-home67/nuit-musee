"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { DraftBadge, FictionLabel, RealnessBadge } from "@/components/badges";
import { PopulationInstallation, type InstallationResult } from "@/components/population-installation";
import { SettingsForm } from "@/components/settings-form";
import { TIMELINE, WINGS as CONTENT_WINGS, getExhibit } from "@/content/museum";
import { fr } from "@/i18n/fr";
import { updateSettings, useMuseum } from "@/store/museum-store";
import { WINGS, type WingId } from "./layout";
import { stationsOfWing, type Station } from "./stations";

const G = fr.galerie;

/** Which panels are wide (installation, settings): they get most of the screen. */
export const WIDE_PANELS = new Set(["installation", "access"]);

interface PanelProps {
  station: Station;
  onClose: () => void;
  /** Walk to another station and open its panel. */
  onGo: (stationId: string) => void;
  onStartTour: () => void;
  onInstallation: (result: InstallationResult) => void;
}

/** The information panel of the station the visitor walked up to. Focus moves to its title. */
export function StationPanel(props: PanelProps) {
  const { station, onClose } = props;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const wide = WIDE_PANELS.has(station.panel);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [station.id]);

  const exhibit = station.exhibitId ? getExhibit(station.exhibitId) : undefined;
  const wing = station.wing === "hall" ? undefined : WINGS.find((w) => w.id === station.wing);
  const accent = wing?.accent ?? "#ffd23f";
  const title = exhibit ? exhibit.title : panelTitle(station);

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="station-title"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
      className={`glass-panel absolute z-20 flex flex-col overflow-y-auto p-6 ${
        wide
          ? "inset-x-3 bottom-3 top-20 mx-auto max-w-5xl sm:inset-x-6 sm:bottom-5"
          : "bottom-3 right-3 top-20 w-[min(28rem,calc(100%-1.5rem))] sm:bottom-5 sm:right-6"
      }`}
      style={{ borderTop: `3px solid ${accent}` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{eyebrowOf(station)}</p>
          <h2 id="station-title" ref={headingRef} tabIndex={-1} className="font-display mt-1 text-[1.9rem] leading-tight outline-none">
            {title}
          </h2>
        </div>
        <button type="button" className="btn btn-ghost min-h-11 shrink-0 px-4 py-2 text-sm" onClick={onClose}>
          {G.panel.close}
        </button>
      </div>
      <div className="mt-4 flex-1">
        {exhibit ? <ExhibitContent exhibitId={exhibit.id} /> : <PanelBody {...props} />}
        {!exhibit && station.wing !== "hall" && station.panel !== "wing" && station.id.endsWith("-hero") && (
          <details className="mt-6 rounded-lg border-2 border-[var(--line)] px-4 py-2">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{G.panel.projectPart}</summary>
            <div className="pb-3 pt-2">
              <WingSummary wing={station.wing} />
            </div>
          </details>
        )}
      </div>
    </section>
  );
}

function eyebrowOf(station: Station): string {
  if (station.exhibitId) return fr.levels[getExhibit(station.exhibitId)!.level].visit;
  if (station.wing === "hall") return G.rooms.hall;
  const info = G.wings[station.wing];
  return station.panel === "wing" ? `${info.kicker} · ${info.part}` : info.name;
}

function panelTitle(station: Station): string {
  switch (station.panel) {
    case "lobby":
      return G.lobby.title;
    case "finale":
      return G.finale.title;
    case "wing":
      return station.wing === "hall" ? station.title : G.wings[station.wing].name;
    case "chips":
      return G.chips.title;
    case "vault":
      return G.vault.title;
    case "ethics":
      return G.ethics.title;
    case "installation":
      return G.installation.title;
    case "frise":
      return G.frise.title;
    case "fiction":
      return G.fiction.title;
    case "access":
      return G.access.title;
    default:
      return station.title;
  }
}

function PanelBody({ station, onGo, onStartTour, onInstallation }: PanelProps) {
  switch (station.panel) {
    case "lobby":
      return <LobbyPanel onStartTour={onStartTour} />;
    case "wing":
      return <WingPanel station={station} onGo={onGo} />;
    case "chips":
      return <ChipsPanel />;
    case "vault":
      return <VaultPanel />;
    case "ethics":
      return <EthicsPanel />;
    case "installation":
      return <InstallationPanel onInstallation={onInstallation} />;
    case "frise":
      return <FrisePanel onGo={onGo} />;
    case "fiction":
      return <FictionPanel onGo={onGo} />;
    case "access":
      return <AccessPanel />;
    case "finale":
      return <FinalePanel />;
    default:
      return null;
  }
}

// ---------- Shared bits ----------

function Lead({ children }: { children: ReactNode }) {
  return <p className="text-lg">{children}</p>;
}

function Bullets({ items }: { items: readonly string[] }) {
  return (
    <ul className="mt-4 space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden="true" className="mt-0.5 font-bold text-[var(--success)]">
            ✓
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-6 flex flex-wrap gap-2">{children}</div>;
}

/** What a wing puts forward: shown at the top of its main panel. */
function WingSummary({ wing }: { wing: WingId }) {
  const info = G.wings[wing];
  return (
    <div>
      <p className="font-semibold text-[var(--eyebrow)]">{G.panel.projectPart} : {info.part}</p>
      <Lead>{info.tagline}</Lead>
      <p className="mt-3 text-[var(--ink-muted)]">{info.body}</p>
      <Bullets items={info.bullets} />
    </div>
  );
}

// ---------- Panels ----------

function LobbyPanel({ onStartTour }: { onStartTour: () => void }) {
  return (
    <div>
      <Lead>{G.lobby.lead}</Lead>
      <div className="mt-3 space-y-2 text-[var(--ink-muted)]">
        {fr.hero.storyLines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <h3 className="font-display mt-5 text-xl">{G.lobby.controls}</h3>
      <p className="mt-1 text-[var(--ink-muted)]">{G.help}</p>
      <Actions>
        <button type="button" className="btn btn-accent" onClick={onStartTour}>
          {G.panel.startTour}
        </button>
      </Actions>
    </div>
  );
}

function WingPanel({ station, onGo }: { station: Station; onGo: PanelProps["onGo"] }) {
  const wing = station.wing as WingId;
  const inside = stationsOfWing(wing).filter((s) => s.id !== station.id && !s.id.startsWith("fx:"));
  return (
    <div>
      <WingSummary wing={wing} />
      <Actions>
        {wing === "sante" && (
          <>
            <Link href="/lesson/hpv-2006" className="btn btn-accent">
              {fr.exhibit.visit} · 2006
            </Link>
            <Link href="/visite" className="btn btn-ghost">
              {G.panel.medicalWing3d}
            </Link>
          </>
        )}
        {wing === "table" && (
          <Link href="/table/hpv-2006" className="btn btn-accent">
            <span aria-hidden="true" className="casino-only">♠</span> {G.panel.sitAtTable}
          </Link>
        )}
      </Actions>
      <h3 className="font-display mt-6 text-xl">{G.panel.inThisWing}</h3>
      <ul className="mt-2 space-y-1">
        {inside.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              className="min-h-11 w-full cursor-pointer rounded-lg px-3 text-left hover:bg-[var(--tag-bg)]"
              onClick={() => onGo(s.id)}
            >
              {s.title}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ExhibitContent({ exhibitId }: { exhibitId: string }) {
  const exhibit = getExhibit(exhibitId)!;
  const [speaking, setSpeaking] = useState(false);

  const stop = useCallback(() => {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // No speech synthesis in this browser.
    }
    setSpeaking(false);
  }, []);
  useEffect(() => stop, [stop, exhibitId]);

  const listen = () => {
    if (speaking) return stop();
    try {
      const utterance = new SpeechSynthesisUtterance([exhibit.title, exhibit.teaser, ...exhibit.visit.express].join(". "));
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

  return (
    <div>
      <div className="flex flex-wrap gap-2">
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
        {exhibit.visit.express.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <Actions>
        <Link href={`/lesson/${exhibit.id}`} className="btn btn-accent">
          {fr.exhibit.visit}
        </Link>
        <Link href={`/table/${exhibit.id}`} className="btn btn-ghost">
          <span aria-hidden="true" className="casino-only">♠</span> {fr.exhibit.play}
        </Link>
        <button type="button" className="btn btn-ghost" onClick={listen} aria-pressed={speaking}>
          <span aria-hidden="true">{speaking ? "■" : "🔊"}</span> {speaking ? G.panel.stopListening : G.panel.listen}
        </button>
      </Actions>
      <p className="mt-4 text-xs text-[var(--ink-muted)]">{fr.footer.disclaimer}</p>
    </div>
  );
}

function ChipsPanel() {
  return (
    <div>
      <Lead>{G.chips.lead}</Lead>
      <p className="mt-3 text-[var(--ink-muted)]">{G.chips.rule}</p>
      <h3 className="font-display mt-5 text-xl">{G.chips.levels}</h3>
      <ul className="mt-2 grid grid-cols-2 gap-2">
        {fr.confidence.other.map((level) => (
          <li key={level.value} className="rounded-lg border-2 border-[var(--line)] px-3 py-2">
            <strong className="font-display text-xl">{level.short}</strong>
            <span className="block text-sm text-[var(--ink-muted)]">{level.label}</span>
          </li>
        ))}
      </ul>
      <Actions>
        <Link href="/table/hpv-2006" className="btn btn-accent">
          {G.panel.sitAtTable}
        </Link>
      </Actions>
    </div>
  );
}

function VaultPanel() {
  return (
    <div>
      <Lead>{G.vault.lead}</Lead>
      <ul className="mt-4 space-y-3">
        <li className="rounded-lg border-2 border-[var(--line)] p-3">{G.vault.cash}</li>
        <li className="rounded-lg border-2 border-[var(--line)] p-3">{G.vault.double}</li>
      </ul>
      <p className="mt-4 text-[var(--ink-muted)]">{fr.table.failedHelp}</p>
    </div>
  );
}

function EthicsPanel() {
  const { settings } = useMuseum();
  return (
    <div>
      <Lead>{G.ethics.lead}</Lead>
      <Bullets items={fr.howTo.promises} />
      <label className="mt-5 flex cursor-pointer items-start justify-between gap-5 rounded-lg border-2 border-[var(--line)] p-3">
        <span>
          <span className="font-display block text-xl">{fr.settings.calm}</span>
          <span className="text-[var(--ink-muted)]">{G.ethics.calm}</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={settings.calm}
          onChange={(event) => updateSettings({ calm: event.target.checked })}
          className="mt-1 h-7 w-7 shrink-0 accent-[var(--accent)]"
        />
      </label>
    </div>
  );
}

function InstallationPanel({ onInstallation }: { onInstallation: PanelProps["onInstallation"] }) {
  return (
    <div>
      <p className="mb-5 max-w-3xl text-lg">{G.installation.lead}</p>
      <PopulationInstallation onResult={onInstallation} />
    </div>
  );
}

function FrisePanel({ onGo }: { onGo: PanelProps["onGo"] }) {
  return (
    <div>
      <Lead>{G.frise.lead}</Lead>
      <ol className="mt-4 space-y-1">
        {TIMELINE.map((exhibit) => (
          <li key={exhibit.id}>
            <button
              type="button"
              className="flex min-h-11 w-full cursor-pointer items-baseline gap-3 rounded-lg px-3 text-left hover:bg-[var(--tag-bg)]"
              onClick={() => onGo(`fx:${exhibit.id}`)}
            >
              <strong className="mono w-12 shrink-0">{exhibit.year}</strong>
              <span>
                {exhibit.title}{" "}
                <span className={exhibit.realness === "real" ? "text-[var(--accent)]" : "text-[var(--future)]"}>
                  {exhibit.realness === "real" ? `◆ ${fr.timeline.pastSide}` : `◇ ${fr.exhibit.imagined}`}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <Actions>
        <Link href="/timeline" className="btn btn-accent">
          {G.panel.seeTimeline}
        </Link>
      </Actions>
    </div>
  );
}

function FictionPanel({ onGo }: { onGo: PanelProps["onGo"] }) {
  const info = G.wings.futur;
  const imagined = TIMELINE.filter((exhibit) => exhibit.realness === "imagined");
  return (
    <div>
      <p className="fiction-label">
        <span aria-hidden="true">◇</span>
        {fr.exhibit.fictionLabel}
      </p>
      <p className="mt-2 text-sm text-[var(--ink-muted)]">{G.panel.fixedLabel}</p>
      <p className="mt-4 text-lg">{G.fiction.lead}</p>
      <h3 className="font-display mt-5 text-xl">{info.rulesTitle}</h3>
      <Bullets items={info.rules} />
      <h3 className="font-display mt-5 text-xl">{G.panel.pickWork}</h3>
      <ul className="mt-2 space-y-1">
        {imagined.map((exhibit) => (
          <li key={exhibit.id}>
            <button
              type="button"
              className="min-h-11 w-full cursor-pointer rounded-lg px-3 text-left hover:bg-[var(--tag-bg)]"
              onClick={() => onGo(`ex:${exhibit.id}`)}
            >
              <strong>{exhibit.year}</strong> · {exhibit.title}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AccessPanel() {
  const info = G.wings.acces;
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <p className="text-lg">{G.access.lead}</p>
        <p className="mt-3 text-[var(--ink-muted)]">{info.body}</p>
        <Bullets items={info.checks} />
      </div>
      <div>
        <h3 className="font-display text-2xl">{G.access.settings}</h3>
        <SettingsForm />
      </div>
    </div>
  );
}

function FinalePanel() {
  const locked = CONTENT_WINGS.filter((wing) => wing.status === "locked");
  return (
    <div>
      <Lead>{G.finale.text}</Lead>
      <ul className="mt-4 space-y-2">
        {locked.map((wing) => (
          <li key={wing.id} className="flex items-center justify-between gap-3 rounded-lg border-2 border-[var(--line)] px-3 py-2">
            <span>{wing.title}</span>
            <span className="pill">
              <span aria-hidden="true">🔒</span> {G.finale.comingSoon}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
