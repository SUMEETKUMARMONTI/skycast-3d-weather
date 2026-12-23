import { useState } from "react";
import { sky, temp, wind, measure } from "./weather";
function Chart({ hours, f }) {
  const [key, change] = useState("t"),
    [index, select] = useState(0);
  const labels = { t: "Temperature", rain: "Rain chance", wind: "Wind" };
  const format = (v) =>
    key === "t" ? temp(v, f) : key === "wind" ? wind(v, f) : measure(v, "%");
  const values = hours.map((h) => h[key]),
    numbers = values.filter(Number.isFinite);
  const low = key === "rain" ? 0 : Math.min(...numbers),
    high = key === "rain" ? 100 : Math.max(...numbers);
  const y = (v) => (high === low ? 50 : 92 - (84 * (v - low)) / (high - low));
  const x = (i) => (i * 480) / (hours.length - 1);
  const h = hours[index];
  return (
    <section className="chart">
      <h2>Hourly forecast · {hours.length}h</h2>
      <div className="tabs">
        {Object.entries(labels).map(([k, label]) => (
          <button key={k} aria-pressed={key === k} onClick={() => change(k)}>
            {label}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {h.time.slice(5).replace("T", " · ")} · <b>{format(values[index])}</b> ·{" "}
        {sky(h.code)}
      </p>
      {numbers.length ? (
        <>
          <svg
            viewBox="-6 0 492 100"
            role="img"
            aria-label={
              labels[key] + " from " + format(low) + " to " + format(high)
            }
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              select(
                Math.round(
                  ((e.clientX - r.left) / r.width) * (hours.length - 1),
                ),
              );
            }}
          >
            {[8, 50, 92].map((v) => (
              <path
                key={v}
                d={"M0 " + v + "h480"}
                stroke="currentColor"
                opacity=".18"
              />
            ))}
            {values.map(
              (v, i) =>
                Number.isFinite(v) && (
                  <g key={i}>
                    {Number.isFinite(values[i - 1]) && (
                      <line
                        x1={x(i - 1)}
                        y1={y(values[i - 1])}
                        x2={x(i)}
                        y2={y(v)}
                        stroke="currentColor"
                        strokeWidth="2"
                      />
                    )}
                    <circle
                      cx={x(i)}
                      cy={y(v)}
                      r={index === i ? 5 : 2}
                      fill="currentColor"
                    />
                  </g>
                ),
            )}
          </svg>
          <input
            type="range"
            min="0"
            max={hours.length - 1}
            value={index}
            aria-label="Forecast hour"
            aria-valuetext={h.time + " " + format(values[index])}
            onChange={(e) => select(+e.target.value)}
          />
          <div className="ticks">
            {[0, 10, 20, hours.length - 1].map((i) => (
              <small key={i}>{hours[i].time.slice(11)}</small>
            ))}
          </div>
        </>
      ) : (
        <p>No readings for this metric.</p>
      )}
      <div
        className="strip"
        tabIndex={0}
        role="region"
        aria-label="Hourly readings"
      >
        {hours.map((v, i) => (
          <button
            key={v.time + i}
            aria-pressed={index === i}
            onClick={() => select(i)}
          >
            {v.time.slice(11)}
            <b>{format(values[i])}</b>
            {sky(v.code)}
          </button>
        ))}
      </div>
    </section>
  );
}
export default function Forecast({ data, f }) {
  const { daily: d, hours } = data;
  return (
    <div className="grid">
      <Chart hours={hours} f={f} />
      <section>
        <h2>7-day outlook</h2>
        <small>Conditions · Rain chance · High / Low</small>
        {d.time.map((day, i) => (
          <div className="dayrow" key={day}>
            <b>
              {i
                ? new Date(day + "T12:00Z").toLocaleDateString("en", {
                    weekday: "short",
                    timeZone: "UTC",
                  })
                : "Today"}
            </b>
            <span>{sky(d.weather_code[i])}</span>
            <small aria-label="Rain chance">
              {measure(d.precipitation_probability_max[i], "%")}
            </small>
            <b>{temp(d.temperature_2m_max[i], f)}</b>
            <small>{temp(d.temperature_2m_min[i], f)}</small>
          </div>
        ))}
      </section>
    </div>
  );
}
