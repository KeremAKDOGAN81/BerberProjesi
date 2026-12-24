import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { formatMoney } from "@/lib/format";
import { requireOwner } from "@/lib/require-owner";
import { loadServices, type ServiceSetting } from "@/lib/service-settings";

export default function ServicesPage() {
  return (
    <Scene>
      <Sign title="Hizmetler" />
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
      <Link
        href="/panel/ayarlar/hizmetler/yeni"
        transitionTypes={["forward"]}
        className="mt-6 flex min-h-14 items-center justify-center rounded-full bg-accent px-6 text-lg font-semibold text-white hover:bg-accent-strong"
      >
        Hizmet ekle
      </Link>
      {active.length === 0 ? (
        <p className="mt-6 text-lg">
          Henüz hizmet yok. Müşterilerin randevu alabilmesi için ilk hizmeti
          ekleyin.
        </p>
      ) : (
        <ServiceList services={active} />
      )}
      {removed.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-semibold">Kaldırılan hizmetler</h2>
          <ServiceList services={removed} />
        </>
      )}
      <BackLink href="/panel/ayarlar">Ayarlara dön</BackLink>
    </>
  );
}

function ServiceList({ services }: { services: ServiceSetting[] }) {
  return (
    <ul className="sheet mt-6">
      {services.map((service) => (
        <li key={service.id}>
          <Link
            href={`/panel/ayarlar/hizmetler/${service.id}`}
            transitionTypes={["forward"]}
            className="flex items-center justify-between gap-4 px-4 py-4 hover:bg-accent-soft"
          >
            <span className="min-w-0">
              <span className="block text-lg font-semibold break-words">
                {service.name}
              </span>
              <span className="text-muted">
                {service.durationMinutes} dakika,{" "}
                {formatMoney(service.price)}
              </span>
              {service.isActive && !service.hasStaff && (
                <span className="block text-danger">
                  Bunu yapan çalışan yok, müşteriler göremez
                </span>
              )}
            </span>
            <span className="font-semibold text-accent">Düzenle</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
