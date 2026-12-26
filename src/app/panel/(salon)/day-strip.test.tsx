import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { DayStrip, stripStart } from "./day-strip";

afterEach(cleanup);

test("the week ahead starts with today; other weeks line up with it", () => {
  const today = "2027-02-26";
  expect(stripStart(today, today)).toBe(today);
  expect(stripStart("2027-03-04", today)).toBe(today);
  expect(stripStart("2027-03-05", today)).toBe("2027-03-05");
  expect(stripStart("2027-02-25", today)).toBe("2027-02-19");
});

test("each day leads to its page and the one on show is marked", () => {
  render(
    <DayStrip
      date="2027-03-01"
      today="2027-02-26"
      link={(day) => `/panel?gun=${day}`}
    />,
  );
  const days = screen.getAllByRole("link");
  expect(days).toHaveLength(7);
  expect(days[0].textContent).toBe("Bugün26");
  expect(days[3].textContent).toBe("Pzt1");
  expect(days[3].getAttribute("href")).toBe("/panel?gun=2027-03-01");
  expect(days.filter((day) => day.getAttribute("aria-current"))).toEqual([
    days[3],
  ]);
});
