import { discovery } from "./discovery-tools.ts";
import type { ToolSource } from "@tensorpass/aiconnect";
import { events } from "./catalog.ts";
import { tools } from "./tools.ts";

type Mode = "optional" | "nullable" | "split";
const fields = ["location", "category", "date", "max_budget"];
const known = [...fields, "id"];
// Never serialize arbitrary model text, unknown keys, nested data or SDK context.
function safe(args: Record<string, unknown>) {
  const result: Record<string, unknown> = {};
  for (const key of known) {
    if (!Object.hasOwn(args, key)) continue;
    const value = args[key];
    const allowed =
      value === null ||
      (key === "max_budget" &&
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 0 &&
        value <= 1000000) ||
      (key === "date" &&
        typeof value === "string" &&
        /^20\d\d-\d\d-\d\d$/.test(value)) ||
      (typeof value === "string" &&
        events.some(
          (e) =>
            (key === "location" &&
              e.location.toLowerCase() === value.trim().toLowerCase()) ||
            (key === "category" && e.category === value) ||
            (key === "id" && e.id === value),
        ));
    result[key] = allowed ? value : "[redacted]";
  }
  if (Object.keys(args).some((k) => !known.includes(k)))
    result.otherFields = true;
  return result;
}

export function audit(
  mode: Mode,
  baseline: string,
  emit: (record: object) => void = (record) =>
    console.info("[EP2C]", JSON.stringify(record)),
) {
  const nullable = mode === "nullable";
  const split = mode === "split";
  const hint =
    "Supply all four fields. Use null for each unused filter, including date when no single day is requested. Zero means free.";
  const system = nullable
    ? baseline
        .replace("Use {} to browse everything.", hint)
        .replace("omit date entirely", "set date to null")
        .replace(
          "repeat the search without it",
          "repeat with that field set to null",
        )
    : baseline;
  const source: ToolSource = {
    async listTools() {
      if (split) return discovery.listTools();
      const definitions = await tools.listTools();
      const search = definitions.find((d) => d.name === "search_events")!;
      if (nullable) {
        search.description = "Search fictional events. " + hint;
        const props = search.inputSchema.properties as Record<
          string,
          Record<string, unknown>
        >;
        for (const field of fields) {
          const property = { ...props[field] };
          if (field === "date")
            property.description =
              "One requested YYYY-MM-DD day, otherwise null.";
          props[field] = { anyOf: [property, { type: "null" }] };
        }
        search.inputSchema.required = [...fields];
      }
      return definitions;
    },
    async callTool(name, args, options) {
      const normalize = nullable && name === "search_events";
      const missing =
        normalize &&
        fields.some((k) => !Object.hasOwn(args, k) || args[k] === undefined);
      const normalized = normalize
        ? Object.fromEntries(
            Object.entries(args).filter(
              ([key, value]) => value !== null || !fields.includes(key),
            ),
          )
        : args;
      const raw = missing
        ? JSON.stringify({ ok: false, code: "INVALID_ARGUMENTS", hint })
        : await (split ? discovery : tools).callTool(name, normalized, options);
      if (typeof raw !== "string") return raw;
      const result = JSON.parse(raw);
      if (normalize && result.code === "INVALID_ARGUMENTS") result.hint = hint;
      emit({
        mode,
        tool: ["search_events", "get_event_details", "list_events"].includes(
          name,
        )
          ? name
          : "unknown",
        received: safe(args),
        applied: result.filters ? safe(result.filters) : null,
        count:
          result.count ??
          (result.event ? 1 : result.code === "NOT_FOUND" ? 0 : null),
        status: result.repeated ? "REUSED" : (result.code ?? "OK"),
      });
      return normalize ? JSON.stringify(result) : raw;
    },
  };
  return { tools: source, system };
}
