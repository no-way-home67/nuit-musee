/** Seeded random number generator (mulberry32). Randomness is injected, never global. */

export interface Rng {
  /** Next float in [0, 1). */
  next(): number;
}

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return {
    next(): number {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

/** Production seed from the platform crypto source. Not used in tests. */
export function seedFromCrypto(): number {
  const c = (globalThis as { crypto?: { getRandomValues(a: Uint32Array): Uint32Array } }).crypto;
  if (!c) {
    throw new Error('No crypto source available to seed the generator');
  }
  return c.getRandomValues(new Uint32Array(1))[0] ?? 0;
}
