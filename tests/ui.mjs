import { mkdirSync } from "node:fs";
mkdirSync("design-references/implementation-review/phase-8a", {
  recursive: true,
});
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ baseURL: "http://127.0.0.1:3151" });
  const errors = [];
  p.on("requestfailed", (r) => {
    if (!r.failure()?.errorText.includes("ABORTED"))
      errors.push(new URL(r.url()).pathname);
  });
  p.on("response", (r) => {
    if (r.status() >= 400)
      errors.push(r.status() + " " + new URL(r.url()).pathname);
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  for (const path of [
    "/",
    "/discover",
    "/events/lagoon",
    "/reserve/lagoon",
    "/concierge",
    "/about",
    "/tickets",
  ]) {
    assert.equal(
      (await p.goto(path, { waitUntil: "networkidle" })).status(),
      200,
    );
    for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
      await p.setViewportSize({ width, height: 900 });
      await p.evaluate(() => document.fonts.ready);
      const links = await p
        .locator("nav a")
        .evaluateAll((nodes) =>
          nodes.map((n) => n.getBoundingClientRect().toJSON()),
        );
      assert.ok(
        links.every(
          (b, i) =>
            b.left >= 0 &&
            b.right <= width + 0.5 &&
            b.height >= 24 &&
            (!i || links[i - 1].right <= b.left),
        ),
        JSON.stringify({ width, links }),
      );

      if (
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        errors.push(path + width);
      if ([390, 1440].includes(width)) {
        await p.setViewportSize({
          width,
          height: await p.evaluate(() => document.documentElement.scrollHeight),
        });
        await p.evaluate(async () => {
          scrollTo(0, 0);
          await Promise.all([...document.images].map((i) => i.decode()));
        });
        await p.screenshot({
          path:
            "design-references/implementation-review/phase-8a/" +
            (path === "/tickets"
              ? "empty-tickets"
              : path.slice(1).replace("/", "-") || "home") +
            "-" +
            width +
            ".png",
          fullPage: true,
        });
      }
    }
    console.log(path, errors.slice(-3));
  }
  await p.goto("/", { waitUntil: "networkidle" });
  await p.locator(".wallet").focus();
  await p.keyboard.press("Enter");
  await p
    .locator("dialog[open], [role=dialog],iframe")
    .first()
    .waitFor({ timeout: 5000 });
  await p.keyboard.press("Escape");
  await p.goto("/", { waitUntil: "networkidle" });
  const q = "Music in Lagos under ₦15,000";
  await p.locator("[name=q]").fill(q);
  await p.locator(".search button").click();
  assert.equal(await p.getByLabel("Your question").inputValue(), q);
  await p.locator('nav a[href="/discover"]').click();
  await p.locator("[value=Music]").check();
  await p.locator("[name=city]").selectOption("Lagos");
  await p.locator("[name=from]").fill("2027-01-09");
  await p.locator("[name=to]").fill("2027-01-09");
  await p.locator("[name=min]").fill("12000");
  await p.locator("[name=max]").fill("12000");
  await p.getByText("Apply filters").click();
  assert.equal(await p.locator(".card").count(), 1);
  await p.locator('.card[href="/events/lagoon"]').waitFor();
  await p.locator("[name=max]").fill("11999");
  await p.getByText("Apply filters").click();
  assert.equal(await p.locator(".card").count(), 0);
  await p.getByRole("button", { name: "Clear filters" }).click();
  await p.locator("section select").selectOption("Highest price");
  assert.equal(
    await p.locator(".card").first().getAttribute("href"),
    "/events/cloud",
  );
  await p.locator("[name=free]").check();
  await p.getByText("Apply filters").click();
  assert.equal(await p.locator(".card").count(), 3);
  await p.getByLabel("List", { exact: true }).click();
  await p.locator(".list").waitFor();
  await p.getByRole("searchbox").fill("xyzxyz");
  await p.getByText(/No matches/).waitFor();
  await p.getByRole("button", { name: "Clear filters" }).click();
  assert.equal(await p.locator(".card").count(), 12);
  await p.locator(".card").first().click();
  await p.getByText("Reserve ticket").click();
  await p.getByLabel("Ticket quantity").fill("2");
  await p.getByText("Total ₦24,000").waitFor();
  for (const width of [390, 1440]) {
    await p.setViewportSize({ width, height: 900 });
    for (const url of ["/tickets", "/about", "/discover", "/concierge", "/"]) {
      await p.locator('nav a[href="' + url + '"]').click();
      await p.waitForURL(url);
      await p
        .locator('nav [aria-current="page"][href="' + url + '"]')
        .waitFor();
    }
    await p.getByText("See how it works").click();
    await p.waitForURL("/#about");
    await p.locator("#about").waitFor();
    for (const url of ["/discover", "/concierge"]) {
      await p.locator('nav a[href="/about"]').click();
      await p.waitForURL("/about");
      await p.locator('main .actions a[href="' + url + '"]').click();
      await p.waitForURL(url);
    }
    await p.locator("footer a").click();
    await p.waitForURL("/discover");
    await p.locator(".brand").click();
    await p.waitForURL("/");
  }
  assert.deepEqual(errors, []);
  const invalid = await browser.newPage({ baseURL: "http://127.0.0.1:3151" });
  for (const path of [
    "/missing",
    "/events/not-real",
    "/reserve/not-real",
    "/reserve/lagoon?quantity=-2",
    "/tickets?event=unknown",
  ]) {
    const response = await invalid.goto(path, { waitUntil: "networkidle" });
    assert.equal(response.headers()["x-content-type-options"], "nosniff");
    assert.equal(response.headers()["x-frame-options"], "DENY");
    await invalid.getByText("404", { exact: true }).waitFor();
    console.log("Not found", path, response.status());
    assert.equal(response.status(), 404);
  }
} finally {
  await browser.close();
}
