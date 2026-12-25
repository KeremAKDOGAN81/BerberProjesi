import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Contact } from "./contact";

afterEach(cleanup);

test("customers can call, find the way and open Instagram", () => {
  render(
    <Contact
      salonName="Deneme Berber"
      contact={{
        phone: "+903805231234",
        address: "Gazi Caddesi No: 5, Düzce",
        instagram: "deneme.berber",
      }}
    />,
  );
  const href = (name: RegExp) =>
    screen.getByRole("link", { name }).getAttribute("href");
  expect(href(/0380 523 12 34/)).toBe("tel:+903805231234");
  expect(href(/Yol tarifi/)).toMatch(
    /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=Deneme/,
  );
  expect(href(/@deneme.berber/)).toBe(
    "https://www.instagram.com/deneme.berber/",
  );
});

test("only what the salon filled in is shown", () => {
  const empty = { phone: null, address: null, instagram: null };
  const { container, rerender } = render(
    <Contact salonName="Deneme" contact={empty} />,
  );
  expect(container.textContent).toBe("");
  rerender(
    <Contact
      salonName="Deneme"
      contact={{ ...empty, phone: "+905001112233" }}
    />,
  );
  expect(screen.getAllByRole("link")).toHaveLength(1);
});
