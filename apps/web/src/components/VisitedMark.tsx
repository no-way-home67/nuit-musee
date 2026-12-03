'use client';

import { useSyncExternalStore } from 'react';
import { getVisited, subscribeVisits } from '@/lib/visits';

export default function VisitedMark({ slug }: { slug: string }) {
  const visited = useSyncExternalStore(
    subscribeVisits,
    () => getVisited().includes(slug),
    () => false,
  );

  return (
    <span data-visited={visited}>
      {visited ? ' · souvenir restauré' : ' · souvenir qui s\'efface'}
    </span>
  );
}
