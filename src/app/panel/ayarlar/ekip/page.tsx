import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { requireOwner } from "@/lib/require-owner";
import { loadServices } from "@/lib/service-settings";
import { loadTeam, type StaffSetting } from "@/lib/team-settings";

export default function TeamPage() {
  return (
    <Scene>
      <Sign title="Ekip" />
      <Loading>
        <Content />
      </Loading>
    </Scene>
  );
}

async function Content() {
  const { db, member } = await requireOwner();
  const [team, services] = await Promise.all([
    loadTeam(db, member.salon.id),
    loadServices(db, member.salon.id),
  ]);
  const activeServices = new Set(
    services.filter((s) => s.isActive).map((s) => s.id),
  );
  const countServices = (person: StaffSetting) =>
    person.serviceIds.filter((id) => activeServices.has(id)).length;
  const left = team.filter((s) => !s.isActive);
  return (
    <>
      <Link
        href="/panel/ayarlar/ekip/yeni"
        transitionTypes={["forward"]}
        className="mt-6 flex min-h-14 items-center justify-center rounded-full bg-accent px-6 text-lg font-semibold text-white hover:bg-accent-strong"
      >
        Çalışan ekle
      </Link>
      <TeamList
        team={team.filter((s) => s.isActive)}
        countServices={countServices}
      />
      {left.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-semibold">Ekipten çıkarılanlar</h2>
          <TeamList team={left} countServices={countServices} />
        </>
      )}
      <BackLink href="/panel/ayarlar">Ayarlara dön</BackLink>
    </>
  );
}

function TeamList({
  team,
  countServices,
}: {
  team: StaffSetting[];
  countServices: (person: StaffSetting) => number;
}) {
  return (
    <ul className="sheet mt-6">
      {team.map((person) => {
        const count = countServices(person);
        return (
          <li key={person.id}>
            <Link
              href={`/panel/ayarlar/ekip/${person.id}`}
              transitionTypes={["forward"]}
              className="flex items-center justify-between gap-4 px-4 py-4 hover:bg-accent-soft"
            >
              <span className="min-w-0">
                <span className="block text-lg font-semibold break-words">
                  {person.name}
                </span>
                <span className="block text-muted">
                  {person.role === "owner" ? "Salon sahibi" : "Çalışan"}
                </span>
                {person.isActive && !person.isBookable && (
                  <span className="block text-muted">Randevu almıyor</span>
                )}
                {person.isActive && person.isBookable && count === 0 && (
                  <span className="block text-danger">
                    Hizmet seçilmemiş, müşteriler göremez
                  </span>
                )}
              </span>
              <span className="font-semibold text-accent">Düzenle</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
