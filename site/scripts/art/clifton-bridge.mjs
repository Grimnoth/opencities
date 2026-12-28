// The Clifton Suspension Bridge in Bristol, drawn in code and put on the map with its measured road height.
// The line, the road's height, the towers, the chains and the abutments are measured from the Environment Agency's 1 m laser scan (LIDAR Composite, 2022). The span, the 81 pairs of rods and the towers' height are published. Arches, lattice, railings and colors are estimated from openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/clifton-bridge.mjs places/gb/bristol, then: npm run roads -- places/gb/bristol
// Or save it as a file: node site/scripts/art/clifton-bridge.mjs --save out.glb
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, mix, shape } from "./tools.mjs";

const { PI, cos, hypot, max, min, round, sqrt, ceil } = Math;
const KY = 111320, FROM = [51.454453, -2.629122], TO = [51.455485, -2.626492], KX = KY * cos((51.4527 * PI) / 180);
const [E, N] = [(TO[1] - FROM[1]) * KX, (TO[0] - FROM[0]) * KY], LONG = hypot(E, N), EAST = E / LONG, NORTH = N / LONG;
/** The scan has the bridge 0.4 m north of the map's line. It is drawn on the line, or the map's own road would stick out on one side. */
const OFF = 0, HOME = LONG / 2;
/** Meters above the sea, by how far along: the road from Leigh Woods in the west to Clifton in the east. */
const ROAD = [[-62, 80.1], [2, 79.95], [30, 80.2], [62, 80.55], [100, 80.8], [135, 80.95], [190, 80.85], [206, 80.85], [262, 81.2]];
const road = (s) => along(ROAD, s);
const place = (s, m = OFF) => [FROM[0] + (NORTH * s + EAST * m) / KY, FROM[1] + (EAST * s - NORTH * m) / KX].map((v) => round(v * 1e6) / 1e6);
/** `s` meters along from the west tower, `m` to the left of the middle (upstream is right), and `h` above the sea, as east, up and south of the model's own spot. */
const BASE = road(HOME);
const p = (s, m, h) => { const a = s - HOME; return [EAST * a - NORTH * m, h - BASE + 0.2, -(NORTH * a + EAST * m)]; };

const PAINT = "paint #f2f0e8", CHAINS = "paint #e2e0d8", WIRE = "paint #c9c8c2", WOOD = "dull #6b5a4b", PLANKS = "dull #8d877d", STONE = "ashlar #79705f", PALE = "ashlar #a89a80", TRIM = "stone #cfc1a4", RED = "ashlar #7d453a", BAND = "ashlar #75614f", LODGE = "ashlar #96836a", DARK = "stone #35312c", SHADE = "dull #45484a", BLACK = "paint #26282a", LAMP = "lamp #ffedc4";
const g = shape(), CHAIN = 3.35;
const bar = (mat, a, b, w, h = w) => g.bar(mat, p(...a), p(...b), w, h);
const stops = (a, b, step) => { const n = max(1, ceil((b - a) / step - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); };
/** A long solid from `a` to `b`, whose top and bottom are meters above or below the road. */
function run(mat, a, b, left, right, top, bottom, step = 12) {
  const rows = stops(a, b, step).map((s) => [p(s, left, road(s) + bottom), p(s, right, road(s) + bottom), p(s, right, road(s) + top), p(s, left, road(s) + top)]);
  for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < 4; k++) g.quad(mat, rows[i][k], rows[i + 1][k], rows[i + 1][(k + 1) % 4], rows[i][(k + 1) % 4]);
  g.quad(mat, ...rows[0]); g.quad(mat, ...rows.at(-1).toReversed());
}
/** A block whose sides lean, from rings of [s0, s1, m0, m1, height]. */
const block = (mat, ...rings) => g.skin(mat, rings.map(([a, b, c, d, h]) => [p(a, c, h), p(b, c, h), p(b, d, h), p(a, d, h)]), { cap: true });

/** One stone tower with its foot at `s`: a lower arch for the road, a tall one above it and a slot at the top. */
function tower(s, { side, tall }) {
  const R = road(s), wall = 22.9, across = (h) => mix(7.3, 5.25, max(0, h) / wall), deep = (h) => mix(4.9, 3.85, max(0, h) / wall);
  const lower = (h) => (h < 6.6 ? 3.15 : 3.15 * sqrt(max(0, 1 - ((h - 6.6) / 1.7) ** 2))), slot = () => 1.5;
  // Where the wall is open, from one height to another.
  const holes = [[-1, 8.3, lower], [9.8, 18.4, tall], [20.9, 22.6, slot]];
  const at = (h) => holes.find(([a, b]) => h > a && h < b), cuts = [...new Set([-0.6, ...holes.flatMap(([a, b]) => stops(max(a, -0.6), b, 0.55)), wall].map((v) => round(v * 1000) / 1000))].sort((a, b) => a - b);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]], hole = at((a + b) / 2), w = hole ? [hole[2](a), hole[2](b)] : [0, 0];
    for (const k of [-1, 1]) {
      for (const e of [-1, 1]) { const q = [p(s + e * deep(a), OFF + k * w[0], R + a), p(s + e * deep(a), OFF + k * across(a), R + a), p(s + e * deep(b), OFF + k * across(b), R + b), p(s + e * deep(b), OFF + k * w[1], R + b)]; g.quad(STONE, ...(k * e < 0 ? q.toReversed() : q)); }
      const face = [p(s - deep(a), OFF + k * across(a), R + a), p(s + deep(a), OFF + k * across(a), R + a), p(s + deep(b), OFF + k * across(b), R + b), p(s - deep(b), OFF + k * across(b), R + b)];
      g.quad(STONE, ...(k > 0 ? face.toReversed() : face));
      if (hole) { const inner = [p(s - deep(a), OFF + k * w[0], R + a), p(s + deep(a), OFF + k * w[0], R + a), p(s + deep(b), OFF + k * w[1], R + b), p(s - deep(b), OFF + k * w[1], R + b)]; g.quad(STONE, ...(k > 0 ? inner : inner.toReversed())); }
    }
  }
  // The floor and the ceiling of each opening.
  for (const [a, b, w] of holes) for (const [h, up] of [[a, true], [b, false]]) if (h > 0 && w(h) > 0.05) { const q = [p(s - deep(h), OFF - w(h), R + h), p(s + deep(h), OFF - w(h), R + h), p(s + deep(h), OFF + w(h), R + h), p(s - deep(h), OFF + w(h), R + h)]; g.quad(STONE, ...(up ? q : q.toReversed())); }
  const ring = (k, h) => [s - deep(wall) - k, s + deep(wall) + k, OFF - across(wall) - k, OFF + across(wall) + k, R + h];
  // A pale band at the height of the balcony, one under the cap, and the cap itself, which flares out above the inscription.
  const band = (h0, h1, k) => { const at = (h) => [s - deep(h) - k, s + deep(h) + k, OFF - across(h) - k, OFF + across(h) + k, R + h]; for (const e of [-1, 1]) block(PALE, ...[h0, h1].map((h) => { const [a, b, c, d, z] = at(h); return e < 0 ? [a, b, c, OFF - 2.6, z] : [a, b, OFF + 2.6, d, z]; })); };
  band(8.9, 9.5, 0.1);
  block(PALE, ring(0.1, 20.2), ring(0.1, 20.55));
  block(TRIM, ring(0.08, 22.55), ring(0.08, 23.5), ring(0.2, 23.6), ring(0.26, 23.95), ring(0.72, 24.75), ring(0.78, 25.5));
  // Three openings under the cap, a wide one between the two that the chains go through.
  for (const e of [-1, 1]) for (const [m, half] of [[-CHAIN, 0.55], [CHAIN, 0.55]]) { const out = s + e * (deep(22) + 0.06), q = [p(out, OFF + m - half, R + 20.75), p(out, OFF + m + half, R + 20.75), p(out, OFF + m + half, R + 22.5), p(out, OFF + m - half, R + 22.5)]; g.quad(DARK, ...(e > 0 ? q.toReversed() : q)); }
  // The stones around the tall arch stand out a little, and a parapet runs along the balcony.
  for (const e of [-1, 1]) { for (const k of [-1, 1]) { const hs = stops(9.8, 18.3, 0.85); for (let i = 0; i + 1 < hs.length; i++) bar(PALE, [s + e * (deep(hs[i]) + 0.04), OFF + k * (tall(hs[i]) + 0.2), R + hs[i]], [s + e * (deep(hs[i + 1]) + 0.04), OFF + k * (tall(hs[i + 1]) + 0.2), R + hs[i + 1]], 0.4, 0.16); } bar(PALE, [s + e * (deep(9.8) - 0.2), OFF - 2.5, R + 10.1], [s + e * (deep(9.8) - 0.2), OFF + 2.5, R + 10.1], 0.35, 0.7); }
  // Tall narrow openings in the sides, which the Clifton tower has and the other one doesn't, and a wide one under the top.
  const panel = (k, h0, h1, half, arch) => {
    const out = (h) => OFF + k * (across(h) + 0.05), steps = arch ? stops(h1 - half * 1.6, h1, half * 0.4) : [h1], rows = [[h0, half], ...steps.map((h) => [h, arch ? half * sqrt(max(0, 1 - ((h - (h1 - half * 1.6)) / (half * 1.6)) ** 2)) : half])];
    for (let i = 0; i + 1 < rows.length; i++) { const [[a, u], [b, v]] = [rows[i], rows[i + 1]], q = [p(s - u, out(a), R + a), p(s + u, out(a), R + a), p(s + v, out(b), R + b), p(s - v, out(b), R + b)]; g.quad(DARK, ...(k > 0 ? q.toReversed() : q)); }
  };
  for (const k of [-1, 1]) { panel(k, 21.1, 22.4, 1.7); if (side) { panel(k, 1.2, 7.4, 0.8, true); panel(k, 9.8, 16.8, 0.8, true); } }
}
const WEST = -4.5, EASTERN = 209.7;
tower(WEST, { tall: (h) => 2.45 * (1 - ((h - 9.8) / 8.6) ** 2) ** 0.62 });
tower(EASTERN, { side: true, tall: (h) => (h < 14.2 ? 2.45 : 2.45 * sqrt(max(0, 1 - ((h - 14.2) / 4.2) ** 2))) });

// The Leigh Woods abutment is 34 m of red sandstone with a darker band at its top, and a causeway leads to it. The Clifton one is a low wall on the cliff.
const top = (s) => road(s) - 0.25;
block(RED, [-15, 8, -13.4, 13.6, 43], [-14.2, 6.6, -11.9, 12.1, top(0) - 2.6]);
block(BAND, [-14.6, 7, -12.3, 12.5, top(0) - 2.6], [-14.6, 7, -12.3, 12.5, top(0) - 1.9], [-14.2, 6.6, -11.9, 12.1, top(0) - 1.8], [-14.2, 6.6, -11.9, 12.1, top(0)]);
block(BAND, [-40, -14, -9.6, 9.8, 62], [-40, -14, -9.1, 9.3, top(-20)]);
block(BAND, [199, 219, -11.6, 12.6, 62], [199.8, 219, -10.9, 11.9, top(206)]);
block(RED, [198.4, 215, -9.4, 10.4, 58], [199.2, 215, -8.7, 9.7, top(206) - 1.6]);
block(BAND, [218, 262, -9.6, 11, 70], [218, 262, -9.3, 10.6, top(240)]);
const wall = (a, b) => { const [s0, m0] = a, [s1, m1] = b; bar(BAND, [s0, m0, road(s0) + 0.45], [s1, m1, road(s1) + 0.45], 0.4, 1.5); };
for (const [a, b] of [[[6.4, -11.7], [-14, -11.7]], [[-14, -11.7], [-14, -8.9]], [[-14, -8.9], [-40, -8.9]], [[6.4, 11.9], [-14, 11.9]], [[-14, 11.9], [-14, 9.1]], [[-14, 9.1], [-40, 9.1]], [[6.4, -11.7], [6.4, -5]], [[6.4, 11.9], [6.4, 5.8]], [[200, -10.7], [219, -10.7]], [[200, 11.7], [219, 11.7]], [[200, -10.7], [200, -5]], [[200, 11.7], [200, 5.8]], [[219, -9.1], [258, -9.1]], [[219, 10.4], [258, 10.4]]]) wall(a, b);

// The deck: planks under the road, a lattice girder at each edge, and a cross girder at each pair of rods.
const A = 5.5, B = 200.5, STEP = 2.4384, MID = 104.9, H = 4.75, rods = Array.from({ length: 81 }, (_, i) => MID + (i - 40) * STEP);
run(SHADE, A, B, OFF + H - 0.14, OFF - H + 0.14, -1.46, -1.5);
for (const k of [-1, 1]) {
  const m = OFF + k * H, girder = OFF + k * CHAIN;
  run(PAINT, A, B, m + 0.09, m - 0.09, 1.28, 1.14); run(PAINT, A, B, m + 0.09, m - 0.09, -0.12, -0.3);
  run(PAINT, A, B, girder + 0.16, girder - 0.16, 0.62, 0.5); run(PAINT, A, B, girder + 0.05, girder - 0.05, 0.55, 0);
  // A wooden rail along the top, and boards for people to walk on.
  run(WOOD, A, B, m + 0.16, m - 0.16, 1.4, 1.28); run(PLANKS, A, B, max(m - k * 0.12, girder + k * 0.2), min(m - k * 0.12, girder + k * 0.2), 0.2, 0.05);
  // The map's own road is a slab, 1.4 m thick. Dark panels around it leave only the white ironwork to see.
  run(SHADE, A, B, m - k * 0.16 + 0.02, m - k * 0.16 - 0.02, -0.1, -1.5);
  for (const s of rods) {
    const R = road(s), next = min(s + STEP, B), out = (m1, h1, m2, h2, w, h) => bar(PAINT, [s, m + k * m1, R + h1], [s, m + k * m2, R + h2], w, h);
    // Each post bulges out below the walkway and curls back under it, where it holds the beam that crosses the bridge.
    out(0.06, 1.28, 0.06, 0.1, 0.16, 0.24); out(0.06, 0.1, 0.16, -0.45, 0.16, 0.2); out(0.16, -0.45, 0.16, -1.3, 0.18, 0.2); out(0.16, -1.3, -0.15, -1.85, 0.18, 0.2); out(-0.15, -1.85, -0.75, -2.1, 0.18, 0.2);
    // It goes on as a fence that curves in at the top.
    out(0, 1.4, 0, 2.05, 0.09); out(0, 2.05, -0.12, 2.35, 0.08); out(-0.12, 2.35, -0.42, 2.55, 0.07);
    for (let j = 0; j < 4; j++) { const [a, b] = [j, j + 1].map((v) => mix(s, next, v / 4)); bar(PAINT, [a, m, road(a) - 0.15], [b, m, road(b) + 1.16], 0.035, 0.1); bar(PAINT, [a, m, road(a) + 1.16], [b, m, road(b) - 0.15], 0.035, 0.1); }
  }
  for (const h of [1.62, 1.84, 2.05, 2.3]) run(WIRE, A, B, m + 0.012 - k * (h > 2.2 ? 0.1 : 0), m - 0.012 - k * (h > 2.2 ? 0.1 : 0), h + 0.012, h - 0.012, 40);
}
// The beams across, open lattices that people see from the river, and rails along them on each side of the road.
for (const s of rods) {
  const R = road(s), w = H - 0.75;
  for (const [h, t] of [[-1.56, 0.12], [-2.1, 0.14]]) bar(PAINT, [s, OFF - w, R + h], [s, OFF + w, R + h], t, 0.2);
  for (let j = 0; j < 6; j++) { const [a, b] = [j, j + 1].map((v) => OFF - w + (2 * w * v) / 6); bar(PAINT, [s, a, R - 1.56], [s, b, R - 2.1], 0.05, 0.1); bar(PAINT, [s, a, R - 2.1], [s, b, R - 1.56], 0.05, 0.1); }
}

// Three chains, one above the other, on each side. A link is three rods long, and each rod hangs from the next chain in turn. The curve fits the scan.
const LOW = 83.45, CURVE = 0.00171, up = (s) => LOW + CURVE * (s - MID) ** 2, GAP = 0.58, SADDLE = [WEST, EASTERN], LINK = STEP * 3;
for (const k of [-1, 1]) {
  const m = OFF + k * CHAIN;
  for (let c = 0; c < 3; c++) {
    const drop = c * GAP, joints = [];
    for (let s = rods[0] + c * STEP - LINK; s < EASTERN; s += LINK) if (s > WEST + 0.5) joints.push(s);
    const line = [WEST, ...joints, EASTERN].map((s) => [s, m, up(s) - drop]);
    // Each link is a row of flat bars standing on edge, and the bars of the next one sit in its gaps.
    for (let i = 0; i + 1 < line.length; i++) for (const j of i % 2 ? [-1.5, -0.5, 0.5, 1.5] : [-2, -1, 0, 1, 2]) { const at = ([s, , h]) => [s, m + j * 0.125, h]; bar(CHAINS, at(line[i]), at(line[i + 1]), 0.05, 0.2); }
    for (const q of line.slice(1, -1)) bar(CHAINS, [q[0], m - 0.36, q[2]], [q[0], m + 0.36, q[2]], 0.24);
    // Behind the towers the chains run straight down into the rock.
    for (const [from, way, ground] of [[SADDLE[0], -1, 79.6], [SADDLE[1], 1, 80.6]]) {
      const h = up(from) - drop, far = (h - ground) / 0.5, n = 6, spot = (t) => [from + way * far * t, h + (ground - h) * t];
      for (let i = 0; i < n; i++) { const [a, b] = [spot(i / n), spot((i + 1) / n)]; for (const j of i % 2 ? [-1.5, -0.5, 0.5, 1.5] : [-2, -1, 0, 1, 2]) bar(CHAINS, [a[0], m + j * 0.125, a[1]], [b[0], m + j * 0.125, b[1]], 0.05, 0.2); if (i) bar(CHAINS, [a[0], m - 0.36, a[1]], [a[0], m + 0.36, a[1]], 0.24); }
    }
  }
  rods.forEach((s, i) => { const c = i % 3; bar(PAINT, [s, m, road(s) - 0.4], [s, m, up(s) - c * GAP], 0.07); bar(PAINT, [s, m, road(s) + 0.62], [s, m, road(s) + 0.95], 0.16); });
  // Small lights along the chains.
  for (const s of rods) bar(LAMP, [s - 0.07, m, up(s) + 0.17], [s + 0.07, m, up(s) + 0.17], 0.14);
}

// A pair of toll houses at each end, where the map has them, with leaning walls under a flat stone roof, and black lampposts on the way.
const lodge = (s, m, long, deep, R) => {
  const box = (r, h) => [s - long / 2 - r, s + long / 2 + r, m - deep / 2 - r, m + deep / 2 + r, R + h];
  block(LODGE, box(0, -0.6), box(-0.22, 2.55)); block(TRIM, box(0.1, 2.55), box(0.22, 2.75), box(0.22, 3.05)); block(BAND, box(0.08, -0.6), box(0.05, 0.4));
  for (const e of [-1, 1]) { const at = (h) => s + e * (long / 2 - 0.07 * (h + 0.6) + 0.03), q = [[-0.5, 0.05], [0.5, 0.05], [0.5, 2.1], [-0.5, 2.1]].map(([a, h]) => p(at(h), m + a, R + h)); g.quad(PAINT, ...(e > 0 ? q.toReversed() : q)); }
};
for (const [s, m, long, deep, R] of [[-69.5, 4.5, 3.4, 3.6, 80.6], [-69.5, -4, 3.4, 3.2, 80.6], [275.5, 5.1, 7.4, 4.2, 81.4], [275.5, -5, 7.4, 4.3, 81.4]]) lodge(s, m, long, deep, R);
const post = (s, m) => {
  const R = road(s); bar(BLACK, [s, m, R - 0.3], [s, m, R + 0.8], 0.3); bar(BLACK, [s, m, R + 0.8], [s, m, R + 3.6], 0.13); bar(BLACK, [s, m - 0.3, R + 3.3], [s, m + 0.3, R + 3.3], 0.06);
  const ring = (r, h) => [s - r, s + r, m - r, m + r, R + h];
  block(LAMP, ring(0.12, 3.65), ring(0.24, 4.2)); block(BLACK, ring(0.3, 4.2), ring(0.05, 4.55), ring(0.03, 4.8));
};
for (const s of [-30, -20, 222, 233]) for (const k of [-1, 1]) post(s, OFF + k * 6.4);

const [folder, out] = process.argv.slice(2);
if (folder === "--save") writeFileSync(out, glb(g));
else if (folder) {
  const dir = mkdtempSync(join(tmpdir(), "bridge-")), file = join(dir, "clifton.glb"), zero = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")).hills.low, n2 = (v) => round(v * 100) / 100;
  try {
    writeFileSync(file, glb(g));
    await addLandmark(folder, file, {
      id: "clifton-suspension-bridge", name: "Clifton Suspension Bridge", building: "w511802239", at: place(HOME, 0), by: "jasoncartwright", replaces: ["w379999559", "w379999560", "w377184301", "w377184302", "w377184303", "w377184304"],
      road: { height: n2(BASE - zero), width: 14, ends: [place(-14), place(219)], along: ROAD.map(([s, h]) => [...place(s, 0), n2(h - zero)]) },
      source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, LIDAR Composite 1 m (2022), edited by OpenCities",
      notes: "Drawn in code by site/scripts/art/clifton-bridge.mjs. The line, the road's height, the towers' size, the curve of the chains and the abutments are measured from the Environment Agency's laser scan. The 81 pairs of rods, 8 feet apart, are published. The toll houses stand where the map has them, at the scan's height. The arches, the ironwork, the lamps and all colors are estimated from openly licensed photos.",
    }, console.log);
  } finally { rmSync(dir, { recursive: true }); }
}
