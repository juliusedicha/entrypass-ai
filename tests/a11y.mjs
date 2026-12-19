import { chromium } from "playwright-core";
import { createRequire } from "node:module";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ baseURL: "http://127.0.0.1:3151" });
  const seen = new Set();
  for (const path of [
    "/",
    "/discover",
    "/concierge",
    "/events/lagoon",
    "/about",
    "/reserve/lagoon",
    "/tickets",
  ]) {
    await p.goto(path, { waitUntil: "networkidle" });
    const perf = await p.evaluate(() => ({
      js: performance
        .getEntriesByType("resource")
        .filter((e) => e.name.includes(".js"))
        .reduce((n, e) => n + e.decodedBodySize, 0),
      dom: Math.round(
        performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd,
      ),
    }));
    console.log(path, perf);
    await p.addScriptTag({
      path: createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
    });
    for (const width of [1440, 390]) {
      await p.setViewportSize({ width, height: 900 });
      const violations = await p.evaluate(async () =>
        (
          await window.axe.run({
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            },
          })
        ).violations.map((v) => [
          v.id,
          v.nodes.length,
          v.nodes[0].target.join(" "),
          v.nodes[0].failureSummary.slice(0, 110),
        ]),
      );
      for (const v of violations)
        if (!seen.has(v[0] + v[2])) {
          seen.add(v[0] + v[2]);
          console.log(width, v);
        }
    }
  }
  console.log("Unique axe findings", seen.size);
  if (seen.size) process.exitCode = 1;
} finally {
  await browser.close();
}
