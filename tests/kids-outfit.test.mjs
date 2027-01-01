import assert from "node:assert/strict";
import { test } from "node:test";
import "./helpers/load-source.mjs";
import { getKidsOutfitLabel, normalizeKidsOutfit, parseKidsOutfitRecommendation, recommendKidsOutfit, toWindSpeedKmh } from "../src/utils/kids-outfit.ts";

test("outfit rules select each temperature band and adapt to rain, wind, and UV", () => {
  assert.equal(recommendKidsOutfit({ apparentTemperature: 29 }).outfit, "all_shorts");
  assert.equal(recommendKidsOutfit({ apparentTemperature: 25 }).outfit, "short_top_long_pants");
  assert.equal(recommendKidsOutfit({ apparentTemperature: 20 }).outfit, "long_cover_short_pants");
  assert.equal(recommendKidsOutfit({ apparentTemperature: 14 }).outfit, "all_long");
  assert.equal(recommendKidsOutfit({ apparentTemperature: 25, precipitationProbability: 70 }).outfit, "long_cover_short_pants");
  assert.equal(recommendKidsOutfit({ apparentTemperature: 25, uvIndex: 9 }).outfit, "long_cover_short_pants");
});

test("sensor and conversation results normalize outfit keys and preserve reasoning", () => {
  assert.equal(normalizeKidsOutfit("Short top long pants"), "short_top_long_pants");
  assert.deepEqual(parseKidsOutfitRecommendation({
    outfit: "all_long",
    reasoning: "Cold feels-like temperature.",
  }), {
    outfit: "all_long",
    reasoning: "Cold feels-like temperature.",
  });
  assert.equal(getKidsOutfitLabel("all_shorts"), "All shorts");
});

test("wind speeds are converted to kilometres per hour for metric summaries", () => {
  assert.equal(toWindSpeedKmh(10, "m/s"), 36);
  assert.equal(toWindSpeedKmh(10, "knots"), 18.52);
  assert.equal(toWindSpeedKmh(10, "km/h"), 10);
  assert.equal(toWindSpeedKmh(undefined, "m/s"), undefined);
});
