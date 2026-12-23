# SkyCast 3D

A responsive weather dashboard by [Sumeet Kumar Monti](https://github.com/SUMEETKUMARMONTI). Compare cities, explore the next 30 hours and plan around local weather. The globe and Indra Dev artwork carry over from the original React app. The globe is a styled image.

[Interview guide](INTERVIEW_NOTES.md) · [Phone screenshot](screenshots/390.png) · [Desktop screenshot](screenshots/1440.png)

![SkyCast desktop forecast](screenshots/1440.png)

## Run locally

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

Open the address Vite prints. No .env file, API key, paid service or server is needed for this non-commercial demo. Remove the obsolete VITE_WEATHER_API_KEY from hosting settings when switching versions. Rotate any key used in older public builds. Anything Vite exposes to client code can be read by visitors.

## Test the production build

```sh
npm run lint
npm test
npm run build
npm run test:browser
npm run preview
```

The browser suite starts a private Vite preview on 127.0.0.1 port 4188. Windows uses installed Edge. On Linux or macOS first run `npx playwright install chromium`. Live tests need internet and can fail if Open-Meteo is unavailable or throttled. Set CAPTURE=1 to refresh the screenshots. GitHub Actions runs the checks on push and pull request. No deployment step is included.

Open the preview on localhost. Wait for a forecast and the service worker, then reload offline. The browser's install menu is available on supported platforms. On iOS use Share → Add to Home Screen. Service workers and location require HTTPS or localhost. The production output expects the site root.

## Features

- Search by city with 350 ms debounce. Use arrows and Enter to pick a result or Escape to dismiss. Location is optional.
- Current conditions, humidity, visibility, pressure, wind, US AQI, UV, sunrise and sunset. Local times come from the selected city. A dash indicates unavailable data.
- Explore hourly temperature, rain probability and wind with a slider, buttons or chart. Compare daily highs and lows over seven days.
- Switch light/dark and metric/imperial. Keep favourites and six recent places. Compare two forecasts side by side and plot their temperatures on a local world map. This is a point map, without radar or interpolated coverage.
- Advice uses daily peak rain probability ≥50%, heat ≥35°C, UV ≥6 and US AQI above 100. For a daylight suggestion the app ranks eligible upcoming hours by distance from 21°C, wind and rain. These rules are illustrative. Check official warnings.

## Architecture

```mermaid
flowchart TD
  Search[Search and optional geolocation] --> App[React App]
  App --> Client[weather.js]
  Client --> API[Open-Meteo geocoding, forecast and air quality]
  Client --> Storage[Browser localStorage]
  App --> UI[Forecast, advice and MapPanel]
  Worker[Service worker] --> Shell[Versioned static assets]
```

- React 19, Vite 7 and CSS. SVG charts use the same readings as the accessible controls. TopoJSON Client renders World Atlas land geometry.
- The weather client requests metric data once per city, uses a 15-minute cache and stores up to eight snapshots. New selections cancel older requests. Visible tabs periodically refresh. Air quality can fail independently.
- The production build generates a versioned worker from the compiled assets. It caches only the app shell. Forecast snapshots live separately and can become stale. Check the update timestamp. Clearing site data removes all local preferences and forecasts.
- Search terms and coordinates go directly to Open-Meteo. Device coordinates are rounded to two decimal places before use and local storage. No background tracking or account sync. Avoid saving sensitive locations on a shared device.

## Sources and limits

[Open-Meteo terms](https://open-meteo.com/en/terms) allow non-commercial free use below 600 calls/minute, 5,000/hour and 10,000/day. Large requests can count as multiple calls. [Pricing and limits](https://open-meteo.com/en/pricing) can change. Review them before commercial use. There is no free uptime guarantee.

[Weather](https://open-meteo.com/en/docs) and [CAMS ENSEMBLE / global air quality](https://open-meteo.com/en/docs/air-quality-api) via Open-Meteo. [GeoNames](https://www.geonames.org/) via Open-Meteo geocoding. Data adapted into charts, rounded values, conversions and advice under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Map outlines from [Natural Earth](https://www.naturalearthdata.com/) via [World Atlas](https://github.com/topojson/world-atlas).
