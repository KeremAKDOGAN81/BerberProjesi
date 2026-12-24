import { timingSafeEqual } from "node:crypto";
import { keyedHash, type CodePurpose } from "./phone-code";

/**
 * Shows that a phone number was verified a moment ago, so that the customer
 * needs no new SMS for the next step. Like the code, it holds for one purpose.
 * Signed by the server, kept in a cookie scripts cannot read.
 */
export const PROOF_MINUTES = 15;

/** Where the proof of a verified number lives; a cookie on the site. */
export type ProofStore = {
  get(): string | undefined;
  set(proof: string): void;
  clear(): void;
};

const sign = (phone: string, purpose: CodePurpose, expires: string) =>
  keyedHash("proof", phone, purpose, expires);

export function createPhoneProof(
  phone: string,
  purpose: CodePurpose,
  now = new Date(),
): string {
  const expires = String(now.getTime() + PROOF_MINUTES * 60_000);
  return `${expires}.${sign(phone, purpose, expires)}`;
}

/** `phone` must be normalized. */
export function isPhoneProof(
  proof: string | undefined,
  phone: string,
  purpose: CodePurpose,
  now = new Date(),
): boolean {
  const [, expires, signature] =
    proof?.match(/^(\d{13})\.([0-9a-f]{64})$/) ?? [];
  if (!expires || Number(expires) <= now.getTime()) return false;
  return timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(sign(phone, purpose, expires)),
  );
}
