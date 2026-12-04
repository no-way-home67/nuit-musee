import type { SkillState } from './types';

const DAY_MS = 86_400_000;
const ALPHA = 0.3;
const MAX_STABILITY_DAYS = 30;
const MIN_STABILITY_DAYS = 0.5;

export function initialSkill(): SkillState {
  return { value: 0.5, n: 0, lastSeenAt: 0, stabilityDays: 1, dueAt: 0 };
}

/** Moving-average mastery, stability doubling/halving and the next due date (docs/18 section 4). */
export function updateSkill(skill: SkillState, correct: boolean, now: number): SkillState {
  const outcome = correct ? 1 : 0;
  const stabilityDays = correct
    ? Math.min(MAX_STABILITY_DAYS, skill.stabilityDays * 2)
    : Math.max(MIN_STABILITY_DAYS, skill.stabilityDays * 0.5);
  return {
    value: skill.value + ALPHA * (outcome - skill.value),
    n: skill.n + 1,
    lastSeenAt: now,
    stabilityDays,
    dueAt: now + stabilityDays * DAY_MS,
  };
}

function overdueRatio(skill: SkillState, now: number): number {
  return (now - skill.lastSeenAt) / (skill.stabilityDays * DAY_MS);
}

/** Due-ness in [0, 1]: min(ratio, 2) / 2. Unseen skills (and a backwards clock) score 0. */
export function dueScore(skill: SkillState, now: number): number {
  if (skill.n === 0) return 0;
  const ratio = overdueRatio(skill, now);
  return ratio <= 0 ? 0 : Math.min(ratio, 2) / 2;
}

/** A skill is due once the overdue ratio reaches 1. */
export function isDue(skill: SkillState, now: number): boolean {
  return skill.n > 0 && overdueRatio(skill, now) >= 1;
}
