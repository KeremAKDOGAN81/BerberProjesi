/** How wide a letter of the bold typeface is at most on average, in ems. */
const LETTER = 0.6;

/**
 * The largest type size at which a name fits the width, no word broken, in at
 * most this many lines. Pictures cannot measure their text as a page does.
 */
export function fitTitle(
  name: string,
  { width, max, lines }: { width: number; max: number; lines: number },
): number {
  const words = name.split(/\s+/);
  for (let size = max; size > 16; size -= 4) {
    const perLine = Math.floor(width / (size * LETTER));
    let used = 1;
    let length = 0;
    for (const word of words) {
      if (length && length + 1 + word.length > perLine) {
        used++;
        length = 0;
      }
      length += (length ? 1 : 0) + word.length;
    }
    if (used <= lines && words.every((word) => word.length <= perLine)) {
      return size;
    }
  }
  return 16;
}
