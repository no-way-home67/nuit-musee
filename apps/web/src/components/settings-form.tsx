"use client";

import type { ReactNode } from "react";
import { fr } from "@/i18n/fr";
import { resetProgress, updateSettings, useMuseum, type Settings } from "@/store/museum-store";
import { announce } from "./announcer";

/** Every setting is a native control (switch or radio group), saved as soon as it changes. */
export function SettingsForm() {
  const { settings } = useMuseum();

  const change = (patch: Partial<Settings>) => {
    updateSettings(patch);
    announce(fr.settings.saved);
  };

  return (
    <div className="mt-10 space-y-6">
      <Card>
        <label className="flex cursor-pointer items-start justify-between gap-6">
          <span>
            <span className="font-display block text-2xl font-bold">{fr.settings.calm}</span>
            <span className="mt-1 block text-[var(--ink-muted)]">{fr.settings.calmHelp}</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={settings.calm}
            onChange={(event) => change({ calm: event.target.checked })}
            className="mt-2 h-7 w-7 shrink-0 accent-[var(--accent)]"
          />
        </label>
      </Card>

      <Card>
        <RadioGroup
          legend={fr.settings.motion}
          name="motion"
          value={settings.motion}
          options={[
            { value: "system", label: fr.settings.motionSystem },
            { value: "reduce", label: fr.settings.motionReduce },
            { value: "full", label: fr.settings.motionFull },
          ]}
          onChange={(motion) => change({ motion: motion as Settings["motion"] })}
        />
      </Card>

      <Card>
        <RadioGroup
          legend={fr.settings.text}
          name="text"
          value={settings.textSize}
          options={[
            { value: "normal", label: fr.settings.textNormal },
            { value: "large", label: fr.settings.textLarge },
          ]}
          onChange={(textSize) => change({ textSize: textSize as Settings["textSize"] })}
        />
      </Card>

      <Card>
        <RadioGroup
          legend={fr.settings.theme}
          name="theme"
          value={settings.theme}
          options={[
            { value: "night", label: fr.settings.themeNight },
            { value: "day", label: fr.settings.themeDay },
          ]}
          onChange={(theme) => change({ theme: theme as Settings["theme"] })}
        />
      </Card>

      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => {
          if (window.confirm(fr.settings.resetConfirm)) {
            resetProgress();
            announce(fr.settings.resetDone);
          }
        }}
      >
        {fr.settings.reset}
      </button>
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-raised)] p-6">{children}</div>;
}

function RadioGroup({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="font-display text-2xl font-bold">{legend}</legend>
      <div className="mt-4 flex flex-wrap gap-3">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-full border border-[var(--line)] px-4 py-2 has-[:checked]:border-[var(--accent)] has-[:checked]:font-semibold"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="h-5 w-5 accent-[var(--accent)]"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
