import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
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
  vi.restoreAllMocks();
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
  // The one at the top leads to the number at the foot of the page.
  const [link, number] = screen.getAllByRole("link", { name: /Bizi arayın/ });
  expect(number.getAttribute("href")).toBe("tel:+905001112233");
  expect(link.getAttribute("href")).toBe(`#${number.id}`);
});

test("the foot of the page leads to places that exist", () => {
  const { container } = render(<Home />);
  const foot = within(screen.getByRole("contentinfo"));
  const targets = foot
    .getAllByRole("link")
    .map((link) => link.getAttribute("href")!);
  expect(targets).toContain("/panel");
  const places = targets.filter((target) => target.startsWith("#"));
  expect(places).toHaveLength(6);
  for (const place of places) {
    expect(container.querySelector(place), place).not.toBeNull();
  }
});

test.each([
  ["a phone held upright", true, "/tanitim-dikey.mp4"],
  ["a computer", false, "/tanitim-yatay.mp4"],
])("the film loads only once asked for, on %s", (_, isUpright, file) => {
  // jsdom has neither dialogs that open nor films that play.
  const play = vi.fn(async () => {});
  const Dialog = HTMLDialogElement.prototype;
  Dialog.showModal = function () {
    this.open = true;
  };
  Dialog.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  const matchMedia = window.matchMedia;
  vi.spyOn(window, "matchMedia").mockImplementation((query) =>
    query.includes("orientation")
      ? ({ matches: isUpright } as MediaQueryList)
      : matchMedia(query),
  );

  render(<Home />);
  const film = screen.getByLabelText("Salon Randevu tanıtım filmi");
  expect(film.getAttribute("src")).toBeNull();
  expect(film.getAttribute("poster")).toBeNull();

  click("46 saniyede izleyin");
  expect(film.getAttribute("src")).toBe(file);
  expect(play).toHaveBeenCalledOnce();

  // Closing also stops the sound and the download.
  click("Kapat");
  expect(film.getAttribute("src")).toBeNull();
});
