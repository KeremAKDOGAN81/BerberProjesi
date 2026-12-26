/**
 * Lists besides the calendar that an appointment can be opened from. The name
 * goes along in the address, so that the way back leads there.
 */
export const lists = {
  izin: "/panel/izinli-randevular",
  musteriler: "/panel/musteriler",
};
export type ListName = keyof typeof lists;

export const isListName = (value: unknown): value is ListName =>
  typeof value === "string" && Object.hasOwn(lists, value);
