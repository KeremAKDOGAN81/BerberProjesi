import { expect, test } from "vitest";
import { isSlug, toSlug } from "./slug";

test("turns salon names into addresses", () => {
  expect(toSlug("Akdoğan Berber")).toBe("akdogan-berber");
  expect(toSlug("  ÇIĞLIK & Işıl'ın Kuaförü  ")).toBe("ciglik-isil-in-kuaforu");
  expect(toSlug("İpek Güzellik 2")).toBe("ipek-guzellik-2");
  expect(toSlug("Café")).toBe("cafe");
  expect(isSlug(toSlug("a".repeat(49) + " berber"))).toBe(true);
});

test("knows which addresses can be used", () => {
  expect(isSlug("usta-2")).toBe(true);
  for (const bad of ["", "ab", "-usta", "usta-", "us--ta", "Usta", "uşta"]) {
    expect(isSlug(bad), bad).toBe(false);
  }
});
