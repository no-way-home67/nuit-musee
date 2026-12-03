import Link from 'next/link';

export default function NotFound() {
  return (
    <div>
      <h1>Ce souvenir s&apos;est effacé</h1>
      <p>La page demandée n&apos;existe pas, ou plus.</p>
      <Link href="/">Retour au musée</Link>
    </div>
  );
}
