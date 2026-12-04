import type { Metadata } from 'next';
import Link from 'next/link';
import Casino from '@/components/casino/Casino';

export const metadata: Metadata = {
  title: 'La Roue des découvertes · Musée des réussites de l’Humanité',
  description: 'Le défi Casino : une roue qui tire une salle, une question sur une réussite, et des cartes à collectionner. Aucune mise.',
};

export default function CasinoPage() {
  return (
    <div className="page">
      <p><Link href="/rooms/sante-vivant">← Salle Santé &amp; Vivant</Link> · <Link href="/defis">Tous les défis</Link></p>
      <h1>La Roue des découvertes</h1>
      <Casino />
    </div>
  );
}
