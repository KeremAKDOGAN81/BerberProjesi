import { expect, test } from "vitest";
import { normalizePhone } from "./phone";

test.each([
  "05001112233",
  "5001112233",
  "0500 111 22 33",
  "0(500) 111-22-33",
  "+90 500 111 22 33",
  "905001112233",
  "00905001112233",
])("%s is accepted", (input) => {
  expect(normalizePhone(input)).toBe("+905001112233");
});

test.each([
  "",
  "0500111223",
  "050011122334",
  "02121112233",
  "+495001112233",
  "0500111223a",
])("%o is refused", (input) => {
  expect(normalizePhone(input)).toBeNull();
});
