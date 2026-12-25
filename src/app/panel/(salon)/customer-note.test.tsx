import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import type { CustomerHistory } from "@/lib/customer-history";
import { CustomerNote } from "./customer-note";

afterEach(cleanup);
const now = new Date("2027-03-01T07:00:00Z");
const text = (history?: CustomerHistory) =>
  render(<CustomerNote history={history} now={now} />).container.textContent;

test("a regular, a newcomer and someone who stays away", () => {
  expect(
    text({
      visits: 3,
      noShows: 1,
      last: { startsAt: "2027-01-12T07:00:00Z", serviceName: "Saç + sakal" },
    }),
  ).toBe("3 kez geldi, en son 12 Ocak: Saç + sakalDaha önce 1 kez gelmedi");
  expect(
    text({
      visits: 1,
      noShows: 0,
      last: { startsAt: "2026-01-12T07:00:00Z", serviceName: "Saç" },
    }),
  ).toBe("1 kez geldi, en son 12 Ocak 2026: Saç");
  expect(text({ visits: 0, noShows: 0, last: null })).toBe("İlk randevusu");
  expect(text({ visits: 0, noShows: 2, last: null })).toBe(
    "Daha önce 2 kez gelmedi",
  );
  // Without a number, or for an employee, there is nothing to tell.
  expect(text()).toBe("");
});
