import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Home from "./page";

// Browsers have these; jsdom lacks them. The animations look for them as soon
// as they are loaded.
vi.hoisted(() => {
  window.matchMedia = (query) =>
    ({
      // Less motion, so everything goes straight to its result.
      matches: query.includes("reduce"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    }) as unknown as MediaQueryList;
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => {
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
  click(/^Sakal.*TL$/);
  await screen.findByRole("heading", { name: "Çalışan seçin" });
  click("Usta İki");
  await screen.findByRole("heading", { name: "Yarın için saat seçin" });
  click("14:30");
  await screen.findByRole("heading", { name: "Randevu alındı" });
  expect(screen.getByText("Yarın 14:30")).toBeTruthy();
  expect(screen.getByText("Usta İki", { selector: "dd" })).toBeTruthy();
  // In the calendar for a phone and in the one for a computer.
  expect(screen.getAllByText("Sizin denemeniz")).toHaveLength(2);
  click("Baştan dene");
  await screen.findByRole("heading", { name: "Hizmet seçin" });
  expect(screen.queryByText("Sizin denemeniz")).toBeNull();
});

test("the sample offers only hours that are free in its calendar", async () => {
  render(<Home />);
  click(/^Saç \+ sakal.*TL$/);
  await screen.findByRole("heading", { name: "Çalışan seçin" });
  // Someone sits there from 14:30 to 15:30.
  click("Usta Bir");
  await screen.findByRole("heading", { name: "Yarın için saat seçin" });
  const times = screen
    .getAllByRole("button", { name: /^\d\d:\d\d$/ })
    .map((button) => button.textContent);
  expect(times).toEqual(["15:30", "16:00"]);
});

test("only the owner's view of an appointment has the number", () => {
  render(<Home />);
  const number = () => screen.getByText("0500 000 00 00");
  const isHidden = () => number().closest(".invisible") !== null;
  expect(isHidden()).toBe(false);
  fireEvent.click(screen.getByRole("radio", { name: "Çalışanınız" }));
  expect(isHidden()).toBe(true);
  fireEvent.click(screen.getByRole("radio", { name: "Müşteriniz" }));
  expect(screen.queryByText("0500 000 00 00")).toBeNull();
});

test("the sample income follows the chosen service", () => {
  render(<Home />);
  expect(screen.getByText("32.400 TL")).toBeTruthy();
  expect(screen.getByText(/^96 randevudan/)).toBeTruthy();
  click("Sakal");
  expect(screen.getByText("3.600 TL")).toBeTruthy();
  expect(screen.getByText(/^18 randevudan/)).toBeTruthy();
});

test("the contact number shows only once it is set", () => {
  vi.stubEnv("CONTACT_PHONE", "");
  const { unmount } = render(<Home />);
  expect(screen.queryByRole("link", { name: /Bizi arayın/ })).toBeNull();
  unmount();
  vi.stubEnv("CONTACT_PHONE", "05001112233");
  render(<Home />);
  const links = screen.getAllByRole("link", { name: /Bizi arayın/ });
  for (const link of links) {
    expect(link.getAttribute("href")).toBe("tel:+905001112233");
  }
});
