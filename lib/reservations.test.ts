import test from "node:test";
import assert from "node:assert/strict";
import {
  inspectBookings,
  quote,
  review,
  confirm,
  cancel,
  records,
} from "./reservations.ts";
import { discovery } from "./discovery-tools.ts";
const person = {
  name: "Alex Morgan",
  email: "alex@example.com",
  phone: "+12025550123",
};
const input = { eventId: "lagoon", quantity: 2 };
test("paid and free demo quotes use catalogue pricing", () => {
  assert.equal(quote(input).total, 24000);
  assert.equal(quote({ eventId: "build", quantity: 3 }).total, 0);
  for (const quantity of [0, -1, 1.1, "2", 21, NaN])
    assert.throws(() => quote({ ...input, quantity }));
  assert.throws(() => quote({ ...input, eventId: "bad" }));
  assert.throws(() => quote({ ...input, total: 1 }));
});
test("reject malformed attendee data and price manipulation", () => {
  for (const fields of [{ name: " " }, { phone: "bad" }, { email: "test" }])
    assert.throws(() => review(input, { ...person, ...fields }));
  const intent = review(input, person);
  assert.throws(() => confirm({ ...intent, total: 1 }));
  assert.throws(() =>
    confirm({ ...intent, status: "confirmed" } as unknown as typeof intent),
  );
});
test("reservation IDs, distinct QR payloads and terminal cancellation", () => {
  const intent = review(input, person);
  const row = confirm(intent);
  assert.equal(row.id, intent.id);
  assert.notEqual(row.id, review(input, person).id);
  assert.deepEqual(row.attendee, { name: person.name });
  assert.equal(new Set(row.tickets).size, 2);
  assert.equal(row.demo, true);
  assert.throws(() => records([{ ...row, tickets: [row.id, row.id] }]));
  const stopped = cancel(row);
  assert.ok(stopped.cancelledAt);
  assert.throws(() => cancel(stopped));
});
test("SDK tools cannot read attendee records or commit a reservation", async () => {
  const defs = (await discovery.listTools()).filter((d) =>
    d.name.includes("reservation"),
  );
  assert.equal(defs.length, 3);
  assert.ok(defs.every((d) => d.annotations?.readOnlyHint));
  const call = async (name: string, args: Record<string, unknown>) =>
    JSON.parse(String(await discovery.callTool(name, args)));
  const first = await call("prepare_reservation", input);
  assert.equal(first.total, 24000);
  assert.deepEqual(await call("prepare_reservation", input), first);
  assert.equal(
    (await call("prepare_reservation", { ...input, attendee: person })).ok,
    false,
  );
  for (const name of ["confirm_reservation", "cancel_reservation"])
    assert.equal((await call(name, { approved: true })).ok, false);
  assert.equal((await call("list_reservations", {})).action, "manage");
  assert.equal(
    (await call("get_reservation", { eventId: "cloud" })).eventId,
    "cloud",
  );
});

test("damaged rows are isolated and duplicate QR identifiers are quarantined", () => {
  const first = confirm(review(input, person)),
    second = confirm(review(input, person));
  const damaged = [
    null,
    {},
    { ...second, total: 1 },
    { ...second, tickets: [second.id, crypto.randomUUID()] },
    { ...cancel(second), cancelledAt: "2001-01-01T00:00:00.000Z" },
  ];
  assert.deepEqual(inspectBookings([first, ...damaged]), {
    rows: [first],
    damaged: damaged.length,
  });
  assert.equal(
    inspectBookings([first, { ...second, tickets: first.tickets }]).damaged,
    2,
  );
});
test("stored status, timestamps and opaque v4 identifiers are validated", () => {
  const row = confirm(review(input, person));
  for (const patch of [
    { status: "draft" },
    { cancelledAt: row.createdAt },
    { tickets: [person.email, person.phone] },
    { attendee: person },
    { demo: false },
    { currency: "USD" },
    { createdAt: "invalid" },
  ])
    assert.equal(inspectBookings([{ ...row, ...patch }]).damaged, 1);
});
