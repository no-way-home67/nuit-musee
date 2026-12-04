import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="page">
      <h1>Ce souvenir s&apos;est effacé</h1>
      <p>La page demandée n&apos;existe pas, ou plus.</p>
      <Link href="/salles">Retour au musée</Link>
    </div>
  );
}
