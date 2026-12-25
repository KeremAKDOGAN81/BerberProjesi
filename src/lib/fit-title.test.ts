import { expect, test } from "vitest";
import { fitTitle } from "./fit-title";

const card = { width: 1000, max: 160, lines: 3 };

test("a short name is as large as allowed, a long one gets smaller", () => {
  expect(fitTitle("Akdoğan Berber", card)).toBe(160);
  const long = fitTitle(
    "Kuaför Abdurrahman Çelikkanat ve Oğulları Saç Tasarım Merkezi",
    card,
  );
  expect(long).toBeLessThan(120);
  expect(long).toBeGreaterThan(50);
});

test("one very long word still fits the width", () => {
  const size = fitTitle("a".repeat(100), card);
  expect(size * 0.6 * 100).toBeLessThanOrEqual(1000);
});
