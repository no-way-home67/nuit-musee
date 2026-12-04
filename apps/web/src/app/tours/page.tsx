import Link from 'next/link';
import { getTours } from '@/lib/api';

export default async function ToursPage() {
  const tours = await getTours();

  return (
    <div className="page">
      <h1>Visites guidées</h1>
      <ul>
        {tours.map((tour) => (
          <li key={tour.id}>
            <Link href={`/tours/${tour.slug}`}>{tour.title}</Link>
            <p>{tour.intro}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
