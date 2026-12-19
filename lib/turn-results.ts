import type { ChatTurn, ToolActivity } from "@tensorpass/aiconnect-react";
import { advanced, filterEvents } from "./advanced.ts";
import { events, categories } from "./catalog.ts";
import { search } from "./tools.ts";
import { z } from "zod";

const details = z.strictObject({ id: z.string() });
function validated({ call, result }: Pick<ToolActivity, "call" | "result">) {
  if (!result) return;
  try {
    const data = JSON.parse(result);
    if (data?.ok !== true) return;
    const { name, arguments: args } = call;
    let rows: typeof events;
    const extra = advanced(name, args);
    if (extra) {
      if (!extra.ok) return;
      if (
        "budget" in extra &&
        (data.budget !== extra.budget ||
          data.total !== extra.total ||
          data.remaining !== extra.remaining)
      )
        return;
      rows = extra.events;
    } else if (name === "get_event_details") {
      const { id } = details.parse(args);
      rows = events.filter((e) => e.id === id);
      if (!rows.length) return;
    } else if (name === "search_events" || name === "list_events") {
      const f = search.parse(args);
      if (name === "list_events" && Object.keys(f).length) return;
      rows = filterEvents({
        ...f,
        categories: f.category ? [f.category] : undefined,
      });
    } else return;
    const actual = name === "get_event_details" ? [data.event] : data.events;
    if (
      !Array.isArray(actual) ||
      actual.length !== rows.length ||
      rows.some((e, i) =>
        Object.entries(e).some(([k, v]) => actual[i]?.[k] !== v),
      )
    )
      return;
    return {
      name,
      args,
      rows,
      extra,
      broad:
        name === "list_events" ||
        (name === "search_events" && !Object.keys(args).length),
    };
  } catch {
    return;
  }
}

// Restrict broad fallback results for unambiguous catalogue constraints.
// The SDK supplies a turn, not a binding between prose and one specific call.
function constrain(rows: typeof events, question: string) {
  const q = question.toLowerCase();
  const cities = events
    .map((e) => e.location)
    .filter((city) => q.includes(city.toLowerCase()));
  const cats = categories.filter((c) =>
    new RegExp("\\b" + c.toLowerCase() + "\\b").test(q),
  );
  const amount = q.match(
    /\b(under|below|less than|up to|within|at most|maximum of)\s*(?:₦|ngn\s*)?([\d,]+)\b/,
  );
  const max = amount
    ? Number(amount[2].replaceAll(",", "")) -
      Number(["under", "below", "less than"].includes(amount[1]))
    : Infinity;
  const dates = q.match(
    /\b\d{4}-\d\d-\d\d\b|\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?) \d{1,2},? \d{4}\b|\b\d{1,2} (?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?) \d{4}\b/g,
  );
  const days = dates?.map((date) => Date.parse(date + " UTC"));
  const range = days?.length === 2 && /\b(from|between|through|to)\b/.test(q);
  function matchesDay(date: string) {
    if (!days) return true;
    const day = Date.parse(date);
    return range ? day >= days[0] && day <= days[1] : days.includes(day);
  }
  const free =
    /\bfree\b/.test(q) && !/\b(not free|paid|including free)\b/.test(q);
  return rows.filter(
    (e) =>
      (!free || e.price === 0) &&
      e.price <= max &&
      (!cities.length || cities.includes(e.location)) &&
      (!cats.length || cats.includes(e.category)) &&
      matchesDay(e.date),
  );
}
type Turn = Pick<
  ChatTurn,
  "question" | "tools" | "failed" | "blocked" | "stopped"
> & { answer?: string };
type Candidate = NonNullable<ReturnType<typeof validated>>;

// No user text reaches ToolSource. Check intent only at the SDK turn boundary.
function compatible(candidate: Candidate, question: string) {
  const { args, name, extra } = candidate;
  const q = question.toLowerCase();
  const contextual =
    /\b(those|these|previous|them|that|which one|alternatives?)\b/.test(q);
  if (name === "compare_events") {
    const named = events.filter((e) => q.includes(e.title.toLowerCase()));
    return (
      /compar|versus|\bvs\b|difference/.test(q) &&
      named.every((e) => candidate.rows.includes(e)) &&
      (!named.length || named.length === candidate.rows.length)
    );
  }
  if (/\bcompare\b/.test(q)) return false;
  if (extra && "budget" in extra) {
    const amount = q.match(
      /(?:₦|ngn\s*|budget(?: of)?\s+|within\s+)([0-9,]+)/,
    )?.[1];
    if (amount && Number(amount.replaceAll(",", "")) !== extra.budget)
      return false;
    if (!/combination|budget|plan|afford|attend|spend|fit/.test(q))
      return false;
  } else if (/combination|plan my budget/.test(q)) return false;
  if (
    (args.cheapest_only === true || name === "cheapest_events") &&
    !/cheapest|lowest|least expensive|minimum|affordable/.test(q)
  )
    return false;
  if (
    Array.isArray(args.ids) &&
    !contextual &&
    !/cheapest|lowest|least expensive/.test(q) &&
    !candidate.rows.every((e) => q.includes(e.title.toLowerCase()))
  )
    return false;
  if (/cheapest/.test(q) && contextual && !Array.isArray(args.ids))
    return false;
  if (name === "get_event_details")
    return (
      contextual ||
      candidate.rows.some((e) => q.includes(e.title.toLowerCase())) ||
      /tell me more|details/.test(q)
    );
  if (name === "free_events" && !/free|zero|₦0/.test(q)) return false;
  if (typeof args.location === "string") {
    const city = args.location.trim().toLowerCase();
    if (city === "nigeria") return false;
    if (!contextual && !q.includes(city)) {
      const requested = constrain(events, q);
      if (
        !requested.length ||
        !requested.every((row) => candidate.rows.includes(row))
      )
        return false;
    }
  }
  if (typeof args.date === "string") {
    const day = new Date(args.date);
    const month = day
      .toLocaleString("en-US", { month: "short", timeZone: "UTC" })
      .toLowerCase();
    if (
      !q.includes(args.date) &&
      !(
        q.includes(month) &&
        new RegExp("\\b" + day.getUTCDate() + "(?:st|nd|rd|th)?\\b").test(q)
      )
    )
      return false;
  }
  const cats = Array.isArray(args.categories)
    ? args.categories
    : [args.category];
  if (
    !contextual &&
    cats.some(
      (c) =>
        typeof c === "string" &&
        !q.includes(c.toLowerCase()) &&
        !(c === "Technology" && /developer|software|tech/.test(q)),
    )
  )
    return false;
  if (typeof args.max_budget === "number") {
    const numbers =
      q.match(/\d[\d,]*/g)?.map((n) => Number(n.replaceAll(",", ""))) ?? [];
    const max = args.max_budget;
    if (
      !(max === 0 && q.includes("free")) &&
      !(
        name === "recommend_events" &&
        !numbers.length &&
        candidate.rows.length &&
        max <= Math.max(...events.map((e) => e.price))
      ) &&
      !numbers.some((n) => n === max || n === max + 1)
    )
      return false;
  }
  return true;
}
export function turnResults(turn: Turn) {
  if (
    turn.failed ||
    turn.stopped ||
    turn.blocked ||
    !turn.tools.length ||
    turn.tools.some((t) => t.result === null)
  )
    return;
  const calls = turn.tools.slice().reverse().map(validated);
  const candidates = calls.filter(
    (c): c is Candidate => !!c && compatible(c, turn.question),
  );
  const reset =
    /\b(without (any )?(restrictions|filters)|unrestricted|entire catalogue|every available event)\b/i.test(
      turn.question,
    );
  const selected = reset
    ? candidates.find((c) => c.broad)
    : (candidates.find((c) => !c.broad && c.name !== "get_event_details") ??
      candidates[0]);
  if (!selected || (!calls[0] && selected.broad)) return;
  if (selected.name === "compare_events") return selected;
  if (
    selected.broad &&
    /developer|software/i.test(turn.question) &&
    !/technology/i.test(turn.question)
  )
    return;

  const rows = constrain(selected.rows, turn.question);
  const q = turn.question.toLowerCase();
  if (
    selected.broad &&
    !reset &&
    rows.length === events.length &&
    !/\b(all|every|catalogue|catalog|browse|list)\b/i.test(q)
  )
    return;
  if (
    /\b(?:in|across)\s+(?!(?:your|the|this|our|my|all)\b)[a-z]/i.test(q) &&
    !events.some((e) => q.includes(e.location.toLowerCase())) &&
    !/\bnigeria\b/i.test(q) &&
    !selected.args.location
  )
    return;
  if (
    selected.extra &&
    "budget" in selected.extra &&
    rows.length !== selected.rows.length
  )
    return;
  if (!rows.length) {
    // An empty projection of a non-empty result is not evidence of absence.
    if (
      selected.rows.length ||
      selected.broad ||
      selected.name === "get_event_details"
    )
      return;
    if (
      constrain(events, turn.question).length &&
      !(
        typeof selected.args.location === "string" &&
        !events.some(
          (e) =>
            e.location.toLowerCase() ===
            String(selected.args.location).toLowerCase(),
        )
      )
    )
      return;
    if (
      turn.answer &&
      (!/\b(?:(?:no|zero|0) (?:\w+ ){0,3}(?:events?|matches|results)|none|couldn.t find|not found|aren.t any)\b/i.test(
        turn.answer,
      ) ||
        events.some((e) =>
          turn.answer!.toLowerCase().includes(e.title.toLowerCase()),
        ))
    )
      return;
  }
  if (
    /\bcheapest\b/i.test(q) &&
    !(selected.extra && "budget" in selected.extra)
  ) {
    const min = Math.min(...rows.map((e) => e.price));
    return { ...selected, rows: rows.filter((e) => e.price === min) };
  }
  return { ...selected, rows };
}
export function verificationState(turn: Turn, result = turnResults(turn)) {
  if (turn.stopped || turn.failed || turn.blocked) return "interrupted";
  if (turn.tools.some((t) => t.result === null)) return "pending";
  if (!result) return "inconclusive";
  return result.rows.length ? "matches" : "empty";
}
