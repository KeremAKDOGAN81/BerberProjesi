import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { loadFreeMoveTimes, submitMove } from "../../owner-actions";
import { MoveForm } from "./move-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../../owner-actions", () => ({
  loadFreeMoveTimes: vi.fn(),
  submitMove: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(loadFreeMoveTimes).mockResolvedValue([
    "2027-03-01T07:00:00Z",
    "2027-03-01T11:30:00Z",
  ]);
});
afterEach(cleanup);

const show = (hasPhone = true) =>
  render(
    <MoveForm
      appointment={{
        id: "1",
        customerName: "Ayşe Deneme",
        serviceName: "Saç",
        durationMinutes: 30,
        startsAt: "2027-03-01T07:00:00Z",
        staffId: "bir",
        hasPhone,
        staff: [
          { id: "bir", name: "Usta Bir" },
          { id: "iki", name: "Usta İki" },
        ],
      }}
      today="2027-03-01"
    />,
  );
const button = () =>
  screen.getByRole("button", { name: "Randevuyu taşı" }) as HTMLButtonElement;

test("a free time is one press away", async () => {
  vi.mocked(submitMove).mockResolvedValue({
    ok: true,
    from: { staffId: "bir", startsAt: "2027-03-01T07:00:00Z" },
  });
  show();
  expect(button().disabled).toBe(true);
  fireEvent.click(await screen.findByRole("button", { name: "14:30" }));
  fireEvent.change(screen.getByLabelText("Çalışan"), {
    target: { value: "iki" },
  });
  expect(screen.getByText(/SMS ile bildirilir/)).toBeTruthy();
  fireEvent.click(button());
  await vi.waitFor(() =>
    expect(push).toHaveBeenCalledExactlyOnceWith(
      "/panel?gun=2027-03-01",
      expect.anything(),
    ),
  );
  expect(submitMove).toHaveBeenCalledExactlyOnceWith("1", {
    staffId: "iki",
    date: "2027-03-01",
    time: "14:30",
  });
  expect(loadFreeMoveTimes).toHaveBeenLastCalledWith("1", {
    staffId: "iki",
    date: "2027-03-01",
  });
});

test("a refused move stays on the form and says why", async () => {
  vi.mocked(submitMove).mockResolvedValue({ ok: false, error: "conflict" });
  show(false);
  fireEvent.change(screen.getByLabelText("Yeni saat"), {
    target: { value: "11:15" },
  });
  expect(screen.getByText(/kendiniz haber verin/)).toBeTruthy();
  fireEvent.click(button());
  expect((await screen.findByRole("alert")).textContent).toContain(
    "başka bir randevu",
  );
  expect(push).not.toHaveBeenCalled();
});
