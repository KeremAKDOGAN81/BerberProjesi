import { expect, test } from "vitest";
import { cleanMessage, isHarmless } from "./site-errors";

test("numbers and addresses never reach the list", () => {
  expect(cleanMessage("Could not call +90 500 111 22 33 now")).toBe(
    "Could not call … now",
  );
  expect(cleanMessage("05001112233 / ayse@ornek.com")).toBe("… / …");
  // What helps to find the cause stays.
  expect(cleanMessage("Could not save salon (42501)")).toBe(
    "Could not save salon (42501)",
  );
  expect(cleanMessage("  ")).toBe("?");
  expect(cleanMessage("a".repeat(900))).toHaveLength(300);
});

test("visitors who leave are not a problem", () => {
  expect(isHarmless("The destination stream closed early.")).toBe(true);
  expect(isHarmless('Failed to find Server Action "x". Old page?')).toBe(true);
  expect(isHarmless("Could not load salon")).toBe(false);
});
