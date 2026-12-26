import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { PanelHead } from "@/components/panel-head";
import { istanbulDate } from "@/lib/istanbul-time";
import { loadMovable } from "@/lib/move-appointment";
import { requireOwner } from "@/lib/require-owner";
import { BackLink } from "@/components/back-link";
import { isListName, lists } from "../../lists";
import { MoveForm } from "./move-form";

type Props = PageProps<"/panel/randevu-tasi/[id]">;

export default function MoveAppointmentPage(props: Props) {
  return (
    <Scene>
      <PanelHead title="Randevuyu taşı" />
      <Loading>
        <Content {...props} />
      </Loading>
    </Scene>
  );
}

async function Content({ params, searchParams }: Props) {
  const [{ db, member }, { id }, { don }] = await Promise.all([
    requireOwner(),
    params,
    searchParams,
  ]);
  const appointment = await loadMovable(db, member.salon.id, id);
  if (!appointment) {
    return (
      <>
        <p className="text-lg">
          Bu randevu artık takvimde yok. İptal edilmiş olabilir.
        </p>
        <BackLink href="/panel">Takvime dön</BackLink>
      </>
    );
  }
  return (
    <FreshForm>
      <MoveForm
        // After a move elsewhere the form starts from the new time.
        key={`${appointment.staffId} ${appointment.startsAt}`}
        appointment={appointment}
        today={istanbulDate(new Date())}
        listHref={isListName(don) ? lists[don] : undefined}
      />
    </FreshForm>
  );
}
