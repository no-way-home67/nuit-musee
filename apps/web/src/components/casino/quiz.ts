// Question logic of the Discovery Wheel. Same rules as the 3D world (public/monde/js/museum.js):
// a year question (3 years in 2006–2046) or an inventor question (3 names), the exhibit drawn
// from the landed room, preferring cards the visitor does not have yet.
import type { WheelExhibit as Exhibit } from './types';

export type Option = { label: string; correct: boolean };
export type Question = { text: string; answer: string; options: Option[] };

const MIN_YEAR = 2006;
const MAX_YEAR = 2046;

export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickExhibit(pool: readonly Exhibit[], owned: readonly string[]): Exhibit {
  const fresh = pool.filter((e) => !owned.includes(e.slug));
  const from = fresh.length ? fresh : pool;
  return from[Math.floor(Math.random() * from.length)];
}

function yearQuestion(ex: Exhibit): Question | null {
  const years = new Set([ex.year]);
  for (let tries = 0; years.size < 3 && tries < 200; tries++) {
    const y = ex.year + (Math.random() < 0.5 ? -1 : 1) * (2 + Math.floor(Math.random() * 7));
    if (y >= MIN_YEAR && y <= MAX_YEAR) years.add(y);
  }
  if (years.size < 3) return null;
  return {
    text: `En quelle année : « ${ex.title} » ?`,
    answer: `C’était en ${ex.year}.`,
    options: shuffle([...years].map((y) => ({ label: String(y), correct: y === ex.year }))),
  };
}

function inventorQuestion(ex: Exhibit, all: readonly Exhibit[]): Question | null {
  const others = [...new Set(all.map((e) => e.inventor))].filter((name) => name && name !== ex.inventor);
  if (others.length < 2) return null;
  const wrong = shuffle(others).slice(0, 2);
  return {
    text: `Qui est à l’origine de « ${ex.title} » ?`,
    answer: `C’était : ${ex.inventor}.`,
    options: shuffle([
      { label: ex.inventor, correct: true },
      ...wrong.map((label) => ({ label, correct: false })),
    ]),
  };
}

export function makeQuestion(ex: Exhibit, all: readonly Exhibit[]): Question {
  const preferYear = Math.random() < 0.55;
  const q = preferYear
    ? yearQuestion(ex) ?? inventorQuestion(ex, all)
    : inventorQuestion(ex, all) ?? yearQuestion(ex);
  // Last resort for odd data (year far outside the range and a single inventor): still 3 choices.
  return q ?? {
    text: `En quelle année : « ${ex.title} » ?`,
    answer: `C’était en ${ex.year}.`,
    options: shuffle([ex.year, ex.year - 3, ex.year + 4].map((y) => ({ label: String(y), correct: y === ex.year }))),
  };
}

// Feedback lines, in ECHO's voice (public/monde/js/story.js).
export const ECHO = {
  spinning: 'La roue tourne…',
  landed: (roomName: string) => `La roue s’arrête sur ${roomName}.`,
  right: (ex: Exhibit) => `Exact. ${ex.summary}`,
  wrong: (answer: string, ex: Exhibit) => `Non : ${answer} ${ex.summary}`,
  follow: (roomName: string) => `Sa vitrine est dans la salle ${roomName}.`,
};
