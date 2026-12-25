import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { signOut } from "@/app/panel/actions";
import { secondaryButton } from "@/components/form";
import { Icon } from "@/components/icons";
import { Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { loadCustomerHistories } from "@/lib/customer-history";
import {
  loadDaySchedule,
  loadFreeTimes,
  loadOpenHours,
} from "@/lib/day-schedule";
import { formatDay } from "@/lib/format";
import { addDays, isCalendarDate, istanbulDate } from "@/lib/istanbul-time";
import { openPanel } from "@/lib/open-panel";
import { createAdminClient } from "@/lib/supabase/admin";
import { AutoRefresh, DateJump } from "./day-controls";
import { DayBoard } from "./day-board";
import { DayList } from "./day-list";
import { DaySummary } from "./day-summary";
import { EmptyDay } from "./empty-day";
import { FreeTimes } from "./free-times";
import { LeaveNotice } from "./leave-notice";
import { PeriodNav } from "./period-nav";

const EVERYONE = "herkes";

export default function PanelPage({ searchParams }: PageProps<"/panel">) {
  return (
    <Suspense
      fallback={
        <Scene>
          <p className="late text-muted">Yükleniyor…</p>
        </Scene>
      }
    >
      <Scene>
        <PanelHome searchParams={searchParams} />
      </Scene>
    </Suspense>
  );
}

async function PanelHome({
  searchParams,
}: Pick<PageProps<"/panel">, "searchParams">) {
  const [{ db, session }, query] = await Promise.all([
    openPanel(),
    searchParams,
  ]);
  if (!session) redirect("/panel/giris");
  if (!session.member && session.isSiteAdmin) redirect("/yonetim");

  const { member } = session;
  if (!member) {
    return (
      <>
        <Sign title="Salon paneli" />
        <p className="mt-6 text-lg">
          Hesabınız şu anda bir salona bağlı değil. Salon sahibiyle görüşün.
        </p>
        <form action={signOut} className="mt-8">
          <button type="submit" className={secondaryButton}>
            Çıkış yap
          </button>
        </form>
      </>
    );
  }

  const isOwner = member.role === "owner";
  const now = new Date();
  const today = istanbulDate(now);
  const date =
    typeof query.gun === "string" && isCalendarDate(query.gun)
      ? query.gun
      : today;
  const canAdd = isOwner && member.salon.subscriptionActive && date >= today;
  const [schedule, hours, freeTimes, histories] = await Promise.all([
    loadDaySchedule(db, member.salon.id, date),
    loadOpenHours(db, member.salon.id, date),
    canAdd ? loadFreeTimes(db, member.salon.id, date, now) : [],
    isOwner
      ? loadCustomerHistories(createAdminClient(), member.salon.id, date, now)
      : {},
  ]);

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
  const shownStaff =
    person === EVERYONE
      ? schedule.staff
      : schedule.staff.filter((s) => s.id === person);

  // "24 Aralık Perşembe"
  const [, dayAndMonth, weekday] = formatDay(date).match(/^(.*) (\S+)$/)!;

  const link = (day: string, who = chosen) =>
    `/panel?${new URLSearchParams({ gun: day, ...(who && { kisi: who }) })}`;

  return (
    <>
      <AutoRefresh />
      <h1 className="sr-only">Takvim</h1>

      {isOwner && !member.salon.subscriptionActive && (
        <p className="mb-5 rounded-xl bg-surface px-4 py-3 text-danger ring-1 ring-danger">
          Aboneliğiniz kapalı, yeni randevu alınmıyor. Kayıtlarınız duruyor.
        </p>
      )}
      <div className="lg:flex lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-8 lg:gap-y-5">
        <PeriodNav
          title={dayAndMonth}
          detail={
            date === today
              ? `Bugün, ${weekday}`
              : date === addDays(today, 1)
                ? `Yarın, ${weekday}`
                : weekday
          }
          unit="gün"
          previous={link(addDays(date, -1))}
          next={link(addDays(date, 1))}
        >
          <div className="mt-4 flex flex-wrap gap-2 lg:mt-0">
            <DateJump date={date} person={chosen} />
            {date !== today && (
              <Link
                href={link(today)}
                transitionTypes={[date < today ? "forward" : "back"]}
                className="inline-flex min-h-12 flex-auto items-center justify-center rounded-full bg-white px-5 font-semibold whitespace-nowrap text-accent ring-1 ring-line hover:ring-accent"
              >
                Bugüne dön
              </Link>
            )}
          </div>
        </PeriodNav>

        {isOwner && (
          <div className="mt-4 grid grid-cols-2 gap-3 lg:mt-0 lg:flex">
            <Link
              href={`/panel/randevu-ekle?gun=${date}`}
              transitionTypes={["forward"]}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-accent px-2 text-lg font-semibold text-white hover:bg-accent-strong lg:order-last lg:pr-7 lg:pl-5"
            >
              <Icon name="plus" className="size-5" />
              Randevu ekle
            </Link>
            <Link
              href={`/panel/saat-kapat?gun=${date}`}
              transitionTypes={["forward"]}
              className="inline-flex min-h-14 items-center justify-center rounded-full bg-surface px-2 text-lg font-semibold text-accent ring-1 ring-accent hover:bg-accent-soft lg:px-7"
            >
              Saat kapat
            </Link>
          </div>
        )}
      </div>
      {isOwner && <LeaveNotice schedule={schedule} now={now} />}
      <DaySummary
        // Another day comes in anew.
        key={date}
        entries={schedule.entries}
        isToday={date === today}
        now={now}
      />

      <div className="mt-6 lg:mt-5 lg:rounded-3xl lg:bg-surface lg:p-6 lg:ring-1 lg:ring-line">
        {/* On an empty day only someone who can add has a use for this. */}
        {(schedule.entries.length > 0 || canAdd) && (
          <>
            {schedule.staff.length > 1 && (
              <nav
                aria-label="Çalışan"
                className="strip -mx-5 flex gap-2 overflow-x-auto px-5 py-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:p-0"
              >
                {[{ id: EVERYONE, name: "Herkes" }, ...schedule.staff].map(
                  (s) => (
                    <Link
                      key={s.id}
                      href={link(date, s.id)}
                      aria-current={s.id === person ? "true" : undefined}
                      className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-surface px-4 font-semibold text-muted ring-1 ring-line hover:text-accent aria-[current]:bg-accent aria-[current]:text-white aria-[current]:ring-accent"
                    >
                      {s.name}
                    </Link>
                  ),
                )}
              </nav>
            )}
          </>
        )}
        <Scene
          key={`${date} ${person}`}
          className="mt-4 min-w-0 first:mt-0 lg:mt-6"
        >
          <div className="lg:hidden">
            <FreeTimes date={date} staff={shownStaff} freeTimes={freeTimes} />
          </div>
          {schedule.entries.length === 0 ? (
            <EmptyDay
              isPast={date < today}
              salon={
                isOwner && member.salon.subscriptionActive
                  ? member.salon
                  : undefined
              }
            />
          ) : (
            <div className="lg:hidden">
              <DayList
                schedule={{ ...schedule, entries }}
                histories={histories}
                showStaff={person === EVERYONE && schedule.staff.length > 1}
                canEdit={isOwner}
                now={now}
              />
            </div>
          )}
          {schedule.staff.length > 0 && (
            <div className="hidden lg:block">
              <DayBoard
                schedule={{ entries, staff: shownStaff }}
                histories={histories}
                date={date}
                hours={hours}
                canEdit={isOwner}
                bookable={freeTimes.map((f) => f.staffId)}
                now={now}
              />
            </div>
          )}
        </Scene>
      </div>
    </>
  );
}
