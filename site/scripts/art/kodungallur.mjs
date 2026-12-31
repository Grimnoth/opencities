// Kodungallur's landmarks from the outside: original shapes drawn from OpenStreetMap outlines and openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/kodungallur.mjs OUT_FOLDER [name ...]
// Then place each on the map with `npm run landmark`. The middle of each model is the middle of its outline on the map.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, rect, round, shape as plain } from "./tools.mjs";

const { PI, cos, hypot, max, round: whole, sin } = Math;

/** The shared tools, with a bar whose faces look outward. */
function shape() {
  const s = plain(), bar = s.bar;
  s.bar = (m, a, b, w, h = w) => bar(m, a, b, -w, h);
  return s;
}

const TILE = "roof #74402f", RED_TILE = "roof #82402c", EDGE = "roof #4d2a20", WOOD = "paint #35231b", DARK = "paint #1f1916", DOOR = "paint #4b2c1d", BOARD = "paint #5b3a28";
const WHITE = "plaster #e4e2da", CREAM = "plaster #d9cca6", LILAC = "plaster #a9a2ad", YELLOW = "paint #c9921a", ORANGE = "paint #a8431f", STONE = "ashlar #55504a", PAVED = "stone #a6a196", GRAY = "plaster #a9a9a4", BRONZE = "metal #3c342a", GOLD = "gold #b98a34", LIME = "plaster #c9c6bc", WORN = "plaster #b4b0a5", SHADE = "stone #26221e";

/** Adds a shape that was drawn around its own middle to a bigger one, `degrees` turned and moved east and south. */
function put(s, part, east, south, degrees = 0, up = 0) {
  part.turn(degrees);
  for (const [m, p] of part.sets) for (let i = 0; i < p.length; i += 9) {
    const at = (k) => [p[i + k] + east, p[i + k + 1] + up, p[i + k + 2] + south];
    s.tri(m, at(0), at(3), at(6));
  }
}
/** A box from its edges: west, east, north, south. */
const block = (s, m, [w, e, n, d], y0, y1) => s.box(m, (w + e) / 2, (n + d) / 2, e - w, d - n, y0, y1);
/** A rectangle from its edges, as a ring for a skin. */
const ring = ([w, e, n, d], y) => rect((w + e) / 2, (n + d) / 2, e - w, d - n, y);
const grown = ([w, e, n, d], by) => [w - by, e + by, n - by, d + by];

/** A small carved gable that looks out along +x from (x, z), with its roof running back to `back`. */
function gablet(s, tile, x, z, back, half, y0, y1, spike = 0.7) {
  const e = x + 0.5, dark = x - 0.3;
  s.tri(DARK, [dark, y0, z + half], [dark, y0, z - half], [dark, y1, z]);
  for (const k of [1, -1]) {
    const low = [e, y0, z + k * half * 1.1], top = [e, y1 + 0.05, z], lowBack = [back, y0, z + k * half * 1.1], topBack = [back, y1 + 0.05, z];
    if (k > 0) s.quad(tile, lowBack, low, top, topBack); else s.quad(tile, low, lowBack, topBack, top);
    s.bar(BOARD, [e, y0 - 0.08, z + k * half * 1.14], [e, y1 + 0.08, z], 0.12, 0.26);
    s.box(BOARD, x + 0.1, z + k * half * 0.36, 0.14, 0.14, y0, mix(y0, y1, 0.6));
  }
  s.bar(BOARD, [x + 0.2, y0, z - half], [x + 0.2, y0, z + half], 0.14);
  s.bar(BOARD, [e, y1, z], [e, y1 + spike, z], 0.09);
}

/** A tiled hipped roof whose long side runs along x. `ends` says which ends have a carved gable: 1 east, -1 west. */
function hipped(tile, long, wide, eave, ridge, { ends = [], cut = 0.62 } = {}) {
  const s = shape(), hy = mix(eave, ridge, cut), L = long / 2, W = wide / 2, hw = W * (1 - cut), hl = L - W * cut, tip = L - W;
  s.skin(EDGE, [rect(0, 0, long, wide, eave - 0.16), rect(0, 0, long, wide, eave)], { base: true, cap: false });
  s.skin(tile, [rect(0, 0, long, wide, eave), rect(0, 0, hl * 2, hw * 2, hy)], { cap: false });
  const west = ends.includes(-1) ? -hl : -max(tip, 0.05), east = ends.includes(1) ? hl : max(tip, 0.05);
  s.quad(tile, [-hl, hy, hw], [hl, hy, hw], [east, ridge, 0], [west, ridge, 0]);
  s.quad(tile, [hl, hy, -hw], [-hl, hy, -hw], [west, ridge, 0], [east, ridge, 0]);
  for (const k of [-1, 1]) {
    if (ends.includes(k)) { const g = shape(); gablet(g, tile, hl, 0, hl - 0.6, hw, hy, ridge); put(s, g, 0, 0, k > 0 ? 0 : 180); }
    else if (k > 0) s.tri(tile, [hl, hy, hw], [hl, hy, -hw], [east, ridge, 0]); else s.tri(tile, [-hl, hy, -hw], [-hl, hy, hw], [west, ridge, 0]);
  }
  s.bar(EDGE, [west, ridge, 0], [east, ridge, 0], 0.22, 0.16);
  return s;
}
/** A pyramid roof with a brass finial. */
function pyramid(s, tile, x, z, w, d, eave, top, finial = 1) {
  s.skin(EDGE, [rect(x, z, w, d, eave - 0.14), rect(x, z, w, d, eave)], { base: true, cap: false });
  s.skin(tile, [rect(x, z, w, d, eave), rect(x, z, 0.12, 0.12, top)]);
  if (finial) s.skin(GOLD, [[0.22, 0], [0.1, 0.25], [0.24, 0.5], [0.08, 0.75], [0.02, 1]].map(([r, t]) => round(r * finial, top - 0.1 + t * finial, 8, x, z)));
}

/** A roof that runs around an open court, both given by their edges. Its ridge stands `inset` meters inside the outer walls. */
function around(s, tile, outer, court, { eave, ridge, inset, over = 0.9 }) {
  const [w, e, n, d] = outer, [cw, ce, cn, cd] = court, half = (a, b) => (inset ? a + Math.sign(b - a) * inset : (a + b) / 2);
  const top = [half(w, cw), half(e, ce), half(n, cn), half(d, cd)], inner = grown(court, -0.5);
  s.skin(EDGE, [ring(grown(outer, over), eave - 0.16), ring(grown(outer, over), eave)], { cap: false });
  s.skin(tile, [ring(grown(outer, over), eave), ring(top, ridge), ring(inner, eave)], { cap: false });
  s.skin(WOOD, [ring(outer, eave - 0.1), ring(grown(outer, over), eave - 0.16)], { cap: false });
  s.skin(CREAM, [ring(court, eave + 0.3), ring(court, 0)], { cap: false });
}
/** Both sides of a wall from its edges, one after another: calls `each(x, z, along, out)` at even steps, where `out` looks away from the building. */
function walk([w, e, n, d], step, each) {
  for (const [a, b, out] of [[[w, d], [e, d], [0, 1]], [[e, d], [e, n], [1, 0]], [[e, n], [w, n], [0, -1]], [[w, n], [w, d], [-1, 0]]]) {
    const count = whole(hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let i = 0; i <= count; i++) each(mix(a[0], b[0], i / count), mix(a[1], b[1], i / count), out);
  }
}
/** A dark lattice made to hold oil lamps, on all four outsides. */
function lattice(s, box, y0, y1) {
  s.skin(GRAY, [ring(box, y0), ring(box, y1)], { cap: false });
  walk(box, 0.95, (x, z, [a, b]) => s.box(WOOD, x + a * 0.08, z + b * 0.08, a ? 0.16 : 0.2, a ? 0.2 : 0.16, y0, y1));
  const rows = whole((y1 - y0) / 0.32);
  for (let i = 0; i <= rows; i++) { const y = mix(y0, y1 - 0.12, i / rows); s.skin(WOOD, [ring(grown(box, 0.2), y), ring(grown(box, 0.2), y + 0.13)], { base: false, cap: false }); s.skin(WOOD, [ring(grown(box, 0.2), y + 0.13), ring(box, y + 0.13)], { cap: false }); }
}
/** Rows of small lamp brackets on a plain wall. */
function brackets(s, box, rows, step = 1.05) { for (const y of rows) walk(box, step, (x, z, [a, b]) => s.box(DARK, x + a * 0.12, z + b * 0.12, a ? 0.24 : 0.2, a ? 0.2 : 0.24, y, y + 0.3)); }

/** A round pillar with a foot and a head. */
function pillar(s, m, x, z, r, y1, band) {
  s.skin(m, [round(r * 1.25, 0, 14, x, z), round(r * 1.25, 0.35, 14, x, z), round(r, 0.5, 14, x, z), round(r * 0.86, y1 - 0.5, 14, x, z), round(r * 1.2, y1 - 0.3, 14, x, z), round(r * 1.2, y1, 14, x, z)]);
  if (band) for (const y of [0.55, y1 - 0.95]) s.skin(band, [round(r * 1.06, y, 14, x, z), round(r * 1.06, y + 0.22, 14, x, z)]);
}
/** A lamp pillar of many bronze dishes on a stone foot. */
function lamps(s, x, z, tall, foot = 0.9, wide = 2.2) {
  s.box(STONE, x, z, wide, wide, 0, foot * 0.6); s.box(STONE, x, z, wide * 0.7, wide * 0.7, foot * 0.6, foot);
  s.skin(BRONZE, [round(0.17, foot, 10, x, z), round(0.09, tall, 10, x, z)]);
  const n = whole((tall - foot) / 0.5);
  for (let i = 0; i < n; i++) { const y = foot + 0.25 + i * 0.5, r = mix(0.72, 0.36, i / n) * (wide < 2 ? 0.7 : 1); s.skin(BRONZE, [round(r * 0.35, y, 14, x, z), round(r, y + 0.13, 14, x, z), round(r * 0.92, y + 0.18, 14, x, z)], { base: true }); }
}

/** A flat wall that looks along +x from the plane `x`, from its outline in [meters across, meters up]. Across grows toward south. */
function upright(s, m, x, thick, points) {
  const flat = points.map(([u, y]) => new Vector2(u, y)), n = points.length, line = ShapeUtils.area(flat) > 0 ? points : [...points].reverse();
  for (const t of ShapeUtils.triangulateShape(flat, [])) {
    let [p, q, r] = t.map((i) => points[i]);
    if ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0) [q, r] = [r, q];
    s.tri(m, ...[p, q, r].map(([u, y]) => [x, y, u]));
    if (thick) s.tri(m, ...[p, r, q].map(([u, y]) => [x - thick, y, u]));
  }
  if (thick) for (let i = 0; i < n; i++) { const p = line[i], q = line[(i + 1) % n]; s.quad(m, [x, p[1], p[0]], [x - thick, p[1], p[0]], [x - thick, q[1], q[0]], [x, q[1], q[0]]); }
}
const arch = (u, w, y0, y1) => { const r = w / 2; return [[u - r, y0], [u + r, y0], ...Array.from({ length: 9 }, (_, i) => [u + r * cos((i / 8) * PI), y1 - r + r * sin((i / 8) * PI)])]; };
const LOOK = { east: 0, north: 90, west: 180, south: -90 };
/** Openings on a wall that looks `way`: each is [across, width, bottom, top, material, round-headed]. `far` is how far the wall stands from the middle, and across grows to the right of someone who looks at it. */
function openings(s, x, z, way, far, list, frame = BOARD) {
  const g = shape();
  for (const [u, w, y0, y1, m = DARK, head] of list) {
    if (head) { upright(g, m, far + 0.05, 0, arch(-u, w, y0, y1)); continue; }
    if (frame) g.box(frame, far + 0.03, -u, 0.12, w + 0.24, y0 - 0.12, y1 + 0.12);
    g.box(m, far + 0.06, -u, 0.12, w, y0, y1);
  }
  put(s, g, x, z, LOOK[way]);
}

/** An open hall: a tiled roof with gables on tall round pillars. The long side runs along x. */
function pillared(long, wide, rows, across, eave, ridge) {
  const h = shape();
  h.box(STONE, 0, 0, long - 1, wide - 1, -0.5, 0.12);
  for (let i = 0; i < rows; i++) for (const k of [-1, 1]) pillar(h, i % 2 ? GRAY : "plaster #bfc0bb", mix(-1, 1, i / (rows - 1)) * (long / 2 - 1.7), k * across, 0.62, eave + 0.2);
  put(h, hipped(TILE, long + 0.6, wide + 0.6, eave, ridge, { ends: [-1, 1], cut: 0.72 }), 0, 0);
  for (const k of [-1, 1]) h.box(WOOD, 0, k * across, long - 1.6, 0.4, eave + 0.1, eave + 0.5);
  return h;
}

const LANDMARKS = {
  // The mosque as it stands since it was given back its older form in 2022, from photos of 2024 to 2026. The outline on the map is of the bigger building before that.
  // Walls, roofs, doors and windows were measured in three photos together, to about half a meter. Its place in the western part of that outline follows from where two photos were taken, to about 5 m.
  "cheraman-masjid"() {
    const s = shape(), low = [-24.2, -5.6, -7.7, 10], porch = [-5.7, -1, -3, 6.2], up = [-21.9, -7, -3, 7.6], EAVE = 3.15;
    /** Openings on one side of a box. Each starts with its middle, in the same east or south meters as the box. */
    const side = (way, [w, e, n, d], list, frame) => {
      const across = { east: (v) => -v, south: (v) => v, west: (v) => v, north: (v) => -v }[way], far = { east: e, south: d, west: -w, north: -n }[way];
      openings(s, 0, 0, way, far, list.map(([at, ...rest]) => [across(at), ...rest]), frame);
    };
    for (const b of [low, porch]) { block(s, WHITE, grown(b, 0.42), 0, 0.32); block(s, WHITE, grown(b, 0.2), 0.32, 0.85); block(s, WHITE, b, 0.85, 3.3); }
    // The lower roof leans against the upper floor on three sides. The north aisle has a small roof of its own, with a valley between them.
    const skirt = [-26, -3.8, -4.7, 11.8];
    s.skin(EDGE, [ring(skirt, EAVE - 0.18), ring(skirt, EAVE)], { base: true, cap: false });
    s.skin(TILE, [ring(skirt, EAVE), ring([up[0], up[1], -2.9, up[3]], 6.2)], { cap: false });
    put(s, hipped(TILE, 22.2, 6.6, EAVE, 6.1), -14.9, -6.2);
    // The upper floor: arched windows, a ledge, small square windows and wooden brackets under a wide roof.
    block(s, WHITE, up, 3.2, 9.6); s.skin(WHITE, [ring(grown(up, 0.08), 8.1), ring(grown(up, 0.08), 8.22)], { base: true });
    const small = (v) => [v, 0.65, 6.35, 7.35, SHADE, true], tall = (v) => [v, 0.85, 5.9, 7.85, SHADE, true], blind = (v) => [v, 0.8, 5.9, 7.85, "plaster #cfccc2", true], square = (v) => [v, 0.7, 8.5, 9.25, DARK];
    side("east", up, [small(5), tall(2.3), small(-0.4)]); side("east", up, [5, 2.4, -0.3].map(square), null);
    side("south", up, [blind(-8.9), blind(-13.3), tall(-17.7)]); side("south", up, [-9, -13.3, -17.6].map(square), null);
    side("west", up, [small(0.2), tall(2.9), small(5.4)]); side("west", up, [0.2, 2.9, 5.4].map(square), null);
    side("north", up, [tall(-9.5), small(-14.8), small(-20)]); side("north", up, [-9.6, -15, -20].map(square), null);
    for (const [way, far, spots] of [["east", -7, [1, 3.7]], ["west", 21.9, [1.5, 4.2]]]) { const g = shape(); for (const z of spots) { g.box(BOARD, far + 0.3, way === "east" ? z : -z, 0.6, 0.24, 7.95, 8.2); g.box(BOARD, far + 0.12, way === "east" ? z : -z, 0.2, 0.2, 7.3, 7.95); } put(s, g, 0, 0, LOOK[way]); }
    for (const [way, far, k] of [["north", 3, 1], ["south", 7.6, -1]]) { const g = shape(); for (const x of [-11.2, -15.5, -19.6]) { g.box(BOARD, far + 0.3, x * k, 0.6, 0.24, 7.95, 8.2); g.box(BOARD, far + 0.12, x * k, 0.2, 0.2, 7.3, 7.95); } put(s, g, 0, 0, LOOK[way]); }
    put(s, hipped(TILE, 16.9, 12.6, 9.15, 15, { ends: [1], cut: 0.66 }), -14.45, 2.3);
    for (const x of [up[0], up[1]]) for (const z of [up[2], up[3]]) s.bar(BOARD, [x, 7.9, z], [x + Math.sign(x + 14.45) * 0.95, 9.05, z + Math.sign(z - 2.3) * 0.95], 0.14);
    // The porch, with its door toward the court.
    const pz = 1.6;
    put(s, hipped(TILE, 14.6, 12.4, EAVE, 7.1, { ends: [1], cut: 0.5 }), -6.6, pz);
    side("east", porch, [[1.45, 1.25, 0.85, 3, DARK], [4.2, 1.2, 1.4, 2.75, WOOD], [-1.45, 1.1, 1.4, 2.75, WOOD]]);
    side("south", porch, [[-3.4, 1.9, 1.4, 2.8, WOOD]]); side("north", porch, [[-1.6, 1.5, 1.4, 2.8, WOOD], [-4.3, 1.1, 0.85, 2.95, DOOR]]);
    s.box(DOOR, -0.88, 1.45, 0.1, 1.2, 0.9, 1.9);
    for (let i = 0; i < 3; i++) s.box(PAVED, -0.1 + i * 0.32, 1.45, 0.64, 1.7, 0, 0.72 - i * 0.24);
    for (const k of [-1, 1]) s.bar("stone #77736a", [-0.6, 0.86, 1.45 + k * 1.05], [1, 0.2, 1.45 + k * 1.05], 0.3, 0.3);
    // Doors and windows of the lower floor. No photo shows its north side, so that wall stays plain.
    side("east", low, [[8.2, 1.4, 1.4, 2.7, WOOD], [-6.7, 1.3, 0.85, 2.95, DOOR]]);
    side("west", low, [-1.4, 3.2, 7.7].map((z) => [z, 1.25, 0.85, 2.95, DOOR]));
    side("south", low, [...[-16.5, -11.7, -6.9].map((x) => [x, 1.25, 0.85, 2.95, DOOR]), [-20.4, 2.6, 1.1, 2.8, CREAM]]);
    for (const x of [-16.5, -11.7, -6.9]) for (let i = 0; i < 2; i++) s.box(WHITE, x, 10.6 + i * 0.4, 1.8, 0.8, 0, 0.6 - i * 0.3);
    const placed = shape();
    put(placed, s, -3, 0); block(placed, PAVED, [-31.4, 13.4, -12.6, 13.4], -0.6, 0.12);
    return placed;
  },
  // Kodungallur Bhagavathy Temple: the long low cloister, the raised roofs over it, and the pillared halls on its north side.
  "bhagavathy-temple"() {
    const s = shape(), t = RED_TILE;
    // Heights and places of the cloister, its roofs and its west side were measured in two photos of 2024 that show the southwest corner and the west side.
    const main = [-24, 1.7, 3, 29.3];
    block(s, STONE, grown(main, 0.35), -0.6, 0.36);
    s.skin("paint #4a2a26", [ring(grown(main, 0.2), 0.36), ring(grown(main, 0.2), 0.86)], { cap: false }); s.skin(WOOD, [ring(grown(main, 0.24), 0.8), ring(grown(main, 0.24), 0.9), ring(main, 0.9)], { cap: false });
    s.skin(CREAM, [ring(main, 0.86), ring(main, 2.05)], { cap: false });
    walk(main, 2.5, (x, z, [a, b]) => s.box(WOOD, x + a * 0.04, z + b * 0.04, a ? 0.12 : 0.22, a ? 0.22 : 0.12, 0.86, 2.05));
    brackets(s, grown(main, 0.2), [0.5], 1.25); brackets(s, main, [1.22], 0.83);
    around(s, t, main, [-19, -3.3, 8, 24.3], { eave: 1.95, ridge: 3.85, over: 1.05 });
    // The doors on the west, north and east sides, drawn closed.
    s.box(DOOR, -24.1, 18.7, 0.34, 1.5, 0.12, 1.9); s.box(DOOR, -11.3, 2.9, 1.8, 0.34, 0.12, 1.9); s.box(DOOR, 1.8, 13.2, 0.34, 1.6, 0.12, 1.9);
    // Small carved gables near the corners of the roof.
    for (const [x, z, a] of [[-24.3, 27.8, 180], [-23, 29.6, -90], [-24.3, 3.8, 180], [-22.7, 2.7, 90], [0, 29.6, -90]]) { const g = shape(); gablet(g, t, 0, 0, -2.4, 0.95, 2.7, 4.1, 0.45); put(s, g, x, z, a); }
    // The shrines stand inside. Only their roofs are drawn, as they look over the cloister in photos.
    block(s, CREAM, [-15, -10, 10, 15], 0, 5.3); pyramid(s, t, -12.5, 12.5, 7.2, 7.2, 5.2, 8.1, 1.1);
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { const u = (i / 3 - 0.5) * 4.6; s.bar(BOARD, [-12.5 + u, 4.4, 12.5 + k * 2.5], [-12.5 + u * 1.3, 5.2, 12.5 + k * 3.4], 0.16); s.bar(BOARD, [-12.5 + k * 2.5, 4.4, 12.5 + u], [-12.5 + k * 3.4, 5.2, 12.5 + u * 1.3], 0.16); }
    block(s, CREAM, [-9.4, -5, 15.4, 23], 0, 4.4); put(s, hipped(t, 10.6, 6, 4.3, 6.6, { ends: [-1] }), -7.2, 19.4, 90);
    block(s, CREAM, [-17.4, -9, 19.5, 22.1], 0, 4); put(s, hipped(t, 9.6, 3.8, 3.9, 5.5, { ends: [-1], cut: 0.3 }), -13.8, 20.8);
    for (const z of [16, 18, 20, 22]) s.skin(GOLD, [[0.18, 0], [0.07, 0.2], [0.18, 0.4], [0.02, 0.8]].map(([r, h]) => round(r, 6.5 + h, 8, -7.2, z)));
    // The raised roofs over the northern entrance: a wide one with carved gables, and a tower with slats that lean outward.
    s.skin(WOOD, [rect(-11.3, 5.8, 9, 4.6, 3.4), rect(-11.3, 5.8, 10.4, 6, 4.3)], { cap: false });
    put(s, hipped(t, 11.6, 7, 4.2, 6, { ends: [1] }), -11.3, 5.8);
    { const g = shape(); gablet(g, t, 0, 0, -3, 1.5, 4.5, 6, 0.6); put(s, g, -11.3, 2.7, 90); }
    s.box(CREAM, -11.3, 7.2, 5, 4.4, 4.6, 5.7);
    s.skin(DARK, [rect(-11.3, 7.2, 5, 4.4, 5.6), rect(-11.3, 7.2, 6.6, 6, 6.9)], { cap: false });
    for (let i = 0; i <= 8; i++) for (const k of [-1, 1]) { const u = i / 4 - 1; s.bar(BOARD, [-11.3 + u * 2.5, 5.6, 7.2 + k * 2.25], [-11.3 + u * 3.3, 6.9, 7.2 + k * 3.05], 0.12); s.bar(BOARD, [-11.3 + k * 2.55, 5.6, 7.2 + u * 2.2], [-11.3 + k * 3.35, 6.9, 7.2 + u * 3], 0.12); }
    put(s, hipped(t, 7.8, 6.8, 6.9, 8.6), -11.3, 7.2);
    // The hall in front of it, and the gable hall with thick round pillars.
    for (const x of [-15.2, -7.4]) for (const z of [2, -4.6]) pillar(s, YELLOW, x, z, 0.5, 3.1, ORANGE);
    put(s, hipped(t, 11.4, 10.4, 3, 6.5, { ends: [-1, 1], cut: 0.8 }), -11.3, -1, 90);
    const hall = shape();
    for (const k of [-1, 1]) {
      for (let i = 0; i < 4; i++) pillar(hall, YELLOW, -6.6 + i * 4.4, k * 3.3, 0.58, 5, ORANGE);
      const low = [[-8.2, 5, k * 4.7], [8.2, 5, k * 4.7], [8.2, 8.3, 0], [-8.2, 8.3, 0]], under = low.map(([x, y, z]) => [x, y - 0.18, z]);
      if (k > 0) { hall.quad(t, ...low); hall.quad(YELLOW, under[1], under[0], under[3], under[2]); } else { hall.quad(t, low[1], low[0], low[3], low[2]); hall.quad(YELLOW, ...under); }
      hall.box(YELLOW, 0, k * 3.3, 15.4, 0.5, 5, 5.5);
      for (const x of [-8.2, 8.2]) hall.bar(x > 0 ? YELLOW : EDGE, [x, 4.95, k * 4.75], [x, 8.25, 0], 0.22, 0.42);
    }
    for (const k of [-1, 1]) { const g = shape(); const m = k > 0 ? YELLOW : t; g.box(YELLOW, 7.4, 0, 0.3, 7.6, 5, 5.5); g.tri(m, [7.6, 5.5, 3.9], [7.6, 5.5, -3.9], [7.6, 8.15, 0]); put(hall, g, 0, 0, k > 0 ? 0 : 180); }
    put(s, hall, -11.3, -13.6, 90);
    // Open pavilions on slim pillars: one big roof on the west side, and two in a row on the east side.
    for (const z of [-19, -14, -5, 1.4]) for (const x of [-24.4, -15.6]) pillar(s, YELLOW, x, z, 0.2, 5.1, ORANGE);
    put(s, hipped(RED_TILE, 23.2, 10.4, 5, 8.2, { ends: [-1], cut: 0.8 }), -19.9, -9.4, 90);
    for (const [n, d] of [[-20.6, -10], [-9.4, 1]]) {
      const w = -6.6, e = 4.7, x = (w + e) / 2, z = (n + d) / 2;
      for (const a of [w + 0.7, x, e - 0.7]) for (const b of [n + 0.8, d - 0.8]) pillar(s, YELLOW, a, b, 0.2, 4.3, ORANGE);
      put(s, hipped(t, e - w, d - n, 4.2, 7.2, { cut: 0.8 }), x, z);
      if (n < -20) { const g = shape(); gablet(g, t, 0, 0, -2.2, 1.6, 4.7, 6.3, 0.4); put(s, g, x, n + 1.7, 90); }
    }
    // The hall on the east side, from its outline on the map, with the pillars that the other halls have.
    for (const x of [5.5, 11.2, 17]) for (const z of [10.8, 15.7]) pillar(s, YELLOW, x, z, 0.34, 3.9, ORANGE);
    put(s, hipped(t, 16.4, 8.4, 3.8, 7.2, { ends: [1] }), 10, 13.2);
    // The walled shrine to the northeast: a big pyramid roof behind a yellow wall with lamp brackets, and a lower wing with small gables.
    const wall = [14.4, 26.8, -21.3, -5.1], wing = [9, 14.4, -21.3, -5.1];
    block(s, YELLOW, wall, 0, 2.5); s.skin(t, [ring(grown(wall, 0.45), 2.45), ring(grown(wall, -0.8), 3.1)], { base: true }); brackets(s, wall, [0.7, 1.3, 1.9]);
    pyramid(s, t, 20.4, -13.2, 10.6, 10.6, 3, 9.4, 1.1);
    block(s, GRAY, wing, 0, 2.7); brackets(s, wing, [0.9, 1.6]); put(s, hipped(t, 17.6, 7.4, 2.6, 5.4, { ends: [-1, 1] }), 11.7, -13.2, 90);
    { const g = shape(); gablet(g, t, 0, 0, -2.6, 1.3, 3.2, 5.2, 0.5); put(s, g, 8.9, -13.2, 180); }
    put(s, hipped(t, 11, 3.6, 3, 4.6), 3.6, -7.2);
    for (const x of [-0.6, 8]) for (const z of [-8.2, -6.3]) pillar(s, YELLOW, x, z, 0.2, 3, ORANGE);
    // The tall lamp pillar in front, measured in a photo.
    lamps(s, -11.3, -29.6, 7.6);
    // A lower one stands in front of the west door.
    lamps(s, -30, 19.4, 4.4, 0.7, 1.4);
    return s;
  },
  // Thiruvanchikulam Temple: a square cloister behind a dark lattice for lamps. Its gate tower and its two pillared halls are models of their own.
  "thiruvanchikulam-temple"() {
    const s = shape(), t = TILE, ringed = [-23.4, 23.4, -24.3, 24.3];
    block(s, STONE, grown(ringed, 0.75), -0.6, 0.5); block(s, STONE, grown(ringed, 0.45), 0.5, 1);
    s.skin(YELLOW, [ring(grown(ringed, 0.3), 1), ring(grown(ringed, 0.3), 1.35)], { cap: false }); s.skin(STONE, [ring(grown(ringed, 0.3), 1.35), ring(ringed, 1.4)], { cap: false });
    lattice(s, ringed, 1.4, 3.75);
    around(s, t, ringed, [-15.5, 11.1, -18.9, 16.3], { eave: 3.75, ridge: 6.3, over: 1.1 });
    // The wider eastern wing has a second roof over the first, as in the photo from the hall in front of it.
    s.skin(WOOD, [rect(17.2, 0, 5.4, 27, 5.6), rect(17.2, 0, 5.4, 27, 6.7)], { cap: false }); put(s, hipped(t, 29.4, 7.6, 6.6, 9.2, { ends: [-1, 1] }), 17.2, 0, 90);
    for (const [x, z, a] of [[-23.4, -20.6, 180], [-23.4, 20.6, 180], [-23.4, 0, 180], [-19.6, -24.3, 90], [19.6, -24.3, 90], [-19.6, 24.3, -90], [19.6, 24.3, -90], [23.4, 0, 0]]) { const g = shape(); gablet(g, t, 0, 0, -2, 1.5, 4.3, 6.4, 0.6); put(s, g, x, z, a); }
    // A small porch with a door, drawn closed, on the east and west sides.
    for (const k of [-1, 1]) { const g = shape(); g.box(STONE, 24.6, 0, 2, 3.6, 0, 0.9); g.box(DOOR, 23.75, 0, 0.3, 1.5, 0.9, 3.2); for (const z of [-1.4, 1.4]) g.box(STONE, 25.2, z, 0.35, 0.35, 0.9, 3.1); g.box(STONE, 26, 0, 0.8, 2, 0, 0.45); put(s, g, 0, 0, k > 0 ? 0 : 180); }
    // The shrines inside have their outlines from the map. Their roofs are plain, because photos show only their tops.
    block(s, CREAM, [-9.3, 5.3, -5, 4.2], 0, 5); put(s, hipped(t, 16, 10.4, 4.9, 7.6), -2, -0.4);
    block(s, "paint #9c4632", [-6.6, 2.6, -2.8, 2], 5, 7.9); put(s, hipped(t, 11, 6.6, 7.8, 10.2), -2, -0.4);
    for (const x of [-4, 0]) s.skin(GOLD, [[0.26, 0], [0.1, 0.3], [0.26, 0.55], [0.03, 1.1]].map(([r, h]) => round(r, 10.1 + h, 8, x, -0.4)));
    block(s, CREAM, [-10.3, 9.9, 7.2, 13.9], 0, 3.8); put(s, hipped(t, 21.4, 7.9, 3.7, 6.8), -0.2, 10.55);
    lamps(s, 28.6, -1.2, 4.6, 0.8);
    return s;
  },
  // The temple's eastern gate tower, three roofs high, with the pillared hall between it and the cloister. Its shutters are drawn closed.
  "thiruvanchikulam-gate"() {
    const s = shape(), t = TILE, tower = shape();
    tower.box(STONE, 0, 0, 15.8, 10.8, -0.6, 1.1); tower.box(WHITE, 0, 0, 15, 10, 1.1, 5.2);
    for (const k of [-1, 1]) {
      tower.box(STONE, 0, k * 5.1, 8.4, 1.2, 0, 1.1); tower.box(WHITE, 0, k * 5.1, 7.6, 0.9, 1.1, 5.2);
      for (let i = 0; i < 12; i++) { const x = (i / 11 - 0.5) * 14.6; if (Math.abs(x) > 1.4) tower.box(WHITE, x, k * (Math.abs(x) < 3.8 ? 5.65 : 5.1), 0.42, 0.42, 1.1, 4.7); }
      tower.box(DARK, 0, k * 5.55, 1.9, 0.1, 0, 3.9); for (const u of [-0.48, 0.48]) tower.box(DOOR, u, k * 5.62, 0.86, 0.08, 0.05, 3.3);
    }
    for (const k of [-1, 1]) for (let i = 0; i < 7; i++) tower.box(WHITE, k * 7.6, (i / 6 - 0.5) * 9.4, 0.42, 0.42, 1.1, 4.7);
    for (const [l, w, y] of [[15, 10, 4.3], [11.6, 7.2, 8]]) for (const i of [-1, 1]) for (const k of [-1, 1]) for (const [a, b] of [[1, 1], [0.55, 1], [1, 0.4]]) tower.bar(BOARD, [i * (l / 2) * a, y, k * (w / 2) * b], [i * (l / 2 + (a === 1 ? 1 : 0)) * (a === 1 ? 1 : a), y + 0.75, k * (w / 2 + (b === 1 ? 1 : 0)) * (b === 1 ? 1 : b)], 0.16);
    const skirt = (l, w, y0, L, W, y1) => { tower.skin(EDGE, [rect(0, 0, L, W, y0 - 0.16), rect(0, 0, L, W, y0)], { base: true, cap: false }); tower.skin(t, [rect(0, 0, L, W, y0), rect(0, 0, l, w, y1)], { cap: false }); };
    skirt(11.8, 7.4, 5, 17.6, 12.6, 6.7);
    for (const k of [-1, 1]) { const p = shape(); p.skin(EDGE, [rect(0, 0, 9.4, 3, 5.1), rect(0, 0, 9.4, 3, 5.26)], { base: true, cap: false }); p.skin(t, [rect(0, 0, 9.4, 3, 5.26), rect(0, -k * 1.4, 7, 0.1, 6.6)]); put(tower, p, 0, k * 5.4); }
    tower.box(WHITE, 0, 0, 11.6, 7.2, 6.4, 8.7); for (const k of [-1, 1]) for (const x of [-2.4, 0, 2.4]) tower.box(DARK, x, k * 3.62, 1.5, 0.08, 7.1, 8.2);
    skirt(8.4, 4.8, 8.6, 14, 9.6, 10.1);
    tower.box(WOOD, 0, 0, 8.2, 4.6, 9.9, 10.9); put(tower, hipped(t, 10.8, 7, 10.8, 13.2, { ends: [-1, 1] }), 0, 0);
    for (const k of [-1, 1]) { const g = shape(); gablet(g, t, 0, 0, -2.6, 1.4, 11.4, 13.1, 0.8); put(tower, g, 0, k * 3, -90 * k); }
    for (const x of [-2.4, 0, 2.4]) tower.skin(GOLD, [[0.2, 0], [0.08, 0.25], [0.2, 0.5], [0.03, 1]].map(([r, h]) => round(r, 13.2 + h, 8, x, 0)));
    put(s, tower, 4.8, 0.1, 90);
    put(s, pillared(15.3, 8.4, 4, 2.7, 5.2, 9), -6, -0.1, 90);
    return s;
  },
  // The bigger hall at the temple's western entrance.
  "thiruvanchikulam-hall"() {
    const s = pillared(15.5, 10.4, 4, 3.6, 5.6, 10);
    return s;
  },
  // Pallippuram Fort: a six-sided tower without a roof. The map gives its outline, and photos its openings, its two steps in the wall and its lean.
  "pallippuram-fort"() {
    const s = shape(), outer = [[-3.3, -9.3], [-9.7, -1.7], [-6.4, 7.6], [3.4, 9.3], [9.8, 1.8], [6.4, -7.5]], n = 6, thick = 1.8;
    // Each face, from its left corner to its right one as seen from outside, is made of pieces around its openings.
    // The lowest part is upright, because people on foot would walk up a wall that leans.
    const spot = (i, t, y, inside, step) => {
      const a = outer[i], b = outer[(i + 1) % n], k = (inside ? 1 - thick / 8.4 : 1 - step / 8.4) * (1 - 0.0115 * Math.max(0, y - 2.8)), p = [mix(a[0], b[0], t) * k, mix(a[1], b[1], t) * k];
      return [p[0], y, -p[1]];
    };
    const piece = (i, m, t0, t1, y0, y1, step) => {
      const c = (y) => [spot(i, t0, y, 0, step), spot(i, t0, y, 1), spot(i, t1, y, 1), spot(i, t1, y, 0, step)], low = c(y0), top = c(y1);
      s.quad(m, low[3], low[0], top[0], top[3]); s.quad(WORN, low[1], low[2], top[2], top[1]);
      s.quad(m, low[0], low[1], top[1], top[0]); s.quad(m, low[2], low[3], top[3], top[2]); s.quad(WORN, top[3], top[0], top[1], top[2]); s.quad(WORN, low[0], low[3], low[2], low[1]);
    };
    const long = 9.9;
    for (let i = 0; i < n; i++) {
      const front = i === 2, rows = [[-0.6, front ? 0.9 : 2.8, 0, 0], ...(front ? [[0.9, 2.45, 1.5, 0], [2.45, 2.8, 0, 0]] : []), [2.8, 3.5, 0.9, 0], [3.5, 6.4, 0, 0], [6.4, 6.6, 0, 0.3], [6.6, 7.9, 1.3, 0.3], [7.9, 8.6, 0, 0.3], [8.6, 10.2, 1, 0.55]];
      for (const [y0, y1, gap, step] of rows) {
        const m = y0 >= 8.6 ? WORN : LIME;
        if (!gap) piece(i, m, 0, 1, y0, y1, step); else { const g = gap / 2 / long; piece(i, m, 0, 0.5 - g, y0, y1, step); piece(i, m, 0.5 + g, 1, y0, y1, step); }
      }
    }
    // The floor inside, a gate of iron bars in the northern side, and its steps.
    const floor = outer.map(([e, u]) => [e * 0.8, -u * 0.8]).reverse();
    s.skin(PAVED, [floor.map(([x, z]) => [x, -0.5, z]), floor.map(([x, z]) => [x, 0.9, z])]);
    const a = outer[2], b = outer[3], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], turn = (Math.atan2(mid[1], mid[0]) * 180) / PI, far = hypot(...mid) - 0.5, g = shape();
    upright(g, WORN, far + 0.52, 0.2, [[-1.05, 0.9], [-0.75, 0.9], ...arch(0, 1.5, 1.7, 2.45).slice(2).reverse(), [0.75, 0.9], [1.05, 0.9], [1.05, 2.75], [-1.05, 2.75]]);
    for (let i = 0; i <= 8; i++) g.box(DARK, far + 0.1, (i / 8 - 0.5) * 1.45, 0.05, 0.05, 0.9, 2.45);
    for (const y of [0.95, 1.6, 2.3]) g.box(DARK, far + 0.1, 0, 0.06, 1.5, y, y + 0.07);
    for (let i = 0; i < 3; i++) g.box(PAVED, far + 0.75 + i * 0.35, 0, 0.7, 2, -0.4, 0.9 - i * 0.3);
    for (const k of [-1, 1]) g.box(LIME, far + 1.1, k * 1.25, 1.3, 0.45, -0.4, 1.1);
    put(s, g, 0, 0, turn);
    return s;
  },
  // The old church beside the basilica: a white front with scrolls in the way of Portuguese churches, and a plain tiled hall. Drawn with the front to the east, then turned.
  "old-church"() {
    const s = shape(), m = "plaster #d3d8e2", trim = "plaster #e6e8ec", front = 13;
    const half = [[5.45, 0], [5.45, 6.9], [5.6, 7.1], [5.5, 7.8], [4.9, 8], [4.3, 7.4], [3.7, 7.9], [3.1, 8.9], [2.3, 9.3], [2.2, 9.7], [1.4, 10], [0.9, 10.3], [0.8, 11], [0.4, 11.45]];
    upright(s, m, front, 1, [...half, ...half.map(([u, y]) => [-u, y]).reverse()]);
    const f = front + 0.02;
    for (const [y, u, h] of [[4.1, 5.5, 0.36], [6.85, 5.5, 0.3], [9.25, 2.4, 0.24]]) s.box(trim, f, 0, 0.7, u * 2, y, y + h);
    for (const u of [-5.1, -2.05, 2.05, 5.1]) { s.box(trim, f, u, 0.55, 0.62, 0, 1); for (const d of [-0.17, 0.17]) { s.box(trim, f, u + d, 0.4, 0.2, 1, 4.1); s.box(trim, f, u + d, 0.36, 0.2, 4.45, 6.85); if (Math.abs(u) < 3) s.box(trim, f, u + d, 0.32, 0.2, 7.15, 9.25); } }
    upright(s, trim, f + 0.08, 0, arch(0, 2.2, 0, 3.4)); upright(s, DARK, f + 0.1, 0, arch(0, 1.7, 0, 3.1));
    for (const u of [-3.55, 3.55]) upright(s, trim, f + 0.04, 0, arch(u, 1.1, 0.7, 2.6));
    for (const u of [-0.55, 0.55]) s.box(DARK, f, u, 0.1, 0.75, 5, 5.7);
    s.skin(GOLD, [0, 1].map((k) => round(0.62, 0, 16).map(([a, , b]) => [f + 0.05 + k * 0.08, 8.1 + a, b])));
    s.box(trim, front - 0.5, 0, 0.16, 0.16, 11.3, 12.6); s.box(trim, front - 0.5, 0, 0.16, 0.85, 12, 12.17);
    // The hall behind it. Its side doors and windows are plain, because no photo shows them well.
    const back = -13, w = 5.1, eave = 4.6, ridge = 7.6;
    s.box(WHITE, (back + front - 1) / 2, 0, front - 1 - back, w * 2, -0.5, eave);
    for (const k of [-1, 1]) { const y = eave - 0.3, p = [[back - 0.5, y, k * (w + 0.6)], [front - 1, y, k * (w + 0.6)], [front - 1, ridge, 0], [back - 0.5, ridge, 0]]; if (k > 0) s.quad(RED_TILE, ...p); else s.quad(RED_TILE, p[1], p[0], p[3], p[2]); }
    s.tri(WHITE, [back, eave - 0.1, -w], [back, eave - 0.1, w], [back, ridge - 0.05, 0]);
    for (const way of ["south", "north"]) openings(s, 0, 0, way, w, [-8, -3, 2, 7].map((u) => [u, 1, 1.8, 3.2, WOOD]));
    return s.turn(22);
  },
};

const [out, ...names] = process.argv.slice(2);
if (!out) throw new Error("Say where to put the models");
mkdirSync(out, { recursive: true });
for (const name of names.length ? names : Object.keys(LANDMARKS)) writeFileSync(join(out, `${name}.glb`), glb(LANDMARKS[name]()));
