/** Numeric helpers (docs/18 section 0). */

export function assertFinite(x: number, name = 'value'): void {
  if (!Number.isFinite(x)) {
    throw new RangeError(`${name} must be a finite number, got ${String(x)}`);
  }
}

export function clamp(x: number, lo: number, hi: number): number {
  assertFinite(x, 'x');
  assertFinite(lo, 'lo');
  assertFinite(hi, 'hi');
  if (lo > hi) {
    throw new RangeError(`lo (${lo}) must not exceed hi (${hi})`);
  }
  return Math.min(Math.max(x, lo), hi);
}

/** Rounds half away from zero: 2.5 -> 3, -2.5 -> -3. Never returns negative zero. */
export function roundHalfAway(x: number): number {
  assertFinite(x, 'x');
  const rounded = Math.sign(x) * Math.floor(Math.abs(x) + 0.5);
  return rounded === 0 ? 0 : rounded;
}
