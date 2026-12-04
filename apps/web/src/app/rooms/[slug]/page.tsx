import Link from 'next/link';
import VisitedMark from '@/components/VisitedMark';
import { notFound } from 'next/navigation';
import { getRoom } from '@/lib/api';

export default async function RoomPage({ params }: PageProps<'/rooms/[slug]'>) {
  const { slug } = await params;
  const room = await getRoom(slug);
  if (!room) notFound();

  return (
    <div>
      <p><Link href="/salles">← Toutes les salles</Link></p>
      <h1>{room.name}</h1>
      <p>{room.description}</p>

      {room.activityUrl && (
        <p><Link href={room.activityUrl}>{room.activityLabel ?? 'Activité de la salle'}</Link></p>
      )}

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
