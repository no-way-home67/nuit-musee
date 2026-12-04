"use client";

import { useState } from "react";
import Icon from "./Icon";
import type { T } from "./i18n";
import type { A11y } from "./SportShell";

// Accessibility options, placed under the last section (footer) instead of the header.
export default function A11yPanel({ t, a11y, setA11y }: { t: T; a11y: A11y; setA11y: (update: (cur: A11y) => A11y) => void }) {
  const [open, setOpen] = useState(false);
  const set = (patch: Partial<A11y>) => setA11y((cur) => ({ ...cur, ...patch }));
  const sizes: [A11y["scale"], string][] = [["default", t("sizeDefault")], ["large", t("sizeLarge")], ["extra_large", t("sizeXL")]];
  return (
    <div className="a11y-foot">
      <button type="button" className="btn btn--ghost" aria-expanded={open} aria-controls="a11y-panel" onClick={() => setOpen((o) => !o)}>
        <Icon name="access" /> <span className="btn__t">{t("accessibility")}</span>
      </button>
      {open && (
        <div id="a11y-panel" className="a11y-panel" role="region" aria-label={t("accessibility")}>
          <fieldset className="a11y-panel__group">
            <legend>{t("textSize")}</legend>
            {sizes.map(([value, label]) => (
              <label key={value} className="radio">
                <input type="radio" name="scale" value={value} checked={a11y.scale === value} onChange={() => set({ scale: value })} />
                {label}
              </label>
            ))}
          </fieldset>
          <label className="switch"><input type="checkbox" checked={a11y.contrast} onChange={(e) => set({ contrast: e.target.checked })} /><span>{t("contrast")}</span></label>
          <label className="switch"><input type="checkbox" checked={a11y.easy} onChange={(e) => set({ easy: e.target.checked })} /><span>{t("easyRead")}</span></label>
          <label className="switch"><input type="checkbox" checked={a11y.reduceMotion} onChange={(e) => set({ reduceMotion: e.target.checked })} /><span>{t("reduceMotion")}</span></label>
        </div>
      )}
    </div>
  );
}
