import { expect, test } from "vitest";
import { parsePrice } from "./price";

test.each([
  ["450", 450],
  ["450,5", 450.5],
  ["450.50", 450.5],
  ["1.500", 1500],
  ["1.500,75 TL", 1500.75],
  [" 1 500 ", 1500],
  ["0", 0],
  ["100000", 100000],
])("%s is read as %d", (input, price) => {
  expect(parsePrice(input)).toBe(price);
});

test.each(["", "-5", "abc", "4,555", "1.50.0", "100001", "1e3"])(
  "%o is refused",
  (input) => {
    expect(parsePrice(input)).toBeNull();
  },
);
