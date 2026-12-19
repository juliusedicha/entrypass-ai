"use client";
import { useEffect, useState } from "react";
import type { ChatTurn } from "@tensorpass/aiconnect-react";
import { discovery } from "../lib/discovery-tools";
import Results from "../app/concierge/results";
// Local screenshot harness only. No provider session or fictional assistant prose.
const examples = [
  [
    "compare_events",
    "Compare Lagoon After Dark and Garden Jazz Sessions",
    { ids: ["lagoon", "jazz"] },
  ],
  [
    "plan_event_budget",
    "Find a combination of events within ₦20,000",
    { budget: 20000 },
  ],
  [
    "prepare_reservation",
    "Reserve two tickets for Lagoon After Dark",
    { eventId: "lagoon", quantity: 2 },
  ],
] as const;
export default function Fixture() {
  const [turn, set] = useState<ChatTurn>();
  useEffect(() => {
    const [name, question, args] =
      examples[Number(location.search.slice(1))] ?? examples[0];
    discovery
      .callTool(name, args)
      .then((result) =>
        set({
          question,
          answer: "Scripted catalogue check",
          tools: [
            {
              call: { id: "fixture", name, arguments: args },
              result: String(result),
            },
          ],
        }),
      );
  }, []);
  return (
    <main className="wrap columns chat">
      <aside className="panel">
        <h1 className="sidebar-title">AI Concierge</h1>
        <p>Scripted tool demonstration</p>
        <p>Local catalogue data · No live AI response</p>
      </aside>
      <section className="panel">
        {turn && (
          <>
            <h2>{turn.question}</h2>
            <Results turn={turn} ask={() => {}} />
          </>
        )}
      </section>
    </main>
  );
}
