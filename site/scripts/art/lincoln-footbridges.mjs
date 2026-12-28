// Four of Lincoln's footbridges as simple shapes, so that their paths hang in the air where they do in the city and don't cross a railway, a river or a main road on the ground.
// Usage, from the main folder: node site/scripts/art/lincoln-footbridges.mjs places/gb/lincoln [art|mayfield|westgate|hawthorn], and then npm run roads
// The lines follow OpenStreetMap, moved up to 3 m where the laser scan has them. Heights are in meters above the map's zero, which is 2 m below the sea.
import { put, stonework } from "./lincoln-kit.mjs";

const [where = "lincoln-footbridges.glb", only] = process.argv.slice(2), { cos, hypot, round, PI } = Math, STEEL = "metal #6d7478", RAIL = "metal #4a5054";
const SCAN = "Drawn in site/scripts/art/lincoln-footbridges.mjs as a simple shape. The line follows OpenStreetMap, and the height of the path is measured from the Environment Agency's laser scan. Railings, girders, posts and colors are estimated.";

/** One bridge: `line` is the middle of its path as [lat, lon, height], `deck` the first and the last corner of it that hang free, and `posts` lists where it is held up, as [corner, share of the way to the next, height of the ground]. The model's own zero is the road's height at `at`. */
async function draw(name, { id, title, line, width, deck: [first, last], posts = [], notes = SCAN }) {
  if (only && only !== name) return;
  const k = stonework(), { s } = k, at = line[first].slice(0, 2), zero = line[first][2], kx = 111320 * cos((at[0] * PI) / 180);
  const L = line.map(([lat, lon, h]) => [(lon - at[1]) * kx, (lat - at[0]) * 111320, h - zero]), half = width / 2;
  const box = (m, a, b, side, wide, low, high) => { // a bar along the path, `side` meters to its left, from `low` to `high` over it
    const l = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], p = (q, v, y) => [q[0] + n[0] * v, q[2] + y, -(q[1] + n[1] * v)], [v, w] = [side - wide / 2, side + wide / 2];
    s.quad(m, p(a, v, high), p(b, v, high), p(b, w, high), p(a, w, high)); s.quad(m, p(a, w, low), p(b, w, low), p(b, v, low), p(a, v, low));
    s.quad(m, p(a, v, low), p(b, v, low), p(b, v, high), p(a, v, high)); s.quad(m, p(b, w, low), p(a, w, low), p(a, w, high), p(b, w, high));
    s.quad(m, p(a, w, low), p(a, v, low), p(a, v, high), p(a, w, high)); s.quad(m, p(b, v, low), p(b, w, low), p(b, w, high), p(b, v, high));
  };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  for (let i = 0; i + 1 < L.length; i++) {
    const [a, b] = [L[i], L[i + 1]], n = Math.max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 2.2));
    for (const e of [-1, 1]) {
      const side = e * (half + 0.06); box(RAIL, a, b, side, 0.09, 1.08, 1.18); for (const y of [0.35, 0.72]) box(RAIL, a, b, side, 0.04, y, y + 0.05);
      for (let j = 0; j <= n; j++) box(RAIL, mix(a, b, Math.max(0, j / n - 0.02 / n)), mix(a, b, Math.min(1, j / n + 0.02 / n)), side, 0.07, -0.1, 1.1);
      box(STEEL, a, b, e * (half + 0.02), 0.18, i >= first && i < last ? -0.75 : -0.35, 0.06);
    }
  }
  for (const [i, t, ground] of posts) { const [a, b] = [L[i], L[i + 1]], c = mix(a, b, t), l = hypot(b[0] - a[0], b[1] - a[1]), step = 0.22 / l; for (const e of [-1, 1]) box(STEEL, mix(a, b, t - step), mix(a, b, t + step), e * (half - 0.3), 0.4, ground - zero - 1 - c[2], -0.3); box(STEEL, mix(a, b, t - step), mix(a, b, t + step), 0, width, -0.8, -0.35); }
  console.log(name, k.count());
  const along = line.map(([lat, lon, h]) => [round(lat * 1e6) / 1e6, round(lon * 1e6) / 1e6, h]), ends = [along[first], along[last]].map((q) => q.slice(0, 2));
  await put(k.save(), where.endsWith(".glb") ? where.replace(/(\.glb)$/, `-${name}$1`) : where, { building: id, id: `lincoln-${name}-bridge`, name: title, at, notes, road: { height: zero, width, ends, along } });
}

// Over the railway beside Brayford Pool, with steep steps at both ends. The steps are drawn as ramps, straight on from the bridge.
await draw("art", {
  id: "w836528671", title: "Art Bridge", width: 3, deck: [1, 3], posts: [[1, 0.06, 7.3], [1, 0.42, 7.2], [2, 0.5, 7.4]],
  line: [[53.228676, -0.548603, 7.3], [53.2285894, -0.5486702, 13], [53.2281149, -0.5490368, 13.2], [53.2279924, -0.5491323, 13], [53.227894, -0.549147, 7.2]],
});
// A short arch over the Witham from Sincil Street, with a few steps at each end. The scan has its middle at 9.5 m, but the map's own path evens out so short a hump, so the railings follow the path.
await draw("mayfield", {
  id: "w3713675", title: "Mayfield Bridge", width: 4, deck: [1, 5],
  line: [[53.228426, -0.538362, 7.2], [53.228414, -0.538367, 8.6], [53.2283985, -0.538374, 8.8], [53.22836, -0.53839, 9], [53.228332, -0.538403, 8.9], [53.2283124, -0.538413, 8.7], [53.228287, -0.538425, 8.6], [53.228272, -0.538432, 7.5]],
});
// Over the ditch in front of the castle's west gate
await draw("westgate", {
  id: "w706197488", title: "West Gate Bridge", width: 3, deck: [1, 4], notes: `${SCAN} OpenStreetMap says that cables hold it up. They are left out, because we found no open source for their shape.`,
  line: [[53.235612, -0.542629, 66.8], [53.2356084, -0.542591, 67.2], [53.2356, -0.542502, 68], [53.235592, -0.542417, 68.6], [53.235587, -0.542363, 68.9]],
});
// Over the Eastern Bypass. The scan is from the time when it was being built, so it has the two ends and not the middle.
await draw("hawthorn", {
  id: "w772550498", title: "Hawthorn Road", width: 3.5, deck: [1, 2], posts: [[1, 0.02, 33], [1, 0.98, 35]], notes: "Drawn in site/scripts/art/lincoln-footbridges.mjs as a simple shape. The line follows OpenStreetMap. The Environment Agency's laser scan shows the height of both ends, and the path between them is taken to be straight. Railings, girders, posts and colors are estimated.",
  line: [[53.244428, -0.492316, 33.2], [53.2443793, -0.4921812, 37], [53.2444194, -0.4913618, 37.4], [53.244446, -0.491195, 35.7]],
});
