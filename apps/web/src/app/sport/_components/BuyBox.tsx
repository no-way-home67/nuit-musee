"use client";

import { useEffect, useState } from "react";
import type { LeanProduct, ReviewSelection } from "../_lib/types";
import Icon from "./Icon";
import type { T } from "./i18n";
import { money } from "./money";
import { useSport } from "./SportShell";

export default function BuyBox({ t, product, reviews }: { t: T; product: LeanProduct; reviews?: ReviewSelection | null }) {
  const { addToCart } = useSport();
  const variants = product.variants;
  const [variantId, setVariantId] = useState(() => (variants.find((v) => v.sku_available && v.available_online) ?? variants[0])?.variant_id ?? "");
  const [status, setStatus] = useState<"busy" | "ok" | "error" | null>(null);

  useEffect(() => {
    setVariantId((variants.find((v) => v.sku_available && v.available_online) ?? variants[0])?.variant_id ?? "");
    setStatus(null);
  }, [variants]);

  const variant = variants.find((v) => v.variant_id === variantId);
  const canBuy = Boolean(variant && variant.sku_available && variant.available_online && variant.sellable_online);
  const avg = reviews?.product_rating_average ?? product.reviews?.notation;
  const count = reviews?.product_rating_count ?? product.reviews?.count;

  const buy = async () => {
    setStatus("busy");
    try {
      await addToCart(product.id, variantId);
      setStatus("ok");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="buy">
      <div className="buy__row">
        <span className="price">{money(variant?.price ?? product.price, variant?.currency ?? product.currency)}</span>
        {avg ? (
          <span className="rating" aria-label={`${t("rating")} ${avg} / 5 (${count})`}>
            <Icon name="star" size={15} className="icon--star" /> {Number(avg).toFixed(2)} <span className="muted">({count})</span>
          </span>
        ) : null}
      </div>
      <label className="field field--inline">
        <span className="field__label">{t("size")}</span>
        <select value={variantId} onChange={(e) => { setVariantId(e.target.value); setStatus(null); }}>
          {variants.map((v) => {
            const ok = v.sku_available && v.available_online;
            return (
              <option key={v.variant_id} value={v.variant_id}>
                {v.size || v.label}{ok ? "" : ` (${t("unavailable")})`}
              </option>
            );
          })}
        </select>
      </label>
      <button type="button" className="btn btn--primary" disabled={!canBuy || status === "busy"} onClick={buy}>
        <Icon name="cart" /> {t("addToCart")}
      </button>
      <ul className="trust" aria-label={t("trustTitle")}>
        <li><Icon name="shield" /> {t("trustDemo")}</li>
        <li><Icon name="link" /> {t("trustSources")}</li>
      </ul>
      <p className="small" role="status" aria-live="polite">
        {status === "ok" ? `✓ ${t("added")}` : status === "error" ? t("cartError") : ""}
      </p>
    </div>
  );
}
