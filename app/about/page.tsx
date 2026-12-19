import Link from "next/link";
import {
  Compass,
  Wallet,
  Sparkles,
  CalendarDays,
  Layers,
  ArrowRight,
} from "lucide-react";
import styles from "./about.module.css";

export const metadata = {
  title: "About EntryPass AI · Discover more. Experience more.",
};
const steps = [
  [
    Compass,
    "Discover events",
    "Browse by city, date, category or price. You can explore the full catalogue without connecting an account.",
  ],
  [
    Wallet,
    "Connect your AI Wallet",
    "Choose a supported provider and review the permissions before you connect.",
  ],
  [
    Sparkles,
    "Ask the AI Concierge",
    "Try asking “What live music can I see in Lagos for under ₦15,000?”",
  ],
  [
    CalendarDays,
    "Explore your matches",
    "Compare personalised recommendations, check venues and times, and open an event for a closer look.",
  ],
] as const;

export default function About() {
  return (
    <main>
      <section className="hero">
        <div className="wrap">
          <small>
            <Compass /> About EntryPass AI
          </small>
          <h1>
            Discover more.
            <br />
            <em>Experience more.</em>
          </h1>
          <p>
            EntryPass AI helps you find events that fit your interests,
            location, schedule and budget.
          </p>
          <div className="actions">
            <Link className="btn primary" href="/discover">
              Explore Events <ArrowRight />
            </Link>
            <Link className="btn" href="/concierge">
              <Sparkles /> Try AI Concierge
            </Link>
          </div>
        </div>
      </section>
      <div className={"wrap " + styles.content}>
        <section className={styles.mission}>
          <h2>Our mission</h2>
          <p>To make event discovery simpler, smarter and more accessible.</p>
        </section>
        <section>
          <h2>How it works</h2>
          <ol className={styles.steps}>
            {steps.map(([Icon, title, copy], index) => (
              <li className="panel" key={title}>
                <div>
                  <Icon /> 0{index + 1}
                </div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </li>
            ))}
          </ol>
        </section>
        <div className={styles.pair}>
          <section className="panel">
            <h2>
              <Layers /> Powered by TensorPass
            </h2>
            <p>
              The official TensorPass AI Connect SDK connects EntryPass AI to a
              supported AI provider you choose. With your permission, your AI
              can use the app’s tools to list events, search the catalogue and
              look up event details.
            </p>
          </section>
          <section className="panel">
            <h2>Technology</h2>
            <ul>
              {[
                "Next.js",
                "React",
                "TypeScript",
                "Tailwind CSS",
                "TensorPass AI Connect",
              ].map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
            <h3>Built by Julius Edicha</h3>
            <p>
              Julius Edicha developed EntryPass AI to bring event browsing and
              conversational search together.
            </p>
          </section>
        </div>
        <section className={styles.notice}>
          <h3>Demonstration only</h3>
          <p>
            All events and venues in this catalogue are fictional. Demo
            reservations stay in this browser. No payment is collected and
            demonstration tickets are not valid for admission. Never enter
            sensitive personal information.
          </p>
        </section>
      </div>
    </main>
  );
}
