import { describe, expect, test } from "vitest";
import {
  emptySpots,
  freeStartTimes,
  isBookableDate,
  type StaffDay,
} from "./availability";
import {
  istanbulDate,
  istanbulInstant,
  isCalendarDate,
  isoWeekday,
} from "./istanbul-time";

const DATE = "2027-03-01";
const at = (time: string, date = DATE) => new Date(`${date}T${time}:00+03:00`);
const dayBefore = at("12:00", "2027-02-28");

/** Free times as Istanbul clock times. */
function times(
  duration: number,
  day: Partial<StaffDay> = {},
  now = dayBefore,
  date = DATE,
  notice = 0,
) {
  return freeStartTimes(
    date,
    duration,
    { hours: { from: "09:00", to: "12:00" }, breaks: [], busy: [], ...day },
    now,
    notice,
  ).map((d) =>
    d.toLocaleTimeString("tr-TR", {
      timeZone: "Europe/Istanbul",
      hour: "2-digit",
      minute: "2-digit",
    }),
  );
}

describe("working hours", () => {
  test("every half hour, and the last one ends exactly at closing", () => {
    expect(times(30)).toEqual([
      "09:00",
      "09:30",
      "10:00",
      "10:30",
      "11:00",
      "11:30",
    ]);
  });

  test("a service that would run past closing is not offered", () => {
    expect(times(45)).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00"]);
    expect(times(180)).toEqual(["09:00"]);
    expect(times(181)).toEqual([]);
  });

  test("times stay on :00 and :30 when the salon opens in between", () => {
    expect(times(30, { hours: { from: "09:15", to: "10:45" } })).toEqual([
      "09:30",
      "10:00",
    ]);
  });

  test("a day off has no times", () => {
    expect(times(30, { hours: null })).toEqual([]);
  });

  test("closing at midnight works", () => {
    expect(times(30, { hours: { from: "23:00", to: "24:00:00" } })).toEqual([
      "23:00",
      "23:30",
    ]);
  });
});

describe("breaks and busy times", () => {
  test("may touch a break but not run into it", () => {
    const breaks = [{ from: "10:00", to: "10:30" }];
    expect(times(30, { breaks })).toEqual([
      "09:00",
      "09:30",
      "10:30",
      "11:00",
      "11:30",
    ]);
    expect(times(60, { breaks })).toEqual(["09:00", "10:30", "11:00"]);
  });

  test("a 45 minute appointment at 10:00 leaves 11:00 as the next time", () => {
    const busy = [{ from: at("10:00"), to: at("10:45") }];
    expect(times(30, { busy })).toEqual(["09:00", "09:30", "11:00", "11:30"]);
  });

  test("a short gap does not fit a longer service", () => {
    const busy = [
      { from: at("09:00"), to: at("10:00") },
      { from: at("10:30"), to: at("12:00") },
    ];
    expect(times(30, { busy })).toEqual(["10:00"]);
    expect(times(45, { busy })).toEqual([]);
  });

  test("leave that spans several days covers the whole day", () => {
    const busy = [
      { from: at("00:00", "2027-02-27"), to: at("00:00", "2027-03-05") },
    ];
    expect(times(30, { busy })).toEqual([]);
  });

  test("leave until 11:00 leaves the rest of the day open", () => {
    const busy = [{ from: at("00:00", "2027-02-27"), to: at("11:00") }];
    expect(times(30, { busy })).toEqual(["11:00", "11:30"]);
  });
});

describe("empty spots in a calendar column", () => {
  const spots = (...busy: [number, number][]) =>
    emptySpots(
      540,
      660,
      busy.map(([from, to]) => ({ from, to })),
    ).map((s) => [s.from, s.to]);

  test("an empty column is cut into half hours", () => {
    expect(spots()).toEqual([
      [540, 570],
      [570, 600],
      [600, 630],
      [630, 660],
    ]);
  });

  test("what follows an appointment starts right when it ends", () => {
    expect(spots([555, 600], [615, 630])).toEqual([
      [540, 555],
      [600, 615],
      [630, 660],
    ]);
  });

  test("slivers, overlaps and a full column leave nothing to press", () => {
    expect(spots([545, 600], [570, 655])).toEqual([]);
    expect(spots([500, 700])).toEqual([]);
  });
});

describe("now and the 30 day limit", () => {
  test("today only offers times that have not started", () => {
    expect(times(30, {}, at("10:29"))).toEqual(["10:30", "11:00", "11:30"]);
    expect(times(30, {}, at("10:30"))).toEqual(["11:00", "11:30"]);
    expect(times(30, {}, at("18:00"))).toEqual([]);
  });

  test("a notice hides the times that come too soon", () => {
    expect(times(30, {}, at("09:30"), DATE, 60)).toEqual([
      "10:30",
      "11:00",
      "11:30",
    ]);
    expect(times(30, {}, at("09:31"), DATE, 60)).toEqual(["11:00", "11:30"]);
    expect(times(30, {}, at("09:30"), DATE, 1440)).toEqual([]);
  });

  test("day 30 is bookable; day 31 and yesterday are not", () => {
    const now = at("12:00");
    expect(isBookableDate("2027-03-01", now)).toBe(true);
    expect(isBookableDate("2027-03-31", now)).toBe(true);
    expect(isBookableDate("2027-04-01", now)).toBe(false);
    expect(isBookableDate("2027-02-28", now)).toBe(false);
    expect(times(30, {}, now, "2027-04-01")).toEqual([]);
  });

  test("the day changes at Istanbul midnight, not UTC midnight", () => {
    const justAfterMidnight = new Date("2027-02-28T21:30:00Z");
    expect(istanbulDate(justAfterMidnight)).toBe("2027-03-01");
    expect(isBookableDate("2027-02-28", justAfterMidnight)).toBe(false);
    expect(isBookableDate("2027-03-31", justAfterMidnight)).toBe(true);
  });

  test.each(["", "2027-02-30", "2027-13-01", "01.03.2027", "2027-3-1"])(
    "%o is not a date",
    (date) => {
      expect(isCalendarDate(date)).toBe(false);
      expect(isBookableDate(date, dayBefore)).toBe(false);
    },
  );
});

describe("Istanbul time", () => {
  test("is stored three hours earlier in UTC, summer and winter", () => {
    expect(istanbulInstant("2027-01-15", 600)).toEqual(
      new Date("2027-01-15T07:00:00Z"),
    );
    expect(istanbulInstant("2027-07-15", 600)).toEqual(
      new Date("2027-07-15T07:00:00Z"),
    );
    expect(istanbulInstant("2027-01-15", 60)).toEqual(
      new Date("2027-01-14T22:00:00Z"),
    );
  });

  test("weekdays run from Monday 1 to Sunday 7", () => {
    expect(isoWeekday("2027-03-01")).toBe(1);
    expect(isoWeekday("2027-03-07")).toBe(7);
  });
});
