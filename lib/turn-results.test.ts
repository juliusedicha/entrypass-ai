import test from "node:test";
import assert from "node:assert/strict";
import { discovery } from "./discovery-tools.ts";
import { events } from "./catalog.ts";
import { turnResults } from "./turn-results.ts";
async function call(
  name: string,
  args: Record<string, unknown> = {},
  signal?: AbortSignal,
) {
  return {
    call: { name, arguments: args, id: name },
    result: String(await discovery.callTool(name, args, { signal })),
  };
}
type Activity = Awaited<ReturnType<typeof call>>;
const show = (question: string, ...tools: Activity[]) =>
  turnResults({ question, tools });
test("free response with a separate catalogue call previously displayed nine paid events", async () => {
  const all = await call("list_events"),
    free = await call("search_events", { max_budget: 0 });
  const q = "Show me all free events across Nigeria";
  for (const calls of [
    [free, all],
    [all, free],
    [all],
    [free, free],
    [free, await call("get_event_details", { id: "lagoon" })],
  ]) {
    assert.deepEqual(
      show(q, ...calls)?.rows,
      events.filter((e) => !e.price),
    );
  }
});
test("last filtered search wins, scoped by turn and cleared on reset", async () => {
  const all = await call("list_events"),
    lagos = await call("search_events", { location: "Lagos" });
  assert.equal(show("All events in Lagos", all, lagos)?.rows.length, 3);
  assert.equal(
    show("Show the entire catalogue without restrictions", lagos, all)?.rows
      .length,
    12,
  );
  assert.equal(show("new chat"), undefined);
  for (const flag of ["failed", "stopped", "blocked"])
    assert.equal(
      turnResults({ question: "list", tools: [all], [flag]: true }),
      undefined,
    );
  assert.equal(
    turnResults({ question: "list", tools: [all, { ...lagos, result: null }] }),
    undefined,
  );
});
test("exact date and strict budget apply even to a broad lookup", async () => {
  const all = await call("list_events");
  assert.deepEqual(
    show("Events on February 27, 2027", all)?.rows.map((e) => e.id),
    ["cloud"],
  );
  assert.deepEqual(
    show("Find music events in Lagos under ₦15,000", all)?.rows.map(
      (e) => e.id,
    ),
    ["lagoon"],
  );
  assert.equal(
    show("Music under ₦12,000", all)?.rows.some((e) => e.price >= 12000),
    false,
  );
});
test("recovery and empty results never populate cards", async () => {
  const signal = new AbortController().signal;
  const all = await call("list_events");
  const london = () => call("search_events", { location: "London" }, signal);
  const empty = await london(),
    repeat = await london();
  assert.ok(JSON.parse(repeat.result).unfilteredReference);
  for (const calls of [
    [all, empty],
    [repeat, all],
    [empty, repeat],
  ])
    assert.deepEqual(show("Show me events in London", ...calls)?.rows, []);
});
test("recommendations rank actual matches and support previous IDs", async () => {
  const rec = (args: Record<string, unknown>) => call("recommend_events", args);
  const tech = await rec({ categories: ["Technology"] });
  assert.deepEqual(
    show(
      "Recommend technology events for a software developer",
      tech,
    )?.rows.map((e) => e.id),
    ["build", "data", "cloud"],
  );
  const cheap = await rec({
    ids: ["pitch", "cloud", "lagoon"],
    cheapest_only: true,
  });
  assert.deepEqual(
    show("Which one is cheapest?", cheap)?.rows.map((e) => e.id),
    ["pitch"],
  );
  const mixed = await rec({
    categories: ["Music", "Lifestyle"],
    max_budget: 9000,
  });
  assert.deepEqual(
    show("Music and lifestyle", mixed)?.rows.map((e) => e.id),
    ["run", "clay", "bass"],
  );
  assert.equal(
    show("Tell me more", await call("get_event_details", { id: "pitch" }))
      ?.rows[0].id,
    "pitch",
  );
});
test("comparison preserves order and computes differences", async () => {
  const compare = await call("compare_events", { ids: ["jazz", "lagoon"] });
  assert.deepEqual(
    show("Compare", compare)?.rows.map((e) => e.id),
    ["jazz", "lagoon"],
  );
  assert.equal(JSON.parse(compare.result).priceDifference, 3000);
});
test("budget includes free events and balances to the naira", async () => {
  for (const budget of [0, 20000, 4000]) {
    const plan = await call("plan_event_budget", { budget });
    const result = JSON.parse(plan.result);
    const rows = show("Find a combination within ₦" + budget, plan)!.rows;
    assert.equal(
      rows.reduce((sum, e) => sum + e.price, 0),
      result.total,
    );
    assert.equal(result.remaining, budget - result.total);
    assert.ok(result.remaining >= 0);
    assert.equal(rows.filter((e) => !e.price).length, 3);
    if (budget === 20000) assert.equal(result.total, 16500);
  }
});
test("reject invalid IDs, unsupported filters, types, forged rows and failed final calls", async () => {
  for (const args of [
    { ids: ["run"] },
    { ids: ["build", "build"] },
    { ids: ["build", "fake"] },
  ]) {
    assert.equal(
      JSON.parse((await call("compare_events", args)).result).ok,
      false,
    );
  }
  for (const budget of [-1, 1.25, "9", null])
    assert.equal(
      JSON.parse((await call("plan_event_budget", { budget })).result).ok,
      false,
    );
  const invalid = await call("recommend_events", { rating: 5 });
  const all = await call("list_events");
  assert.equal(show("all", all, invalid), undefined);
  assert.equal(
    show("all", { ...all, result: all.result.replace("12000", "0") }),
    undefined,
  );
  assert.equal(show("all", { ...all, result: "{" }), undefined);
});

test("budget follow-up keeps all cheapest ties inside the selected plan", async () => {
  const plan = await call("plan_event_budget", { budget: 20000 });
  const ids = show(
    "Find a combination of events within ₦20,000",
    plan,
  )!.rows.map((e) => e.id);
  const follow = await call("recommend_events", { ids, cheapest_only: true });
  assert.deepEqual(
    show("Which of those events is cheapest?", follow)?.rows.map((e) => e.id),
    ["build", "run", "write"],
  );
});
test("corrected filters replace unintended provider arguments", async () => {
  const narrow = await call("search_events", {
    location: "Lagos",
    date: "2027-02-27",
  });
  const corrected = await call("search_events", { location: "Lagos" });
  assert.equal(show("All events in Lagos", narrow, corrected)?.rows.length, 3);
  assert.deepEqual(
    show("Events on 2027-02-27", narrow)?.rows,
    events.filter((e) => e.date === "2027-02-27"),
  );
});
