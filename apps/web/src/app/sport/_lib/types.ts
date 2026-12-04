// Shapes shared by the server (route handlers, engine) and the client components.

export type Lang = "fr" | "en";
export type Level = "amateur" | "intermediate" | "professional";
export type ExperienceLevel = "beginner" | "intermediate" | "expert";
export type Priority = "essential" | "recommended" | "optional";
export type Stance = "positive" | "neutral" | "critical";

export interface Benefit {
  label: string;
  text: string;
}

export interface ProductFacts {
  product_id: string;
  name: string;
  brand: string | null;
  product_type: string;
  product_subtype: string | null;
  sport: string | null;
  sports: string[];
  disciplines: string[];
  primary_use: string | null;
  target_expertise: "amateur" | "professional" | "all" | "unknown";
  categories: string[];
  catchline: string | null;
  description: string | null;
  specs: Record<string, string>;
  spec_groups: Record<string, string[]>;
  benefits: Benefit[];
  features: { title: string; text: string }[];
  composition: string | null;
  materials: string[];
  weight_kg: number | null;
  colors: string[];
  sizes: string[];
  variants: {
    variant_id: string;
    label: string | null;
    colors: string[];
    sizes_all: string[];
    sizes_available: string[];
    available: boolean;
    price: number | null;
    currency: string | null;
  }[];
  maintenance_advice: string[];
  care_symbols: string[];
  storage_advice: string[];
  limitations: string[];
  warranty_years: number | null;
  warranty_text: string | null;
  lab_tests: string | null;
  user_guide_url: string | null;
  spare_parts_url: string | null;
  url: string | null;
  price: { min: number | null; max: number | null; currency: string | null };
  available: boolean;
  rating: { average: number | null; count: number | null };
  co2_kg: number | null;
  compat_tokens: string[];
  data_source: string;
  missing_fields: string[];
}

/** The only facts the product page renders (spec table, part cards, warranty). */
export interface LeanFacts {
  product_id: string;
  spec_groups: Record<string, string[]>;
  benefits: Benefit[];
  warranty_years: number | null;
}

export interface X3D {
  kind?: string;
  wheel?: string;
  tire_mm?: number;
  fork_travel_mm?: number;
  rear_travel_mm?: number;
  brakes?: string;
  bar?: string;
  chainrings?: number;
  step_through?: boolean;
  [key: string]: unknown;
}

export interface CatalogueItem {
  id: string;
  name: string;
  brand: string | null;
  nature: string | null;
  product_type: string;
  product_subtype: string | null;
  price: number | null;
  currency: string | null;
  colors: { label: string; hex: string }[];
  image: string | null;
  rating: number | null;
  rating_count: number | null;
  weight_kg: number | null;
  x3d: X3D | null;
  sources: { title: string; url: string }[];
  caveats: string[];
  retrieved: string | null;
  color_hex_is_approximation: boolean;
  stock_simulated: boolean;
  challenge_file: boolean;
}

export interface Variant {
  variant_id: string;
  label: string | null;
  size: string | null;
  price: number | null;
  currency: string | null;
  available_online: boolean | null;
  sellable_online: boolean | null;
  sku_available: boolean | null;
  color_hex: string | null;
}

/** Product fields the page renders (never the raw catalogue JSON). */
export interface LeanProduct {
  id: string;
  name: string | null;
  brand: string | null;
  price: number | null;
  currency: string | null;
  images: string[];
  reviews: { notation: number | null; count: number | null } | null;
  variants: Variant[];
}

export interface LevelSuggestion {
  level: Level;
  confidence: number;
  source: "user_selected" | "rules" | "llm" | "default";
  assumed: boolean;
  reasons: string[];
}

export interface AdaptiveDescription {
  product_id: string;
  expertise_level: Level;
  expertise_level_assumed: boolean;
  language: Lang;
  title: string;
  summary: string;
  main_benefits: string[];
  technical_highlights: string[];
  usage_advice: string[];
  maintenance_advice: string[];
  audio_summary_text: string;
  suggested_sections: string[];
  generated_by: "llm" | "template";
  warnings: string[];
}

export interface ReviewItem {
  review_id: string;
  product_id: string | null;
  rating: number;
  text: string;
  title: string | null;
  date: string | null;
  helpful_count: number;
  verified_purchase: boolean;
  reviewer_sport: string | null;
  reviewer_level: Level | null;
}

export interface SelectedReview {
  review: ReviewItem;
  relevance: number;
  matched_on: string[];
  themes: string[];
  stance: Stance;
  parts: string[];
}

export interface PartReviewStat {
  count: number;
  positive: number;
  neutral: number;
  critical: number;
  reviews: SelectedReview[];
}

export interface ReviewSelection {
  product_id: string;
  selected: SelectedReview[];
  considered: number;
  theme_counts: Record<string, number>;
  part_stats: Record<string, PartReviewStat>;
  average_rating_considered: number | null;
  product_rating_average: number | null;
  product_rating_count: number | null;
  summary: string | null;
  summary_source: "template" | "llm" | null;
  personalized: boolean;
  warnings: string[];
}

export interface ProductPage {
  product_id: string;
  level: LevelSuggestion;
  description: AdaptiveDescription;
  reviews: ReviewSelection;
  from_cache: boolean;
}

export interface GearSuggestion {
  id: string;
  title: string;
  reason: string;
  priority: Priority;
  for_product: string;
  grounded_on: string[];
}

/** What the engine needs to know about the visitor (sent by the client, never stored on the server). */
export interface VisitorProfile {
  experience_level: ExperienceLevel | null;
  sport: string | null;
  goals: string[];
  interests: string[];
}

export interface CartItemRef {
  item_id: string;
  product_id: string;
  variant_id: string;
  quantity: number;
}

export interface CartLine {
  item_id: string;
  product_id: string;
  product_name: string;
  variant_id: string;
  variant_label: string | null;
  quantity: number;
  unit_price: string;
  line_total: string;
  currency: string;
}

export interface PricedCart {
  status: "active";
  items: CartLine[];
  subtotal: string;
  currency: string | null;
}

export interface CartAdvice {
  items_count: number;
  subtotal: string;
  currency: string | null;
  products: string[];
  suggestions: GearSuggestion[];
  advice: string;
  advice_source: "template" | "llm";
  warnings: string[];
}

export interface Order {
  id: string;
  order_number: string;
  status: "confirmed";
  simulated: true;
  items: Omit<CartLine, "item_id">[];
  subtotal: string;
  total: string;
  currency: string;
  created_at: string;
}
