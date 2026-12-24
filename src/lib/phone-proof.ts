import { timingSafeEqual } from "node:crypto";
import { keyedHash } from "./phone-code";

/**
 * Shows that a phone number was verified a moment ago, so that a customer
 * whose time was taken can pick another without a new SMS. Signed by the
 * server, kept in a cookie scripts cannot read.
 */
export const PROOF_MINUTES = 15;

const sign = (phone: string, expires: string) =>
  keyedHash("proof", phone, "booking", expires);

export function createPhoneProof(phone: string, now = new Date()): string {
  const expires = String(now.getTime() + PROOF_MINUTES * 60_000);
  return `${expires}.${sign(phone, expires)}`;
}

/** `phone` must be normalized. */
export function isPhoneProof(
  proof: string | undefined,
  phone: string,
  now = new Date(),
): boolean {
  const [, expires, signature] =
    proof?.match(/^(\d{13})\.([0-9a-f]{64})$/) ?? [];
  if (!expires || Number(expires) <= now.getTime()) return false;
  return timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(sign(phone, expires)),
  );
}
