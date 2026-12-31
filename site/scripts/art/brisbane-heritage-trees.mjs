// Run after rebuilding Brisbane, from the repository root:
//   node site/scripts/art/brisbane-heritage-trees.mjs
// An optional place directory lets the same planting be tried on a snapshot.
// Crown heights, tree positions and spacing are estimates from photos and
// the paths in OpenStreetMap. Heights are in metres, offsets in local axes.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { BANYAN, PALM, SPREADING, ROUND, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";

const place = process.argv[2] ?? "places/au/brisbane";
const p = project(JSON.parse(readFileSync(join(place, "place.json"))).center);
const file = join(place, "trees.bin"), data = readFileSync(file);
const before = new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
const { round, sin, cos, PI } = Math;
function plan(lat, lon, turn) {
  const [x, y] = p.exact({ lat, lon }), c = cos(turn * PI / 180), s = sin(turn * PI / 180);
  return (u, v) => [round(x + 2 * (u * c - v * s)), round(y + 2 * (u * s + v * c))];
}

// w140808872, from the western point at Elizabeth and Creek Streets.
// QHR 602440 describes two taller white figs and one banyan. All three
// use the map's shape for large figs, with buttresses and hanging roots.
const reserve = plan(-27.467768, 153.029519, 0);
const triangle = [[0, 0], [11, 12.9], [17.5, 18], [22, 20.7], [27.1, 18.9], [31, 15.9],
  [26.8, -5.2], [17.9, -18], [10.5, -9.1], [8.6, -7.5]].map(q => reserve(...q));
const trees = [];
function group(spot, shape, points) {
  for (const [u, v, high] of points) trees.push([...spot(u, v), withShape(round(high * 10), shape)]);
}
group(reserve, BANYAN, [[13.6, 5.35, 16.3], [18.55, -0.8, 15.4], [20.1, 10, 16.9]]);

// n13288247676, the named banyan in the City Botanic Gardens.
group(plan(-27.4763201, 153.0291499, 0), BANYAN, [[0, 0, 16.6]]);

// w23892791. Leave the two paths beside the cathedral and the link to
// the chapel open, with palms on the grass beyond the retaining wall.
const church = plan(-27.468664, 153.02894, -48.8);
group(church, PALM, [[-22.6, -22.8, 16.2], [-13.9, -22.8, 15.1], [-6.1, -22.6, 17.3],
  [2.5, -23.1, 16.3], [9.8, -22.7, 14.7], [20.9, -23, 17.5], [29.3, -23.1, 15.8],
  [3.8, -32.1, 14.3], [24.3, -32.6, 13.8], [31.8, 22.3, 16.2]]);
group(church, ROUND, [[-34.2, -9, 6.8], [-34.2, 10.1, 6.4]]);

// w683644800. The Queen Street steps, the service drive (u = 24)
// and the waterfront cycleway all run through the garden.
const house = plan(-27.465419, 153.031112, 41.5);
group(house, PALM, [[-10.85, 13, 12.4], [4.95, 14.8, 11.9], [-23.55, 8.21, 14.5],
  [18.7, 9.85, 14.7], [22.61, 5.88, 12], [23.7, -14.5, 14.2], [28.8, -9, 12.4],
  [36.2, -4.8, 15.4], [31.8, 12.6, 12.2]]);
group(house, SPREADING, [[-27.6, -7.2, 10.5], [31, 1.7, 13.7], [36.4, -9.2, 9.7],
  [29.7, 8.1, 9.1], [12.82, -15.09, 9.3]]);

// Reuse a slot on the same spot or in the same small bed. The final
// planting pass sorts all the trees by position before drawing the crowns.
// In the reserve the two generic trees give way to the three known ones.
const drawn = Array.from(before), used = new Set();
for (const [x, y, tree] of trees) {
  const fig = inside([x, y], triangle);
  let index = -1, best = Infinity;
  for (let i = 0; i < before.length; i += 3) {
    const dx = x - before[i], dy = y - before[i + 1], d = dx * dx + dy * dy;
    if (d >= best || used.has(i)) continue;
    // Search the whole reserve for a fig, 2 m elsewhere or up to 4 m
    // for an existing tree with the same shape and height.
    if (fig) {
      if (d > 32 ** 2 || !inside([before[i], before[i + 1]], triangle)) continue;
    } else if (d > (tree === before[i + 2] ? 8 : 4) ** 2) continue;
    best = d; index = i;
  }
  if (index === -1) drawn.push(x, y, tree);
  else {
    drawn[index] = x; drawn[index + 1] = y; drawn[index + 2] = tree;
    used.add(index);
  }
}
// One mapped tree falls in the traffic lane. Use the position so this
// still clears the lane if a rebuild changes the order of the trees.
const [east, north] = p.exact({ lat: -27.48521, lon: 153.0602039 });
for (let i = drawn.length - 3; i >= 0; i -= 3) {
  if ((drawn[i] - east) ** 2 + (drawn[i + 1] - north) ** 2 <= 4 ** 2) drawn.splice(i, 3);
}
const after = Int16Array.from(drawn);
const bytes = Buffer.from(after.buffer);
if (!bytes.equals(data)) writeFileSync(file, bytes);
const about = join(place, "place.json"), said = readFileSync(about, "utf8"), counted = said.replace(/("trees": ?)\d+/, `$1${after.length / 3}`);
if (counted !== said) writeFileSync(about, counted);
console.log(`Brisbane heritage trees: ${before.length / 3} to ${after.length / 3}, ${bytes.length - data.length} bytes added.`);
