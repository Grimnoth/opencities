// The awnings over the footpaths of Brisbane's old shopping streets, where OpenStreetMap says that a sidewalk is covered.
// From the repository root, after building Brisbane:
//   node site/scripts/art/brisbane-awnings.mjs [west-end stones-corner ...]
// The covered stretches and the shop fronts come from OpenStreetMap. The height, the depth, the colors and where one shop's awning ends are typical and not measured.
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { put, read, structure, terrain } from "./brisbane-southbank-kit.mjs";

const { abs, cos, floor, hypot, max, min, sin, PI } = Math;
// The shops of a neighborhood within so many meters of a corner. A model may reach 500 m.
const STREETS = [
  ["west-end", "West End", [-27.4804, 153.0119], 480],
  ["stones-corner", "Stones Corner", [-27.49905, 153.04487], 400],
  ["coorparoo", "Coorparoo", [-27.49422, 153.05942], 420],
  ["annerley", "Annerley", [-27.5106, 153.0322], 400],
  ["annerley-south", "Annerley South", [-27.51808, 153.02959], 400],
  ["moorooka", "Moorooka", [-27.53225, 153.02453], 400],
  ["albion", "Albion", [-27.42961, 153.04198], 350],
  ["lutwyche", "Lutwyche", [-27.42268, 153.03379], 350],
  ["clayfield", "Clayfield", [-27.41914, 153.05484], 350],
];
const FASCIA = ["paint #e9e4d6", "paint #ddd9cf", "paint #7f3a32", "paint #3f5a55", "paint #34424f", "paint #c9b48c", "paint #8d9490", "paint #f1efe8"];
const TOP = "metal #a9adab", UNDER = "paint #efece3";
const noise = (i) => { const f = sin(i * 12.9898 + 4.137) * 43758.5453; return f - floor(f); };

/** How far it is from a spot to the nearest wall in a direction, up to 7 m, and how high that building is. */
function wall(walls, [x, y], [dx, dy]) {
  let best = Infinity, height = 0;
  for (const [ax, ay, bx, by, high] of walls) {
    const ex = bx - ax, ey = by - ay, cross = dx * ey - dy * ex;
    if (abs(cross) < 1e-9) continue;
    const t = ((ax - x) * ey - (ay - y) * ex) / cross, u = ((ax - x) * dy - (ay - y) * dx) / cross;
    if (t > -0.6 && t < best && u >= 0 && u <= 1) [best, height] = [t, high];
  }
  return best < 7 ? { off: best, height } : null;
}

// How high the map draws each building, in meters. The smallest ones are joined into blocks there and aren't listed.
const high = new Map(read("scene").buildings.map(([id, h]) => [id, h / 2]));

async function street([key, name, at, reach]) {
  const east = 111320 * cos((at[0] * PI) / 180), flat = ({ lat, lon }) => [(lon - at[1]) * east, (lat - at[0]) * 111320];
  const box = [at[0] - reach / 111320, at[1] - reach / east, at[0] + reach / 111320, at[1] + reach / east];
  const [paths, houses] = readExtract(".cache/Brisbane.osm.pbf", [['way["footway"="sidewalk"]["covered"="yes"]'], ['way["building"]']], box);
  const covered = paths.filter((w) => !Number(w.tags.layer) && w.geometry.length > 1 && w.geometry.every((p) => hypot(...flat(p)) < reach)), ground = terrain(at);
  const walls = houses.flatMap((w) => w.geometry.slice(1).map((p, i) => [...flat(w.geometry[i]), ...flat(p), high.get("w" + w.id) ?? 3.6]));
  const roofs = [];
  for (const way of covered) {
    const line = way.geometry.map(flat);
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]], long = hypot(b[0] - a[0], b[1] - a[1]);
      if (long < 1.2) continue;
      const u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], n = [-u[1], u[0]], bays = max(1, Math.round(long / 7.5)), step = long / bays;
      for (let k = 0; k < bays; k++) {
        const spot = (d) => [a[0] + u[0] * d, a[1] + u[1] * d], ends = [k * step, (k + 1) * step], seed = way.id * 0.0001 + i * 7.3 + k;
        const gap = (side) => { const all = [0.15, 0.5, 0.85].map((t) => wall(walls, spot(ends[0] + step * t), [n[0] * side, n[1] * side])).filter((v) => v !== null); return all.length > 1 ? { off: max(...all.map((v) => v.off)), height: min(...all.map((v) => v.height)) } : null; };
        const left = gap(1), right = gap(-1), side = left === null ? (right === null ? 0 : -1) : right === null || left.off <= right.off ? 1 : -1, shop = side > 0 ? left : right;
        // From the shop front to a little short of the curb. Without a wall nearby, just over the path.
        const inner = side ? max(0.2, shop.off) : 1.5, outer = side ? min(2, max(1.1, 3.4 - inner)) : 1.5, turn = side || 1;
        const corner = (d, off) => { const p = spot(d); return [p[0] + n[0] * turn * off, p[1] + n[1] * turn * off]; };
        const foot = [corner(ends[0], inner), corner(ends[1], inner), corner(ends[1], -outer), corner(ends[0], -outer)];
        // An awning ends below the roof of a low shop.
        const height = side ? shop.height : 6, deep = 0.3 + 0.14 * noise(seed + 0.9), above = max(2.6, min(3.05 + 0.15 * floor(noise(seed) * 3), height - deep - 0.25));
        const low = max(...foot.map((p) => ground(...p))) + above;
        roofs.push({ foot, turn, low, rods: height > above + deep + 1.7, fascia: FASCIA[floor(noise(seed + 0.5) * FASCIA.length)], deep });
      }
    }
  }
  const draw = (far) => {
    const s = structure(), point = ([x, y], z) => [x, z, -y];
    for (const { foot, turn, low, fascia, deep, rods } of roofs) {
      const ring = turn > 0 ? [...foot].reverse() : foot, top = low + deep, up = ring.map((p) => point(p, top)), down = ring.map((p) => point(p, low));
      // Seen from above, the corners must run counterclockwise.
      s.quad(TOP, ...up); s.quad(UNDER, ...[...down].reverse());
      ring.forEach((_, i) => { const j = (i + 1) % 4; s.quad(fascia, down[i], down[j], up[j], up[i]); });
      if (!far && rods) {
        // Two rods hold each awning from the wall above it.
        const [wa, wb, cb, ca] = foot, lean = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        for (const t of [0.12, 0.88]) s.bar("metal #6f7472", point(lean(ca, cb, t), top), point(lean(wa, wb, t), top + 1.25), 0.05);
      }
    }
    return s;
  };
  const longest = covered.map((w) => [w.id, w.geometry.map(flat).reduce((t, p, i, l) => t + (i ? hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0)]).sort((a, b) => b[1] - a[1])[0][0];
  await put("brisbane-awnings", draw, { at, building: "w" + longest, id: `${key}-awnings`, name: `Shop awnings in ${name}`, land: true, open: true, hollow: true, terrainFit: true,
    notes: "OpenStreetMap says which stretches of sidewalk are covered and where the shops' walls are. The height, depth, colors and joints of the awnings are typical and not measured." });
  console.log(key, covered.length, "stretches", roofs.length, "awnings");
}
const only = process.argv.slice(2);
for (const s of STREETS) if (!only.length || only.includes(s[0])) await street(s);
