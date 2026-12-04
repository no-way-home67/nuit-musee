import Link from 'next/link';
import VisitedMark from '@/components/VisitedMark';
import { notFound } from 'next/navigation';
import { getRoom } from '@/lib/api';
import { challengeForRoom, worldLink } from '@/lib/challenges';
import Casino from '@/components/casino/Casino';

export default async function RoomPage({ params }: PageProps<'/rooms/[slug]'>) {
  const { slug } = await params;
  const room = await getRoom(slug);
  if (!room) notFound();
  const challenge = challengeForRoom(room.slug);

  return (
    <div className="page">
      <p><Link href="/salles">← Toutes les salles</Link></p>
      <h1>{room.name}</h1>
      <p>{room.description}</p>

      {challenge ? (
        <section aria-labelledby="defi">
          <h2 id="defi">{challenge.title}</h2>
          <p><small>{challenge.tag}</small></p>
          <p>{challenge.pitch}</p>
          {challenge.id === 'casino' ? <Casino /> : <p><Link href={challenge.href}>{challenge.cta} →</Link></p>}
        </section>
      ) : room.activityUrl && (
        <p><Link href={room.activityUrl}>{room.activityLabel ?? 'Activité de la salle'}</Link></p>
      )}

      <p><a href={worldLink.room(room.slug)}>Visiter cette salle dans le monde 3D</a></p>

      <h2>Les œuvres</h2>
      <ul>
        {room.exhibits.map((exhibit) => (
          <li key={exhibit.id}>
            <Link href={`/exhibits/${exhibit.slug}`}>
              {exhibit.year} · {exhibit.title}
            </Link>
            <VisitedMark slug={exhibit.slug} />
            <p>{exhibit.summary}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
