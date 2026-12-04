// Profiles. Demo personas come from the challenge's sample accounts (data/users.json, without names or
// e-mails); visitors can also create their own profile, kept only in this browser (prototype).
// The AI never labels the visitor; the profile's own experience_level drives the page.
import type { ExperienceLevel, Lang, VisitorProfile } from "../_lib/types";

export interface A11yPrefs {
  simplified_reading: boolean;
  audio_descriptions: boolean;
  text_scale: "default" | "large" | "extra_large";
}

export interface Profile extends VisitorProfile {
  id: string;
  display_name: string;
  preferred_language: Lang;
  accessibility: A11yPrefs;
  demo?: boolean;
}

export interface Persona {
  id: string | null;
  name: string;
  detailFr: string;
  detailEn: string;
}

export const PERSONAS: Persona[] = [
  { id: null, name: "Visiteur", detailFr: "sans compte", detailEn: "no account" },
  { id: "seed-user-001", name: "Camille", detailFr: "compte débutant · lecture simplifiée", detailEn: "beginner account · easy reading" },
  { id: "seed-user-002", name: "Alex", detailFr: "compte intermédiaire · vélo", detailEn: "intermediate account · cycling" },
  { id: "seed-user-003", name: "Lina", detailFr: "compte experte · vélo", detailEn: "expert account · cycling" },
  { id: "seed-user-006", name: "Eli", detailFr: "compte expert · gravel", detailEn: "expert account · gravel" },
];

const demo = (id: string, name: string, level: ExperienceLevel, sport: string, interests: string[], a11y: Partial<A11yPrefs> = {}): Profile => ({
  id,
  display_name: name,
  preferred_language: "fr",
  experience_level: level,
  sport,
  goals: ["comfort", "progress"],
  interests,
  accessibility: { simplified_reading: false, audio_descriptions: false, text_scale: "default", ...a11y },
  demo: true,
});

// Same level, sport, goals, interests and accessibility settings as the sample accounts.
export const DEMO_PROFILES: Record<string, Profile> = {
  "seed-user-001": demo("seed-user-001", "Camille", "beginner", "running", ["running", "outdoor"], { simplified_reading: true }),
  "seed-user-002": demo("seed-user-002", "Alex", "intermediate", "cycling", ["cycling", "outdoor"]),
  "seed-user-003": demo("seed-user-003", "Lina", "expert", "cycling", ["cycling", "outdoor"]),
  "seed-user-006": demo("seed-user-006", "Eli", "expert", "gravel", ["gravel", "outdoor"]),
};

export const GOALS = ["comfort", "adventure", "bikepacking", "performance", "competition", "progress"] as const;
export const GOAL_LABELS: Record<Lang, Record<string, string>> = {
  fr: { comfort: "Confort", adventure: "Aventure", bikepacking: "Bikepacking", performance: "Performance", competition: "Compétition", progress: "Progresser" },
  en: { comfort: "Comfort", adventure: "Adventure", bikepacking: "Bikepacking", performance: "Performance", competition: "Racing", progress: "Improve" },
};

/** Query string describing the visitor for the AI endpoints (no id, no name). */
export function profileQuery(profile: VisitorProfile | null, language: Lang): string {
  const params = new URLSearchParams();
  params.set("language", language);
  if (profile) {
    if (profile.experience_level) params.set("experience_level", profile.experience_level);
    if (profile.sport) params.set("sport", profile.sport);
    if (profile.goals.length) params.set("goals", profile.goals.join(","));
    if (profile.interests.length) params.set("interests", profile.interests.join(","));
  }
  return params.toString();
}

export function visitorOf(profile: Profile | null): VisitorProfile | null {
  if (!profile) return null;
  return { experience_level: profile.experience_level, sport: profile.sport, goals: profile.goals, interests: profile.interests };
}
