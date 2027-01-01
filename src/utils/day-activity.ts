export const DAY_ACTIVITY_TYPES = ["indoor", "beach", "playground"] as const;

export type DayActivity = typeof DAY_ACTIVITY_TYPES[number];

export interface DayActivityWeatherContext {
  temperature?: number;
  apparentTemperature?: number;
  precipitationProbability?: number;
  precipitation?: number;
  windSpeedKmh?: number;
  uvIndex?: number;
  cloudCoverage?: number;
}

export interface MarineContext {
  tide?: number;
  windSpeedKmh?: number;
  heatIndex?: number;
  coldExposure?: number;
  apparentTemperature?: number;
  precipitationProbability?: number;
  precipitation?: number;
  cloudCoverage?: number;
}

export interface DayActivityConfig {
  enabled?: boolean;
  aiTieBreakingEntity?: string;
}

export interface MarineContextConfig extends MarineContext {
  entity?: string;
}

export interface DayActivityRecommendation {
  activity: DayActivity;
  reasoning: string;
}

export const TODO_DAY_ACTIVITY_RULES = [
  "Confirm the fourth activity icon; only indoor, beach, and playground were named.",
  "Indoor for heavy rain, extreme wind, or extreme heat.",
  "Beach for balanced temperature, moderate wind during extreme heat, safe UV, and dry conditions.",
  "Playground when it is dry and not raining.",
  "Use the configured AI entity only to break ties between otherwise eligible activities.",
] as const;
