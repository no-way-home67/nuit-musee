"use client";

// Cart lines live in the browser (prototype); prices, subtotal and advice always come from the server,
// which re-prices every line from the catalogue.
import { useCallback, useEffect, useState } from "react";
import type { CartAdvice, CartItemRef, Lang, Order, PricedCart, VisitorProfile } from "../_lib/types";
import { checkout, priceCart } from "./api";
import type { T } from "./i18n";
import { money } from "./money";

interface Props {
  t: T;
  lang: Lang;
  items: CartItemRef[];
  setItems: (items: CartItemRef[]) => void;
  visitor: VisitorProfile | null;
  hasProfile: boolean;
  version: number;
  onOrdered: (order: Order) => void;
  onClose: () => void;
}

export default function CartDrawer({ t, lang, items, setItems, visitor, hasProfile, version, onOrdered, onClose }: Props) {
  const [cart, setCart] = useState<PricedCart | null>(null);
  const [advice, setAdvice] = useState<CartAdvice | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const res = await priceCart(items, visitor, lang);
      setCart(res.cart);
      setAdvice(res.advice);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [items, visitor, lang]);

  useEffect(() => {
    refresh();
  }, [refresh, version]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const setQty = (itemId: string, quantity: number) => setItems(items.map((i) => (i.item_id === itemId ? { ...i, quantity } : i)));
  const removeLine = (itemId: string) => setItems(items.filter((i) => i.item_id !== itemId));

  const doCheckout = async () => {
    setBusy(true);
    try {
      const o = await checkout(items);
      setOrder(o);
      onOrdered(o);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const lines = cart?.items ?? [];

  return (
    <div className="drawer-wrap" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div className="modal__head">
          <h2 id="cart-title">{t("cart")}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t("close")}>×</button>
        </div>

        {order ? (
          <div className="order-ok" role="status">
            <p className="order-ok__big">✓ {t("orderDone")}</p>
            <p>
              {t("orderNumber")} <strong>{order.order_number}</strong> · {money(order.total, order.currency)}
            </p>
            <p className="small muted">{t("simulated")}</p>
            {!hasProfile && <p className="small">{t("orderAnonHint")}</p>}
            <button type="button" className="btn" onClick={() => setOrder(null)}>{t("continue")}</button>
          </div>
        ) : items.length === 0 ? (
          <p className="muted">{t("cartEmpty")}</p>
        ) : (
          <>
            <ul className="cart-lines">
              {lines.map((line) => (
                <li key={line.item_id} className="cart-line">
                  <div>
                    <p className="cart-line__name">{line.product_name}</p>
                    <p className="small muted">
                      {t("size")} {line.variant_label} · {money(line.unit_price, line.currency)}
                    </p>
                  </div>
                  <div className="qty" role="group" aria-label={t("quantity")}>
                    <button type="button" className="icon-btn" disabled={busy || line.quantity <= 1} onClick={() => setQty(line.item_id, line.quantity - 1)} aria-label="−">−</button>
                    <span>{line.quantity}</span>
                    <button type="button" className="icon-btn" disabled={busy || line.quantity >= 99} onClick={() => setQty(line.item_id, line.quantity + 1)} aria-label="+">+</button>
                  </div>
                  <strong>{money(line.line_total, line.currency)}</strong>
                  <button type="button" className="link-btn" disabled={busy} onClick={() => removeLine(line.item_id)}>{t("remove")}</button>
                </li>
              ))}
            </ul>
            <div className="cart-total">
              <span>{t("subtotal")}</span>
              <strong>{money(advice?.subtotal ?? cart?.subtotal, cart?.currency)}</strong>
            </div>
          </>
        )}

        {!order && advice && advice.suggestions.length > 0 && items.length > 0 && (
          <section className="ai-box" aria-labelledby="ai-cart-title">
            <p className="sug-eyebrow">{t("sugEyebrow")}</p>
            <h3 id="ai-cart-title">
              <span className="spark" aria-hidden="true">✦</span> {t("aiCartTitle")}
            </h3>
            <p className="ai-box__advice">{advice.advice}</p>
            <p className="small muted">{advice.advice_source === "llm" ? t("writtenByAi") : t("writtenByTemplate")}</p>
            <ul className="sugg-list">
              {advice.suggestions.map((s) => (
                <li key={s.id} className={`sugg sugg--${s.priority}`}>
                  <span className={`prio prio--${s.priority}`}>{t(`prio_${s.priority}`)}</span>
                  <strong>{s.title}</strong>
                  <span className="small">{s.reason}</span>
                  {s.grounded_on?.length ? <span className="small muted">{t("groundedOn")} : {s.grounded_on[0]}</span> : null}
                </li>
              ))}
            </ul>
            <p className="small muted">{t("suggestionNote")}</p>
          </section>
        )}

        {error && <p className="form__error" role="alert">{error}</p>}
        {!order && items.length > 0 && (
          <button type="button" className="btn btn--primary" disabled={busy} onClick={doCheckout}>
            {t("checkout")}
          </button>
        )}
      </aside>
    </div>
  );
}
