import Link from "next/link";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { requireOwner } from "@/lib/require-owner";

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
        <li>
          <Link
            href="/panel/ayarlar/hizmetler"
            className="block rounded-xl bg-surface px-4 py-3 ring-1 ring-line hover:ring-accent"
          >
            <span className="block text-lg font-semibold">Hizmetler</span>
            <span className="text-muted">Ad, süre ve fiyat</span>
          </Link>
        </li>
      </ul>
      <BackLink href="/panel">Takvime dön</BackLink>
    </>
  );
}
