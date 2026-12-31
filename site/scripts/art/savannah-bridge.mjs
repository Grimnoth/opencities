// The Talmadge Memorial Bridge over the Savannah River, with two pairs of concrete towers and 132 cables.
// Its line, road heights, towers, cross beams and cables are from the 2018 USGS laser scan (GA_Statewide_B5_2018).
// The scan can't see under the road, so its girders, the lower beams and the outer piers are estimated from openly licensed photos: https://commons.wikimedia.org/wiki/Category:Talmadge_Memorial_Bridge
// Run with: node site/scripts/art/savannah-bridge.mjs places/us/savannah, then npm run roads -- places/us/savannah --extract FILE
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, shape } from "./tools.mjs";

/** Draws along a straight line between two spots in meters from the map's middle, the same as in st-louis-bridges.mjs. `s` is meters from the first, `m` meters to the left, and `h` meters above the sea. `home` is where the model's own zero is. */
function onLine([a, b], home, zero) {
  const long = hypot(b[0] - a[0], b[1] - a[1]), [e, n] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], g = shape(), flat = (s, m) => [a[0] + e * s - n * m, a[1] + n * s + e * m], [hx, hy] = flat(home, 0), p = (s, m, h) => { const [x, y] = flat(s, m); return [x - hx, h - zero, hy - y]; };
  /** Draws one solid and turns it the right way out: its corners must go around so that the outside is in front, or it is lit from the wrong side. */
  const solid = (mat, draw) => {
    const from = g.sets.get(mat)?.length ?? 0; draw(); const v = g.sets.get(mat), c = [0, 1, 2].map((j) => { let sum = 0; for (let i = from + j; i < v.length; i += 3) sum += v[i]; return (sum * 3) / (v.length - from); });
    let inside = 0;
    for (let i = from; i < v.length; i += 9) { const [x, y, z] = [0, 3, 6].map((k) => [0, 1, 2].map((j) => v[i + k + j] - c[j])); inside += x[0] * (y[1] * z[2] - y[2] * z[1]) - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0]); }
    if (inside < 0) for (let i = from; i < v.length; i += 9) for (let j = 3; j < 6; j++) [v[i + j], v[i + j + 3]] = [v[i + j + 3], v[i + j]];
  };
  return { g, p, flat, long,
    bar(mat, q, r, w, h = w) { solid(mat, () => g.bar(mat, p(...q), p(...r), w, h)); },
    /** A long solid between two distances from the middle, whose top and bottom follow the way. */
    run(mat, from, to, m0, m1, top, bottom, step = 12) {
      const k = max(1, ceil((to - from) / step)), [l, r] = [max(m0, m1), Math.min(m0, m1)], rows = Array.from({ length: k + 1 }, (_, i) => { const s = from + ((to - from) * i) / k; return [p(s, l, bottom(s)), p(s, r, bottom(s)), p(s, r, top(s)), p(s, l, top(s))]; });
      solid(mat, () => {
        for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < 4; j++) g.quad(mat, rows[i][j], rows[i][(j + 1) % 4], rows[i + 1][(j + 1) % 4], rows[i + 1][j]);
        g.quad(mat, ...rows[0]); g.quad(mat, ...rows.at(-1).toReversed());
      });
    },
    /** A block that gets narrower toward its top. Each step is [height, half its thickness, lowest m, highest m]. */
    tower(mat, s, steps) { solid(mat, () => g.skin(mat, steps.map(([h, t, m0, m1, lean = 0]) => [p(s + lean + t, m0, h), p(s + lean + t, m1, h), p(s + lean - t, m1, h), p(s + lean - t, m0, h)]))); },
  };
}

const { abs, ceil, cos, hypot, max, PI, round } = Math, CONCRETE = "concrete #cfccc2", SHADE = "concrete #b9b6ac", CABLE = "metal #e6e8e6";
/** A spot near the middle of the bridge. The line below is in meters east and north of it. */
const SPOT = [32.08852, -81.09906], LINE = [[-372.5, -535.1], [372.5, 535.95]];
/** Meters along the line, and the road's height above the sea there. */
const ROAD = [[-200, 23.73], [-150, 26.44], [-100, 29.2], [-50, 31.93], [0, 34.64], [50, 37.38], [100, 40.1], [150, 42.85], [200, 45.56], [250, 48.33], [300, 51.14], [350, 53.62], [400, 55.7], [450, 57.45], [500, 58.8], [550, 59.79], [600, 60.38], [650, 60.6], [700, 60.28], [750, 59.65], [800, 58.69], [850, 57.29], [900, 55.51], [950, 53.39], [1000, 50.86], [1050, 48.08], [1100, 45.32], [1150, 42.59], [1200, 39.84], [1250, 37.12], [1300, 34.39], [1350, 31.7], [1400, 28.93], [1450, 26.22], [1500, 23.57]];
/** The curved ways up at both ends, halfway between the two carriageways: [east, north, height], from the bottom of the south one and from the top of the north one. */
const SOUTH = [[-712, -1324, 9.3], [-726.3, -1276, 9.9], [-734.8, -1227, 10.4], [-737.2, -1177, 10.5], [-733.5, -1127.2, 10.3], [-723, -1078.4, 9.7], [-708, -1030.7, 9.15], [-687, -985.5, 9.2], [-661, -942.7, 9.9], [-632.7, -901.5, 11.05], [-603.5, -861, 12.85], [-575, -820, 15.4], [-546, -779, 18.05], [-517.4, -738.2, 20.8]];
const NORTH = [[514.5, 741.6, 20.27], [538.3, 785.6, 17.38], [560, 830.6, 14.75], [582, 875.6, 12.27], [603, 918, 10.4]];
const TOP = 127.4, TOWERS = [479.6, 815.4], MID = 0.45, W = 11.7, ENDS = [330, 964], WATER = -1;

/** Everything is drawn around the road's middle line, which lies MID meters left of LINE. */
export function talmadge(b) {
  const top = (s) => along(ROAD, s), M = (m) => m + MID;
  b.run(CONCRETE, ...ENDS, M(-W), M(W), (s) => top(s) - 0.35, (s) => top(s) - 0.75, 16);
  for (const m of [-1, 1]) {
    b.run(CONCRETE, ...ENDS, M(m * W), M(m * (W - 1.1)), (s) => top(s) - 0.3, (s) => top(s) - 1.9, 16);
    b.run(CONCRETE, ...ENDS, M(m * W), M(m * (W - 0.3)), (s) => top(s) + 0.85, (s) => top(s) - 0.3, 16);
  }
  for (let s = ENDS[0] + 4; s < ENDS[1]; s += 8.8) b.run(SHADE, s - 0.2, s + 0.2, M(-W + 1), M(W - 1), (q) => top(q) - 0.7, (q) => top(q) - 1.8, 2);
  for (const [i, t] of TOWERS.entries()) {
    const road = top(t), out = i ? 1 : -1;
    b.tower(SHADE, t, [[WATER - 4, 5.4, M(-17), M(17)], [1.5, 5.4, M(-17), M(17)]]);
    for (const m of [-1, 1]) {
      // Each leg leans out up to the road, back in to the high beam, and goes straight up from there.
      const leg = (inner, outer) => (m > 0 ? [M(inner), M(outer)] : [M(-outer), M(-inner)]);
      b.tower(CONCRETE, t, [[1.5, 3.4, ...leg(10.2, 13.7)], [road - 3, 3.15, ...leg(12.9, 16.1)], [road + 1, 3.1, ...leg(12.8, 16)], [92, 3.05, ...leg(10.5, 13.3)], [TOP, 3.05, ...leg(10.5, 13.3)]]);
      const cable = (way, far, h) => b.bar(CABLE, [t + way * far, M(m * (W - 0.2)), top(t + way * far) + 0.5], [t + way * 2.9, M(m * 11.8), h], 0.2);
      for (let k = 0; k < 17; k++) cable(-out, 20 + (k * 140) / 16, 100.5 + 24.5 * (k / 16) ** 0.86);
      for (let k = 0; k < 16; k++) cable(out, 20.5 + (k * 123.5) / 15, 101 + 24 * (k / 15) ** 0.86);
    }
    b.run(CONCRETE, t - 2.9, t + 2.9, M(-11), M(11), () => 94.1, () => 89.9, 6);
    b.run(CONCRETE, t - 2.9, t + 2.9, M(-13.2), M(13.2), () => road - 1.9, () => road - 5.6, 6);
  }
  // The outer piers, one wide column each with a longer beam on top.
  for (const s of [336, 958]) { b.tower(CONCRETE, s, [[-2, 2, M(-4.5), M(4.5)], [top(s) - 8, 1.7, M(-4), M(4)], [top(s) - 4.4, 1.7, M(-10.5), M(10.5)], [top(s) - 1.9, 1.7, M(-11), M(11)]]); }
}

if (process.argv[1]?.endsWith("savannah-bridge.mjs")) {
  const folder = process.argv[2] ?? "places/us/savannah", dir = mkdtempSync(join(tmpdir(), "savannah-bridge-")), file = join(dir, "talmadge-bridge.glb"), east = 111320 * cos((SPOT[0] * PI) / 180);
  const height = along(ROAD, 647), home = 647.5, b = onLine(LINE, home, height), place = ([x, y]) => [SPOT[0] + y / 110890, SPOT[1] + x / east].map((v) => round(v * 1e7) / 1e7), spot = (s) => place(b.flat(s, MID));
  try {
    talmadge(b); writeFileSync(file, glb(b.g));
    await addLandmark(folder, file, { id: "talmadge-bridge", name: "Talmadge Memorial Bridge", building: "w817934531", replaces: ["w1580536487", "w1580536488"], at: place(b.flat(home, 0)), by: "trxphxle", source: "https://www.usgs.gov/3d-elevation-program", credit: "US Geological Survey 3D Elevation Program", license: "ODbL-1.0", road: { height, width: 2 * W + 2, ends: ENDS.map(spot), along: [...SOUTH.map((q) => [...place(q), q[2]]), ...ROAD.map(([s, h]) => [...spot(s), h]), ...NORTH.map((q) => [...place(q), q[2]])] }, notes: "Drawn in code by site/scripts/art/savannah-bridge.mjs. Its line, road heights, towers and cables are from the 2018 US Geological Survey laser scan. The girders under the road, the lower beams and the outer piers are estimated from openly licensed photos." }, console.log);
  } finally { rmSync(dir, { recursive: true }); }
}
