// Server wrapper: fetches rooms and exhibits from the API and renders the client wheel.
// Drop <Casino /> into any server page. It brings its own <Suspense>, as cacheComponents requires.
import { Suspense, type ReactNode } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { getExhibits, getRooms } from '@/lib/api';
import DiscoveryWheel from './DiscoveryWheel';
import styles from './DiscoveryWheel.module.css';
import type { WheelExhibit, WheelRoom } from './types';

function Shell({ children }: { children: ReactNode }) {
  return (
    <section className={styles.root} aria-label="La Roue des découvertes">
      <p className={styles.loading}>{children}</p>
    </section>
  );
}

async function CasinoData() {
  try {
    const [rooms, exhibits] = await Promise.all([getRooms(), getExhibits()]);
    // Send the client only what the wheel uses (no long `story` texts).
    const wheelRooms: WheelRoom[] = rooms.map(({ id, slug, name, color, order }) => ({ id, slug, name, color, order }));
    const wheelExhibits: WheelExhibit[] = exhibits.map(({ id, slug, title, year, summary, inventor, roomId }) => ({
      id, slug, title, year, summary, inventor, roomId,
    }));
    return <DiscoveryWheel rooms={wheelRooms} exhibits={wheelExhibits} />;
  } catch (error) {
    unstable_rethrow(error);
    console.error('[casino] API unavailable', error);
    return <Shell>La roue est à l’arrêt : le musée ne répond pas. Réessaie dans un instant.</Shell>;
  }
}

export default function Casino() {
  return (
    <Suspense fallback={<Shell>La roue se met en place…</Shell>}>
      <CasinoData />
    </Suspense>
  );
}
