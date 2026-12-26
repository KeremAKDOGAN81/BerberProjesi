import Link from "next/link";
import { formatDay, shortWeekdayNames } from "@/lib/format";
import { addDays, isoWeekday } from "@/lib/istanbul-time";

const DAY = 24 * 60 * 60_000;

/** Seven days in a row; the first row starts with today. */
export function stripStart(date: string, today: string): string {
  const away = Math.round((Date.parse(date) - Date.parse(today)) / DAY);
  return addDays(today, Math.floor(away / 7) * 7);
}

/** The days around the one on show, each a tap away. */
export function DayStrip({
  date,
  today,
  link,
  className = "",
}: {
  date: string;
  today: string;
  /** The calendar's address for a day. */
  link: (day: string) => string;
  className?: string;
}) {
  const start = stripStart(date, today);
  return (
    <nav aria-label="Günler" className={className}>
      <ul className="grid grid-cols-7 gap-1">
        {shortWeekdayNames.map((_, index) => {
          const day = addDays(start, index);
          return (
            <li key={day}>
              <Link
                href={link(day)}
                transitionTypes={[day < date ? "back" : "forward"]}
                aria-label={
                  day === today ? `Bugün, ${formatDay(day)}` : formatDay(day)
                }
                aria-current={day === date ? "date" : undefined}
                className="flex min-h-14 flex-col items-center justify-center rounded-2xl leading-tight hover:bg-accent-soft aria-[current]:bg-accent aria-[current]:text-white lg:min-h-12 lg:min-w-12 on-slab:hover:bg-white/15 on-slab:aria-[current]:bg-white on-slab:aria-[current]:text-accent"
              >
                <span className="text-sm">
                  {day === today
                    ? "Bugün"
                    : shortWeekdayNames[isoWeekday(day) - 1]}
                </span>
                <span className="text-lg font-bold lg:text-base">
                  {Number(day.slice(8))}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
