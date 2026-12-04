import Link from 'next/link';
import VisitedMark from '@/components/VisitedMark';
import { notFound } from 'next/navigation';
import { getTour } from '@/lib/api';

export default async function TourPage({ params }: PageProps<'/tours/[slug]'>) {
  const { slug } = await params;
  const tour = await getTour(slug);
  if (!tour) notFound();

  return (
    <div className="page">
      <p><Link href="/tours">← Toutes les visites</Link></p>
      <h1>{tour.title}</h1>
      <p>{tour.intro}</p>

      <ol>
        {tour.steps.map((step) => (
          <li key={step.id}>
            <p>{step.guideText}</p>
            <Link href={`/exhibits/${step.exhibit.slug}`}>
              {step.exhibit.year} · {step.exhibit.title}
            </Link>
            <VisitedMark slug={step.exhibit.slug} />
          </li>
        ))}
      </ol>
    </div>
  );
}
