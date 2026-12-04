"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { CatalogueItem } from "../_lib/types";
import BikeSilhouette from "./BikeSilhouette";
import SockSilhouette from "./SockSilhouette";
import { money } from "./money";
import { useSport } from "./SportShell";

type Filter = [string, string, (p: CatalogueItem) => boolean];
const FILTERS: Filter[] = [
  ["all", "allTypes", () => true],
  ["gravel", "typeGravel", (p) => p.product_subtype === "gravel"],
  ["road", "typeRoad", (p) => p.product_subtype === "road"],
  ["mtb", "typeMtb", (p) => p.product_subtype === "mountain"],
  ["city", "typeCity", (p) => p.product_subtype === "city"],
  ["trekking", "typeTrekking", (p) => p.product_subtype === "trekking"],
  ["socks", "typeSocks", (p) => p.product_type === "socks"],
];

// Catalogue page: every product, filters by type, sort by price or name.
export default function Catalogue({ items }: { items: CatalogueItem[] }) {
  const { t, setPageTitle } = useSport();
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("price");
  useEffect(() => setPageTitle(null), [setPageTitle]);
  const shown = useMemo(() => {
    const test = (FILTERS.find((f) => f[0] === filter) ?? FILTERS[0])[2];
    return items
      .filter(test)
      .sort((a, b) => (sort === "price" ? (a.price ?? 1e9) - (b.price ?? 1e9) : String(a.name).localeCompare(String(b.name))));
  }, [items, filter, sort]);
  const count = (f: Filter) => items.filter(f[2]).length;

  return (
    <div id="sport-main" className="main" tabIndex={-1}>
      <section className="catalogue" aria-labelledby="cat-title">
        <div className="catalogue__head">
          <h1 id="cat-title" className="title">{t("catalogue")}</h1>
          <label className="field field--inline">
            <span className="field__label" aria-hidden="true">↕</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={`${t("sortPrice")} / ${t("sortName")}`}>
              <option value="price">{t("sortPrice")}</option>
              <option value="name">{t("sortName")}</option>
            </select>
          </label>
        </div>
        <div className="chips" role="group" aria-label={t("catalogue")}>
          {FILTERS.filter((f) => f[0] === "all" || count(f) > 0).map((f) => (
            <button key={f[0]} type="button" className={`chip${filter === f[0] ? " chip--on" : ""}`} aria-pressed={filter === f[0]} onClick={() => setFilter(f[0])}>
              {t(f[1])} <span className="chip__n">{count(f)}</span>
            </button>
          ))}
        </div>
        <ul className="cards-grid">
          {shown.map((p) => (
            <li key={p.id}>
              <Link className="pcard" href={`/sport/${p.id}`} aria-label={`${t("seeProduct")} : ${p.name}`}>
                <div className="pcard__visual">
                  {p.product_type === "bike" ? (
                    <BikeSilhouette kind={p.x3d?.step_through && p.x3d?.kind === "trekking" ? "trekking_step" : p.x3d?.kind || "gravel"} color={p.colors[0]?.hex || "#888"} title={p.name} />
                  ) : p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- catalogue photo hosted by Decathlon
                    <img src={p.image} alt="" loading="lazy" />
                  ) : (
                    <SockSilhouette color={p.colors[0]?.hex || "#888"} title={p.name} />
                  )}
                </div>
                <div className="pcard__body">
                  <span className="eyebrow">{p.brand} · {p.nature}</span>
                  <span className="pcard__name">{p.name}</span>
                  <span className="pcard__row">
                    <strong>{money(p.price, p.currency)}</strong>
                    {p.rating ? (
                      <span className="small">
                        ★ {Number(p.rating).toFixed(1)} <span className="muted">({p.rating_count})</span>
                      </span>
                    ) : null}
                  </span>
                  <span className="swatches" aria-label={`${t("colour")} : ${p.colors.map((c) => c.label).join(", ")}`}>
                    {p.colors.slice(0, 5).map((c) => (
                      <span key={c.label} className="swatch" style={{ background: c.hex || "#ccc" }} title={c.label} />
                    ))}
                    <span className="small muted">{p.colors.map((c) => c.label).join(", ")}</span>
                  </span>
                  <span className={`badge-src${p.challenge_file ? "" : " badge-src--web"}`}>{p.challenge_file ? t("challengeData") : t("webData")}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
