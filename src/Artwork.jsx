import { useEffect, useState } from "react";

import earthImg from "./assets/earth.png"; // add this image
import indraImg from "./assets/indra.png"; // add this image

/* ===== TYPING DEV TEXT ===== */
export function TypedDeveloper() {
  const text = "Developed by Sumeet Kumar Monti";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [display, setDisplay] = useState("");
  const [index, setIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (reduced) return;
    const isDone = index === text.length;
    const isEmpty = index === 0;

    const delay = deleting ? 80 : 130; // slow smooth typing

    const timeout = setTimeout(
      () => {
        if (!deleting) {
          if (!isDone) {
            setDisplay((prev) => prev + text[index]);
            setIndex((i) => i + 1);
          } else {
            // pause before deleting
            setDeleting(true);
          }
        } else {
          if (!isEmpty) {
            setDisplay((prev) => prev.slice(0, -1));
            setIndex((i) => i - 1);
          } else {
            setDeleting(false);
          }
        }
      },
      isDone && !deleting ? 1200 : delay,
    ); // little pause at full text

    return () => clearTimeout(timeout);
  }, [index, deleting, text, reduced]);

  return (
    <span aria-hidden="true" className="typed-dev">
      {reduced ? text : display}
      <span className="typed-caret">|</span>
    </span>
  );
}

/* ===== EARTH GLOBE ===== */
export function EarthGlobe({ condition }) {
  const mood =
    condition === "Rain"
      ? "globe-rainy"
      : condition === "Clouds"
        ? "globe-cloudy"
        : condition === "Thunderstorm"
          ? "globe-storm"
          : condition === "Snow"
            ? "globe-snow"
            : "globe-clear";

  return (
    <div className={`globe-wrap ${mood}`}>
      <div className="globe-inner">
        <img src={earthImg} alt="Earth" className="globe-img" />
      </div>
      <p className="globe-caption">Planet Earth • Live weather mood</p>
    </div>
  );
}

/* ===== INDRA DEV CARD ===== */
export function IndraCard({ condition }) {
  const highlight = condition === "Rain" || condition === "Thunderstorm";

  return (
    <div className={`indra-card ${highlight ? "indra-active" : ""}`}>
      <div className="indra-avatar-wrap">
        <img src={indraImg} alt="Indra Dev" className="indra-avatar" />
      </div>
      <div className="indra-text">
        <div className="indra-title">Indra Dev</div>
        <div className="indra-sub">
          {highlight ? "Bringing the rains ☔" : "Guardian of storms and rains"}
        </div>
      </div>
    </div>
  );
}
