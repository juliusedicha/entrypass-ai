import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
const packages = Object.entries(
  JSON.parse(readFileSync("package-lock.json", "utf8")).packages,
).filter(([path]) => path);
const lines = ["package\tversion\tlicence\tscope"];
const texts = new Map();
for (const [path, meta] of packages) {
  const name = path.split("node_modules/").at(-1);
  lines.push(
    [
      name,
      meta.version,
      meta.license ?? "REVIEW",
      meta.dev ? "dev" : meta.optional ? "optional" : "runtime",
    ].join("\t"),
  );
  if (meta.dev || !existsSync(path)) continue;
  for (const f of readdirSync(path).filter((n) =>
    /^(licen[sc]e|notice|copying)(\.(md|txt))?$/i.test(n),
  )) {
    const text = readFileSync(path + "/" + f, "utf8").trim().replace(/[ \t]+$/gm,"");
    const list = texts.get(text) ?? [];
    list.push(name + " " + meta.version);
    texts.set(text, list);
  }
}
writeFileSync("docs/dependency-licences.tsv", lines.join("\n") + "\n");
writeFileSync(
  "public/third-party-notices.txt",
  Array.from(texts, ([text, names]) => names.join(", ") + "\n\n" + text).join(
    "\n\n-----\n\n",
  ) + "\n",
);
