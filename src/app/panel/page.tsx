import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { loadDaySchedule } from "@/lib/day-schedule";
import { formatDay } from "@/lib/format";
import { addDays, isCalendarDate, istanbulDate } from "@/lib/istanbul-time";
import { loadPanelSession } from "@/lib/panel-session";
import { createSessionClient } from "@/lib/supabase/server";
import { signOut } from "./actions";
import { AutoRefresh, DateJump } from "./day-controls";
import { DayList } from "./day-list";

const EVERYONE = "herkes";
const navButton =
  "inline-flex min-h-12 items-center justify-center rounded-xl bg-surface px-4 font-semibold ring-1 ring-line hover:ring-accent";

export default function PanelPage({ searchParams }: PageProps<"/panel">) {
  return (
    <Suspense fallback={<p className="text-muted">Yükleniyor…</p>}>
      <PanelHome searchParams={searchParams} />
    </Suspense>
  );
}

async function PanelHome({
  searchParams,
}: Pick<PageProps<"/panel">, "searchParams">) {
  const db = await createSessionClient();
  const [session, query] = await Promise.all([
    loadPanelSession(db),
    searchParams,
  ]);
  if (!session) redirect("/panel/giris");
  if (!session.member && session.isSiteAdmin) redirect("/yonetim");

  const { member } = session;
  const signOutButton = (
    <form action={signOut}>
      <button
        type="submit"
        className="-mr-3 min-h-12 px-3 font-semibold whitespace-nowrap text-accent underline-offset-4 hover:underline"
      >
        Çıkış yap
      </button>
    </form>
  );
  if (!member) {
    return (
      <>
        <h1 className="text-3xl font-bold tracking-tight">Salon paneli</h1>
        <p className="mt-4 text-lg">
          Hesabınız şu anda bir salona bağlı değil. Salon sahibiyle görüşün.
        </p>
        {signOutButton}
      </>
    );
  }

  const now = new Date();
  const today = istanbulDate(now);
  const date =
    typeof query.gun === "string" && isCalendarDate(query.gun)
      ? query.gun
      : today;
  const schedule = await loadDaySchedule(db, member.salon.id, date);

  // Employees start with their own day, owners with everyone's.
  const chosen = typeof query.kisi === "string" ? query.kisi : undefined;
  const isListed = (id?: string) => schedule.staff.some((s) => s.id === id);
  const person =
    chosen === EVERYONE || isListed(chosen)
      ? chosen
      : member.role === "employee" && isListed(member.staffId)
        ? member.staffId
        : EVERYONE;
  const entries =
    person === EVERYONE
      ? schedule.entries
      : schedule.entries.filter((entry) => entry.staffId === person);
  const count = entries.filter((entry) => entry.kind === "appointment").length;

  const link = (day: string, who = chosen) =>
    `/panel?${new URLSearchParams({ gun: day, ...(who && { kisi: who }) })}`;

  return (
    <>
      <AutoRefresh />
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-balance">
            {member.salon.name}
          </h1>
          <p className="mt-1 text-muted">
            {member.name}, {member.role === "owner" ? "salon sahibi" : "çalışan"}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end">
          {member.role === "owner" && (
            <Link
              href="/panel/ayarlar"
              className="-mr-3 inline-flex min-h-12 items-center px-3 font-semibold text-accent underline-offset-4 hover:underline"
            >
              Ayarlar
            </Link>
          )}
          {signOutButton}
        </div>
      </header>

      <nav aria-label="Gün" className="mt-6 flex gap-2">
        <Link href={link(addDays(date, -1))} className={navButton}>
          Önceki
        </Link>
        <DateJump date={date} person={chosen} />
        <Link href={link(addDays(date, 1))} className={navButton}>
          Sonraki
        </Link>
      </nav>

      <div className="mt-6 flex min-h-12 items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">
          {formatDay(date)}
          <span className="block text-base font-normal text-muted">
            {date === today ? "Bugün, " : ""}
            {count === 0 ? "randevu yok" : `${count} randevu`}
          </span>
        </h2>
        {date !== today && (
          <Link href={link(today)} className={navButton}>
            Bugüne dön
          </Link>
        )}
      </div>

      {schedule.staff.length > 1 && (
        <nav
          aria-label="Çalışan"
          className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 py-1"
        >
          {[{ id: EVERYONE, name: "Herkes" }, ...schedule.staff].map((s) => (
            <Link
              key={s.id}
              href={link(date, s.id)}
              aria-current={s.id === person ? "true" : undefined}
              className={`inline-flex min-h-12 items-center rounded-full px-5 font-semibold whitespace-nowrap ${
                s.id === person
                  ? "bg-accent text-white"
                  : "bg-surface ring-1 ring-line hover:ring-accent"
              }`}
            >
              {s.name}
            </Link>
          ))}
        </nav>
      )}

      {member.role === "owner" && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Link
            href={`/panel/randevu-ekle?gun=${date}`}
            className="inline-flex min-h-13 items-center justify-center rounded-xl bg-accent px-4 font-semibold text-white hover:bg-accent-strong"
          >
            Randevu ekle
          </Link>
          <Link
            href={`/panel/saat-kapat?gun=${date}`}
            className="inline-flex min-h-13 items-center justify-center rounded-xl px-4 font-semibold text-accent ring-1 ring-accent hover:bg-accent-soft"
          >
            Saat kapat
          </Link>
        </div>
      )}

      <section className="mt-5">
        <DayList
          schedule={{ ...schedule, entries }}
          showStaff={person === EVERYONE && schedule.staff.length > 1}
          canEdit={member.role === "owner"}
          now={now}
        />
      </section>
    </>
  );
}
