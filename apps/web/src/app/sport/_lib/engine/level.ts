// Reading level of the page (port of level_advisor + adapters.level_from_user).
// Order: level stated in the profile -> rules (profile goals) -> accessible default.
// The LLM step of the source is not used here: this site never calls an LLM.
import type { Level, LevelSuggestion, VisitorProfile } from "../types";
import { normalize } from "./text";

const ALIASES: Record<string, Level> = {
  amateur: "amateur", beginner: "amateur", debutant: "amateur", novice: "amateur",
  intermediate: "intermediate", intermediaire: "intermediate",
  professional: "professional", pro: "professional", expert: "professional", advanced: "professional", confirme: "professional",
};

export function parseLevel(value: unknown): Level | null {
  if (value == null) return null;
  return ALIASES[normalize(String(value))] ?? null;
}

export function levelFromProfile(profile: VisitorProfile | null): Level | null {
  return profile ? parseLevel(profile.experience_level) : null;
}

export function suggestLevel(profile: VisitorProfile | null): LevelSuggestion {
  const stated = levelFromProfile(profile);
  if (stated) {
    return { level: stated, confidence: 1, source: "user_selected", assumed: false, reasons: ["level in the user account"] };
  }
  const goals = (profile?.goals ?? []).map((g) => g.toLowerCase()).join(" ");
  if (/compet|course|race|perform/.test(goals)) {
    return { level: "intermediate", confidence: 0.4, source: "rules", assumed: false, reasons: ["goals suggest regular practice"] };
  }
  return { level: "amateur", confidence: 0, source: "default", assumed: true, reasons: ["nothing known about the user: accessible default"] };
}

/** Words the profile cares about (interests then goals), as the Sport DNA keeps them. */
export function profileInterests(profile: VisitorProfile | null): string[] {
  if (!profile) return [];
  const seen: string[] = [];
  for (const w of [...profile.interests, ...profile.goals]) {
    const token = normalize(w);
    if (token && !seen.includes(token)) seen.push(token);
  }
  return seen.slice(0, 6);
}
