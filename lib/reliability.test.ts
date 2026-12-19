import test from "node:test";
import assert from "node:assert/strict";
import { runConversation } from "@tensorpass/aiconnect";
import type { ToolActivity } from "@tensorpass/aiconnect-react";
import { discovery, discoveryTools } from "./discovery-tools.ts";
import { tools } from "./tools.ts";
import { turnResults, verificationState } from "./turn-results.ts";
import { concierge } from "./concierge.ts";
import { audit } from "./audit.ts";

async function execute(
  name: string,
  args: Record<string, unknown>,
  signal = new AbortController().signal,
) {
  const result = String(await discovery.callTool(name, args, { signal }));
  return { call: { name, id: name, arguments: args }, result };
}

test("SDK replay only: ten scripted tool choices with one execution each", async () => {
  let prior: string[] = [];
  async function scenario(
    question: string,
    name: string,
    args: Record<string, unknown>,
    count: number,
  ) {
    const activities: ToolActivity[] = [];
    await runConversation({
      tools: discovery,
      signal: new AbortController().signal,
      messages: [
        { role: "system", content: concierge.system },
        { role: "user", content: question },
      ],
      onToolResult: (call, result) => activities.push({ call, result }),
      session: {
        providerId: "test",
        model: "scripted",
        async chat(request) {
          if (activities.length)
            return {
              model: "scripted",
              finishReason: "stop",
              message: { role: "assistant", content: "" },
            };
          const schema = request.tools?.find(
            (t) => t.name === name,
          )?.inputSchema;
          assert.ok(schema);
          assert.deepEqual(
            Object.keys(schema.properties ?? {}).sort(),
            Object.keys(args).sort(),
          );
          assert.deepEqual(schema.required ?? [], Object.keys(args));
          return {
            model: "scripted",
            finishReason: "toolCalls",
            message: {
              role: "assistant",
              content: "",
              toolCalls: [{ id: "one", name, arguments: args }],
            },
          };
        },
      },
    });
    assert.equal(activities.length, 1);
    const projected = turnResults({ question, tools: activities });
    assert.ok(projected, question);
    assert.equal(projected.rows.length, count);
    const data = JSON.parse(activities[0].result!);
    assert.deepEqual(projected.rows, data.events);
    prior = projected.rows.map((e) => e.id);
    return data;
  }
  await scenario(
    "Show me every available event in your catalogue",
    "list_events",
    {},
    12,
  );
  await scenario(
    "Show me all free events across Nigeria",
    "free_events",
    {},
    3,
  );
  assert.deepEqual(prior, ["build", "run", "write"]);
  await scenario(
    "Show me all events in Lagos",
    "city_events",
    { location: "Lagos" },
    3,
  );
  assert.deepEqual(prior, ["pitch", "lagoon", "cloud"]);
  assert.equal(
    (
      await scenario(
        "Compare Lagoon After Dark and Garden Jazz Sessions",
        "compare_events",
        { ids: ["lagoon", "jazz"] },
        2,
      )
    ).priceDifference,
    3000,
  );
  await scenario(
    "Recommend technology events for a software developer",
    "category_events",
    { category: "Technology" },
    3,
  );
  const plan = await scenario(
    "Find a combination of events within ₦20,000",
    "plan_event_budget",
    { budget: 20000 },
    6,
  );
  assert.deepEqual([plan.total, plan.remaining], [16500, 3500]);
  await scenario(
    "Which of those events is cheapest?",
    "cheapest_events",
    { ids: prior },
    3,
  );
  assert.deepEqual(prior, ["build", "run", "write"]);
  await scenario(
    "Show me the entire catalogue without restrictions",
    "list_events",
    {},
    12,
  );
  await scenario(
    "Find music events in Lagos under ₦15,000",
    "city_category_price",
    { location: "Lagos", category: "Music", max_budget: 14999 },
    1,
  );
  assert.deepEqual(prior, ["lagoon"]);
  await scenario(
    "Show me events in London",
    "city_events",
    { location: "London" },
    0,
  );
});
test("reported extra fields cannot pollute a narrow result or verify a false empty", async () => {
  const wrong = await execute("search_events", {
    location: "Nigeria",
    date: "2027-01-01",
    category: "Music",
    max_budget: 999999999,
  });
  for (const [question, name, args] of [
    ["Free events", "free_events", {}],
    ["All events in Lagos", "city_events", { location: "Lagos" }],
    [
      "Technology recommendations",
      "category_events",
      { category: "Technology" },
    ],
  ] as const) {
    const correct = await execute(name, args);
    assert.equal(
      verificationState({
        question,
        tools: [wrong],
        answer: "There are three events.",
      }),
      "inconclusive",
    );
    assert.equal(
      turnResults({ question, tools: [correct, wrong] })?.rows.length,
      3,
    );
    assert.equal(
      JSON.parse((await execute(name, { ...args, date: "2027-01-01" })).result)
        .ok,
      false,
    );
  }
});
test("verified empties, contradictions, pending and interrupted calls are distinct", async () => {
  const city = await execute("city_events", { location: "London" });
  const turn = { question: "Events in London", tools: [city] };
  assert.equal(
    verificationState({ ...turn, answer: "No events found." }),
    "empty",
  );
  assert.equal(
    verificationState({ ...turn, answer: "Here are three events." }),
    "inconclusive",
  );
  assert.equal(
    verificationState({ ...turn, answer: "No fee for Build Nigeria." }),
    "inconclusive",
  );
  assert.equal(
    verificationState({ ...turn, tools: [{ ...city, result: null }] }),
    "pending",
  );
  assert.equal(verificationState({ ...turn, stopped: true }), "interrupted");
});
test("unwanted budget filters and invalid plans never produce a zero summary", async () => {
  const question = "Plan a ₦20,000 budget";
  for (const name of ["plan_event_budget", "plan_filtered_budget"]) {
    const invalid = await execute(name, { budget: 20000, date: "2027-01-01" });
    assert.equal(JSON.parse(invalid.result).ok, false);
    assert.equal(
      verificationState({ question, tools: [invalid] }),
      "inconclusive",
    );
  }
  const plan = await execute("plan_event_budget", { budget: 20000 });
  const altered = {
    ...plan,
    result: JSON.stringify({ ...JSON.parse(plan.result), total: 0 }),
  };
  assert.equal(turnResults({ question, tools: [altered] }), undefined);
  assert.equal(
    turnResults({ question: "Plan a ₦10,000 budget", tools: [plan] }),
    undefined,
  );
});
test("exact dates and category constraints survive, including genuinely empty days", async () => {
  for (const date of ["2027-01-01", "2027-02-27"]) {
    const activity = await execute("date_events", { date });
    assert.equal(
      turnResults({ question: "Events on " + date, tools: [activity] })?.rows
        .length,
      date.endsWith("01") ? 0 : 1,
    );
  }
  const specific = await execute("search_events", {
    category: "Technology",
    date: "2027-02-27",
  });
  assert.equal(
    turnResults({
      question: "Technology events on February 27, 2027",
      tools: [specific],
    })?.rows[0].id,
    "cloud",
  );
});
test("16 duplicate requests evaluate one scoped lookup and allow changed filters", async () => {
  let calls = 0;
  const source = discoveryTools({
    ...tools,
    async callTool(...args) {
      calls++;
      return tools.callTool(...args);
    },
  });
  const signal = new AbortController().signal;
  await Promise.all(
    Array.from({ length: 16 }, () =>
      source.callTool("search_events", { location: "Lagos" }, { signal }),
    ),
  );
  assert.equal(calls, 1);
  await source.callTool("search_events", { location: "London" }, { signal });
  assert.equal(calls, 2);
  const first = await execute("city_events", { location: "Lagos" }, signal);
  const again = await execute("city_events", { location: "Lagos" }, signal);
  assert.equal(JSON.parse(again.result).repeated, true);
  assert.deepEqual(
    JSON.parse(first.result).events,
    JSON.parse(again.result).events,
  );
});
test("nullable audit has explicit required keys while optional search stays optional", async () => {
  const source = audit("nullable", "").tools;
  const schema = (await source.listTools()).find(
    (t) => t.name === "search_events",
  )!.inputSchema;
  assert.deepEqual(schema.required, [
    "location",
    "category",
    "date",
    "max_budget",
  ]);
  const raw = await source.callTool("search_events", {
    location: "Lagos",
    category: null,
    date: null,
    max_budget: null,
  });
  assert.equal(JSON.parse(String(raw)).count, 3);
  const optional = (await discovery.listTools()).find(
    (t) => t.name === "search_events",
  )!.inputSchema;
  assert.deepEqual(optional.required ?? [], []);
});
