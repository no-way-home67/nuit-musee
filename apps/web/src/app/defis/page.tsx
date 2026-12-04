import type { Metadata } from 'next';
import Link from 'next/link';
import { CHALLENGES, worldLink } from '@/lib/challenges';

export const metadata: Metadata = {
  title: 'Les défis · Musée des réussites de l’Humanité',
  description: 'Les quatre défis de la Nuit de l’Info 2026 relevés par l’équipe no-way-home67, et où les trouver dans le musée.',
};

const ROOM_NAMES: Record<string, string> = {
  'sante-vivant': 'Santé & Vivant',
  'archives-2046': 'Archives 2046',
  sport: 'Sport',
  'ia-numerique': 'IA & Numérique',
};

export default function DefisPage() {
  return (
    <div className="page">
      <h1>Les défis</h1>
      <p>
        Quatre défis de la Nuit de l’Info 2026, chacun installé dans une salle du musée.
        Dans le <a href={worldLink.home}>monde 3D</a>, chaque défi a aussi son panneau.
      </p>

      <ul>
        {CHALLENGES.map((c) => (
          <li key={c.id}>
            <h2>{c.title}</h2>
            <p><small>{c.tag} · salle <Link href={`/rooms/${c.room}`}>{ROOM_NAMES[c.room] ?? c.room}</Link></small></p>
            <p>{c.pitch}</p>
            <p>
              <Link href={c.href}>{c.cta} →</Link>
              {' · '}
              <a href={c.repo}>Code source</a>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
