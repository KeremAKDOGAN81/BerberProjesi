import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { Split } from "@/components/split";
import { isCalendarDate, istanbulDate } from "@/lib/istanbul-time";
import { loadBookingOptions } from "@/lib/owner-schedule";
import { requireOwner } from "@/lib/require-owner";
import { AppointmentForm } from "./appointment-form";

export default function AddAppointmentPage({
  searchParams,
}: PageProps<"/panel/randevu-ekle">) {
  return (
    <Scene>
      <Split aside={<Sign title="Randevu ekle" />}>
        <Loading>
          <Content searchParams={searchParams} />
        </Loading>
      </Split>
    </Scene>
  );
}

async function Content({
  searchParams,
}: Pick<PageProps<"/panel/randevu-ekle">, "searchParams">) {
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
      <AppointmentForm options={options} today={today} initialDate={date} />
    </FreshForm>
  );
}
