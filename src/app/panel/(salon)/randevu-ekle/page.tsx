import { BackLink } from "@/components/back-link";
import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { PanelHead } from "@/components/panel-head";
import { loadCustomerOf } from "@/lib/customers";
import { formatPhone } from "@/lib/format";
import { isCalendarDate, istanbulDate } from "@/lib/istanbul-time";
import { isClock, loadBookingOptions } from "@/lib/owner-schedule";
import { requireOwner } from "@/lib/require-owner";
import { ownerErrorText } from "../owner-errors";
import { AppointmentForm } from "./appointment-form";

export default function AddAppointmentPage({
  searchParams,
}: PageProps<"/panel/randevu-ekle">) {
  return (
    <Scene>
      <PanelHead title="Randevu ekle" />
      <Loading>
        <Content searchParams={searchParams} />
      </Loading>
    </Scene>
  );
}

async function Content({
  searchParams,
}: Pick<PageProps<"/panel/randevu-ekle">, "searchParams">) {
  const { db, member } = await requireOwner();
  if (!member.salon.subscriptionActive) {
    return (
      <>
        <p className="text-lg">{ownerErrorText.salon_closed}</p>
        <BackLink href="/panel">Takvime dön</BackLink>
      </>
    );
  }
  const [{ gun, kisi, saat, musteri }, options] = await Promise.all([
    searchParams,
    loadBookingOptions(db, member.salon.id),
  ]);
  // Someone who was here before is named by one of their appointments, so
  // that neither name nor number stands in the address.
  const customer = await loadCustomerOf(db, member.salon.id, musteri);
  const today = istanbulDate(new Date());
  const date =
    typeof gun === "string" && isCalendarDate(gun) && gun > today ? gun : today;
  return (
    <FreshForm>
      <AppointmentForm
        options={options}
        today={today}
        initialDate={date}
        initialStaffId={typeof kisi === "string" ? kisi : undefined}
        initialTime={isClock(saat) ? saat : undefined}
        initialName={customer?.name}
        initialPhone={customer?.phone ? formatPhone(customer.phone) : undefined}
      />
    </FreshForm>
  );
}
