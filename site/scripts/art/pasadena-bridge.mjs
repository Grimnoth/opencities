// The Colorado Street Bridge over the Arroyo Seco in Pasadena: nine concrete arches on a curve, opened in 1913.
// Its line, road heights, the ten pier positions with their refuge bays, the arches' curves and the barrier's height are from the 2023 USGS laser scan (CA_LosAngeles_1_B23).
// The spans, the ten panels in each arch and the two ribs follow the National Register nomination: https://npgallery.nps.gov/GetAsset/e11f37f9-bfe4-47a4-a457-699acb7bd3f8
// Run with: node site/scripts/art/pasadena-bridge.mjs places/us/pasadena, then npm run roads -- places/us/pasadena --extract FILE
// Only save the .glb file: GLB=/folder node site/scripts/art/pasadena-bridge.mjs
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, shape } from "./tools.mjs";

const { PI, abs, ceil, cos, hypot, max, min, round, sin } = Math;
const STONE = "concrete #cdc3ae", SHADE = "concrete #bbb19c", TRIM = "concrete #d8cfbc", IRON = "metal #4c5250", LAMP = "lamp #f1e8cf";
/** The line below is in meters east and north of SPOT, from OpenStreetMap's road. The scan puts the bridge's middle 1.35 m to its right. */
const SPOT = [34.14519, -118.1648], MID = -1.35;
const LINE = [[-273, -80], [-259, -73], [-249, -70], [-238, -67], [-227, -66], [-215, -66], [-52, -76], [-36, -77], [-21, -76], [-9, -75], [5, -73], [19, -70], [31, -68], [44, -64], [61, -58], [75, -53], [89, -46], [102, -39], [113, -32], [124, -24], [136, -16], [148, -6], [183, 30], [200, 49]];
/** Meters along the line, and the road's height above the sea there. */
const ROAD = [[30, 260.7], [40, 260.8], [50, 261], [60, 261.3], [80, 261.8], [100, 262.4], [120, 262.9], [140, 263.4], [160, 264], [180, 264.5], [200, 265], [220, 265.6], [240, 266.2], [260, 266.7], [280, 267.2], [300, 267.8], [320, 268.3], [340, 268.8], [360, 269.4], [380, 269.9], [400, 270.5], [420, 271], [440, 271.5], [460, 272.1], [480, 272.6]];
/** Each pier: meters along the line, the ground beside it, and how thick it is. */
const PIERS = [[64, 242.5, 4.6], [110, 235, 5.4], [177.5, 229, 5.4], [224, 236, 4.6], [259, 241, 3.4], [293, 243.5, 3.4], [327, 244.5, 3.4], [361, 245.5, 3.4], [396, 248, 3.4], [430, 254, 3.4]];
const HALF = 5.6, EDGE = 6.85, ENDS = [34, 457], HOME = 247, RIB = [3.95, 1.45];

/** Draws along the line. `s` is meters from its start, `m` meters to the left of the bridge's middle, and `h` meters above the sea. */
function onCurve(zero) {
  // A finer, smoother line than the map's, so the arches don't kink.
  const sum = [0]; LINE.slice(1).forEach((q, i) => sum.push(sum[i] + hypot(q[0] - LINE[i][0], q[1] - LINE[i][1])));
  const raw = (s, j) => along(sum.map((t, i) => [t, LINE[i][j]]), s), soft = (s) => [0, 1].map((j) => [-8, -4, 0, 4, 8].reduce((t, o) => t + raw(s + o, j) / 5, 0));
  const flat = (s, m) => { const [a, b] = [soft(s - 0.5), soft(s + 0.5)], l = hypot(b[0] - a[0], b[1] - a[1]), [e, n] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], [x, y] = soft(s), o = m + MID; return [x - n * o, y + e * o]; };
  const [hx, hy] = flat(HOME, 0), g = shape(), p = (s, m, h) => { const [x, y] = flat(s, m); return [x - hx, h - zero, hy - y]; };
  /** Draws one solid and turns it the right way out, by the sign of its volume. */
  const solid = (mat, draw) => {
    const from = g.sets.get(mat)?.length ?? 0; draw(); const v = g.sets.get(mat); let inside = 0;
    for (let i = from; i < v.length; i += 9) { const [x, y, z] = [0, 3, 6].map((k) => [0, 1, 2].map((j) => v[i + k + j] - v[from + j])); inside += x[0] * (y[1] * z[2] - y[2] * z[1]) - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0]); }
    if (inside < 0) for (let i = from; i < v.length; i += 9) for (let j = 3; j < 6; j++) [v[i + j], v[i + j + 3]] = [v[i + j + 3], v[i + j]];
  };
  return { g, flat,
    bar(mat, a, b, w, h = w) { g.bar(mat, p(...a), p(...b), w, h); },
    /** A long solid whose top and bottom follow the way. */
    run(mat, from, to, m0, m1, top, bottom, step = 6) {
      const k = max(1, ceil((to - from) / step - 1e-6)), [l, r] = [max(m0, m1), min(m0, m1)], rows = Array.from({ length: k + 1 }, (_, i) => { const s = from + ((to - from) * i) / k; return [p(s, l, bottom(s)), p(s, r, bottom(s)), p(s, r, top(s)), p(s, l, top(s))]; });
      solid(mat, () => { for (let i = 0; i < k; i++) for (let j = 0; j < 4; j++) g.quad(mat, rows[i][j], rows[i][(j + 1) % 4], rows[i + 1][(j + 1) % 4], rows[i + 1][j]); g.quad(mat, ...rows[0]); g.quad(mat, ...rows.at(-1).toReversed()); });
    },
    /** A block that changes toward its top. Each step is [height, half its thickness, lowest m, highest m]. */
    tower(mat, s, steps) { solid(mat, () => g.skin(mat, steps.map(([h, t, m0, m1]) => [p(s + t, m0, h), p(s + t, m1, h), p(s - t, m1, h), p(s - t, m0, h)]), { base: true })); },
    round(mat, s, m, h, r) { const [x, y, z] = p(s, m, h); g.skin(mat, [-0.95, -0.6, 0, 0.6, 0.95].map((q) => Array.from({ length: 8 }, (_, i) => { const a = (i * PI) / 4, w = r * Math.sqrt(1 - q * q); return [x + w * cos(a), y + r * q, z - w * sin(a)]; })), { base: true }); },
  };
}

export function bridge(b) {
  const top = (s) => along(ROAD, s), pier = (s) => PIERS.some(([t]) => abs(s - t) < 2.6);
  // The deck, its ledges and the low concrete railings.
  b.run(STONE, ...ENDS, -HALF, HALF, (s) => top(s) - 0.3, (s) => top(s) - 1.5);
  for (const m of [-1, 1]) {
    b.run(TRIM, ...ENDS, m * (HALF - 0.4), m * EDGE, (s) => top(s) + 0.1, (s) => top(s) - 0.45);
    b.run(STONE, ...ENDS, m * (HALF - 0.4), m * (HALF + 0.45), (s) => top(s) - 0.4, (s) => top(s) - 1.05);
    b.run(STONE, ...ENDS, m * (EDGE - 0.32), m * EDGE, (s) => top(s) + 0.38, (s) => top(s) + 0.05); b.run(TRIM, ...ENDS, m * (EDGE - 0.4), m * (EDGE + 0.06), (s) => top(s) + 1.28, (s) => top(s) + 1.05);
    for (let s = ENDS[0] + 0.7; s < ENDS[1]; s += 1.4) b.run(STONE, s - 0.32, s + 0.32, m * (EDGE - 0.28), m * (EDGE - 0.04), (q) => top(q) + 1.06, (q) => top(q) + 0.36);
    // The fence behind them, 3 m high in the scan. The city calls it temporary: https://www.cityofpasadena.net/public-works/engineering-and-construction/construction/colorado-street-bridge/
    for (let s = ENDS[0]; s <= ENDS[1]; s += 1.5) b.bar(IRON, [s, m * (EDGE - 0.52), top(s) + 0.1], [s, m * (EDGE - 0.52), top(s) + 2.95], 0.07);
    for (const h of [1.6, 2.9]) b.run(IRON, ...ENDS, m * (EDGE - 0.56), m * (EDGE - 0.48), (s) => top(s) + h + 0.06, (s) => top(s) + h);
  }
  // Nine arches, each with two ribs that carry nine rows of columns.
  for (let i = 0; i + 1 < PIERS.length; i++) {
    const [[s0, , t0], [s1, , t1]] = [PIERS[i], PIERS[i + 1]], a = s0 + t0 / 2, z = s1 - t1 / 2, c = (s0 + s1) / 2, wide = s1 - s0, large = wide > 40, k = wide > 60 ? 0.0217 : large ? 0.0305 : 0.045, crown = top(c) - (wide > 60 ? 2.6 : large ? 3.1 : 5.4), thick = wide > 60 ? 1.7 : large ? 1.4 : 1.1;
    // The scan gives the curve of the upper side. The ribs get thicker toward their feet.
    const upper = (s) => crown - k * (s - c) ** 2, lower = (s) => upper(s) - thick * (1 + 1.1 * (abs(s - c) / (wide / 2)) ** 2);
    for (const m of [-1, 1]) b.run(STONE, a, z, m * (RIB[0] - RIB[1]), m * (RIB[0] + RIB[1]), upper, lower, wide / 28);
    const panel = (z - a) / 10, under = (s) => top(s) - 1.45;
    for (let j = 1; j < 10; j++) {
      const s = a + panel * j, tall = under(s) - upper(s), w = large ? 0.42 : 0.36;
      // Beams between the ribs.
      b.run(SHADE, s - 0.3, s + 0.3, -RIB[0] + RIB[1], RIB[0] - RIB[1], (q) => upper(q) - 0.25, (q) => upper(q) - 1.05);
      if (tall < 0.4) continue;
      for (const m of [-1, 1]) {
        const at = m * RIB[0];
        b.tower(STONE, s, [[upper(s) - 0.5, w, at - 1.1, at + 1.1], [under(s) + 0.05, w, at - 1.1, at + 1.1]]);
        if (tall > 2.2) { b.tower(TRIM, s, [[upper(s) - 0.6, w + 0.16, at - 1.25, at + 1.25], [upper(s) + 0.55, w + 0.12, at - 1.22, at + 1.22]]); b.tower(TRIM, s, [[under(s) - 1.45, w + 0.02, at - 1.12, at + 1.12], [under(s) - 1.2, w + 0.15, at - 1.24, at + 1.24], [under(s) - 1.1, w + 0.15, at - 1.24, at + 1.24]]); }
      }
      b.run(SHADE, s - 0.28, s + 0.28, -HALF, HALF, (q) => top(q) - 1.3, (q) => top(q) - 2);
    }
    // Round arches from column to column under the deck: three open ones on each side of the arch. A solid wall fills the four bays at its crown.
    for (let j = 0; j < 10; j++) {
      const u = a + panel * j, v = u + panel, w = large ? 0.42 : 0.36, half = panel / 2 - w, mid = (u + v) / 2; if (j > 2 && j < 7) continue;
      const room = min(under(u), under(v)) - max(upper(u + w), upper(v - w)) - 0.35, r = min(half, max(0, room));
      for (const m of [-1, 1]) b.run(STONE, u + w - 0.05, v - w + 0.05, m * (RIB[0] - 1.1), m * (RIB[0] + 1.1), (s) => under(s) + 0.05, (s) => under(s) - 0.3 - r * (1 - Math.sqrt(max(0, 1 - ((s - mid) / half) ** 2))), panel / 16);
    }
    for (const m of [-1, 1]) b.run(STONE, a + panel * 3 - 0.3, a + panel * 7 + 0.3, m * (RIB[0] - 1.1), m * (RIB[0] + 1.1), (s) => under(s) + 0.05, (s) => upper(s) - 0.4, panel / 3);
    // Brackets under the walkway, at every column.
    for (let j = 1; j < 10; j++) { const s = a + panel * j; for (const m of [-1, 1]) b.tower(TRIM, s, [[top(s) - 2.5, 0.17, ...[m * 5, m * 5.15].sort((x, y) => x - y)], [top(s) - 1.4, 0.17, ...[m * 5, m * 6.1].sort((x, y) => x - y)], [top(s) - 0.42, 0.17, ...[m * 5, m * 6.7].sort((x, y) => x - y)]]); }
  }
  // Piers, 43 and a half feet wide, with a refuge bay and lamps on both sides of the road.
  for (const [s, ground, t] of PIERS) {
    const h = top(s), foot = ground - 4, up = h - 1.6, low = ground + (t > 4 ? 7 : 4);
    b.tower(SHADE, s, [[foot, t / 2 + 1.5, -8, 8], [ground + 1.2, t / 2 + 1.5, -8, 8], [ground + 1.8, t / 2 + 1, -7.5, 7.5]]);
    for (const m of [-1, 1]) b.tower(STONE, s, [[ground, t / 2 + 0.7, ...[m * 1.3, m * 6.9].sort((x, y) => x - y)], [low, t / 2 + 0.25, ...[m * 1.5, m * 6.63].sort((x, y) => x - y)], [up, t / 2 - 0.1, ...[m * 1.7, m * 6.5].sort((x, y) => x - y)]]);
    b.tower(SHADE, s, [[ground, t / 2 - 0.3, -2, 2], [up, t / 2 - 0.7, -2, 2]]);
    b.tower(TRIM, s, [[up - 1.3, t / 2 + 0.1, -6.75, 6.75], [up - 0.9, t / 2 + 0.4, -7.1, 7.1], [up - 0.6, t / 2 + 0.4, -7.1, 7.1]]);
    for (const m of [-1, 1]) {
      const span = (x, y) => [m * x, m * y].sort((q, r) => q - r);
      b.tower(STONE, s, [[up - 0.7, 1.1, ...span(6, 6.9)], [h - 0.4, 2.2, ...span(6, 7.95)], [h + 0.1, 2.3, ...span(6, 8)]]);
      b.tower(STONE, s, [[h + 0.1, 2.3, ...span(7.75, 8)], [h + 1.3, 2.3, ...span(7.75, 8)]]);
      for (const e of [-1, 1]) {
        b.run(STONE, s + (e < 0 ? -2.3 : 2.05), s + (e < 0 ? -2.05 : 2.3), m * 6.6, m * 7.8, () => h + 1.3, () => h + 0.05);
        // One lamp post on each side of the bay, on a stone foot: one round light at the top and four on arms below it.
        const q = s + e * 2.1, M = m * 7.3; b.tower(STONE, q, [[h + 0.1, 0.42, M - 0.42, M + 0.42], [h + 1.45, 0.36, M - 0.36, M + 0.36]]); b.bar(IRON, [q, M, h + 1.4], [q, M, h + 2], 0.36); b.bar(IRON, [q, M, h + 2], [q, M, h + 4.6], 0.17); b.round(LAMP, q, M, h + 4.85, 0.33);
        for (const [x, y] of [[0.62, 0], [-0.62, 0], [0, 0.62], [0, -0.62]]) { b.bar(IRON, [q, M, h + 3.5], [q + x, M + y, h + 3.75], 0.1); b.round(LAMP, q + x, M + y, h + 4.02, 0.27); }
      }
    }
  }
  // Closed ends with the small arched girder spans, three on each side.
  for (const [from, to, foot] of [[ENDS[0], PIERS[0][0], (s) => along([[34, 256], [50, 246], [64, 242]], s)], [PIERS.at(-1)[0], ENDS[1], (s) => along([[430, 253], [445, 258], [457, 264]], s)]]) {
    const span = (to - from) / 3;
    for (let i = 0; i < 3; i++) {
      const u = from + span * i, v = u + span, c = (u + v) / 2;
      for (const m of [-1, 1]) b.run(STONE, u, v, m * (RIB[0] - 1), m * (RIB[0] + 1.3), (s) => top(s) - 1.4, (s) => { const e = min(1, abs(s - c) / (span / 2 - 0.8)); return top(s) - 2.4 - 2.6 * (1 - Math.sqrt(1 - e * e)); }, span / 14);
      const s = from < 100 ? u : v; b.tower(STONE, s, [[foot(s) - 4, 1.1, -6.3, 6.3], [top(s) - 1.4, 0.8, -6, 6]]);
    }
  }
}

const height = along(ROAD, HOME), b = onCurve(height), east = 111320 * cos((SPOT[0] * PI) / 180), place = ([x, y]) => [SPOT[0] + y / 111320, SPOT[1] + x / east].map((v) => round(v * 1e7) / 1e7);
bridge(b);
const only = process.env.GLB, dir = only ?? mkdtempSync(join(tmpdir(), "pasadena-bridge-")), file = join(dir, "colorado-street-bridge.glb");
try {
  writeFileSync(file, glb(b.g));
  if (only) console.log(file, [...b.g.sets.values()].reduce((n, v) => n + v.length / 9, 0), "triangles");
  else await addLandmark(process.argv[2] ?? "places/us/pasadena", file, { id: "colorado-street-bridge", name: "Colorado Street Bridge", building: "w1188175312", at: place(b.flat(HOME, 0)), by: "gdilla", source: "https://www.usgs.gov/3d-elevation-program", credit: "US Geological Survey 3D Elevation Program", license: "ODbL-1.0", road: { height, width: 13.4, ends: ENDS.map((s) => place(b.flat(s, 0))), along: Array.from({ length: 46 }, (_, i) => 30 + i * 10).map((s) => [...place(b.flat(s, 0)), round(along(ROAD, s) * 100) / 100]) }, notes: "Line, road, piers, bays, arch curves and fence height are from the 2023 USGS laser scan. Spans, ribs with ten panels and piers follow the National Register nomination, https://npgallery.nps.gov/GetAsset/e11f37f9-bfe4-47a4-a457-699acb7bd3f8. The three open bays on each side of an arch, the solid crowns, the brackets and the lamps with five lights follow a photo by Mike Dillon, https://commons.wikimedia.org/wiki/File:Pasadena_Colorado_Street_Bridge_2005.jpg. The thickness of ribs and columns, the railing, the small end spans and the colors are estimated." }, console.log);
} finally { if (!only) rmSync(dir, { recursive: true }); }
