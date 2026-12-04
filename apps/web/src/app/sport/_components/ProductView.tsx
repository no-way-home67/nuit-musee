"use client";

// Adaptive product page (port of the product part of smart-web's App.jsx). The server renders the
// anonymous version (accessible level, French); once the visitor's profile and language are read from
// localStorage, the AI page and the gear suggestions are fetched again for that profile.
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { CatalogueItem, GearSuggestion, LeanFacts, LeanProduct, ProductPage } from "../_lib/types";
import { getAiPage, getProductSuggestions } from "./api";
import BikeSections from "./BikeSections";
import BuyBox from "./BuyBox";
import ProductSections from "./ProductSections";
import { useSport } from "./SportShell";

const PREVIEW_COLOURS = [
  { key: "pc_red", hex: "#c62828" }, { key: "pc_orange", hex: "#ef7b1a" }, { key: "pc_yellow", hex: "#f2c200" }, { key: "pc_green", hex: "#2e7d32" },
  { key: "pc_teal", hex: "#1fa3a3" }, { key: "pc_blue", hex: "#1e56c8" }, { key: "pc_purple", hex: "#6a3fa0" }, { key: "pc_pink", hex: "#e0498b" },
  { key: "pc_black", hex: "#1c1c1e" }, { key: "pc_white", hex: "#f2f2f2" },
];
const INITIAL_KEY = "null|fr";

interface Props {
  productId: string;
  product: LeanProduct;
  facts: LeanFacts;
  item: CatalogueItem | null;
  initialPage: ProductPage;
  initialSuggestions: GearSuggestion[];
}

export default function ProductView({ productId, product, facts, item, initialPage, initialSuggestions }: Props) {
  const { t, lang, theme, a11y, ready, visitor, shownName, setPageTitle } = useSport();
  const [colorIdx, setColorIdx] = useState(0);
  const [preview, setPreview] = useState<{ key: string; hex: string } | null>(null);
  const [page, setPage] = useState<ProductPage | null>(initialPage);
  const [suggestions, setSuggestions] = useState<GearSuggestion[]>(initialSuggestions);
  const [dataKey, setDataKey] = useState(INITIAL_KEY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setPageTitle(product.name);
    return () => setPageTitle(null);
  }, [product.name, setPageTitle]);

  // The page depends on the product, the visitor's profile and the language.
  const wantedKey = useMemo(() => `${JSON.stringify(visitor)}|${lang}`, [visitor, lang]);
  useEffect(() => {
    if (!ready || (wantedKey === dataKey && reloadKey === 0)) return undefined;
    let alive = true;
    setLoading(true);
    setError(null);
    Promise.all([getAiPage(productId, visitor, lang), getProductSuggestions(productId, visitor, lang).catch(() => [])])
      .then(([p, s]) => {
        if (!alive) return;
        setPage(p);
        setSuggestions(s);
        setDataKey(wantedKey);
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e : new Error(String(e))))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [ready, productId, wantedKey, reloadKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);
  const level = page?.description?.expertise_level || "amateur";
  const colors = item?.colors || [];
  const isBike = item ? item.product_type === "bike" : productId === "gravel";
  const frameColor = (isBike && preview?.hex) || colors[colorIdx]?.hex || colors[0]?.hex || product.variants[0]?.color_hex || "#DECDBB";

  const titleNode = (
    <>
      <Link className="link-btn back" href="/sport">{t("backToCatalogue")}</Link>
      <p className="eyebrow">{product.brand}</p>
      <h1 className="title">{product.name}</h1>
      {colors.length > 0 && (
        <div className="colour-pick" role="radiogroup" aria-label={t("colour")}>
          {colors.map((c, i) => (
            <button key={c.label} type="button" role="radio" aria-checked={i === colorIdx} aria-label={c.label} className={`swatch swatch--lg${i === colorIdx ? " swatch--on" : ""}`} style={{ background: c.hex || "#ccc" }} title={c.label} onClick={() => { setColorIdx(i); setPreview(null); }} />
          ))}
          <span className="small">
            {t("colour")} : <strong>{isBike && preview ? t(preview.key) : colors[colorIdx]?.label}</strong>
            {isBike && preview ? <span className="muted"> ({t("previewColour")})</span> : item?.color_hex_is_approximation ? <span className="muted"> ({t("approxColour")})</span> : null}
          </span>
          {isBike && (
            <span className="colour-pick__preview" role="radiogroup" aria-label={t("previewColours")}>
              <span className="colour-pick__sep" aria-hidden="true" />
              {PREVIEW_COLOURS.map((c) => (
                <button key={c.key} type="button" role="radio" aria-checked={preview?.key === c.key} aria-label={`${t(c.key)} · ${t("previewColour")}`} className={`swatch swatch--md${preview?.key === c.key ? " swatch--on" : ""}`} style={{ background: c.hex }} title={`${t(c.key)} · ${t("previewColour")}`} onClick={() => setPreview(c)} />
              ))}
            </span>
          )}
        </div>
      )}
    </>
  );
  const buyNode = <BuyBox t={t} product={product} reviews={page?.reviews} />;

  return (
    <div className={`app app--${isBike ? "technical" : "everyday"} lvl-${level}`}>
      <div id="sport-main" className={`main${isBike ? " main--atelier" : ""}`} tabIndex={-1}>
        {error ? (
          <div className="notice notice--error" role="alert">
            <p>{t("apiDown")}</p>
            <p className="small muted">{error.message}</p>
            <button type="button" className="btn" onClick={retry}>{t("retry")}</button>
          </div>
        ) : null}

        {isBike ? (
          <BikeSections
            t={t}
            lang={lang}
            level={level}
            page={page}
            facts={facts}
            item={item}
            images={product.images}
            frameColor={frameColor}
            a11y={a11y}
            suggestions={suggestions}
            night={theme === "dark" && !a11y.contrast}
            titleBlock={titleNode}
            buy={buyNode}
            shownName={shownName}
            loading={loading}
          />
        ) : (
          <ProductSections
            t={t}
            lang={lang}
            level={level}
            page={page}
            facts={facts}
            item={item}
            images={product.images}
            name={product.name}
            color={frameColor}
            a11y={a11y}
            suggestions={suggestions}
            titleBlock={titleNode}
            buy={buyNode}
            shownName={shownName}
            loading={loading}
          />
        )}
      </div>
    </div>
  );
}
