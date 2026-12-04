'use client';
// Three memory slots. Each flag the server accepts restores one fragment; all three reveal the truth.
// Progress is kept in this browser only (localStorage), the fragments come from the server.
import { useEffect, useId, useRef, useState } from 'react';
import styles from './escape.module.css';

type Slot = { fragment: string } | null;
type Progress = { slots: [Slot, Slot, Slot]; truth: string | null };
const KEY = 'escape-progress-v1';
const EMPTY: Progress = { slots: [null, null, null], truth: null };

function load(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (p && Array.isArray(p.slots) && p.slots.length === 3) return p;
  } catch {}
  return EMPTY;
}

// Glitched placeholder text, stable per slot.
const NOISE = ['▓▒░ m3m▒ire ░▓ c0rr▒mpue ▒░', '░▒▓ s1gn▒l p▓rdu ▓▒░ 20▒6', '▒▓░ ▒▒▒ d0ss▒er ▓░ v3rr▒uillé'];

export default function FlagConsole() {
  const [progress, setProgress] = useState<Progress>(EMPTY);
  const [ready, setReady] = useState(false);
  const [flag, setFlag] = useState('');
  const [status, setStatus] = useState<{ kind: 'idle' | 'busy' | 'ok' | 'no' | 'error'; text: string }>({ kind: 'idle', text: '' });
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setProgress(load()); setReady(true); }, []);

  const solved = progress.slots.filter(Boolean).length;
  const won = solved === 3;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = flag.trim();
    if (!value || status.kind === 'busy') return;
    setStatus({ kind: 'busy', text: 'Vérification…' });
    try {
      const res = await fetch('/archives/escape/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flag: value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setStatus({ kind: 'error', text: data.error ?? `Erreur ${res.status}.` }); return; }
      if (!data.ok) { setStatus({ kind: 'no', text: 'Ce flag ne correspond à aucun souvenir.' }); return; }
      const i = data.slot - 1;
      const already = !!progress.slots[i];
      const slots = [...progress.slots] as Progress['slots'];
      slots[i] = { fragment: data.fragment };
      const next: Progress = { slots, truth: slots.every(Boolean) ? data.truth : progress.truth };
      setProgress(next);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      setFlag('');
      setStatus({
        kind: 'ok',
        text: already ? `Fragment ${data.slot} déjà restauré.` : next.truth ? 'Dernier fragment restauré. Tu te souviens de tout.' : `Fragment ${data.slot} sur 3 restauré.`,
      });
    } catch {
      setStatus({ kind: 'error', text: 'Le serveur ne répond pas. Réessaie.' });
    }
    inputRef.current?.focus();
  }

  function reset() {
    if (!confirm('Effacer les fragments restaurés dans ce navigateur ?')) return;
    try { localStorage.removeItem(KEY); } catch {}
    setProgress(EMPTY);
    setStatus({ kind: 'idle', text: '' });
  }

  return (
    <section className={styles.console} aria-labelledby={`${inputId}-h`}>
      <h2 id={`${inputId}-h`} className={styles.h2}>Ta mémoire · {ready ? solved : '–'}/3</h2>

      <ol className={styles.slots}>
        {progress.slots.map((s, i) => (
          <li key={i} className={s ? styles.slotOn : styles.slotOff}>
            <span className={styles.slotNum}>Fragment {i + 1}</span>
            {s ? <p>{s.fragment}</p> : <p aria-label="Fragment encore corrompu" className={styles.noise}>{NOISE[i]}</p>}
          </li>
        ))}
      </ol>

      {won && progress.truth ? (
        <div className={styles.truth} role="status">
          <p className={styles.truthKicker}>La vérité</p>
          <p className={styles.truthText}>{progress.truth}</p>
          <p>Les trois défis sont résolus. Les archives de 2046 sont restaurées : tu as gagné.</p>
        </div>
      ) : (
        <form onSubmit={submit} className={styles.form}>
          <label htmlFor={inputId}>Soumettre un flag</label>
          <div className={styles.row}>
            <input
              ref={inputRef}
              id={inputId}
              value={flag}
              onChange={(e) => setFlag(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              maxLength={200}
              className={styles.input}
              aria-describedby={`${inputId}-s`}
            />
            <button type="submit" className={styles.button} disabled={status.kind === 'busy' || !flag.trim()}>Restaurer</button>
          </div>
        </form>
      )}
      <p id={`${inputId}-s`} role="status" aria-live="polite" className={styles[status.kind]}>{status.text}</p>
      {solved > 0 && <button type="button" onClick={reset} className={styles.reset}>Recommencer</button>}
    </section>
  );
}
