import { redirect } from "next/navigation";
import { Suspense } from "react";
import { secondaryButton } from "@/components/form";
import { loadPanelSession } from "@/lib/panel-session";
import { createSessionClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

export default function PanelPage() {
  return (
    <Suspense fallback={<p className="text-muted">Yükleniyor…</p>}>
      <PanelHome />
    </Suspense>
  );
}

async function PanelHome() {
  const session = await loadPanelSession(await createSessionClient());
  if (!session) redirect("/panel/giris");
  if (!session.member && session.isSiteAdmin) redirect("/yonetim");

  const { member } = session;
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight text-balance">
        {member ? member.salon.name : "Salon paneli"}
      </h1>
      {member ? (
        <>
          <p className="mt-2 text-lg">
            {member.name}, {member.role === "owner" ? "salon sahibi" : "çalışan"}
          </p>
          <p className="mt-8 text-lg">Randevu takvimi burada görünecek.</p>
        </>
      ) : (
        <p className="mt-4 text-lg">
          Hesabınız şu anda bir salona bağlı değil. Salon sahibiyle görüşün.
        </p>
      )}
      <form action={signOut} className="mt-8">
        <button type="submit" className={secondaryButton}>
          Çıkış yap
        </button>
      </form>
    </>
  );
}
