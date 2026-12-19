import { ticketDefinitions, ticketTool } from "./ticket-tools.ts";
import { advanced, advancedDefinitions, parseOperation } from "./advanced.ts";
import { events } from "./catalog.ts";
import type { ToolSource } from "@tensorpass/aiconnect";
import { tools, search } from "./tools.ts";
import { z } from "zod";

const empty = z.strictObject({});
const listing = {
  name: "list_events",
  description:
    "List the entire event catalogue across all cities, categories, dates and prices. Call once with {} for unrestricted discovery.",
  annotations: { readOnlyHint: true },
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
};

// The SDK passes one signal through a conversation run, including successive
// model steps. Never share results across signals or cache unscoped calls.
export function discoveryTools(base: ToolSource): ToolSource {
  const pending = new WeakMap<
    AbortSignal,
    Map<string, ReturnType<ToolSource["callTool"]>>
  >();
  const runs = new WeakMap<AbortSignal, Map<string, string>>();
  return {
    async listTools(options) {
      const definitions = await base.listTools(options);
      return [
        listing,
        ...ticketDefinitions,
        ...advancedDefinitions,
        ...definitions.map((d) =>
          d.name === "search_events"
            ? {
                ...d,
                description:
                  "Filter the catalogue by explicitly requested city, category, exact date or maximum budget. Omit every unused field. For the entire catalogue use list_events.",
              }
            : d,
        ),
      ];
    },
    async callTool(name, args, options) {
      options?.signal?.throwIfAborted();
      const ticket = ticketTool(name, args);
      if (ticket) return JSON.stringify(ticket);
      const operation = parseOperation(name, args);
      if (operation) {
        const signal = options?.signal;
        const cache = signal
          ? (runs.get(signal) ?? new Map<string, string>())
          : undefined;
        const key = operation.success
          ? JSON.stringify([name, operation.data])
          : undefined;
        const hit = key && cache?.get(key);
        if (hit)
          return JSON.stringify({
            ...JSON.parse(hit),
            repeated: true,
            hint: "Already evaluated. Answer using these results. Do not repeat.",
          });
        const raw = JSON.stringify(advanced(name, args, operation));
        if (signal && cache && key) {
          cache.set(key, raw);
          runs.set(signal, cache);
        }
        return raw;
      }
      if (name === "list_events" && !empty.safeParse(args).success)
        return JSON.stringify({
          ok: false,
          code: "INVALID_ARGUMENTS",
          hint: "list_events accepts only {}. Use search_events for filters.",
        });
      if (name !== "list_events" && name !== "search_events")
        return base.callTool(name, args, options);
      const signal = options?.signal;
      signal?.throwIfAborted();
      const run = signal
        ? (runs.get(signal) ?? new Map<string, string>())
        : undefined;
      if (signal && run) runs.set(signal, run);
      // Key validated matches only. JSON.stringify alone would conflate NaN,
      // null, undefined and other malformed values.
      const parsed = search.safeParse(args);
      if (!parsed.success) return base.callTool(name, args, options);
      const key = JSON.stringify([name, parsed.data]);
      const previous = run?.get(key);
      if (previous) {
        const result = JSON.parse(previous);
        // Provide a separate public reference once if the model is stuck.
        // Never substitute these records for matches or alter the filtered count.
        if (result.count === 0 && !run?.has("reference")) {
          run?.set("reference", "sent");
          return JSON.stringify({
            ...result,
            repeated: true,
            unfilteredReference: {
              count: events.length,
              events: events.map(
                ({
                  id,
                  title,
                  category,
                  date,
                  time,
                  location,
                  venue,
                  price,
                }) => ({
                  id,
                  title,
                  category,
                  date,
                  time,
                  location,
                  venue,
                  price,
                }),
              ),
            },
            hint: "The filtered query still has zero matches. The separate unfilteredReference is the full public catalogue, not matches. Use it for unrestricted discovery or apply only the visitor's actual constraints. Do not retry this call.",
          });
        }
        return JSON.stringify({
          ...result,
          repeated: true,
          hint: "This exact query already ran. Do not repeat it. Respect requested constraints. For unrestricted discovery use list_events with {}.",
        });
      }
      const active = signal
        ? (pending.get(signal) ??
          new Map<string, ReturnType<ToolSource["callTool"]>>())
        : undefined;
      const current = active?.get(key);
      if (current) {
        const value = await current;
        if (typeof value !== "string") return value;
        return JSON.stringify({
          ...JSON.parse(value),
          repeated: true,
          hint: "Already evaluated. Do not repeat.",
        });
      }
      const task = base.callTool("search_events", args, options);
      if (signal && active) {
        active.set(key, task);
        pending.set(signal, active);
      }
      const raw = await task.finally(() => active?.delete(key));
      if (typeof raw !== "string") return raw;
      const result = JSON.parse(raw);
      if (!result.ok) return raw;
      if (!result.count)
        result.hint =
          "No matches for these filters. Do not repeat them. If the visitor requested the entire catalogue call list_events with {}. Otherwise report no matches or correct only unintended filters.";
      const response = JSON.stringify(result);
      if (signal) {
        const cache = run ?? new Map<string, string>();
        cache.set(key, response);
        runs.set(signal, cache);
      }
      return response;
    },
  };
}
const source = discoveryTools(tools);
const counts = new WeakMap<AbortSignal, number>();
export const discovery: ToolSource = {
  listTools: source.listTools,
  async callTool(name, args, options) {
    const raw = await source.callTool(name, args, options);
    if (
      process.env.NODE_ENV === "development" &&
      typeof window !== "undefined" &&
      typeof raw === "string"
    ) {
      const signal = options?.signal;
      const calls = signal ? (counts.get(signal) ?? 0) + 1 : 1;
      if (signal) counts.set(signal, calls);
      const data = JSON.parse(raw);
      const known = [
        "list_events",
        "search_events",
        "get_event_details",
        ...[...advancedDefinitions, ...ticketDefinitions].map((d) => d.name),
      ];
      console.debug("EntryPass tool", {
        calls,
        tool: known.includes(name) ? name : "unknown",
        fields: [
          "date",
          "location",
          "category",
          "categories",
          "max_budget",
          "budget",
          "id",
          "ids",
          "cheapest_only",
        ].filter((k) => Object.hasOwn(args, k)),
        countryAsCity: args.location === "Nigeria",
        firstDay: args.date === "2027-01-01",
        highBudget:
          typeof args.max_budget === "number" &&
          args.max_budget > Math.max(...events.map((e) => e.price)),
        ok: data.ok === true,
        count: data.count,
        repeated: !!data.repeated,
        reference: !!data.unfilteredReference,
      });
    }
    return raw;
  },
};
