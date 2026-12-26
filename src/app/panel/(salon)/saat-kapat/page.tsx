import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { PanelHead } from "@/components/panel-head";
import { isCalendarDate, istanbulDate } from "@/lib/istanbul-time";
import { loadBookingOptions } from "@/lib/owner-schedule";
import { requireOwner } from "@/lib/require-owner";
import { BlockForm } from "./block-form";

export default function BlockHoursPage({
  searchParams,
}: PageProps<"/panel/saat-kapat">) {
  return (
    <Scene>
      <PanelHead title="Saat kapat">
        <p className="mt-1 text-muted">
          Kapattığınız saatlere müşteri randevu alamaz.
        </p>
      </PanelHead>
      <Loading>
        <Content searchParams={searchParams} />
      </Loading>
    </Scene>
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
