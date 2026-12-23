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

test("history keeps the six most recent unique coordinates", () => {
  const list = Array.from({ length: 9 }, (_, i) => ({
    ...london,
    longitude: i,
  })).reduce(recent, []);
  assert.deepEqual(
    list.map((p) => p.longitude),
    [8, 7, 6, 5, 4, 3],
  );
});
test("outdoor advice filters past hours, high winds and poor air", () => {
  const day = "2026-01-01T";
  const data = {
    current: { time: day + "09:30" },
    aqi: 40,
    daily: {
      sunrise: [day + "06:00"],
      sunset: [day + "17:00"],
      temperature_2m_max: [22],
      uv_index_max: [3],
      precipitation_probability_max: [5],
    },
    hours: ["09", "10", "11", "18"].map((h) => ({
      time: day + h + ":00",
      t: 20,
      wind: h === "10" ? 40 : 8,
      code: 1,
      rain: 5,
    })),
  };
  assert.match(advice(data)[0], /11:00/);
  assert.doesNotMatch(advice({ ...data, aqi: 130 }).join(" "), /11:00/);
});
