import { BackLink } from "@/components/back-link";
import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { loadHoursSettings } from "@/lib/hours-settings";
import { istanbulDate } from "@/lib/istanbul-time";
import { requireOwner } from "@/lib/require-owner";
import { HoursSections } from "../hours-sections";

export default function SalonHoursPage() {
  return (
    <Scene>
      <Sign title="Salonun saatleri" />
      <Loading>
        <Content />
      </Loading>
    </Scene>
  );
}

async function Content() {
  const { db, member } = await requireOwner();
  const hours = await loadHoursSettings(db, member.salon.id, null);
  return (
    <>
      <p className="mt-6 text-muted">
        Bütün çalışanlar için geçerlidir. Bir çalışanın saati farklıysa onu Ekip
        sayfasından ayarlayın.
      </p>
      <FreshForm>
        <div className="sheet mt-6">
          <HoursSections
            staffId={null}
            hours={hours}
            today={istanbulDate(new Date())}
          />
        </div>
      </FreshForm>
      <BackLink href="/panel/ayarlar">Ayarlara dön</BackLink>
    </>
  );
}
