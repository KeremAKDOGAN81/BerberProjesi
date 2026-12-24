import Link from "next/link";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { formatMoney } from "@/lib/format";
import { requireOwner } from "@/lib/require-owner";
import { loadServices, type ServiceSetting } from "@/lib/service-settings";

export default function ServicesPage() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Hizmetler</h1>
      <Suspense fallback={<p className="mt-8 text-muted">Yükleniyor…</p>}>
        <Content />
      </Suspense>
    </>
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
        className="mt-6 flex min-h-14 items-center justify-center rounded-xl bg-accent px-6 text-lg font-semibold text-white hover:bg-accent-strong"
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
    <ul className="mt-6 space-y-3">
      {services.map((service) => (
        <li key={service.id}>
          <Link
            href={`/panel/ayarlar/hizmetler/${service.id}`}
            className="flex items-center justify-between gap-4 rounded-xl bg-surface px-4 py-3 ring-1 ring-line hover:ring-accent"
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
