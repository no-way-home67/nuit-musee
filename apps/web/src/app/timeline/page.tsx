import Link from 'next/link';
import VisitedMark from '@/components/VisitedMark';
import { getExhibits } from '@/lib/api';

export default async function TimelinePage() {
  const exhibits = await getExhibits();

  return (
    <div className="page">
      <h1>Frise chronologique 2006 → 2046</h1>
      <ol>
        {exhibits.map((exhibit) => (
          <li key={exhibit.id}>
            <Link href={`/exhibits/${exhibit.slug}`}>
              {exhibit.year} · {exhibit.title}
            </Link>
            <VisitedMark slug={exhibit.slug} />
            {exhibit.room && <span> ({exhibit.room.name})</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
