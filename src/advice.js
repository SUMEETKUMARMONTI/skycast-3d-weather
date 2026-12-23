export function advice({ current, daily, hours, aqi }) {
  const notes = [];
  if (daily.precipitation_probability_max[0] >= 50)
    notes.push("Pack an umbrella. Rain chances reach 50% or more today.");
  if (daily.temperature_2m_max[0] >= 35)
    notes.push("High heat today. Plan breaks in the shade.");
  if (aqi > 100)
    notes.push(
      "Poor air quality. Consider reducing strenuous outdoor activity.",
    );
  if (daily.uv_index_max[0] >= 6)
    notes.push("High UV today. Plan for sun protection.");
  const eligible = hours.filter(
    (h) =>
      h.time >= current.time &&
      h.time >= daily.sunrise[0] &&
      h.time < daily.sunset[0] &&
      Number.isFinite(h.t) &&
      h.t >= 5 &&
      h.t < 32 &&
      Number.isFinite(h.rain) &&
      h.rain < 40 &&
      Number.isFinite(h.wind) &&
      h.wind < 30 &&
      Number.isFinite(h.code) &&
      h.code < 45,
  );
  const score = (h) => Math.abs(h.t - 21) * 2 + h.rain + h.wind;
  const best = eligible.sort((a, b) => score(a) - score(b))[0];
  if (best && Number.isFinite(aqi) && aqi <= 100)
    notes.push(
      "Best remaining daylight hour around " +
        best.time.slice(11) +
        " local, based on temperature, wind and rain.",
    );
  if (!notes.length)
    notes.push("No clear outdoor recommendation for the rest of today.");
  return notes;
}
