import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { istanbulDate } from "@/lib/istanbul-time";
import { loadMovable } from "@/lib/move-appointment";
import { requireOwner } from "@/lib/require-owner";
import { BackLink } from "@/components/back-link";
import { MoveForm } from "./move-form";

type Props = PageProps<"/panel/randevu-tasi/[id]">;

export default function MoveAppointmentPage({ params }: Props) {
  return (
    <Scene>
      <Sign title="Randevuyu taşı" />
      <Loading>
        <Content params={params} />
      </Loading>
    </Scene>
  );
}

async function Content({ params }: Pick<Props, "params">) {
  const [{ db, member }, { id }] = await Promise.all([requireOwner(), params]);
  const appointment = await loadMovable(db, member.salon.id, id);
  if (!appointment) {
    return (
      <>
        <p className="mt-8 text-lg">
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
      />
    </FreshForm>
  );
}
