import { chromium } from "playwright-core";
import assert from "node:assert/strict";
// One new cache per pair, same tab for the warm reload. No wallet or personal data.
const browser = await chromium.launch({ channel: "chrome" });
const results = { cold: [], warm: [] };
try {
  console.log("Chrome", browser.version());
  for (let run = 0; run < 5; run++) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.latestLcp = 0;
      new PerformanceObserver((list) => {
        window.latestLcp = list.getEntries().at(-1).startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    for (const mode of ["cold", "warm"]) {
      const response =
        mode === "cold"
          ? await page.goto("http://127.0.0.1:3151/", {
              waitUntil: "networkidle",
            })
          : await page.reload({ waitUntil: "networkidle" });
      assert.equal(response.status(), 200);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      const sample = await page.evaluate(() => {
        const [nav] = performance.getEntriesByType("navigation");
        const resources = performance.getEntriesByType("resource");
        return {
          dom: Math.round(nav.domContentLoadedEventEnd),
          fcp: Math.round(
            performance.getEntriesByName("first-contentful-paint")[0].startTime,
          ),
          lcp: Math.round(window.latestLcp),
          js: resources
            .filter((e) => e.name.includes(".js"))
            .reduce((sum, e) => sum + e.decodedBodySize, 0),
          hero: resources.find((r) => r.name.includes("/photos/hero."))
            ?.transferSize,
        };
      });
      results[mode].push(sample);
    }
    await context.close();
  }
  console.log(JSON.stringify(results));
  for (const [mode, rows] of Object.entries(results)) {
    for (const k of ["dom", "fcp", "lcp", "js", "hero"]) {
      const v = rows.map((r) => r[k]).sort((a, b) => a - b);
      console.log(mode, k, "min/median/max", v[0], v[2], v[4]);
    }
  }
} finally {
  await browser.close();
}
