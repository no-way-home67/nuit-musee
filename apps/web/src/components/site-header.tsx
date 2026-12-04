"use client";

import Link from "next/link";
import { fr } from "@/i18n/fr";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { updateSettings, useMuseum } from "@/store/museum-store";
import { CoinIcon } from "./icons";

export function SiteHeader() {
  const { pot, settings } = useMuseum();
  const reduced = useReducedMotion();
  const navLink = "inline-flex min-h-11 items-center rounded-lg px-3 font-semibold hover:bg-[var(--bg-raised)]";

  return (
    <header className="sticky top-0 z-40 border-b-2 border-[var(--line)] bg-[var(--bg)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label={fr.nav.home}>
          <CoinIcon className="h-8 w-8" />
          <span className="font-display text-2xl text-[var(--ink)]">{fr.brand}</span>
        </Link>

        <nav aria-label={fr.nav.label} className="order-3 w-full sm:order-none sm:w-auto">
          <ul className="flex flex-wrap gap-1 text-sm">
            <li>
              <Link className={navLink} href="/">
                {fr.nav.visit}
              </Link>
            </li>
            <li>
              <Link className={navLink} href="/#plan-texte">
                {fr.nav.textPlan}
              </Link>
            </li>
            <li>
              <Link className={navLink} href="/timeline">
                {fr.nav.timeline}
              </Link>
            </li>
            <li>
              <Link className={navLink} href="/settings">
                {fr.nav.settings}
              </Link>
            </li>
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            className="pill min-h-11 cursor-pointer hover:border-[var(--ink-muted)]"
            aria-pressed={!reduced}
            onClick={() => updateSettings({ motion: reduced ? "full" : "reduce" })}
          >
            <span aria-hidden="true">{reduced ? "▶" : "❚❚"}</span>
            <span className="hidden md:inline">{reduced ? fr.motionToggle.off : fr.motionToggle.on}</span>
            <span className="sr-only md:hidden">{reduced ? fr.motionToggle.off : fr.motionToggle.on}</span>
          </button>
          {!settings.calm && (
            <p className="pill min-h-11" title={fr.wallet.fakeMoney}>
              <CoinIcon className="h-5 w-5" />
              <span>
                <strong>{pot.wallet.bank}</strong>
                {pot.wallet.pot > 0 && <> · {fr.wallet.pot} <strong>{pot.wallet.pot}</strong></>}
                <span className="sr-only">
                  {" "}
                  {fr.wallet.chips} en banque. {fr.wallet.fakeMoney}
                </span>
              </span>
            </p>
          )}
          <Link href="/" className="btn btn-accent hidden min-h-11 px-4 py-2 sm:inline-flex">
            {fr.galerie.intro.enter}
          </Link>
        </div>
      </div>
    </header>
  );
}
