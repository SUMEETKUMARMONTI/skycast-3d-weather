import test from "node:test";
import assert from "node:assert/strict";
import { temp, wind, sky, recent, london } from "./src/weather.js";
test("unit conversions and missing values", () => {
  assert.equal(temp(-40, true), "-40°F");
  assert.equal(temp(0, false), "0°C");
  assert.equal(temp(null, false), "—");
  assert.equal(wind(16.09344, true), "10 mph");
  assert.equal(sky(86), "Snow");
});
test("history distinguishes coordinates and removes duplicates", () => {
  assert.equal(recent([london], london).length, 1);
  assert.equal(recent([london], { ...london, latitude: 42 }).length, 2);
});
