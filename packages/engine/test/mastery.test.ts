import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { dueScore, initialSkill, isDue, updateSkill } from '../src/mastery';
import type { SkillState } from '../src/types';

const DAY = 86_400_000;
const round4 = (x: number) => Math.round(x * 10_000) / 10_000;

function replay(correct: boolean[], start: SkillState = initialSkill()): SkillState[] {
  const states: SkillState[] = [];
  let s = start;
  correct.forEach((c, i) => {
    s = updateSkill(s, c, 1000 * (i + 1));
    states.push(s);
  });
  return states;
}

describe('initialSkill', () => {
  it('starts neutral and unseen', () => {
    expect(initialSkill()).toEqual({ value: 0.5, n: 0, lastSeenAt: 0, stabilityDays: 1, dueAt: 0 });
  });
});

describe('mastery moving average (alpha 0.3)', () => {
  it('five correct answers from 0.5 follow the docs/18 trajectory', () => {
    const values = replay([true, true, true, true, true]).map((s) => round4(s.value));
    expect(values).toEqual([0.65, 0.755, 0.8285, 0.88, 0.916]);
  });

  it('three wrong answers from 0.5 follow the docs/18 trajectory', () => {
    const values = replay([false, false, false]).map((s) => round4(s.value));
    expect(values).toEqual([0.35, 0.245, 0.1715]);
  });

  it('stays within [0, 1] for any sequence', () => {
    fc.assert(
      fc.property(fc.array(fc.boolean(), { maxLength: 60 }), (answers) => {
        for (const s of replay(answers)) {
          expect(s.value).toBeGreaterThanOrEqual(0);
          expect(s.value).toBeLessThanOrEqual(1);
        }
      }),
    );
  });

  it('counts observations and records when the skill was last seen', () => {
    const [first, second] = replay([true, false]);
    expect(first?.n).toBe(1);
    expect(second?.n).toBe(2);
    expect(second?.lastSeenAt).toBe(2000);
  });
});

describe('stability and due date', () => {
  it('doubles on correct answers up to 30 days', () => {
    const days = replay([true, true, true, true, true, true]).map((s) => s.stabilityDays);
    expect(days).toEqual([2, 4, 8, 16, 30, 30]);
  });

  it('halves on wrong answers down to 0.5 days', () => {
    const days = replay([false, false, false]).map((s) => s.stabilityDays);
    expect(days).toEqual([0.5, 0.5, 0.5]);
  });

  it('sets dueAt from the last review time and the new stability', () => {
    const [s] = replay([true]);
    expect(s?.dueAt).toBe(1000 + 2 * DAY);
  });
});

describe('due-ness', () => {
  const seen = (): SkillState => ({ value: 0.5, n: 1, lastSeenAt: 0, stabilityDays: 1, dueAt: DAY });

  it.each([
    [0.5, 0.25],
    [1, 0.5],
    [2, 1],
    [3, 1],
  ])('an overdue ratio of %s gives a score of %s', (ratio, score) => {
    expect(dueScore(seen(), ratio * DAY)).toBeCloseTo(score, 10);
  });

  it('is only "due" from a ratio of 1', () => {
    expect(isDue(seen(), 0.99 * DAY)).toBe(false);
    expect(isDue(seen(), DAY)).toBe(true);
  });

  it('never-seen skills have no due-ness and are not due', () => {
    expect(dueScore(initialSkill(), 10 * DAY)).toBe(0);
    expect(isDue(initialSkill(), 10 * DAY)).toBe(false);
  });

  it('treats a clock that went backwards as not yet due', () => {
    expect(dueScore({ ...seen(), lastSeenAt: 5 * DAY }, 0)).toBe(0);
  });
});
