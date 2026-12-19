"use client";
import { useEffect, useState, useRef } from "react";
import dynamic from "next/dynamic";
const QRCodeSVG = dynamic(
  () => import("qrcode.react").then((m) => m.QRCodeSVG),
  { loading: () => <span role="status">Loading ticket code…</span> },
);
import Link from "next/link";
import { Printer, Ticket } from "lucide-react";
import { events } from "../../lib/catalog";
import type { Booking } from "../../lib/reservations";
import { approve, listBookings, clearTickets } from "../ticket-store";
import { money, Summary } from "../catalogue";
import styles from "./tickets.module.css";

function Pass({ row }: { row: Booking }) {
  const event = events.find((e) => e.id === row.eventId)!;
  const [pending, set] = useState(false),
    [busy, wait] = useState(false),
    [error, report] = useState(false);
  const [consent, agree] = useState(false);
  const lock = useRef(false);
  const active = row.status === "confirmed";
  async function cancel() {
    if (!consent || !pending || lock.current || !active) return;
    lock.current = true;
    wait(true);
    try {
      await approve({ kind: "cancel", id: row.id });
      set(false);
    } catch {
      report(true);
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  return (
    <article
      data-ticket={row.status}
      id={row.id}
      className={"card " + styles.pass}
    >
      <div>
        <Summary item={event} />
      </div>
      <div className={styles.body}>
        <div className="row">
          <strong>
            <Ticket /> EntryPass AI
          </strong>
          <b className={active ? styles.active : styles.inactive}>
            {active ? "Confirmed" : "Cancelled"}
          </b>
        </div>
        <h3>{row.attendee.name}</h3>
        <p>
          {row.quantity} × {money(row.unitPrice)} · Total {money(row.total)}
        </p>
        <p>
          Reservation reference
          <br />
          {row.id}
        </p>
        {active ? (
          <div className={styles.codes}>
            {row.tickets.map((id, i) => (
              <div key={id}>
                <QRCodeSVG
                  role="img"
                  aria-label={
                    "Demo QR for " +
                    event.title +
                    ", ticket " +
                    (i + 1) +
                    " of " +
                    row.quantity +
                    ". Not valid for admission."
                  }
                  title={"Demo ticket " + (i + 1)}
                  value={id}
                  size={132}
                  marginSize={4}
                  level="M"
                />
                <strong>
                  Ticket {i + 1} of {row.quantity}
                </strong>
                <small>{id}</small>
              </div>
            ))}
          </div>
        ) : (
          <p>
            Cancelled {new Date(row.cancelledAt!).toLocaleDateString("en-GB")}
          </p>
        )}
        <p>
          Demonstration only · Not valid for admission · No payment collected
        </p>
        {error && (
          <p role="alert">
            Cancellation could not be verified. Refresh My Tickets.
          </p>
        )}
        {active && (
          <div className={styles.actions}>
            {pending ? (
              <>
                <strong>
                  Cancel all {row.quantity} tickets for {event.title}? This
                  cannot be undone.
                </strong>
                <button
                  disabled={busy}
                  className="btn"
                  onClick={() => {
                    agree(false);
                    set(false);
                  }}
                >
                  Keep tickets
                </button>
                <label>
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => agree(e.target.checked)}
                  />{" "}
                  I approve cancellation
                </label>
                <button
                  disabled={busy || !consent}
                  className="btn"
                  onClick={cancel}
                >
                  Confirm cancellation
                </button>
              </>
            ) : (
              <>
                <button
                  className="btn primary"
                  onClick={() => {
                    const target = document.getElementById(row.id);
                    if (!target) return;
                    target.dataset.print = "yes";
                    try {
                      window.print();
                    } finally {
                      delete target.dataset.print;
                    }
                  }}
                >
                  <Printer /> Print tickets
                </button>
                <button className="btn" onClick={() => set(true)}>
                  Cancel reservation
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
export default function Tickets({ filter }: { filter?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [damaged, count] = useState(0);
  const [message, announce] = useState("");
  const [clearing, wait] = useState(false);
  async function clear() {
    if (clearing || !dialog.current?.open) return;
    wait(true);
    try {
      await clearTickets();
      announce("All demo reservations cleared from this browser.");
    } catch {
      announce("Unable to clear demo reservations. Check browser storage.");
    } finally {
      wait(false);
      dialog.current?.close();
    }
  }
  const [rows, set] = useState<Booking[]>(),
    [error, fail] = useState(false);
  useEffect(() => {
    let generation = 0;
    const load = () => {
      const current = ++generation;
      listBookings()
        .then((data) => {
          if (current === generation) {
            count(data.damaged);
            set(
              data.rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
            );
            fail(false);
          }
        })
        .catch(() => {
          if (current === generation) fail(true);
        });
    };
    let channel: BroadcastChannel | undefined;
    try {
      channel = new BroadcastChannel("entrypass-tickets");
    } catch {
      /* Refresh on focus instead. */
    }
    if (channel) channel.onmessage = load;
    window.addEventListener("focus", load);
    window.addEventListener("tickets-updated", load);
    load();
    return () => {
      generation++;
      channel?.close();
      window.removeEventListener("focus", load);
      window.removeEventListener("tickets-updated", load);
    };
  }, []);
  useEffect(() => {
    if (rows && location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [rows]);
  const visible = rows?.filter((r) => !filter || r.eventId === filter);
  return (
    <main className={"wrap " + styles.page}>
      <div className="row">
        <h1>
          My <em>Tickets</em>
        </h1>
        <Link href="/discover">Explore events →</Link>
      </div>
      <p>
        Demo reservations on this browser only. Clearing site data removes your
        tickets.
      </p>
      <p role="status">{message}</p>
      {damaged > 0 && (
        <p role="alert">
          Some saved tickets failed validation and are hidden. Print valid
          tickets before clearing demo data to restore booking.
        </p>
      )}
      {filter && <Link href="/tickets">Show all reservations →</Link>}
      {error ? (
        <p role="alert">
          Cannot access local tickets. Check browser storage and refresh.
        </p>
      ) : !visible ? (
        <p role="status">Loading tickets…</p>
      ) : !visible.length ? (
        <section className="panel stack">
          <Ticket />
          <h2>
            No reservations{" "}
            {filter
              ? "for " + events.find((e) => e.id === filter)?.title
              : "yet"}
          </h2>
          <Link href="/discover">Find an event →</Link>
        </section>
      ) : (
        (["confirmed", "cancelled"] as const).map((status) => {
          const group = visible.filter((r) => r.status === status);
          return group.length ? (
            <section key={status}>
              <h2>
                {status === "confirmed"
                  ? "Upcoming reservations"
                  : "Cancelled reservations"}
              </h2>
              {group.map((r) => (
                <Pass key={r.id} row={r} />
              ))}
            </section>
          ) : null;
        })
      )}
      {(!!rows?.length || damaged > 0 || error) && (
        <button className="btn" onClick={() => dialog.current?.showModal()}>
          Clear demo reservations
        </button>
      )}
      <dialog
        className="panel"
        ref={dialog}
        aria-labelledby="clear-title"
        aria-describedby="clear-description"
        onCancel={(e) => {
          if (clearing) e.preventDefault();
        }}
      >
        <h2 id="clear-title">Clear all demo reservations?</h2>
        <p id="clear-description">
          This permanently removes all confirmed, cancelled and damaged
          reservations in this browser, including other events. Your AI Wallet
          is unaffected.
        </p>
        <div className="row">
          <button
            className="btn"
            disabled={clearing}
            onClick={() => dialog.current?.close()}
          >
            Keep reservations
          </button>
          <button className="btn primary" disabled={clearing} onClick={clear}>
            Delete all demo reservations
          </button>
        </div>
      </dialog>
    </main>
  );
}
