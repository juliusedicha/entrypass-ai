"use client";
import { useContext, useRef } from "react";
import { AiChatInline, type AiModuleHandle } from "@tensorpass/aiconnect-react";
import { Draft } from "../discovery";
import { concierge } from "../../lib/concierge";
import Results from "./results";

import { Sparkles } from "lucide-react";
const examples = [
  "Show me every available event",
  "Free events across Nigeria",
  "Music in Lagos under ₦15,000",
  "Events on February 27, 2027",
];
export default function Chat() {
  const ref = useRef<AiModuleHandle>(null),
    { value, set } = useContext(Draft);
  return (
    <main className="wrap columns chat">
      <h1 className="sr-only">AI Concierge</h1>
      <aside className="panel">
        <h2 className="sidebar-title">
          <Sparkles /> AI Concierge
        </h2>
        <p>Your intelligent event assistant</p>
        <strong>Example questions</strong>
        {examples.map((s) => (
          <button key={s} onClick={() => set(s)}>
            {s} →
          </button>
        ))}
      </aside>
      <section>
        {value && (
          <form
            className="row panel"
            onSubmit={(e) => {
              e.preventDefault();
              ref.current?.ask(value);
              set("");
            }}
          >
            <input
              aria-label="Your question"
              value={value}
              onChange={(e) => set(e.target.value)}
            />
            <button className="btn primary">Send question</button>
          </form>
        )}
        <AiChatInline
          ref={ref}
          {...concierge}
          title="AI Concierge"
          intro="What are you in the mood for?"
          suggestions={examples}
          placeholder="Ask me about events…"
          toolLabels={{
            prepare_reservation: "Calculate ticket total",
            list_reservations: "Open My Tickets",
            get_reservation: "Find ticket link",
            free_events: "Find free events",
            city_events: "Check city",
            category_events: "Check category",
            date_events: "Check date",
            cheapest_events: "Compare ticket prices",
            city_category_price: "Check city, category and price",
            plan_filtered_budget: "Plan with filters",
            recommend_events: "Find recommendations",
            compare_events: "Compare events",
            plan_event_budget: "Calculate ticket budget",
            search_events: "Search events",
            list_events: "Browse catalogue",
            get_event_details: "Check event details",
          }}
          renderToolResults={(turn) => <Results turn={turn} ask={set} />}
        />
      </section>
    </main>
  );
}
