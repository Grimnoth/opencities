// The Thanneermukkom Bund across Vembanad Lake and the houseboats of Kumarakom, drawn in code.
// The bund's line and length come from OpenStreetMap. Its cross-section, its heights and the boats are estimated from openly licensed photos, which places/in/kumarakom/SOURCES.md lists.
// Run with: node site/scripts/art/kumarakom.mjs places/in/kumarakom GITHUB_USERNAME, then: npm run roads -- places/in/kumarakom
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, mix, shape } from "./tools.mjs";
import { BOATS } from "./kumarakom-boats.mjs";

const { cos, sin, hypot, PI, min, max, abs, round } = Math, KY = 111320;
const flat = ([lat, lon], [a, b]) => [(lon - b) * KY * cos((a * PI) / 180), (lat - a) * KY];

/** A drawing whose bars have their outside listed first, so they catch the light from the right side. */
function drawing() {
  const g = shape(), bar = g.bar;
  g.bar = (m, a, b, w, h = w) => { const from = g.sets.get(m)?.length ?? 0; bar(m, a, b, w, h); const s = g.sets.get(m); for (let i = from; i < s.length; i += 9) for (let k = 3; k < 6; k++) [s[i + k], s[i + k + 3]] = [s[i + k + 3], s[i + k]]; };
  return g;
}

// The bund. `s` runs in meters from the west bank to the east one, `v` to the north of the road's middle, `h` above the water.
const WEST = [9.6764605, 76.3938916], EAST = [9.6720085, 76.4060803], LONG = hypot(...flat(EAST, WEST));
const [e, n] = flat(EAST, WEST).map((v) => v / LONG);
const spot = (s) => [WEST[0] + (n * s) / KY, WEST[1] + (e * s) / (KY * cos((WEST[0] * PI) / 180))].map((v) => round(v * 1e6) / 1e6);
/** How far the road's middle, as on OpenStreetMap, lies to the north of the straight line between the banks. The bund follows it. */
const BEND = [[0, 0], [55.7, 0.07], [115.8, 0.07], [236.1, 0.92], [474, 0.13], [930, 1.48], [1383.2, -0.71], [LONG, 0]], bend = (s) => along(BEND, s);
/** A spot in the middle of the road. */
const onRoad = (s) => { const [lat, lon] = spot(s), v = bend(s); return [lat + (e * v) / KY, lon - (n * v) / (KY * cos((WEST[0] * PI) / 180))].map((v) => round(v * 1e6) / 1e6); };
// A bridge's model counts its heights from its road, here from the highest point.
const TOP = 4.6, LOCK = 696, NEW = [500, 905], CUTS = [470, 940], PIER = 12;
/** The road rises from both banks, and once more over the boat lock in the middle. */
const HEIGHTS = [[0, 0.3], [45, 2.6], [560, 2.6], [650, 4.6], [742, 4.6], [835, 2.6], [LONG - 45, 2.6], [LONG, 0.3]], deck = (s) => along(HEIGHTS, s);
const isNew = (s) => s > NEW[0] && s < NEW[1], onIsland = (s) => (s > 440 && s < 492) || (s > 902 && s < 941);
const old = "concrete #8d8272", worn = "concrete #a59b89", white = "paint #d9d6cd", rust = "metal #5e4a3b", steel = "metal #35363a", gray = "paint #6d737c", pole = "concrete #77736a", stone = "ashlar #6f675b", light = "lamp #f4e7c5";

/** One stretch of the bund, from `from` to `to`, counted from its own middle. A model may reach 500 m at most, so the bund is three of them. */
function bund(from, to) {
  const half = (from + to) / 2, p = (s, v, h) => { const w = v + bend(s); return [e * (s - half) - n * w, h - TOP, -(n * (s - half) + e * w)]; }, here = (s) => s >= from && s < to;
  const g = drawing(), bar = (m, a, b, w, h) => g.bar(m, p(...a), p(...b), w, h);
  /** A block along the bund whose top and bottom follow the road. */
  const beam = (m, s, t, v0, v1, lo, hi, up = deck) => { const r = (q) => [[v0, lo], [v1, lo], [v1, hi], [v0, hi]].map(([v, h]) => p(q, v, up(q) + h)), a = r(s), b = r(t); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; g.quad(m, a[k], a[j], b[j], b[k]); } g.quad(m, ...b); g.quad(m, ...a.toReversed()); };
  const post = (m, s, v, lo, hi, w) => bar(m, [s, v, deck(s) + lo], [s, v, deck(s) + hi], w);
  const bays = Math.round(LONG / PIER), step = LONG / bays, rise = (q) => deck(q) + min(1, (q - 24) / 40, (LONG - 24 - q) / 40) * 4.6;
  /** Whether the old part's walkway passes here, which it doesn't on the banks and the islets. */
  const walkway = (q) => { const s = Math.floor(q / step) * step, m = s + step / 2; return !isNew(m) && s >= 24 && s + step <= LONG - 24 && !onIsland(m); };
  for (let i = 0; i < bays; i++) {
    const s = i * step, t = s + step, m = (s + t) / 2, fresh = isNew(m), south = fresh ? -6 : -4.8, north = fresh ? 6 : 4.6, bank = s < 24 || t > LONG - 24, solid = bank || onIsland(m);
    if (!here(m)) continue;
    beam(old, s, t, south, north, -0.85, -0.15);
    // Railings: white and low on the old parts, gray beside a sidewalk on the new one.
    for (const v of [south + 0.15, north - 0.15]) for (const h of fresh ? [0.45, 0.8, 1.15] : [0.35, 0.65, 0.95]) beam(fresh ? gray : white, s, t, v - 0.05, v + 0.05, h - 0.07, h + 0.07);
    for (let k = 0; k < 4; k++) for (const v of [south + 0.15, north - 0.15]) post(fresh ? gray : white, s + (k * step) / 4, v, -0.45, fresh ? 1.25 : 1.05, 0.2);
    if (fresh) for (const [a, b] of [[south + 0.3, south + 1.5], [north - 1.5, north - 0.3]]) beam(worn, s, t, a, b, -0.4, 0.12);
    if (solid) { g.quad(stone, p(s, south, -0.5), p(t, south, -0.5), p(t, south, deck(t) - 0.7), p(s, south, deck(s) - 0.7)); g.quad(stone, p(t, north, -0.5), p(s, north, -0.5), p(s, north, deck(s) - 0.7), p(t, north, deck(t) - 0.7)); }
    if (bank) continue;
    // Piers under the road, with a gate between each two on the north side. The boat lock stays open: no pier and no gates between its two arms.
    const lock = s < LOCK + 9.5 && t > LOCK - 9.5;
    if (!onIsland(s) && abs(s - LOCK) > 9.5) { const r = (h, w) => [p(s - w, south + 0.5, h), p(s + w, south + 0.5, h), p(s + w, 9.2, h), p(s - w, 9.2, h)]; g.skin(old, [r(-1.5, 0.75), r(deck(s) - 0.75, 0.75)]); }
    if (solid || lock) continue;
    beam(rust, s + 0.75, t - 0.75, 7.1, 7.3, -1, 0.7, () => 0.9);
    for (const q of [s + step / 3, s + (2 * step) / 3]) bar(rust, [q, 7.0, 0], [q, 7.0, deck(q) - 0.2], 0.22);
    if (fresh) {
      // The new gates have low hoist boxes on their piers.
      const top = deck(s);
      g.skin(worn, [top - 0.75, top + 0.9].map((h) => [p(s - 0.75, 6.5, h), p(s + 0.75, 6.5, h), p(s + 0.75, 8.9, h), p(s - 0.75, 8.9, h)]));
      bar(steel, [s + 0.9, 7.6, deck(m) + 0.75], [t - 0.9, 7.6, deck(m) + 0.75], 0.35, 0.5);
      bar(steel, [m - 0.9, 7.6, deck(m) + 1.2], [m + 0.9, 7.6, deck(m) + 1.2], 1.1, 0.9);
      continue;
    }
    // The old gates hang from a steel walkway, above two long concrete beams.
    beam(worn, s, t, 5.3, 5.7, 1.15, 2.35); beam(old, s, t, 8.3, 8.7, 1.5, 3.1);
    for (const v of [5.5, 8.5]) post(old, s, v, -0.85, 1.6, 0.9);
    for (const v of [6.1, 7.9]) { beam(steel, s, t, v - 0.12, v + 0.12, -0.1, 0.85, rise); for (const h of [1.35, 1.85]) beam(steel, s, t, v - 0.03, v + 0.03, h - 0.03, h + 0.03, rise); for (let k = 0; k < 6; k++) { const q = s + (k * step) / 6; bar(steel, [q, v, rise(q) + 0.8], [q, v, rise(q) + 1.88], 0.07); } }
    beam(steel, s, t, 6.1, 7.9, 0.78, 0.84, rise);
    for (const v of [6.1, 7.9]) bar(steel, [s, v, deck(s) + 1.4], [s, v, rise(s)], 0.35, 0.5);
    bar(steel, [m, 6.4, rise(m) + 1.2], [m, 7.6, rise(m) + 1.2], 0.8, 0.8);
  }
  // Lamps reach over the road, from the old part's walkway or else from the road's edge. Poles carry the power line along the south side.
  for (let s = 40; s < LONG - 20; s += 36) if (here(s)) { const high = walkway(s), foot = high ? 6.1 : isNew(s) ? 5.8 : 4.45, base = high ? rise(s) + 0.8 : deck(s) - 0.2, top = high ? 3 : 7.7; bar(pole, [s, foot, base], [s, foot, base + top], 0.14); bar(pole, [s, foot, base + top], [s, foot - 1.8, base + top + 0.25], 0.09); bar(light, [s, foot - 1.4, base + top + 0.18], [s, foot - 2.1, base + top + 0.28], 0.22, 0.1); }
  for (let s = 60; s < LONG - 30; s += 48) if (here(s) && !isNew(s)) { bar(pole, [s, -5.4, -0.5], [s, -5.4, deck(s) + 8.2], 0.28); bar(steel, [s, -6.4, deck(s) + 7.8], [s, -4.4, deck(s) + 7.8], 0.12); }
  // The stone arms of the boat lock, with round heads.
  if (here(LOCK)) for (const side of [-1, 1]) {
    const at = LOCK + side * 9.5, ring = (h, w, a, b) => [p(at - w, a, h), p(at + w, a, h), p(at + w, b, h), p(at - w, b, h)];
    g.skin(stone, [ring(-1.5, 1.6, -44, -6), ring(2.2, 1.6, -44, -6)]);
    const r = (h) => Array.from({ length: 20 }, (_, i) => p(at + side * 2.4 + 4 * cos((i / 20) * 2 * PI), -42 + 4 * sin((i / 20) * 2 * PI), h));
    g.skin(stone, [r(-1.5), r(2.2)]);
    for (const h of [2.6, 2.95, 3.3]) { const c = r(h); c.forEach((a, i) => g.bar(white, a, c[(i + 1) % 20], 0.12)); for (const w of [-1.4, 1.4]) bar(white, [at + w, -38, h], [at + w, -7, h], 0.12); }
    for (let v = -38; v < -7; v += 3) for (const w of [-1.4, 1.4]) bar(white, [at + w, v, 2.2], [at + w, v, 3.4], 0.18);
  }
  return g;
}

// Boats. `x` runs from the middle to the bow, `z` to the right side.
const TAR = "wood #2b211a", PLANK = "wood #7a5a3a", CANE = "wood #b58f58", THATCH = "wood #9c7a4b", TRIM = "wood #5b3d26", DARK = "paint #221d1a", CLOTH = ["paint #a9442f", "paint #d8a13a", "paint #e6dcc4"];
function boat(g, [x0, z0], degrees, { long = 21, wide = 4.2, cabin = true, cloth = 0 } = {}) {
  const a = (degrees * PI) / 180, c = cos(a), d = sin(a), q = (x, y, z) => [x0 + x * c - z * d, y, z0 + x * d + z * c], half = long / 2, side = cabin ? 0.95 : 0.45, N = 18;
  const width = (t) => (wide / 2) * max(0.03, (1 - abs(t) ** 3.2)) , sheer = (t) => side + (cabin ? 1.35 : 0.8) * abs(t) ** 5 + (t > 0.8 ? (t - 0.8) * (cabin ? 3 : 1.6) : 0), keel = (t) => -0.35 + 0.9 * abs(t) ** 6 + (t > 0.85 ? (t - 0.85) * 3.2 : 0);
  const line = (t) => [[-1, sheer], [-0.72, (u) => mix(keel(u), sheer(u), 0.12)], [0.72, (u) => mix(keel(u), sheer(u), 0.12)], [1, sheer]].map(([k, h]) => q(t * half, h(t), k * width(t)));
  for (let i = 0; i < N; i++) {
    const [t, u] = [i, i + 1].map((k) => (k / N) * 2 - 1), A = line(t), B = line(u);
    for (let k = 0; k < 3; k++) g.quad(TAR, B[k], B[k + 1], A[k + 1], A[k]);
    const floor = (v) => [-1, 1].map((k) => q(v * half, sheer(v) - (cabin ? 0.12 : 0.3), k * width(v) * 0.98)), F = floor(t), G = floor(u);
    g.quad(PLANK, F[1], G[1], G[0], F[0]);
    for (const k of [0, 3]) g.bar(PLANK, A[k], B[k], 0.12, 0.1);
  }
  if (!cabin) { for (const t of [-0.6, -0.2, 0.2, 0.6]) g.bar(PLANK, q(t * half, sheer(t), -width(t)), q(t * half, sheer(t), width(t)), 0.25, 0.06); return; }
  // Woven walls with windows, an open deck behind the bow, and a rounded roof of palm mats over both.
  const back = -half * 0.74, front = half * 0.24, open = half * 0.68, w = wide / 2 - 0.12, y0 = side - 0.05, y1 = 2.75;
  for (const k of [-1, 1]) {
    const wall = [q(back, y0, k * w), q(front, y0, k * w), q(front, y1, k * w), q(back, y1, k * w)];
    g.quad(CANE, ...(k > 0 ? wall : wall.toReversed()));
    for (let i = 0; i < 4; i++) { const m = mix(back, front, (i + 0.5) / 4); g.bar(TRIM, q(m - 0.65, 1.95, k * w), q(m + 0.65, 1.95, k * w), 0.12, 1.15); g.bar(DARK, q(m - 0.52, 1.95, k * (w + 0.04)), q(m + 0.52, 1.95, k * (w + 0.04)), 0.1, 0.95); }
    for (let x = front; x <= open + 0.01; x += (open - front) / 3) g.bar(TRIM, q(x, y0, k * w), q(x, y1, k * w), 0.12);
    g.bar(TRIM, q(front, y0 + 0.75, k * w), q(open, y0 + 0.75, k * w), 0.09); g.bar(CLOTH[cloth % 3], q(front, y1 - 0.18, k * (w + 0.02)), q(open, y1 - 0.18, k * (w + 0.02)), 0.05, 0.4);
  }
  g.quad(CANE, q(back, y0, -w), q(back, y0, w), q(back, y1, w), q(back, y1, -w)); g.quad(CANE, q(front, y0, w), q(front, y0, -w), q(front, y1, -w), q(front, y1, w));
  for (const k of [-0.9, 0.9]) g.bar(TRIM, q(mix(front, open, 0.45), y0 + 0.25, k - 0.35), q(mix(front, open, 0.45), y0 + 0.25, k + 0.35), 0.7, 0.45);
  const M = 10, arch = (x, grow = 0, thick = 0) => Array.from({ length: M + 1 }, (_, i) => { const f = (i / M) * PI; return q(x, y1 - 0.15 + sin(f) ** 0.75 * (1 + grow - thick), -cos(f) * (w + 0.4 - thick)); });
  const roof = [back - 0.5, back + 0.6, front - 0.3, front + 0.4, open + 0.2, open + 0.9], tall = [-0.12, 0, 0, 0.1, 0.14, 0];
  for (let i = 0; i + 1 < roof.length; i++) { const A = arch(roof[i], tall[i]), B = arch(roof[i + 1], tall[i + 1]), C = arch(roof[i], tall[i], 0.1), D = arch(roof[i + 1], tall[i + 1], 0.1); for (let k = 0; k < M; k++) { g.quad(i === 2 ? CANE : THATCH, A[k + 1], B[k + 1], B[k], A[k]); g.quad(TRIM, C[k], D[k], D[k + 1], C[k + 1]); } }
  for (const x of [roof[0], roof.at(-1)]) { const A = arch(x, x < 0 ? -0.12 : 0); for (let k = 0; k < M; k++) g.bar(CANE, A[k], A[k + 1], 0.14); }
  g.bar(CANE, q(back - 0.4, y1 + 0.92, 0), q(open + 0.8, y1 + 0.98, 0), 0.3, 0.14);
  // The curled tip of the bow.
  g.bar(TAR, q(half * 0.97, sheer(0.97) - 0.1, 0), q(half * 1.03, sheer(1) + 0.75, 0), 0.22, 0.3);
}
/** Boats by their own spot, heading and size, counted from where the model stands. Headings are clockwise from east. */
function fleet(at, list) { const g = drawing(); list.forEach(([lat, lon, degrees, o], i) => { const [x, y] = flat([lat, lon], at); boat(g, [x, -y], degrees, { cloth: i, ...o }); }); return g; }
/** The jetty's open shelter: its outline from OpenStreetMap, on posts, with a low metal roof. */
const SHELTER = [[9.59643, 76.43043], [9.5964, 76.43052], [9.59643, 76.43053], [9.59646, 76.43044]];
function shelter(g, at) {
  const c = SHELTER.map((q) => flat(q, at)), r = (h, k = 1) => { const m = [0, 1].map((j) => c.reduce((s, q) => s + q[j], 0) / 4); return c.map(([x, y]) => [m[0] + (x - m[0]) * k, h, -(m[1] + (y - m[1]) * k)]); };
  r(0, 0.86).forEach(([x, , z]) => g.bar("concrete #a59b89", [x, -0.3, z], [x, 2.75, z], 0.22));
  g.skin("metal #7f8b90", [r(2.7), r(2.85), r(3.35, 0.35)], { base: true });
  return g;
}
const canoe = { long: 9, wide: 1.25, cabin: false };

const [folder, by] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the place's folder and your GitHub username.");

const temp = mkdtempSync(join(tmpdir(), "kumarakom-")), add = async (g, o) => { const file = join(temp, `${o.id}.glb`); writeFileSync(file, glb(g)); await addLandmark(folder, file, { by, credit: "OpenStreetMap contributors", license: "ODbL-1.0", ...o }, console.log); };
try {
  for (const [id, from, to] of [["west", 0, CUTS[0]], ["middle", ...CUTS], ["east", CUTS[1], LONG]]) await add(bund(from, to), {
    id: `thanneermukkom-bund-${id}`, name: "Thanneermukkom Bund", building: "w1232494269", partly: true, at: spot((from + to) / 2), source: "https://www.openstreetmap.org/way/1232494269",
    // Each part has the whole road, because the map's road is one line from bank to bank.
    road: { height: TOP, width: 9, ends: [onRoad(20), onRoad(LONG - 20)], raised: true, along: [...new Set([...HEIGHTS, ...BEND].map(([s]) => s))].sort((a, b) => a - b).map((s) => [...onRoad(s), deck(s)]) },
    notes: "Drawn in code by site/scripts/art/kumarakom.mjs. The line, the length, the two islets and the boat lock are from OpenStreetMap. The road's height, the spacing of the piers, the gates, the steel walkway and the railings are estimated from street photos taken in December 2023 and photos on Wikimedia Commons, listed in SOURCES.md. No published measurements were found.",
  });
  for (const [k, { at, list }] of Object.entries(BOATS)) {
    const g = fleet(at, list.map(([lat, lon, d, kind]) => [lat, lon, d, kind === "canoe" ? canoe : kind]));
    await add(k === "jetty" ? shelter(g, at) : g, {
    id: `houseboats-${k}`, name: "Kumarakom Boat Jetty", building: "w1276673380", partly: true, at, source: "https://www.openstreetmap.org/way/1276673380",
    notes: "Drawn in code by site/scripts/art/kumarakom.mjs, after photos of Kerala's houseboats and canoes on Wikimedia Commons, listed in SOURCES.md. The boats are typical ones, not particular boats. Their number, sizes and moorings are estimates. The shelter at the jetty has its outline from OpenStreetMap and an estimated height and roof.",
    });
  }
} finally { rmSync(temp, { recursive: true }); }
