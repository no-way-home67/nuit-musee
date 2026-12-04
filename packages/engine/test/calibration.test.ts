import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  brier,
  coachClass,
  ece,
  emptyCalibration,
  overconfidence,
  recordCalibration,
} from '../src/calibration';
import type { CalibrationState } from '../src/types';

/** Record `n` answers at one confidence with `k` of them correct. */
function batch(state: CalibrationState, confidence: number, n: number, k: number, group = 'g'): CalibrationState {
  let s = state;
  for (let i = 0; i < n; i++) {
    s = recordCalibration(s, confidence, i < k, group);
  }
  return s;
}

const workedExample = (): CalibrationState =>
  batch(batch(batch(emptyCalibration(), 0.6, 10, 5), 0.8, 20, 13), 0.95, 10, 7);

describe('worked example (docs/18 section 6)', () => {
  it('computes overconfidence and ECE of 0.1625', () => {
    const cal = workedExample();
    expect(cal.n).toBe(40);
    expect(overconfidence(cal)).toBeCloseTo(0.1625, 10);
    expect(ece(cal)).toBeCloseTo(0.1625, 10);
  });

  it('computes the Brier score from the individual answers', () => {
    expect(brier(workedExample())).toBeCloseTo(0.258125, 10);
  });
});

describe('Brier score', () => {
  it('is 0.25 for a learner who always says 0.5 and is right half the time', () => {
    expect(brier(batch(emptyCalibration(), 0.5, 10, 5))).toBeCloseTo(0.25, 10);
  });

  it('is 0 for confident, correct answers', () => {
    expect(brier(batch(emptyCalibration(), 1, 5, 5))).toBe(0);
  });

  it('is 0 with no answers', () => {
    expect(brier(emptyCalibration())).toBe(0);
    expect(ece(emptyCalibration())).toBe(0);
    expect(overconfidence(emptyCalibration())).toBe(0);
  });
});

describe('binning', () => {
  it('places boundary confidences in the right bins', () => {
    const counts = (c: number) => recordCalibration(emptyCalibration(), c, true, 'g').bins.map((b) => b.n);
    expect(counts(0.5)).toEqual([1, 0, 0, 0, 0]);
    expect(counts(0.6)).toEqual([0, 1, 0, 0, 0]);
    expect(counts(0.7)).toEqual([0, 0, 1, 0, 0]);
    expect(counts(0.8)).toEqual([0, 0, 0, 1, 0]);
    expect(counts(0.9)).toEqual([0, 0, 0, 0, 1]);
    expect(counts(1)).toEqual([0, 0, 0, 0, 1]);
  });

  it('rejects confidence outside [0.5, 1]', () => {
    expect(() => recordCalibration(emptyCalibration(), 0.4, true, 'g')).toThrow(RangeError);
    expect(() => recordCalibration(emptyCalibration(), 1.2, true, 'g')).toThrow(RangeError);
  });

  it('keeps the total equal to the sum of bin counts', () => {
    fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.double({ min: 0.5, max: 1, noNaN: true }), fc.boolean()), { maxLength: 80 }),
        (answers) => {
          let s = emptyCalibration();
          for (const [c, ok] of answers) s = recordCalibration(s, c, ok, 'g');
          expect(s.bins.reduce((sum, b) => sum + b.n, 0)).toBe(s.n);
          expect(s.n).toBe(answers.length);
        },
      ),
    );
  });

  it('tracks groups separately', () => {
    let s = recordCalibration(emptyCalibration(), 0.8, true, 'risk');
    s = recordCalibration(s, 0.6, false, 'immunite');
    expect(Object.keys(s.byGroup).sort()).toEqual(['immunite', 'risk']);
    expect(s.byGroup.risk?.n).toBe(1);
  });

  it('does not mutate the previous state', () => {
    const before = emptyCalibration();
    recordCalibration(before, 0.8, true, 'g');
    expect(before.n).toBe(0);
  });
});

describe('coachClass', () => {
  it('says "too early" under 10 answers', () => {
    expect(coachClass(batch(emptyCalibration(), 0.9, 9, 0))).toBe('too-early');
  });

  it('classifies calibration by overconfidence', () => {
    expect(coachClass(batch(emptyCalibration(), 0.8, 20, 16))).toBe('well-calibrated');
    expect(coachClass(batch(emptyCalibration(), 0.8, 20, 14))).toBe('slightly-over');
    expect(coachClass(batch(emptyCalibration(), 0.8, 20, 11))).toBe('clearly-over');
    expect(coachClass(batch(emptyCalibration(), 0.6, 20, 14))).toBe('slightly-under');
    expect(coachClass(batch(emptyCalibration(), 0.6, 20, 17))).toBe('clearly-under');
  });
});
