import Link from "next/link";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { requireOwner } from "@/lib/require-owner";

const sections = [
  {
    href: "/panel/ayarlar/hizmetler",
    title: "Hizmetler",
    detail: "Ad, süre ve fiyat",
  },
  {
    href: "/panel/ayarlar/ekip",
    title: "Ekip",
    detail: "Çalışanlar, yaptıkları hizmetler, saatleri ve izinleri",
  },
  {
    href: "/panel/ayarlar/saatler",
    title: "Salonun saatleri",
    detail: "Açılış, kapanış, mola ve tatil günleri",
  },
];

export default function SettingsPage() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Ayarlar</h1>
      <Suspense fallback={<p className="mt-8 text-muted">Yükleniyor…</p>}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await requireOwner();
  return (
    <>
      <ul className="mt-8 space-y-3">
        {sections.map(({ href, title, detail }) => (
          <li key={href}>
            <Link
              href={href}
              className="block rounded-xl bg-surface px-4 py-3 ring-1 ring-line hover:ring-accent"
            >
              <span className="block text-lg font-semibold">{title}</span>
              <span className="text-muted">{detail}</span>
            </Link>
          </li>
        ))}
      </ul>
      <BackLink href="/panel">Takvime dön</BackLink>
    </>
  );
}
