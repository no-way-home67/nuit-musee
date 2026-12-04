import { describe, expect, it } from 'vitest';
import { levelUnlocked, rankForXp, streakAfter, xpForEvent } from '../src/progression';
import type { Streak } from '../src/progression';

describe('xpForEvent (docs/18 section 10)', () => {
  it('awards 20, 30 and 100 on first completion', () => {
    expect(xpForEvent('lesson', true)).toBe(20);
    expect(xpForEvent('table', true)).toBe(30);
    expect(xpForEvent('boss', true)).toBe(100);
  });

  it('awards floor(25%) on repeats', () => {
    expect(xpForEvent('lesson', false)).toBe(5);
    expect(xpForEvent('table', false)).toBe(7);
    expect(xpForEvent('boss', false)).toBe(25);
  });

  it('awards nothing for a failed table', () => {
    expect(xpForEvent('failed', true)).toBe(0);
    expect(xpForEvent('failed', false)).toBe(0);
  });
});

describe('rankForXp', () => {
  it.each([
    [0, 'intern'],
    [149, 'intern'],
    [150, 'resident'],
    [399, 'resident'],
    [400, 'attending'],
    [799, 'attending'],
    [800, 'chief'],
    [1499, 'chief'],
    [1500, 'high-roller'],
    [99_999, 'high-roller'],
  ])('%s XP is %s', (xp, rank) => {
    expect(rankForXp(xp)).toBe(rank);
  });

  it('rejects negative or non-finite XP', () => {
    expect(() => rankForXp(-1)).toThrow(RangeError);
    expect(() => rankForXp(Number.NaN)).toThrow(RangeError);
  });
});

describe('streakAfter (local calendar days)', () => {
  const streak = (current: number, lastActiveDay: string | null, best = current): Streak => ({ current, best, lastActiveDay });

  it('starts at 1 on the first activity', () => {
    expect(streakAfter(streak(0, null), '2026-12-03', false).streak).toEqual({ current: 1, best: 1, lastActiveDay: '2026-12-03' });
  });

  it('leaves the streak unchanged on the same day', () => {
    const r = streakAfter(streak(3, '2026-12-03'), '2026-12-03', true);
    expect(r.streak.current).toBe(3);
    expect(r.pauseUsed).toBe(false);
  });

  it('adds one on the next day', () => {
    const r = streakAfter(streak(3, '2026-12-03'), '2026-12-04', false);
    expect(r.streak).toEqual({ current: 4, best: 4, lastActiveDay: '2026-12-04' });
    expect(r.pauseUsed).toBe(false);
  });

  it('keeps the streak and uses the pause after one missed day', () => {
    const r = streakAfter(streak(3, '2026-12-03'), '2026-12-05', true);
    expect(r.streak.current).toBe(4);
    expect(r.pauseUsed).toBe(true);
  });

  it('resets to 1 after one missed day without a pause, keeping the best', () => {
    const r = streakAfter(streak(3, '2026-12-03'), '2026-12-05', false);
    expect(r.streak).toEqual({ current: 1, best: 3, lastActiveDay: '2026-12-05' });
    expect(r.pauseUsed).toBe(false);
  });

  it('resets to 1 after two or more missed days even with a pause', () => {
    const r = streakAfter(streak(5, '2026-12-03'), '2026-12-07', true);
    expect(r.streak.current).toBe(1);
    expect(r.pauseUsed).toBe(false);
  });

  it('never reduces the streak when the date goes backwards', () => {
    const r = streakAfter(streak(4, '2026-12-10'), '2026-12-03', true);
    expect(r.streak).toEqual(streak(4, '2026-12-10'));
  });

  it('counts calendar days across daylight-saving changes', () => {
    expect(streakAfter(streak(2, '2026-03-28'), '2026-03-29', false).streak.current).toBe(3);
    expect(streakAfter(streak(2, '2026-10-24'), '2026-10-25', false).streak.current).toBe(3);
    expect(streakAfter(streak(2, '2026-12-31'), '2027-01-01', false).streak.current).toBe(3);
  });

  it('rejects malformed dates', () => {
    expect(() => streakAfter(streak(0, null), '03/12/2026', false)).toThrow(RangeError);
  });
});

describe('levelUnlocked (docs/18 section 11)', () => {
  const facts = (over: Partial<Parameters<typeof levelUnlocked>[1]> = {}) => ({
    prerequisitesMet: true,
    cleared: {},
    challengePassed: {},
    placement: null,
    ...over,
  });

  it('Easy needs the module prerequisites', () => {
    expect(levelUnlocked('easy', facts())).toBe(true);
    expect(levelUnlocked('easy', facts({ prerequisitesMet: false }))).toBe(false);
  });

  it('Intermediate unlocks by clearing Easy, by placement, or by a successful challenge', () => {
    expect(levelUnlocked('intermediate', facts())).toBe(false);
    expect(levelUnlocked('intermediate', facts({ cleared: { easy: true } }))).toBe(true);
    expect(levelUnlocked('intermediate', facts({ placement: 'intermediate' }))).toBe(true);
    expect(levelUnlocked('intermediate', facts({ placement: 'advanced' }))).toBe(true);
    expect(levelUnlocked('intermediate', facts({ placement: 'easy' }))).toBe(false);
    expect(levelUnlocked('intermediate', facts({ challengePassed: { intermediate: true } }))).toBe(true);
  });

  it('Advanced unlocks by clearing Intermediate, by an advanced placement, or by a challenge', () => {
    expect(levelUnlocked('advanced', facts({ cleared: { easy: true } }))).toBe(false);
    expect(levelUnlocked('advanced', facts({ cleared: { intermediate: true } }))).toBe(true);
    expect(levelUnlocked('advanced', facts({ placement: 'advanced' }))).toBe(true);
    expect(levelUnlocked('advanced', facts({ placement: 'intermediate' }))).toBe(false);
    expect(levelUnlocked('advanced', facts({ challengePassed: { advanced: true } }))).toBe(true);
  });

  it('nothing unlocks while prerequisites are missing', () => {
    const locked = facts({ prerequisitesMet: false, cleared: { easy: true, intermediate: true }, placement: 'advanced' });
    expect(levelUnlocked('intermediate', locked)).toBe(false);
    expect(levelUnlocked('advanced', locked)).toBe(false);
  });
});
