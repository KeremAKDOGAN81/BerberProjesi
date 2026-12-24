const letters: Record<string, string> = {
  ç: "c",
  ğ: "g",
  ı: "i",
  ö: "o",
  ş: "s",
  ü: "u",
};

/** "Akdoğan Berber" becomes akdogan-berber. May be too short to be valid. */
export function toSlug(name: string): string {
  return name
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/g, (letter) => letters[letter])
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 50)
    .replace(/^-|-$/g, "");
}

/** Same rule as the database. */
export const isSlug = (value: string) =>
  value.length >= 3 &&
  value.length <= 50 &&
  /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);
