import { bareGround } from "../bare.mjs";
import { METERS } from "../geo.mjs";
import { SPAIN, SPAIN_TOPS, spainOpenGround, spainRoofs } from "../spain.mjs";

/** Large sheds and a shopping center whose roofs are in both models of the bare ground, as tables 8 to 12 m high. Their corners, as [longitude, latitude], are the smallest rectangles around w129393901, w275376632, r11682576 and r5378038 of OpenStreetMap. */
export const SHEDS = [
  [[2.77429, 41.99117], [2.77648, 41.99126], [2.77639, 41.99246], [2.77421, 41.99238]],
  [[2.87207, 42.02955], [2.87504, 42.03036], [2.87453, 42.03139], [2.87157, 42.03059]],
  [[2.7807, 41.96568], [2.78366, 41.96619], [2.78322, 41.9676], [2.78027, 41.96709]],
  [[2.79038, 41.98565], [2.79629, 41.98666], [2.79554, 41.98909], [2.78963, 41.98808]],
];
/** Spots all over each shed, at most 25 m apart, so `bareGround` drops every height on its roof. */
const ROOFS = SHEDS.flatMap(([a, b, c, d]) => {
  const long = (p, q) => Math.ceil(Math.hypot((q[0] - p[0]) * Math.cos((p[1] * Math.PI) / 180), q[1] - p[1]) * METERS / 25), n = long(a, b), m = long(a, d);
  return Array.from({ length: (n + 1) * (m + 1) }, (_, i) => { const u = (i % (n + 1)) / n, v = Math.floor(i / (n + 1)) / m; return [...[0, 1].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v), 0]; });
});

/** How wide the steps of a long building on a hillside are, in meters. */
const STEP = 25;
const mean = (l) => l.reduce((s, v) => s + v, 0) / l.length;
const areaOf = (ring) => Math.abs(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0)) / 2;

/** Cuts an outline to a box of [west, south, east, north], as a list of outlines. A bent shape can fall into loose parts, which `clipBox` joins by a line there and back. That line would stand on the map as a wall without thickness. */
export function cutTo(ring, box) {
  let parts = [ring];
  for (const [axis, side, at] of [[0, -1, box[0]], [1, -1, box[1]], [0, 1, box[2]], [1, 1, box[3]]]) parts = parts.flatMap((r) => cutAt(r, axis, side, at));
  return parts;
}
/** The parts of an outline on one side of a line. What lies on the line itself counts as outside. */
function cutAt(ring, axis, side, at) {
  const ok = (p) => (p[axis] - at) * side < 0, first = ring.findIndex((p, i) => !ok(p) && ok(ring[(i + 1) % ring.length]));
  if (first < 0) return ok(ring[0]) ? [ring] : [];
  // Each chain comes in over the line, and goes out again
  const chains = [], cross = (a, b) => { const t = (at - a[axis]) / (b[axis] - a[axis]), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; p[axis] = at; return p; };
  for (let k = 0; k < ring.length; k++) {
    const a = ring[(first + k) % ring.length], b = ring[(first + k + 1) % ring.length];
    if (!ok(a) && ok(b)) chains.push([cross(a, b)]);
    if (ok(b)) chains.at(-1).push(b);
    if (ok(a) && !ok(b)) chains.at(-1).push(cross(a, b));
  }
  // Along the line, the shape lies between the first crossing and the second, the third and the fourth, and so on
  const other = 1 - axis, ends = chains.flatMap((c, i) => [{ i, p: c[0], come: true }, { i, p: c.at(-1) }]).sort((q, r) => q.p[other] - r.p[other]), next = [];
  for (let k = 0; k < ends.length; k += 2) { const [q, r] = [ends[k], ends[k + 1]]; if (q.come) next[r.i] = q.i; else next[q.i] = r.i; }
  const done = new Set(), parts = [];
  for (let i = 0; i < chains.length; i++) {
    const part = [];
    for (let j = i; !done.has(j); j = next[j]) { done.add(j); part.push(...chains[j]); }
    const clean = part.filter((p, k) => { const q = part[(k + 1) % part.length]; return p[0] !== q[0] || p[1] !== q[1]; });
    if (clean.length > 2) parts.push(clean);
  }
  return parts;
}

/** Cuts long buildings on a hillside into steps. The map draws whole rows of homes as one outline with one roof, up to 200 m long, and the hill came up to 9 m through it. Takes them out of `buildings` and returns their pieces, as `houses` in a place's file. Those with a name or a courtyard stay whole. */
export function downhill(buildings, ground) {
  const steps = [];
  for (let i = buildings.length - 1; i >= 0; i--) {
    const { type, tags = {}, geometry } = buildings[i], m = parseFloat(tags.height);
    if (type !== "way" || tags.name || !(m > 0) || !(geometry?.length > 4)) continue;
    const [{ lon, lat }] = geometry, kx = METERS * Math.cos((lat * Math.PI) / 180), ring = geometry.slice(0, -1).map((p) => [(p.lon - lon) * kx, (p.lat - lat) * METERS]);
    const [w, e, s, n] = [0, 1].flatMap((k) => [Math.min(...ring.map((p) => p[k])), Math.max(...ring.map((p) => p[k]))]);
    if (Math.max(e - w, n - s) < STEP * 2) continue;
    const up = ring.map(([x, y]) => ground(lat + y / METERS, lon + x / kx) ?? NaN);
    if (!(Math.max(...up) > mean(up) + m)) continue;
    const across = Math.ceil((e - w) / STEP), deep = Math.ceil((n - s) / STEP), a = (e - w) / across, b = (n - s) / deep;
    for (let k = 0; k < across * deep; k++) {
      const x = w + (k % across) * a, y = s + Math.floor(k / across) * b;
      for (const piece of cutTo(ring, [x, y, x + a, y + b])) if (areaOf(piece) > 15) steps.push({ ring: piece.map(([u, v]) => [lon + u / kx, lat + v / METERS]), m, main: true });
    }
    buildings.splice(i, 1);
  }
  return steps;
}

const roofs = async (buildings, box, more = {}) => {
  const got = await spainRoofs(buildings, box, more), steps = downhill(buildings, await spainOpenGround(box));
  more.say?.(`${steps.length} pieces stand for long buildings on hillsides.`);
  return { ...got, houses: [...got.houses, ...steps] };
};

// Girona's old town climbs from the Onyar to its walls and the hills of Les Gavarres. OpenStreetMap has nearly all its buildings, but few of their heights.
export default {
  box: [41.92, 2.74, 42.045, 2.91], roofs, source: SPAIN_TOPS, ground: spainOpenGround,
  groundSource: { ...SPAIN, name: "Instituto Geográfico Nacional, PNOA-LiDAR through Mapterhorn, and MDT05, CC BY 4.0 scne.es" },
  // Streets and stairs climb steeply in the old town, and the survey leaves dams under bridges.
  whole: true, calm: true, step: 16, hilly: true,
  settle: (up, across, half, center) => bareGround(up, across, half, center, ROOFS),
  // May 26, 2026 had no clouds, and everything was green. Two squares of WorldCover meet at 42 degrees north, inside the city.
  greenery: { day: "S2C_MSIL2A_20260526T103621_R008_T31TDG_20260526T155257", cover: ["ESA_WorldCover_10m_2021_v200_N39E000", "ESA_WorldCover_10m_2021_v200_N42E000"],
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
};
