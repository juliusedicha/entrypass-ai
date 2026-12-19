import {
  cancel,
  confirm,
  inspectBookings,
  type Booking,
  type Review,
} from "../lib/reservations";
type Action =
  | { kind: "clear" }
  | { kind: "confirm"; review: Review; additional: boolean }
  | { kind: "cancel"; id: string };
export class Duplicate extends Error {}
// A read and its conditional write share a single transaction across tabs.
// Never resolve success until IndexedDB commits the transaction.
function transact(
  action?: Action,
): Promise<ReturnType<typeof inspectBookings>> {
  return new Promise((resolve, reject) => {
    let blocked = false;
    const open = indexedDB.open("entrypass-demo", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("reservations", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onblocked = () => {
      blocked = true;
      reject(Error("Storage unavailable"));
    };
    open.onsuccess = () => {
      const db = open.result;
      if (blocked) {
        db.close();
        return;
      }
      db.onversionchange = () => db.close();
      try {
        const tx = db.transaction(
          "reservations",
          action ? "readwrite" : "readonly",
        );
        const store = tx.objectStore("reservations");
        let damaged = 0;
        let rows: Booking[] = [];
        let problem: unknown;
        tx.oncomplete = () => {
          db.close();
          resolve({ rows, damaged });
        };
        tx.onabort = () => {
          db.close();
          reject(problem ?? tx.error);
        };
        if (action?.kind === "clear") {
          store.clear();
          return;
        }
        const read = store.getAll();
        read.onsuccess = () => {
          try {
            ({ rows, damaged } = inspectBookings(read.result));
            if (!action) return;
            if (action.kind === "cancel") {
              const current = rows.find((r) => r.id === action.id);
              if (!current) throw Error("Missing reservation");
              const updated = cancel(current);
              store.put(updated);
              rows = [updated];
              return;
            }
            if (damaged) throw Error("Check damaged tickets before saving");
            const intent = action.review;
            const existing = rows.find((r) => r.id === intent.id);
            if (existing) {
              if (
                existing.status !== "confirmed" ||
                existing.eventId !== intent.eventId ||
                existing.quantity !== intent.quantity ||
                existing.attendee.name !== intent.attendee.name
              )
                throw Error("Expired request");
              rows = [existing];
              return;
            }
            if (
              !action.additional &&
              rows.some(
                (r) =>
                  r.status === "confirmed" &&
                  r.eventId === intent.eventId &&
                  r.attendee.name.toLowerCase() ===
                    intent.attendee.name.toLowerCase(),
              )
            )
              throw new Duplicate();
            const next = confirm(intent);
            store.add(next);
            rows = [next];
          } catch (error) {
            problem = error;
            tx.abort();
          }
        };
      } catch (e) {
        db.close();
        reject(e);
      }
    };
  });
}
export const listBookings = () => transact();
export async function approve(action: Exclude<Action, { kind: "clear" }>) {
  const {
    rows: [row],
  } = await transact(action);
  notify();
  return row;
}
export async function clearTickets() {
  await transact({ kind: "clear" });
  notify();
}
function notify() {
  window.dispatchEvent(new Event("tickets-updated"));
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("entrypass-tickets");
      channel.postMessage("updated");
      channel.close();
    }
  } catch {
    /* The committed transaction remains successful if messaging is unavailable. */
  }
}
