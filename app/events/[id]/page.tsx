import Link from "next/link";
import { notFound } from "next/navigation";
import { events } from "../../../lib/catalog";
import { Summary, Cards, money } from "../../catalogue";
import { Ask } from "../../discovery";
export default async function Details({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params,
    e = events.find((x) => x.id === id);
  if (!e) notFound();
  return (
    <main className="wrap">
      <Link href="/discover">← Back to events</Link>
      <div className="detail">
        <article className="card">
          <Summary item={e} large />
        </article>
        <section>
          <h1>{e.title}</h1>
          <p>{e.description}</p>
          <p>Fictional demonstration event</p>
        </section>
        <aside className="panel stack">
          Ticket price<h2>{money(e.price)}</h2>
          <Link className="btn primary" href={"/reserve/" + id}>
            Reserve ticket
          </Link>
          <Ask question={"Tell me about " + e.title} />
        </aside>
      </div>
      <h2>Related events</h2>
      <Cards
        items={events.filter((x) => x.category === e.category && x.id !== id)}
      />
    </main>
  );
}
