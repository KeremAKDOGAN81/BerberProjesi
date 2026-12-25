import { expect, test } from "vitest";
import {
  directionsUrl,
  instagramAccount,
  normalizeSalonPhone,
} from "./salon-contact";

test.each([
  ["0380 523 12 34", "+903805231234"],
  ["(0380) 523-12-34", "+903805231234"],
  ["+90 500 111 22 33", "+905001112233"],
  ["0850 111 22 33", "+908501112233"],
  ["523 12 34", null],
  ["0180 523 12 34", null],
  ["numara yok", null],
])("salon phone %s", (input, expected) => {
  expect(normalizeSalonPhone(input)).toBe(expected);
});

test.each([
  ["@Akdogan.Berber", "akdogan.berber"],
  ["akdogan_berber", "akdogan_berber"],
  ["https://www.instagram.com/akdogan.berber/?hl=tr", "akdogan.berber"],
  ["instagram.com/akdogan", "akdogan"],
  ["https://ornek.com/akdogan", null],
  ["javascript:alert(1)", null],
  ["akdoğan berber", null],
  ["", null],
])("Instagram account %s", (input, expected) => {
  expect(instagramAccount(input)).toBe(expected);
});

test("the way there is asked by name and address", () => {
  const url = new URL(directionsUrl("Akdoğan Berber", "Gazi Cad. No: 5 & 7"));
  expect(url.hostname).toBe("www.google.com");
  expect(url.searchParams.get("destination")).toBe(
    "Akdoğan Berber, Gazi Cad. No: 5 & 7",
  );
});
