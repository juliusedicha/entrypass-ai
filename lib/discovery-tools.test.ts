import { runConversation, type ToolSource } from "@tensorpass/aiconnect";
import assert from "node:assert/strict";
import test from "node:test";
import { concierge } from "./concierge.ts";
import { discoveryTools } from "./discovery-tools.ts";
import { tools } from "./tools.ts";
import { events } from "./catalog.ts";

test("default list tool has no parameters and rejects filters", async () => {
  const source = concierge.tools;
  const [list] = await source.listTools();
  assert.equal(list.name, "list_events");
  assert.deepEqual(list.inputSchema, {
    type: "object",
    properties: {},
    additionalProperties: false,
  });
  const result = JSON.parse(String(await source.callTool("list_events", {})));
  assert.equal(result.count, 12);
  assert.deepEqual(result.events, events);
  assert.equal(
    JSON.parse(
      String(await source.callTool("list_events", { location: "Lagos" })),
    ).code,
    "INVALID_ARGUMENTS",
  );
});

test("five model requests use one search and retain the true filtered count", async () => {
  let calls = 0,
    steps = 0;
  const base: ToolSource = {
    ...tools,
    async callTool(...args) {
      calls++;
      return tools.callTool(...args);
    },
  };
  const source = discoveryTools(base);
  const args = {
    location: "Lagos",
    category: "Music",
    date: "2026-01-15",
    max_budget: 5000,
  };
  const results: string[] = [];
  await runConversation({
    tools: source,
    signal: new AbortController().signal,
    messages: [
      { role: "system", content: concierge.system },
      { role: "user", content: "List the catalogue" },
    ],
    onToolResult: (_, result) => results.push(result),
    session: {
      providerId: "test",
      model: "replay",
      async chat(request) {
        steps++;
        if (steps === 6) {
          assert.equal(request.tools, undefined);
          return {
            model: "replay",
            finishReason: "stop",
            message: { role: "assistant", content: "Done" },
          };
        }
        assert.ok(request.tools?.some((t) => t.name === "list_events"));
        return {
          model: "replay",
          finishReason: "toolCalls",
          message: {
            role: "assistant",
            content: "",
            toolCalls: [
              { id: String(steps), name: "search_events", arguments: args },
            ],
          },
        };
      },
    },
  });
  assert.equal(steps, 6);
  assert.equal(calls, 1);
  assert.equal(results.length, 5);
  for (const [i, text] of results.entries()) {
    const r = JSON.parse(text);
    assert.deepEqual(r.filters, args);
    assert.equal(r.count, 0);
    assert.deepEqual(r.events, []);
    assert.equal(Boolean(r.repeated), i > 0);
    if (i === 1)
      assert.deepEqual(
        r.unfilteredReference.events.map((e: { id: string }) => e.id),
        events.map((e) => e.id),
      );
    else assert.equal(r.unfilteredReference, undefined);
  }
});

test("changed constraints, new turns, invalid budgets and legitimate empty results remain independent", async () => {
  const source = concierge.tools;
  const signal = new AbortController().signal;
  async function query(args: Record<string, unknown>, scope = signal) {
    return JSON.parse(
      String(await source.callTool("search_events", args, { signal: scope })),
    );
  }
  assert.equal((await query({})).count, 12);
  assert.equal((await query({ location: "Lagos" })).count, 3);
  assert.equal((await query({ date: "2027-02-27" })).events[0].id, "cloud");
  assert.equal((await query({ max_budget: 0 })).count, 3);
  assert.equal((await query({ max_budget: 0 })).repeated, true);
  assert.equal(
    (await query({ max_budget: 0 }, new AbortController().signal)).repeated,
    undefined,
  );
  for (const max_budget of [null, NaN, [], false, "0", {}])
    assert.equal((await query({ max_budget })).code, "INVALID_ARGUMENTS");
  assert.equal(
    (await query({ location: "Lagos", category: "Music", max_budget: 0 }))
      .unfilteredReference,
    undefined,
  );
});

test("Phase 4 concierge review sequence returns catalogue counts", async () => {
  for (const [args, count] of [
    [{}, 12],
    [{ date: "2027-02-27" }, 1],
    [{ location: "Lagos" }, 3],
    [{ max_budget: 0 }, 3],
    [{ location: "Lagos", category: "Music", max_budget: 14999 }, 1],
    [{}, 12],
  ] as const) {
    const result = JSON.parse(
      String(
        await concierge.tools.callTool(
          Object.keys(args).length ? "search_events" : "list_events",
          args,
        ),
      ),
    );
    assert.equal(result.count, count);
    assert.equal(result.events.length, count);
  }
});
