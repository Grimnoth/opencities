// Draws the landmarks of Metz as sections, from IGN's laser scan (LiDAR HD) and openly licensed photos: the cathedral, the Temple Neuf, the station and the Porte des Allemands. The Centre Pompidou-Metz is a plain block.
//   node site/scripts/art/metz.mjs
// Each building has a frame: a spot in France's own grid and the direction of `u` in degrees, clockwise from east. `v` runs to the left of `u`. Heights count from `floor`, in meters above the sea.
// Every length below was read from the scan. The script prints how far each finished shape is from it.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lambert93 } from "../../../packages/opencities/src/builder/france.mjs";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";

const PLACE = join(dirname(fileURLToPath(import.meta.url)), "../../../places/fr/metz"), OUT = join(PLACE, "buildings"), BY = "HackTechDev", { PI, cos, sin, atan2, min, max, round, sqrt, abs, hypot } = Math;
const SCAN = "https://www.data.gouv.fr/datasets/mns-lidar-hd", photo = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(" ", "_"))}`;
const JAUMONT = "#b89a66", PALE = "#c6ab79", WORN = "#a48a5e", OCHER = JAUMONT, DARK = "#3a3b40", SLATE = "#5b6069", COPPER = "#7f9c88", TILE = "#54705b", BUFF = "#b8a27d", GRAY = "#94866d", DRESSED = "#b3a283", CHALK = "#b5a88f", DOOR = "#6b3a34", BOTH = [-1, 1];
const NOTE = "Heights, roofs and outlines were measured in IGN's laser scan. Windows, doors and wall colors are estimated from photos.";

async function scan(model, [x, y], r) {
  const n = r * 4, b = Buffer.from(await (await fetch(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: `IGNF_LIDAR-HD_${model}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93`, STYLES: "", CRS: "EPSG:2154", BBOX: [x - r, y - r, x + r, y + r].join(), WIDTH: n, HEIGHT: n, FORMAT: "image/x-bil;bits=32" })}`)).arrayBuffer());
  if (b.length !== n * n * 4) throw new Error("The heights came back in another form.");
  return ([e, s]) => { const i = Math.floor((e - x + r) * 2), j = Math.floor((y + r - s) * 2); return i < 0 || j < 0 || i >= n || j >= n ? NaN : b.readFloatLE((j * n + i) * 4); };
}
const inside = ([x, y], ring) => { let yes = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) yes = !yes; } return yes; };
const areaOf = (ring) => abs(ring.reduce((t, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return t + x * b - a * y; }, 0)) / 2;
/** The part of a convex ring where `side` of a corner is at least 0. */
const cut = (ring, side) => ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], a = side(p), b = side(q), out = a >= 0 ? [p] : []; if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } return out; });

/** A building being drawn. `spot` is near it as [latitude, longitude], and `start` is where its frame begins on the survey's grid. */
function drawing(spot, start, turn) {
  const a = (turn * PI) / 180, c = cos(a), s = sin(a), parts = [], STEP = 1e-4, at = lambert93(...spot), n = lambert93(spot[0] + STEP, spot[1]), e = lambert93(spot[0], spot[1] + STEP);
  const grid = ([u, v]) => [start[0] + u * c + v * s, start[1] - u * s + v * c], frame = ([x, y]) => { const p = x - start[0], q = y - start[1]; return [p * c - q * s, p * s + q * c]; };
  const nx = [(n[0] - at[0]) / STEP, (n[1] - at[1]) / STEP], ex = [(e[0] - at[0]) / STEP, (e[1] - at[1]) / STEP], det = ex[0] * nx[1] - ex[1] * nx[0], lean = (atan2(...nx) * 180) / PI;
  const earth = ([x, y]) => { const p = x - at[0], q = y - at[1]; return [+(spot[0] + (ex[0] * q - ex[1] * p) / det).toFixed(7), +(spot[1] + (p * nx[1] - q * nx[0]) / det).toFixed(7)]; };
  const d = {
    parts, grid, frame, earth, start, /** Set to [axis, from, to] to draw only what lies between them, for a house that ends in the middle of a roof. */ only: null,
    add(ring, top, { base = 0, wall = OCHER, roof = SLATE, windows = "none" } = {}, down, eave) {
      const far = down && ((r) => r[0] * down[0] + r[1] * down[1]), all = down && ring.map(far), high = (r) => top - ((top - eave) * (far(r) - min(...all))) / (max(...all) - min(...all));
      if (d.only) { const [k, lo, hi] = d.only; ring = cut(cut(ring, (p) => p[k] - lo), (p) => hi - p[k]); }
      if (ring.length < 3 || areaOf(ring) < 0.05) return;
      const part = { ring, base, top, wall, roof, windows }; if (down) { const h = ring.map(high); Object.assign(part, { down, top: max(...h), eave: min(...h) }); if (part.top - part.eave < 0.05) { delete part.down; delete part.eave; } }
      if (part.top > base) parts.push(part);
    },
    box(u0, u1, v0, v1, top, how) { d.add([[min(u0, u1), min(v0, v1)], [max(u0, u1), min(v0, v1)], [max(u0, u1), max(v0, v1)], [min(u0, u1), max(v0, v1)]], top, how); },
    slope(ring, down, eave, top, how) { d.add(ring, top, how, down, eave); },
    /** A roof with its ridge along u, `r0` and `r1` meters away from either end. 0 makes a gable. */
    hip(u0, u1, v0, v1, eave, top, r0, r1, how = {}, mid = (v0 + v1) / 2) {
      d.slope([[u0, v0], [u1, v0], [u1 - r1, mid], [u0 + r0, mid]], [0, -1], eave, top, how); d.slope([[u0 + r0, mid], [u1 - r1, mid], [u1, v1], [u0, v1]], [0, 1], eave, top, how);
      if (r0) d.slope([[u0, v0], [u0 + r0, mid], [u0, v1]], [-1, 0], eave, top, how); if (r1) d.slope([[u1, v0], [u1, v1], [u1 - r1, mid]], [1, 0], eave, top, how);
    },
    /** The same with its ridge along v. */
    ridge(u0, u1, v0, v1, eave, top, r0, r1, how = {}, mid = (u0 + u1) / 2) {
      d.slope([[u0, v0], [mid, v0 + r0], [mid, v1 - r1], [u0, v1]], [-1, 0], eave, top, how); d.slope([[mid, v0 + r0], [u1, v0], [u1, v1], [mid, v1 - r1]], [1, 0], eave, top, how);
      if (r0) d.slope([[u0, v0], [u1, v0], [mid, v0 + r0]], [0, -1], eave, top, how); if (r1) d.slope([[u0, v1], [mid, v1 - r1], [u1, v1]], [0, 1], eave, top, how);
    },
    /** The steep lower half of a mansard, with a flat top. */
    mansard(u0, u1, v0, v1, z0, z1, run, how) {
      const h = { ...how, base: z0 - 0.2, wall: how.roof, windows: "none" }, [a0, a1, b0, b1] = [u0 + run, u1 - run, v0 + run, v1 - run];
      d.slope([[u0, v0], [u1, v0], [a1, b0], [a0, b0]], [0, -1], z0, z1, h); d.slope([[a0, b1], [a1, b1], [u1, v1], [u0, v1]], [0, 1], z0, z1, h); d.slope([[u0, v0], [a0, b0], [a0, b1], [u0, v1]], [-1, 0], z0, z1, h); d.slope([[a1, b0], [u1, v0], [u1, v1], [a1, b1]], [1, 0], z0, z1, h);
      d.box(a0, a1, b0, b1, z1, { ...h, roof: how.deck ?? how.roof });
    },
    circle: (u, v, r, sides = 24, from = 0, till = 360) => Array.from({ length: sides + (till - from < 360 ? 1 : 0) }, (_, i) => { const q = ((from + ((till - from) * i) / sides) * PI) / 180; return [u + r * cos(q), v + r * sin(q)]; }),
    /** A pointed roof on a ring, such as a spire. */
    spire(ring, eave, top, how) { d.add(ring, top, how); if (parts.at(-1)?.ring === ring) parts.at(-1).cone = top - eave; },
    /** Something flat on a wall: a window, a door or a stone. `side` is the wall, such as ["v", -8.3, -1] for the one at v = -8.3 that looks toward smaller v. An arch adds two narrower steps. */
    pane([axis, where, out], mid, w, z0, z1, { color = DARK, arch = false, thick = 0.1 } = {}) {
      const put = (half, a, b) => { const p = where - out * 0.3, q = where + out * thick, how = { base: a, wall: color, roof: color }; axis === "v" ? d.box(mid - half, mid + half, p, q, b, how) : d.box(p, q, mid - half, mid + half, b, how); };
      put(w / 2, z0, z1); if (arch) { put(w * 0.42, z1, z1 + w * 0.22); put(w * 0.27, z1 + w * 0.22, z1 + w * 0.4); }
    },
    /** A round clock as a stack of slices, because sections have upright walls. */
    clock(wall, mid, r, z) { const n = 4, h = r / (n + 0.5); for (let i = -n; i <= n; i++) d.pane(wall, mid, 2 * sqrt(max(0, r ** 2 - (i * h) ** 2)), z + (i - 0.5) * h, z + (i + 0.5) * h, { color: "#ecebe4", thick: 0.14 }); d.pane(wall, mid, 0.12, z, z + r * 0.75, { thick: 0.2 }); d.pane(wall, mid + r * 0.25, r * 0.5, z - 0.06, z + 0.06, { thick: 0.2 }); },
  };
  d.finish = (floor, ground) => {
    // The viewer counts from the average ground under all corners.
    const spots = parts.flatMap((p) => p.ring.map((q) => ground(grid(q)))).filter(Number.isFinite), zero = spots.reduce((t, h) => t + h, 0) / spots.length, up = (h) => round((h + floor - zero) * 100) / 100;
    return parts.map((p) => {
      const lowest = p.base > 0 ? { base: max(0, up(p.base)) } : {}, one = { outline: p.ring.map((q) => earth(grid(q))), ...lowest, top: up(p.top), wall: p.wall, roofColor: p.roof, windows: p.windows };
      if (p.down) { const [x0, y0] = grid([0, 0]), [x1, y1] = grid(p.down); Object.assign(one, { roof: "slope", roofHeight: round((p.top - p.eave) * 100) / 100, slopeToward: round((atan2(x1 - x0, y1 - y0) * 180) / PI - lean + 720) % 360 }); }
      if (p.cone) Object.assign(one, { roof: "pointed", roofHeight: round(p.cone * 100) / 100 });
      return one;
    });
  };
  /** The highest point of the drawing over a spot, above its floor. */
  d.over = (p) => parts.reduce((h, q) => { if (q.cone || !inside(p, q.ring)) return h; if (!q.down) return max(h, q.top); const far = (r) => r[0] * q.down[0] + r[1] * q.down[1], all = q.ring.map(far), a = min(...all), b = max(...all); return max(h, q.top - ((q.top - q.eave) * (far(p) - a)) / (b - a)); }, 0);
  return d;
}

const done = [], scene = JSON.parse(readFileSync(join(PLACE, "scene.json"), "utf8")), { center } = JSON.parse(readFileSync(join(PLACE, "place.json"), "utf8"));
/** The largest outline of a building on the map, on the survey's grid. scene.json counts half meters east and north of the center. */
const outlineOf = (id) => {
  const kx = METERS * cos((center[0] * PI) / 180), rings = [...scene.buildings.filter((b) => b[0] === id).map((b) => b.slice(2)), ...scene.parts.filter((p) => p[9] === id).map((p) => p.slice(10))].map((row) => { const ring = []; for (let i = 0; i + 1 < row.length; i += 2) if (typeof row[i] === "number") ring.push(lambert93(center[0] + row[i + 1] / 2 / METERS, center[1] + row[i] / 2 / kx)); return ring; });
  if (!rings.length) throw new Error(`${id} isn't on the map.`);
  return rings.sort((a, b) => areaOf(b) - areaOf(a))[0];
};
/** A thin upright slab on the line from p to q, a little proud of it on both sides, for a window or a parapet. */
const slab = (d, p, q, thick, top, how) => { const l = hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [(-(q[1] - p[1]) / l) * thick, ((q[0] - p[0]) / l) * thick]; d.add([[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], top, how); };
/** A pointed window on any wall, in three steps. */
const lancet = (d, p, q, z0, z1, color = DARK) => { const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], w = hypot(q[0] - p[0], q[1] - p[1]), how = (base) => ({ base, wall: color, roof: color }); slab(d, p, q, 0.14, z1, how(z0)); slab(d, at(0.12), at(0.88), 0.14, z1 + w * 0.35, how(z1)); slab(d, at(0.3), at(0.7), 0.14, z1 + w * 0.65, how(z1 + w * 0.35)); };
const square = (u, v, r) => [[u - r, v - r], [u + r, v - r], [u + r, v + r], [u - r, v + r]];
const pinnacle = (d, u, v, r, z0, z1, wall) => d.spire(square(u, v, r), z0, z1, { base: z0 - 0.1, wall, roof: wall });

{ // The cathedral. u runs from the west porch to the choir, and Place d'Armes is on the side of smaller v.
  const d = drawing([49.1202, 6.1756], [931755.2, 6895803.85], -51.75), stone = { wall: JAUMONT, roof: COPPER }, plain = { wall: WORN, roof: "#9b9484" }, trim = { wall: PALE, roof: PALE };
  const ring = outlineOf("w32694789").map(d.frame), E = 43.5, TOP = 58.2;
  // The aisles, the porch and the ring of chapels, with a pointed window between each pair of buttresses.
  d.add(cut(ring, ([u]) => 0 - u), 15.4, plain); d.add(cut(cut(ring, ([u]) => u), ([u]) => 49 - u), 15.4, plain); d.add(cut(ring, ([u]) => u - 49), 17.8, plain);
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = hypot(q[0] - p[0], q[1] - p[1]), mid = (p[0] + q[0]) / 2; if (l < 2.6 || (abs(p[0] - q[0]) < 2 && mid > 25 && mid < 56)) return; const n = max(1, round(l / 6)); for (let k = 0; k < n; k++) { const w = min(4.4, (l / n) * 0.66) / l / 2, m = (k + 0.5) / n, at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; lancet(d, at(m - w), at(m + w), 4.5, 11); } });
  // The nave and choir under copper, 58 m up, the transept as high, and the choir's end.
  d.box(-43, 62, -8.3, 8.3, E, stone); d.box(31, 49, -25.3, 24.4, E, stone);
  d.hip(-43, 49, -8.3, 8.3, E, TOP, 2, 9, { ...stone, base: E - 0.2 }, 0); d.hip(31, 61.5, -8.3, 8.3, E, TOP, 9, 0, { ...stone, base: E - 0.2 }, 0); d.ridge(31, 49, -25, 24, E, TOP, 0, 0, { ...stone, base: E - 0.2 }, 40);
  const apse = [[61.5, -8.3], [66.2, -5.6], [68.8, 0], [66.2, 5.6], [61.5, 8.3]]; d.add(apse, E, stone);
  for (let i = 0; i < 4; i++) { const [p, q] = [apse[i], apse[i + 1]], m = [(p[0] + q[0]) / 2 - 61.5, (p[1] + q[1]) / 2], l = hypot(...m); d.slope([p, q, [61.5, 0]], [m[0] / l, m[1] / l], E, TOP, { ...stone, base: E - 0.2 }); lancet(d, [p[0] + (q[0] - p[0]) * 0.2, p[1] + (q[1] - p[1]) * 0.2], [p[0] + (q[0] - p[0]) * 0.8, p[1] + (q[1] - p[1]) * 0.8], 20, 36.5); }
  // The tall windows: this is one of the most glazed churches there are.
  for (const s of BOTH) {
    for (const [a, b] of [[-43, -32.2], [-32.2, -23.5], [-5.5, 3], [3, 12.7], [12.7, 22], [22, 31], [49, 57], [57, 62]]) { const m = (a + b) / 2, w = (b - a) * 0.36; lancet(d, [m - w, s * 8.3], [m + w, s * 8.3], 18.5, 36.5); d.pane(["v", s * 8.3, s], m, 0.35, 18.5, 40, { color: PALE, thick: 0.2 }); }
    // Flying buttresses, each from a pier with a pinnacle.
    for (const u of [-32.2, -23.5, 3, 12.7, 22, 57]) { d.box(u - 0.9, u + 0.9, s * 15, s * 18.2, 39.5, { ...plain, roof: WORN }); pinnacle(d, u, s * 17.1, 0.8, 39.5, 45.5, PALE); const r = [[u - 0.45, min(s * 8.2, s * 15.2)], [u + 0.45, min(s * 8.2, s * 15.2)], [u + 0.45, max(s * 8.2, s * 15.2)], [u - 0.45, max(s * 8.2, s * 15.2)]]; d.slope(r, [0, s], 37.5, 44, { base: 36, wall: PALE, roof: PALE }); d.slope(r, [0, s], 23.5, 29, { base: 22.5, wall: WORN, roof: WORN }); }
    // The parapet with its small pinnacles along the eaves.
    d.box(-43, 31, s * 8.1, s * 8.6, E + 1.1, { ...trim, base: E - 0.7 }); d.box(49, 61.5, s * 8.1, s * 8.6, E + 1.1, { ...trim, base: E - 0.7 });
    for (const u of [-43, -37.5, -27.8, -1.2, 7.9, 17.4, 26.5, 53]) pinnacle(d, u, s * 8.4, 0.4, E + 1, E + 4.2, PALE);
  }
  for (const [u, v] of [[64, 13.5], [64, -13.5], [67, -17], [67, 17]]) { d.add(square(u, v, 0.9), 39, { ...plain, roof: WORN }); pinnacle(d, u, v, 0.8, 39, 44, PALE); }
  // The transept's two great windows, under gables with turrets.
  for (const [s, v] of [[-1, -25.3], [1, 24.4]]) {
    const w = ["v", v, s]; d.pane(w, 40, 12.4, 12, 32, { arch: true, thick: 0.3 }); for (let i = -3; i <= 3; i++) d.pane(w, 40 + i * 1.75, 0.3, 12, 33.5 - abs(i) * 0.4, { color: PALE, thick: 0.45 }); d.pane(w, 40, 12.6, 21.7, 22.3, { color: PALE, thick: 0.45 });
    for (let i = 0; i < 7; i++) { const h = 9 - i * 1.29; d.box(40 - h, 40 + h, v, v + s * 0.7, E + 1.6 + (i + 1) * 2.05, { ...trim, base: E + i * 2.05 - 0.2, wall: JAUMONT }); } pinnacle(d, 40, v + s * 0.3, 0.5, 59.5, 64.5, PALE);
    for (const u of [31.6, 48.4]) pinnacle(d, u, v, 1, E, 53, PALE);
  }
  for (const [u0, u1, v0, v1, h] of [[23.8, 28.6, -26.6, -22.3, 34.5], [27.9, 31.4, -30, -26, 35.5], [47.6, 51.3, -30.2, -25.4, 36.8], [51, 54.6, -26, -22.2, 36.3], [30.2, 32.2, 24.4, 28.6, 33], [48, 50.2, 24.4, 28.4, 33], [57.8, 61, -20.4, -16.8, 41]]) { d.box(u0, u1, v0, v1, h, plain); d.box(u0 - 0.15, u1 + 0.15, v0 - 0.15, v1 + 0.15, h + 0.9, { ...trim, base: h - 0.3 }); pinnacle(d, (u0 + u1) / 2, (v0 + v1) / 2, min(u1 - u0, v1 - v0) / 3, h + 0.8, h + 6, PALE); }
  // The west front: a rose of 11 m over the porch.
  { const w = ["u", -43, -1]; for (let i = -5; i <= 5; i++) d.pane(w, 0, 2 * sqrt(max(0, 5.6 ** 2 - (i * 1.02) ** 2)), 31.5 + (i - 0.5) * 1.02, 31.5 + (i + 0.5) * 1.02, { thick: 0.25 }); for (let i = -3; i <= 3; i++) d.pane(w, i * 1.6, 1.1, 18.5, 24.6, { arch: true, thick: 0.25 }); d.pane(w, 0, 0.35, 25.9, 37.1, { color: PALE, thick: 0.4 }); d.pane(w, 0, 11.2, 31.3, 31.7, { color: PALE, thick: 0.4 });
    for (const v of [-7.9, 7.9]) { d.box(-44.6, -42.4, v - 1.2, v + 1.2, 46, plain); pinnacle(d, -43.5, v, 1, 46, 54, PALE); } for (let i = 0; i < 6; i++) { const h = 7 - i * 1.17; d.box(-43.4, -42.6, -h, h, E + 1.2 + (i + 1) * 1.5, { ...trim, wall: JAUMONT, base: E + i * 1.5 - 0.2 }); }
    d.box(-51.6, -43, -7.8, 7.8, 16, plain); const p = ["u", -51.6, -1]; d.pane(p, 0, 6.4, 0, 9.5, { arch: true, color: "#4d4336", thick: 0.3 }); d.pane(p, 0, 4.2, 0, 5.4, { color: DOOR, thick: 0.4 }); for (let i = 0; i < 6; i++) { const h = 4.6 - i * 0.76; d.box(-52, -51.4, -h, h, 14 + (i + 1) * 1.25, { ...trim, base: 13.8 + i * 1.25 }); } for (const v of [-6.4, 6.4]) pinnacle(d, -51.2, v, 0.7, 16, 24, PALE); }
  // The two chapels on Place d'Armes, with their own copper roofs, and the Virgin's portal beside them.
  for (const [u0, u1, v1, eave, top] of [[-32.4, -21.8, -25.8, 22, 29.4], [-7.2, 2.6, -28.3, 17.8, 24.8]]) {
    const m = (u0 + u1) / 2, k = v1 + 3.6, end = [[u0, k], [u0 + 3, v1], [u1 - 3, v1], [u1, k]], how = { wall: JAUMONT, roof: COPPER }; d.add([[u1, -9], [u0, -9], ...end], eave, how);
    d.ridge(u0, u1, k, -9, eave, top, 0, 0, { ...how, base: eave - 0.2 }, m); for (let i = 0; i < 3; i++) { const [p, q] = [end[i], end[i + 1]], n = [(p[0] + q[0]) / 2 - m, (p[1] + q[1]) / 2 - k], l = hypot(...n) || 1; d.slope([p, q, [m, k]], [n[0] / l, n[1] / l], eave, top, { ...how, base: eave - 0.2 }); const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; lancet(d, at(0.2), at(0.8), 4, eave - 5.2); }
    for (const [u, s] of [[u0, -1], [u1, 1]]) for (let v = k + 2.6; v < -17; v += 4.6) d.pane(["u", u, s], v, 3, 4, eave - 5, { arch: true }); for (const [u, v] of end) pinnacle(d, u, v, 0.55, eave, eave + 5, PALE);
  }
  d.box(-41.4, -33.2, -19.2, -8.5, 13.6, plain); d.ridge(-41, -33.4, -19.2, -8.5, 13.6, 18.4, 0, 0, { ...stone, base: 13.4 }); d.pane(["v", -19.2, -1], -37.3, 4.4, 0, 6.5, { arch: true, color: "#4d4336", thick: 0.35 }); d.pane(["v", -19.2, -1], -37.3, 2.8, 0, 3.8, { color: DOOR, thick: 0.45 });
  // The sacristy's low range along the nave.
  d.box(3.6, 23, -23.6, -16.8, 4.4, { ...plain, roof: "#8d8a83" });
  // The two towers. The bell tower of La Mutte, toward the square, carries an open spire. The chapter's tower has none.
  for (const [v, mutte] of [[-11.9, true], [11.7, false]]) {
    const u = -11.5, r = 5.1; d.box(u - r, u + r, v - r, v + r, 61.3, { wall: JAUMONT, roof: "#9b9484" });
    for (const a of BOTH) for (const b of BOTH) { const x = u + a * 4.7, y = v + b * 4.7; d.add(square(x, y, 1.15), 61.8, { wall: WORN, roof: WORN }); d.add(square(x, y, 0.95), 65.5, { ...trim, base: 61.7 }); pinnacle(d, x, y, 0.95, 65.5, mutte ? 71.5 : 70, PALE); }
    for (const [axis, at, s, mid] of [["v", v - r, -1, u], ["v", v + r, 1, u], ["u", u - r, -1, v], ["u", u + r, 1, v]]) { const w = [axis, at, s]; for (const o of [-1.6, 1.6]) { d.pane(w, mid + o, 2, 46.5, 56, { arch: true, thick: 0.25 }); if (axis === "u" || (s > 0) !== mutte) d.pane(w, mid + o, 1.9, 21, 38, { arch: true, thick: 0.25 }); } for (const z of [18, 43, 60.3]) d.pane(w, mid, 2 * r + 0.3, z, z + 0.7, { color: PALE, thick: 0.3 }); for (const o of [-2.4, 0, 2.4]) pinnacle(d, axis === "u" ? at : mid + o, axis === "u" ? mid + o : at, 0.35, 61.9, o ? 64 : 65.8, PALE); }
    if (mutte) { d.add(d.circle(u, v, 3, 8), 69, { ...trim, base: 61.2 }); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4, p = [u + 2.95 * cos(a - 0.22), v + 2.95 * sin(a - 0.22)], q = [u + 2.95 * cos(a + 0.22), v + 2.95 * sin(a + 0.22)]; lancet(d, p, q, 62.5, 66.5); pinnacle(d, u + 2.9 * cos((i * PI) / 4), v + 2.9 * sin((i * PI) / 4), 0.35, 69, 73, PALE); } d.add(d.circle(u, v, 2.1, 8), 76, { ...trim, base: 69 }); d.spire(d.circle(u, v, 2, 8), 76, 87, { base: 75.9, wall: PALE, roof: PALE }); }
  }
  done.push(["w32694789", "Cathédrale Saint-Étienne", d, 177.8, ["Metz.Cathédrale côté est.jpg", "Metz-Kathedrale-04-2013-gje.jpg", "Metz (Moselle) - Place d'Armes (40261075763).jpg", "Metz (Moselle) - Cathédrale Saint-Étienne - Façade occidentale (32345112937).jpg"], `${NOTE} The scan sees the flying buttresses only in part, so their curve and the open stonework of the spire are simplified. The statues, the figures of the portals and the pictures in the windows are left out.`]);
}

{ // The Temple Neuf, a Rhenish Romanesque church of 1904 on the point of the island. u runs from the choir to the two front towers.
  const d = drawing([49.12066, 6.17197], [931500.47, 6895856.92], -38.75), stone = { wall: GRAY, roof: SLATE }, trim = { wall: DRESSED, roof: DRESSED }, ring = outlineOf("w33204323").map(d.frame), C = -6.3;
  // The low ambulatory with its chapels, from the map's own outline.
  d.add(cut(ring, ([u]) => -16 - u), 6.2, stone); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = hypot(q[0] - p[0], q[1] - p[1]); if (l < 3 || max(p[0], q[0]) > -17) return; const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (const t of l > 6 ? [0.25, 0.5, 0.75] : [0.32, 0.68]) slab(d, at(t - 0.6 / l), at(t + 0.6 / l), 0.12, 4.6, { base: 2.2, wall: DARK, roof: DARK }); });
  // Nave, aisles, transept and choir.
  d.box(0, 18, -7, 7, 19.6, stone); d.hip(0, 18, -7, 7, 19.6, 27.1, 0, 0, { ...stone, base: 19.4 }, 0); for (const s of BOTH) { d.slope([[0, min(s * 6.9, s * 9.2)], [14, min(s * 6.9, s * 9.2)], [14, max(s * 6.9, s * 9.2)], [0, max(s * 6.9, s * 9.2)]], [0, s], 12, 15, stone); for (const u of [2.8, 6.8, 10.8]) { d.pane(["v", s * 7, s], u, 1.3, 15.8, 17.8, { arch: true }); d.pane(["v", s * 9.2, s], u, 1.5, 4.5, 8.4, { arch: true }); } }
  d.box(-12.9, 0.2, -13.4, 13.4, 19.6, stone); d.ridge(-12.9, 0.2, -13.4, 13.4, 19.6, 27, 0, 0, { ...stone, base: 19.4 }, C); d.box(-18.6, -12.8, -6, 6, 19.8, stone); d.hip(-18.6, -12.8, -6, 6, 19.8, 27.1, 0, 0, { ...stone, base: 19.6 }, 0);
  for (const s of BOTH) { const w = ["v", s * 13.4, s]; for (const o of [-3.4, 0, 3.4]) d.pane(w, C + o, 1.7, 6, o ? 11.5 : 13, { arch: true }); d.pane(w, C, 13.2, 19.3, 19.7, { color: DRESSED }); for (const o of [-1.2, 1.2]) d.pane(w, C + o, 1, 20.8, 22.4, { arch: true }); }
  // The apse, with a gallery of small arches under its half cone.
  { const half = (r) => d.circle(-18.5, 0, r, 10, 90, 270); d.add(half(5.4), 16.4, stone); d.add(half(5.55), 16.6, { ...trim, base: 15.9 }); d.add(half(5.55), 12.6, { ...trim, base: 12.1 }); const e = half(5.45); for (let i = 0; i < 10; i++) { const [p, q] = [e[i], e[i + 1]], at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], m = [(p[0] + q[0]) / 2 + 18.5, (p[1] + q[1]) / 2], l = hypot(...m); slab(d, at(0.15), at(0.85), 0.12, 15.2, { base: 13.3, wall: "#6d4a3e", roof: DARK }); if (i % 3 === 1) slab(d, at(0.05), at(0.95), 0.12, 11, { base: 7.4, wall: DARK, roof: DARK }); d.slope([p, q, [-18.5, 0]], [m[0] / l, m[1] / l], 16.4, 21.4, { ...stone, base: 16.2 }); } }
  // The turrets in the corners of the choir.
  for (const [u, v] of [[-14.5, 7.7], [-14.2, -7.9]]) { d.add(d.circle(u, v, 1.7, 8), 24, stone); d.add(d.circle(u, v, 1.85, 8), 24.3, { ...trim, base: 23.8 }); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4; slab(d, [u + 1.62 * cos(a - 0.2), v + 1.62 * sin(a - 0.2)], [u + 1.62 * cos(a + 0.2), v + 1.62 * sin(a + 0.2)], 0.12, 23.2, { base: 21.2, wall: DARK, roof: DARK }); } d.spire(d.circle(u, v, 1.8, 8), 24.3, 32.4, { base: 24.2, wall: SLATE, roof: SLATE }); }
  // The great octagon over the crossing. Its spire is the highest point.
  { const r = 7.4, a0 = 22.5, o = (q) => d.circle(C, 0, q, 8, a0, a0 + 360).slice(0, 8), e = o(r); d.add(o(r), 32, stone); d.add(o(r + 0.25), 32.4, { ...trim, base: 31.5 }); d.add(o(r + 0.2), 27.6, { ...trim, base: 27.1 }); for (let i = 0; i < 8; i++) { const p = e[i], q = e[(i + 1) % 8], at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (const t of [0.22, 0.42, 0.58, 0.78]) slab(d, at(t - 0.075), at(t + 0.075), 0.14, 30.6, { base: 28.3, wall: DARK, roof: DARK }); } d.spire(o(r + 0.2), 32.4, 59.4, { base: 32.3, wall: SLATE, roof: SLATE }); }
  // The two front towers, each with four gables under a roof of four rhombs.
  for (const v of [7.7, -7.7]) {
    const u = 16.5, r = 2.95, z0 = 27.6, z2 = 37.6; d.box(u - r, u + r, v - r, v + r, z0, stone); for (const z of [11.5, 19.6, 27.2]) d.box(u - r - 0.15, u + r + 0.15, v - r - 0.15, v + r + 0.15, z + 0.45, { ...trim, base: z });
    for (const a of BOTH) for (const b of BOTH) d.slope(a * b > 0 ? [[u, v], [u + a * r, v], [u + a * r, v + b * r], [u, v + b * r]] : [[u, v], [u, v + b * r], [u + a * r, v + b * r], [u + a * r, v]], [a * 0.7071, b * 0.7071], z0, z2, { ...stone, base: z0 - 0.1 });
    for (const w of [["u", u + r, 1], ["u", u - r, -1], ["v", v + r, 1], ["v", v - r, -1]]) { const mid = w[0] === "u" ? v : u; for (const o of [-0.75, 0.75]) d.pane(w, mid + o, 1, 23.8, 26, { arch: true }); for (const o of [-1.6, 0, 1.6]) d.pane(w, mid + o, 0.6, 20.8, 22.6, { arch: true }); d.pane(w, mid, 0.8, 28.6, 29.8, { arch: true }); d.pane(w, mid, 0.9, 14.6, 16, { arch: true }); if (w[2] > 0 || w[0] === "v") for (const o of [-1.5, 0, 1.5]) d.pane(w, mid + o, 1, 7, 9.6, { arch: true }); }
  }
  // The front between them: a gable, a rose and the porch.
  { const w = ["u", 18, 1]; for (let i = -3; i <= 3; i++) { d.pane(w, 0, 2 * sqrt(max(0, 2.3 ** 2 - (i * 0.64) ** 2)), 14.7 + (i - 0.5) * 0.64, 14.7 + (i + 0.5) * 0.64, { color: DRESSED }); d.pane(w, 0, 2 * sqrt(max(0, 1.75 ** 2 - (i * 0.5) ** 2)), 14.7 + (i - 0.5) * 0.5, 14.7 + (i + 0.5) * 0.5, { thick: 0.2 }); } for (let i = -3; i <= 3; i++) d.pane(w, i * 1.25, 0.8, 19.2, 20.6, { arch: true, color: "#c9b9a0" }); for (const o of [-0.7, 0.7]) d.pane(w, o, 0.9, 22, 23.6, { arch: true }); d.pane(w, 0, 9.4, 18.4, 18.9, { color: DRESSED });
    d.box(17.9, 20.2, -4.8, 4.8, 8.6, stone); d.slope([[17.9, -4.8], [20.2, -4.8], [20.2, 4.8], [17.9, 4.8]], [1, 0], 8.6, 10.4, { ...stone, base: 8.4 }); d.hip(17.9, 20.6, -2.9, 2.9, 8.8, 12.6, 0, 0, { ...trim, roof: SLATE }, 0); const p = ["u", 20.2, 1]; for (const [o, h] of [[-3.4, 3], [3.4, 3]]) { d.pane(p, o, 1.7, 0.4, h, { arch: true }); d.pane(p, o, 1.3, 0.4, 2.6, { color: DOOR, thick: 0.2 }); } d.pane(["u", 20.6, 1], 0, 2.7, 0.4, 3.8, { arch: true }); d.pane(["u", 20.6, 1], 0, 2, 0.4, 3, { color: DOOR, thick: 0.2 }); for (const o of [-1.5, 0, 1.5]) d.pane(["u", 20.6, 1], o, 1, 6.6, o ? 8 : 9.2, { arch: true, color: "#6d5a4a" }); }
  done.push(["w33204323", "Temple Neuf", d, 169, ["Metz Temple Neuf R02.jpg", "Metz Temple Neuf Fassade.jpg", "Metz Temple Neuf Apsis 1.jpg"], NOTE]);
}

{ // The station of 1908. u runs along the square, which is on the side of larger v. The tracks are behind.
  const d = drawing([49.1096, 6.1769], [931906, 6894642], -38.5), stone = { wall: BUFF, roof: TILE }, trim = { wall: "#cbb793", roof: "#cbb793" }, back = { wall: "#b9ab92", roof: "#8f959b" }, FLAT = { wall: BUFF, roof: "#8f959b" };
  const arches = (w, a, b, step, wide, z0, z1, how) => { const n = max(1, round((b - a) / step)); for (let i = 0; i < n; i++) d.pane(w, a + ((i + 0.5) * (b - a)) / n, wide, z0, z1, { arch: true, ...how }); };
  // The low halls along the platforms.
  d.box(-98, 62, -20.8, 3, 7, back); d.box(-98, 58, -26, -20.8, 10.6, back); d.box(20.5, 43, -25, -9, 10.2, back); d.box(4, 11, 3, 16.6, 4.2, FLAT); d.box(-98, -72, -5, 1, 4.6, FLAT);
  // The southern pavilions, with the yard between them.
  d.box(-148, -98, -26, -16, 11, { ...back, wall: BUFF }); for (const [a, b] of [[-148, -133], [-113, -98]]) { d.box(a, b, -22.6, -4.4, 11, stone); d.ridge(a - 0.3, b + 0.3, -22.8, -4.2, 11, 17.6, 7, 7, { ...stone, base: 10.9 }); arches(["v", -4.4, 1], a + 1, b - 1, 3.4, 1.7, 1, 3.8); arches(["v", -4.4, 1], a + 1, b - 1, 2.6, 1.4, 6, 8.6); }
  for (const u of [-125.5, -118]) d.box(u - 1.8, u + 1.8, -16, -4.4, 4.6, FLAT);
  // The pavilion of honor and its wing toward the tracks.
  d.box(-72, -56, 2.6, 18.2, 11.2, stone); d.ridge(-72.3, -55.7, 2.4, 18.5, 11.2, 17.4, 7.5, 7.5, { ...stone, base: 11 }); d.box(-69.6, -57.6, -14.6, 3, 9.5, stone); d.ridge(-69.8, -57.4, -14.8, 4, 9.5, 15, 5, 0, { ...stone, base: 9.4 });
  { const w = ["v", 18.2, 1]; arches(w, -68.6, -59.4, 1.55, 1, 9, 10.1); d.pane(w, -64, 7.4, 4.8, 6.6, { arch: true, color: "#cbb793" }); arches(w, -67, -61, 2, 1.4, 4.6, 6.9, { arch: false }); d.box(-70, -58, 18, 21, 4.2, { base: 3.9, wall: "#5c6a62", roof: "#7c8a86" }); }
  // The restaurant range, with a wing at each end.
  d.box(-48, 3, 5, 17, 11.4, stone); d.hip(-48.2, 3.2, 4.8, 17.2, 11.4, 18.8, 6, 6, { ...stone, base: 11.2 }, 11); for (const [a, b] of [[-47.6, -35.6], [-8.6, 3]]) { d.box(a, b, -9.6, 8, 11.4, stone); d.ridge(a - 0.2, b + 0.2, -9.8, 11, 11.4, 19.2, 6, 0, { ...stone, base: 11.2 }); }
  { const w = ["v", 17, 1]; arches(w, -47, 2, 4.1, 2.9, 0.6, 3.6); arches(w, -47, 2, 2.05, 1.3, 6.4, 8.8); d.pane(w, -22.5, 50.6, 5.2, 5.6, { color: "#cbb793" }); d.box(-34, -12, 17, 23.2, 4.2, { base: 3.9, wall: "#5c6a62", roof: "#7c8a86" }); }
  // The departures hall under its great gable, and the clock tower beside it.
  d.box(20.4, 42, -9.8, 21.4, 16.6, stone); d.ridge(20.2, 42.2, -9.8, 21, 16.6, 28.2, 0, 0, { ...stone, base: 16.4 }, 31.2);
  { const m = 31.2, w = ["v", 21.8, 1]; for (let i = 0; i < 9; i++) { const h = 11 - i * 1.18; d.box(m - h, m + h, 20.8, 21.8, 17 + (i + 1) * 1.36, { ...trim, wall: BUFF, base: i ? 16.8 + i * 1.36 : 0 }); } d.box(m - 1.7, m + 1.7, 20.8, 22, 31, { ...trim, base: 28 });
    for (let i = 0; i < 9; i++) { const z = 6 + i * 1.7, h = sqrt(max(0, 9.6 ** 2 - max(0, z - 11.5) ** 2)); d.pane(w, m, 2 * h, z, z + 1.7, { color: "#cbb793", thick: 0.15 }); } for (const [o, z] of [[-6.4, 11], [-2.6, 15.4], [0, 16.6], [2.6, 15.4], [6.4, 11]]) d.pane(w, m + o, abs(o) > 5 ? 1.9 : 2, 7, z, { arch: true, thick: 0.3 }); for (const o of [-3, -1, 1, 3]) d.pane(w, m + o, 0.9, 22.4, 24, { thick: 0.2 }); d.box(m - 10.4, m + 10.4, 21.6, 25.6, 4.6, { base: 4.2, wall: "#5c6a62", roof: "#7c8a86" }); arches(w, m - 8, m + 8, 3.2, 2.2, 0.2, 3, { color: "#4b4238" }); }
  { const u = 16, v = 16.2, r = 4.5, at = (q) => square(u, v, q); d.add(at(r), 27.6, stone); for (const z of [11, 22.4, 27.2]) d.add(at(r + 0.2), z + 0.6, { ...trim, base: z }); for (const w of [["v", v + r, 1], ["v", v - r, -1], ["u", u + r, 1], ["u", u - r, -1]]) { const mid = w[0] === "u" ? v : u; for (const o of [-2.6, -1.3, 0, 1.3, 2.6]) d.pane(w, mid + o, 0.9, 24, 25.8, { arch: true }); for (const o of [-1, 1]) d.pane(w, mid + o, 0.9, 14, 17, { arch: true }); }
    for (const a of BOTH) for (const b of BOTH) { const c = d.circle(u + a * 3.9, v + b * 3.9, 0.95, 8); d.add(c, 30, { ...trim, base: 27 }); d.spire(c, 30, 32, { base: 29.9, wall: COPPER, roof: COPPER }); }
    d.add(at(3.4), 34.4, { ...stone, base: 27.4 }); for (const w of [["v", v + 3.4, 1], ["v", v - 3.4, -1], ["u", u + 3.4, 1], ["u", u - 3.4, -1]]) { d.clock(w, w[0] === "u" ? v : u, 1.75, 31.4); for (let i = 0; i < 4; i++) { const h = 2.6 - i * 0.65, mid = w[0] === "u" ? v : u, p = w[1] - w[2] * 1.2; w[0] === "u" ? d.box(p, w[1], mid - h, mid + h, 35.4 + i, { ...stone, base: 34.2 }) : d.box(mid - h, mid + h, p, w[1], 35.4 + i, { ...stone, base: 34.2 }); } }
    d.spire(at(3.5), 34.4, 43.4, { base: 34.3, wall: COPPER, roof: COPPER }); }
  // The northern pavilion and the long wing for arrivals.
  d.box(42, 61.5, 2.4, 18, 12.6, stone); d.box(42, 61.5, -7, 3, 11, stone); d.mansard(41.8, 61.7, -7.2, 18.2, 12.6, 17.2, 3.6, { ...stone, deck: TILE }); d.box(61.5, 144.6, -12.4, 6, 10.6, stone); d.hip(61.5, 145, -12.8, 6.4, 10.6, 16.6, 0, 7, { ...stone, base: 10.4 }, -3.2); d.box(122.4, 141.2, -12.5, 6.6, 11, stone); d.ridge(122.4, 141.2, -12.9, 7, 11, 18, 6, 6, { ...stone, base: 10.8 }, 131.8);
  { const w = ["v", 6, 1]; arches(w, 63, 121.5, 4.2, 2.8, 0.4, 3.6); arches(w, 63, 121.5, 2.1, 1.3, 6, 8.4); d.pane(w, 92.2, 60, 5, 5.4, { color: "#cbb793" }); arches(["v", 6.6, 1], 124, 139.6, 3.9, 2.4, 0.4, 3.8); arches(["v", 6.6, 1], 124, 139.6, 2.6, 1.5, 6, 8.6); arches(["v", 18, 1], 43.4, 60, 4.1, 2.6, 0.4, 3.6); arches(["v", 18, 1], 43.4, 60, 2.4, 1.4, 6.4, 9.2); d.box(63, 122, 6, 9.4, 4.3, { base: 4, wall: "#5c6a62", roof: "#7c8a86" }); }
  done.push(["w34110522", "Gare de Metz", d, 173.7, ["Gare de Metz R02.jpg", "Gare de Metz - 2014.JPG", "Gare de Metz - façade orientale.JPG", "Metz Gare facade Sud.JPG"], `${NOTE} The scan has gaps over the southern wings, so their edges are partly estimated. The sculptures, the coats of arms and the windows' pictures are left out.`]);
}

{ // The Porte des Allemands, a fortified bridge over the Seille. u runs east and v north. The old town is in the west.
  const d = drawing([49.1179, 6.1855], [932497, 6895589], 0), stone = { wall: JAUMONT, roof: "#a39a86" }, chalk = { wall: CHALK, roof: SLATE }, deck = { wall: WORN, roof: "#a39a86" };
  /** Battlements along a line of corners, as merlons with gaps between them. */
  const merlons = (ring, z, how = stone) => ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(l / 2)); for (let k = 0; k < n; k++) { const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; slab(d, at((k + 0.2) / n), at((k + 0.8) / n), 0.35, z + 1.3, { ...how, base: z - 0.1 }); } });
  // The galleries and terraces between the towers. The street runs through on both sides.
  d.add([[-23.8, 13.6], [-18.6, 1], [-10, 1], [0.8, 0.8], [0.6, 3], [-4.8, 19.6]], 7.2, deck); d.add([[-21, 1], [-10, 1], [-7, -1], [-8, -8.4], [-20.9, -8.4]], 7.2, deck); d.add([[-20.9, -8.4], [-10, -8.4], [-10, -13.6], [-20.6, -13.6]], 7.8, { ...deck, base: 5.2 }); d.add([[-20.8, -13.6], [-10, -13.6], [-10.4, -23.6], [-17.4, -21.6], [-19.6, -18.4]], 7.9, deck);
  d.add([[-8, -5.5], [0.6, -2.6], [17, -2], [17, 1.8], [0, 1.6], [-8, 0]], 7.2, deck); for (let u = 1.6; u < 15; u += 3.4) d.pane(["v", -2.4, -1], u + 1, 2.4, 1.2, 4, { arch: true, thick: 0.4 }); d.box(-6, 14.6, -16.9, -15.7, 4.4, deck);
  // The two slim round towers toward the town, from the 13th century.
  for (const [u, v, top] of [[-10.6, -4.8, 24.8], [-9.6, -16.1, 25]]) { d.add(d.circle(u, v, 3.45, 20), 17.6, chalk); d.add(d.circle(u, v, 3.6, 20), 17.8, { ...chalk, roof: CHALK, base: 17.2 }); d.spire(d.circle(u, v, 3.85, 20), 17.8, top, { base: 17.7, wall: SLATE, roof: SLATE }); for (const [a, z] of [[0.4, 15], [2, 11], [3.4, 15], [5, 9.5]]) slab(d, [u + 3.44 * cos(a - 0.1), v + 3.44 * sin(a - 0.1)], [u + 3.44 * cos(a + 0.1), v + 3.44 * sin(a + 0.1)], 0.12, z + 1.1, { base: z, wall: DARK, roof: DARK }); }
  { const c = d.circle(-10.2, -21.6, 1.05, 10); d.add(c, 11.4, chalk); d.spire(d.circle(-10.2, -21.6, 1.25, 10), 11.4, 14.2, { base: 11.3, wall: SLATE, roof: SLATE }); }
  // The two massive gun towers toward the country, from the 15th century, with battlements and a band.
  for (const [u, v, r, box, stair] of [[20.2, -0.6, 4.5, [16.6, 20.6, -5.6, 1], [18.4, -4.3]], [19.4, -16.1, 5.3, [16.6, 21, -13.4, -11.4], [18.6, -12.8]]]) {
    d.add(d.circle(u, v, r, 24), 15.6, stone); d.box(...box, 15.6, stone); for (const z of [7.4, 14.2]) d.add(d.circle(u, v, r + 0.18, 24), z + 0.4, { wall: WORN, roof: WORN, base: z }); merlons(d.circle(u, v, r - 0.2, 12), 15.6); d.add(d.circle(...stair, 1.5, 10), 17.7, stone);
    for (const [a, z] of [[0.3, 11.2], [1.5, 11.2], [3.9, 11.2], [5.2, 11.2], [0.9, 5], [5, 5]]) slab(d, [u + (r - 0.02) * cos(a - 0.12), v + (r - 0.02) * sin(a - 0.12)], [u + (r - 0.02) * cos(a + 0.12), v + (r - 0.02) * sin(a + 0.12)], 0.14, z + 1.2, { base: z, wall: DARK, roof: DARK });
  }
  // The gatehouse between them, pointed like a prow. The street passes under it.
  { const p = [24.4, -3], q = [32.8, -7], r = [24, -14], s = [21.5, -11.5], t = [21.8, -5.4], way = [[29.3, -9.95], [26.2, -12.4], [21.6, -8.9], [21.7, -6.6]], how = { wall: JAUMONT, roof: "#a39a86" }; d.add([p, q, way[0], way[3], t], 11.6, how); d.add([way[1], r, s, way[2]], 11.6, how); d.add(way, 11.6, { ...how, base: 5.4 }); merlons([p, q, r], 11.6); slab(d, q, r, 0.5, 11.5, { base: 10.2, wall: PALE, roof: PALE }); slab(d, p, q, 0.5, 11.5, { base: 10.2, wall: PALE, roof: PALE }); }
  done.push(["w35214195", "Porte des Allemands", d, 173.1, ["Metz Porte des Allemands R04.jpg", "Metz Porte des Allemands R07.jpg", "20201017 Porte des Allemands Metz 03.jpg"], `${NOTE} The small turret in the southwest and the height of the passage are estimated from photos, because the scan doesn't show them.`]);
}

{ // The Centre Pompidou-Metz, from 2010. Its architects hold the rights to its design, so it stays a plain white block on the map's own outline, without its roof, tubes or mast.
  const spot = [49.1082, 6.1816], d = drawing(spot, lambert93(...spot).map(round), 0), ring = outlineOf("w504908414").map(d.frame); d.add(ring, 26.5, { wall: "#e6e4de", roof: "#eceae6" });
  done.push(["w504908414", "Centre Pompidou-Metz", d, 171.5, [], "A plain block on purpose, because the design is protected by copyright. The height is the middle of what IGN's laser scan shows, and the color is typical. The roof, the galleries and the mast are left out."]);
}

// The builder credits the bare ground of the scan. The roofs come from its other half.
{ const own = join(PLACE, "place.json"), place = JSON.parse(readFileSync(own, "utf8")); if (!place.sources.some((q) => q.url === SCAN)) { place.sources.push({ name: "IGN, LiDAR HD", license: "Licence Ouverte 2.0", url: SCAN, used: "Shapes of roofs, and the landmarks" }); writeFileSync(own, `${JSON.stringify(place, null, 2)}\n`); } }
mkdirSync(OUT, { recursive: true });
const tidy = (o) => `${JSON.stringify(o, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]")}\n`;
await Promise.all(done.map(async ([id, name, d, floor, photos, notes, top, low]) => {
  const all = d.parts.flatMap((p) => p.ring), miss = [];
  if (!top) { const r = Math.ceil(max(...all.flat().map(abs)) * 1.5); [top, low] = await Promise.all([scan("MNS", d.start, r), scan("MNT", d.start, r)]); }
  const sections = d.finish(floor, low);
  for (let a = min(...all.map((p) => p[0])); a < max(...all.map((p) => p[0])); a += 0.5) for (let b = min(...all.map((p) => p[1])); b < max(...all.map((p) => p[1])); b += 0.5) { const h = d.over([a, b]), seen = top(d.grid([a, b])) - floor; if (h > 2 && seen > 2) miss.push(abs(h - seen)); }
  miss.sort((a, b) => a - b);
  console.log(`${id} ${name}: ${sections.length} sections, up to ${max(...sections.map((q) => q.top)).toFixed(1)} m, usually ${miss[miss.length >> 1].toFixed(2)} m from the scan, ${(miss.reduce((t, m) => t + m, 0) / miss.length).toFixed(2)} m on average`);
  writeFileSync(join(OUT, `${id}.json`), tidy({ id, name, by: BY, shapeSources: [SCAN, ...photos.map(photo)], notes, sections }));
}));
