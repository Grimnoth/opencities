// Draws the Transamerica Pyramid in San Francisco: the leaning struts at its foot, 43 floors of recessed windows, the two wings and the louvered spire.
//   node site/scripts/art/transamerica-pyramid.mjs places/us/san-francisco     puts it on the map
//   node site/scripts/art/transamerica-pyramid.mjs --save out.glb              only saves the drawing
// The slope, wings, struts, floor heights and window spacing: the 2023 laser scan of the US Geological Survey (CA_SanFrancisco_1_B23). Map id: OpenStreetMap.
// Windows, struts and spire: openly licensed photos on Wikimedia Commons, named in places/us/san-francisco/SOURCES.md.
// A plan counts meters from the middle of the tower: u runs east along Washington Street and v north. Heights are meters above the sea, as in the scan.
import { around, box, landmark } from "./london-kit.mjs";
import { clear, sanFrancisco } from "./san-francisco.mjs";
import { orient, simplest } from "./victorian-kit.mjs";

const { PI, cos, sin, max, min, floor } = Math;
const AT = [37.795165, -122.402775], TURN = 10;
const WALL = "concrete #dad6ca", TRIM = "stone #e0dcd1", SHADE = "concrete #c2bdb0", GLASS = "glass #2c343c", LOUVER = "metal #b9c2c9", DARK = "metal #35383b";

/** Half the width of the tower at a height, from the scan: every side leans in by 9.15 cm for each meter. */
const half = (z) => 22.85 - (z - 26) * 0.0915;
/** One leaning side. `at` counts s from its middle, and d meters out from the slope. */
const lean = (i) => { const a = (i * PI) / 2, n = [Math.round(cos(a)), Math.round(sin(a))], t = [-n[1], n[0]]; return { at: (s, z, d = 0) => [t[0] * s + n[0] * (half(z) + d), z, -(t[1] * s + n[1] * (half(z) + d))] }; };
const FACES = [0, 1, 2, 3].map(lean), FLOOR = 4.12, FIRST = 27.9, ROWS = 43, BAY = 1.49, TOP = FIRST + (ROWS - 0.5) * FLOOR, GROUND = 5;
/** The wings east and west of the slope hold elevators and stairs: [which side, how far out, v from, v to, top]. */
const WINGS = [[0, 13.65, -3.7, 3.7, 210.6], [2, 13.7, -3.75, 3.85, 209.4]];

function pyramid(d) {
  const { k } = d, { s } = k;
  FACES.forEach((f, side) => {
    const wing = WINGS.find((w) => w[0] === side), dir = side ? -1 : 1, [w0, w1] = wing ? [wing[2] * dir, wing[3] * dir].sort((a, b) => a - b) : [];
    /** The part of a strip that a wing leaves free. */
    const free = (a, b, z) => (wing && half(z) < wing[1] - 0.2 ? [[a, w0], [w1, b]] : [[a, b]]);
    // ---------- The offices: rows of windows between flared panels ----------
    if (d.simple) {
      // From far away: one pane behind a grid of panels and posts, which run up the slope in one piece.
      const y0 = FIRST - FLOOR / 2, h = (u) => (22.85 - u) / 0.0915 + 26; const w = (z) => half(z) - 0.5; s.quad(GLASS, f.at(-w(y0), y0, -0.12), f.at(w(y0), y0, -0.12), f.at(w(TOP), TOP, -0.12), f.at(-w(TOP), TOP, -0.12));
      for (let r = 0; r <= ROWS; r++) k.pane(WALL, f, -half(FIRST + (r - 0.5) * FLOOR) + 0.5, half(FIRST + (r - 0.5) * FLOOR) - 0.5, max(y0, FIRST + r * FLOOR - 3.04), min(TOP, FIRST + r * FLOOR - 1.02), 0);
      for (let i = -14; i <= 14; i++) k.pane(WALL, f, i * BAY - 0.17, i * BAY + 0.17, y0, min(TOP, h(Math.abs(i * BAY) + 0.9)), 0.03);
    } else for (let r = 0; r < ROWS; r++) {
      const mid = FIRST + r * FLOOR, y0 = mid - FLOOR / 2, y1 = mid + FLOOR / 2, lo = mid - 1.02, hi = mid + 1.08, W = half(y1) - 0.75, n = floor((2 * W) / BAY), e = (n * BAY) / 2;
      for (const [a, b] of free(-half(y0) + 0.5, half(y0) - 0.5, mid)) { k.pane(WALL, f, a, b, y0, lo, 0); k.pane(WALL, f, a, b, hi, y1, 0); }
      if (r % 2 === 0) for (const [a, b] of free(-W, W, mid)) k.block(SHADE, f, a, b, y0 - 0.04, y0 + 0.04, 0, 0.02);
      for (let i = 0; i <= n; i++) {
        const c = -e + i * BAY, out = (x) => wing && half(mid) < wing[1] - 0.2 && x > w0 - 0.6 && x < w1 + 0.6;
        // The post between two windows, which widens into the panels above and below it.
        if (!out(c)) { const [a, b] = i === 0 ? [-half(y0) + 0.5, c + 0.17] : i === n ? [c - 0.17, half(y0) - 0.5] : [c - 0.17, c + 0.17]; k.pane(WALL, f, a, b, lo, hi, 0); k.slab(TRIM, f, orient([[c - 0.1, lo - 0.1], [c + 0.1, lo - 0.1], [c + 0.34, lo - 0.85], [c, lo - 1.0], [c - 0.34, lo - 0.85]]), 0, 0.12); k.slab(TRIM, f, orient([[c - 0.1, lo - 0.1], [c + 0.1, lo - 0.1], [c + 0.1, hi + 0.3], [c, hi + 0.7], [c - 0.1, hi + 0.3]]), 0, 0.12); }
        if (i === n) continue;
        const a = c + 0.17, b = c + BAY - 0.17, g = -0.42; if (out((a + b) / 2)) { if (!out(c) || !out(c + BAY)) k.pane(WALL, f, a, b, lo, hi, 0); continue; }
        k.pane(GLASS, f, a, b, lo, hi, g); s.quad(SHADE, f.at(a, lo, 0), f.at(b, lo, 0), f.at(b, lo + 0.05, g), f.at(a, lo + 0.05, g)); s.quad(SHADE, f.at(a, hi, g), f.at(b, hi, g), f.at(b, hi, 0), f.at(a, hi, 0)); s.quad(SHADE, f.at(a, lo, 0), f.at(a, lo, g), f.at(a, hi, g), f.at(a, hi, 0)); s.quad(SHADE, f.at(b, lo, g), f.at(b, lo, 0), f.at(b, hi, 0), f.at(b, hi, g));
      }
    }
    // The corners are plain, a little proud of the windows.
    const edge = (z0, z1, w, out, m = TRIM) => { for (const g of [-1, 1]) { const p = [g * (half(z0) + out - w), g * (half(z0) + out), g * (half(z1) + out), g * (half(z1) + out - w)], y = [z0, z0, z1, z1], q = p.map((u, i) => f.at(u, y[i], out)); s.quad(m, ...(g > 0 ? q : q.reverse())); const r = [f.at(p[0], z0, -0.3), f.at(p[0], z0, out), f.at(p[3], z1, out), f.at(p[3], z1, -0.3)]; s.quad(m, ...(g > 0 ? r : r.reverse())); } };
    edge(25.8, TOP, 0.95, 0.16);

    // ---------- Above the offices: a plain band and the spire of louvers between four ribs ----------
    k.pane(WALL, f, -half(TOP), half(TOP), TOP, 210.8, 0.05); k.block(TRIM, f, -half(207), half(207), 206.9, 207.1, 0, 0.1); edge(TOP, 263.6, 0.62, 0.22);
    { const g = -0.12, lid = (z) => half(z) + g; s.quad("paint #8f9aa2", f.at(-lid(210.8), 210.8, g), f.at(lid(210.8), 210.8, g), f.at(lid(263), 263, g), f.at(-lid(263), 263, g)); s.quad(TRIM, f.at(-half(210.8), 210.8, 0.05), f.at(half(210.8), 210.8, 0.05), f.at(half(210.8), 210.8, g), f.at(-half(210.8), 210.8, g)); for (let z = 211.3; z < 258; z += 0.62) { const w = half(z) - 0.42; if (w > 0.25) k.block(LOUVER, f, -w, w, z, z + 0.3, g, 0.02); } }

    // ---------- Below them: a blank band, louvers between short flared posts, and the beam that the struts carry ----------
    k.pane(WALL, f, -half(25.8), half(25.8), 24.6, 25.84, 0.05); k.block(TRIM, f, -half(24.6), half(24.6), 24.1, 24.75, -0.4, 0.32); k.pane(DARK, f, -half(23), half(23), 22.4, 24.2, -0.6); for (let z = 22.6; z < 24.1; z += 0.3) k.block("metal #4a4743", f, -half(23), half(23), z, z + 0.1, -0.6, -0.48);
    k.block(TRIM, f, -half(21.6) - 0.3, half(21.6) + 0.3, 21, 22.5, -1.1, 0.35);
    for (let i = -2.5; i <= 2.5; i++) { const c = i * 8.95; k.slab(TRIM, f, orient([[c - 0.85, 22.4], [c + 0.85, 22.4], [c + 0.5, 23.2], [c + 0.5, 23.6], [c + 0.95, 24.2], [c - 0.95, 24.2], [c - 0.5, 23.6], [c - 0.5, 23.2]]), -0.6, 0.38); }
  });

  // ---------- The wings ----------
  for (const [side, out, v0, v1, top] of WINGS) {
    const e = side ? -1 : 1, plan = box(...(side ? [-out, -3] : [3, out]), v0, v1), z0 = 26 + (22.85 - out) / 0.0915 - 1; void e;
    for (const f of around(plan)) { if (Math.abs(f.out[0] + (side ? -1 : 1)) < 0.1) continue; k.pane(WALL, f, 0, f.long, z0, top, 0); for (let z = z0 + 2; z < top - 1; z += FLOOR) k.block(SHADE, f, 0.02, f.long - 0.02, z - 0.03, z + 0.03, 0, 0.015); for (const u of f.out[0] ? [f.long / 2] : [f.long * 0.35, f.long * 0.7]) k.block(SHADE, f, u - 0.025, u + 0.025, z0, top, 0, 0.015); d.curb(TRIM, f, 0, f.long, top, top + 0.7, -0.4, 0.04); }
    k.lid(SHADE, plan, top); if (side) d.box(DARK, -11.6, -8, 1.2, 2.8, top, top + 0.5);
  }

  // ---------- The tip ----------
  { const w = half(263.6) + 0.22, plan = (z, r) => [box(-r, r, -r, r).map(([u, v]) => [u, z, -v])][0]; s.skin(TRIM, [plan(263.4, w), plan(264.5, w * 0.72), plan(264.6, 0.3)]); k.turned("lamp #f3ead2", 0, 0, [[0.22, 264.5], [0.22, 264.95], [0.02, 265.07]], 8); }

  // ---------- The foot: struts between the tower and a ring of columns, around a glass hall ----------
  const RING = 26.75, HIGH = 22.75, LOW = 10.7, HALL = 18.4, FLOORS = [11.4, 15, 18.4]; const turn = (i, a, b) => { const n = [Math.round(cos((i * PI) / 2)), Math.round(sin((i * PI) / 2))]; return [n[0] * b - n[1] * a, n[1] * b + n[0] * a]; };
  for (let i = 0; i < 4; i++) {
    const p = (a, b, z) => [...turn(i, a, b), z];
    d.bar(TRIM, p(-RING - 0.8, RING, 10.65), p(RING + 0.8, RING, 10.65), 0.8, 0.75);
    for (let j = 0; j < 6; j++) { const low = (-3 + j) * 8.916, next = low + 8.916, up = (-2.5 + j) * 8.95, high = [up, HIGH + 0.1, 21.6]; d.bar(TRIM, p(low, RING - 0.2, 11), p(...high), 0.72, 0.75); d.bar(TRIM, p(next, RING - 0.2, 11), p(...high), 0.72, 0.75);
      // Beams run from the ring to a second row of columns, and slimmer struts rise behind the first ones.
      const inner = p(up, 20.6, 10.4); d.bar(WALL, p(low, RING, 10.4), inner, 0.42, 0.5); d.bar(WALL, p(next, RING, 10.4), inner, 0.42, 0.5); d.bar(WALL, p(up, 20.8, 10.8), p(up - 2.6, 21, 21), 0.4, 0.45); d.bar(WALL, p(up, 20.8, 10.8), p(up + 2.6, 21, 21), 0.4, 0.45); const [x, y] = turn(i, up, 20.6); k.turned(WALL, x, y, [[0.95, GROUND - 1], [0.8, 8.8], [1.1, 10.2]], 4); }
    for (let j = -3; j < 3; j++) { const [x, y] = turn(i, j * 8.916, RING); k.turned(TRIM, x, y, [[1.15, GROUND - 1], [1, 8.4], [1.25, 10.3]], 8); }
  }
  // The glass hall and the floors over it.
  for (const f of around(box(-HALL, HALL, -HALL, HALL))) { k.pane("glass #39434a", f, 0, f.long, GROUND - 1, 10.3, 0); for (let u = 0; u <= f.long; u += 3.0667) k.block(DARK, f, u - 0.06, u + 0.06, GROUND - 1, 10.3, 0, 0.12); k.block(DARK, f, 0, f.long, 8, 8.12, 0, 0.1); }
  const top = box(-20.4, 20.4, -20.4, 20.4); k.lid(SHADE, box(-21, 21, -21, 21), 10.35, true);
  for (const f of around(top)) { k.pane(GLASS, f, 0, f.long, 10.4, 21.4, 0); for (const z of FLOORS) k.block(SHADE, f, 0, f.long, z - 1, z - 0.2, 0, 0.12); for (let u = 0.5; u < f.long; u += 2.0) k.block(DARK, f, u - 0.05, u + 0.05, 10.4, 21.4, 0, 0.08); }
  k.lid(SHADE, box(-23.2, 23.2, -23.2, 23.2), 21.05, true);
}

const NOTES = "The slope, the wings, the struts, the floor heights and the window spacing are measured from the 2023 USGS laser scan. Its highest point is 265 m above the sea and 260 m above the street. The windows and the spire follow openly licensed photos, listed in SOURCES.md. The glass hall, the inner columns and the floors behind the struts are estimated.";
const options = sanFrancisco({ id: "w24222973", name: "Transamerica Pyramid", at: AT, turn: TURN, building: "w24222973", script: "transamerica-pyramid.mjs", notes: NOTES });
await landmark(pyramid, { ...options, plain: simplest(pyramid, options) });
if (process.argv[2] && process.argv[2] !== "--save") clear({ at: AT, turn: TURN, boxes: [[-27, 27, -27, 27]] });
