import Link from "next/link";
import { Chevron, Initials } from "@/components/icons";
import { Loading, Scene } from "@/components/motion";
import { AddLink, PanelHead } from "@/components/panel-head";
import { requireOwner } from "@/lib/require-owner";
import { loadServices } from "@/lib/service-settings";
import { loadTeam, type StaffSetting } from "@/lib/team-settings";

export default function TeamPage() {
  return (
    <Scene>
      <PanelHead
        title="Ekip"
        back={{ href: "/panel/ayarlar", label: "Ayarlar" }}
        action={<AddLink href="/panel/ayarlar/ekip/yeni">Çalışan ekle</AddLink>}
      />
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
      <TeamList
        team={team.filter((s) => s.isActive)}
        countServices={countServices}
      />
      {left.length > 0 && (
        <>
          <h2 className="mt-10 mb-4 font-display text-2xl">
            Ekipten çıkarılanlar
          </h2>
          <TeamList team={left} countServices={countServices} />
        </>
      )}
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
    <ul className="sheet stagger">
      {team.map((person) => {
        const count = countServices(person);
        return (
          <li key={person.id}>
            <Link
              href={`/panel/ayarlar/ekip/${person.id}`}
              transitionTypes={["forward"]}
              className="slide-on flex items-center justify-between gap-4 px-4 py-4 hover:bg-accent-soft lg:px-7 lg:py-5"
            >
              <Initials name={person.name} />
              <span className="min-w-0 flex-1">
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
              <Chevron className="text-accent" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
