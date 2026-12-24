import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Sign } from "@/components/sign";
import { signOut } from "@/app/panel/actions";
import { secondaryButton } from "@/components/form";
import { loadPanelSession } from "@/lib/panel-session";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Site yönetimi",
  robots: { index: false },
};

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-5 pt-8 pb-16">
      <Suspense fallback={<p className="text-muted">Yükleniyor…</p>}>
        <AdminHome />
      </Suspense>
    </main>
  );
}

async function AdminHome() {
  const session = await loadPanelSession(await createSessionClient());
  if (!session) redirect("/panel/giris");
  if (!session.isSiteAdmin) redirect("/panel");

  return (
    <>
      <Sign title="Site yönetimi" />
      <p className="mt-8 text-lg">Salonlar ve abonelikler burada görünecek.</p>
      <form action={signOut} className="mt-8">
        <button type="submit" className={secondaryButton}>
          Çıkış yap
        </button>
      </form>
    </>
  );
}
