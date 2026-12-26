import { redirect } from "next/navigation";
import { Loading, Scene } from "@/components/motion";
import { PanelHead } from "@/components/panel-head";
import { formatClock, formatPastDay } from "@/lib/format";
import { loadProblems } from "@/lib/site-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";
import { ClearProblems } from "./clear-problems";
import { doingText, placeText } from "./problem-text";

export default function ProblemsPage() {
  return (
    <Scene>
      <PanelHead title="Hatalar" />
      <Loading>
        <Content />
      </Loading>
    </Scene>
  );
}

async function Content() {
  const problems = await loadProblems({
    session: await createSessionClient(),
    db: createAdminClient(),
  });
  if (!problems) redirect("/panel");
  if (problems.length === 0) {
    return (
      <p className="text-lg">
        Kayıtlı hata yok. Sitede bir sorun olursa burada görünür ve size SMS
        gelir.
      </p>
    );
  }
  const now = new Date();
  return (
    <>
      <p className="max-w-prose text-muted">
        Aynı hata tek satırda sayılır. Müşteri bilgisi kaydedilmez. Listeyi
        temizleyince yeni bir hatada yine SMS gelir.
      </p>
      <ul className="sheet stagger mt-6">
        {problems.map(({ id, place, kind, message, times, lastAt }) => (
          <li key={id} className="px-4 py-4 lg:px-7 lg:py-5">
            <p className="text-lg font-semibold">
              {placeText(place)}
              <span className="ml-2 font-normal text-muted">{times} kez</span>
            </p>
            <p>
              {doingText(kind)}, en son {formatPastDay(lastAt, now)}{" "}
              {formatClock(lastAt)}
            </p>
            {/* For whoever is going to fix it. */}
            <p className="mt-1 break-words text-muted" lang="en">
              {message}
            </p>
          </li>
        ))}
      </ul>
      <ClearProblems until={problems[0].lastAt} />
    </>
  );
}
