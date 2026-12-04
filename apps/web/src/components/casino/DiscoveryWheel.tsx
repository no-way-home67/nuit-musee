'use client';

import Link from 'next/link';
import {
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import { markVisited } from '@/lib/visits';
import styles from './DiscoveryWheel.module.css';
import {
  awardAnswer,
  getProgress,
  getServerProgress,
  subscribeProgress,
  CHIPS_RIGHT,
  CHIPS_WRONG,
} from './progress';
import { ECHO, makeQuestion, pickExhibit, type Question } from './quiz';
import { sfx, unlockSound } from './sound';
import { textOn, type DiscoveryWheelProps, type WheelExhibit, type WheelRoom } from './types';
import Wheel from './Wheel';

const SPIN_MS = 4200;
const TURNS = 5;

type Round = { roomIndex: number; exhibit: WheelExhibit; question: Question };
type Game =
  | { phase: 'idle' }
  | { phase: 'spinning' }
  | { phase: 'question'; round: Round }
  | { phase: 'answered'; round: Round; picked: number; earned: { chips: number; isNewCard: boolean } };

const easeOutQuart = (k: number) => 1 - (1 - k) ** 4;

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

export default function DiscoveryWheel({ rooms, exhibits }: DiscoveryWheelProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const questionId = `${uid}-question`;
  const collectionId = `${uid}-collection`;

  // One segment per room that has at least one exhibit, in museum order.
  const segments = useMemo(() => {
    const withExhibits = new Set(exhibits.map((e) => e.roomId));
    return [...rooms].filter((r) => withExhibits.has(r.id)).sort((a, b) => a.order - b.order);
  }, [rooms, exhibits]);

  const roomById = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);

  // Collection order: by room, then by year.
  const deck = useMemo(() => {
    const order = new Map(rooms.map((r) => [r.id, r.order]));
    return [...exhibits].sort(
      (a, b) => (order.get(a.roomId) ?? 99) - (order.get(b.roomId) ?? 99) || a.year - b.year,
    );
  }, [rooms, exhibits]);

  const progress = useSyncExternalStore(subscribeProgress, getProgress, getServerProgress);
  const owned = useMemo(() => new Set(progress?.cards ?? []), [progress]);
  const ownedHere = progress ? deck.filter((e) => owned.has(e.slug)).length : null;

  const [game, setGame] = useState<Game>({ phase: 'idle' });
  const [landed, setLanded] = useState<number | null>(null);
  const [status, setStatus] = useState('');
  const [soundOn, setSoundOn] = useState(true);
  const [showCards, setShowCards] = useState(false);

  const discRef = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const frame = useRef(0);
  const spinButton = useRef<HTMLButtonElement>(null);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const continueButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function setDisc(deg: number) {
    angle.current = deg;
    if (discRef.current) discRef.current.style.transform = `rotate(${deg}deg)`;
  }

  function land(index: number) {
    const room = segments[index];
    const pool = exhibits.filter((e) => e.roomId === room.id);
    const exhibit = pickExhibit(pool, getProgress().cards);
    setLanded(index);
    setStatus(ECHO.landed(room.name));
    setGame({ phase: 'question', round: { roomIndex: index, exhibit, question: makeQuestion(exhibit, exhibits) } });
  }

  function spin() {
    if (game.phase !== 'idle' || segments.length === 0) return;
    if (soundOn) unlockSound();

    const n = segments.length;
    const seg = 360 / n;
    const index = Math.floor(Math.random() * n);
    // Stop somewhere inside the chosen segment, never on a peg.
    const target = (index + 0.5) * seg + (Math.random() - 0.5) * seg * 0.6;
    const from = angle.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Rotating the disc by -target brings that point under the pointer at 12 o'clock.
    const delta = (((-target - from) % 360) + 360) % 360;
    const to = from + delta + (reduce ? 0 : 360 * TURNS);

    setGame({ phase: 'spinning' });
    setLanded(null);
    setStatus(ECHO.spinning);

    if (reduce) {
      setDisc(to);
      land(index);
      return;
    }

    const start = performance.now();
    let lastPeg = Math.floor(from / seg);
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / SPIN_MS);
      const deg = from + (to - from) * easeOutQuart(k);
      setDisc(deg);
      const peg = Math.floor(deg / seg);
      if (peg !== lastPeg) {
        lastPeg = peg;
        if (soundOn) sfx.tick();
      }
      if (k < 1) frame.current = requestAnimationFrame(step);
      else land(index);
    };
    frame.current = requestAnimationFrame(step);
  }

  function answer(picked: number) {
    if (game.phase !== 'question') return;
    const { round } = game;
    const option = round.question.options[picked];
    if (!option) return;
    const earned = awardAnswer(round.exhibit.slug, option.correct);
    markVisited(round.exhibit.slug);
    if (soundOn) (option.correct ? sfx.good : sfx.bad)();
    setGame({ phase: 'answered', round, picked, earned });
  }

  function next() {
    returnFocus.current = true;
    setStatus('');
    setGame({ phase: 'idle' });
  }

  // Keys 1-3 answer while a question is open.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (game.phase !== 'question' || e.altKey || e.ctrlKey || e.metaKey || e.repeat || isTyping(e.target)) return;
    const n = Number(e.key);
    if (Number.isInteger(n) && n >= 1 && n <= game.round.question.options.length) {
      e.preventDefault();
      answer(n - 1);
    }
  });
  const questionOpen = game.phase === 'question';
  useEffect(() => {
    if (!questionOpen) return;
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [questionOpen]);

  // Focus: question, then Continuer, then back to the spin button.
  useEffect(() => {
    if (game.phase === 'question') questionHeading.current?.focus();
    else if (game.phase === 'answered') continueButton.current?.focus();
    else if (game.phase === 'idle' && returnFocus.current) {
      returnFocus.current = false;
      spinButton.current?.focus();
    }
  }, [game.phase]);

  const round = game.phase === 'question' || game.phase === 'answered' ? game.round : null;
  const room: WheelRoom | null = round ? segments[round.roomIndex] : null;
  const roomPool = room ? deck.filter((e) => e.roomId === room.id) : [];

  if (segments.length === 0) {
    return (
      <section className={styles.root} aria-labelledby={titleId}>
        <h2 id={titleId} className={styles.title}>La Roue des découvertes</h2>
        <p className={styles.honest}>La roue est à l’arrêt : aucune salle à afficher pour le moment.</p>
      </section>
    );
  }

  return (
    <section className={styles.root} aria-labelledby={titleId}>
      <header className={styles.top}>
        <div className={styles.heading}>
          <p className={styles.kicker}>Le casino du musée</p>
          <h2 id={titleId} className={styles.title}>La Roue des découvertes</h2>
          <p className={styles.honest}>Aucune mise, aucun argent : ici, on ne gagne que des connaissances.</p>
        </div>

        <div className={styles.strip}>
          <p className={styles.pill}>
            <span className={styles.chipIcon} aria-hidden="true" />
            <strong className={styles.num}>{progress ? progress.chips : '–'}</strong>
            <span>Chrono Chips</span>
          </p>
          <div className={styles.pill}>
            <span>
              Cartes <strong className={styles.num}>{ownedHere ?? '–'}/{deck.length}</strong>
            </span>
            <span className={styles.dots} aria-hidden="true">
              {deck.map((e) => (
                <i
                  key={e.id}
                  data-on={owned.has(e.slug) || undefined}
                  style={{ '--room': roomById.get(e.roomId)?.color } as CSSProperties}
                />
              ))}
            </span>
          </div>
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={showCards}
            aria-controls={collectionId}
            onClick={() => setShowCards((v) => !v)}
          >
            Mes cartes
          </button>
          <button
            type="button"
            className={styles.toggle}
            aria-pressed={soundOn}
            onClick={() => setSoundOn((v) => !v)}
          >
            Son : {soundOn ? 'oui' : 'non'}
          </button>
        </div>
      </header>

      <div id={collectionId} className={styles.collection} hidden={!showCards}>
        <h3 className={styles.collectionTitle}>
          Mes cartes · {ownedHere ?? 0} sur {deck.length}
        </h3>
        <ul className={styles.cards}>
          {deck.map((e) => {
            const has = owned.has(e.slug);
            const color = roomById.get(e.roomId)?.color ?? '#6d5a8a';
            return has ? (
              <li
                key={e.id}
                className={styles.card}
                style={{ '--room': color, '--on-room': textOn(color) } as CSSProperties}
              >
                <span className={styles.cardYear}>{e.year}</span>
                <Link href={`/exhibits/${e.slug}`} className={styles.cardTitle}>{e.title}</Link>
              </li>
            ) : (
              <li key={e.id} className={styles.cardLocked} aria-label="Carte verrouillée">
                <span className={styles.cardYear} aria-hidden="true">????</span>
                <span aria-hidden="true">Carte à découvrir</span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className={styles.stage}>
        <div className={styles.wheelCol}>
          <Wheel rooms={segments} landed={landed} spinning={game.phase === 'spinning'} discRef={discRef} />
          <button
            ref={spinButton}
            type="button"
            className={styles.spin}
            aria-disabled={game.phase !== 'idle'}
            onClick={spin}
          >
            {game.phase === 'spinning' ? 'La roue tourne…' : 'Lancer la roue'}
          </button>
          <p className={styles.status} aria-live="polite">{status}</p>
        </div>

        <div className={styles.panel}>
          {round && room ? (
            <article
              className={styles.quiz}
              aria-labelledby={questionId}
              style={{ '--room': room.color, '--on-room': textOn(room.color) } as CSSProperties}
            >
              <div className={styles.quizTop}>
                <span className={styles.roomTag}>{room.name}</span>
                <span className={styles.roomDots} role="img" aria-label={`${roomPool.filter((e) => owned.has(e.slug)).length} cartes sur ${roomPool.length} dans cette salle`}>
                  {roomPool.map((e) => <i key={e.id} data-on={owned.has(e.slug) || undefined} />)}
                </span>
              </div>

              <h3 id={questionId} ref={questionHeading} tabIndex={-1} className={styles.question}>
                {round.question.text}
              </h3>

              <div className={styles.options} role="group" aria-label="Réponses (touches 1, 2, 3)">
                {round.question.options.map((opt, i) => {
                  const done = game.phase === 'answered';
                  const mine = done && game.picked === i;
                  const verdict = done && opt.correct ? 'right' : mine ? 'wrong' : undefined;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      className={styles.option}
                      data-verdict={verdict}
                      disabled={done}
                      onClick={() => answer(i)}
                    >
                      <kbd>{i + 1}</kbd>
                      <span className={styles.optionLabel}>{opt.label}</span>
                      {verdict === 'right' && <span className={styles.mark}>✓ {mine ? 'Ta réponse' : 'Bonne réponse'}</span>}
                      {verdict === 'wrong' && <span className={styles.mark}>✗ Ta réponse</span>}
                    </button>
                  );
                })}
              </div>
              <p className={styles.keysHint} aria-hidden="true">Touches 1, 2, 3</p>

              <div role="status" className={styles.feedback}>
                {game.phase === 'answered' && (
                  <>
                    <p className={styles.verdict} data-right={round.question.options[game.picked].correct || undefined}>
                      <span aria-hidden="true">{round.question.options[game.picked].correct ? '✓ ' : '✗ '}</span>
                      {round.question.options[game.picked].correct
                        ? ECHO.right(round.exhibit)
                        : ECHO.wrong(round.question.answer, round.exhibit)}
                    </p>
                    <p className={styles.earned}>
                      +{game.earned.chips} Chrono {game.earned.chips > 1 ? 'Chips' : 'Chip'}
                      {' · '}
                      {game.earned.isNewCard
                        ? `Nouvelle carte : ${round.exhibit.title}`
                        : 'Carte déjà dans ta collection'}
                    </p>
                    <p className={styles.follow}>
                      {ECHO.follow(room.name)}{' '}
                      <Link href={`/exhibits/${round.exhibit.slug}`} className={styles.exhibitLink}>
                        Voir « {round.exhibit.title} »
                      </Link>
                    </p>
                  </>
                )}
              </div>

              {game.phase === 'answered' && (
                <button ref={continueButton} type="button" className={styles.next} onClick={next}>
                  Continuer
                </button>
              )}
            </article>
          ) : (
            <div className={styles.rules}>
              <h3 className={styles.rulesTitle}>Comment ça marche</h3>
              <ol>
                <li>Lance la roue. Elle choisit une salle du musée.</li>
                <li>Une question sur une de ses œuvres : l’année, ou qui est derrière.</li>
                <li>
                  Bonne réponse : +{CHIPS_RIGHT} Chrono Chips. Raté : +{CHIPS_WRONG}. La carte de l’œuvre
                  est à toi dans les deux cas.
                </li>
              </ol>
              <p className={styles.shared}>
                Tes jetons et tes cartes sont les mêmes que dans le <a href="/monde">Monde 3D</a>.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
