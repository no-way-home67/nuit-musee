import { describe, expect, it } from 'vitest';
import { assertFinite, clamp, roundHalfAway } from '../src/numeric';

describe('roundHalfAway', () => {
  it('rounds half away from zero', () => {
    expect(roundHalfAway(2.5)).toBe(3);
    expect(roundHalfAway(-2.5)).toBe(-3);
    expect(roundHalfAway(0.4)).toBe(0);
    expect(roundHalfAway(64.5)).toBe(65);
    expect(roundHalfAway(3.5)).toBe(4);
    expect(roundHalfAway(-3.4)).toBe(-3);
  });

  it('returns positive zero for small negative values', () => {
    expect(Object.is(roundHalfAway(-0.4), 0)).toBe(true);
    expect(Object.is(roundHalfAway(-0), 0)).toBe(true);
  });

  it('throws for non-finite input', () => {
    expect(() => roundHalfAway(Number.NaN)).toThrow(RangeError);
  });
});

describe('clamp', () => {
  it('clamps below, above and inside', () => {
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('throws when bounds are inverted or inputs are not finite', () => {
    expect(() => clamp(1, 5, 0)).toThrow(RangeError);
    expect(() => clamp(Number.NaN, 0, 1)).toThrow(RangeError);
  });
});

describe('assertFinite', () => {
  it('throws on NaN and infinities', () => {
    expect(() => assertFinite(Number.NaN)).toThrow(RangeError);
    expect(() => assertFinite(Infinity)).toThrow(RangeError);
    expect(() => assertFinite(-Infinity)).toThrow(RangeError);
  });

  it('accepts finite numbers', () => {
    expect(() => assertFinite(0)).not.toThrow();
    expect(() => assertFinite(-12.5, 'amount')).not.toThrow();
  });
});
