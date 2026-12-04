"use client";

// Shared scroll-section helpers of the bike and product pages (section heads, dot navigator, reveal).
import { useEffect, useState, type RefObject } from "react";
import type { T } from "./i18n";

export function SecHead({ n, eyebrow, title, lead }: { n: number; eyebrow: string; title: string; lead?: string }) {
  return (
    <header className="sec-head reveal">
      <span className="section-eyebrow"><b>0{n}</b> · {eyebrow}</span>
      <h2 className="section-title">{title}</h2>
      {lead ? <p className="sec-head__lead">{lead}</p> : null}
    </header>
  );
}

/** Section dot navigator + reveal-on-scroll, scoped to this page's container. */
export function useSectionNav(sections: [string, string][], container: RefObject<HTMLElement | null>, deps: unknown[], threshold: number) {
  const [current, setCurrent] = useState(sections[0][0]);
  useEffect(() => {
    const root = container.current;
    if (!root || typeof IntersectionObserver === "undefined") {
      root?.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible"));
      return undefined;
    }
    const els = sections.map(([id]) => root.querySelector<HTMLElement>(`#${id}`)).filter((el): el is HTMLElement => el !== null);
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id)), { threshold });
    els.forEach((el) => io.observe(el));
    const reveal = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("visible")), { threshold: 0.12 });
    root.querySelectorAll(".reveal").forEach((el) => reveal.observe(el));
    return () => {
      io.disconnect();
      reveal.disconnect();
    };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return current;
}

export function DotNav({ t, sections, current, reduceMotion, container }: { t: T; sections: [string, string][]; current: string; reduceMotion: boolean; container: RefObject<HTMLElement | null> }) {
  const go = (id: string) => container.current?.querySelector(`#${id}`)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  return (
    <nav className="dots" aria-label={t("dotNav")}>
      {sections.map(([id, key]) => (
        <button key={id} type="button" className={`dots__dot${current === id ? " dots__dot--on" : ""}`} aria-label={t(key)} aria-current={current === id ? "true" : undefined} onClick={() => go(id)}>
          <span className="dots__label">{t(key)}</span>
        </button>
      ))}
    </nav>
  );
}
