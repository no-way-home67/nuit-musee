import { assertFinite, roundHalfAway } from './numeric';

export const POPULATION_SIZES = [100, 1000, 10000] as const;

export interface PopulationParams {
  population: number;
  prevalence: number;
  sensitivity: number;
  falsePositiveRate: number;
}

export interface NaturalFrequencies {
  sick: number;
  healthy: number;
  /** True positives. */
  tp: number;
  /** False negatives. */
  fn: number;
  /** False positives. */
  fp: number;
  /** True negatives. */
  tn: number;
  positives: number;
  /** Probability that a positive result is a true positive. */
  ppv: number;
  /** Probability that a negative result is a true negative. */
  npv: number;
}

function assertProbability(x: number, name: string): void {
  assertFinite(x, name);
  if (x <= 0 || x >= 1) {
    throw new RangeError(`${name} must be strictly between 0 and 1, got ${x}`);
  }
}

/**
 * "Out of N people" counts for a screening test (docs/18 section 7.1). Rounding keeps the counts
 * adding up: tp + fn = sick and fp + tn = healthy.
 */
export function naturalFrequencies(params: PopulationParams): NaturalFrequencies {
  const { population, prevalence, sensitivity, falsePositiveRate } = params;
  if (!(POPULATION_SIZES as readonly number[]).includes(population)) {
    throw new RangeError(`population must be one of ${POPULATION_SIZES.join(', ')}, got ${population}`);
  }
  assertProbability(prevalence, 'prevalence');
  assertProbability(sensitivity, 'sensitivity');
  assertProbability(falsePositiveRate, 'falsePositiveRate');

  const sick = roundHalfAway(prevalence * population);
  const healthy = population - sick;
  const tp = roundHalfAway(sensitivity * sick);
  const fn = sick - tp;
  const fp = roundHalfAway(falsePositiveRate * healthy);
  const tn = healthy - fp;
  const positives = tp + fp;
  if (positives === 0) {
    throw new RangeError('this scenario produces no positive results');
  }
  if (tn + fn === 0) {
    throw new RangeError('this scenario produces no negative results');
  }
  return { sick, healthy, tp, fn, fp, tn, positives, ppv: tp / positives, npv: tn / (tn + fn) };
}

/** Same PPV through odds: post-odds = pre-odds x likelihood ratio (cross-check for docs/18 section 7.1). */
export function posteriorFromOdds(prevalence: number, sensitivity: number, falsePositiveRate: number): number {
  assertProbability(prevalence, 'prevalence');
  assertProbability(sensitivity, 'sensitivity');
  assertProbability(falsePositiveRate, 'falsePositiveRate');
  const post = (prevalence / (1 - prevalence)) * (sensitivity / falsePositiveRate);
  return post / (1 + post);
}
