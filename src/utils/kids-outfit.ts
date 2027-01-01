export const KIDS_OUTFITS = [
  "all_shorts",
  "short_top_long_pants",
  "long_cover_short_pants",
  "all_long",
] as const;

export type KidsOutfit = typeof KIDS_OUTFITS[number];

export interface KidsOutfitMetrics {
  temperature?: number;
  apparentTemperature?: number;
  precipitationProbability?: number;
  precipitation?: number;
  windSpeedKmh?: number;
  uvIndex?: number;
}

export interface KidsOutfitRecommendation {
  outfit: KidsOutfit;
  reasoning: string;
}

export const toWindSpeedKmh = (value: unknown, unit?: string): number | undefined => {
  if (typeof value !== "number" && typeof value !== "string") return undefined;
  if (value === "") return undefined;
  const speed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(speed)) return undefined;

  const normalizedUnit = unit?.trim().toLowerCase().replace(/\s+/g, "");
  if (normalizedUnit === "m/s" || normalizedUnit === "mps") return speed * 3.6;
  if (normalizedUnit === "mph") return speed * 1.609344;
  if (normalizedUnit === "kn" || normalizedUnit === "knot" || normalizedUnit === "knots") {
    return speed * 1.852;
  }
  return speed;
};

const OUTFIT_LABELS: Record<KidsOutfit, string> = {
  all_shorts: "All shorts",
  short_top_long_pants: "Short top + long pants",
  long_cover_short_pants: "Long cover + short pants",
  all_long: "All long",
};

export const getKidsOutfitLabel = (outfit: KidsOutfit): string => OUTFIT_LABELS[outfit];

export const normalizeKidsOutfit = (value: unknown): KidsOutfit | undefined => {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return KIDS_OUTFITS.find(outfit => outfit === normalized);
};

export const recommendKidsOutfit = (metrics: KidsOutfitMetrics): KidsOutfitRecommendation => {
  const feelsLike = metrics.apparentTemperature ?? metrics.temperature;
  const temperature = feelsLike;
  const index = temperature === undefined
    ? 3
    : temperature >= 27
      ? 0
      : temperature >= 22
        ? 1
        : temperature >= 17
          ? 2
          : 3;
  let adjustedIndex = index;
  const wet = (metrics.precipitationProbability ?? 0) >= 50 || (metrics.precipitation ?? 0) >= 0.3;
  const windy = (metrics.windSpeedKmh ?? 0) >= 35;
  const highUv = (metrics.uvIndex ?? 0) >= 8;

  if (wet || windy) {
    adjustedIndex = Math.min(index + 1, KIDS_OUTFITS.length - 1);
  } else if (highUv && temperature !== undefined && temperature >= 22) {
    adjustedIndex = 2;
  }

  const outfit = KIDS_OUTFITS[adjustedIndex];
  const reasons = [
    feelsLike === undefined
      ? "No temperature data was available, so the recommendation defaults to all long."
      : `Feels-like temperature is ${Math.round(feelsLike)}°C.`,
  ];

  if (wet) reasons.push("Rain probability or forecast rain favours more coverage.");
  if (windy) reasons.push("Strong wind favours an extra layer.");
  if (highUv && temperature !== undefined && temperature >= 22 && !wet && !windy) {
    reasons.push("High UV favours a long-sleeved cover.");
  }
  if (!wet && !windy && !highUv) reasons.push("Conditions do not call for extra weather coverage.");

  return { outfit, reasoning: reasons.join(" ") };
};

export const parseKidsOutfitRecommendation = (value: unknown): KidsOutfitRecommendation | undefined => {
  if (typeof value === "string") {
    const text = value.trim();
    if (!text) return undefined;

    try {
      return parseKidsOutfitRecommendation(JSON.parse(text));
    } catch (_error) {
      const outfit = normalizeKidsOutfit(text);
      if (outfit) return { outfit, reasoning: "" };

      const normalizedText = text.toLowerCase().replace(/[\s-]+/g, "_");
      const matchedOutfit = KIDS_OUTFITS.find(candidate => normalizedText.includes(candidate));
      return matchedOutfit ? { outfit: matchedOutfit, reasoning: text } : undefined;
    }
  }

  if (!value || typeof value !== "object") return undefined;
  const record = value as Record<string, unknown>;
  const outfit = normalizeKidsOutfit(record.outfit ?? record.recommendation ?? record.state);
  const reasoningValue = record.reasoning ?? record.reason ?? record.explanation;
  const reasoning = typeof reasoningValue === "string" ? reasoningValue.trim() : "";
  if (outfit) return { outfit, reasoning };

  for (const nested of Object.values(record)) {
    const parsed = parseKidsOutfitRecommendation(nested);
    if (parsed) return parsed;
  }
  return undefined;
};
