import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { FreshForm } from "@/components/fresh-form";
import { formatPhone } from "@/lib/format";
import { loadHoursSettings } from "@/lib/hours-settings";
import { istanbulDate } from "@/lib/istanbul-time";
import { requireOwner } from "@/lib/require-owner";
import { loadServices } from "@/lib/service-settings";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadLoginPhone, loadTeam } from "@/lib/team-settings";
import { HoursSections } from "../../hours-sections";
import { Section } from "../../section";
import {
  DetailsForm,
  LoginForm,
  MembershipControls,
  ServicesForm,
} from "./staff-forms";

type Props = PageProps<"/panel/ayarlar/ekip/[id]">;

export default function StaffPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="mt-8 text-muted">Yükleniyor…</p>}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<Props, "params">) {
  const { db, member } = await requireOwner();
  const salonId = member.salon.id;
  const [{ id }, team, services] = await Promise.all([
    params,
    loadTeam(db, salonId),
    loadServices(db, salonId),
  ]);
  const person = team.find((s) => s.id === id);
  if (!person) redirect("/panel/ayarlar/ekip");
  const [hours, phone] = await Promise.all([
    loadHoursSettings(db, salonId, id),
    loadLoginPhone({ session: db, db: createAdminClient() }, id),
  ]);
  const offered = services
    .filter((s) => s.isActive)
    .map(({ id, name }) => ({ id, name }));
  const performed = offered
    .map((s) => s.id)
    .filter((serviceId) => person.serviceIds.includes(serviceId));

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight break-words">
        {person.name}
      </h1>
      {!person.isActive && (
        <p className="mt-3 text-lg">
          Ekipten çıkarıldı. Müşteriler göremez, panele giremez.
        </p>
      )}
      <FreshForm>
        <div className="mt-6 space-y-3">
          {person.isActive && (
            <>
              <Section
                title="Bilgiler"
                detail={
                  person.isBookable
                    ? "Müşteriler randevu alabilir"
                    : "Randevu almıyor"
                }
              >
                <DetailsForm
                  id={id}
                  name={person.name}
                  isBookable={person.isBookable}
                />
              </Section>
              <Section
                title="Yaptığı hizmetler"
                detail={`${offered.length} hizmetten ${performed.length} tanesi`}
              >
                <ServicesForm id={id} services={offered} performed={performed} />
              </Section>
              <HoursSections
                staffId={id}
                hours={hours}
                today={istanbulDate(new Date())}
              />
              {person.role !== "owner" && (
                <Section
                  title="Panel girişi"
                  detail={phone ? formatPhone(phone) : "Panele giremez"}
                >
                  <LoginForm id={id} phone={phone ? formatPhone(phone) : ""} />
                </Section>
              )}
            </>
          )}
        </div>
        {person.role !== "owner" && (
          <MembershipControls id={id} isActive={person.isActive} />
        )}
      </FreshForm>
      <BackLink href="/panel/ayarlar/ekip">Ekibe dön</BackLink>
    </>
  );
}
