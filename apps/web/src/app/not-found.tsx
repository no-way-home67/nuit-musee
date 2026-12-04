import Link from "next/link";
import { MemoIcon } from "@/components/icons";
import { fr } from "@/i18n/fr";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-20 text-center">
      <p className="extruded text-8xl">404</p>
      <MemoIcon className="bob mt-8 h-24 w-24" />
      <h1 className="font-display mt-8 text-4xl">{fr.notFound.title}</h1>
      <p className="mt-4 text-lg text-[var(--ink-muted)]">{fr.notFound.text}</p>
      <Link href="/" className="btn btn-accent mt-8">
        {fr.notFound.back}
      </Link>
    </div>
  );
}
