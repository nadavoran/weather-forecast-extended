import assert from "node:assert/strict";
import { test } from "node:test";
import { templateText } from "./helpers/load-source.mjs";
import { getHourlyPrecipitationPresentation } from "../src/utils/hourly-precipitation.ts";
const { WFEHourlyList } = await import("../src/components/wfe-hourly-list.ts");

test("rain intensity uses the BoM colour bands including their thresholds", () => {
  assert.equal(getHourlyPrecipitationPresentation(0, 0.1).color, "#66bb6a");
  assert.equal(getHourlyPrecipitationPresentation(20, 1).color, "#fdd835");
  assert.equal(getHourlyPrecipitationPresentation(35, 2.5).color, "#fb8c00");
  assert.equal(getHourlyPrecipitationPresentation(50, 10).color, "#e53935");
  assert.equal(getHourlyPrecipitationPresentation("50", "1.0").color, "#fdd835");
});

test("rain probability opacity starts muted and reaches full emphasis at 50 percent", () => {
  const none = getHourlyPrecipitationPresentation(0, undefined);
  const likely = getHourlyPrecipitationPresentation(50, undefined);
  const certain = getHourlyPrecipitationPresentation(100, undefined);
  assert.equal(none.opacity, 0.25);
  assert.equal(none.fontWeight, 400);
  assert.equal(likely.opacity, 1);
  assert.equal(likely.fontWeight, 700);
  assert.equal(certain.opacity, 1);
  assert.equal(certain.fontWeight, 700);
});

test("hourly probability and rain amount render together in one cell", () => {
  const list = new WFEHourlyList();
  const rendered = templateText(list._renderPrecipitationInfo({
    precipitation_probability: 60,
    precipitation: 2.5,
  }));
  assert.match(rendered, /class="hourly-precipitation"/);
  assert.match(rendered, /60%/);
  assert.match(rendered, /2\.5 mm\/h/);
});
