// Guruvayur's landmarks from the outside: original shapes drawn from OpenStreetMap outlines and openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/guruvayur.mjs OUT_FOLDER [name ...]
// Then place each on the map with `npm run landmark`. The commands are printed.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, rect, round, shape as plain } from "./tools.mjs";

/** The shared tools, with a bar whose faces look outward. */
function shape() {
  const s = plain(), bar = s.bar;
  s.bar = (m, a, b, w, h = w) => bar(m, a, b, -w, h);
  return s;
}

const COPPER = "tile #96603a", COPPER_EDGE = "tile #74482a", WOOD = "paint #46291c", SLAT = "paint #5e3825", BOARD = "paint #6a2a2c", POST = "paint #35211a";
const PLASTER = "stone #ece8df", RED = "stone #c4583c", GRANITE = "ashlar #5f5a52", GOLD = "gold #d2a243", DARK = "paint #2a201b", LATERITE = "ashlar #6a4038";

/** Turns a finished shape clockwise, in degrees, to fit an outline that isn't square to the map. */
const turned = (s, degrees) => s.turn(-degrees);

/** Adds a shape that was drawn around its own middle to a bigger one, `degrees` turned and moved east and south. */
function put(s, part, east, south, degrees = 0, up = 0) {
  part.turn(degrees);
  for (const [m, p] of part.sets) for (let i = 0; i < p.length; i += 9) {
    const at = (k) => [p[i + k] + east, p[i + k + 1] + up, p[i + k + 2] + south];
    s.tri(m, at(0), at(3), at(6));
  }
}

/** A brass finial on a ridge: a bowl, a waist, a bulb and a point. */
function kalasam(s, x, y, z, h = 1.3) {
  const r = h * 0.24;
  s.skin(GOLD, [[0.7, 0], [0.9, 0.1], [0.4, 0.22], [1, 0.38], [0.85, 0.52], [0.35, 0.64], [0.55, 0.72], [0.12, 0.86], [0.03, 1]].map(([w, t]) => round(r * w, y + h * t, 10, x, z)));
}

/** A small carved gable that looks out along +x from (x, z), with its roof running back to `back`. */
function gablet(s, x, z, back, half, y0, y1, flare = 1.12) {
  const e = x + 0.7, dark = x - 0.5;
  s.tri(DARK, [dark, y0, z + half], [dark, y0, z - half], [dark, y1, z]);
  for (const k of [1, -1]) {
    const low = [e, y0, z + k * half * flare], top = [e, y1 + 0.05, z], lowBack = [back, y0, z + k * half * flare], topBack = [back, y1 + 0.05, z];
    if (k > 0) s.quad(COPPER, lowBack, low, top, topBack); else s.quad(COPPER, low, lowBack, topBack, top);
    s.bar(BOARD, [e, y0 - 0.1, z + k * half * (flare + 0.04)], [e, y1 + 0.1, z], 0.14, 0.34);
    for (const p of [0.34, 0.62]) s.skin(POST, [[0.13, 0], [0.08, 0.3], [0.14, 0.55], [0.08, 0.8], [0.13, 1]].map(([r, t]) => round(r, mix(y0, y0 + (y1 - y0) * (1 - p) * 0.92, t), 8, x + 0.25, z + k * half * p)));
  }
  s.bar(BOARD, [x + 0.3, y0 - 0.05, z - half], [x + 0.3, y0 - 0.05, z + half], 0.16);
  s.bar(BOARD, [e, y1, z], [e, y1 + 0.75, z], 0.1);
}

/** A Kerala hall whose long side runs along x: a skirt roof, a white band, slats that lean outward, and a hipped roof that ends in carved gables. */
function hall({ long, wide, wall = RED, plinth = 0.5, skirt = 3.1, band = [4.7, 5.6], eave = 7.2, ridge = 11, dormers = [], finials = 3, open = false }) {
  const s = shape(), lean = 1.1, over = 1.7;
  s.box(GRANITE, 0, 0, long + 0.6, wide + 0.6, 0, plinth);
  if (open) {
    // The gate, from photos: a white wall behind a row of dark stone pillars, with a wooden door, drawn closed, and a small gable over it.
    const front = wide / 2 - 1.5, stone = "ashlar #3b3834";
    s.box(PLASTER, 0, -0.75, long, wide - 1.5, plinth, skirt + 0.5);
    s.box(stone, 0, front + 0.05, 3, 0.3, plinth, 3.1);
    for (const k of [-1, 1]) { s.box("paint #6b3f26", k * 0.56, front + 0.2, 1.06, 0.14, plinth + 0.1, 2.8); for (const y of [1, 1.75, 2.45]) s.box(WOOD, k * 0.56, front + 0.28, 0.96, 0.06, y, y + 0.1); }
    for (const x of [-5.7, -3.8, -1.9, 1.9, 3.8, 5.7]) { s.box(stone, x, wide / 2 - 0.1, 0.72, 0.72, plinth, 1.1); s.box(stone, x, wide / 2 - 0.1, 0.46, 0.46, 1.1, 2.7); s.box(stone, x, wide / 2 - 0.1, 0.8, 0.8, 2.7, skirt + 0.05); }
    const gable = shape();
    gablet(gable, wide / 2 + 0.95, 0, wide / 2 - 0.1, 1.3, 3.55, 5);
    put(s, gable, 0, 0, -90);
  } else s.box(wall, 0, 0, long, wide, plinth, skirt + 0.5);
  s.skin(COPPER_EDGE, [rect(0, 0, long + 2.6, wide + 2.6, skirt), rect(0, 0, long + 2.6, wide + 2.6, skirt + 0.14)], { base: true, cap: false });
  s.skin(COPPER, [rect(0, 0, long + 2.6, wide + 2.6, skirt + 0.14), rect(0, 0, long, wide, band[0])], { cap: false });
  s.skin(PLASTER, [rect(0, 0, long, wide, band[0]), rect(0, 0, long, wide, band[1])], { cap: false });
  s.skin(WOOD, [rect(0, 0, long, wide, band[1]), rect(0, 0, long + lean * 2, wide + lean * 2, eave)], { cap: false });
  for (const [l, w, turned] of [[long, wide, false], [wide, long, true]]) for (const k of [-1, 1]) {
    const at = (u, out, y) => (turned ? [k * (w / 2 + out), y, u] : [u, y, k * (w / 2 + out)]), n = Math.round(l / 0.95);
    for (let i = 0; i <= n; i++) { const t = (i / n - 0.5) * 2; s.bar(SLAT, at((t * l) / 2, 0.05, band[1]), at(t * (l / 2 + lean), lean + 0.05, eave), 0.12); }
    for (const t of [0.2, 0.4, 0.6, 0.8]) s.bar(SLAT, at(-(l / 2 + lean * t), lean * t + 0.02, mix(band[1], eave, t)), at(l / 2 + lean * t, lean * t + 0.02, mix(band[1], eave, t)), 0.06);
  }
  const L = long / 2 + over, W = wide / 2 + over, rise = ridge - eave, cut = 0.5, hy = eave + rise * cut, hl = L - W * cut, hw = W * (1 - cut);
  s.skin(COPPER_EDGE, [rect(0, 0, L * 2, W * 2, eave - 0.12), rect(0, 0, L * 2, W * 2, eave + 0.05)], { base: true, cap: false });
  s.skin(COPPER, [rect(0, 0, L * 2, W * 2, eave + 0.05), rect(0, 0, hl * 2, hw * 2, hy)], { cap: false });
  for (const k of [-1, 1]) {
    const end = shape();
    gablet(end, hl, 0, 0, hw, hy, ridge, 1);
    put(s, end, 0, 0, k > 0 ? 0 : 180);
  }
  for (const [at, side] of dormers) {
    const d = shape(), out = W * 0.62, y = eave + (rise * (W - out)) / W, h = rise * 0.52, half = h * 0.8;
    gablet(d, out, 0, out - ((h + 0.1) * W) / rise - 0.4, half, y + 0.1, y + h);
    put(s, d, at, 0, side > 0 ? -90 : 90);
  }
  for (let i = 0; i < finials; i++) kalasam(s, finials === 1 ? 0 : mix(-hl * 0.62, hl * 0.62, i / (finials - 1)), ridge - 0.05, 0);
  return s;
}

/** One big hipped roof that comes down almost to the compound wall and ends in carved gables. The long side runs along x. */
function range({ long, wide, wall = PLASTER, eave = 3.4, ridge = 10.4, finials = 4 }) {
  const s = shape(), L = long / 2 + 0.7, W = wide / 2 + 0.7, cut = 0.7, hy = mix(eave, ridge, cut), hl = L - W * cut, hw = W * (1 - cut);
  s.box(GRANITE, 0, 0, long + 0.4, wide + 0.4, 0, 0.5);
  s.box(wall, 0, 0, long - 1, wide - 1, 0.5, eave + 0.4);
  s.skin(COPPER_EDGE, [rect(0, 0, L * 2, W * 2, eave - 0.15), rect(0, 0, L * 2, W * 2, eave)], { base: true, cap: false });
  s.skin(COPPER, [rect(0, 0, L * 2, W * 2, eave), rect(0, 0, hl * 2, hw * 2, hy)], { cap: false });
  for (const k of [-1, 1]) { const end = shape(); gablet(end, hl, 0, 0, hw, hy, ridge, 1); put(s, end, 0, 0, k > 0 ? 0 : 180); }
  for (let i = 0; i < finials; i++) kalasam(s, finials === 1 ? -hl * 0.6 : mix(-hl * 0.35, hl * 0.35, i / (finials - 1)), ridge - 0.05, 0);
  return s;
}

/** A plain hall with a hipped roof, for the ones that only the map or a roof in the background shows. */
function simple(long, wide, eave = 3.2, ridge = 9) {
  const s = shape();
  s.box(PLASTER, 0, 0, long, wide, 0, eave + 0.2);
  s.skin(COPPER, [rect(0, 0, long + 1, wide + 1, eave), rect(0, 0, Math.max(0.2, long - wide), 0.1, ridge)], { base: true });
  return s;
}

/** A bell under a small roof on four white posts. */
function bellTower(s, x, z) {
  for (const i of [-1, 1]) for (const k of [-1, 1]) s.box(PLASTER, x + i * 0.95, z + k * 0.95, 0.4, 0.4, 0, 7.4);
  s.box(PLASTER, x, z, 2.5, 2.5, 7.4, 7.9);
  s.skin(COPPER, [rect(x, z, 4, 4, 7.8), rect(x, z, 0.3, 0.3, 9.6)], { base: true });
  kalasam(s, x, 9.5, z, 1);
  s.skin("copper #7a6a48", [[0.42, 5.6], [0.34, 5.85], [0.26, 6.3], [0.1, 6.5]].map(([r, y]) => round(r, y, 12, x, z)), { base: true });
  s.bar(POST, [x, 6.4, z], [x, 7.5, z], 0.07);
}

/** A flat wall that stands in the plane through `x`, facing west, from its outline in [meters south, meters up]. */
function upright(s, m, x, thick, points) {
  const flat = points.map(([u, y]) => new Vector2(u, y)), n = points.length, turn = ShapeUtils.area(flat) > 0;
  for (const [a, b, c] of ShapeUtils.triangulateShape(flat, [])) {
    const [p, q, r] = [a, b, c].map((i) => points[i]), up = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0, [f, g] = up ? [q, r] : [r, q];
    s.tri(m, ...[p, f, g].map(([u, y]) => [x, y, u]));
    if (thick) s.tri(m, ...[p, g, f].map(([u, y]) => [x + thick, y, u]));
  }
  if (thick) for (let i = 0; i < n; i++) { const [p, q] = turn ? [points[i], points[(i + 1) % n]] : [points[(i + 1) % n], points[i]]; s.quad(m, [x, p[1], p[0]], [x + thick, p[1], p[0]], [x + thick, q[1], q[0]], [x, q[1], q[0]]); }
}
const pointed = (u, w, y0, y1) => [[u - w / 2, y0], [u + w / 2, y0], [u + w / 2, y0 + (y1 - y0) * 0.6], [u + w * 0.36, y0 + (y1 - y0) * 0.82], [u, y1], [u - w * 0.36, y0 + (y1 - y0) * 0.82], [u - w / 2, y0 + (y1 - y0) * 0.6]];

/** A tiled gable roof with the ridge along x, and its end walls. */
function gabled(s, tile, wall, x0, x1, z, half, eave, ridge, over = 0.6) {
  for (const k of [-1, 1]) {
    const y = eave - (over * (ridge - eave)) / half, p = [[x0, y, z + k * (half + over)], [x1, y, z + k * (half + over)], [x1, ridge, z], [x0, ridge, z]];
    if (k > 0) s.quad(tile, ...p); else s.quad(tile, p[1], p[0], p[3], p[2]);
  }
  s.tri(wall, [x1, eave, z + half], [x1, eave, z - half], [x1, ridge - 0.05, z]);
  s.tri(wall, [x0, eave, z - half], [x0, eave, z + half], [x0, ridge - 0.05, z]);
}

const LANDMARKS = {
  // The model's middle is the middle of the temple's outline on the map, and halls stand where the map has them. Nothing inside the enclosure is modeled in detail, because filming there isn't allowed.
  "guruvayur-temple"() {
    const s = shape();
    const wall = (x0, z0, x1, z1) => { const w = Math.abs(x1 - x0) + 0.6, d = Math.abs(z1 - z0) + 0.6, x = (x0 + x1) / 2, z = (z0 + z1) / 2; s.box(RED, x, z, w, d, 0, 2.5); s.skin(PLASTER, [rect(x, z, w + 0.3, d + 0.3, 2.5), rect(x, z, w + 0.2, d + 0.2, 2.9), rect(x, z, w - 0.3, d - 0.3, 3.2)], { base: true }); };
    // East gate house with its two neighbors, all with the long side to the east.
    put(s, hall({ long: 12.6, wide: 9.3, open: true, skirt: 3.2, eave: 7.6, ridge: 11.6, dormers: [[0, 1]] }), 33.5, -26.3, 90);
    put(s, hall({ long: 11.8, wide: 9, skirt: 3.2, eave: 7.6, ridge: 11.4, dormers: [[-1.5, 1]] }), 32.1, -39.6, 90);
    put(s, hall({ long: 11.8, wide: 9, skirt: 3.2, eave: 7.6, ridge: 11.4 }), 31.9, -13.2, 90);
    // The big single roofs to the west and north, and two plain halls: the map gives their outlines, their hipped roofs and their height of 9 meters.
    put(s, range({ long: 32, wide: 13, finials: 3 }), -24.4, -26.8, 90);
    put(s, range({ long: 34, wide: 12.6, finials: 1 }), -1.4, -48, 0);
    put(s, simple(29.5, 12), 21.4, -26.5, 90);
    put(s, simple(14.6, 8.8), 29.9, -52.9);
    // The compound wall, open at the east gate.
    wall(-32.8, -44, -32.8, -7.5); wall(-32.8, -7.5, 26.6, -5.6); wall(39.4, -54.6, 39.4, -34);
    bellTower(s, 37.4, -47.1); bellTower(s, 23.4, -8.6);
    // The flagstaff, measured from a photo.
    s.skin(GOLD, [round(0.34, 0, 14, 28.1, -24.6), round(0.24, 19.6, 14, 28.1, -24.6)]);
    for (let y = 1.2; y < 19.4; y += 0.9) s.skin(GOLD, [round(0.3, y, 14, 28.1, -24.6), round(0.42, y + 0.1, 14, 28.1, -24.6), round(0.3, y + 0.24, 14, 28.1, -24.6)]);
    s.skin(GOLD, [rect(28.1, -24.6, 0.7, 0.7, 19.4), rect(28.1, -24.6, 1.5, 1.5, 19.8), rect(28.1, -24.6, 1.5, 1.5, 20), rect(28.1, -24.6, 0.5, 0.5, 20.2)], { base: true });
    kalasam(s, 28.1, 20.1, -24.6, 1.2);
    // The bronze lamp pillar in front of the gate. Its height was measured from a photo, to about 1 meter.
    s.skin(GRANITE, [round(1.1, 0, 12, 43.5, -26.3), round(0.9, 0.6, 12, 43.5, -26.3)]);
    s.skin("copper #6b5a3c", [round(0.2, 0.6, 10, 43.5, -26.3), round(0.1, 7.3, 10, 43.5, -26.3)]);
    for (let i = 0; i < 13; i++) { const y = 0.95 + i * 0.47, r = 0.85 - i * 0.042; s.skin("copper #6b5a3c", [round(r * 0.45, y, 14, 43.5, -26.3), round(r, y + 0.12, 14, 43.5, -26.3), round(r * 0.94, y + 0.16, 14, 43.5, -26.3)], { base: true }); }
    // The shrine, as a plain shape: the map gives its outline and a golden pyramid roof. No photo of it was used.
    s.box(PLASTER, -5.6, -26.8, 9, 9, 0, 4);
    s.skin(GOLD, [rect(-5.6, -26.8, 9.6, 9.4, 3.8), rect(-5.6, -26.8, 0.2, 0.2, 8)], { base: true });
    return { s };
  },
  // The covered walkways around the temple, from their outlines and heights on the map. The middle of the model is the temple's.
  "nada-walkways"() {
    const s = shape(), roof = "metal #7a3226", steel = "metal #4f6d86";
    const canopy = (long, wide, eave, ridge) => {
      const s = shape(), n = Math.max(2, Math.round(long / 6.5)), h = long / 2;
      for (const k of [-1, 1]) {
        for (const [m, up] of [[roof, 0.12], ["metal #8d8378", 0]]) {
          const q = [[-h, eave + up, (k * wide) / 2], [h, eave + up, (k * wide) / 2], [h, ridge + up, 0], [-h, ridge + up, 0]];
          if ((k > 0) === up > 0) s.quad(m, ...q); else s.quad(m, q[1], q[0], q[3], q[2]);
        }
        s.bar(roof, [-h, eave, (k * wide) / 2], [h, eave, (k * wide) / 2], 0.12, 0.3);
      }
      for (let i = 0; i <= n; i++) {
        const u = mix(0.4 - h, h - 0.4, i / n), v = wide / 2 - 1.2, y = eave + ((ridge - eave) * 2.4) / wide;
        for (const k of [-1, 1]) { s.skin(steel, [round(0.16, 0, 8, u, k * v), round(0.16, y - 0.1, 8, u, k * v)]); s.bar(steel, [u, y - 0.15, k * v], [u, ridge - 0.15, 0], 0.12, 0.2); }
        s.bar(steel, [u, y - 0.15, -v], [u, y - 0.15, v], 0.1, 0.16);
      }
      return s;
    };
    // Each as its edges: west, east, north, south, in meters from the middle. The southern one has a hole for the sacred tree.
    for (const [w, e, n, d] of [[40.8, 105.4, -35.3, -16.6], [-63.9, -54.6, -33.5, -21], [-54, 10.3, 5.5, 21.6], [20.2, 51.2, 5.5, 21.6], [-54, -37.2, -72, 5.3], [40.8, 52.3, -57.2, -35.6], [40.8, 51.4, -16.3, 5.3], [29.4, 52.4, -69.6, -57.4]]) {
      const wide = e - w, tall = d - n, flat = wide > tall || (n === -33.5);
      put(s, canopy(flat ? wide : tall, flat ? tall : wide, 9.5, 12), (w + e) / 2, (n + d) / 2, flat ? 0 : 90);
    }
    // Beside the tree the roof goes on, on both sides of the hole that the map has there.
    for (const k of [-1, 1]) for (const [m, up] of [[roof, 0.12], ["metal #8d8378", 0]]) {
      const y = (v) => 12 - (2.5 * v) / 8.05 + up, q = [[10.3, y(8.05), 13.55 + k * 8.05], [20.2, y(8.05), 13.55 + k * 8.05], [20.2, y(3.6), 13.55 + k * 3.6], [10.3, y(3.6), 13.55 + k * 3.6]];
      if ((k > 0) === up > 0) s.quad(m, ...q); else s.quad(m, q[1], q[0], q[3], q[2]);
    }
    return { s };
  },
  // The old courtyard house at the elephant camp: four wings around a court, from photos of its entrance and its court. The map gives the outline. Which side has the entrance is an estimate.
  "punnathur-kotta"() {
    const s = shape(), tile = "tile #7c4634", ochre = "stone #cf9c4c", low = "stone #7a3a30", W = 27, D = 28.5;
    const roof = (part, l, w, eave, ridge) => part.skin(tile, [rect(0, 0, l, w, eave), rect(0, 0, Math.max(0.2, l - w), 0.1, ridge)], { base: true });
    // The entrance wing has a second floor behind wooden slats.
    const front = shape();
    front.box(low, 0, 0, W - 2.4, 5.6, 0, 1.3); front.box(ochre, 0, 0, W - 2.4, 5.6, 1.3, 3.4);
    front.skin(tile, [rect(0, 0, W + 1, 9.6, 2.7), rect(0, 0, W - 2.2, 5.8, 4.4)], { base: true, cap: false });
    front.box("stone #a8583c", 0, 0, W - 2.4, 5.6, 4.3, 4.9);
    front.skin(WOOD, [rect(0, 0, W - 2.4, 5.6, 4.9), rect(0, 0, W - 0.6, 7.4, 6.5)], { cap: false });
    for (const k of [-1, 1]) for (let i = 0; i <= 26; i++) front.bar(SLAT, [(i / 26 - 0.5) * (W - 2.4), 4.9, k * 2.85], [(i / 26 - 0.5) * (W - 0.6), 6.5, k * 3.75], 0.12);
    roof(front, W + 0.6, 8.6, 6.4, 9.4);
    for (const k of [-1, 1]) for (let i = 0; i <= 10; i++) front.box(low, (i / 10 - 0.5) * (W - 0.6), k * 4.2, 0.28, 0.28, 0, 2.9);
    put(s, front, 0, D / 2 - 4.4);
    const wing = (l, w) => { const p = shape(); p.box(low, 0, 0, l, w - 2.4, 0, 1.3); p.box(ochre, 0, 0, l, w - 2.4, 1.3, 3.2); roof(p, l + 1, w + 0.6, 2.7, 6); for (const k of [-1, 1]) for (let i = 0; i <= 8; i++) p.box(low, (i / 8 - 0.5) * (l - 0.6), k * (w / 2 - 0.3), 0.26, 0.26, 0, 2.9); return p; };
    put(s, wing(D - 1, 6.4), -W / 2 + 3.6, 0, 90); put(s, wing(D - 1, 6.4), W / 2 - 3.6, 0, 90); put(s, wing(W - 1, 6.4), 0, -D / 2 + 3.6);
    s.box("brick #a8583c", 0, 0, W - 12, D - 12, 0, 0.15);
    return { s: turned(s, -12) };
  },
  // Palayur Church, from the measured parts on the map and photos. The model's middle is where the low nave meets the high one.
  "palayur-church"() {
    const s = shape(), white = "stone #eceef0", blue = "paint #4a62a8", tile = "tile #7d4a38", door = "paint #54302a";
    // The front: a wall with scrolls at the sides, three pointed doors and a cross.
    const half = [[5.6, 0.6], [5.6, 6], [5.2, 6.4], [4.9, 7.1], [4.2, 7.9], [3.1, 8.3], [3.1, 9.4], [2.3, 9.5], [1.5, 10], [0.7, 10.3], [0.4, 10.9]];
    upright(s, white, -33.6, 0.9, [...half, ...half.map(([u, y]) => [-u, y]).reverse()]);
    for (const [y, u] of [[5.2, 5.8], [6, 5.8], [8.3, 3.3], [9.4, 3.3]]) s.box(white, -33.3, 0, 1.2, u * 2, y - 0.12, y + 0.12);
    for (const u of [-5.3, -2.9, 2.9, 5.3]) s.box(white, -33.7, u, 0.35, 0.6, 0.6, u * u > 20 ? 6.9 : 9.9);
    upright(s, white, -33.75, 0.15, pointed(0, 3.2, 0.6, 6.9)); upright(s, door, -33.85, 0, pointed(0, 2.1, 0.6, 5));
    for (const u of [-4.1, 4.1]) { upright(s, white, -33.7, 0.1, pointed(u, 1.8, 0.6, 5)); upright(s, door, -33.8, 0, pointed(u, 1.25, 0.6, 3.6)); }
    s.box(white, -33.2, 0, 0.25, 0.25, 10.8, 12.4); s.box(white, -33.2, 0, 0.25, 1.1, 11.6, 11.85);
    s.box(LATERITE, -34.4, 0, 1.6, 12.4, 0, 0.3); s.box(LATERITE, -34, 0, 1.2, 12, 0.3, 0.6);
    // The low nave, the high nave, the crossing and the wings.
    s.box(white, -16.5, 0, 33, 9.4, 0, 3.6); gabled(s, tile, white, -32.7, 0, 0, 4.7, 3.6, 6.8);
    s.box(white, 9, 0, 18, 9.2, 0, 7); gabled(s, tile, white, 0, 18, 0, 4.6, 7, 12);
    s.box(white, 22.5, 0, 9, 9, 0, 8.2); s.skin(tile, [rect(22.5, 0, 10.2, 10.2, 8), rect(22.5, 0, 0.2, 0.2, 12.9)], { base: true });
    const wing = shape(); wing.box(white, 0, 0, 42, 9, 0, 5); gabled(wing, tile, white, -21, 21, 0, 4.5, 5, 7.5); put(s, wing, 22.5, -0.6, 90);
    s.box(white, 29, 0, 4, 9, 0, 5); s.skin(tile, [rect(29, 0, 5.4, 10, 4.8), rect(27, 0, 0.6, 0.6, 7.5)], { base: true });
    // The south and north ends of the wings have a stepped white gable each.
    for (const [z, k] of [[20.6, 1], [-21.8, -1]]) { const g = shape(), h = [[4.5, 0], [4.5, 5.4], [3.4, 6.2], [2.6, 7.3], [1.4, 8.7], [0.5, 9.2], [0.5, 9.9]]; upright(g, white, 0, 0.5, [...h, ...h.map(([u, y]) => [-u, y]).reverse()]); put(s, g, 22.5, z, k > 0 ? 90 : -90); }
    // The bell tower, 80 feet high: four floors with blue bands, a neck and a dome.
    const tx = 2.3, tz = 9.6;
    s.box(white, tx, tz, 4.7, 4.7, 0, 18); for (const i of [-1, 1]) for (const k of [-1, 1]) s.box(white, tx + i * 2.35, tz + k * 2.35, 0.7, 0.7, 0, 18);
    for (const y of [3.6, 7.2, 10.8, 14.4, 17.9]) for (const d of [-0.28, 0.28]) s.box(blue, tx, tz, 5.6, 5.6, y + d - 0.1, y + d + 0.1);
    for (let f = 0; f < 5; f++) for (const r of [0, 90, 180, 270]) { const w = shape(); upright(w, blue, -2.42, 0, pointed(0, 1.15, f * 3.6 + 0.9, f * 3.6 + 2.95)); upright(w, "glass #54606c", -2.47, 0, pointed(0, 0.85, f * 3.6 + 1.05, f * 3.6 + 2.75)); put(s, w, tx, tz, r); }
    s.skin(white, [round(2.7, 18, 8, tx, tz), round(2.7, 20.3, 8, tx, tz)]); s.skin(blue, [round(2.8, 20.2, 8, tx, tz), round(3.4, 20.6, 8, tx, tz), round(2.6, 21, 8, tx, tz)], { base: true });
    s.skin("stone #d5d9e2", Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * (Math.PI / 2); return round(Math.max(0.05, 2.4 * Math.cos(a)), 21 + 2.4 * Math.sin(a), 16, tx, tz); }));
    s.skin(blue, [round(0.4, 23.3, 8, tx, tz), round(0.1, 24.4, 8, tx, tz)]);
    return { s };
  },
};

const [out, ...names] = process.argv.slice(2);
if (!out) throw new Error("Say where to put the models");
mkdirSync(out, { recursive: true });
for (const name of names.length ? names : Object.keys(LANDMARKS)) writeFileSync(join(out, `${name}.glb`), glb(LANDMARKS[name]().s));
