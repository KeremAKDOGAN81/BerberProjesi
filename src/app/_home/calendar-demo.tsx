import { istanbulInstant } from "@/lib/istanbul-time";
import { DayBoard } from "../panel/(salon)/day-board";
import { DayList } from "../panel/(salon)/day-list";
import {
  sampleDate,
  sampleHours,
  sampleSchedule,
  TRIAL_ID,
  type Trial,
} from "./sample-day";

// The day before: nothing in it is over or under way.
const now = istanbulInstant("2027-01-11", 12 * 60);

/** The panel's own calendar, filled with a made-up afternoon. */
export function CalendarDemo({
  trial,
  personId,
}: {
  trial?: Trial;
  /** Narrow screens show one person at a time. */
  personId: string;
}) {
  const schedule = sampleSchedule(trial);
  return (
    <>
      <div className="xl:hidden">
        <DayList
          key={personId}
          schedule={{
            ...schedule,
            entries: schedule.entries.filter((e) => e.staffId === personId),
          }}
          highlightId={TRIAL_ID}
          showStaff={false}
          canEdit={false}
          now={now}
        />
      </div>
      <div className="hidden xl:block">
        <DayBoard
          schedule={schedule}
          date={sampleDate}
          hours={sampleHours}
          highlightId={TRIAL_ID}
          canEdit={false}
          now={now}
        />
      </div>
    </>
  );
}
