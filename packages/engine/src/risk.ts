import { assertFinite } from './numeric';

export interface RiskMeasures {
  /** Relative risk reduction: 1 - treated / baseline. */
  rrr: number;
  /** Absolute risk reduction: baseline - treated. */
  arr: number;
  /** Number needed to treat (1 / arr), or null when there is no benefit. */
  nnt: number | null;
  beneficial: boolean;
}

/** Relative vs absolute risk (docs/18 section 7.2). Risks are probabilities, e.g. 2 in 1000 is 0.002. */
export function riskMeasures(baselineRisk: number, treatedRisk: number): RiskMeasures {
  assertFinite(baselineRisk, 'baselineRisk');
  assertFinite(treatedRisk, 'treatedRisk');
  if (baselineRisk <= 0 || baselineRisk > 1) {
    throw new RangeError(`baselineRisk must be within (0, 1], got ${baselineRisk}`);
  }
  if (treatedRisk < 0 || treatedRisk > 1) {
    throw new RangeError(`treatedRisk must be within [0, 1], got ${treatedRisk}`);
  }
  const arr = baselineRisk - treatedRisk;
  const rrr = 1 - treatedRisk / baselineRisk;
  if (arr <= 0) {
    return { rrr, arr, nnt: null, beneficial: false };
  }
  return { rrr, arr, nnt: 1 / arr, beneficial: true };
}

export interface HerdCoverage {
  /** Simple-model threshold: 1 - 1/R0 (0 when R0 is at most 1). */
  threshold: number;
  /** Coverage needed once vaccine effectiveness is taken into account. */
  coverageNeeded: number;
  /** False when the needed coverage exceeds 100%. */
  achievable: boolean;
}

/** Illustrative herd-immunity model with homogeneous mixing (docs/18 section 7.3). */
export function herdCoverage(reproductionNumber: number, effectiveness: number): HerdCoverage {
  assertFinite(reproductionNumber, 'reproductionNumber');
  assertFinite(effectiveness, 'effectiveness');
  if (reproductionNumber <= 0) {
    throw new RangeError(`reproductionNumber must be positive, got ${reproductionNumber}`);
  }
  if (effectiveness <= 0 || effectiveness > 1) {
    throw new RangeError(`effectiveness must be within (0, 1], got ${effectiveness}`);
  }
  const threshold = reproductionNumber <= 1 ? 0 : 1 - 1 / reproductionNumber;
  const coverageNeeded = threshold / effectiveness;
  return { threshold, coverageNeeded, achievable: coverageNeeded <= 1 };
}
