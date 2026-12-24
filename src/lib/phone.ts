/**
 * Turns the usual ways of writing a Turkish mobile number into +905XXXXXXXXX.
 * Returns null for anything else.
 */
export function normalizePhone(input: string): string | null {
  const compact = input.replace(/[\s().-]/g, "");
  const match = compact.match(/^(?:\+90|0090|90|0)?(5\d{9})$/);
  return match ? `+90${match[1]}` : null;
}
