import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { FreeTimes } from "./free-times";

afterEach(cleanup);

const staff = [
  { id: "bir", name: "Usta Bir" },
  { id: "iki", name: "Usta İki" },
];
const times = ["2027-03-01T07:00:00Z", "2027-03-01T11:30:00Z"];

test("each free time leads to a form filled in with that person and time", () => {
  render(
    <FreeTimes
      date="2027-03-01"
      staff={staff}
      freeTimes={[
        { staffId: "bir", times },
        { staffId: "iki", times: [] },
      ]}
    />,
  );
  const mine = within(screen.getByRole("list", { name: "Usta Bir" }));
  expect(mine.getAllByRole("link").map((a) => a.textContent)).toEqual([
    "10:00",
    "14:30",
  ]);
  expect(mine.getByRole("link", { name: "14:30" }).getAttribute("href")).toBe(
    "/panel/randevu-ekle?gun=2027-03-01&kisi=bir&saat=14%3A30",
  );
  expect(screen.getByText("Usta İki")).toBeTruthy();
  expect(screen.getByText("Boş saat yok")).toBeTruthy();
});

test("shows only the chosen person, and nothing when nobody is free", () => {
  const freeTimes = [
    { staffId: "bir", times: [] },
    { staffId: "iki", times },
  ];
  const { container, rerender } = render(
    <FreeTimes date="2027-03-01" staff={[staff[1]]} freeTimes={freeTimes} />,
  );
  expect(screen.queryByText("Usta Bir")).toBeNull();
  rerender(
    <FreeTimes date="2027-03-01" staff={[staff[0]]} freeTimes={freeTimes} />,
  );
  expect(container.textContent).toBe("");
});
