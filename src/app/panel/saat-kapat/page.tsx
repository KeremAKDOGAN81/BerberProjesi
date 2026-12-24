import { Suspense } from "react";
import { FreshForm } from "@/components/fresh-form";
import { isCalendarDate, istanbulDate } from "@/lib/istanbul-time";
import { loadBookingOptions } from "@/lib/owner-schedule";
import { requireOwner } from "@/lib/require-owner";
import { BlockForm } from "./block-form";

export default function BlockHoursPage({
  searchParams,
}: PageProps<"/panel/saat-kapat">) {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Saat kapat</h1>
      <p className="mt-3 text-lg">
        Kapattığınız saatlere randevu alınamaz. Takvimden yeniden
        açabilirsiniz.
      </p>
      <Suspense fallback={<p className="mt-8 text-muted">Yükleniyor…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({
  searchParams,
}: Pick<PageProps<"/panel/saat-kapat">, "searchParams">) {
  const { db, member } = await requireOwner();
  const [{ gun }, options] = await Promise.all([
    searchParams,
    loadBookingOptions(db, member.salon.id),
  ]);
  const today = istanbulDate(new Date());
  const date =
    typeof gun === "string" && isCalendarDate(gun) && gun > today ? gun : today;
  return (
    <FreshForm>
      <BlockForm staff={options.staff} today={today} initialDate={date} />
    </FreshForm>
  );
}
