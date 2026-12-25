/** How to reach a salon. Null for what the owner has not filled in. */
export type SalonContact = {
  phone: string | null;
  address: string | null;
  /** The account name, without the @. */
  instagram: string | null;
};

/**
 * Turns the usual ways of writing a Turkish number into +90XXXXXXXXXX. A shop
 * may have a landline or an 850 number. Returns null for anything else.
 */
export function normalizeSalonPhone(input: string): string | null {
  const compact = input.replace(/[\s()./-]/g, "");
  const match = compact.match(/^(?:\+90|0090|90|0)?([2-58]\d{9})$/);
  return match ? `+90${match[1]}` : null;
}

/** The account in "@berber", "berber" or a pasted link. Null for others. */
export function instagramAccount(input: string): string | null {
  const match = input
    .trim()
    .toLowerCase()
    .match(
      /^(?:(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/|@)?([a-z0-9._]{1,30})(?:[/?#].*)?$/,
    );
  return match ? match[1] : null;
}

export const instagramUrl = (account: string) =>
  `https://www.instagram.com/${account}/`;

/** Opens the way there in the phone's map. */
export const directionsUrl = (salonName: string, address: string) =>
  `https://www.google.com/maps/dir/?${new URLSearchParams({
    api: "1",
    destination: `${salonName}, ${address}`,
  })}`;
