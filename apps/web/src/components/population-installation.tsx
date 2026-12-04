"use client";

import { useEffect, useMemo, useState } from "react";
import { naturalFrequencies, type NaturalFrequencies } from "@nuit-musee/engine";
import {
  DEFAULT_PREVALENCE,
  FALSE_POSITIVE_RATE,
  POPULATION,
  PREVALENCES,
  SENSITIVITY,
} from "@/content/installation";
import { fr } from "@/i18n/fr";

/*
 * Salle 3: 1 000 fictional visitors take a test. Every number on screen is computed by the
 * engine (naturalFrequencies), never typed by hand. The dot grid is a visual extra; the data
 * table under it carries the same information for screen readers and for everyone.
 */

const percent = (value: number) =>
  new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 0 }).format(value);

export interface InstallationResult extends NaturalFrequencies {
  prevalence: number;
}

export function PopulationInstallation({ onResult }: { onResult?: (result: InstallationResult) => void }) {
  const [prevalence, setPrevalence] = useState<number>(DEFAULT_PREVALENCE);

  const result = useMemo(
    () =>
      naturalFrequencies({
        population: POPULATION,
        prevalence,
        sensitivity: SENSITIVITY,
        falsePositiveRate: FALSE_POSITIVE_RATE,
      }),
    [prevalence],
  );

  // Lets the 3D wall of the Chiffres wing follow the choice made here.
  useEffect(() => {
    onResult?.({ ...result, prevalence });
  }, [onResult, prevalence, result]);

  // Dots ordered: true positives, false negatives, false positives, true negatives.
  const dots = useMemo(() => {
    const list: string[] = [];
    for (let i = 0; i < result.tp; i++) list.push("dot dot-tp");
    for (let i = 0; i < result.fn; i++) list.push("dot dot-fn");
    for (let i = 0; i < result.fp; i++) list.push("dot dot-fp");
    for (let i = 0; i < result.tn; i++) list.push("dot");
    return list;
  }, [result]);

  return (
    <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
      <div>
        <fieldset>
          <legend className="font-display text-xl font-bold">
            {fr.population.prevalence}
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {PREVALENCES.map((value) => (
              <label
                key={value}
                className={`pill min-h-11 cursor-pointer px-4 text-base has-[:checked]:border-[var(--accent)] has-[:checked]:bg-[var(--accent)] has-[:checked]:text-[var(--bg)] has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-[var(--focus)]`}
              >
                <input
                  type="radio"
                  name="prevalence"
                  value={value}
                  checked={prevalence === value}
                  onChange={() => setPrevalence(value)}
                  className="sr-only"
                />
                {percent(value)}
              </label>
            ))}
          </div>
        </fieldset>

        <div aria-hidden="true" className="dot-grid mt-6 rounded-lg border border-[var(--line)] p-3">
          {dots.map((className, i) => (
            <span key={i} className={className} />
          ))}
        </div>

        <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2" aria-label={fr.population.legendTitle}>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="dot dot-tp inline-block w-3" /> {fr.population.tp}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="dot dot-fp inline-block w-3" /> {fr.population.fp}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="dot dot-fn inline-block w-3" /> {fr.population.fn}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="dot inline-block w-3" /> {fr.population.tn}
          </li>
        </ul>
      </div>

      <div className="flex flex-col gap-6">
        <p className="text-2xl font-bold leading-snug sm:text-3xl" aria-live="polite">
          {fr.population.verdict(result.tp, result.positives, percent(result.ppv))}
        </p>
        <table className="w-full border-collapse text-left">
          <caption className="mono mb-2 text-left text-sm text-[var(--ink-muted)]">{fr.population.tableCaption}</caption>
          <thead>
            <tr className="border-b border-[var(--line)]">
              <td />
              <th scope="col" className="py-2 pr-3">
                {fr.population.sick}
              </th>
              <th scope="col" className="py-2 pr-3">
                {fr.population.healthy}
              </th>
              <th scope="col" className="py-2">
                {fr.population.total}
              </th>
            </tr>
          </thead>
          <tbody className="mono">
            <tr className="border-b border-[var(--line)]">
              <th scope="row" className="py-2 pr-3 font-sans">
                {fr.population.positive}
              </th>
              <td className="py-2 pr-3">{result.tp}</td>
              <td className="py-2 pr-3">{result.fp}</td>
              <td className="py-2">{result.positives}</td>
            </tr>
            <tr className="border-b border-[var(--line)]">
              <th scope="row" className="py-2 pr-3 font-sans">
                {fr.population.negative}
              </th>
              <td className="py-2 pr-3">{result.fn}</td>
              <td className="py-2 pr-3">{result.tn}</td>
              <td className="py-2">{result.fn + result.tn}</td>
            </tr>
            <tr>
              <th scope="row" className="py-2 pr-3 font-sans">
                {fr.population.total}
              </th>
              <td className="py-2 pr-3">{result.sick}</td>
              <td className="py-2 pr-3">{result.healthy}</td>
              <td className="py-2">{POPULATION}</td>
            </tr>
          </tbody>
        </table>
        <p className="text-[var(--ink-muted)]">{fr.population.lesson}</p>
      </div>
    </div>
  );
}
