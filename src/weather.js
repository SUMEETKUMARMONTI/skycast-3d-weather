export const london = {
  name: "London",
  region: "England, GB",
  latitude: 51.50853,
  longitude: -0.12574,
};
export const id = (p) => [p.latitude, p.longitude].join(",");
export function read(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(fallback)
      ? Array.isArray(value)
        ? value.filter(valid)
        : fallback
      : (value ?? fallback);
  } catch {
    return fallback;
  }
}
function valid(p) {
  return (
    typeof p?.name === "string" &&
    Number.isFinite(p.latitude) &&
    Number.isFinite(p.longitude)
  );
}
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function recent(list, p) {
  return [p, ...list.filter((x) => id(x) !== id(p))].slice(0, 6);
}
export const temp = (c, f) =>
  Number.isFinite(c)
    ? Math.round(f ? c * 1.8 + 32 : c) + (f ? "°F" : "°C")
    : "—";
export const wind = (k, f) =>
  Number.isFinite(k)
    ? Math.round(f ? k / 1.609344 : k) + (f ? " mph" : " km/h")
    : "—";
export const measure = (v, u = "") =>
  Number.isFinite(v) ? Math.round(v) + u : "—";
export function sky(n) {
  if (!Number.isFinite(n)) return "Unavailable";
  if (n <= 3) return ["Clear", "Mostly clear", "Partly cloudy", "Cloudy"][n];
  if (n <= 48) return "Fog";
  if (n <= 57) return "Drizzle";
  if (n <= 67) return "Rain";
  if (n <= 77 || n === 85 || n === 86) return "Snow";
  return n < 95 ? "Showers" : "Thunderstorm";
}
const lookups = new Map();
async function request(host, path, params, signal) {
  const r = await fetch(
    "https://" +
      host +
      ".open-meteo.com/v1/" +
      path +
      "?" +
      new URLSearchParams(params),
    { signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]) },
  );
  if (!r.ok) throw Error("Provider returned " + r.status);
  return r.json();
}
export async function cities(query, signal) {
  const key = query.trim().toLowerCase();
  if (key.length < 2) return [];
  if (lookups.has(key)) return lookups.get(key);
  const { results = [] } = await request(
    "geocoding-api",
    "search",
    { name: key, count: 6, language: "en" },
    signal,
  );
  const places = results
    .filter(valid)
    .map(({ name, admin1, country_code, latitude, longitude }) => ({
      name,
      region: [admin1, country_code].filter(Boolean).join(", "),
      latitude,
      longitude,
    }));
  if (lookups.size >= 40) lookups.delete(lookups.keys().next().value);
  lookups.set(key, places);
  return places;
}
export const ttl = 15 * 60 * 1000;
export function snapshot(place) {
  const data = read("forecasts", {})[id(place)];
  return data?.current?.time &&
    data.daily?.time?.length === 7 &&
    data.hours?.length >= 24 &&
    Array.isArray(data.hours) &&
    [
      "sunrise",
      "sunset",
      "temperature_2m_max",
      "temperature_2m_min",
      "weather_code",
      "precipitation_probability_max",
      "uv_index_max",
    ].every((key) => data.daily[key]?.length === 7) &&
    valid(data.place)
    ? data
    : null;
}
export async function forecast(place, signal, force = false) {
  const cached = snapshot(place);
  if (!force && cached && Date.now() - cached.saved < ttl && navigator.onLine)
    return cached;
  const params = {
    latitude: place.latitude,
    longitude: place.longitude,
    timezone: "auto",
  };
  const air = request(
    "air-quality-api",
    "air-quality",
    { ...params, current: "us_aqi" },
    signal,
  )
    .then((r) => r.current?.us_aqi)
    .catch(() => null);
  const { current, hourly, daily, timezone } = await request(
    "api",
    "forecast",
    {
      ...params,
      current:
        "temperature_2m,apparent_temperature,weather_code,is_day,relative_humidity_2m,wind_speed_10m,pressure_msl,visibility,uv_index",
      hourly:
        "temperature_2m,precipitation_probability,wind_speed_10m,weather_code",
      daily:
        "temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,sunrise,sunset,uv_index_max",
      forecast_days: 7,
    },
    signal,
  );
  if (
    !Number.isFinite(current?.temperature_2m) ||
    ![
      "time",
      "sunrise",
      "sunset",
      "temperature_2m_max",
      "temperature_2m_min",
      "weather_code",
      "precipitation_probability_max",
      "uv_index_max",
    ].every((key) => daily?.[key]?.length === 7)
  )
    throw Error("Incomplete forecast");
  const hours = hourly.time
    .map((time, i) => ({
      time,
      t: hourly.temperature_2m[i],
      rain: hourly.precipitation_probability[i],
      wind: hourly.wind_speed_10m[i],
      code: hourly.weather_code[i],
    }))
    .filter((h) => h.time >= current.time.slice(0, 13))
    .slice(0, 30);
  if (hours.length < 24) throw Error("Incomplete hourly data");
  const result = {
    place,
    current,
    hours,
    daily,
    timezone,
    aqi: await air,
    saved: Date.now(),
  };
  signal.throwIfAborted();
  const cache = read("forecasts", {});
  const saved = save(
    "forecasts",
    Object.fromEntries([
      [id(place), result],
      ...Object.entries(cache)
        .filter(([key]) => key !== id(place))
        .slice(0, 7),
    ]),
  );
  return { ...result, unsaved: !saved };
}
