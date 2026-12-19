import jsQR from "jsqr";
import { mkdirSync } from "node:fs";
mkdirSync("design-references/implementation-review/phase-8a", {
  recursive: true,
});
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({
    baseURL: "http://127.0.0.1:3151",
  });
  const p = await context.newPage();
  const errors = [];
  p.on("requestfailed", (r) => {
    if (!r.failure()?.errorText.includes("ABORTED"))
      errors.push(new URL(r.url()).pathname);
  });
  p.on("response", (r) => {
    if (r.status() >= 400)
      errors.push(r.status() + " " + new URL(r.url()).pathname);
  });
  context.on("page", (page) =>
    page.on("pageerror", (e) => errors.push(e.message)),
  );
  p.on("pageerror", (e) => errors.push(e.message));
  const button = (p, name) => p.getByRole("button", { name, exact: true });
  async function fill(page, event = "lagoon", quantity = 2) {
    await page.goto("/reserve/" + event + "?quantity=" + quantity, {
      waitUntil: "networkidle",
    });
    assert.equal(
      await page.getByLabel("Ticket quantity").inputValue(),
      String(quantity),
    );
    for (const [name, val] of Object.entries({
      name: "Alex Morgan",
      phone: "+12025550123",
      email: "alex@example.com",
    }))
      await page.locator("#attendee-" + name).fill(val);
    await button(page, "Review reservation").click();
    await page.getByText("2 · Review reservation").waitFor();
    assert.ok(await button(page, "Confirm demo reservation").isDisabled());
    await page.getByLabel("I approve this demo reservation").check();
  }
  const shot = async (name) => {
    for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
      await p.setViewportSize({ width, height: 900 });
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
        name + " " + width,
      );
      if ([390, 1440].includes(width)) {
        await p.setViewportSize({
          width,
          height: await p.evaluate(() => document.documentElement.scrollHeight),
        });
        await p.evaluate(() => scrollTo(0, 0));
        await p.screenshot({
          path:
            "design-references/implementation-review/phase-8a/" +
            name +
            "-" +
            width +
            ".png",
          fullPage: true,
        });
      }
    }
  };
  await fill(p);
  await shot("reservation-review");
  await p.getByText("Decline reservation").click();
  await p.locator('nav a[href="/tickets"]').click();
  await p.getByText("No reservations yet").waitFor();
  const other = await context.newPage();
  await Promise.all([fill(p), fill(other)]);
  await Promise.all(
    [p, other].map((page) => button(page, "Confirm demo reservation").click()),
  );
  await Promise.all(
    [p, other].map((page) =>
      page
        .getByText(/Demo reservation confirmed|already have a reservation/)
        .waitFor(),
    ),
  );
  assert.equal(
    (
      await Promise.all(
        [p, other].map((page) =>
          page.getByText("Demo reservation confirmed").count(),
        ),
      )
    ).reduce((a, b) => a + b),
    1,
  );
  await other.close();
  await p.goto("/tickets");
  await p.getByText("Ticket 2 of 2").waitFor();
  await p.reload();
  await p.getByText("Ticket 2 of 2").waitFor();
  assert.equal(await p.locator("article").count(), 1);
  await p.locator('article svg[height="132"]').nth(1).waitFor();
  assert.equal(await p.locator('article svg[height="132"]').count(), 2);
  await p.locator("article").screenshot({
    path: "design-references/implementation-review/phase-8a/digital-ticket.png",
  });
  await shot("tickets");
  const ids = new Set();
  for (const svg of await p.locator('article svg[height="132"]').all()) {
    const { pixels, expected } = await svg.evaluate(async (node) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 264;
      const ctx = canvas.getContext("2d");
      const img = new Image();
      img.src =
        "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(new XMLSerializer().serializeToString(node));
      await img.decode();
      ctx.drawImage(img, 0, 0, 264, 264);
      return {
        pixels: Array.from(ctx.getImageData(0, 0, 264, 264).data),
        expected: node.parentElement.querySelector("small").textContent,
      };
    });
    const id = jsQR(new Uint8ClampedArray(pixels), 264, 264)?.data;
    assert.equal(id, expected);
    assert.match(id, /^[a-f0-9-]{36}$/);
    ids.add(id);
  }
  assert.equal(ids.size, 2);
  await button(p, "Cancel reservation").click();
  await button(p, "Keep tickets").click();
  await button(p, "Cancel reservation").click();
  assert.ok(await button(p, "Confirm cancellation").isDisabled());
  await p.getByLabel("I approve cancellation").check();
  await button(p, "Confirm cancellation").click();
  await p.getByText("Cancelled reservations").waitFor();
  assert.equal(await p.locator('article svg[height="132"]').count(), 0);
  await fill(p, "build", 1);
  await p.getByText("Total Free").waitFor();
  await button(p, "Confirm demo reservation").dblclick();
  await p.getByText("Demo reservation confirmed").waitFor();
  await p.getByText("View digital tickets").click();
  await p.getByText("Ticket 1 of 1").waitFor();
  assert.equal(await p.locator("article").count(), 2);
  await p.emulateMedia({ media: "print" });
  assert.equal(await p.locator("article:visible").count(), 1);
  await p.emulateMedia({ media: "screen" });
  await fill(p, "build", 1);
  await button(p, "Confirm demo reservation").click();
  await p.getByText(/already have a reservation/).waitFor();
  assert.ok(await button(p, "Confirm separate reservation").isDisabled());
  await p.getByLabel("I want a separate reservation").check();
  await button(p, "Confirm separate reservation").click();
  await p.getByText("View digital tickets").click();
  await p.locator('article[data-ticket="confirmed"]').nth(1).waitFor();
  assert.equal(await p.locator("article").count(), 3);
  await p.reload();
  await p.getByText("Cancelled reservations").waitFor();
  await p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open("entrypass-demo");
        request.onsuccess = () => {
          const tx = request.result.transaction("reservations", "readwrite");
          tx.objectStore("reservations").put({ id: "damaged" });
          tx.oncomplete = () => {
            request.result.close();
            resolve();
          };
          tx.onabort = reject;
        };
      }),
  );
  await p.reload();
  await p.getByText(/failed validation/).waitFor();
  assert.equal(await p.locator("article").count(), 3);
  const clear = button(p, "Clear demo reservations");
  await clear.focus();
  await p.keyboard.press("Enter");
  assert.ok(
    await button(p, "Keep reservations").evaluate(
      (el) => document.activeElement === el,
    ),
  );
  await p.keyboard.press("Escape");
  assert.ok(await clear.evaluate((el) => document.activeElement === el));
  assert.equal(await p.locator("article").count(), 3);
  await clear.click();
  await button(p, "Delete all demo reservations").click();
  await p.getByText("No reservations yet").waitFor();
  await p.reload();
  await p.getByText("No reservations yet").waitFor();
  await fill(p);
  await p.reload();
  await p.goto("/tickets");
  await p.getByText("No reservations yet").waitFor();
  const denied = await context.newPage();
  await denied.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw new DOMException("Disabled", "SecurityError");
      },
    });
  });
  await denied.goto("/tickets");
  await denied.getByText(/Cannot access local tickets/).waitFor();
  await fill(denied);
  await button(denied, "Confirm demo reservation").click();
  await denied.getByText(/Unable to save/).waitFor();
  assert.equal(await denied.getByText("Demo reservation confirmed").count(), 0);
  assert.deepEqual(errors, []);
  console.log("Ticket workflow passed");
} finally {
  await browser.close();
}
