# SkyCast 3D interview notes

## What changed

The original React and Vite app called two OpenWeather endpoints from the browser. It showed ten three-hour entries. Its key was visible in requests, a unit change fetched everything again, and the phone layout made users scroll past artwork. On a 320 × 640 viewport the search input started about 403 px down.

The new dashboard keeps React, the original artwork, light and dark modes and geolocation. Search appears first. A shared client handles coordinates, requests and caching. The extra forecast detail supports a practical decision such as choosing a time to walk. The map compares individual points and does not pretend to be radar.

## Two-minute demo

1. Search for Tokyo using arrow keys. Explain why the country and region matter.
2. Save it, switch to Fahrenheit and move the wind chart slider.
3. Compare Delhi and show both points. Explain where each local time comes from.
4. In production preview, go offline and reload. Point out the saved timestamp and reconnect.

## Ten interview questions

### 1. Why change providers?

The previous endpoints were a poor fit for hourly, seven-day, UV and air-quality views. Open-Meteo provides those data without a private key for this non-commercial app. The trade-offs are rate limits and no guaranteed uptime.

### 2. Why is a Vite environment variable insufficient for a secret?

Vite replaces client variables at build time. Anyone can inspect the bundle or request. A private provider would need a server-side endpoint that validates queries, restricts upstream URLs and rate limits callers.

### 3. How do you avoid stale search results?

Search.jsx waits 350 ms, cancels previous work with AbortController and checks the abort signal after awaiting results. Repeated terms can reuse a bounded in-memory cache. The forecast effect also cancels work when its place changes.

### 4. How do you handle duplicate city names?

The picker includes regional information. Coordinates identify a forecast and its cache entry. Pressing Enter without choosing a result takes the first match, so users should select explicitly when names overlap.

### 5. Why store metric values?

Temperature, wind and advice rules share a single representation. Display helpers convert Celsius to Fahrenheit and km/h to mph. Switching units changes rendering without spending another request.

### 6. What happens when the network fails?

The worker serves versioned local files. The app reads a separate saved forecast and labels a failed refresh. A new city still needs connectivity. Local storage is small and may be cleared or unavailable.

### 7. Why use SVG for the chart?

Thirty points are easy to render without a chart dependency. The selected reading is available as text, a range input supports keyboard interaction and hourly buttons provide another way to navigate. Missing values leave a gap.

### 8. How did you address mobile layout?

I prioritised search and conditions, changed metric columns at breakpoints and kept scrolling inside the hourly strip. Playwright checks document width at seven sizes and exercises touch selection. Emulation cannot prove behaviour on all physical phones.

### 9. How do you choose the best outdoor hour?

advice.js excludes hours outside daylight and filters uncomfortable or wet conditions. It ranks remaining hours by closeness to 21°C, rain probability and wind. An elevated or missing current AQI prevents the recommendation. This is a heuristic, not a forecast model.

### 10. How would you scale and test this further?

Browser caches help individual users. For larger traffic I would check the commercial terms, introduce a shared cache by approximate coordinate and observe provider errors. Unit tests cover deterministic rules. Browser tests use live services, so provider outages can fail CI independently of the code.
