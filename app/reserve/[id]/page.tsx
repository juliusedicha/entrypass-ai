import { notFound } from "next/navigation";
import { events } from "../../../lib/catalog";
import Reservation from "../../reservation";
export default async function Reserve({
  params,
  searchParams,
}: {
  searchParams: Promise<{ quantity?: string }>;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params,
    e = events.find((x) => x.id === id);
  if (!e) notFound();
  const { quantity } = await searchParams;
  if (
    quantity !== undefined &&
    (typeof quantity !== "string" || !/^([1-9]|1[0-9]|20)$/.test(quantity))
  )
    notFound();
  const initial = Number(quantity ?? 1);
  return <Reservation key={id + ":" + initial} item={e} initial={initial} />;
}
