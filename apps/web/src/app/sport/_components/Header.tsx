"use client";

import { useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import type { T } from "./i18n";
import type { Lang } from "../_lib/types";
import { PERSONAS, type Profile } from "./personas";

// Decathlon logo given in the challenge data, then a plain text fallback.
const LOGO_SOURCES = ["https://contents.mediadecathlon.com/b101024/k$bccc04b079dfd91ba4b41c8c01d03ee0/picture.jpg"];
function BrandLogo({ label }: { label: string }) {
  const [step, setStep] = useState(0);
  if (step >= LOGO_SOURCES.length) return <span className="logo__text">{label}</span>;
  // eslint-disable-next-line @next/next/no-img-element -- external brand logo with a text fallback on error
  return <img className="logo__img" src={LOGO_SOURCES[step]} alt={label} height={34} onError={() => setStep((s) => s + 1)} />;
}

interface Props {
  t: T;
  lang: Lang;
  setLang: (lang: Lang) => void;
  pageTitle: string | null;
  personaId: string | null;
  setPersonaId: (id: string | null) => void;
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
  user: Profile | null;
  cartCount: number;
  onOpenAccount: () => void;
  onOpenCart: () => void;
}

export default function Header({ t, lang, setLang, pageTitle, personaId, setPersonaId, theme, setTheme, user, cartCount, onOpenAccount, onOpenCart }: Props) {
  return (
    <header className="header">
      <div className="header__row">
        <Link className="logo" href="/sport" aria-label={`${t("brand")} · ${t("catalogue")}`}>
          <BrandLogo label="DECATHLON" />
        </Link>

        <nav className="museum-links" aria-label={t("museumNav")}>
          <Link href="/rooms/sport">{t("museumRoom")}</Link>
          <a href="/monde/">{t("museumWorld")}</a>
        </nav>

        <nav className="tabs" aria-label={t("products")}>
          <Link className={`tab${pageTitle ? "" : " tab--on"}`} href="/sport" aria-current={pageTitle ? undefined : "page"}>
            {t("catalogue")}
          </Link>
          {pageTitle ? (
            <span className="tab tab--on tab--static" aria-current="page">{pageTitle.length > 20 ? `${pageTitle.slice(0, 19)}…` : pageTitle}</span>
          ) : null}
        </nav>

        <div className="header__controls">
          {!user && (
            <label className="field">
              <span className="field__label">{t("demoAccounts")}</span>
              <select value={personaId ?? ""} onChange={(e) => setPersonaId(e.target.value || null)}>
                {PERSONAS.map((p) => (
                  <option key={p.id ?? "anon"} value={p.id ?? ""}>
                    {p.name} — {lang === "en" ? p.detailEn : p.detailFr}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="field">
            <span className="field__label">{t("language")}</span>
            <select value={lang} onChange={(e) => setLang(e.target.value === "en" ? "en" : "fr")}>
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </label>
          <button type="button" className="btn btn--cart" onClick={onOpenCart} aria-label={`${t("cart")} (${cartCount})`}>
            <Icon name="cart" /> {t("cart")}
            {cartCount > 0 && <span className="badge">{cartCount}</span>}
          </button>
          <button type="button" className="btn btn--ghost btn--theme" aria-pressed={theme === "dark"} aria-label={theme === "dark" ? t("themeToLight") : t("themeToDark")} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            <Icon name={theme === "dark" ? "sun" : "moon"} /> <span className="btn__t">{theme === "dark" ? t("themeLight") : t("themeDark")}</span>
          </button>
          <button type="button" className="btn btn--round" title={user ? user.display_name : t("chooseProfile")} aria-label={user ? `${t("myProfile")} : ${user.display_name}` : t("chooseProfile")} onClick={onOpenAccount}>
            <Icon name="user" />
          </button>
        </div>
      </div>
    </header>
  );
}
