import Link from "next/link";
import type { DaySchedule, StaffFreeTimes } from "@/lib/day-schedule";
import { formatClock } from "@/lib/format";
import { addAppointmentLink } from "./add-appointment-link";
import { awayText } from "./away-text";

/**
 * On a phone the day is a list, which has no empty space to press. This names
 * the free hours instead, each a tap away from a new appointment.
 */
export function FreeTimes({
  date,
  staff,
  freeTimes,
}: {
  date: string;
  /** Who the calendar shows now. */
  staff: DaySchedule["staff"];
  freeTimes: StaffFreeTimes[];
}) {
  const people = staff.flatMap(({ id, name, away }) => {
    const free = freeTimes.find((f) => f.staffId === id);
    return free ? { id, name, away, times: free.times } : [];
  });
  if (people.every((person) => person.times.length === 0)) return null;

  return (
    <section className="sheet mb-4">
      <h3 className="px-4 py-3 text-lg font-bold">Boş saatler</h3>
      {people.map(({ id, name, away, times }) => (
        <div key={id} className="py-3">
          <p className="px-4 text-muted">{name}</p>
          {times.length === 0 ? (
            <p className="px-4">{away ? awayText[away] : "Boş saat yok"}</p>
          ) : (
            <ul
              aria-label={name}
              className="strip mt-1 flex gap-2 overflow-x-auto px-4 py-1"
            >
              {times.map((startsAt) => {
                const time = formatClock(startsAt);
                return (
                  <li key={startsAt} className="shrink-0">
                    <Link
                      href={addAppointmentLink(date, id, time)}
                      transitionTypes={["forward"]}
                      className="inline-flex min-h-12 items-center rounded-full bg-accent-soft px-4 text-lg font-semibold text-accent hover:ring-1 hover:ring-accent"
                    >
                      {time}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}
