import MapPanel from "./MapPanel";
import { advice } from "./advice";
import { useEffect, useState, useRef } from "react";
import "./App.css";
import Search from "./Search";
import {
  forecast,
  read,
  save,
  snapshot,
  id,
  london,
  recent,
  temp,
  wind,
  sky,
  measure,
  cities,
  ttl,
} from "./weather";
import { EarthGlobe, IndraCard, TypedDeveloper } from "./Artwork";
import Forecast from "./Forecast";
function preference(key, fallback) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
function useForecast(place) {
  const [revision, reload] = useState(null);
  const [state, set] = useState(null);
  useEffect(() => {
    if (!place) return;
    const controller = new AbortController();
    const refresh = () => reload({ place });
    const run = setTimeout(async () => {
      const cached = snapshot(place);
      set({ place, data: cached, loading: true });
      try {
        if (!navigator.onLine) throw Error("Offline");
        const data = await forecast(
          place,
          controller.signal,
          revision?.place === place,
        );
        if (!controller.signal.aborted) set({ place, data });
      } catch {
        if (!controller.signal.aborted)
          set({
            place,
            data: cached,
            error:
              (navigator.onLine ? "Update failed." : "Offline.") +
              (cached
                ? " Showing saved forecast."
                : " No saved forecast here."),
          });
      }
    }, 0);
    const interval = setInterval(() => {
      if (!document.hidden && navigator.onLine) refresh();
    }, ttl);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    return () => {
      controller.abort();
      clearTimeout(run);
      clearInterval(interval);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
    };
  }, [place, revision]);
  return {
    ...(state?.place === place ? state : { loading: true }),
    refresh: () => reload({ place }),
  };
}
function Status({ state }) {
  return (
    <div role="status">
      {state.loading
        ? "Updating forecast…"
        : state.error ||
          (state.data?.unsaved &&
            "Device storage unavailable. Offline forecast disabled.")}{" "}
      {state.error && <button onClick={state.refresh}>Retry</button>}
    </div>
  );
}
function useSaved(key, initial) {
  const [value, set] = useState(() => read(key, initial));
  useEffect(() => {
    save(key, value);
  }, [key, value]);
  return [value, set];
}
export default function App() {
  const [f, units] = useSaved(
    "fahrenheit",
    preference("wm_units") === "imperial",
  );
  const [light, theme] = useSaved("light", preference("wm_theme") === "light");
  const [history, remember] = useSaved("recent", []);
  const [stars, star] = useSaved("stars", []);
  const [place, select] = useState(
    () =>
      history.find((p) => snapshot(p)) ||
      (snapshot(london) ? london : history[0] || london),
  );
  const [other, compare] = useState(null);
  const [message, say] = useState("");
  const locationRequest = useRef(0);
  const state = useForecast(place),
    second = useForecast(other);
  const data = state.data,
    c = data?.current;
  const favorite = stars.some((p) => id(p) === id(place));
  function pick(p) {
    locationRequest.current++;
    say("");
    select(p);
    remember((items) => recent(items, p));
    if (other && id(other) === id(p)) compare(null);
  }
  useEffect(() => {
    const old = preference("wm_city", "");
    if (!old || read("recent", []).length || locationRequest.current) return;
    const controller = new AbortController();
    cities(old, controller.signal)
      .then(([p]) => {
        if (p && !controller.signal.aborted && !locationRequest.current) {
          select(p);
          remember((items) => recent(items, p));
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [remember]);
  function locate() {
    if (!navigator.geolocation)
      return say("Location unavailable. Search by city instead.");
    const n = ++locationRequest.current;
    say("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (n === locationRequest.current)
          pick({
            name: "My location",
            region: "Approximate",
            latitude: +coords.latitude.toFixed(2),
            longitude: +coords.longitude.toFixed(2),
          });
      },
      (e) => {
        if (n === locationRequest.current)
          say(
            e.code === 1
              ? "Location denied. Search by city instead."
              : "Location unavailable. Try again.",
          );
      },
      { timeout: 10000 },
    );
  }
  return (
    <div className={"app-shell " + (light ? "light" : "dark")}>
      <header>
        <h1>
          <span aria-hidden="true">◉</span> SkyCast <em>3D</em>
        </h1>
        <button onClick={() => units(!f)} aria-label="Switch units">
          {f ? "°F" : "°C"}
        </button>
        <button onClick={() => theme(!light)}>
          {light ? "Dark" : "Light"}
        </button>
      </header>
      <main>
        <div className="tools">
          <Search label="Search city" onPick={pick} />
          <button onClick={locate}>◎ Use my location</button>
        </div>
        <div role="status">{message}</div>
        {[
          ["Favourites", stars],
          ["Recent", history],
        ].map(
          ([label, items]) =>
            items.length > 0 && (
              <div key={label} className="pills">
                <small>{label}</small>
                {items.map((p) => (
                  <button key={id(p)} title={p.region} onClick={() => pick(p)}>
                    {p.name} {p.region?.split(", ").at(-1)}
                  </button>
                ))}
              </div>
            ),
        )}
        <Status state={state} />
        {data && (
          <>
            <section
              className={
                "hero " +
                (c.is_day ? "day" : "night") +
                " " +
                sky(c.weather_code).replace(" ", "-")
              }
            >
              <div>
                <small>
                  {place.region} · {c.time.slice(11)} local
                </small>
                <h2>{place.name}</h2>
                <strong>{temp(c.temperature_2m, f)}</strong>
                <p>
                  {sky(c.weather_code)} · Feels like{" "}
                  {temp(c.apparent_temperature, f)}
                </p>
              </div>
              <EarthGlobe condition={sky(c.weather_code)} />
              <div className="actions">
                <button
                  aria-pressed={favorite}
                  onClick={() =>
                    star(
                      favorite
                        ? stars.filter((p) => id(p) !== id(place))
                        : [place, ...stars],
                    )
                  }
                >
                  {favorite ? "★ Saved" : "☆ Save city"}
                </button>
                <button onClick={state.refresh}>Refresh</button>
              </div>
              <small>
                Updated {new Date(data.saved).toLocaleString()} ·{" "}
                {data.timezone}
              </small>
              <dl>
                {[
                  ["Humidity", measure(c.relative_humidity_2m, "%")],
                  ["Wind", wind(c.wind_speed_10m, f)],
                  ["Pressure", measure(c.pressure_msl, " hPa")],
                  [
                    "Visibility",
                    Number.isFinite(c.visibility)
                      ? measure(c.visibility / 1000, " km")
                      : "—",
                  ],
                  ["US AQI", measure(data.aqi)],
                  ["UV index", c.uv_index ?? "—"],
                  ["Sunrise", data.daily.sunrise[0]?.slice(11) ?? "—"],
                  ["Sunset", data.daily.sunset[0]?.slice(11) ?? "—"],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <Forecast data={data} f={f} />
            <section>
              <h2>Plan your day · {data.daily.time[0]}</h2>
              {advice(data).map((note) => (
                <p key={note}>{note}</p>
              ))}
              <small>
                Forecast tips only · Check local alerts before heading out.
              </small>
            </section>
            <section>
              <h2>Compare cities</h2>
              <Search
                label="Compare city"
                onPick={(p) => {
                  if (id(p) === id(place))
                    say("Choose another city to compare.");
                  else {
                    say("");
                    compare(p);
                  }
                }}
              />
              {other && (
                <>
                  <Status state={second} />
                  {second.data && (
                    <div className="pair">
                      {[data, second.data].map((d) => (
                        <article key={id(d.place)}>
                          <h3>{d.place.name}</h3>
                          <small>
                            {d.place.region} · {d.current.time.slice(11)}
                          </small>
                          <h2>{temp(d.current.temperature_2m, f)}</h2>
                          {sky(d.current.weather_code)}
                          <p>Wind {wind(d.current.wind_speed_10m, f)}</p>
                          <p>
                            Rain today{" "}
                            {measure(
                              d.daily.precipitation_probability_max[0],
                              "%",
                            )}
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
                  <button onClick={() => compare(null)}>
                    Clear comparison
                  </button>
                </>
              )}
            </section>
            <MapPanel data={data} f={f} second={other ? second.data : null} />
            <IndraCard condition={sky(c.weather_code)} />
          </>
        )}
      </main>
      <footer>
        <p>
          © {new Date().getFullYear()} Sumeet Kumar Monti · <TypedDeveloper />
        </p>
        <a href="https://open-meteo.com/">Weather by Open-Meteo</a> ·{" "}
        <a href="https://open-meteo.com/en/docs/air-quality-api">
          CAMS ENSEMBLE & global forecasts via Open-Meteo
        </a>{" "}
        · <a href="https://www.geonames.org/">GeoNames</a> ·{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
      </footer>
    </div>
  );
}
