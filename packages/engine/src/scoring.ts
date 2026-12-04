import { assertFinite } from './numeric';
import type { Level } from './types';

/** Base stake and mercy factor per level (docs/18 section 1). */
export const LEVEL_CONFIG: Readonly<Record<Level, { readonly stake: number; readonly mercy: number }>> = {
  easy: { stake: 5, mercy: 0.5 },
  intermediate: { stake: 10, mercy: 0.75 },
  advanced: { stake: 20, mercy: 1 },
};

/** Easy-level confidence buttons. */
export const EASY_CONFIDENCE = { low: 0.6, medium: 0.8, allIn: 0.95 } as const;

/** Reference Brier score of a 50% forecast. */
const BASELINE = 0.25;

/**
 * Chips for one hand from a proper scoring rule (docs/18 section 1.2).
 * confidence: probability (0.5 to 1) that the chosen answer is right.
 * Losses are softened by the mercy factor (0 < mercy <= 1); gains are not.
 */
export function confidencePayout(
  confidence: number,
  correct: boolean,
  stake: number,
  mercy: number,
): number {
  assertFinite(confidence, 'confidence');
  assertFinite(stake, 'stake');
  assertFinite(mercy, 'mercy');
  if (confidence < 0.5 || confidence > 1) {
    throw new RangeError(`confidence must be within [0.5, 1], got ${confidence}`);
  }
  if (stake <= 0) {
    throw new RangeError(`stake must be positive, got ${stake}`);
  }
  if (mercy <= 0 || mercy > 1) {
    throw new RangeError(`mercy must be within (0, 1], got ${mercy}`);
  }
  const outcome = correct ? 1 : 0;
  const brier = (confidence - outcome) ** 2;
  const raw = (BASELINE - brier) / BASELINE;
  const payout = raw >= 0 ? stake * raw : stake * raw * mercy;
  return payout === 0 ? 0 : payout;
}
