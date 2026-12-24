import { expect, test } from "vitest";
import { calendarFile } from "./calendar-file";

test("describes the appointment in UTC with a reminder an hour before", () => {
  const lines = calendarFile({
    title: "Saç, sakal; Deneme\nBerber",
    startsAt: "2027-03-01T07:00:00+00:00",
    durationMinutes: 90,
    now: new Date("2027-02-28T10:20:30.456Z"),
  }).split("\r\n");
  expect(lines).toContain("DTSTAMP:20270228T102030Z");
  expect(lines).toContain("DTSTART:20270301T070000Z");
  expect(lines).toContain("DTEND:20270301T083000Z");
  expect(lines).toContain("SUMMARY:Saç\\, sakal\\; Deneme Berber");
  expect(lines).toContain("TRIGGER:-PT1H");
});
