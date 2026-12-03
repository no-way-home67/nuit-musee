'use client';

import { useEffect } from 'react';
import { markVisited } from '@/lib/visits';

export default function VisitTracker({ slug }: { slug: string }) {
  useEffect(() => {
    markVisited(slug);
  }, [slug]);

  return null;
}
