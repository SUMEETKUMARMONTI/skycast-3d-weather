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

import { advice } from "./src/advice.js";
test("advice thresholds and missing readings", () => {
  const daily = {
    precipitation_probability_max: [50],
    temperature_2m_max: [35],
    uv_index_max: [6],
  };
  assert.equal(advice({ daily, hours: [], aqi: 101 }).length, 4);
  assert.equal(advice({ daily, hours: [], aqi: null }).length, 3);
});
