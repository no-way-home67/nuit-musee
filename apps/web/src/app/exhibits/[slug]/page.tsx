import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getExhibit } from '@/lib/api';
import VisitTracker from '@/components/VisitTracker';

export default async function ExhibitPage({ params }: PageProps<'/exhibits/[slug]'>) {
  const { slug } = await params;
  const exhibit = await getExhibit(slug);
  if (!exhibit) notFound();

  return (
    <article>
      <VisitTracker slug={exhibit.slug} />
      {exhibit.room && (
        <p><Link href={`/rooms/${exhibit.room.slug}`}>← Salle {exhibit.room.name}</Link></p>
      )}
      <p>{exhibit.year}</p>
      <h1>{exhibit.title}</h1>
      <p><strong>{exhibit.summary}</strong></p>

      {exhibit.imageUrl && <img src={exhibit.imageUrl} alt={exhibit.imageAlt ?? ''} />}

      <p>{exhibit.story}</p>
      <p>Par : {exhibit.inventor}</p>
    </article>
  );
}
