const MAX_PRICE = 100_000;

/**
 * Reads a price as people in Turkey write it: "450", "450,50", "1.500" and
 * "1.500,50 TL". Returns null for anything unclear.
 */
export function parsePrice(input: string): number | null {
  const text = input.replace(/\s|TL|₺/gi, "");
  let price: number;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(text)) {
    price = Number(text.replaceAll(".", "").replace(",", "."));
  } else if (/^\d+([.,]\d{1,2})?$/.test(text)) {
    price = Number(text.replace(",", "."));
  } else {
    return null;
  }
  return price <= MAX_PRICE ? price : null;
}
