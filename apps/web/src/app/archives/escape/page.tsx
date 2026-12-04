import type { Metadata } from 'next';
import Link from 'next/link';
import FlagConsole from './FlagConsole';
import { ESCAPE } from './story';
import styles from './escape.module.css';

export const metadata: Metadata = {
  title: 'Cyber Escape · Archives 2046',
  description: 'Le défi Cyber Escape : trois flags pour restaurer une mémoire rapportée de 2046.',
};

export default function EscapePage() {
  return (
    <div className={styles.root}>
      <nav className={styles.crumbs} aria-label="Retour">
        <Link href="/rooms/archives-2046">← Salle Archives 2046</Link>
        <Link href="/defis">Tous les défis</Link>
        <a href="/monde?to=room:archives-2046">La salle en 3D</a>
      </nav>

      <header>
        <p className={styles.kicker}>{ESCAPE.kicker}</p>
        <h1 className={styles.h1} data-text={ESCAPE.title}>{ESCAPE.title}</h1>
      </header>

      <div className={styles.brief}>
        {ESCAPE.brief.map((line) => <p key={line}>{line}</p>)}
        <p className={styles.rule}>{ESCAPE.rule}</p>
      </div>

      <h2 className={styles.h2}>Ce que tu as rapporté</h2>
      <ul className={styles.items}>
        <li className={styles.item}>
          <span className={styles.itemKind}>Fichier</span>
          <code className={styles.itemName}>{ESCAPE.file.name}</code>
          <p>{ESCAPE.file.note}</p>
          <p className={styles.itemLinks}>
            <a href={ESCAPE.file.download} download>Télécharger</a>
            <a href={ESCAPE.file.page}>Voir sur GitHub</a>
          </p>
        </li>
        <li className={styles.item}>
          <span className={styles.itemKind}>Lien</span>
          <code className={styles.itemName}>{new URL(ESCAPE.link.url).host}</code>
          <p>{ESCAPE.link.note}</p>
          <p className={styles.itemLinks}>
            <a href={ESCAPE.link.url} target="_blank" rel="noopener noreferrer">Ouvrir le terminal ↗</a>
          </p>
        </li>
      </ul>

      <p className={styles.hint}>{ESCAPE.flagFormat}</p>
      <FlagConsole />

      <p className={styles.source}><a href={ESCAPE.repo}>Code source du défi</a></p>
    </div>
  );
}
