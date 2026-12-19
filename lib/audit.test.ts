import { runConversation, type ChatMessage } from "@tensorpass/aiconnect";
import test from "node:test";
import assert from "node:assert/strict";
import { instructions, discoveryInstructions } from "./concierge.ts";
import { audit } from "./audit.ts";

for (const mode of ["optional", "nullable", "split"] as const) {
  for (const continued of [false, true]) {
    test(
      mode + (continued ? " with previous tool history" : " fresh"),
      async () => {
        const logs: object[] = [];
        const { tools, system } = audit(
          mode,
          mode === "split" ? discoveryInstructions : instructions,
          (r) => logs.push(r),
        );
        const offered = await tools.listTools();
        const schema = offered.find(
          (d) => d.name === "search_events",
        )!.inputSchema;
        assert.deepEqual(
          schema.required ?? [],
          mode === "nullable"
            ? ["location", "category", "date", "max_budget"]
            : [],
        );
        if (mode === "nullable")
          assert.ok(
            Object.values(schema.properties as object).every(
              (p) => p.anyOf[1].type === "null",
            ),
          );
        const empty = {
          location: null,
          category: null,
          date: null,
          max_budget: null,
        };
        function encode(filters: Record<string, unknown>) {
          return mode === "nullable" ? { ...empty, ...filters } : filters;
        }
        const prior = encode({
          location: "Lagos",
          category: "Music",
          max_budget: 0,
        });
        const history: ChatMessage[] = continued
          ? [
              { role: "user", content: "Free Lagos music" },
              {
                role: "assistant",
                content: "",
                toolCalls: [
                  { id: "previous", name: "search_events", arguments: prior },
                ],
              },
              {
                role: "tool",
                name: "search_events",
                toolCallId: "previous",
                content: JSON.stringify({
                  count: 0,
                  filters: prior,
                  events: [],
                }),
              },
              { role: "assistant", content: "No matches." },
            ]
          : [];
        const cases: [string, Record<string, unknown>, number][] = [
          ["All events", {}, 12],
          ["Lagos", { location: "Lagos" }, 3],
          ["February 27, 2027", { date: "2027-02-27" }, 1],
          ["Free", { max_budget: 0 }, 3],
        ];
        for (const [prompt, filters, count] of cases) {
          const name =
            mode === "split" && !Object.keys(filters).length
              ? "list_events"
              : "search_events";
          const args = encode(filters);
          let step = 0;
          await runConversation({
            tools,
            messages: [
              { role: "system", content: system },
              ...history,
              { role: "user", content: prompt },
            ],
            session: {
              providerId: "test",
              model: "controlled-replay",
              async chat(request) {
                assert.deepEqual(request.messages[0], {
                  role: "system",
                  content: system,
                });
                assert.equal(
                  request.messages.some(
                    (m) => m.role === "tool" && m.toolCallId === "previous",
                  ),
                  continued,
                );
                if (step++ === 0) {
                  assert.deepEqual(
                    request.tools?.find((t) => t.name === name)?.inputSchema,
                    offered.find((t) => t.name === name)?.inputSchema,
                  );
                  return {
                    model: "controlled-replay",
                    finishReason: "toolCalls",
                    message: {
                      role: "assistant",
                      content: "",
                      toolCalls: [{ id: "current", name, arguments: args }],
                    },
                  };
                }
                const reply = request.messages.at(-1);
                assert.ok(
                  reply?.role === "tool" && typeof reply.content === "string",
                );
                const result = JSON.parse(reply.content);
                assert.equal(result.count, count);
                assert.deepEqual(result.filters, filters);
                return {
                  model: "controlled-replay",
                  finishReason: "stop",
                  message: { role: "assistant", content: "Done." },
                };
              },
            },
          });
          assert.deepEqual(logs.at(-1), {
            mode,
            tool: name,
            received: args,
            applied: filters,
            count,
            status: "OK",
          });
        }
        assert.equal(logs.length, 4);
      },
    );
  }
}
test("reject malformed experimental calls without exposing free text or unrelated keys", async () => {
  const logs: object[] = [];
  for (const mode of ["nullable", "split"] as const) {
    const { tools } = audit(
      mode,
      mode === "split" ? discoveryInstructions : instructions,
      (r) => logs.push(r),
    );
    for (const args of [
      { location: "PRIVATE", PRIVATE: "PRIVATE" },
      { location: null, category: null, date: null, max_budget: false },
      {
        location: null,
        category: null,
        date: null,
        max_budget: null,
        PRIVATE: null,
      },
    ]) {
      const reply = await tools.callTool(
        mode === "split" ? "list_events" : "search_events",
        args,
      );
      assert.equal(JSON.parse(String(reply)).code, "INVALID_ARGUMENTS");
    }
    await tools.callTool("PRIVATE", {
      id: "PRIVATE",
      location: "PRIVATE",
      max_budget: ["PRIVATE"],
    });
  }
  assert.equal(logs.length, 8);
  assert.ok(!JSON.stringify(logs).includes("PRIVATE"));
});
