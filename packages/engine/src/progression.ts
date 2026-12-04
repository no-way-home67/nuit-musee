import { assertFinite } from './numeric';
import type { Level } from './types';

// ---------- XP and ranks (docs/18 section 10) ----------

export type XpEvent = 'lesson' | 'table' | 'boss' | 'failed';

const BASE_XP: Readonly<Record<XpEvent, number>> = { lesson: 20, table: 30, boss: 100, failed: 0 };
const REPEAT_XP_FACTOR = 0.25;

/** XP for an event: full on the first completion, floor(25%) on repeats, nothing for a failure. */
export function xpForEvent(event: XpEvent, firstTime: boolean): number {
  const base = BASE_XP[event];
  return firstTime ? base : Math.floor(base * REPEAT_XP_FACTOR);
}

export type RankId = 'intern' | 'resident' | 'attending' | 'chief' | 'high-roller';

export const RANK_THRESHOLDS: ReadonlyArray<{ readonly id: RankId; readonly xp: number }> = [
  { id: 'intern', xp: 0 },
  { id: 'resident', xp: 150 },
  { id: 'attending', xp: 400 },
  { id: 'chief', xp: 800 },
  { id: 'high-roller', xp: 1500 },
];

export function rankForXp(xp: number): RankId {
  assertFinite(xp, 'xp');
  if (xp < 0) {
    throw new RangeError(`xp must not be negative, got ${xp}`);
  }
  let rank: RankId = 'intern';
  for (const threshold of RANK_THRESHOLDS) {
    if (xp >= threshold.xp) rank = threshold.id;
  }
  return rank;
}

// ---------- Streaks on local calendar days ----------

export interface Streak {
  current: number;
  best: number;
  /** Local calendar day of the last activity, `YYYY-MM-DD`. */
  lastActiveDay: string | null;
}

const DAY_MS = 86_400_000;

/** Calendar day number (UTC arithmetic on the date parts, so daylight-saving changes cannot skew it). */
function dayNumber(day: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) {
    throw new RangeError(`expected a YYYY-MM-DD date, got "${day}"`);
  }
  const [, y, m, d] = match;
  const ms = Date.UTC(Number(y), Number(m) - 1, Number(d));
  return ms / DAY_MS;
}

/**
 * Updates the streak for activity on `today`. Same day: unchanged. Next day: +1. One missed day:
 * continues if a pause is available (and reports that it was used), otherwise restarts at 1.
 * A date earlier than the last active day never lowers the streak.
 */
export function streakAfter(
  streak: Streak,
  today: string,
  pauseAvailable: boolean,
): { streak: Streak; pauseUsed: boolean } {
  const todayNumber = dayNumber(today);
  if (streak.lastActiveDay === null) {
    return { streak: { current: 1, best: Math.max(streak.best, 1), lastActiveDay: today }, pauseUsed: false };
  }
  const gap = todayNumber - dayNumber(streak.lastActiveDay);
  if (gap <= 0) {
    return { streak, pauseUsed: false };
  }
  let current = 1;
  let pauseUsed = false;
  if (gap === 1) {
    current = streak.current + 1;
  } else if (gap === 2 && pauseAvailable) {
    current = streak.current + 1;
    pauseUsed = true;
  }
  return { streak: { current, best: Math.max(streak.best, current), lastActiveDay: today }, pauseUsed };
}

// ---------- Level unlocking (docs/18 section 11) ----------

export interface UnlockFacts {
  /** Prerequisite rooms completed (or none required). */
  prerequisitesMet: boolean;
  /** Levels whose table has been passed. */
  cleared: Partial<Record<Level, boolean>>;
  /** Levels unlocked by a successful "challenge this level" attempt. */
  challengePassed: Partial<Record<Level, boolean>>;
  /** Result of the buy-in placement, if taken. */
  placement: Level | null;
}

const LEVEL_ORDER: Readonly<Record<Level, number>> = { easy: 0, intermediate: 1, advanced: 2 };

/** Whether a level is open right now. Callers keep unlocks monotonic by never removing an unlocked level. */
export function levelUnlocked(level: Level, facts: UnlockFacts): boolean {
  if (!facts.prerequisitesMet) return false;
  if (level === 'easy') return true;
  if (facts.challengePassed[level]) return true;
  const placedAtLeast = facts.placement !== null && LEVEL_ORDER[facts.placement] >= LEVEL_ORDER[level];
  const previous: Level = level === 'advanced' ? 'intermediate' : 'easy';
  return Boolean(facts.cleared[previous]) || placedAtLeast;
}
