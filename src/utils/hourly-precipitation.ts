export interface HourlyPrecipitationPresentation {
  probability?: number;
  volume?: number;
  opacity: number;
  fontWeight: number;
  color?: string;
}

export const getHourlyPrecipitationPresentation = (
  probabilityValue: unknown,
  volumeValue: unknown,
): HourlyPrecipitationPresentation => {
  const toNonNegativeNumber = (value: unknown, maximum?: number): number | undefined => {
    if (typeof value !== "number" && typeof value !== "string") return undefined;
    if (value === "") return undefined;
    const numericValue = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(numericValue)) return undefined;
    return Math.min(Math.max(0, numericValue), maximum ?? Number.POSITIVE_INFINITY);
  };
  const probability = toNonNegativeNumber(probabilityValue, 100);
  const volume = toNonNegativeNumber(volumeValue);
  const intensity = Math.min((probability ?? 0) / 50, 1);
  let color: string | undefined;

  if (volume !== undefined) {
    if (volume >= 10) {
      color = "#e53935";
    } else if (volume >= 2.5) {
      color = "#fb8c00";
    } else if (volume >= 1) {
      color = "#fdd835";
    } else if (volume >= 0.1) {
      color = "#66bb6a";
    }
  }

  return {
    probability,
    volume,
    opacity: 0.25 + 0.75 * intensity,
    fontWeight: Math.round(400 + 300 * intensity),
    color,
  };
};
