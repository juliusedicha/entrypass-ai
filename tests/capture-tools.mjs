import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 960 } });
  for (const [idx, name] of ["comparison", "budget", "quote"].entries()) {
    await p.goto("http://localhost:3147/qa-preview?" + idx, {
      waitUntil: "networkidle",
    });
    await p.locator("main section .btn").first().waitFor();
    if (idx === 0) assert.equal(await p.locator("tbody tr").count(), 2);
    if (idx === 1) assert.equal(await p.locator(".card").count(), 6);
    if (idx === 2) {
      await p.getByText("Review reservation").click();
      assert.equal(await p.getByLabel("Ticket quantity").inputValue(), "2");
    }
    await p.screenshot({
      path: "design-references/implementation-review/phase-8a/" + name + ".png",
      fullPage: true,
    });
  }
} finally {
  await b.close();
}
