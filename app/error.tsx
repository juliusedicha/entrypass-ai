"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap">
      <h1>Page unavailable</h1>
      <p role="alert">
        We couldn’t load this page. If you just submitted a reservation, check
        My Tickets before retrying.
      </p>
      <button className="btn" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
