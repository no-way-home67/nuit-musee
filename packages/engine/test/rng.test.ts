import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRng, seedFromCrypto } from '../src/rng';

function draw(seed: number, n: number): number[] {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => rng.next());
}

describe('createRng', () => {
  it('gives the same first values for the same seed', () => {
    expect(draw(42, 5)).toEqual(draw(42, 5));
  });

  it('gives different values for different seeds', () => {
    expect(draw(1, 5)).not.toEqual(draw(2, 5));
  });

  it('keeps every value in [0, 1)', () => {
    for (const v of draw(7, 10_000)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('has a mean close to 0.5 over 10 000 draws', () => {
    const values = draw(123, 10_000);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    expect(Math.abs(mean - 0.5)).toBeLessThan(0.02);
  });
});

describe('seedFromCrypto', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns an unsigned 32-bit integer', () => {
    const seed = seedFromCrypto();
    expect(Number.isInteger(seed)).toBe(true);
    expect(seed).toBeGreaterThanOrEqual(0);
    expect(seed).toBeLessThan(2 ** 32);
  });

  it('throws when no crypto source exists', () => {
    vi.stubGlobal('crypto', undefined);
    expect(() => seedFromCrypto()).toThrow('No crypto source');
  });
});
