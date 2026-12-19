import { events } from "../lib/catalog";
import Image from "next/image";
import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
export type EventItem = (typeof events)[number];
export const money = (n: number) =>
  n ? "₦" + n.toLocaleString("en-US") : "Free";
export function Summary({
  item: e,
  large = false,
}: {
  item: EventItem;
  large?: boolean;
}) {
  return (
    <>
      <div className={"photo " + (large ? "large" : "")}>
        <Image
          fill
          preload={large}
          sizes={
            large
              ? "(min-width:900px) 60vw,100vw"
              : "(min-width:900px) 310px,50vw"
          }
          src={"/photos/" + e.id + ".webp"}
          alt=""
        />
        <span className={e.category}>{e.category}</span>
      </div>
      <div className="copy">
        <h3>{e.title}</h3>
        <p>
          <MapPin />
          {e.venue}, {e.location}
        </p>
        <p>
          <CalendarDays />
          {new Date(e.date).toLocaleDateString("en-GB", {
            dateStyle: "medium",
            timeZone: "UTC",
          })}{" "}
          · {e.time} WAT
        </p>
        <b className={e.price ? "" : "Music"}>{money(e.price)}</b>
      </div>
    </>
  );
}
export function Cards({
  items,
  list = false,
}: {
  items: EventItem[];
  list?: boolean;
}) {
  return (
    <div className={"cards " + (list ? "list" : "")}>
      {items.map((e) => (
        <Link className="card" href={"/events/" + e.id} key={e.id}>
          <Summary item={e} />
        </Link>
      ))}
    </div>
  );
}
