import Link from "next/link";
import type { DaySchedule, StaffFreeTimes } from "@/lib/day-schedule";
import { formatClock } from "@/lib/format";
import { addAppointmentLink } from "./add-appointment-link";
import { awayText } from "./away-text";
import { FoldedPart } from "./folded-part";

/**
 * On a phone the day is a list, which has no empty space to press. This names
 * the free hours instead, each a tap away from a new appointment.
 */
export function FreeTimes({
  date,
  staff,
  freeTimes,
  startsOpen = false,
}: {
  date: string;
  /** Who the calendar shows now. */
  staff: DaySchedule["staff"];
  freeTimes: StaffFreeTimes[];
  /** For a day with nothing else to show. */
  startsOpen?: boolean;
}) {
  const people = staff.flatMap(({ id, name, away }) => {
    const free = freeTimes.find((f) => f.staffId === id);
    return free ? [{ id, name, away, times: free.times }] : [];
  });
  const [first] = people.flatMap((person) => person.times).sort();
  if (!first) return null;

  return (
    <FoldedPart
      title="Boş saatler"
      detail={`ilk ${formatClock(first)}`}
      startsOpen={startsOpen}
    >
      <div className="space-y-1 border-t border-line py-2">
        {people.map(({ id, name, away, times }) => (
          <div key={id} className="flex items-center gap-3 pl-4">
            <p className="w-20 shrink-0 leading-tight break-words text-muted">
              {name}
            </p>
            {times.length === 0 ? (
              <p className="flex min-h-12 items-center">
                {away ? awayText[away] : "Boş saat yok"}
              </p>
            ) : (
              <ul
                aria-label={name}
                className="strip flex min-w-0 flex-1 gap-2 overflow-x-auto py-1 pr-4 pl-0.5"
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
      </div>
    </FoldedPart>
  );
}
