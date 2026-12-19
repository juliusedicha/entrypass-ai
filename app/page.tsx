import Link from "next/link";
import { Sparkles, Play, Zap, ShieldCheck, CalendarDays } from "lucide-react";
import { Ask } from "./discovery";
import { Cards } from "./catalogue";
import { events } from "../lib/catalog";
export default function Home() {
  return (
    <main>
      <section className="hero">
        <div className="wrap">
          <small>
            <Sparkles /> AI Event Concierge
          </small>
          <h1>
            Discover experiences.
            <br />
            Powered by <em>your AI.</em>
          </h1>
          <p>
            Find events that match your interests, wherever life takes you. Ask
            in plain language and get personalised recommendations from our AI
            concierge.
          </p>
          <div className="actions">
            <Link className="btn primary" href="/concierge">
              <Sparkles /> Try the AI Concierge
            </Link>
            <a className="btn" href="#about">
              <Play /> See how it works
            </a>
          </div>
          <div className="actions perks">
            <Zap />
            AI-powered search
            <CalendarDays />
            Curated catalogue
            <ShieldCheck />
            Wallet control
          </div>
        </div>
      </section>
      <div className="wrap">
        <Ask />
        <div className="row">
          <h2>Explore upcoming events</h2>
          <Link href="/discover">View all events →</Link>
        </div>
        <Cards items={events.slice(0, 4)} />
        <section className="panel" id="about">
          <h2>How EntryPass AI works</h2>
          <p>
            Browse fictional Nigerian events freely. For personal suggestions,
            connect your AI through TensorPass and ask about a city, date or
            budget. Review the event details and preview a reservation without
            paying. Your AI provider may charge for usage.
          </p>
        </section>
      </div>
    </main>
  );
}
