// Progress shared with the 3D world (/monde): same localStorage key and fields as
// public/monde/js/ui.js. We only touch `chips` and `cards` and keep every other field as is.
export const PROGRESS_KEY = 'monde-progress-v1';
const CHANGE_EVENT = 'monde-progress-changed';

export const CHIPS_RIGHT = 3;
export const CHIPS_WRONG = 1;

export type Progress = { chips: number; cards: string[] };

const EMPTY: Progress = { chips: 0, cards: [] };

function readRaw(): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}');
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function toProgress(raw: Record<string, unknown>): Progress {
  const chips = typeof raw.chips === 'number' && Number.isFinite(raw.chips) ? raw.chips : 0;
  const cards = Array.isArray(raw.cards)
    ? raw.cards.filter((c): c is string => typeof c === 'string')
    : [];
  return { chips, cards };
}

// useSyncExternalStore needs a stable snapshot: re-parse only when the stored string changes.
let lastString: string | null | undefined;
let lastSnapshot: Progress = EMPTY;

export function getProgress(): Progress {
  let current: string | null = null;
  try {
    current = localStorage.getItem(PROGRESS_KEY);
  } catch {
    return lastSnapshot;
  }
  if (current !== lastString) {
    lastString = current;
    lastSnapshot = toProgress(readRaw());
  }
  return lastSnapshot;
}

export function getServerProgress(): Progress | null {
  return null;
}

export function subscribeProgress(callback: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === PROGRESS_KEY) callback();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

// Same earn rule as the world: +3 for a right answer, +1 for a wrong one, the card either way.
export function awardAnswer(slug: string, correct: boolean): { chips: number; isNewCard: boolean } {
  const gained = correct ? CHIPS_RIGHT : CHIPS_WRONG;
  const raw = readRaw();
  const { chips } = toProgress(raw);
  const cards: unknown[] = Array.isArray(raw.cards) ? raw.cards : [];
  const isNewCard = !cards.includes(slug);
  const next = { ...raw, chips: chips + gained, cards: isNewCard ? [...cards, slug] : cards };
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {}
  return { chips: gained, isNewCard };
}
