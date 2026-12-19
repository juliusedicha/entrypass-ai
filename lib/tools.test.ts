import test from "node:test";
import assert from "node:assert/strict";
import { tools } from "./tools.ts";
import { events } from "./catalog.ts";
async function call(args: Record<string, unknown>, name = "search_events") {
  return JSON.parse(String(await tools.callTool(name, args)));
}
test("tool discovery and catalogue integrity", async () => {
  assert.deepEqual(
    (await tools.listTools()).map((t) => t.name),
    ["search_events", "get_event_details"],
  );
  assert.equal(new Set(events.map((e) => e.id)).size, 12);
  assert.deepEqual((await call({})).events, events);
});
test("combined filters and inclusive budget", async () => {
  assert.deepEqual(
    (
      await call({
        location: " lagos ",
        category: "Music",
        date: "2027-01-09",
        max_budget: 12000,
      })
    ).events,
    [events[0]],
  );
  assert.deepEqual(
    (await call({ category: "Music", max_budget: 8999 })).events,
    [],
  );
  assert.equal((await call({ max_budget: 0 })).events.length, 3);
});
test("reject invalid values without coercion", async () => {
  for (const max_budget of [
    true,
    false,
    [],
    [1],
    {},
    null,
    "100",
    "",
    -1,
    1.5,
    NaN,
    Infinity,
    2 ** 54,
  ]) {
    assert.equal((await call({ max_budget })).code, "INVALID_ARGUMENTS");
  }
  for (const args of [
    { date: "2027-02-29" },
    { location: " " },
    { category: "Other" },
    { budget: 1 },
  ])
    assert.equal((await call(args)).code, "INVALID_ARGUMENTS");
});
test("details and correction hints", async () => {
  const name = "get_event_details";
  assert.deepEqual((await call({ id: "build" }, name)).event, events[1]);
  assert.equal((await call({ id: "unknown" }, name)).code, "NOT_FOUND");
  assert.equal((await call({ id: [] }, name)).code, "INVALID_ARGUMENTS");
  assert.equal((await call({}, "other")).code, "UNKNOWN_TOOL");
});

test("SDK session receives four optional filters without defaults", async () => {
  const { runConversation } = await import("@tensorpass/aiconnect");
  const [search] = await tools.listTools();
  const captured = new Error("Stop before inference");
  await assert.rejects(
    runConversation({
      tools,
      messages: [{ role: "user", content: "Show all events in Lagos" }],
      session: {
        providerId: "test",
        model: "schema-inspection",
        async chat(request) {
          const schema = request.tools?.find(
            (t) => t.name === "search_events",
          )?.inputSchema;
          assert.deepEqual(schema, search.inputSchema);
          assert.ok(schema);
          assert.deepEqual(schema.required ?? [], []);
          const properties = schema.properties as Record<string, object>;
          assert.deepEqual(Object.keys(properties).sort(), [
            "category",
            "date",
            "location",
            "max_budget",
          ]);
          for (const field of Object.values(properties))
            assert.equal(Object.hasOwn(field, "default"), false);
          throw captured;
        },
      },
    }),
    (error) => error === captured,
  );
});

const cases: [string, Record<string, unknown>, string[]][] = [
  ["entire catalogue", {}, events.map((e) => e.id)],
  ["city only", { location: "Lagos" }, ["lagoon", "pitch", "cloud"]],
  ["category only", { category: "Music" }, ["lagoon", "jazz", "bass"]],
  ["city and category", { location: "Lagos", category: "Music" }, ["lagoon"]],
  [
    "city and budget",
    { location: "Lagos", max_budget: 15000 },
    ["lagoon", "pitch"],
  ],
  [
    "Lagos music under 15000",
    { location: "Lagos", category: "Music", max_budget: 14999 },
    ["lagoon"],
  ],
  ["free across dates", { max_budget: 0 }, ["build", "run", "write"]],
  [
    "free technology in Abuja",
    { location: "Abuja", category: "Technology", max_budget: 0 },
    ["build"],
  ],
  ["exact date", { date: "2027-02-27" }, ["cloud"]],
  ["no match", { location: "Lagos", date: "2027-01-16" }, []],
];
for (const [label, args, ids] of cases) {
  test(label, async () => {
    const result = await call(args);
    assert.equal(result.ok, true);
    assert.deepEqual(result.filters, args);
    assert.equal(result.count, ids.length);
    assert.deepEqual(
      result.events.map((e: { id: string }) => e.id),
      ids,
    );
  });
}
test("unused filters must be omitted, never coerced", async () => {
  for (const field of ["date", "category", "location"]) {
    for (const value of [null, false, 1, [], {}, ""]) {
      const result = await call({ [field]: value });
      assert.equal(result.code, "INVALID_ARGUMENTS");
      assert.equal(result.issues[0].field, field);
    }
  }
});
