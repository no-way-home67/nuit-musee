import Link from "next/link";
import { PopulationInstallation } from "@/components/population-installation";
import { TIMELINE } from "@/content/museum";
import { fr } from "@/i18n/fr";
import { WINGS, type WingId } from "./layout";

const G = fr.galerie;

/**
 * The museum in plain text: every wing, what it puts forward, and links to its content. It is the
 * text equivalent of the 3D visit (docs/06): same wings, same works, no WebGL, no mouse needed.
 */
export function TextPlan() {
  return (
    <section id="plan-texte" aria-labelledby="plan-titre" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
      <p className="eyebrow">{G.map.label}</p>
      <h2 id="plan-titre" className="font-display mt-3 text-4xl sm:text-5xl">
        {G.textPlan.title}
      </h2>
      <p className="mt-4 max-w-2xl text-lg text-[var(--ink-muted)]">{G.textPlan.intro}</p>

      <ol className="mt-12 grid gap-6 md:grid-cols-2">
        {WINGS.map((wing) => {
          const info = G.wings[wing.id];
          return (
            <li
              key={wing.id}
              className={`pixel-card flex flex-col p-6 ${wing.id === "chiffres" ? "md:col-span-2" : ""}`}
              style={{ borderTopColor: wing.accent, borderTopWidth: 6 }}
            >
              <p className="eyebrow">{info.kicker}</p>
              <h3 className="font-display mt-1 text-3xl">{info.name}</h3>
              <p className="mt-1 font-semibold text-[var(--eyebrow)]">{info.part}</p>
              <p className="mt-3 text-lg">{info.tagline}</p>
              <p className="mt-2 text-[var(--ink-muted)]">{info.body}</p>
              <ul className="mt-4 space-y-1">
                {info.bullets.map((bullet) => (
                  <li key={bullet} className="flex gap-3">
                    <span aria-hidden="true" className="font-bold text-[var(--success)]">
                      ✓
                    </span>
                    {bullet}
                  </li>
                ))}
              </ul>
              <WingLinks wing={wing.id} />
            </li>
          );
        })}
      </ol>
    </section>
  );
}

const link = "btn btn-ghost min-h-11 px-4 py-2 text-sm";

function WingLinks({ wing }: { wing: WingId }) {
  const real = TIMELINE.filter((exhibit) => exhibit.realness === "real");
  const imagined = TIMELINE.filter((exhibit) => exhibit.realness === "imagined");

  switch (wing) {
    case "sante":
      return (
        <div className="mt-5">
          <ul className="flex flex-wrap gap-2">
            {real.map((exhibit) => (
              <li key={exhibit.id}>
                <Link href={`/lesson/${exhibit.id}`} className={link}>
                  {exhibit.year} · {exhibit.title}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/visite" className={`${link} mt-3`}>
            {G.panel.medicalWing3d}
          </Link>
        </div>
      );
    case "table":
      return (
        <div className="mt-5">
          <ol className="space-y-3">
            {fr.howTo.steps.map((step, index) => (
              <li key={step.title}>
                <strong>
                  {index + 1}. {step.title}.
                </strong>{" "}
                <span className="text-[var(--ink-muted)]">{step.text}</span>
              </li>
            ))}
          </ol>
          <Link href="/table/hpv-2006" className="btn btn-accent mt-4">
            {G.panel.sitAtTable}
          </Link>
        </div>
      );
    case "chiffres":
      return (
        <details className="mt-5 rounded-lg border-2 border-[var(--line)] px-4 py-2">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{G.installation.title}</summary>
          <div className="py-4">
            <PopulationInstallation />
          </div>
        </details>
      );
    case "frise":
      return (
        <div className="mt-5">
          <ol className="space-y-1">
            {TIMELINE.map((exhibit) => (
              <li key={exhibit.id}>
                <strong className="mono">{exhibit.year}</strong> · {exhibit.title}{" "}
                <span className="text-[var(--ink-muted)]">
                  ({exhibit.realness === "real" ? fr.timeline.pastSide : fr.exhibit.imagined})
                </span>
              </li>
            ))}
          </ol>
          <Link href="/timeline" className={`${link} mt-3`}>
            {G.panel.seeTimeline}
          </Link>
        </div>
      );
    case "futur":
      return (
        <div className="mt-5">
          <p className="fiction-label">
            <span aria-hidden="true">◇</span>
            {fr.exhibit.fictionLabel}
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {imagined.map((exhibit) => (
              <li key={exhibit.id}>
                <Link href={`/lesson/${exhibit.id}`} className={link}>
                  {exhibit.year} · {exhibit.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      );
    case "acces":
      return (
        <div className="mt-5">
          <Link href="/settings" className="btn btn-accent">
            {G.panel.allSettings}
          </Link>
        </div>
      );
  }
}
