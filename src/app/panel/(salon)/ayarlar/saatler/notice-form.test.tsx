import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { submitMinNotice } from "../team-actions";
import { NoticeForm } from "./notice-form";

vi.mock("../team-actions", () => ({ submitMinNotice: vi.fn() }));
afterEach(cleanup);

test("the owner picks a limit and saves it", async () => {
  vi.mocked(submitMinNotice).mockResolvedValue({ ok: true });
  render(<NoticeForm minutes={0} choices={[0, 30, 60, 1440]} />);
  const choice = (name: string) =>
    screen.getByRole("radio", { name }) as HTMLInputElement;
  expect(choice("Sınır yok").checked).toBe(true);
  screen.getByRole("radio", { name: "30 dakika" });
  screen.getByRole("radio", { name: "1 gün" });
  fireEvent.click(choice("1 saat"));
  fireEvent.click(screen.getByRole("button", { name: "Kaydet" }));
  await screen.findByText("Kaydedildi.");
  expect(submitMinNotice).toHaveBeenCalledExactlyOnceWith(60);
});
