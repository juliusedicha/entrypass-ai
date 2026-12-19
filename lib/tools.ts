import type { ToolSource } from "@tensorpass/aiconnect";
import { z } from "zod";
import { events, categories } from "./catalog.ts";
export const search = z.strictObject({
  location: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .describe("City name, e.g. Lagos")
    .optional(),
  category: z.enum(categories).optional(),
  date: z.iso
    .date()
    .describe(
      "Only for a single exact day requested by the visitor (YYYY-MM-DD). Omit for all dates, no date, or a range. Never guess a day.",
    )
    .optional(),
  max_budget: z
    .number()
    .int()
    .nonnegative()
    .describe("Inclusive maximum in whole Nigerian naira, zero for free events")
    .optional(),
});
const details = z.strictObject({
  id: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .describe("Event ID returned by search_events"),
});
function definition(
  name: string,
  description: string,
  schema: typeof search | typeof details,
) {
  return {
    name,
    description,
    annotations: { readOnlyHint: true },
    inputSchema: z.toJSONSchema(schema, { target: "draft-7" }),
  };
}
function invalid(error: z.ZodError) {
  return JSON.stringify({
    ok: false,
    code: "INVALID_ARGUMENTS",
    issues: error.issues.map((i) => ({
      field: i.path.join(".") || "arguments",
      message: i.message,
    })),
    hint: "Correct the fields using the tool schema and retry. Omit unused filters.",
  });
}
export const tools: ToolSource = {
  async listTools() {
    return [
      definition(
        "search_events",
        'Search fictional events. Every filter is independently optional. Use {} for the full catalogue. For all dates omit date entirely, e.g. {"location":"Lagos"}. Free means max_budget 0.',
        search,
      ),
      definition(
        "get_event_details",
        "Look up one fictional event by ID.",
        details,
      ),
    ];
  },
  async callTool(name, args) {
    if (name === "search_events") {
      const parsed = search.safeParse(args);
      if (!parsed.success) return invalid(parsed.error);
      const { location, category, date, max_budget } = parsed.data;
      const matches = events.filter(
        (e) =>
          (!location || e.location.toLowerCase() === location.toLowerCase()) &&
          (!category || category === e.category) &&
          (!date || date === e.date) &&
          (max_budget === undefined || e.price <= max_budget),
      );
      return JSON.stringify({
        ok: true,
        currency: "NGN",
        timezone: "Africa/Lagos",
        filters: parsed.data,
        count: matches.length,
        events: matches,
      });
    }
    if (name === "get_event_details") {
      const parsed = details.safeParse(args);
      if (!parsed.success) return invalid(parsed.error);
      const event = events.find((e) => e.id === parsed.data.id);
      return JSON.stringify(
        event
          ? { ok: true, currency: "NGN", timezone: "Africa/Lagos", event }
          : {
              ok: false,
              code: "NOT_FOUND",
              hint: "Use an ID from search_events.",
            },
      );
    }
    return JSON.stringify({
      ok: false,
      code: "UNKNOWN_TOOL",
      hint: "Use search_events or get_event_details.",
    });
  },
};
