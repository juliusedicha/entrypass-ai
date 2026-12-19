"use client";
import { createContext, useContext, useState } from "react";
import { AiConnect } from "@tensorpass/aiconnect";
import { AiConnectProvider, useAiConnect } from "@tensorpass/aiconnect-react";
import {
  Ticket,
  Menu,
  Layers,
  Wallet,
  House,
  Compass,
  Sparkles,
  Info,
  Send,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
export const Draft = createContext({
  value: "",
  set: (s: string) => {
    void s;
  },
});
export function Ask({ question }: { question?: string }) {
  const { set } = useContext(Draft),
    router = useRouter();
  function ask(s: string) {
    set(s);
    router.push("/concierge");
  }
  return question ? (
    <button className="btn" onClick={() => ask(question)}>
      {" "}
      <Sparkles /> Ask AI about this event
    </button>
  ) : (
    <form
      className="search row"
      onSubmit={(e) => {
        e.preventDefault();
        ask(String(new FormData(e.currentTarget).get("q")));
      }}
    >
      <Sparkles />
      <input
        name="q"
        aria-label="Ask about events"
        required
        placeholder="Ask about events, for example “Show me music events in Lagos under ₦15,000”"
      />
      <button className="btn primary" aria-label="Ask AI">
        <Send />
      </button>
    </form>
  );
}
function Header() {
  const { state, openPicker } = useAiConnect(),
    path = usePathname();
  const [menu, toggle] = useState(false);
  const links = [
    ["/", "Home", House],
    ["/discover", "Discover", Compass],
    ["/concierge", "AI Concierge", Sparkles],
    ["/tickets", "My Tickets", Ticket],
    ["/about", "About", Info],
  ] as const;
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape" && menu) {
          toggle(false);
          e.currentTarget.querySelector<HTMLButtonElement>(".mobile")?.focus();
        }
      }}
    >
      <div className="wrap row">
        <Link href="/" className="brand">
          <Ticket /> EntryPass AI
        </Link>
        <nav aria-label="Primary">
          {links.map(([url, title, Icon]) => (
            <Link
              key={url}
              onClick={() => toggle(false)}
              href={url}
              aria-current={path === url ? "page" : undefined}
            >
              <Icon />
              {title}
            </Link>
          ))}
        </nav>
        <small>
          <Layers /> Powered by TensorPass
        </small>
        <button
          className="mobile"
          aria-expanded={menu}
          aria-label="Wallet menu"
          onClick={() => toggle(!menu)}
        >
          <Menu />
        </button>
        <button
          className={"btn primary wallet " + (menu ? "open" : "")}
          onClick={() => {
            toggle(false);
            openPicker();
          }}
        >
          <Wallet />
          {state.status === "connected"
            ? "Manage AI Wallet"
            : "Connect AI Wallet"}
        </button>
      </div>
    </header>
  );
}
export default function Shell({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new AiConnect()),
    [value, set] = useState("");
  return (
    <AiConnectProvider client={client} locale="en">
      <Draft.Provider value={{ value, set }}>
        <Header />
        {children}
        <footer className="wrap row">
          <strong>EntryPass AI</strong> Fictional events & venues · Demo only ·
          No ticket sales<Link href="/discover">Discover events →</Link>
        </footer>
      </Draft.Provider>
    </AiConnectProvider>
  );
}
