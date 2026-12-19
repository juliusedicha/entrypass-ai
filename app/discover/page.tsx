"use client";
import { useState } from "react";
import { categories, events } from "../../lib/catalog";
import { Cards } from "../catalogue";
import { Grid2X2, List } from "lucide-react";
export default function Discover() {
  const [q, search] = useState(""),
    [sort, order] = useState("Date"),
    [list, view] = useState(false),
    [filters, set] = useState<FormData | null>(null);
  const value = (k: string) => String(filters?.get(k) || ""),
    cats = filters?.getAll("category") || [];
  const results = events
    .filter(
      (e) =>
        (!cats.length || cats.includes(e.category)) &&
        (!value("city") || value("city") === e.location) &&
        e.date >= value("from") &&
        e.date <= (value("to") || "9999") &&
        e.price >= Number(value("min")) &&
        e.price <= Number(value("max") || Infinity) &&
        (!value("free") || !e.price) &&
        [e.title, e.category, e.location, e.venue, e.description]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Date"
        ? a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
        : sort === "Lowest price"
          ? a.price - b.price
          : b.price - a.price,
    );
  return (
    <main className="wrap">
      <div className="row">
        <h1>
          Discover <em>Events</em>
        </h1>
        <input
          type="search"
          placeholder="Search events, venues or cities…"
          aria-label="Search events"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <div>
          {[Grid2X2, List].map((Icon, i) => (
            <button
              key={i}
              aria-label={i ? "List" : "Grid"}
              aria-pressed={list === !!i}
              className="btn"
              onClick={() => view(!!i)}
            >
              <Icon />
            </button>
          ))}
        </div>
      </div>
      <div className="columns">
        <form
          className="panel filters"
          onReset={() => {
            set(null);
            search("");
            order("Date");
          }}
          onSubmit={(e) => {
            e.preventDefault();
            set(new FormData(e.currentTarget));
          }}
        >
          <h2 className="sidebar-title">Filter events</h2>
          <fieldset>
            <legend>Category</legend>
            {categories.map((c) => (
              <label key={c}>
                <input type="checkbox" name="category" value={c} /> {c} (
                {events.filter((e) => e.category === c).length})
              </label>
            ))}
          </fieldset>
          <label>
            Location
            <select name="city">
              <option value="">All locations</option>
              {Array.from(new Set(events.map((e) => e.location))).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          {["from", "to", "min", "max"].map((k, i) => (
            <label key={k}>
              {["From", "To", "Minimum ₦", "Maximum ₦"][i]}
              <input
                type={i < 2 ? "date" : "number"}
                name={k}
                min={i < 2 ? undefined : 0}
              />
            </label>
          ))}
          <label>
            <input type="checkbox" name="free" /> Free events only
          </label>
          <div className="row">
            <button type="reset">Clear filters</button>
            <button className="btn primary">Apply filters</button>
          </div>
        </form>
        <section>
          <div className="row">
            <strong role="status">{results.length} results found</strong>
            <label>
              Sort by{" "}
              <select value={sort} onChange={(e) => order(e.target.value)}>
                {["Date", "Lowest price", "Highest price"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
          <h2 className="sr-only">Search results</h2>
          <Cards items={results} list={list} />
          {!results.length && (
            <p>No matches. Clear filters or try another search.</p>
          )}
        </section>
      </div>
    </main>
  );
}
