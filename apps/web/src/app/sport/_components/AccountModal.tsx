"use client";

// Replaces the source's register / login dialog: the visitor picks a demo profile or creates a local
// profile (level, sport, goals, accessibility). There is no password field on purpose: the profile only
// tunes the page and stays in this browser, so there is nothing to protect with a password.
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ExperienceLevel, Lang } from "../_lib/types";
import type { T } from "./i18n";
import { DEMO_PROFILES, GOALS, GOAL_LABELS, PERSONAS, type A11yPrefs, type Profile } from "./personas";
import { newId } from "./storage";

interface Props {
  t: T;
  lang: Lang;
  profiles: Profile[];
  activeId: string | null;
  onClose: () => void;
  onCreate: (profile: Profile) => void;
  onChooseLocal: (id: string) => void;
  onChooseDemo: (id: string | null) => void;
}

export default function AccountModal({ t, lang, profiles, activeId, onClose, onCreate, onChooseLocal, onChooseDemo }: Props) {
  const [mode, setMode] = useState<"choose" | "create">(profiles.length ? "choose" : "create");
  const [form, setForm] = useState({
    display_name: "",
    experience_level: "" as ExperienceLevel | "",
    sport: "cycling",
    goals: [] as string[],
    simplified_reading: false,
    audio_descriptions: false,
    text_scale: "default" as A11yPrefs["text_scale"],
  });
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDivElement>(null);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    dialog.current?.querySelector<HTMLElement>("input, button.btn")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, onClose]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = form.display_name.trim();
    if (!name) {
      setError(t("displayName"));
      return;
    }
    onCreate({
      id: newId("local"),
      display_name: name.slice(0, 40),
      preferred_language: lang,
      experience_level: form.experience_level || null,
      sport: form.sport || null,
      goals: form.goals,
      interests: form.sport ? [form.sport] : [],
      accessibility: { simplified_reading: form.simplified_reading, audio_descriptions: form.audio_descriptions, text_scale: form.text_scale },
    });
  };

  return (
    <div className="modal" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal__box" role="dialog" aria-modal="true" aria-labelledby="account-title" ref={dialog}>
        <div className="modal__head">
          <h2 id="account-title">{mode === "choose" ? t("chooseProfile") : t("createProfile")}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t("close")}>×</button>
        </div>
        <div className="segmented segmented--full" role="tablist">
          <button type="button" role="tab" aria-selected={mode === "choose"} className={`seg${mode === "choose" ? " seg--on" : ""}`} onClick={() => setMode("choose")}>{t("chooseProfile")}</button>
          <button type="button" role="tab" aria-selected={mode === "create"} className={`seg${mode === "create" ? " seg--on" : ""}`} onClick={() => setMode("create")}>{t("createProfile")}</button>
        </div>

        {mode === "choose" ? (
          <div className="form">
            <h3 className="small-title">{t("myProfiles")}</h3>
            {profiles.length === 0 ? (
              <p className="muted">{t("noProfiles")}</p>
            ) : (
              <ul className="cart-lines">
                {profiles.map((p) => (
                  <li key={p.id} className="cart-line cart-line--order">
                    <div>
                      <p className="cart-line__name">{p.display_name}</p>
                      <p className="small muted">{levelText(t, p.experience_level)}{p.sport ? ` · ${p.sport}` : ""}</p>
                    </div>
                    <button type="button" className="btn" aria-pressed={activeId === p.id} onClick={() => onChooseLocal(p.id)}>
                      {activeId === p.id ? t("profileActive") : t("useProfile")}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <h3 className="small-title">{t("demoProfiles")}</h3>
            <ul className="cart-lines">
              {PERSONAS.map((p) => {
                const on = (activeId ?? null) === p.id || (!activeId && p.id === null);
                return (
                  <li key={p.id ?? "anon"} className="cart-line cart-line--order">
                    <div>
                      <p className="cart-line__name">{p.name}</p>
                      <p className="small muted">{lang === "en" ? p.detailEn : p.detailFr}</p>
                    </div>
                    <button type="button" className="btn" aria-pressed={on} onClick={() => onChooseDemo(p.id && DEMO_PROFILES[p.id] ? p.id : null)}>
                      {on ? t("profileActive") : t("useProfile")}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="small muted">{t("profileLocalNote")}</p>
          </div>
        ) : (
          <form className="form" onSubmit={submit}>
            <label className="input">
              <span>{t("displayName")}</span>
              <input required maxLength={40} autoComplete="nickname" value={form.display_name} onChange={(e) => set("display_name", e.target.value)} />
            </label>
            <div className="form__row">
              <label className="input">
                <span>{t("yourLevel")}</span>
                <select value={form.experience_level} onChange={(e) => set("experience_level", e.target.value as ExperienceLevel | "")}>
                  <option value="">{t("levelUnknown")}</option>
                  <option value="beginner">{t("levelBeginner")}</option>
                  <option value="intermediate">{t("levelInter")}</option>
                  <option value="expert">{t("levelExpert")}</option>
                </select>
              </label>
              <label className="input">
                <span>{t("mainSport")}</span>
                <select value={form.sport} onChange={(e) => set("sport", e.target.value)}>
                  <option value="cycling">{t("sportCycling")}</option>
                  <option value="tennis">{t("sportTennis")}</option>
                  <option value="running">{t("sportRunning")}</option>
                  <option value="hiking">{t("sportHiking")}</option>
                </select>
              </label>
            </div>
            <fieldset className="checks">
              <legend>{t("yourGoals")}</legend>
              {GOALS.map((g) => (
                <label key={g} className="check">
                  <input type="checkbox" checked={form.goals.includes(g)} onChange={(e) => set("goals", e.target.checked ? [...form.goals, g] : form.goals.filter((x) => x !== g))} />
                  {GOAL_LABELS[lang][g]}
                </label>
              ))}
            </fieldset>
            <fieldset className="checks">
              <legend>{t("accessibility")}</legend>
              <label className="check">
                <input type="checkbox" checked={form.simplified_reading} onChange={(e) => set("simplified_reading", e.target.checked)} />
                {t("easyRead")}
              </label>
              <label className="check">
                <input type="checkbox" checked={form.audio_descriptions} onChange={(e) => set("audio_descriptions", e.target.checked)} />
                {t("listen")}
              </label>
              <label className="check">
                {t("textSize")}
                <select value={form.text_scale} onChange={(e) => set("text_scale", e.target.value as A11yPrefs["text_scale"])}>
                  <option value="default">{t("sizeDefault")}</option>
                  <option value="large">{t("sizeLarge")}</option>
                  <option value="extra_large">{t("sizeXL")}</option>
                </select>
              </label>
            </fieldset>
            <p className="small muted">{t("privacyNote")}</p>
            <p className="small muted">{t("profileLocalNote")}</p>
            {error && <p className="form__error" role="alert">{error}</p>}
            <button type="submit" className="btn btn--primary">{t("createProfile")}</button>
          </form>
        )}
      </div>
    </div>
  );
}

const LEVELS: Record<string, string> = { beginner: "levelBeginner", intermediate: "levelInter", expert: "levelExpert" };
export function levelText(t: T, level: string | null): string {
  return level && LEVELS[level] ? t(LEVELS[level]) : t("levelUnknown");
}
