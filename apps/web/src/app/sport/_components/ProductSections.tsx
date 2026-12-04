"use client";

import { useRef, type ReactNode } from "react";
import type { CatalogueItem, GearSuggestion, Lang, LeanFacts, Level, ProductPage } from "../_lib/types";
import AudioButton from "./AudioButton";
import { DotNav, SecHead, useSectionNav } from "./Sections";
import Description from "./Description";
import Ecosystem from "./Ecosystem";
import Gallery from "./Gallery";
import LevelBadge from "./LevelBadge";
import Reviews from "./Reviews";
import SockSilhouette from "./SockSilhouette";
import SourcesPanel from "./SourcesPanel";
import type { T } from "./i18n";
import type { A11y } from "./SportShell";

const SECTIONS: [string, string][] = [
  ["atelier", "navProduit"],
  ["details", "navDescription"],
  ["ecosysteme", "navEco"],
  ["avis", "navAvisItem"],
];

interface Props {
  t: T;
  lang: Lang;
  level: Level;
  page: ProductPage | null;
  facts: LeanFacts | null;
  item: CatalogueItem | null;
  images: string[];
  name: string | null;
  color: string;
  a11y: A11y;
  suggestions: GearSuggestion[];
  titleBlock: ReactNode;
  buy: ReactNode;
  shownName: string | null;
  loading: boolean;
}

// Same scroll architecture as the bike page, for products without a 3D model: product, description, ecosystem, reviews.
export default function ProductSections({ t, lang, level, page, facts, item, images, name, color, a11y, suggestions, titleBlock, buy, shownName, loading }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const current = useSectionNav(SECTIONS, container, [page], 0.35);

  return (
    <div ref={container}>
      <DotNav t={t} sections={SECTIONS} current={current} reduceMotion={a11y.reduceMotion} container={container} />

      <section id="atelier" className="sx sx--page sx--product" aria-label={t("navProduit")}>
        <div className="hero hero--std">
          <div className="hero__visual">{images?.length ? <Gallery images={images} name={name} t={t} /> : <div className="sock-hero"><SockSilhouette color={color} title={name} /></div>}</div>
          <div className="hero__info">{titleBlock}</div>
          <aside className="hero__buy">{buy}</aside>
        </div>
      </section>

      <section id="details" className="sx sx--page" aria-label={t("navDescription")}>
        {loading && !page ? <p className="muted">{t("loading")}</p> : null}
        {page && (
          <>
            <SecHead n={2} eyebrow={t("secEyebrow")} title={t("secTitle")} />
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
        <SecHead n={3} eyebrow={t("ecoEyebrow")} title={t("ecoTitle")} lead={t("ecoLeadItem")} />
        <div className="reveal"><Ecosystem t={t} suggestions={suggestions} plain /></div>
      </section>

      <section id="avis" className="sx sx--page" aria-label={t("navAvisItem")}>
        <SecHead n={4} eyebrow={t("navAvisItem")} title={t("navAvisItem")} lead={t("avisLeadItem")} />
        {page && <div className="reveal"><Reviews t={t} lang={lang} reviews={page.reviews} easy={a11y.easy} /></div>}
      </section>
    </div>
  );
}
