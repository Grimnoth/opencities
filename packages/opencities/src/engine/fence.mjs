import { KINDS } from "./fence-kinds.mjs";

/** The fence of a building site is a hoarding like any other in the catalog. */
export const FENCE_HEIGHT = KINDS.hoarding.high;
/** What lies on the ground of a building site. The viewer knows it by these colors, see `YARD` in models.ts. */
export const DIRT = "#b39a79", STEEL = "#92583e", RUBBLE = ["#988875", "#c3baaa", "#90745b", "#787777", "#aba395"];

/** The posts in meters, with one panel left out for trucks on the longest side.
 * @param {number[][]} ring */
export function fenceOf(ring) {
  const lengths = ring.map(([x, y], i) => Math.hypot(x - ring.at(i - 1)[0], y - ring.at(i - 1)[1]));
  const longest = lengths.indexOf(Math.max(...lengths));
  return lengths.map((length, i) => {
    const [a, b] = ring.at(i - 1), [x, y] = ring[i], count = Math.ceil(length / 5);
    const at = (j) => [a + (x - a) * j / count, b + (y - b) * j / count];
    return { count, at, gate: i === longest && count > 2 ? Math.floor(count / 2) : -1 };
  });
}
