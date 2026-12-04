import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FictionLabel, RealnessBadge } from "@/components/badges";
import { TableGame } from "@/components/table-game";
import { EXHIBITS, getExhibit, nextExhibit } from "@/content/museum";
import { fr } from "@/i18n/fr";

export function generateStaticParams() {
  return EXHIBITS.map((exhibit) => ({ id: exhibit.id }));
}

export async function generateMetadata(props: PageProps<"/table/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const exhibit = getExhibit(id);
  return { title: exhibit ? `${fr.table.title} · ${exhibit.title}` : fr.notFound.title };
}

export default async function TablePage(props: PageProps<"/table/[id]">) {
  const { id } = await props.params;
  const exhibit = getExhibit(id);
  if (!exhibit) notFound();
  const next = nextExhibit(exhibit.id);
  const level = fr.levels[exhibit.level];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link href={`/lesson/${exhibit.id}`} className="mono text-sm underline underline-offset-4 hover:text-[var(--accent)]">
        <span aria-hidden="true">← </span>
        {fr.table.backToExhibit} : {exhibit.title}
      </Link>

      <header className="mt-6">
        <p className="eyebrow">
          <span className="casino-only">♠ {fr.table.title}</span>
          <span className="calm-only">{fr.table.calmTitle}</span> · {level.visit}
          <span className="casino-only"> · {level.stakes}</span>
        </p>
        <h1 className="font-display mt-3 text-4xl font-black leading-tight sm:text-5xl">{exhibit.title}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <RealnessBadge exhibit={exhibit} />
          <p className="text-[var(--ink-muted)]">
            <span className="casino-only">{fr.table.intro(exhibit.table.length)}</span>
            <span className="calm-only">{fr.table.calmIntro(exhibit.table.length)}</span>
          </p>
        </div>
        {exhibit.realness === "imagined" && (
          <div className="mt-4">
            <FictionLabel exhibit={exhibit} />
          </div>
        )}
      </header>

      <div className="mt-8">
        <TableGame exhibit={exhibit} next={next ? { id: next.id, title: next.title } : undefined} />
      </div>

      <p className="mt-6 text-sm text-[var(--ink-muted)]">
        {fr.table.disclaimer} {fr.wallet.fakeMoney}
      </p>
    </div>
  );
}
