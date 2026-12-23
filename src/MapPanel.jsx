import atlas from "world-atlas/land-110m.json";
import { feature } from "topojson-client";
import { temp } from "./weather";
const land = feature(atlas, atlas.objects.land).features.flatMap(
  ({ geometry }) =>
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates,
);
const path = land
  .flatMap((polygon) =>
    polygon.map(
      (ring) =>
        "M" +
        ring
          .map(([lon, lat]) =>
            [(lon + 180).toFixed(2), (90 - lat).toFixed(2)].join(","),
          )
          .join("L") +
        "Z",
    ),
  )
  .join("");
export default function MapPanel({ data, second, f }) {
  const cities = [data, second].filter(Boolean);
  return (
    <section>
      <h2>Temperature map</h2>
      <small>Current readings · Compare a city to add another point</small>
      <svg
        viewBox="-6 -6 372 192"
        role="img"
        aria-label="World map of selected cities"
        className="world"
      >
        <path fill="var(--line)" fillRule="evenodd" d={path} />
        {cities.map(({ place, current }, i) => (
          <circle
            key={i}
            stroke="var(--ink)"
            cx={180 + place.longitude}
            cy={90 - place.latitude}
            r="3.6"
            fill={i ? "#ffad45" : "var(--accent)"}
          >
            <title>
              {place.name} {temp(current.temperature_2m, f)}
            </title>
          </circle>
        ))}
      </svg>
      {cities.map(({ place, current }, i) => (
        <p key={i}>
          <span style={{ color: i ? "#ffad45" : "var(--accent)" }}>●</span>{" "}
          {i + 1}. {place.name} · {temp(current.temperature_2m, f)}
        </p>
      ))}
      <small>Land outlines from Natural Earth via World Atlas</small>
    </section>
  );
}
