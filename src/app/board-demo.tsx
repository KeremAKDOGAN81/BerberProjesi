import type { ScheduleEntry } from "@/lib/day-schedule";
import { DayBoard } from "./panel/(salon)/day-board";
import { DayList } from "./panel/(salon)/day-list";

const date = "2027-01-12";
const staff = [
  { id: "1", name: "Usta Bir" },
  { id: "2", name: "Usta İki" },
  { id: "3", name: "Usta Üç" },
];
const entry = (
  staffId: string,
  from: string,
  to: string,
  customerName: string | null,
  serviceName: string | null = null,
): ScheduleEntry => ({
  id: `${staffId} ${from}`,
  kind: customerName ? "appointment" : "block",
  status: "booked",
  startsAt: `${date}T${from}:00+03:00`,
  endsAt: `${date}T${to}:00+03:00`,
  staffId,
  customerName,
  serviceName,
  phone: null,
});
const entries = [
  entry("1", "10:00", "10:30", "Müşteri A", "Saç"),
  entry("1", "11:00", "12:00", "Müşteri B", "Saç + sakal"),
  entry("1", "13:00", "14:00", null),
  entry("1", "14:30", "15:00", "Müşteri C", "Sakal"),
  entry("2", "10:30", "11:30", "Müşteri D", "Saç + sakal"),
  entry("2", "12:00", "12:30", "Müşteri E", "Saç"),
  entry("2", "13:00", "14:00", null),
  entry("2", "14:00", "15:00", "Müşteri F", "Saç + sakal"),
  entry("3", "11:30", "12:00", "Müşteri G", "Sakal"),
  entry("3", "13:00", "14:00", null),
  entry("3", "15:00", "15:30", "Müşteri H", "Saç"),
];

/** A phone shows the day in order of time; a part of it is enough here. */
const morning = entries
  .filter((e) => e.kind === "appointment" || e.staffId === "1")
  .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  .slice(0, 6);

/** The panel's own calendar, filled with a made-up day. */
export function BoardDemo() {
  const now = new Date(`${date}T11:20:00+03:00`);
  return (
    <>
      <div className="lg:hidden">
        <DayList
          schedule={{ staff, entries: morning }}
          showStaff
          canEdit={false}
          now={now}
        />
      </div>
      <div className="hidden rounded-3xl bg-surface p-7 ring-1 ring-line lg:block">
        <DayBoard
          schedule={{ staff, entries }}
          date={date}
          hours={{ from: 10 * 60, to: 16 * 60 }}
          canEdit={false}
          now={now}
        />
      </div>
    </>
  );
}
