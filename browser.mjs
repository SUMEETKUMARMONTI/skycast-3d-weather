import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4188, strictPort: true },
});
const browser = await chromium.launchPersistentContext(
  "",
  process.platform === "win32" ? { channel: "msedge" } : {},
);
try {
  const page = await browser.browser().newPage();
  await page.setViewportSize({ width: 360, height: 800 });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("requestfailed", (r) =>
    console.log(r.url().split("?")[0], r.failure().errorText),
  );
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url().split("?")[0]);
  });
  await page.goto("http://127.0.0.1:4188/");
  await page.locator(".hero").waitFor();
  console.log(await page.locator(".hero").innerText());
  assert.equal(await page.locator(".dayrow").count(), 7);
  assert.equal(await page.locator(".strip button").count(), 30);
  for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 960 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Overflow at " + width,
    );
    if (process.env.CAPTURE && (width === 390 || width === 1440))
      await page.screenshot({
        path: "screenshots/" + width + ".png",
        fullPage: true,
      });
  }
  console.log("Responsive checks passed");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const see = (text) =>
    page.getByText(text, { exact: false }).first().waitFor();
  const city = page.getByRole("combobox", { name: "Search city" });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  assert.equal(await page.locator(".world circle").count(), 1);
  const install = await browser.newPage();
  await install.goto("http://127.0.0.1:4188/");
  await install.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const cdp = await browser.newCDPSession(install);
  const { installabilityErrors } = await cdp.send(
    "Page.getInstallabilityErrors",
  );
  console.log("Browser installability errors", installabilityErrors);
  assert.deepEqual(installabilityErrors, []);
  await install.close();
  await click("Rain chance");
  await page.getByRole("slider").press("ArrowRight");
  assert.equal(await page.getByRole("slider").inputValue(), "1");
  await click("Wind");
  await click("Switch units");
  await page.locator(".hero strong").filter({ hasText: "°F" }).waitFor();
  await click("Light");
  await page.locator(".light").waitFor();
  await city.fill("zzzzzzzzzzzxyq");
  await see("No city found");
  await city.fill("Tokyo");
  await page.getByRole("option").first().waitFor();
  await city.press("ArrowDown");
  await city.press("Enter");
  await page.locator(".hero h2").filter({ hasText: "Tokyo" }).waitFor();
  await click("☆ Save city");
  await see("Favourites");
  const compare = page.getByRole("combobox", { name: "Compare city" });
  await compare.fill("Delhi");
  await compare.press("Enter");
  await page.locator(".pair article").nth(1).waitFor();
  assert.equal(await page.locator(".world circle").count(), 2);
  await page.setViewportSize({ width: 320, height: 760 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("Clear comparison");
  console.log(
    "Keyboard search, invalid city, comparison, chart, theme and units passed",
  );
  await page.route("https://api.open-meteo.com/**", (r) => r.abort());
  await click("Refresh");
  await see("Update failed");
  await page.unroute("https://api.open-meteo.com/**");
  await page.context().setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await see("Offline.");
  await page.locator(".hero h2").filter({ hasText: "Tokyo" }).waitFor();
  await page.locator(".light .hero strong").filter({ hasText: "°F" }).waitFor();
  await see("★ Saved");
  console.log(
    "Failed refresh and offline reload with persisted preferences passed",
  );
  await page.context().setOffline(false);
  await page
    .getByText("Offline.", { exact: false })
    .first()
    .waitFor({ state: "hidden" });
  await page.evaluate(() => {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition: (_, reject) => reject({ code: 1 }) },
    });
  });
  await click("◎ Use my location");
  await see("Location denied");
  await page.evaluate(() => {
    delete navigator.geolocation;
  });
  await page.context().grantPermissions(["geolocation"]);
  await page
    .context()
    .setGeolocation({ latitude: 51.50853, longitude: -0.12574 });
  await click("◎ Use my location");
  await page.locator(".hero h2").filter({ hasText: "My location" }).waitFor();
  console.log(
    "Location denial and browser geolocation with London coordinates passed",
  );
  const mobile = await browser.browser().newPage({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  });
  await mobile.route("https://air-quality-api.open-meteo.com/**", (route) =>
    route.abort(),
  );
  await mobile.goto("http://127.0.0.1:4188/");
  await mobile.locator(".hero").waitFor();
  assert.equal(
    await mobile
      .locator("dt")
      .filter({ hasText: "US AQI" })
      .locator("..")
      .locator("dd")
      .innerText(),
    "—",
  );
  await mobile.getByRole("combobox", { name: "Search city" }).fill("Delhi");
  await mobile.getByRole("option").first().tap();
  await mobile.locator(".hero h2").filter({ hasText: "Delhi" }).waitFor();
  console.log("Touch selection and partial air-quality failure passed");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
