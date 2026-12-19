import { notFound } from "next/navigation";
import Tickets from "./tickets";
import { eventId } from "../../lib/reservations";
export const metadata = { title: "My Tickets · EntryPass AI" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  const { event } = await searchParams;
  const parsed = eventId.optional().safeParse(event);
  if (!parsed.success) notFound();
  return <Tickets filter={parsed.data} />;
}
