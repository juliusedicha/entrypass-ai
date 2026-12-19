import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { events } from "../lib/catalog.ts";

const root = new URL("../public/photos/", import.meta.url);
const names = ["hero", ...events.map(({ id }) => id)].map((id) => id + ".webp");
assert.deepEqual(readdirSync(root).sort(), [...names, "sources.txt"].sort());
const rows = readFileSync(new URL("sources.txt", root), "utf8")
  .trim()
  .split("\n")
  .slice(3);
assert.equal(rows.length, names.length);
for (const name of names) {
  const bytes = readFileSync(new URL(name, root));
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  const digest = createHash("sha256").update(bytes).digest("hex");
  assert.ok(
    rows.includes(
      [name, name === "hero.webp" ? 1600 : 1200, bytes.length, digest].join(
        " | ",
      ),
    ),
    name,
  );
}
console.log(
  "Verified all",
  names.length,
  "illustrations and manifest entries.",
);
