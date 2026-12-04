import { describe, expect, it } from 'vitest';
import { createRng } from '../src/rng';
import { itemScore, selectItems } from '../src/selection';
import type { SkillState } from '../src/types';

const DAY = 86_400_000;
const NOW = 100 * DAY;

/** A skill seen just now (no due-ness, not novel) with the given mastery. */
const seen = (value: number): SkillState => ({ value, n: 3, lastSeenAt: NOW, stabilityDays: 1, dueAt: NOW + DAY });

const item = (id: string) => ({ itemId: id, skill: `skill-${id}` });
const skillsFor = (masteries: Record<string, number>): Record<string, SkillState> =>
  Object.fromEntries(Object.entries(masteries).map(([id, m]) => [`skill-${id}`, seen(m)]));

const greedy = { epsilon: 0 };

describe('itemScore', () => {
  it('combines mastery, due-ness and novelty (docs/18 section 4.3)', () => {
    expect(itemScore(0.2, 0.5, 1)).toBeCloseTo(0.7, 10);
  });

  it('stays within [0, 0.95]', () => {
    expect(itemScore(1, 0, 0)).toBe(0);
    expect(itemScore(0, 1, 1)).toBeCloseTo(0.95, 10);
  });
});

describe('selectItems', () => {
  const candidates = ['A', 'B', 'C', 'D'].map(item);
  const skills = skillsFor({ A: 0.4, B: 0.5, C: 0.6, D: 0.8 });

  it('with epsilon 0 returns items in descending score order', () => {
    const picked = selectItems(candidates, skills, NOW, createRng(1), 3, greedy);
    expect(picked.map((c) => c.itemId)).toEqual(['A', 'B', 'C']);
  });

  it('never returns items already in the current table', () => {
    const picked = selectItems(candidates, skills, NOW, createRng(1), 3, { ...greedy, exclude: new Set(['A']) });
    expect(picked.map((c) => c.itemId)).not.toContain('A');
    expect(picked).toHaveLength(3);
  });

  it('excludes mastered items answered correctly this session', () => {
    const withMastered = [...candidates, item('X')];
    const s = { ...skills, ...skillsFor({ X: 0.95 }) };
    const picked = selectItems(withMastered, s, NOW, createRng(1), 5, { ...greedy, answeredCorrectly: new Set(['X']) });
    expect(picked.map((c) => c.itemId)).not.toContain('X');
  });

  it('keeps a mastered item that was not answered correctly this session when it must widen', () => {
    const withMastered = [...candidates, item('X')];
    const s = { ...skills, ...skillsFor({ X: 0.95 }) };
    const picked = selectItems(withMastered, s, NOW, createRng(1), 5, greedy);
    expect(picked.map((c) => c.itemId)).toContain('X');
  });

  it('prefers the proximal band [0.3, 0.85] when it has enough items', () => {
    const cs = ['A', 'B', 'C', 'D'].map(item);
    const s = skillsFor({ A: 0.5, B: 0.4, C: 0.1, D: 0.95 });
    const picked = selectItems(cs, s, NOW, createRng(1), 2, greedy);
    expect(picked.map((c) => c.itemId)).toEqual(['B', 'A']);
  });

  it('widens beyond the band when there are not enough in-band items', () => {
    const cs = ['A', 'B', 'C', 'D'].map(item);
    const s = skillsFor({ A: 0.5, B: 0.4, C: 0.1, D: 0.95 });
    const picked = selectItems(cs, s, NOW, createRng(1), 4, greedy);
    expect(new Set(picked.map((c) => c.itemId))).toEqual(new Set(['A', 'B', 'C', 'D']));
  });

  it('returns fewer items when fewer candidates remain', () => {
    expect(selectItems(candidates, skills, NOW, createRng(1), 10, greedy)).toHaveLength(4);
  });

  it('treats unknown skills as unseen (novel) and picks them first', () => {
    const picked = selectItems([item('A'), item('NEW')], skillsFor({ A: 0.5 }), NOW, createRng(1), 1, greedy);
    expect(picked[0]?.itemId).toBe('NEW');
  });

  it('breaks ties with the seeded generator and stays deterministic per seed', () => {
    const tied = ['P', 'Q'].map(item);
    const s = skillsFor({ P: 0.5, Q: 0.5 });
    const outcomes = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const a = selectItems(tied, s, NOW, createRng(seed), 1, greedy)[0]?.itemId;
      const b = selectItems(tied, s, NOW, createRng(seed), 1, greedy)[0]?.itemId;
      expect(a).toBe(b);
      outcomes.add(a ?? '');
    }
    expect(outcomes).toEqual(new Set(['P', 'Q']));
  });

  it('is deterministic for a given seed even when exploring', () => {
    const first = selectItems(candidates, skills, NOW, createRng(99), 4, { epsilon: 0.5 });
    const second = selectItems(candidates, skills, NOW, createRng(99), 4, { epsilon: 0.5 });
    expect(first).toEqual(second);
  });

  it('explores about epsilon * 4/5 of the time when at least 5 candidates exist', () => {
    const many = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(item);
    const s = skillsFor({ a: 0.31, b: 0.36, c: 0.42, d: 0.48, e: 0.54, f: 0.6, g: 0.66, h: 0.72 });
    const trials = 5_000;
    let notTop = 0;
    for (let seed = 0; seed < trials; seed++) {
      const first = selectItems(many, s, NOW, createRng(seed), 1, { epsilon: 0.1 })[0];
      if (first?.itemId !== 'a') notTop++;
    }
    const rate = notTop / trials;
    expect(rate).toBeGreaterThan(0.06);
    expect(rate).toBeLessThan(0.1);
  });
});
