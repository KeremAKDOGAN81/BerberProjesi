import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { FreshForm } from "@/components/fresh-form";
import { loadHoursSettings } from "@/lib/hours-settings";
import { istanbulDate } from "@/lib/istanbul-time";
import { requireOwner } from "@/lib/require-owner";
import { HoursSections } from "../hours-sections";

export default function SalonHoursPage() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Salonun saatleri</h1>
      <Suspense fallback={<p className="mt-8 text-muted">Yükleniyor…</p>}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  const { db, member } = await requireOwner();
  const hours = await loadHoursSettings(db, member.salon.id, null);
  return (
    <>
      <p className="mt-3 text-muted">
        Bütün çalışanlar için geçerlidir. Bir çalışanın saati farklıysa onu Ekip
        sayfasından ayarlayın.
      </p>
      <FreshForm>
        <div className="mt-6 space-y-3">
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
