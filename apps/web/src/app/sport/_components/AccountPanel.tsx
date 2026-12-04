"use client";

import { useEffect, useState } from "react";
import type { ExperienceLevel, Order } from "../_lib/types";
import type { T } from "./i18n";
import { levelText } from "./AccountModal";
import { money } from "./money";
import { GOAL_LABELS, type Profile } from "./personas";
import { ordersKey } from "./SportShell";
import { load } from "./storage";

interface Props {
  t: T;
  user: Profile;
  onUpdate: (patch: Partial<Profile>) => void;
  onLeave: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export default function AccountPanel({ t, user, onUpdate, onLeave, onDelete, onClose }: Props) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  useEffect(() => {
    setOrders(load<Order[]>(ordersKey(user.id), []));
  }, [user.id]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const goals = user.goals.map((g) => GOAL_LABELS[user.preferred_language]?.[g] ?? g);

  return (
    <div className="drawer-wrap" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="acc-title">
        <div className="modal__head">
          <h2 id="acc-title">{t("myProfile")}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t("close")}>×</button>
        </div>
        <p className="acc-name">{user.display_name}</p>
        <p className="small muted">
          {t("yourLevel")} : {levelText(t, user.experience_level)}
          {user.sport ? ` · ${user.sport}` : ""}
          {` · ${goals.length ? goals.join(", ") : t("noGoals")}`}
        </p>
        {/* Changing the level re-adapts the page immediately. */}
        <label className="input">
          <span>{t("yourLevel")}</span>
          <select value={user.experience_level ?? ""} onChange={(e) => onUpdate({ experience_level: (e.target.value || null) as ExperienceLevel | null })}>
            <option value="">{t("levelUnknown")}</option>
            <option value="beginner">{t("levelBeginner")}</option>
            <option value="intermediate">{t("levelInter")}</option>
            <option value="expert">{t("levelExpert")}</option>
          </select>
        </label>
        <h3 className="small-title">{t("myOrders")}</h3>
        {!orders ? (
          <p className="muted">{t("loading")}</p>
        ) : orders.length === 0 ? (
          <p className="muted">{t("noOrders")}</p>
        ) : (
          <ul className="cart-lines">
            {orders.map((o) => (
              <li key={o.id} className="cart-line cart-line--order">
                <div>
                  <p className="cart-line__name">{o.order_number}</p>
                  <p className="small muted">
                    {new Date(o.created_at).toLocaleDateString()} · {o.items.map((i) => `${i.quantity}× ${i.product_name}`).join(", ")}
                  </p>
                </div>
                <strong>{money(o.total, o.currency)}</strong>
              </li>
            ))}
          </ul>
        )}
        <p className="small muted">{t("profileLocalNote")}</p>
        <button type="button" className="btn" onClick={onLeave}>{t("leaveProfile")}</button>
        <button type="button" className="link-btn" onClick={onDelete}>{t("deleteProfile")}</button>
      </aside>
    </div>
  );
}
