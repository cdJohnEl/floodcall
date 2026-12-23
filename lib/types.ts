export type Lang = "ha" | "yo" | "ig" | "pcm" | "en";
export type Level = 0 | 1 | 2 | 3;
export type AlertKind = "warning" | "danger";
export type Need = "children" | "elderly" | "disabled" | "livestock" | "boat";
export type Dir = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";
export type Answer = "heard" | "needs_help" | "no_answer";
export type Status = "not_called" | "called" | "heard" | "needs_help" | "helped";

export interface RiverPoint {
  id: string; lat: number; lon: number; river: string; confidence: "standard" | "lower"; years: number;
  /** 2, 5 and 20 year levels, m³/s */
  thresholds: number[];
  /** spread of each level over 1,000 resamples, at every 2nd percentile */
  pct: number[][];
  annual: Record<string, number>;
  replay: number[];
}
export interface Community {
  id: string; name: string; state: string; lga: string; lat: number; lon: number; osm: string;
  point: string; snap_km: number; river_km: number; elev_m: number;
  safe: { lat: number; lon: number; km: number; dir: Dir; gain_m: number; elev_m: number; quality: "good" | "limited" | "tree_cover" };
}
export interface Household {
  id: string; community: string; name: string; language: Lang; adults: number; children: number; elderly: number;
  disabled: number; livestock: string | null; boat: boolean; lat: number; lon: number; safe_km: number; dir: Dir;
  hero?: boolean; enrolled?: boolean; sim: { warning: Answer; danger: Answer };
}
export interface Plan {
  language: Lang; opening: string; move_first: string[]; route_line: string; safe_point_line: string;
  closing: string; english_gloss: string; facts_used: Need[];
}
