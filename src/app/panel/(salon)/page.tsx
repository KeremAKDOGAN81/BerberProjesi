import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { loadDaySchedule, loadOpenHours } from "@/lib/day-schedule";
import { formatDay } from "@/lib/format";
import { addDays, isCalendarDate, istanbulDate } from "@/lib/istanbul-time";
import { openPanel } from "@/lib/open-panel";
import { AutoRefresh, DateJump } from "./day-controls";
import { DayBoard } from "./day-board";
import { DayList } from "./day-list";
import { DaySummary } from "./day-summary";
import { EmptyDay } from "./empty-day";
import { LastPanelHead, PanelHead, SignOutButton } from "./panel-head";
import { PeriodNav } from "./period-nav";

const EVERYONE = "herkes";

export default function PanelPage({ searchParams }: PageProps<"/panel">) {
  return (
    <Suspense
      fallback={
        <Scene>
          <LastPanelHead />
          <p className="late mt-8 text-muted">Yükleniyor…</p>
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
        <SignOutButton />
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
  const [schedule, hours] = await Promise.all([
    loadDaySchedule(db, member.salon.id, date),
    loadOpenHours(db, member.salon.id, date),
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
  const count = entries.filter((entry) => entry.kind === "appointment").length;

  // "24 Aralık Perşembe"
  const [, dayAndMonth, weekday] = formatDay(date).match(/^(.*) (\S+)$/)!;

  const link = (day: string, who = chosen) =>
    `/panel?${new URLSearchParams({ gun: day, ...(who && { kisi: who }) })}`;

  return (
    <>
      <AutoRefresh />
      <PanelHead
        salonName={member.salon.name}
        who={`${member.name}, ${isOwner ? "salon sahibi" : "çalışan"}`}
        isOwner={isOwner}
      />

      {isOwner && !member.salon.subscriptionActive && (
        <p className="mt-6 rounded-xl px-4 py-3 text-danger ring-1 ring-danger">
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
              <Icon name="plus" className="hidden size-5 lg:block" />
              Randevu ekle
            </Link>
            <Link
              href={`/panel/saat-kapat?gun=${date}`}
              transitionTypes={["forward"]}
              className="inline-flex min-h-14 items-center justify-center rounded-full px-2 text-lg font-semibold text-accent ring-1 ring-accent hover:bg-accent-soft lg:bg-surface lg:px-7"
            >
              Saat kapat
            </Link>
          </div>
        )}
      </div>
      <DaySummary
        entries={schedule.entries}
        isToday={date === today}
        now={now}
      />

      <div className="lg:mt-5 lg:rounded-3xl lg:bg-surface lg:p-6 lg:ring-1 lg:ring-line">
        {/* On an empty day there is nothing to filter or count. */}
        {schedule.entries.length > 0 && (
          <>
            <h3 className="mt-10 font-display text-2xl lg:hidden">
              {count === 0 ? "Randevu yok" : `${count} randevu`}
            </h3>
            {schedule.staff.length > 1 && (
              <nav
                aria-label="Çalışan"
                className="mt-3 flex flex-wrap gap-2 lg:mt-0"
              >
                {[{ id: EVERYONE, name: "Herkes" }, ...schedule.staff].map(
                  (s) => (
                    <Link
                      key={s.id}
                      href={link(date, s.id)}
                      aria-current={s.id === person ? "true" : undefined}
                      className="inline-flex min-h-11 items-center rounded-full px-4 font-semibold text-muted ring-1 ring-line hover:text-accent aria-[current]:bg-accent-soft aria-[current]:text-accent aria-[current]:ring-accent"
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
          className="mt-5 min-w-0 lg:mt-6 lg:first:mt-0"
        >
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
                showStaff={person === EVERYONE && schedule.staff.length > 1}
                canEdit={isOwner}
                now={now}
              />
            </div>
          )}
          {schedule.staff.length > 0 && (
            <div className="hidden lg:block">
              <DayBoard
                schedule={{
                  entries,
                  staff:
                    person === EVERYONE
                      ? schedule.staff
                      : schedule.staff.filter((s) => s.id === person),
                }}
                date={date}
                hours={hours}
                canEdit={isOwner}
                now={now}
              />
            </div>
          )}
        </Scene>
      </div>
    </>
  );
}
