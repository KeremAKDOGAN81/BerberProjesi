import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { submitTimeOff } from "../ayarlar/team-actions";
import { submitBlock } from "../owner-actions";
import { BlockForm } from "./block-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../owner-actions", () => ({ submitBlock: vi.fn() }));
vi.mock("../ayarlar/team-actions", () => ({ submitTimeOff: vi.fn() }));

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

const show = () =>
  render(
    <BlockForm
      staff={[{ id: "bir", name: "Usta Bir", serviceIds: [] }]}
      today="2027-03-01"
      initialDate="2027-03-01"
    />,
  );
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const wentTo = async (href: string) => {
  await vi.waitFor(() => expect(push).toHaveBeenCalled());
  expect(push.mock.calls[0][0]).toBe(href);
};

test("a day off with appointments leads to those appointments", async () => {
  vi.mocked(submitTimeOff).mockResolvedValue({ ok: true, affected: 2 });
  show();
  fireEvent.click(screen.getByRole("radio", { name: "Bütün gün" }));
  expect(screen.queryByLabelText("Başlangıç")).toBeNull();
  click("Günü kapat");
  await wentTo("/panel/izinli-randevular");
  expect(submitTimeOff).toHaveBeenCalledExactlyOnceWith("bir", {
    firstDay: "2027-03-01",
    lastDay: "2027-03-01",
  });
  expect(submitBlock).not.toHaveBeenCalled();
});

test("a few hours go back to the calendar, unless they are taken", async () => {
  vi.mocked(submitBlock).mockResolvedValueOnce({
    ok: false,
    error: "conflict",
  });
  show();
  fireEvent.change(screen.getByLabelText("Kimin"), { target: { value: "" } });
  fireEvent.change(screen.getByLabelText("Başlangıç"), {
    target: { value: "10:00" },
  });
  fireEvent.change(screen.getByLabelText("Bitiş"), {
    target: { value: "12:00" },
  });
  click("Saatleri kapat");
  await screen.findByRole("alert");
  expect(push).not.toHaveBeenCalled();
  vi.mocked(submitBlock).mockResolvedValueOnce({ ok: true });
  await screen.findByRole("button", { name: "Saatleri kapat" });
  click("Saatleri kapat");
  await wentTo("/panel?gun=2027-03-01");
  expect(submitBlock).toHaveBeenLastCalledWith({
    staffId: null,
    date: "2027-03-01",
    from: "10:00",
    to: "12:00",
  });
});
