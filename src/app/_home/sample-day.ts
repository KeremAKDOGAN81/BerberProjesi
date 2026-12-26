import type { DaySchedule, ScheduleEntry } from "@/lib/day-schedule";
import { toMinutes } from "@/lib/istanbul-time";

// A made-up afternoon. The booking and the calendar on the page both read it,
// so an hour that is taken here is not on offer there.

export const sampleDate = "2027-01-12";
/** In minutes of the day. */
export const sampleHours = { from: 12 * 60, to: 17 * 60 };

export const sampleServices = [
  { name: "Saç", minutes: 30, amount: "300 TL" },
  { name: "Sakal", minutes: 30, amount: "200 TL" },
  { name: "Saç + sakal", minutes: 60, amount: "450 TL" },
];
export type SampleService = (typeof sampleServices)[number];

export const sampleStaff = [
  { id: "1", name: "Usta Bir" },
  { id: "2", name: "Usta İki" },
  { id: "3", name: "Usta Üç" },
];
export type SamplePerson = (typeof sampleStaff)[number];

/** What a visitor booked while trying the page. */
export type Trial = {
  service: SampleService;
  person: SamplePerson;
  time: string;
};
export const TRIAL_ID = "trial";

const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const instant = (time: string) => `${sampleDate}T${time}:00+03:00`;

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
  startsAt: instant(from),
  endsAt: instant(to),
  staffId,
  customerName,
  serviceName,
  phone: null,
});

const entries = [
  entry("1", "12:00", "12:30", "Müşteri A", "Saç"),
  entry("1", "13:00", "14:00", null),
  entry("1", "14:30", "15:00", "Müşteri B", "Sakal"),
  entry("1", "15:00", "15:30", "Müşteri C", "Saç"),
  entry("2", "12:00", "13:00", "Müşteri D", "Saç + sakal"),
  entry("2", "13:00", "14:00", null),
  entry("2", "15:00", "15:30", "Müşteri E", "Saç"),
  entry("3", "12:30", "13:00", "Müşteri F", "Sakal"),
  entry("3", "13:00", "14:00", null),
  entry("3", "14:00", "15:00", "Müşteri G", "Saç + sakal"),
  entry("3", "16:00", "16:30", "Müşteri H", "Saç"),
];

/** Every half hour at which this person is free for that long. */
export function freeTimes(personId: string, minutes: number): string[] {
  const busy = entries
    .filter((e) => e.staffId === personId)
    .map((e) => [
      toMinutes(e.startsAt.slice(11, 16)),
      toMinutes(e.endsAt.slice(11, 16)),
    ]);
  const times: string[] = [];
  for (let at = sampleHours.from; at + minutes <= sampleHours.to; at += 30) {
    if (busy.every(([from, to]) => at + minutes <= from || at >= to)) {
      times.push(clock(at));
    }
  }
  return times;
}

export function sampleSchedule(trial?: Trial): DaySchedule {
  if (!trial) return { staff: sampleStaff, entries };
  const { service, person, time } = trial;
  const own = {
    ...entry(
      person.id,
      time,
      clock(toMinutes(time) + service.minutes),
      "Sizin denemeniz",
      service.name,
    ),
    id: TRIAL_ID,
  };
  return {
    staff: sampleStaff,
    entries: [...entries, own].sort((a, b) =>
      a.startsAt.localeCompare(b.startsAt),
    ),
  };
}
