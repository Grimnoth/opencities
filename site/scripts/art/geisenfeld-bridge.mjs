// Geisenfeld's bridge over the Ilm on Münchener Straße, drawn for the map: a flat concrete bridge with a road, two raised sidewalks, steel railings with flower boxes, and a statue at its northwest corner.
// Usage, from the main folder: node site/scripts/art/geisenfeld-bridge.mjs places/de/geisenfeld
// Then run npm run roads, so the street takes the bridge's height.
// The line is from OpenStreetMap and the height of both banks from the survey office's ground model. The railing's posts, the sidewalks and the statue's place are measured on street photos by Crotaro on Mapillary (CC BY-SA 4.0). The underside is estimated.
import { stonework, put } from "./durham-kit.mjs";

const { PI, cos, sin, hypot, round, max } = Math, place = process.argv[2] ?? "places/de/geisenfeld";
// Meters east and north of a spot in town, and the height of the road above the map's lowest ground
const HOME = [48.6842, 11.613], A = [138, -319], B = [150, -354], K = 111320, KX = K * cos((HOME[0] * PI) / 180);
const long = hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / long, (B[1] - A[1]) / long], mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
const HEIGHTS = [[-7.3, 11.1], [0, 11.2], [18, 11.35], [37, 11.2], [44.5, 11.45]], TOP = 11.35;
const road = (u) => { let i = 1; while (i < HEIGHTS.length - 1 && u > HEIGHTS[i][0]) i++; const [[a, p], [b, q]] = [HEIGHTS[i - 1], HEIGHTS[i]]; return p + ((q - p) * (u - a)) / (b - a) - TOP + 0.2; };
/** `u` runs from the town's side to the south, `r` to the right of that, and `y` is meters above the road there. */
const P = (u, r, y) => { const v = u - long / 2; return [d[0] * v + d[1] * r, y, -(d[1] * v - d[0] * r)]; };
const spot = (u) => { const e = A[0] + d[0] * u, n = A[1] + d[1] * u; return [HOME[0] + n / K, HOME[1] + e / KX].map((x) => round(x * 1e6) / 1e6); };

const k = stonework(), { s } = k;
const ASPHALT = "paint #5f6064", PATH = "concrete #a9a599", KERB = "concrete #8f8c84", BEAM = "concrete #99968c", STEEL = "metal #6b625c", BOX = "paint #3c3b3a", BRONZE = "metal #3f3a35", PLINTH = "concrete #85868a", REED = "paint #8d6a52", LEAF = "paint #55703c", RED = "paint #b03a35";
/** A closed solid from its lower and upper corners, each a list of [u, r, y] in the same order. */
const solid = (m, low, high) => {
  const all = [...low, ...high].map((c) => P(...c)), c = [0, 1, 2].map((i) => all.reduce((a, q) => a + q[i], 0) / all.length);
  const face = (...q) => { const [a, b, e] = q, x = b.map((v, i) => v - a[i]), z = e.map((v, i) => v - a[i]), n = [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]]; if (n.reduce((t, v, i) => t + v * (a[i] - c[i]), 0) < 0) q.reverse(); for (let i = 1; i + 1 < q.length; i++) s.tri(m, q[0], q[i], q[i + 1]); };
  const n = low.length, [lo, hi] = [all.slice(0, n), all.slice(n)];
  face(...lo); face(...hi); for (let i = 0; i < n; i++) face(lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]);
};
/** A beam that follows the road from one spot to another, between two heights above it. */
const beam = (m, u0, u1, r0, r1, y0, y1) => solid(m, [[u0, r0, road(u0) + y0], [u1, r0, road(u1) + y0], [u1, r1, road(u1) + y0], [u0, r1, road(u0) + y0]], [[u0, r0, road(u0) + y1], [u1, r0, road(u1) + y1], [u1, r1, road(u1) + y1], [u0, r1, road(u0) + y1]]);
const run = (from, to, step, draw) => { const n = max(1, round((to - from) / step)); for (let i = 0; i < n; i++) draw(from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n, i); };
const ring = (u, r, y, a, b, n = 8) => Array.from({ length: n }, (_, i) => [u + a * cos((i / n) * 2 * PI), r + b * sin((i / n) * 2 * PI), y]);

const EDGE = 6.45, CURB = 3.8, RAIL = 6.2, STEP = 0.14, FIRST = -0.6, LAST = long + 0.6;
run(FIRST, LAST, 19, (a, b) => {
  beam(ASPHALT, a, b, -CURB, CURB, -0.6, 0);
  beam(BEAM, a, b, -EDGE + 0.5, EDGE - 0.5, -1.15, -0.6);
  for (const w of [-1, 1]) { beam(KERB, a, b, w * CURB, w * (CURB + 0.16), -0.6, STEP); beam(PATH, a, b, w * (CURB + 0.16), w * (EDGE - 0.12), -0.6, STEP); beam(BEAM, a, b, w * (EDGE - 0.12), w * (EDGE + 0.05), -0.75, STEP + 0.06); }
});
// The two abutments go down into the banks.
for (const [a, b] of [[FIRST, 1.6], [long - 1.6, LAST]]) beam(BEAM, a, b, -EDGE, EDGE, -4.2, -0.75);

for (const w of [-1, 1]) {
  const r = w * RAIL;
  run(0, long, 2.05, (a, b, i) => {
    for (const u of i ? [b] : [a, b]) { const y = road(u); solid(STEEL, ring(u, r, y + STEP, 0.055, 0.055, 6), ring(u, r, y + 1.32, 0.055, 0.055, 6)); solid(STEEL, ring(u, r, y + 1.32, 0.075, 0.075, 6), ring(u, r, y + 1.4, 0.04, 0.04, 6)); }
    beam(STEEL, a, b, r - 0.035, r + 0.035, 1.16, 1.23); beam(STEEL, a, b, r - 0.02, r + 0.02, 1.0, 1.04); beam(STEEL, a, b, r - 0.02, r + 0.02, 0.27, 0.31);
    run(a, b, 0.135, (p, _, j) => { if (j) beam(STEEL, p - 0.011, p + 0.011, r - 0.011, r + 0.011, 0.31, 1.0); });
    // A flower box hangs outside the railing in every second field, with grasses and red flowers.
    if (i % 2 || i > 16) return;
    const c = (a + b) / 2, o = r + w * 0.24, y = road(c); beam(BOX, c - 0.5, c + 0.5, o - 0.16, o + 0.16, 0.86, 1.18);
    for (let j = 0; j < 9; j++) { const u = c - 0.44 + j * 0.11, q = o + (((j * 7) % 5) - 2) * 0.05, red = j % 3 === 1, tall = red ? 0.2 : 0.38 + ((j * 5) % 4) * 0.09, lean = (((j * 3) % 5) - 2) * 0.07;
      solid(LEAF, ring(u, q, y + 1.16, 0.09, 0.09, 4), ring(u, q, y + 1.3, 0.05, 0.05, 4)); solid(red ? RED : REED, ring(u, q, y + 1.26, red ? 0.07 : 0.03, red ? 0.07 : 0.03, 4), ring(u + lean, q + w * 0.06, y + 1.2 + tall, red ? 0.05 : 0.015, red ? 0.05 : 0.015, 4)); }
  });
}

// The statue: a plain figure in a long robe, one arm raised, with a cross on a staff. It looks across the road.
{
  const u = -1.7, r = 6.95, y = road(0) - 0.25, foot = y + 2.45, f = (m, y0, a0, b0, y1, a1, b1, c0 = 0, c1 = 0) => solid(m, ring(u, r - c0, foot + y0, a0, b0), ring(u, r - c1, foot + y1, a1, b1));
  solid(PLINTH, [[u - 0.36, r - 0.36, y - 0.6], [u + 0.36, r - 0.36, y - 0.6], [u + 0.36, r + 0.36, y - 0.6], [u - 0.36, r + 0.36, y - 0.6]], [[u - 0.36, r - 0.36, foot], [u + 0.36, r - 0.36, foot], [u + 0.36, r + 0.36, foot], [u - 0.36, r + 0.36, foot]]);
  f(BRONZE, 0, 0.3, 0.27, 0.1, 0.29, 0.26); f(BRONZE, 0.1, 0.24, 0.21, 0.85, 0.22, 0.17); f(BRONZE, 0.7, 0.27, 0.22, 1.25, 0.23, 0.17); f(BRONZE, 1.25, 0.23, 0.17, 1.5, 0.12, 0.1); f(BRONZE, 1.48, 0.07, 0.07, 1.6, 0.07, 0.07, 0.01, 0.02); f(BRONZE, 1.56, 0.08, 0.09, 1.7, 0.1, 0.11, 0.02, 0.02); f(BRONZE, 1.7, 0.1, 0.11, 1.84, 0.09, 0.09, 0.02, 0.02);
  const bar = (m, a, b, w) => k.bar(m, P(u + a[0], r - a[1], foot + a[2]), P(u + b[0], r - b[1], foot + b[2]), w);
  bar(BRONZE, [0.2, 0.05, 1.36], [0.24, 0.38, 1.42], 0.13); bar(BRONZE, [0.24, 0.36, 1.42], [0.24, 0.62, 1.62], 0.09); bar(BRONZE, [-0.21, 0.03, 1.34], [-0.27, 0.12, 0.98], 0.13); bar(BRONZE, [-0.27, 0.1, 0.98], [-0.24, 0.42, 0.94], 0.09);
  bar(BRONZE, [0.24, 0.42, 0], [0.24, 0.42, 3.3], 0.045); bar(BRONZE, [-0.02, 0.42, 2.78], [0.5, 0.42, 2.78], 0.05); for (const [a, b] of [[-0.04, 2.78], [0.52, 2.78], [0.24, 3.3]]) solid(BRONZE, ring(u + a, r - 0.42, foot + b - 0.07, 0.07, 0.04, 6), ring(u + a, r - 0.42, foot + b + 0.07, 0.07, 0.04, 6));
  // The low concrete block beside it
  solid(PATH, [[-3.4, 6.5, y - 0.5], [-2.5, 6.5, y - 0.5], [-2.5, 7.1, y - 0.5], [-3.4, 7.1, y - 0.5]], [[-3.4, 6.5, y + 0.95], [-2.5, 6.5, y + 0.95], [-2.5, 7.1, y + 0.95], [-3.4, 7.1, y + 0.95]]);
}

console.log(k.count());
await put(k.save(), place, {
  id: "ilm-bridge", building: "w888284097", name: "Ilmbrücke", at: spot(long / 2), by: "Soachkatzl", source: "https://www.openstreetmap.org/way/888284097", license: "ODbL-1.0", credit: "Ilmbrücke in Geisenfeld, a model drawn for OpenCities",
  road: { height: TOP, width: 13, ends: [spot(FIRST), spot(LAST)], along: HEIGHTS.map(([u, h]) => [...spot(u), h]) },
  notes: "Drawn in site/scripts/art/geisenfeld-bridge.mjs. The line is from OpenStreetMap and the height of the banks from the survey office's ground model. Sizes and colors of the sidewalks, railings, flower boxes and statue are measured on street photos by Crotaro on Mapillary (CC BY-SA 4.0), and no part of a photo is in the model. The underside is estimated, and the statue is only a plain figure.",
});
