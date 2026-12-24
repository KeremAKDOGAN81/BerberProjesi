import "server-only";
import { cookies } from "next/headers";
import { PROOF_MINUTES, type ProofStore } from "./phone-proof";

const names = { booking: "telefon-onayi", cancel: "iptal-onayi" };

/** Keeps the proof of a verified number in the visitor's browser. */
export async function proofCookie(
  purpose: keyof typeof names,
): Promise<ProofStore> {
  const name = names[purpose];
  const store = await cookies();
  return {
    get: () => store.get(name)?.value,
    set: (proof) => {
      store.set(name, proof, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: PROOF_MINUTES * 60,
        path: "/",
      });
    },
    clear: () => {
      if (store.has(name)) store.delete(name);
    },
  };
}
