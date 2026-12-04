import { dueScore, initialSkill } from './mastery';
import type { Rng } from './rng';
import type { SkillState } from './types';

export interface Candidate {
  itemId: string;
  skill: string;
}

export interface SelectOptions {
  /** Exploration probability (default 0.1). */
  epsilon?: number;
  /** Items already in the current table: never returned. */
  exclude?: ReadonlySet<string>;
  /** Items answered correctly this session: excluded when their skill mastery is above 0.9. */
  answeredCorrectly?: ReadonlySet<string>;
}

const BAND_LOW = 0.3;
const BAND_HIGH = 0.85;
const MASTERED = 0.9;
const TOP_FOR_EXPLORATION = 5;
const TIE_EPSILON = 1e-12;

/** Score of an item: prefers weak, due and never-seen skills (docs/18 section 4.3). Range [0, 0.95]. */
export function itemScore(mastery: number, due: number, novelty: number): number {
  return 0.5 * (1 - mastery) + 0.3 * due + 0.15 * novelty;
}

/**
 * Epsilon-greedy selection without replacement. Prefers the proximal band [0.3, 0.85] when it has
 * enough items, otherwise widens. Deterministic for a given seeded generator.
 */
export function selectItems(
  candidates: readonly Candidate[],
  skills: Readonly<Record<string, SkillState>>,
  now: number,
  rng: Rng,
  count: number,
  options: SelectOptions = {},
): Candidate[] {
  const epsilon = options.epsilon ?? 0.1;

  const scored = candidates
    .map((candidate) => {
      const skill = skills[candidate.skill] ?? initialSkill();
      const novelty = skill.n === 0 ? 1 : 0;
      return { candidate, mastery: skill.value, score: itemScore(skill.value, dueScore(skill, now), novelty) };
    })
    .filter(({ candidate, mastery }) => {
      if (options.exclude?.has(candidate.itemId)) return false;
      return !(options.answeredCorrectly?.has(candidate.itemId) && mastery > MASTERED);
    });

  const band = scored.filter(({ mastery }) => mastery >= BAND_LOW && mastery <= BAND_HIGH);
  const pool = band.length >= count ? band : scored;

  const remaining = [...pool].sort(
    (a, b) => b.score - a.score || a.candidate.itemId.localeCompare(b.candidate.itemId),
  );

  const picked: Candidate[] = [];
  while (picked.length < count && remaining.length > 0) {
    let index: number;
    if (rng.next() < epsilon) {
      index = Math.floor(rng.next() * Math.min(TOP_FOR_EXPLORATION, remaining.length));
    } else {
      const top = remaining[0]?.score ?? 0;
      const ties = remaining.filter((r) => Math.abs(r.score - top) < TIE_EPSILON).length;
      index = ties === 1 ? 0 : Math.floor(rng.next() * ties);
    }
    const [chosen] = remaining.splice(index, 1);
    if (chosen) picked.push(chosen.candidate);
  }
  return picked;
}
