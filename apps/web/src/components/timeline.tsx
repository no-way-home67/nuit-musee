import Link from "next/link";
import { FIRST_YEAR, LAST_YEAR, PRESENT_YEAR, ROOMS, TIMELINE } from "@/content/museum";
import { fr } from "@/i18n/fr";

const SPAN = LAST_YEAR - FIRST_YEAR;
const position = (year: number) => `${((year - FIRST_YEAR) / SPAN) * 100}%`;
const TICKS = [2006, 2011, 2016, 2021, 2026, 2031, 2036, 2041, 2046];

/**
 * La frise 2006–2046. The ruler is a visual extra (hidden from assistive tech); the ordered list
 * carries every exhibit with its year and nature as text. `withTable` adds the full data table.
 */
export function Timeline({ withTable = false }: { withTable?: boolean }) {
  return (
    <div>
      <div aria-hidden="true" className="relative mx-2 mb-14 mt-10 hidden h-28 md:block">
        <div className="absolute inset-x-0 top-1/2 h-px bg-[var(--line)]" />
        <div
          className="absolute top-1/2 h-[3px] -translate-y-1/2 bg-[var(--accent)]"
          style={{ left: 0, width: position(PRESENT_YEAR) }}
        />
        <div
          className="absolute top-1/2 h-[3px] -translate-y-1/2 border-t-[3px] border-dashed border-[var(--future)]"
          style={{ left: position(PRESENT_YEAR), right: 0 }}
        />
        {TICKS.map((year) => (
          <span
            key={year}
            className="mono absolute top-[calc(50%+14px)] -translate-x-1/2 text-xs text-[var(--ink-muted)]"
            style={{ left: position(year) }}
          >
            {year}
          </span>
        ))}
        <span
          className="mono absolute -top-1 -translate-x-1/2 rounded-full bg-[var(--ink)] px-3 py-1 text-xs font-semibold text-[var(--bg)]"
          style={{ left: position(PRESENT_YEAR) }}
        >
          {fr.timeline.today}
        </span>
        {TIMELINE.map((exhibit) => (
          <span
            key={exhibit.id}
            className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rotate-45 ${
              exhibit.realness === "real" ? "bg-[var(--accent)]" : "border-2 border-[var(--future)] bg-[var(--bg)]"
            }`}
            style={{ left: position(exhibit.year) }}
          />
        ))}
      </div>

      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TIMELINE.map((exhibit) => {
          const real = exhibit.realness === "real";
          return (
            <li
              key={exhibit.id}
              className={`reveal rounded-lg border-2 p-4 ${
                real ? "border-[var(--accent)]" : "border-dashed border-[var(--future)]"
              }`}
            >
              <p className="mono text-sm">
                <strong className="text-2xl">{exhibit.year}</strong>{" "}
                <span className={real ? "text-[var(--accent)]" : "text-[var(--future)]"}>
                  {real ? `◆ ${fr.timeline.pastSide}` : `◇ ${fr.exhibit.fictionLabel}`}
                </span>
              </p>
              <Link href={`/lesson/${exhibit.id}`} className="mt-2 block font-display text-lg font-bold underline-offset-4 hover:underline">
                {exhibit.title}
              </Link>
            </li>
          );
        })}
      </ol>

      {withTable && (
        <table className="mt-12 w-full border-collapse text-left">
          <caption className="mono mb-3 text-left text-sm text-[var(--ink-muted)]">{fr.timeline.tableCaption}</caption>
          <thead>
            <tr className="border-b border-[var(--line)]">
              <th scope="col" className="py-2 pr-4">{fr.timeline.year}</th>
              <th scope="col" className="py-2 pr-4">{fr.timeline.work}</th>
              <th scope="col" className="py-2 pr-4">{fr.timeline.nature}</th>
              <th scope="col" className="py-2">{fr.timeline.room}</th>
            </tr>
          </thead>
          <tbody>
            {TIMELINE.map((exhibit) => (
              <tr key={exhibit.id} className="border-b border-[var(--line)]">
                <td className="mono py-2 pr-4">{exhibit.year}</td>
                <th scope="row" className="py-2 pr-4 font-normal">
                  <Link href={`/lesson/${exhibit.id}`} className="underline underline-offset-4">
                    {exhibit.title}
                  </Link>
                </th>
                <td className="py-2 pr-4">
                  {exhibit.realness === "real" ? fr.timeline.pastSide : fr.exhibit.fictionLabel}
                </td>
                <td className="py-2">{ROOMS.find((room) => room.id === exhibit.roomId)?.title}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
