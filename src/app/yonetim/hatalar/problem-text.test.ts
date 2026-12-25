import { expect, test } from "vitest";
import { doingText, placeText } from "./problem-text";

test("routes and jobs are named in plain words", () => {
  expect(placeText("/")).toBe("Tanıtım sayfası");
  expect(placeText("/[salon]")).toBe("Salon sayfası");
  expect(placeText("/[salon]/randevum/page")).toBe("Randevum sayfası");
  expect(placeText("/panel/giris")).toBe("Panel girişi");
  expect(placeText("/panel/(salon)/gelir")).toBe("Salon paneli");
  expect(placeText("sms-code")).toBe("Onay kodu SMS’i");
  expect(placeText("/baska")).toBe("/baska");
  expect(doingText("action")).toBe("Bir düğmeye basılınca");
  expect(doingText("route")).toBe("Arka planda");
});
