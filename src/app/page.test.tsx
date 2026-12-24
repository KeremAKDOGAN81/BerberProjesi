import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Home from "./page";

beforeEach(() => {
  // Browsers have this and React's transitions use it; jsdom lacks it.
  vi.stubGlobal("CSS", { escape: (name: string) => name });
});
vi.mock("./panel/(salon)/owner-actions", () => ({
  submitEntryChange: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));

test("a salon owner can try a booking on the page", async () => {
  render(<Home />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(
    /randevu/,
  );
  click(/^Sakal/);
  await screen.findByRole("heading", { name: "Çalışan seçin" });
  click("Usta İki");
  await screen.findByRole("heading", { name: "Yarın için saat seçin" });
  click("14:30");
  await screen.findByRole("heading", { name: "Randevu alındı" });
  expect(screen.getByText("Yarın 14:30")).toBeTruthy();
  expect(screen.getByText("Usta İki", { selector: "dd" })).toBeTruthy();
  click("Baştan dene");
  await screen.findByRole("heading", { name: "Hizmet seçin" });
});

test("the contact number shows only once it is set", () => {
  vi.stubEnv("CONTACT_PHONE", "");
  const { unmount } = render(<Home />);
  expect(screen.queryByRole("link", { name: /Bizi arayın/ })).toBeNull();
  unmount();
  vi.stubEnv("CONTACT_PHONE", "05001112233");
  render(<Home />);
  expect(
    screen.getByRole("link", { name: /Bizi arayın/ }).getAttribute("href"),
  ).toBe("tel:+905001112233");
});
