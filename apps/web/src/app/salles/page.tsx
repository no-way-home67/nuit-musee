import Link from 'next/link';
import { getRooms } from '@/lib/api';

export default async function Home() {
  const rooms = await getRooms();

  return (
    <div>
      <h1>Musée des réussites de l&apos;Humanité</h1>
      <p>
        De 2006 à 2046, les inventions, découvertes et aventures humaines qui ont façonné notre avenir.
        Vos souvenirs du futur s&apos;effacent : visitez vite.
      </p>

      <h2>Les salles</h2>
      <ul>
        {rooms.map((room) => (
          <li key={room.id}>
            <Link href={`/rooms/${room.slug}`}>{room.name}</Link>
            <p>{room.description}</p>
          </li>
        ))}
      </ul>

      <h2>Autres façons de visiter</h2>
      <ul>
        <li><Link href="/timeline">La frise chronologique 2006 → 2046</Link></li>
        <li><Link href="/tours">Les visites guidées</Link></li>
      </ul>
    </div>
  );
}
