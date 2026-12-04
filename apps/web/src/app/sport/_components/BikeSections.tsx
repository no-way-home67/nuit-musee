"use client";

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import dynamic from "next/dynamic";
import type { CatalogueItem, GearSuggestion, Lang, LeanFacts, Level, PartReviewStat, ProductPage, X3D } from "../_lib/types";
import AudioButton from "./AudioButton";
import Description from "./Description";
import Ecosystem from "./Ecosystem";
import LevelBadge from "./LevelBadge";
import Reviews from "./Reviews";
import SourcesPanel from "./SourcesPanel";
import { DotNav, SecHead, useSectionNav } from "./Sections";
import type { T } from "./i18n";
import type { A11y } from "./SportShell";

export interface ViewerProps {
  facts: LeanFacts | null;
  level: Level;
  lang: Lang;
  t: T;
  frameColor: string;
  images: string[];
  reducedMotion: boolean;
  suggestions: GearSuggestion[];
  x3d: X3D | null | undefined;
  night: boolean;
  partReviews: Record<string, PartReviewStat> | undefined;
  reviewsTotal: number;
  mode: "atelier" | "terrain" | "details" | "diagnostic";
  cta?: ReactNode;
  children?: ReactNode;
}

// The WebGL viewer (three.js + react-three-fiber) only ever runs in the browser.
const BikeViewer = dynamic<ViewerProps>(
  () => import("./three/BikeViewer.jsx").then((m) => m.default as unknown as ComponentType<ViewerProps>),
  { ssr: false, loading: () => <div className="viewer viewer--loading" role="status" aria-busy="true">…</div> },
);

const SECTIONS: [string, string][] = [
  ["atelier", "navAtelier"],
  ["terrain", "navTerrain"],
  ["details", "navDetails"],
  ["ecosysteme", "navEco"],
  ["avis", "navAvis"],
];

// Mounts the (heavy) 3D viewer only while its section is near the screen, so at most two WebGL contexts live at once.
function LazyViewer({ t, children }: { t: T; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setOn(true);
      return undefined;
    }
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: "350px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="lazy">
      {on ? children : <div className="viewer viewer--loading">{t("loading")}</div>}
    </div>
  );
}

interface Props {
  t: T;
  lang: Lang;
  level: Level;
  page: ProductPage | null;
  facts: LeanFacts | null;
  item: CatalogueItem | null;
  images: string[];
  frameColor: string;
  a11y: A11y;
  suggestions: GearSuggestion[];
  night: boolean;
  titleBlock: ReactNode;
  buy: ReactNode;
  shownName: string | null;
  loading: boolean;
}

// The bike page as five scroll sections (workshop, terrain, components, ecosystem, reviews) with a dot navigator.
export default function BikeSections({ t, lang, level, page, facts, item, images, frameColor, a11y, suggestions, night, titleBlock, buy, shownName, loading }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const current = useSectionNav(SECTIONS, container, [page], 0.45);

  const common = {
    facts, level, lang, t, frameColor, images, reducedMotion: a11y.reduceMotion, suggestions, x3d: item?.x3d, night,
    partReviews: page?.reviews?.part_stats, reviewsTotal: page?.reviews?.considered || 0,
  };

  return (
    <div ref={container}>
      <DotNav t={t} sections={SECTIONS} current={current} reduceMotion={a11y.reduceMotion} container={container} />

      <section id="atelier" className="sx sx--hero" aria-label={t("navAtelier")}>
        <LazyViewer t={t}>
          <BikeViewer {...common} mode="atelier" cta={buy}>
            <span className="eyebrow eyebrow--pill">{t("atelierEyebrow")}</span>
            {titleBlock}
          </BikeViewer>
        </LazyViewer>
      </section>

      <section id="terrain" className="sx sx--hero sx--terrain" aria-label={t("navTerrain")}>
        <LazyViewer t={t}>
          <BikeViewer {...common} mode="terrain" />
          <h2 className="sr-only">{t("terrainTitle")}</h2>
        </LazyViewer>
      </section>

      <section id="details" className="sx sx--page" aria-label={t("navDetails")}>
        <SecHead n={3} eyebrow={t("detailsEyebrow")} title={t("detailsTitle")} lead={t("detailsLead")} />
        <LazyViewer t={t}>
          <BikeViewer {...common} mode="details" />
        </LazyViewer>
        {page && (
          <>
            <div className="intro reveal">
              <LevelBadge t={t} lang={lang} level={page.level} description={page.description} fromCache={page.from_cache} personaName={shownName} />
              {page.description && <p className="lead" aria-busy={loading}>{page.description.summary}</p>}
              {page.description?.audio_summary_text && <AudioButton t={t} lang={lang} text={page.description.audio_summary_text} highlight={a11y.audio} />}
            </div>
            <div className="description-col reveal">
              <Description t={t} description={page.description} facts={facts} level={level} easy={a11y.easy} />
              <SourcesPanel t={t} item={item} />
            </div>
          </>
        )}
      </section>

      <section id="ecosysteme" className="sx sx--page" aria-label={t("navEco")}>
        <SecHead n={4} eyebrow={t("ecoEyebrow")} title={t("ecoTitle")} lead={t("ecoLead")} />
        <div className="reveal"><Ecosystem t={t} suggestions={suggestions} /></div>
      </section>

      <section id="avis" className="sx sx--page" aria-label={t("navAvis")}>
        <SecHead n={5} eyebrow={t("diagEyebrow")} title={t("avisTitle")} lead={t("avisLead")} />
        <LazyViewer t={t}>
          <BikeViewer {...common} mode="diagnostic" />
        </LazyViewer>
        {page && <div className="reveal"><Reviews t={t} lang={lang} reviews={page.reviews} easy={a11y.easy} /></div>}
      </section>
    </div>
  );
}
