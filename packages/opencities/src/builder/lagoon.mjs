// A lagoon city, such as Venice. The map draws its water as one outline with a hole for every island, and the islands have canals of their own.
// The viewer fills each hole with green ground, on top of all water, which is right for an island in a pond but would bury those canals and turn every square into a lawn.
import { area, boxOf, inside } from "./geo.mjs";

const crosses = ([a, b], [c, d], [e, f], [g, h]) => {
  const turn = (px, py, qx, qy, rx, ry) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return turn(a, b, c, d, e, f) * turn(a, b, c, d, g, h) < 0 && turn(e, f, g, h, a, b) * turn(e, f, g, h, c, d) < 0;
};
/** The outline of the water with its islands cut out: one ring that runs to each island along a line without width, around it, and back. What is left open is the bare ground of the map. */
export function cutOut(water, islands) {
  const way = Math.sign(area(water)), left = islands.map((r) => (Math.sign(area(r)) === -way ? r : r.toReversed()));
  let ring = water;
  while (left.length) {
    // The nearest island comes first, and a line never crosses a shore.
    const near = left.map((r) => Math.min(...closest(r, ring).map(([d]) => d))), n = near.indexOf(Math.min(...near)), isle = left[n], shores = [ring, ...left];
    const free = ([, i, j]) => !shores.some((r) => r.some((q, k) => crosses(ring[j], isle[i], q, r[(k + 1) % r.length])));
    const lines = closest(isle, ring).sort((a, b) => a[0] - b[0]), [, from, at] = lines.find(free) ?? lines[0];
    left.splice(n, 1);
    ring = [...ring.slice(0, at + 1), ...isle.slice(from), ...isle.slice(0, from + 1), ...ring.slice(at)];
  }
  return ring;
}
/** For each corner of one ring, the nearest corner of the other. */
const closest = (a, b) => a.map(([x, y], i) => { let far = Infinity, at = 0; for (let j = 0; j < b.length; j++) { const d = (b[j][0] - x) ** 2 + (b[j][1] - y) ** 2; if (d < far) { far = d; at = j; } } return [far, i, at]; });
/** The water of a lagoon as rings, from its outlines and its holes. A tiny islet stays water. */
export function lagoonWater(outlines, holes, least = 300) {
  return outlines.map((ring) => {
    const box = boxOf(ring);
    return cutOut(ring, holes.filter((r) => Math.abs(area(r)) > least && r.some(([x, y]) => x > box[0] && x < box[2] && y > box[1] && y < box[3] && inside([x, y], ring))));
  });
}
