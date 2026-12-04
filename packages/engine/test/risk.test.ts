import { describe, expect, it } from 'vitest';
import { herdCoverage, riskMeasures } from '../src/risk';

describe('riskMeasures (docs/18 section 7.2)', () => {
  it('2 in 1000 to 1 in 1000: halved relative risk, tiny absolute change', () => {
    const r = riskMeasures(0.002, 0.001);
    expect(r.rrr).toBeCloseTo(0.5, 10);
    expect(r.arr).toBeCloseTo(0.001, 10);
    expect(r.nnt).toBeCloseTo(1000, 6);
    expect(r.beneficial).toBe(true);
  });

  it('20 in 1000 to 10 in 1000', () => {
    const r = riskMeasures(0.02, 0.01);
    expect(r.rrr).toBeCloseTo(0.5, 10);
    expect(r.arr).toBeCloseTo(0.01, 10);
    expect(r.nnt).toBeCloseTo(100, 6);
  });

  it('flags no benefit when the treated risk is not lower', () => {
    const same = riskMeasures(0.01, 0.01);
    expect(same.beneficial).toBe(false);
    expect(same.nnt).toBeNull();
    expect(riskMeasures(0.01, 0.02).beneficial).toBe(false);
  });

  it('rejects risks outside the valid range', () => {
    expect(() => riskMeasures(0, 0)).toThrow(RangeError);
    expect(() => riskMeasures(1.5, 0.1)).toThrow(RangeError);
    expect(() => riskMeasures(0.1, -0.1)).toThrow(RangeError);
    expect(() => riskMeasures(Number.NaN, 0.1)).toThrow(RangeError);
  });
});

describe('herdCoverage (docs/18 section 7.3)', () => {
  it('threshold is 1 - 1/R0', () => {
    expect(herdCoverage(2, 1).threshold).toBeCloseTo(0.5, 10);
    expect(herdCoverage(5, 1).threshold).toBeCloseTo(0.8, 10);
    expect(herdCoverage(12, 1).threshold).toBeCloseTo(0.9167, 4);
  });

  it('divides by vaccine effectiveness', () => {
    expect(herdCoverage(12, 0.95).coverageNeeded).toBeCloseTo(0.9649, 4);
    expect(herdCoverage(2, 0.9).coverageNeeded).toBeCloseTo(0.5556, 4);
    expect(herdCoverage(18, 0.95).coverageNeeded).toBeCloseTo(0.994, 3);
  });

  it('flags coverage above 100% as not achievable', () => {
    const r = herdCoverage(12, 0.9);
    expect(r.coverageNeeded).toBeGreaterThan(1);
    expect(r.achievable).toBe(false);
    expect(herdCoverage(12, 0.95).achievable).toBe(true);
  });

  it('needs no coverage when R0 is at most 1', () => {
    expect(herdCoverage(1, 0.9)).toEqual({ threshold: 0, coverageNeeded: 0, achievable: true });
    expect(herdCoverage(0.5, 0.9).threshold).toBe(0);
  });

  it('rejects invalid inputs', () => {
    expect(() => herdCoverage(0, 0.9)).toThrow(RangeError);
    expect(() => herdCoverage(5, 0)).toThrow(RangeError);
    expect(() => herdCoverage(5, 1.1)).toThrow(RangeError);
  });
});
