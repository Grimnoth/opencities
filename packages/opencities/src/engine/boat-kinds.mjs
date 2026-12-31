// The kinds of boats in a marina. Whoever places them and whoever draws them share this list.

/** `wide` is the width for each meter of length, `share` is the part of all boats that are this kind, and `least` and `most` how long one is, in meters. Estimated. */
export const BOATS = [
  { name: "motor", wide: 0.33, share: 0.45, least: 6.5, most: 24 },
  { name: "sail", wide: 0.3, share: 0.45, least: 6.5, most: 24 },
  { name: "open", wide: 0.36, share: 0.1, least: 4, most: 9 },
];
/** The same number from 0 to 1 for the same three whole numbers, so a boat never changes between two visits. */
export function seedOf(a, b, c) {
  let h = Math.imul(a + 1, 73856093) ^ Math.imul(b + 7, 19349663) ^ Math.imul(c + 13, 83492791);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
