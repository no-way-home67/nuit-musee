import Link from 'next/link';
import { getRooms } from '@/lib/api';

const WAYS: { href: string; title: string; text: string; native?: boolean }[] = [
  { href: '/timeline', title: 'La frise 2006 → 2046', text: 'Toutes les œuvres, dans l’ordre où elles sont arrivées.' },
  { href: '/tours', title: 'Les visites guidées', text: 'Un parcours commenté, étape par étape.' },
  { href: '/monde', title: 'Le monde 3D', text: 'De 2026 à 2046 en rover, puis le musée en navette.', native: true },
  { href: '/defis', title: 'Les défis', text: 'Casino, Cyber Escape, Decathlon et MCP.' },
];

export default async function Home() {
  const rooms = await getRooms();

  return (
    <div className="page">
      <section className="mb-12 rounded-3xl bg-[#1d1a2f] px-6 py-10 text-[#fff8ee] sm:px-10 sm:py-14">
        <p className="mb-3 text-xs font-semibold tracking-[0.16em] text-[#ff7a45] uppercase">Archives 2006 → 2046</p>
        <h1 className="m-0 max-w-[16ch] text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
          Musée des réussites de l&apos;Humanité
        </h1>
        <p className="mt-5 mb-8 max-w-[56ch] text-lg text-[#fff8ee]/80">
          De 2006 à 2046, les inventions, découvertes et aventures humaines qui ont façonné notre avenir.
          Vos souvenirs du futur s&apos;effacent : visitez vite.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href="/monde"
            className="rounded-full bg-[#ff7a45] px-5 py-3 font-semibold text-[#1d1a2f] no-underline hover:bg-[#ff9466] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff8ee]"
          >
            Entrer dans le monde 3D
          </a>
          <Link
            href="/timeline"
            className="rounded-full border border-white/30 px-5 py-3 font-semibold text-[#fff8ee] no-underline hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7a45]"
          >
            Parcourir la frise
          </Link>
        </div>
      </section>

      <h2>Les salles</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rooms.map((room) => (
          <Link
            key={room.id}
            href={`/rooms/${room.slug}`}
            style={{ '--room': room.color } as React.CSSProperties}
            className="group flex flex-col rounded-2xl border border-[#eadfce] border-t-[6px] border-t-[var(--room)] bg-white p-5 !text-[#1d1a2f] !no-underline transition hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(29,26,47,0.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7a45]"
          >
            <span className="text-lg font-bold">{room.name}</span>
            <span className="mt-2 flex-1 text-[0.95rem] leading-relaxed text-[#5f5a6e]">{room.description}</span>
            <span className="mt-4 text-sm font-semibold text-[var(--room)] group-hover:underline">Entrer dans la salle →</span>
          </Link>
        ))}
      </div>

      <h2>Autres façons de visiter</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {WAYS.map((w) => {
          const cls =
            'block rounded-2xl border border-[#eadfce] bg-white p-5 !text-[#1d1a2f] !no-underline hover:border-[#ff7a45] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7a45]';
          const body = (
            <>
              <span className="block font-bold">{w.title} →</span>
              <span className="mt-1 block text-[0.95rem] text-[#5f5a6e]">{w.text}</span>
            </>
          );
          return w.native ? (
            <a key={w.href} href={w.href} className={cls}>{body}</a>
          ) : (
            <Link key={w.href} href={w.href} className={cls}>{body}</Link>
          );
        })}
      </div>
    </div>
  );
}
