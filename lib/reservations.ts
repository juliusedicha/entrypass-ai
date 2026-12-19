import { z } from "zod";
import { events } from "./catalog.ts";

export const quantity = z.number().int().min(1).max(20);
export const eventId = z.enum(events.map((e) => e.id));
export const quoteInput = z.strictObject({ eventId, quantity });
export const attendee = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(254),
  phone: z.string().regex(/^\+?[0-9]{7,15}$/),
});
export function quote(input: unknown) {
  const args = quoteInput.parse(input);
  const event = events.find((e) => e.id === args.eventId)!;
  return {
    ...args,
    unitPrice: event.price,
    total: event.price * args.quantity,
    currency: "NGN" as const,
    demo: true as const,
  };
}
export function review(input: unknown, person: unknown) {
  const { name } = attendee.parse(person);
  return {
    ...quote(input),
    attendee: { name },
    id: crypto.randomUUID(),
    status: "awaiting_confirmation" as const,
  };
}
export type Review = ReturnType<typeof review>;
const stored = z
  .strictObject({
    id: z.uuidv4(),
    eventId,
    quantity,
    unitPrice: z.int().nonnegative(),
    total: z.int().nonnegative(),
    currency: z.literal("NGN"),
    demo: z.literal(true),
    attendee: z.strictObject({ name: attendee.shape.name }),
    createdAt: z.iso.datetime(),
    cancelledAt: z.iso.datetime().nullable(),
    status: z.enum(["confirmed", "cancelled"]),
    tickets: z.array(z.uuidv4()).max(20),
  })
  .refine((r) => {
    const price = quote({ eventId: r.eventId, quantity: r.quantity });
    return (
      r.total === price.total &&
      r.unitPrice === price.unitPrice &&
      r.tickets.length === r.quantity &&
      new Set([r.id, ...r.tickets]).size === r.quantity + 1 &&
      (!r.cancelledAt ||
        Date.parse(r.cancelledAt) >= Date.parse(r.createdAt)) &&
      (r.status === "cancelled") === (r.cancelledAt !== null)
    );
  });
export type Booking = z.infer<typeof stored>;
export function confirm(intent: Review) {
  if (intent.status !== "awaiting_confirmation") throw Error("Invalid review");
  return stored.parse({
    ...intent,
    status: "confirmed",
    createdAt: new Date().toISOString(),
    cancelledAt: null,
    tickets: Array.from({ length: quantity.parse(intent.quantity) }, () =>
      crypto.randomUUID(),
    ),
  });
}
export function cancel(record: Booking) {
  if (record.status !== "confirmed") throw Error("Already cancelled");
  return stored.parse({
    ...record,
    status: "cancelled",
    cancelledAt: new Date().toISOString(),
  });
}
export function records(input: unknown) {
  return z.array(stored).parse(input);
}

// Reject every record involved in an ID collision. Keep independent valid
// records available without rewriting or deleting anything during reads.
export function inspectBookings(input: unknown[]) {
  const counts = new Map<string, number>();
  const valid: Booking[] = [];
  for (const item of input) {
    const parsed = stored.safeParse(item);
    if (!parsed.success) continue;
    valid.push(parsed.data);
    for (const id of [parsed.data.id, ...parsed.data.tickets])
      counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const rows = valid.filter((r) =>
    [r.id, ...r.tickets].every((id) => counts.get(id) === 1),
  );
  return { rows, damaged: input.length - rows.length };
}
