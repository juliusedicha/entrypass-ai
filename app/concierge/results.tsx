import { ticketTool } from "../../lib/ticket-tools";
import type { ChatTurn } from "@tensorpass/aiconnect-react";
import Link from "next/link";
import { turnResults, verificationState } from "../../lib/turn-results";
import { Cards, money } from "../catalogue";
import styles from "./results.module.css";
export default function Results({
  turn,
  ask,
}: {
  turn: ChatTurn;
  ask: (s: string) => void;
}) {
  const activity = turn.tools.at(-1);
  if (
    activity &&
    !turn.failed &&
    !turn.stopped &&
    !turn.blocked &&
    activity.result
  ) {
    const ticket = ticketTool(activity.call.name, activity.call.arguments);
    if (ticket?.ok && JSON.stringify(ticket) === activity.result) {
      if (ticket.action === "manage")
        return (
          <section className={styles.results}>
            <p>
              View tickets or review a cancellation privately in this browser.
            </p>
            <Link
              className="btn primary"
              href={
                ticket.eventId ? "/tickets?event=" + ticket.eventId : "/tickets"
              }
            >
              Open My Tickets
            </Link>
          </section>
        );
      return (
        <section className={styles.results}>
          <strong>{ticket.title}</strong>
          <p>
            {ticket.date} · {ticket.time} WAT · {ticket.venue},{" "}
            {ticket.location}
          </p>
          <b>
            {ticket.quantity} × {money(ticket.unitPrice)} · Total{" "}
            {money(ticket.total)}
          </b>
          <p>
            Demo quote only. No reservation or payment has been made. Enter
            attendee details in the app.
          </p>
          <Link
            className="btn primary"
            href={"/reserve/" + ticket.eventId + "?quantity=" + ticket.quantity}
          >
            Review reservation
          </Link>
        </section>
      );
    }
  }
  const result = turnResults(turn);
  const state = verificationState(turn, result);
  if (state === "interrupted" || state === "pending" || !turn.answer.trim())
    return null;
  if (!result) {
    if (
      !turn.tools.length &&
      !/event|catalogue|ticket|budget|cheapest/i.test(turn.question)
    )
      return null;
    return (
      <section className={styles.results}>
        <p role="status">
          I couldn’t verify the catalogue results for this answer.
        </p>
        <Link className="btn" href="/discover">
          Check the catalogue
        </Link>
      </section>
    );
  }

  const { rows, extra } = result;
  return (
    <section className={styles.results}>
      <strong>
        {rows.length
          ? rows.length + " " + (rows.length === 1 ? "event" : "events")
          : "No matching events"}
      </strong>
      {extra && "budget" in extra && (
        <p>
          Verified ticket plan · One ticket each · Total ₦
          {extra.total.toLocaleString("en-US")} · Remaining ₦
          {extra.remaining.toLocaleString("en-US")} of ₦
          {extra.budget.toLocaleString("en-US")}
        </p>
      )}
      {extra && "priceDifference" in extra ? (
        <div className={styles.table} tabIndex={0}>
          <table>
            <caption>
              Price difference · ₦
              {extra.priceDifference.toLocaleString("en-US")}
            </caption>
            <thead>
              <tr>
                {[
                  "Event",
                  "Category",
                  "City",
                  "Date & time (WAT)",
                  "Ticket",
                ].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <th scope="row">
                    <Link href={"/events/" + e.id}>{e.title}</Link>
                  </th>
                  <td>{e.category}</td>
                  <td>{e.location}</td>
                  <td>
                    {e.date} · {e.time}
                  </td>
                  <td>{money(e.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Cards items={rows} />
      )}
      {rows.length === 1 && (
        <Link className="btn" href={"/reserve/" + rows[0].id}>
          Review reservation
        </Link>
      )}
      <button
        className="btn"
        onClick={() =>
          ask(
            rows.length > 1
              ? "Which of these events is cheapest? " +
                  rows.map((e) => e.title).join(", ")
              : rows.length
                ? "Are there free alternatives to " + rows[0].title + "?"
                : "Show me the entire catalogue without restrictions",
          )
        }
      >
        {rows.length > 1
          ? "Find the cheapest"
          : rows.length
            ? "Free alternatives"
            : "Browse all events"}
      </button>
    </section>
  );
}
