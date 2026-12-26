import Link from "next/link";
import { Chevron } from "@/components/icons";
import { Loading, Scene } from "@/components/motion";
import { AddLink, PanelHead } from "@/components/panel-head";
import { formatMoney } from "@/lib/format";
import { requireOwner } from "@/lib/require-owner";
import { loadServices, type ServiceSetting } from "@/lib/service-settings";

export default function ServicesPage() {
  return (
    <Scene>
      <PanelHead
        title="Hizmetler"
        back={{ href: "/panel/ayarlar", label: "Ayarlar" }}
        action={
          <AddLink href="/panel/ayarlar/hizmetler/yeni">Hizmet ekle</AddLink>
        }
      />
      <Loading>
        <Content />
      </Loading>
    </Scene>
  );
}

async function Content() {
  const { db, member } = await requireOwner();
  const services = await loadServices(db, member.salon.id);
  const active = services.filter((s) => s.isActive);
  const removed = services.filter((s) => !s.isActive);
  return (
    <>
      {active.length === 0 ? (
        <p className="text-lg">
          Henüz hizmet yok. Müşterilerin randevu alabilmesi için ilk hizmeti
          ekleyin.
        </p>
      ) : (
        <ServiceList services={active} />
      )}
      {removed.length > 0 && (
        <>
          <h2 className="mt-10 mb-4 font-display text-2xl">
            Kaldırılan hizmetler
          </h2>
          <ServiceList services={removed} />
        </>
      )}
    </>
  );
}

function ServiceList({ services }: { services: ServiceSetting[] }) {
  return (
    <ul className="sheet stagger">
      {services.map((service) => (
        <li key={service.id}>
          <Link
            href={`/panel/ayarlar/hizmetler/${service.id}`}
            transitionTypes={["forward"]}
            className="slide-on flex items-center justify-between gap-4 px-4 py-4 hover:bg-accent-soft lg:px-7 lg:py-5"
          >
            <span className="min-w-0 lg:grid lg:flex-1 lg:grid-cols-[1fr_7rem_8rem] lg:items-baseline lg:gap-x-4">
              <span className="block text-lg font-semibold break-words">
                {service.name}
              </span>
              <span className="text-muted lg:contents">
                <span>
                  {service.durationMinutes} dakika
                  <span className="lg:hidden">, </span>
                </span>
                <span className="lg:mr-6 lg:text-right lg:text-lg lg:font-bold lg:text-foreground">
                  {formatMoney(service.price)}
                </span>
              </span>
              {service.isActive && !service.hasStaff && (
                <span className="block text-danger">
                  Bunu yapan çalışan yok, müşteriler göremez
                </span>
              )}
            </span>
            <Chevron className="text-accent" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
