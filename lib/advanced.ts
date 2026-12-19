import { z } from "zod";
import { categories, events } from "./catalog.ts";
import { search } from "./tools.ts";

const ids = z
  .array(z.enum(events.map((e) => e.id)))
  .min(1)
  .max(events.length)
  .refine((a) => new Set(a).size === a.length, "Use distinct event IDs");
const filters = search.omit({ category: true }).extend({
  categories: z
    .array(z.enum(categories))
    .min(1)
    .max(categories.length)
    .optional()
    .describe("Match any requested category"),
  ids: ids
    .optional()
    .describe(
      "Only for an explicit subset or follow-up, use the previous matching IDs",
    ),
});
const recommend = filters.extend({
  cheapest_only: z
    .boolean()
    .optional()
    .describe("Return only the lowest price including ties"),
});
const compare = z.strictObject({
  ids: ids.min(2).refine((a) => a.length >= 2, "Compare at least two events"),
});
const plan = filters.omit({ max_budget: true }).extend({
  budget: z
    .number()
    .int()
    .nonnegative()
    .describe("Total ticket budget in whole NGN"),
});
const simple = search.required();
const operations = [
  {
    name: "free_events",
    description: "All free events nationwide. No arguments.",
    schema: z.strictObject({}),
  },
  {
    name: "city_events",
    description:
      "All events in one city, every date and price. Supply the city only.",
    schema: simple.pick({ location: true }),
  },
  {
    name: "category_events",
    description: "All recommendations for one category, cheapest first.",
    schema: simple.pick({ category: true }),
  },
  {
    name: "date_events",
    description: "All events on one explicit ISO date.",
    schema: simple.pick({ date: true }),
  },
  {
    name: "city_category_price",
    description:
      "One city AND one category AND an inclusive maximum ticket price. All dates.",
    schema: simple.omit({ date: true }),
  },
  {
    name: "cheapest_events",
    description:
      "Return all lowest price ties from exactly the previous matching IDs.",
    schema: z.strictObject({ ids }),
  },
  {
    name: "plan_filtered_budget",
    description:
      "Only for combinations with additional explicit restrictions. For a total alone use plan_event_budget.",
    schema: plan,
  },

  {
    name: "recommend_events",
    description:
      "Recommend by requested categories, location, day or price, cheapest first. Software development maps to Technology.",
    schema: recommend,
  },
  {
    name: "compare_events",
    description:
      "Compare two or more distinct catalogue IDs in requested order.",
    schema: compare,
  },
  {
    name: "plan_event_budget",
    description:
      "Fit as many distinct events as possible into one total budget, one ticket each. No extra costs.",
    schema: plan.pick({ budget: true }),
  },
];
export const advancedDefinitions = operations.map(
  ({ schema, ...definition }) => ({
    ...definition,
    annotations: { readOnlyHint: true },
    inputSchema: z.toJSONSchema(schema, { target: "draft-7" }),
  }),
);
export function filterEvents(f: z.infer<typeof filters>) {
  return events.filter(
    (e) =>
      (!f.ids || f.ids.includes(e.id)) &&
      (!f.categories || f.categories.includes(e.category)) &&
      (!f.location || e.location.toLowerCase() === f.location.toLowerCase()) &&
      (!f.date || e.date === f.date) &&
      e.price <= (f.max_budget ?? Infinity),
  );
}
export function parseOperation(name: string, args: unknown) {
  return operations.find((o) => o.name === name)?.schema.safeParse(args);
}
export function advanced(
  name: string,
  args: unknown,
  parsed = parseOperation(name, args),
) {
  const invalid = {
    ok: false as const,
    code: "INVALID_ARGUMENTS",
    hint: "Check the schema. Use distinct known IDs, whole nonnegative naira and only requested filters.",
  };

  if (!parsed) return;
  if (!parsed.success) return invalid;
  const input: Record<string, unknown> = parsed.data;
  function result(rows: typeof events) {
    return {
      ok: true as const,
      count: rows.length,
      events: rows,
      currency: "NGN",
      timezone: "Africa/Lagos",
    };
  }
  if (name === "compare_events") {
    const p = compare.safeParse(args);
    if (!p.success) return invalid;
    const rows = p.data.ids.map((id) => events.find((e) => e.id === id)!);
    const prices = rows.map((e) => e.price);
    return {
      ...result(rows),
      priceDifference: Math.max(...prices) - Math.min(...prices),
      differences: (
        ["category", "location", "date", "time", "price", "venue"] as const
      ).filter((k) => new Set(rows.map((e) => e[k])).size > 1),
    };
  }
  const sorted = (f: z.infer<typeof filters>) =>
    filterEvents(f).sort(
      (a, b) => a.price - b.price || a.date.localeCompare(b.date),
    );
  if (!name.startsWith("plan_")) {
    let query: unknown = input;
    if (name === "free_events") query = { max_budget: 0 };
    if (name === "cheapest_events")
      query = { ids: input.ids, cheapest_only: true };
    if ("category" in input) {
      const { category, ...rest } = input;
      query = { ...rest, categories: [category] };
    }
    const p = recommend.safeParse(query);
    if (!p.success) return invalid;
    const rows = sorted(p.data);
    return {
      ...result(
        p.data.cheapest_only
          ? rows.filter((e) => e.price === rows[0].price)
          : rows,
      ),
      filters: p.data,
    };
  }
  if (name === "plan_event_budget" || name === "plan_filtered_budget") {
    const p = plan.safeParse(args);
    if (!p.success) return invalid;
    const { budget, ...f } = p.data;
    let total = 0;
    const rows = [];
    for (const e of sorted(f)) {
      if (e.price > budget - total) break;
      total += e.price;
      rows.push(e);
    }
    if (!rows.length)
      return {
        ok: false as const,
        code: "NO_FEASIBLE_PLAN",
        hint: "No tickets fit the supplied constraints. Do not report a total or repeat this plan.",
      };
    return {
      ...result(rows),
      objective:
        "Maximum attendance, one ticket each. Use total and remaining exactly.",
      filters: f,
      budget,
      total,
      remaining: budget - total,
    };
  }
}
