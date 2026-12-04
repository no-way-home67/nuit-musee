import { assertFinite } from './numeric';
import type { CalibrationBin, CalibrationState, GroupCalibration } from './types';

const BIN_COUNT = 5;
/** Minimum answers before any calibration message is shown. */
export const MIN_ANSWERS_FOR_COACH = 10;

export type CoachClass =
  | 'too-early'
  | 'well-calibrated'
  | 'slightly-over'
  | 'clearly-over'
  | 'slightly-under'
  | 'clearly-under';

export function emptyCalibration(): CalibrationState {
  return {
    bins: Array.from({ length: BIN_COUNT }, (): CalibrationBin => ({ n: 0, sumConf: 0, nCorrect: 0 })),
    brierSum: 0,
    n: 0,
    byGroup: {},
  };
}

/** Bin index by literal comparison (floating-point arithmetic would misplace 0.6 and 0.7). */
function binIndex(confidence: number): number {
  if (confidence >= 0.9) return 4;
  if (confidence >= 0.8) return 3;
  if (confidence >= 0.7) return 2;
  if (confidence >= 0.6) return 1;
  return 0;
}

export function recordCalibration(
  cal: CalibrationState,
  confidence: number,
  correct: boolean,
  group: string,
): CalibrationState {
  assertFinite(confidence, 'confidence');
  if (confidence < 0.5 || confidence > 1) {
    throw new RangeError(`confidence must be within [0.5, 1], got ${confidence}`);
  }
  const outcome = correct ? 1 : 0;
  const hand = (confidence - outcome) ** 2;
  const index = binIndex(confidence);

  const bins = cal.bins.map((bin, i) =>
    i === index
      ? { n: bin.n + 1, sumConf: bin.sumConf + confidence, nCorrect: bin.nCorrect + outcome }
      : bin,
  );
  const previous: GroupCalibration = cal.byGroup[group] ?? { n: 0, sumConf: 0, nCorrect: 0, brierSum: 0 };
  return {
    bins,
    brierSum: cal.brierSum + hand,
    n: cal.n + 1,
    byGroup: {
      ...cal.byGroup,
      [group]: {
        n: previous.n + 1,
        sumConf: previous.sumConf + confidence,
        nCorrect: previous.nCorrect + outcome,
        brierSum: previous.brierSum + hand,
      },
    },
  };
}

/** Mean squared error of the stated probabilities (0.25 for always saying 50%). */
export function brier(cal: CalibrationState): number {
  return cal.n === 0 ? 0 : cal.brierSum / cal.n;
}

/** Expected calibration error: weighted gap between confidence and accuracy per bin. */
export function ece(cal: CalibrationState): number {
  if (cal.n === 0) return 0;
  let total = 0;
  for (const bin of cal.bins) {
    if (bin.n === 0) continue;
    total += (bin.n / cal.n) * Math.abs(bin.nCorrect / bin.n - bin.sumConf / bin.n);
  }
  return total;
}

/** Mean confidence minus accuracy. Positive means overconfident. */
export function overconfidence(cal: CalibrationState): number {
  if (cal.n === 0) return 0;
  const sumConf = cal.bins.reduce((sum, bin) => sum + bin.sumConf, 0);
  const nCorrect = cal.bins.reduce((sum, bin) => sum + bin.nCorrect, 0);
  return sumConf / cal.n - nCorrect / cal.n;
}

export function coachClass(cal: CalibrationState): CoachClass {
  if (cal.n < MIN_ANSWERS_FOR_COACH) return 'too-early';
  const o = overconfidence(cal);
  if (Math.abs(o) < 0.05) return 'well-calibrated';
  if (o >= 0.15) return 'clearly-over';
  if (o >= 0.05) return 'slightly-over';
  if (o <= -0.15) return 'clearly-under';
  return 'slightly-under';
}
