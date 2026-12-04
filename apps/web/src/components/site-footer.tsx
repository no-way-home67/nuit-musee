import { fr } from "@/i18n/fr";
import { MuseumIcon } from "./icons";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t-2 border-[var(--line)] bg-[var(--bg-sunken)]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.3fr_1fr]">
        <div className="flex items-start gap-5">
          <MuseumIcon className="h-auto w-24 shrink-0" />
          <div>
            <p className="extruded text-4xl">{fr.brand}</p>
            <p className="mt-3 text-lg font-semibold">{fr.museumName}</p>
            <p className="mt-1 text-[var(--ink-muted)]">{fr.tagline}</p>
          </div>
        </div>
        <ul className="flex flex-col gap-3 text-sm">
          <li className="flex gap-2">
            <span aria-hidden="true">⚕</span>
            {fr.footer.disclaimer}
          </li>
          <li className="flex gap-2">
            <span aria-hidden="true">◇</span>
            {fr.footer.fiction}
          </li>
          <li className="flex gap-2">
            <span aria-hidden="true">⌨</span>
            {fr.footer.a11y}
          </li>
          <li className="flex gap-2">
            <span aria-hidden="true">●</span>
            {fr.wallet.fakeMoney}
          </li>
          <li className="mt-2 text-[var(--ink-muted)]">{fr.footer.credits}</li>
        </ul>
      </div>
    </footer>
  );
}
