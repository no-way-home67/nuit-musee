import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DraftBadge, FictionLabel, RealnessBadge } from "@/components/badges";
import { ExhibitDiorama } from "@/components/exhibit-diorama";
import { VisitDepthTabs } from "@/components/visit-depth-tabs";
import { EXHIBITS, getExhibit, getRoom, nextExhibit, previousExhibit } from "@/content/museum";
import { fr } from "@/i18n/fr";

export function generateStaticParams() {
  return EXHIBITS.map((exhibit) => ({ id: exhibit.id }));
}

export async function generateMetadata(props: PageProps<"/lesson/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const exhibit = getExhibit(id);
  return { title: exhibit ? exhibit.title : fr.notFound.title };
}

/** Une œuvre: the sculpture, its label card, three visit depths, sources, then La Table. */
export default async function ExhibitPage(props: PageProps<"/lesson/[id]">) {
  const { id } = await props.params;
  const exhibit = getExhibit(id);
  if (!exhibit) notFound();

  const room = getRoom(exhibit.roomId);
  const previous = previousExhibit(exhibit.id);
  const next = nextExhibit(exhibit.id);
  const level = fr.levels[exhibit.level];

  return (
    <article aria-labelledby="titre-oeuvre" className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav aria-label="Fil d'Ariane" className="mono text-sm text-[var(--ink-muted)]">
        <ol className="flex flex-wrap gap-2">
          <li>
            <Link href="/" className="underline underline-offset-4 hover:text-[var(--accent)]">
              {fr.brand}
            </Link>
            <span aria-hidden="true"> /</span>
          </li>
          <li>
            <Link href="/#aile-sante" className="underline underline-offset-4 hover:text-[var(--accent)]">
              {fr.wing.eyebrow}
            </Link>
            <span aria-hidden="true"> /</span>
          </li>
          {room && (
            <li>
              {fr.wing.room} {room.number} · {room.title}
            </li>
          )}
        </ol>
      </nav>

      <div className="mt-8 grid items-start gap-12 lg:grid-cols-[1fr_1.1fr]">
        <ExhibitDiorama exhibit={exhibit} className="aspect-square w-full lg:sticky lg:top-24" />

        <div>
          <p className="eyebrow">
            {level.visit} <span className="casino-only">· {level.stakes}</span>
          </p>
          <h1 id="titre-oeuvre" className="font-display mt-3 text-4xl leading-tight sm:text-6xl">
            {exhibit.title}
          </h1>
          <div className="mt-5 flex flex-wrap gap-2">
            <RealnessBadge exhibit={exhibit} />
            <DraftBadge exhibit={exhibit} />
          </div>
          {exhibit.realness === "imagined" && (
            <div className="mt-5">
              <FictionLabel exhibit={exhibit} />
            </div>
          )}
          {exhibit.reviewStatus === "draft" && (
            <p className="mt-4 text-sm text-[var(--ink-muted)]">{fr.exhibit.draftExplain}</p>
          )}
          <p className="mt-6 font-display text-2xl leading-snug">{exhibit.teaser}</p>

          <section aria-label={fr.exhibit.depths} className="mt-10">
            <VisitDepthTabs visit={exhibit.visit} />
          </section>

          <section aria-labelledby="titre-sources" className="cartel mt-12">
            <h2 id="titre-sources" className="font-display text-2xl font-bold">
              {exhibit.realness === "real" ? fr.exhibit.sources : fr.exhibit.fictionNoteTitle}
            </h2>
            {exhibit.realness === "real" ? (
              <ul className="mt-3 list-disc space-y-2 pl-5">
                {exhibit.sources.map((source) => (
                  <li key={source.label}>
                    {source.url ? (
                      <a href={source.url} rel="noopener noreferrer" target="_blank">
                        {source.label}
                        <span className="sr-only"> (nouvel onglet)</span>
                      </a>
                    ) : (
                      source.label
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <p className="mt-3">{exhibit.fictionNote}</p>
                <p className="mt-3 font-bold">{fr.exhibit.fictionLabel}</p>
              </>
            )}
            <p className="muted mt-4 text-sm">{fr.footer.disclaimer}</p>
          </section>

          <div className="mt-10 rounded-2xl border border-[var(--line)] bg-[var(--bg-raised)] p-6">
            <p className="font-display text-2xl font-bold">
              <span aria-hidden="true" className="casino-only">♠ </span>
              <span className="casino-only">{fr.table.title}</span>
              <span className="calm-only">{fr.table.calmTitle}</span>
            </p>
            <p className="mt-2 text-[var(--ink-muted)]">{fr.table.intro(exhibit.table.length)}</p>
            <Link href={`/table/${exhibit.id}`} className="btn btn-accent mt-5">
              {fr.table.start} <span aria-hidden="true">→</span>
            </Link>
          </div>

          <nav aria-label="Œuvres voisines" className="mt-10 flex flex-wrap justify-between gap-4">
            {previous ? (
              <Link href={`/lesson/${previous.id}`} className="btn btn-ghost">
                <span aria-hidden="true">←</span> {fr.exhibit.previous} : {previous.title}
              </Link>
            ) : (
              <Link href="/#aile-sante" className="btn btn-ghost">
                <span aria-hidden="true">←</span> {fr.exhibit.backToWing}
              </Link>
            )}
            {next && (
              <Link href={`/lesson/${next.id}`} className="btn btn-ghost">
                {fr.exhibit.next} : {next.title} <span aria-hidden="true">→</span>
              </Link>
            )}
          </nav>
        </div>
      </div>
    </article>
  );
}
