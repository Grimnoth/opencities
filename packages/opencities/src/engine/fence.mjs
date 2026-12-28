export const FENCE_HEIGHT = 2.3;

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
