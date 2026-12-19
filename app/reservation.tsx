"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import { Summary, money, type EventItem } from "./catalogue";
import { review, type Review, type Booking } from "../lib/reservations";
import { approve, Duplicate } from "./ticket-store";
import { CheckCircle } from "lucide-react";
export default function Reservation({
  item,
  initial = 1,
}: {
  item: EventItem;
  initial?: number;
}) {
  const [qty, set] = useState(initial),
    [intent, show] = useState<Review>(),
    [saved, save] = useState<Booking>(),
    [busy, wait] = useState(false),
    [consent, agree] = useState(false),
    [additional, more] = useState(false),
    [error, report] = useState("");
  const lock = useRef(false);
  async function commit() {
    if (!intent || !consent || lock.current) return;
    lock.current = true;
    wait(true);
    report("");
    try {
      save(await approve({ kind: "confirm", review: intent, additional }));
    } catch (e) {
      if (e instanceof Duplicate) {
        more(true);
        agree(false);
        report(
          "You already have a reservation for this attendee and event. Confirm again only to create a separate reservation.",
        );
      } else
        report(
          "Unable to save. Check My Tickets for storage errors before retrying.",
        );
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  if (saved)
    return (
      <main className="wrap">
        <section className="panel stack receipt">
          <CheckCircle />
          <h1>
            <span role="status">Demo reservation confirmed</span>
          </h1>
          <Summary item={item} />
          <strong>
            {saved.quantity} × {money(saved.unitPrice)} · Total{" "}
            {money(saved.total)}
          </strong>
          <span>Reference {saved.id}</span>
          <p>
            Saved in this browser. No payment collected. Demo tickets are not
            valid for admission.
          </p>
          <Link className="btn primary" href={"/tickets#" + saved.id}>
            View digital tickets
          </Link>
          <Link href="/discover">Explore events →</Link>
        </section>
      </main>
    );
  return (
    <main className="wrap">
      <Link href={"/events/" + item.id}>← Back to event</Link>
      <h1 className="sr-only">Reserve tickets for {item.title}</h1>
      <form
        autoComplete="off"
        className="detail"
        onSubmit={(e) => {
          e.preventDefault();
          if (intent) return;
          // Unnamed controls cannot leak attendee fields into a native GET before hydration.
          const form = e.currentTarget;
          function field(id: string) {
            const input = form.elements.namedItem(id);
            return input instanceof HTMLInputElement ? input.value : "";
          }
          try {
            show(
              review(
                { eventId: item.id, quantity: qty },
                {
                  name: field("attendee-name"),
                  email: field("attendee-email"),
                  phone: field("attendee-phone"),
                },
              ),
            );
            report("");
          } catch {
            report("Check your name, email, phone and ticket quantity.");
          }
        }}
      >
        <article className="card">
          <Summary item={item} />
        </article>
        <section className="panel stack">
          <progress
            aria-label="Reservation progress"
            max={3}
            value={intent ? 2 : 1}
          />
          <strong aria-live="polite">
            {intent ? "2 · Review reservation" : "1 · Attendee details"}
          </strong>
          <label>
            Full name
            <input
              id="attendee-name"
              required
              maxLength={100}
              pattern=".*\S.*"
              placeholder="Alex Morgan"
              readOnly={!!intent}
            />
          </label>
          <label>
            Email address
            <input
              id="attendee-email"
              required
              type="email"
              maxLength={254}
              placeholder="alex@example.com"
              readOnly={!!intent}
            />
          </label>
          <label>
            Phone number (7–15 digits)
            <input
              id="attendee-phone"
              required
              type="tel"
              pattern="[+]?[0-9]{7,15}"
              placeholder="+12025550123"
              readOnly={!!intent}
            />
          </label>
          <label>
            Ticket quantity (1–20)
            <input
              type="number"
              required
              min={1}
              max={20}
              defaultValue={initial}
              onChange={(e) => set(Number(e.target.value))}
              readOnly={!!intent}
            />
          </label>
          <p>
            Use fictional details. Never enter sensitive personal information.
            Only the attendee name is saved with your tickets in this browser.
            Email and phone stay in this form.
          </p>
        </section>
        <aside className="panel stack">
          <h2>Order summary</h2>
          {qty} × {money(item.price)}
          <h3 aria-live="polite">Total {money(qty * item.price)}</h3>
          <p>
            Demo only. No payment is collected. Tickets are not valid for
            admission.
          </p>
          {error && <strong role="alert">{error}</strong>}
          {intent ? (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => agree(e.target.checked)}
                  disabled={busy}
                />{" "}
                {additional
                  ? "I want a separate reservation"
                  : "I approve this demo reservation"}
              </label>
              <button
                type="button"
                className="btn primary"
                disabled={busy || !consent}
                onClick={commit}
              >
                {busy
                  ? "Saving…"
                  : additional
                    ? "Confirm separate reservation"
                    : "Confirm demo reservation"}
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => {
                  show(undefined);
                  more(false);
                  agree(false);
                  report("");
                }}
              >
                Edit details
              </button>
              {!busy && (
                <Link href={"/events/" + item.id}>Decline reservation</Link>
              )}
            </>
          ) : (
            <button className="btn primary">Review reservation</button>
          )}
        </aside>
      </form>
    </main>
  );
}
