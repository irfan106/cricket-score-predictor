export type FormatCode = "IPL" | "ODI" | "T20" | "Test";

export interface HealthResponse {
  status: string;
  formats: string[];
  frontend_built: boolean;
}

export interface StageAccuracy {
  progress: number;
  typical_miss: number;
  low: number;
  high: number;
}

export interface ParPoint {
  over: number;
  low: number;
  par: number;
  high: number;
}

export interface FormatSummary {
  code: FormatCode;
  label: string;
  description: string;
  max_overs: number;
  r2: number;
  mae: number;
  has_model: boolean;
  team_count: number;
  city_count: number;
  innings_count: number;
  median_total: number;
  accuracy: StageAccuracy[];
}

export interface FormatDetail extends FormatSummary {
  teams: string[];
  cities: string[];
  par_curve: ParPoint[];
}

export interface TotalsSummary {
  name: string;
  /** Older names counted under this one. */
  aliases: string[];
  innings: number;
  median_total: number;
  highest: number;
  lowest: number;
}

export interface FormatStats {
  grounds: TotalsSummary[];
  teams: TotalsSummary[];
}

export interface PredictionRequest {
  format: FormatCode;
  batting_team: string;
  bowling_team: string;
  city: string;
  current_score: number;
  overs_completed: number;
  balls_this_over: number;
  wickets_out: number;
  last_five: number;
}

export interface DerivedFeatures {
  balls_bowled: number;
  balls_left: number;
  wickets_left: number;
  crr: number;
}

export interface Scenario {
  code: "attack" | "steady" | "one_wicket" | "collapse";
  runs: number;
  wickets: number;
  score_after: number;
  wickets_after: number;
  predicted_total: number;
  change: number;
}

export interface Projection {
  predicted_total: number;
  predicted_low: number;
  predicted_high: number;
  typical_miss: number;
  par_score: number;
  derived: DerivedFeatures;
  similar: { totals: number[]; score_window: number };
  scenario_overs: number;
  scenarios: Scenario[];
}

export interface PredictionResponse {
  prediction_id: number;
  format: FormatCode;
  predicted_total: number;
  predicted_low: number;
  predicted_high: number;
  derived: DerivedFeatures;
  created_at: string;
}

export interface PredictionHistoryItem extends PredictionRequest, DerivedFeatures {
  prediction_id: number;
  predicted_total: number;
  predicted_low: number;
  predicted_high: number;
  actual_total: number | null;
  created_at: string;
}

export interface PredictionListResponse {
  items: PredictionHistoryItem[];
}
