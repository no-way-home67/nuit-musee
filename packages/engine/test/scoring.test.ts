import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { EASY_CONFIDENCE, LEVEL_CONFIG, confidencePayout } from '../src/scoring';

const close = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThan(1e-9);

describe('confidencePayout vectors (stake 10)', () => {
  const rows: Array<[number, number, number]> = [
    // confidence, correct payout, wrong payout (mercy 1)
    [0.5, 0, 0],
    [0.6, 3.6, -4.4],
    [0.8, 8.4, -15.6],
    [0.95, 9.9, -26.1],
    [1.0, 10, -30],
  ];

  it.each(rows)('mercy 1 at confidence %s', (c, win, loss) => {
    close(confidencePayout(c, true, 10, 1), win);
    close(confidencePayout(c, false, 10, 1), loss);
  });

  it('softens only losses with mercy 0.5', () => {
    close(confidencePayout(0.6, false, 10, 0.5), -2.2);
    close(confidencePayout(0.8, false, 10, 0.5), -7.8);
    close(confidencePayout(0.95, false, 10, 0.5), -13.05);
    close(confidencePayout(1, false, 10, 0.5), -15);
  });

  it('softens only losses with mercy 0.75', () => {
    close(confidencePayout(0.6, false, 10, 0.75), -3.3);
    close(confidencePayout(0.8, false, 10, 0.75), -11.7);
    close(confidencePayout(0.95, false, 10, 0.75), -19.575);
    close(confidencePayout(1, false, 10, 0.75), -22.5);
  });

  it('never reduces a correct answer with mercy', () => {
    for (const c of [0.5, 0.6, 0.8, 0.95, 1]) {
      close(confidencePayout(c, true, 10, 0.5), confidencePayout(c, true, 10, 1));
    }
  });

  it('returns positive zero at confidence 0.5', () => {
    expect(Object.is(confidencePayout(0.5, true, 10, 1), 0)).toBe(true);
    expect(Object.is(confidencePayout(0.5, false, 10, 0.5), 0)).toBe(true);
  });
});

describe('confidencePayout input validation', () => {
  it('rejects out-of-range or non-finite confidence', () => {
    expect(() => confidencePayout(0.49, true, 10, 1)).toThrow(RangeError);
    expect(() => confidencePayout(1.01, true, 10, 1)).toThrow(RangeError);
    expect(() => confidencePayout(Number.NaN, true, 10, 1)).toThrow(RangeError);
  });

  it('rejects a non-positive stake and an invalid mercy factor', () => {
    expect(() => confidencePayout(0.8, true, 0, 1)).toThrow(RangeError);
    expect(() => confidencePayout(0.8, true, -5, 1)).toThrow(RangeError);
    expect(() => confidencePayout(0.8, true, 10, 0)).toThrow(RangeError);
    expect(() => confidencePayout(0.8, true, 10, 1.5)).toThrow(RangeError);
  });
});

describe('confidencePayout properties', () => {
  const conf = fc.double({ min: 0.5, max: 1, noNaN: true });
  const mercy = fc.constantFrom(0.5, 0.75, 1);
  const stake = fc.constantFrom(5, 10, 20);
  const eps = 1e-9;

  it('stays within [-3 * stake * mercy, stake]', () => {
    fc.assert(
      fc.property(conf, fc.boolean(), stake, mercy, (c, ok, s, m) => {
        const p = confidencePayout(c, ok, s, m);
        expect(p).toBeLessThanOrEqual(s + eps);
        expect(p).toBeGreaterThanOrEqual(-3 * s * m - eps);
      }),
    );
  });

  it('is monotonic in confidence (non-decreasing if correct, non-increasing if wrong)', () => {
    fc.assert(
      fc.property(conf, conf, stake, mercy, (a, b, s, m) => {
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        expect(confidencePayout(lo, true, s, m)).toBeLessThanOrEqual(confidencePayout(hi, true, s, m) + eps);
        expect(confidencePayout(lo, false, s, m)).toBeGreaterThanOrEqual(confidencePayout(hi, false, s, m) - eps);
      }),
    );
  });
});

/** Expected payout per unit stake when the learner is right with probability p. */
function expected(p: number, c: number, mercy: number): number {
  return p * confidencePayout(c, true, 1, mercy) + (1 - p) * confidencePayout(c, false, 1, mercy);
}

function bestConfidence(p: number, mercy: number, step: number): { c: number; ev: number } {
  let best = { c: 0.5, ev: expected(p, 0.5, mercy) };
  const n = Math.round(0.5 / step);
  for (let i = 0; i <= n; i++) {
    const c = Math.min(1, 0.5 + i * step);
    const ev = expected(p, c, mercy);
    if (ev > best.ev) best = { c, ev };
  }
  return best;
}

describe('proper scoring rule', () => {
  it('rewards honest confidence when mercy is 1 (argmax equals p)', () => {
    for (const p of [0.55, 0.7, 0.8, 0.9]) {
      expect(Math.abs(bestConfidence(p, 1, 0.001).c - p)).toBeLessThanOrEqual(0.01);
    }
  });

  it('shifts the optimum upward with mercy (docs/18 table)', () => {
    expect(Math.abs(bestConfidence(0.7, 0.5, 0.001).c - 0.824)).toBeLessThanOrEqual(0.01);
    expect(Math.abs(bestConfidence(0.8, 0.75, 0.001).c - 0.842)).toBeLessThanOrEqual(0.01);
  });

  it('bounds the gain of a blind 50% guesser on binary items', () => {
    expect(Math.abs(bestConfidence(0.5, 0.5, 0.001).ev - 0.083)).toBeLessThanOrEqual(0.005);
    expect(Math.abs(bestConfidence(0.5, 0.75, 0.001).ev - 0.018)).toBeLessThanOrEqual(0.005);
  });
});

describe('level configuration', () => {
  it('matches docs/18', () => {
    expect(LEVEL_CONFIG.easy).toEqual({ stake: 5, mercy: 0.5 });
    expect(LEVEL_CONFIG.intermediate).toEqual({ stake: 10, mercy: 0.75 });
    expect(LEVEL_CONFIG.advanced).toEqual({ stake: 20, mercy: 1 });
    expect(EASY_CONFIDENCE).toEqual({ low: 0.6, medium: 0.8, allIn: 0.95 });
  });
});
