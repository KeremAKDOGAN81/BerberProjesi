import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { Icon } from "@/components/icons";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { formatMoney } from "@/lib/format";
import { requireOwner } from "@/lib/require-owner";
import { loadServices, type ServiceSetting } from "@/lib/service-settings";

export default function ServicesPage() {
  return (
    <Scene className="relative">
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
        className="mt-6 flex min-h-14 items-center justify-center gap-2 rounded-full bg-accent px-6 text-lg font-semibold text-white hover:bg-accent-strong lg:absolute lg:-top-1 lg:right-0 lg:mt-0"
      >
        <Icon name="plus" className="hidden size-5 lg:block" />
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
            className="flex items-center justify-between gap-4 px-4 py-4 hover:bg-accent-soft lg:px-7 lg:py-5"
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
            <span className="font-semibold text-accent">Düzenle</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
