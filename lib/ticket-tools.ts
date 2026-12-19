import { z } from "zod";
import { events } from "./catalog.ts";
import { quote, quoteInput, eventId } from "./reservations.ts";
const tools = [
  {
    name: "prepare_reservation",
    description:
      "Quote demo tickets for a catalogue event. Opens an attendee and confirmation form via a link. Does not book.",
    schema: quoteInput,
  },
  {
    name: "list_reservations",
    description:
      "Show a private link to My Tickets for viewing or cancelling reservations. Returns no records.",
    schema: z.strictObject({}),
  },
  {
    name: "get_reservation",
    description:
      "Show a private ticket management link for one event. Never confirms existence or cancellation.",
    schema: z.strictObject({ eventId }),
  },
];
export const ticketDefinitions = tools.map(({ schema, ...t }) => ({
  ...t,
  annotations: { readOnlyHint: true },
  inputSchema: z.toJSONSchema(schema, { target: "draft-7" }),
}));
export function ticketTool(name: string, args: unknown) {
  const tool = tools.find((t) => t.name === name);
  if (!tool) return;
  const parsed = tool.schema.safeParse(args);
  if (!parsed.success)
    return {
      ok: false as const,
      code: "INVALID_ARGUMENTS",
      hint: "Use only catalogue IDs and whole quantities from 1 to 20. Never send personal information.",
    };
  const id = eventId.safeParse(Reflect.get(parsed.data, "eventId")).data;
  if (name !== "prepare_reservation")
    return {
      ok: true as const,
      action: "manage" as const,
      eventId: id,
      notice:
        "Private app view only. No access to booking status. No action taken.",
    };
  const summary = quote(parsed.data);
  const event = events.find((e) => e.id === summary.eventId)!;
  return {
    ok: true as const,
    action: "review" as const,
    ...summary,
    title: event.title,
    date: event.date,
    time: event.time,
    venue: event.venue,
    location: event.location,
    notice:
      "Quote only. No reservation made. The user must review and confirm in the app.",
  };
}
