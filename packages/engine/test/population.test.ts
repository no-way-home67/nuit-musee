import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { naturalFrequencies, posteriorFromOdds } from '../src/population';

const caseA = { population: 1000, prevalence: 0.01, sensitivity: 0.9, falsePositiveRate: 0.09 };
const caseB = { population: 1000, prevalence: 0.1, sensitivity: 0.9, falsePositiveRate: 0.09 };

describe('natural frequencies (docs/18 section 7.1)', () => {
  it('case A: prevalence 1%', () => {
    const r = naturalFrequencies(caseA);
    expect(r).toMatchObject({ sick: 10, tp: 9, fn: 1, healthy: 990, fp: 89, tn: 901, positives: 98 });
    expect(r.ppv).toBeCloseTo(9 / 98, 10);
    expect(r.ppv).toBeCloseTo(0.0918, 3);
    expect(r.npv).toBeCloseTo(901 / 902, 10);
  });

  it('case B: prevalence 10%', () => {
    const r = naturalFrequencies(caseB);
    expect(r).toMatchObject({ sick: 100, tp: 90, fn: 10, fp: 81, tn: 819, positives: 171 });
    expect(r.ppv).toBeCloseTo(90 / 171, 10);
    expect(r.ppv).toBeCloseTo(0.526, 3);
    expect(r.npv).toBeCloseTo(819 / 829, 10);
  });

  it('always adds up', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(100, 1000, 10000),
        fc.double({ min: 0.01, max: 0.5, noNaN: true }),
        fc.double({ min: 0.5, max: 0.99, noNaN: true }),
        fc.double({ min: 0.01, max: 0.3, noNaN: true }),
        (population, prevalence, sensitivity, falsePositiveRate) => {
          const r = naturalFrequencies({ population, prevalence, sensitivity, falsePositiveRate });
          expect(r.tp + r.fn).toBe(r.sick);
          expect(r.fp + r.tn).toBe(r.healthy);
          expect(r.sick + r.healthy).toBe(population);
          expect(r.positives).toBe(r.tp + r.fp);
          expect(r.ppv).toBeGreaterThanOrEqual(0);
          expect(r.ppv).toBeLessThanOrEqual(1);
        },
      ),
    );
  });

  it('agrees with the odds form for case A (about 9.2%)', () => {
    const exact = (0.01 * 0.9) / (0.01 * 0.9 + 0.99 * 0.09);
    expect(posteriorFromOdds(0.01, 0.9, 0.09)).toBeCloseTo(exact, 12);
    expect(posteriorFromOdds(0.01, 0.9, 0.09)).toBeCloseTo(0.0917, 3);
    expect(Math.abs(naturalFrequencies(caseA).ppv - posteriorFromOdds(0.01, 0.9, 0.09))).toBeLessThan(0.002);
  });

  it('rejects invalid parameters', () => {
    expect(() => naturalFrequencies({ ...caseA, population: 500 })).toThrow(RangeError);
    expect(() => naturalFrequencies({ ...caseA, prevalence: 0 })).toThrow(RangeError);
    expect(() => naturalFrequencies({ ...caseA, prevalence: 1 })).toThrow(RangeError);
    expect(() => naturalFrequencies({ ...caseA, sensitivity: Number.NaN })).toThrow(RangeError);
    expect(() => naturalFrequencies({ ...caseA, falsePositiveRate: 1.2 })).toThrow(RangeError);
  });

  it('rejects scenarios that would have no negative results', () => {
    expect(() =>
      naturalFrequencies({ population: 100, prevalence: 0.01, sensitivity: 0.99, falsePositiveRate: 0.999 }),
    ).toThrow(RangeError);
  });

  it('rejects scenarios that would have no positive results', () => {
    expect(() =>
      naturalFrequencies({ population: 100, prevalence: 0.01, sensitivity: 0.1, falsePositiveRate: 0.001 }),
    ).toThrow(RangeError);
  });
});
