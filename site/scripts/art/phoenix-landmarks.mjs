// Phoenix's old Capitol, St. Mary's Basilica, the Rosson House, the 1929 City Hall and Courthouse, the Luhrs Tower, the Orpheum Theatre and Chase Field.
// Original geometry from OpenStreetMap outlines, the USGS laser scan of 2020 (AZ_MaricopaPinal_1_2020), written descriptions and, for three of them, openly licensed photos.
// Run with: node --experimental-strip-types site/scripts/art/phoenix-landmarks.mjs places/us/phoenix [id ...]
// Only save .glb files: GLB=/folder node --experimental-strip-types site/scripts/art/phoenix-landmarks.mjs [id ...]
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, abs, cos, sin, max, min, round } = Math;
const GRANITE = "ashlar #8f8a84", TUFA = "stone #c3b5a2", CREAM = "stone #e2d6b9", SAND = "stone #cdb795", STUCCO = "stone #b9a387", PALE = "stone #d8c6a4";
const TRIM = "stone #ddd3bf", GLASS = "glass #3f4a4e", DOOR = "paint #54392b", LOUVER = "paint #6b5a49", TILE = "slate #a4573f", COPPER = "copper #a8704f";
const BRICK = "brick #8d4b3b", WOOD = "paint #e6dfcf", SHEET = "metal #7f6d62", GREEN = "copper #7f9a8a", FLAT = "concrete #bdb8ae", DARK = "metal #55595a";

// Plans are [east, north] in meters from the first corner of the building's outline on the map. Heights are from the street.
const poly = (x, n, r, count, turn = 0) => Array.from({ length: count }, (_, i) => { const a = turn + (i * 2 * PI) / count; return [x + r * cos(a), n + r * sin(a)]; });
const up = ([e, n], y) => [e, y, -n];

/** An opening with a sill. `rise` is the height of its arch. */
const opening = (k, f, u, r, wide, own) => ({
  u0: u - wide / 2, u1: u + wide / 2, y0: r.y, y1: r.y + r.tall, deep: r.deep ?? 0.28, arch: Boolean(r.arch), rise: wide / 2, side: r.side ?? TRIM,
  fill(h, d) {
    if (own) own(h, d);
    else if (!r.open) k.pane(r.fill ?? GLASS, f, h.u0, h.u1, h.y0, h.y1, d);
    if (!r.bare) k.block(r.side ?? TRIM, f, h.u0 - 0.1, h.u1 + 0.1, r.y - 0.16, r.y, 0, 0.1);
  },
});
/** Walls with rows of openings, spread evenly along each side. A row is { y, tall, wide, arch, fill, deep }. */
function walls(k, m, p, base, top, pitch, rows = [], { skip = () => false, least = 2.4 } = {}) {
  for (const f of sides(p)) {
    const half = f.long / 2, n = f.long < least ? 0 : max(1, round(f.long / pitch)), step = f.long / max(1, n), holes = [];
    for (const r of rows) for (let j = 0; j < n; j++) { const u = -half + step * (j + 0.5); if (!skip(f, u, r.y)) holes.push(opening(k, f, u, r, min(r.wide, step - 0.4))); }
    k.wall(m, f, -half, half, base, top, 0, holes);
  }
}
const cornice = (k, p, y, out = 0.3, m = TRIM) => k.ledge(m, p, [[0, y - 0.45], [out, y - 0.2], [out, y], [0, y + 0.04]]);
/** A flat roof behind a low wall. */
function deck(k, m, p, y, tall, floor = FLAT) {
  const q = grow(p, -0.35);
  k.s.skin(m, [lift(p, y), lift(p, y + tall), lift(q, y + tall), lift(q, y)], { cap: false });
  k.lid(floor, p, y + 0.02);
}
/** A gable roof over x0..x1, n0..n1. Its ridge runs along `axis`. `hip` moves each end of the ridge in. */
function gable(k, m, wall, [x0, x1, n0, n1], y, top, axis, { hip = 0, eave = 0.4 } = {}) {
  const long = axis === "x", e = eave, [a0, a1, b0, b1] = long ? [x0, x1, n0, n1] : [n0, n1, x0, x1], mid = (b0 + b1) / 2, low = y - (e * (top - y)) / (mid - b0), h = hip ? hip : 0, o = hip ? e : e * 0.6;
  const at = (a, b, z) => up(long ? [a, b] : [b, a], z), face = (mat, ...c) => { const list = long ? c : c.reverse(); list.length === 4 ? k.s.quad(mat, ...list) : k.s.tri(mat, ...list); };
  const A = at(a0 - (hip ? 0 : o) + h, mid, top), B = at(a1 + (hip ? 0 : o) - h, mid, top), c = [at(a0 - o, b0 - e, low), at(a1 + o, b0 - e, low), at(a1 + o, b1 + e, low), at(a0 - o, b1 + e, low)];
  face(m, c[0], c[1], B, A); face(m, c[2], c[3], A, B);
  if (hip) { face(m, c[1], c[2], B); face(m, c[3], c[0], A); return; }
  face(wall, at(a1, b0, y), at(a1, b1, y), at(a1, mid, top - 0.02)); face(wall, at(a0, b1, y), at(a0, b0, y), at(a0, mid, top - 0.02));
  // Seen from below, the eaves need an underside.
  face(wall, A, B, c[1], c[0]); face(wall, B, A, c[3], c[2]);
}
/** Piers standing out from the walls, between the windows. */
function piers(k, m, p, y0, y1, pitch, wide, out, least = 6) {
  for (const f of sides(p)) { if (f.long < least) continue; const n = round(f.long / pitch); for (let i = 0; i <= n; i++) { const u = max(-f.long / 2 + wide / 2, min(f.long / 2 - wide / 2, -f.long / 2 + (i * f.long) / n)); k.block(m, f, u - wide / 2, u + wide / 2, y0, y1, 0, out); } }
}

/** A window with a painted frame and two sashes. */
const framed = (k, f, u, y, tall, wide, frame, more = {}) => opening(k, f, u, { y, tall, deep: 0.3, side: TRIM, ...more, }, wide, (h, d) => {
  k.pane(frame, f, h.u0, h.u1, h.y0, h.y1, d);
  const mid = (h.y0 + h.y1) / 2;
  for (const [a, b] of [[h.y0 + 0.09, mid - 0.05], [mid + 0.05, h.y1 - 0.09]]) k.pane(GLASS, f, h.u0 + 0.1, h.u1 - 0.1, a, b, d + 0.03);
});
/** A handrail on short posts. */
function rail(k, m, f, u0, u1, y, tall, d = 0) { k.row(m, f, u0, u1, 0.5, 0.22, y, y + tall - 0.2, d - 0.27, d - 0.05); k.block(m, f, u0, u1, y + tall - 0.2, y + tall, d - 0.34, d + 0.02); }

function capitol(k) {
  // The building of 1901: a granite ground floor with arched windows, two tufa floors between pilasters, and a cream cornice and parapet.
  const ROCK = "ashlar #b3a68d", TUFF = "ashlar #d1a87c", SMOOTH = "stone #d9b68c", EDGE = "stone #f0d8ae", TEAL = "paint #2f5750", OAK = "paint #b57a42", RUST = "paint #8c4f3a", DOME = "copper #7a4c3f", WHITE = "stone #efece6";
  const main = [[0, -56.6], [20.4, -56.6], [20.4, -40], [21.3, -40], [21.3, -17.5], [20.4, -17.5], [20.4, 0], [0, 0]], porch = box(21.3, 24.8, -36.8, -20);
  const whole = [[0, -56.6], [20.4, -56.6], [20.4, -40], [21.3, -40], [21.3, -36.8], [24.8, -36.8], [24.8, -20], [21.3, -20], [21.3, -17.5], [20.4, -17.5], [20.4, 0], [0, 0]];
  const back = sides(porch)[1], front = back.long / 2;
  for (const f of sides(main)) {
    const half = f.long / 2, center = f.out[0] > 0.8 && f.mid[0] > 21, n = f.long < 5 ? 0 : round(f.long / 4.3), step = f.long / max(1, n);
    // Beside the portico there is one window on each side.
    const spots = (center ? [-half + 1.6, half - 1.25] : Array.from({ length: n }, (_, j) => -half + step * (j + 0.5))).filter((u) => { const [x, , z] = f.at(u, 0, 0.3); return !(x < 0 && -z > -38.4 && -z < -19); });
    k.wall(ROCK, f, -half, half, 0, 4.6, 0, spots.map((u) => framed(k, f, u, 1.1, 2.3, 1.45, TEAL, { arch: true, side: ROCK, bare: true })));
    k.wall(TUFF, f, -half, half, 4.6, 11.9, 0, spots.flatMap((u) => [framed(k, f, u, 5, 2.7, 1.3, TEAL), framed(k, f, u, 9.4, 1.95, 1.3, TEAL)]));
    for (const u of spots) { k.block(SMOOTH, f, u - 0.95, u + 0.95, 7.95, 8.15, 0, 0.2); k.slab(SMOOTH, f, [[u - 0.95, 8.15], [u + 0.95, 8.15], [u, 8.7]], 0, 0.18); }
    if (!center) for (let j = 0; j <= n && n; j++) { const u = max(-half + 0.45, min(half - 0.45, -half + step * j)), [x, , z] = f.at(u, 0, 0.3); if (x < 0 && -z > -38.6 && -z < -18.8) continue; k.block(SMOOTH, f, u - 0.42, u + 0.42, 4.9, 11.4, 0, 0.16); k.block(SMOOTH, f, u - 0.55, u + 0.55, 11.4, 11.9, 0, 0.26); }
  }
  // The portico: three arches in the ground floor, six columns, solid outer bays, and a deep balcony with three doors between them.
  for (const [i, f] of sides(porch).entries()) if (i !== 3) k.wall(ROCK, f, -f.long / 2, f.long / 2, 0, 4.6, 0, i === 1 ? [-3.06, 0, 3.06].map((u) => opening(k, f, u, { y: 0.05, tall: 3.3, arch: true, deep: 1.8, side: ROCK, bare: true }, 1.85, (h, d) => { k.pane(OAK, f, h.u0, h.u1, h.y0, h.y1, d); for (const a of [-0.42, 0.42]) k.pane(GLASS, f, u + a - 0.3, u + a + 0.3, 0.9, 2.2, d + 0.03); })) : []);
  k.lid(SMOOTH, porch, 4.6);
  k.ledge(SMOOTH, whole, [[0, 4.5], [0.16, 4.58], [0.16, 4.88], [0, 4.94]]);
  for (const s of [-1, 1]) { const n = -28.4 + s * 6.5; k.s.skin(TUFF, [lift(box(21.3, 23.4, n - 1.9, n + 1.9), 4.6), lift(box(21.3, 23.4, n - 1.9, n + 1.9), 11.9)], { cap: false }); }
  k.wall(SMOOTH, back, -4.6, 4.6, 8.3, 11.9, -1.45, [-3.06, 0, 3.06].map((u) => opening(k, back, u, { y: 9.45, tall: 1.85, deep: 0.25, bare: true }, 1.75, (h, d) => { k.pane(TEAL, back, h.u0, h.u1, h.y0, h.y1, d); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) k.pane(GLASS, back, h.u0 + 0.08 + i * 0.55, h.u0 + 0.56 + i * 0.55, h.y0 + 0.08 + j * 0.88, h.y0 + 0.9 + j * 0.88, d + 0.03); })));
  k.lid(SMOOTH, box(21.3, 23.35, -33, -23.8), 8.3, true);
  for (const u of [-3.06, 0, 3.06]) { k.block(TEAL, back, u - 0.95, u + 0.95, 4.6, 7.9, -3.49, -3.4); k.pane(GLASS, back, u - 0.85, u + 0.85, 6.9, 7.8, -3.37); for (const a of [-0.43, 0.43]) k.pane(OAK, back, u + a - 0.4, u + a + 0.4, 4.65, 6.75, -3.37); }
  for (let i = 0; i < 6; i++) { const [x, , z] = back.at(-front + 0.75 + (i * (2 * front - 1.5)) / 5, 0, -0.75); k.square(SMOOTH, x, -z, [[0.66, 4.6], [0.66, 5]]); k.turned(SMOOTH, x, -z, [[0.6, 5], [0.54, 5.2], [0.46, 11.3], [0.58, 11.45]], 16); k.square(SMOOTH, x, -z, [[0.66, 11.45], [0.66, 11.9]]); }
  k.lid(EDGE, box(21.3, 24.8, -36.8, -20), 11.9, true);
  // The cornice and the parapet with its round openings run around everything.
  k.ledge(EDGE, whole, [[0, 11.9], [0.12, 11.95], [0.12, 12.75], [0.4, 12.85], [0.8, 13.05], [0.8, 13.3], [0, 13.4]]);
  k.ledge(EDGE, whole, [[0, 13.4], [0, 14.7], [0.14, 14.78], [0.14, 15.05], [-0.4, 15.05]]);
  for (const f of sides(whole)) {
    if (f.long < 3 || f.out[0] < -0.8 || (f.out[0] > 0.8 && f.mid[0] > 23)) continue;
    const n = max(1, round(f.long / 4.3)), step = f.long / n;
    for (let j = 0; j < n; j++) { const u = -f.long / 2 + step * (j + 0.5); k.hoop(EDGE, f, [u, 14.1], [[0.48, 0], [0.48, 0.09], [0.34, 0.09], [0.34, 0.02]], 16); k.hoop(DARK, f, [u, 14.1], [[0.34, 0.03], [0.01, 0.03]], 16); }
    for (let j = 0; j <= n; j++) { const u = max(-f.long / 2 + 0.4, min(f.long / 2 - 0.4, -f.long / 2 + step * j)); k.block(EDGE, f, u - 0.4, u + 0.4, 13.4, 14.8, 0, 0.13); }
  }
  k.lid(FLAT, porch, 15.03);
  k.s.skin(FLAT, [lift(grow(main, -0.35), 15.03), lift(grow(main, -6.8), 16.7)]);
  for (const n of [-12.5, -44.6]) { const q = box(7.6, 15.6, n - 5, n + 5); k.s.skin(FLAT, [lift(q, 15.4), lift(q, 17)], { cap: false }); gable(k, GLASS, FLAT, [7.6, 15.6, n - 5, n + 5], 17, 19.8, "n", { hip: 3.5, eave: 0.1 }); }
  // The pediment, with rust-colored scrolls on a cream field.
  gable(k, FLAT, EDGE, [15, 24.8, -37.6, -19.2], 13.4, 17.2, "x", { eave: 0 });
  k.slab(EDGE, back, [[-9.2, 13.35], [9.2, 13.35], [0, 17.15]], 0, 0.15);
  for (const s of [-1, 1]) k.s.bar(EDGE, back.at(s * 9.3, 13.4, 0.4), back.at(0, 17.2, 0.4), 0.85, 0.45);
  const ring = (u, y, r, from = 0, to = 1) => k.hoop(RUST, back, [u, y], [[r, 0.15], [r, 0.2], [r - 0.13, 0.2], [r - 0.13, 0.15]], 18, from, to);
  ring(0, 15.1, 0.5); k.hoop(RUST, back, [0, 15.1], [[0.2, 0.19], [0.01, 0.19]], 10); ring(0, 16, 0.25);
  for (const s of [-1, 1]) for (const [u, y, r] of [[1.5, 14.75, 0.8], [1.5, 14.75, 0.42], [3.1, 14.5, 0.62], [3.1, 14.5, 0.3], [4.4, 14.25, 0.45], [5.4, 14.05, 0.32], [6.2, 13.95, 0.22]]) ring(s * u, y, r, 0.8, 1.68);
  // The dome, and Winged Victory as a plain figure 16 feet tall on a white ball.
  const x = 11.4, n = -29;
  k.turned(TUFF, x, n, [[9.1, 15.6], [9.1, 17.8], [9.35, 17.95], [9.35, 18.2], [8.2, 18.25]], 40);
  k.turned(SHEET, x, n, [[8.2, 18.2], [8.2, 18.9]], 40);
  k.turned(DOME, x, n, [[8, 18.9], [7.35, 19.6], [6.4, 20.7], [5.2, 21.6], [4, 22.2], [2.8, 22.65], [1.6, 22.95], [0.8, 23.1], [0.8, 23.2]], 40);
  k.turned(WHITE, x, n, [[0.25, 23.15], [0.5, 23.4], [0.5, 23.65], [0.3, 23.85], [0.32, 24], [0.42, 24.9], [0.3, 25.6], [0.44, 26.3], [0.16, 26.6], [0.24, 26.85], [0.2, 27.15], [0.05, 27.25]], 12);
  k.s.bar(WHITE, [x + 0.1, 26.3, -n - 0.3], [x + 0.6, 26.7, -n + 0.9], 0.18); k.s.bar(WHITE, [x + 0.6, 26.6, -n + 0.9], [x + 0.6, 27.9, -n + 1], 0.15);
  for (const [a, b] of [[0.4, 1.7], [1, 1.5], [1.6, 1.2]]) k.s.bar(WHITE, [x - 0.2, 25.9, -n - 0.2], [x - a, 26.2 + b, -n - 1.3], 0.5, 0.1);
  // The west wing of 1919, and the one of 1939 that made the building an H.
  const link = box(-19, 0, -38.3, -18.9), west = [[-40.2, -55], [-18.9, -55], [-18.9, -3.2], [-40.2, -3.2]], ROWS = [{ y: 5.3, tall: 2.1, wide: 1.3 }, { y: 9.3, tall: 2.3, wide: 1.3 }, { y: 13.4, tall: 2.1, wide: 1.3 }];
  const joint = (f, u) => { const [e, , z] = f.at(u, 0, 0.3); return e > -19 && -z > -38.3 && -z < -18.9; };
  for (const p of [link, west]) { walls(k, ROCK, p, 0, 4.2, 3.4, [{ y: 1.2, tall: 1.9, wide: 1.3 }], { skip: p === link ? (f) => Math.abs(f.out[0]) > 0.8 : joint }); walls(k, TUFF, p, 4.2, 18, 3.4, ROWS, { skip: p === link ? (f) => Math.abs(f.out[0]) > 0.8 : joint }); cornice(k, p, 17.4, 0.35); deck(k, TUFF, p, 18, 0.7); }
  walls(k, TUFF, box(-26, -18, -37.5, -29), 18, 22.2, 4);
  k.lid(FLAT, box(-26, -18, -37.5, -29), 22.2);
}

function basilica(k) {
  const x = -11.7, CREAM = "stone #dabaae", TRIM = "stone #e8d7cb", PINK = "stone #cb9688", TAN = "stone #c9a67e", PATINA = "copper #5f7469", CAP = "copper #a3b0a2", BROWN = "copper #6d4c3c", IRON = "metal #3d3a38";
  // The nave, on its raised basement, with buttresses between tall round-headed windows.
  const nave = box(-22.9, -0.5, -27.4, -4.4), cross = box(-25.6, 0.8, -4.4, 5), side = (f) => Math.abs(f.out[0]) < 0.8;
  walls(k, CREAM, nave, 0, 13.6, 4.6, [{ y: 0.8, tall: 1.5, wide: 1.5 }, { y: 5.4, tall: 5.6, wide: 2, arch: true }], { skip: side });
  k.ledge(TRIM, nave, [[0, 3], [0.15, 3.1], [0.15, 3.3], [0, 3.4]]);
  for (const f of sides(nave)) if (!side(f)) for (let i = 0; i <= 5; i++) { const u = -f.long / 2 + 0.4 + (i * (f.long - 0.8)) / 5; k.block(CREAM, f, u - 0.4, u + 0.4, 0, 8, 0, 1); k.block(CREAM, f, u - 0.35, u + 0.35, 8, 12, 0, 0.5); }
  gable(k, TILE, CREAM, [-22.9, -0.5, -28, 4.2], 13.6, 18.5, "n", { eave: 0.5 });
  walls(k, CREAM, cross, 0, 13.7, 9, [{ y: 0.8, tall: 1.5, wide: 1.5 }, { y: 5.4, tall: 5.8, wide: 2.4, arch: true }], { skip: side });
  gable(k, TILE, CREAM, [-25.6, 0.8, -4.4, 5], 13.7, 15.7, "x", { eave: 0.15 });
  for (const e of [-25.2, 0.4]) { const f = sides(box(e - 0.35, e + 0.35, -4.4, 5))[e < x ? 3 : 1]; k.slab(CREAM, f, [[-4.7, 13.6], [4.7, 13.6], [4.7, 14.5], [3.2, 14.7], [2.2, 15.7], [-2.2, 15.7], [-3.2, 14.7], [-4.7, 14.5]], -0.6, 0.12); }
  k.s.box(CREAM, x, -4.6, 14.4, 0.8, 13.5, 18.9);
  // The skylight over the crossing.
  k.turned(CREAM, x, -0.4, [[3.1, 16.5], [3.1, 19.1], [3.3, 19.2], [3.3, 19.4]], 8);
  k.turned(GLASS, x, -0.4, [[3, 19.4], [2.6, 20], [1.8, 20.6], [0.8, 21]], 16);
  k.turned(CREAM, x, -0.4, [[0.5, 21], [0.5, 21.5], [0.1, 21.9]], 8);
  // The eight-sided apse, lower rooms beside it, and the two-floor cloister across the back.
  const apse = [[-19.4, 5], [-4, 5], [-4, 10.6], [-7.9, 15.7], [-15.5, 15.7], [-19.4, 10.6]], rooms = box(-29.1, 0.4, 5, 13.3), back = box(-29.8, 0.4, 13.3, 16.9);
  walls(k, CREAM, apse, 8, 12.7, 4, [{ y: 9.7, tall: 2, wide: 1.2, arch: true }], { skip: (f) => f.out[1] < -0.8 });
  cornice(k, apse, 12.7, 0.2);
  for (const f of sides(apse)) k.s.tri(TILE, f.at(-f.long / 2, 12.7, 0.3), f.at(f.long / 2, 12.7, 0.3), up([x, 7.4], 17.8));
  walls(k, CREAM, rooms, 0, 8.8, 4, [{ y: 0.8, tall: 1.5, wide: 1.3 }, { y: 4.8, tall: 2.6, wide: 1.3, arch: true }], { skip: side });
  for (const [a, b] of [[-29.1, -19.4], [-4, 0.4]]) { k.s.quad(TILE, up([b, 13.3], 8.9), up([a, 13.3], 8.9), up([a, 5], 11.9), up([b, 5], 11.9)); for (const [e, l] of [[a, 1], [b, 0]]) { const t = [up([e, 13.3], 8.8), up([e, 5], 8.8), up([e, 5], 11.9)]; k.s.tri(CREAM, ...(l ? t : t.reverse())); } }
  walls(k, CREAM, back, 0, 8.8, 3, [{ y: 0.1, tall: 3.1, wide: 2.1, arch: true, fill: LOUVER, deep: 1.6, side: CREAM, bare: true }, { y: 4.7, tall: 3, wide: 2.1, arch: true, fill: LOUVER, deep: 1.6, side: CREAM, bare: true }], { skip: (f) => f.out[1] < 0.8 });
  k.s.quad(TILE, up([0.7, 17.3], 8.6), up([-30.1, 17.3], 8.6), up([-30.1, 13.3], 9.3), up([0.7, 13.3], 9.3));
  // The front stands back between the towers: three arched doors, a balcony, a round window and a gable of small curves with a cross.
  const e0 = -11.5, face = sides(box(e0 - 5.3, e0 + 5.3, -31.4, -30.2))[0], porch = sides(box(e0 - 5.3, e0 + 5.3, -33, -31.4))[0];
  k.pane(PINK, porch, -5.3, 5.3, 3.1, 8.5, 0); k.lid(TRIM, box(e0 - 5.3, e0 + 5.3, -33, -31.2), 8.55);
  k.mould(TRIM, porch, -5.3, 5.3, [[0, 8.15], [0.2, 8.25], [0.2, 8.55], [0, 8.6]]); rail(k, TRIM, porch, -5.2, 5.2, 8.55, 1.15, 0.05);
  for (const [u, r, y] of [[-3.45, 1.05, 5.6], [0, 1.4, 6], [3.45, 1.05, 5.6]]) {
    k.hoop(TRIM, porch, [u, y], [[r + 0.45, 0], [r + 0.45, 0.14], [r, 0.14], [r, 0]], 20, 0, 0.5);
    for (const s of [-1, 1]) k.block(TRIM, porch, u + s * (r + 0.22) - 0.22, u + s * (r + 0.22) + 0.22, 3.1, y, 0, 0.14);
    k.hoop(CREAM, porch, [u, y], [[r, 0.07], [0.01, 0.07]], 20, 0, 0.5); k.pane(CREAM, porch, u - r, u + r, 3.1, y, 0.07);
    for (const s of [-1, 1]) k.pane(u ? "paint #b98d80" : IRON, porch, u + s * 0.46 - 0.42, u + s * 0.46 + 0.42, 3.12, y - 0.15, 0.13);
  }
  k.block(TRIM, porch, -0.6, 0.6, 7.5, 8.7, 0, 0.26); k.pane("paint #8aa0a0", porch, -0.45, 0.45, 7.65, 8.55, 0.28);
  const curve = [[-5.3, 8.5], [5.3, 8.5], [5.3, 17], [4.7, 17.55], [3.9, 17.85], [3.5, 18.05], [3.1, 18.6], [2.6, 18.95], [2.2, 19.1], [1.5, 19.2], [1.2, 19.5], [0.7, 19.85], [0, 20]];
  const line = curve.slice(2), edge = [...line, ...line.slice(0, -1).reverse().map(([u, y]) => [-u, y])];
  k.slab(CREAM, face, [curve[0], curve[1], ...edge], -1, 0);
  edge.slice(1).forEach((b, i) => k.s.bar(TRIM, face.at(edge[i][0], edge[i][1] - 0.02, -0.45), face.at(b[0], b[1] - 0.02, -0.45), 1.2, 0.2));
  k.block(BROWN, face, -0.13, 0.13, 20, 21.9, -0.58, -0.32); k.block(BROWN, face, -0.65, 0.65, 21.1, 21.36, -0.58, -0.32);
  for (const s of [-1, 1]) k.block(TRIM, face, s < 0 ? -5.3 : 2.3, s < 0 ? -2.3 : 5.3, 12.45, 12.7, 0, 0.12);
  k.hoop(TRIM, face, [0, 12.6], [[2.45, 0], [2.45, 0.2], [2, 0.2], [2, 0.04]], 40); k.hoop(GLASS, face, [0, 12.6], [[2, 0.05], [0.01, 0.05]], 40);
  for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; k.s.bar(BROWN, face.at(cos(a) * 1.3, 12.6 + sin(a) * 1.3, 0.1), face.at(cos(a) * 2, 12.6 + sin(a) * 2, 0.1), 0.09, 0.07); }
  k.hoop(BROWN, face, [0, 12.6], [[1.35, 0.06], [1.35, 0.13], [1.26, 0.13], [1.26, 0.06]], 32); k.pane(BROWN, face, -1.3, 1.3, 12.56, 12.65, 0.1); k.pane(BROWN, face, -0.045, 0.045, 11.3, 13.9, 0.1);
  k.hoop(TRIM, face, [0, 17.4], [[0.6, 0], [0.6, 0.15], [0.01, 0.2]], 14);
  // A terrace over nine arches, with stairs going down along the front at both ends.
  const stoop = box(-22.2, -0.8, -37.4, -32), low = sides(stoop)[0], half = low.long / 2;
  k.wall(TAN, low, -half, half, 0, 3.1, 0, Array.from({ length: 9 }, (_, i) => { const dark = [3, 4].includes(i), door = i === 1 || i === 6; return opening(k, low, (i - 4) * 2.36, { y: 0.05, tall: 2.45, arch: true, deep: dark ? 0.5 : 0.15, side: TAN, bare: true }, 1.7, (h, d) => { k.pane(dark || i === 0 || i === 7 ? IRON : TAN, low, h.u0, h.u1, h.y0, h.y1, d); if (door) k.pane(DOOR, low, h.u0 + 0.35, h.u1 - 0.35, 0.05, 2.1, d + 0.03); }); }));
  k.lid(TRIM, stoop, 3.1); k.mould(TRIM, low, -half, half, [[0, 2.85], [0.12, 2.9], [0.12, 3.1], [0, 3.12]]);
  rail(k, TRIM, low, -half, half, 3.1, 0.95);
  for (const s of [-1, 1]) {
    k.block(TRIM, low, s * half - 0.35, s * half + 0.35, 2.6, 4.3, -0.5, 0.1);
    k.slab(TAN, low, s < 0 ? [[-half - 5.5, 0], [-half, 0], [-half, 3.1]] : [[half, 0], [half + 5.5, 0], [half, 3.1]], -0.3, 0);
    k.s.bar(TRIM, low.at(s * half, 3.95, -0.16), low.at(s * (half + 5.5), 0.85, -0.16), 0.34, 0.2);
    for (let i = 1; i < 12; i++) { const u = s * (half + i * 0.46), y = 3.1 - i * 0.26; k.block(TRIM, low, u - 0.11, u + 0.11, y, y + 0.8, -0.27, -0.05); }
    k.block(TRIM, low, s * (half + 5.6) - 0.25, s * (half + 5.6) + 0.25, 0, 1.2, -0.45, 0.05);
    for (let i = 0; i < 13; i++) { const u = low.mid[0] + s * (half + 0.21 + i * 0.42); k.s.box(TRIM, u, 36.0, 0.42, 2.2, 0, 3.1 - (i + 1) * 0.235); }
  }
  // Two towers: square, with buttresses at the corners, then an eight-sided top with a low green dome, a lantern and a cross.
  for (const e of [-19.6, -3.4]) {
    const n = -31.1, t = box(e - 3, e + 3, n - 3, n + 3), bell = box(e - 2.75, e + 2.75, n - 2.75, n + 2.75), hidden = (f) => f.out[1] > 0.8;
    for (const f of sides(t)) {
      k.wall(CREAM, f, -3, 3, 0, 15.7, 0, hidden(f) || f.out[0] * (e - x) < -0.1 ? [] : [-0.95, 0.95].map((u) => opening(k, f, u, { y: 4.1, tall: 2.4, arch: true, fill: IRON, side: TRIM }, 0.72)));
      if (hidden(f)) continue;
      for (const s of [-1, 1]) { const u = s * 2.45; if (f.out[0] * (e - x) < -0.1 && s * f.out[0] > 0) continue; k.block(CREAM, f, u - 0.52, u + 0.52, 0, 7.6, 0, 0.75); k.block(TRIM, f, u - 0.6, u + 0.6, 7.6, 7.9, 0, 0.83); k.block(CREAM, f, u - 0.48, u + 0.48, 7.9, 12.9, 0, 0.38); k.block(TRIM, f, u - 0.56, u + 0.56, 12.9, 13.2, 0, 0.46); }
      k.hoop(TRIM, f, [0, 10.4], [[1.45, 0], [1.45, 0.16], [1.12, 0.16], [1.12, 0.03]], 28); k.hoop(GLASS, f, [0, 10.4], [[1.12, 0.04], [0.01, 0.04]], 28);
      k.pane(BROWN, f, -1.1, 1.1, 10.36, 10.44, 0.07); k.pane(BROWN, f, -0.04, 0.04, 9.3, 11.5, 0.07);
    }
    k.ledge(TRIM, t, [[0, 15.4], [0.12, 15.5], [0.12, 15.75], [-0.25, 15.95]]);
    for (const f of sides(bell)) { k.wall(CREAM, f, -2.75, 2.75, 15.7, 21.3, 0, [-1.05, 1.05].map((u) => opening(k, f, u, { y: 16.7, tall: 3.2, arch: true, fill: IRON, side: CREAM }, 1.05))); for (const u of [-1.05, 1.05]) k.hoop(TRIM, f, [u, 19.375], [[0.78, 0], [0.78, 0.08], [0.525, 0.08], [0.525, 0]], 16, 0, 0.5); }
    k.ledge(BROWN, bell, [[0, 21.2], [0.35, 21.4], [0.35, 21.75], [0, 21.8]]); k.lid(CREAM, grow(bell, 0.35), 21.76);
    const o = poly(e, n, 2.45, 8, PI / 8), f8 = sides(o);
    walls(k, CREAM, o, 21.7, 25.9, 3, [{ y: 22, tall: 2.3, wide: 1.15, arch: true, fill: IRON, side: CREAM, bare: true }], { least: 1, skip: (f) => abs(f.out[0]) > 0.3 && abs(f.out[1]) > 0.3 });
    for (const f of f8) if (abs(f.out[0]) > 0.3 && abs(f.out[1]) > 0.3) { k.block(CREAM, f, -0.5, 0.5, 21.7, 24.1, 0, 0.85); k.s.quad(TRIM, f.at(-0.62, 24.1, 1), f.at(0.62, 24.1, 1), f.at(0.62, 24.85, 0), f.at(-0.62, 24.85, 0)); k.block(TRIM, f, -0.62, 0.62, 23.95, 24.12, 0, 1); }
    k.s.skin(PATINA, [lift(o, 25.6), lift(poly(e, n, 2.8, 8, PI / 8), 25.8), lift(poly(e, n, 2.8, 8, PI / 8), 26.35), lift(poly(e, n, 2.35, 8, PI / 8), 26.6)], { cap: false });
    k.s.skin(CAP, [lift(poly(e, n, 2.35, 8, PI / 8), 26.6), lift(poly(e, n, 1.9, 8, PI / 8), 27.2), lift(poly(e, n, 1.3, 8, PI / 8), 27.6), lift(poly(e, n, 0.9, 8, PI / 8), 27.75)]);
    k.turned(PATINA, e, n, [[0.95, 27.7], [0.95, 27.9], [0.7, 27.95], [0.7, 29.1], [1, 29.2], [1, 29.4], [0.6, 29.75], [0.1, 29.9]], 8);
    for (const f of sides(poly(e, n, 0.7, 8))) k.pane(IRON, f, -0.16, 0.16, 28.1, 28.95, 0.02);
    const c = sides(box(e - 0.1, e + 0.1, n - 0.1, n + 0.1))[0]; k.block(PATINA, c, -0.1, 0.1, 29.85, 31.8, -0.2, 0); k.block(PATINA, c, -0.6, 0.6, 31.05, 31.27, -0.2, 0);
  }
}

/** The scan stands about 1.2 m east of the outline on the map, so the model is drawn as scanned and then moved. */
function rosson(k) {
  const house = [[-18.9, -0.8], [-0.8, -0.8], [-0.8, 10.4], [-3.8, 10.4], [-3.8, 12.7], [-12.2, 12.7], [-12.2, 10.4], [-18.9, 10.4]], corner = (f, u) => { const [x, , z] = f.at(u, 0); return x < -13 && -z > 6; };
  walls(k, BRICK, house, 0, 8.9, 2.9, [{ y: 1.7, tall: 2.3, wide: 1.05 }, { y: 5.7, tall: 2, wide: 1.05 }], { skip: corner, least: 2 });
  k.ledge(WOOD, house, [[0, 4.7], [0.12, 4.75], [0.12, 5], [0, 5.05]]);
  cornice(k, house, 8.9, 0.35, WOOD);
  const base = lift(box(-19.3, -0.4, -1.2, 10.8), 8.9);
  k.s.skin(SHEET, [base, lift(box(-13.3, -2.6, 3.4, 6.6), 13.5), lift(box(-12.6, -3.1, 3.9, 5.9), 14.6)]);
  for (const [r, top, axis] of [[[-12.2, -3.8, 4, 12.7], 12.3, "n"], [[-19, -10, -0.8, 6.8], 12.2, "x"], [[-9, -0.8, -0.8, 6.8], 12.8, "x"], [[-13.4, -6.6, -0.8, 5], 12.4, "n"]]) gable(k, SHEET, BRICK, r, 8.9, top, axis, { eave: 0.35 });
  // White screens in the four gables.
  const g = [[sides(box(-12.2, -3.8, 4, 12.7))[2], 12.3, 4.2], [sides(box(-19, -10, -0.8, 6.8))[3], 12.2, 3.8], [sides(box(-9, -0.8, -0.8, 6.8))[1], 12.8, 3.8], [sides(box(-13.4, -6.6, -0.8, 5))[0], 12.4, 3.4]];
  for (const [f, top, half] of g) { k.pane(GLASS, f, -0.4, 0.4, 9.5, 10.7, 0.05); k.slab(WOOD, f, [[-half * 0.32, top - (top - 8.9) * 0.32], [half * 0.32, top - (top - 8.9) * 0.32], [0, top]], 0.02, 0.14); for (const s of [-1, 1]) k.s.bar(WOOD, f.at(s * (half + 0.2), 8.75, 0.2), f.at(0, top + 0.02, 0.2), 0.12, 0.3); }
  // The eight-sided tower and its pointed roof.
  const t = poly(-15.8, 9, 2.5, 8, PI / 8);
  walls(k, BRICK, t, 0, 12.3, 2, [{ y: 1.7, tall: 2.3, wide: 0.95 }, { y: 5.7, tall: 2, wide: 0.95 }, { y: 9.7, tall: 1.6, wide: 0.95, arch: true }], { least: 1 });
  for (const y of [5, 9.1]) k.ledge(WOOD, t, [[0, y - 0.25], [0.12, y - 0.2], [0.12, y], [0, y + 0.05]]);
  cornice(k, t, 12.4, 0.4, WOOD);
  k.turned(SHEET, -15.8, 9, [[2.9, 12.4], [2.1, 13.4], [1.4, 14.5], [0.7, 15.9], [0.15, 16.9]], 8);
  k.turned(DARK, -15.8, 9, [[0.12, 16.9], [0.22, 17.2], [0.05, 17.5], [0.03, 18.5]], 8);
  // The veranda on three sides, and its gable over the south steps.
  const inner = 4.85, outer = 4.45, floor = 0.75;
  const run = [[-8, -1.8], [-8, -2.7], [-20.6, -2.7], [-20.6, 11], [-18.5, 13.6], [-12.4, 13.6], [-12.4, 12.7]];
  const porch = [[-20.6, -2.7], [-8, -2.7], [-8, -0.8], [-18.9, -0.8], [-18.9, 10.4], [-12.4, 10.4], [-12.4, 13.6], [-18.5, 13.6], [-20.6, 11]], east = box(-0.8, 1, -0.2, 10.4);
  for (const [p, line] of [[porch, run], [east, [[-0.8, 10.4], [1, 10.4], [1, -0.2], [-0.8, -0.2]]]]) {
    k.s.skin("stone #a39a8c", [lift(p, 0), lift(p, floor)], { cap: false }); k.lid(WOOD, p, floor);
    const roof = p.map(([a, b]) => { const near = p === porch ? (a === -18.9 || a === -12.4 && b < 11 || b === -0.8) : a === -0.8; return up([a, b], near ? inner + 0.25 : outer + 0.2); });
    k.s.skin(WOOD, [lift(p, outer - 0.15), roof], { cap: false });
    const flat = masonry(); flat.lid(SHEET, p, 0);
    const list = flat.s.sets.get(SHEET), near = (x, z) => roof[p.findIndex((q) => Math.hypot(q[0] - x, q[1] + z) < 1e-6)];
    for (let i = 0; i < list.length; i += 9) k.s.tri(SHEET, near(list[i], list[i + 2]), near(list[i + 3], list[i + 5]), near(list[i + 6], list[i + 8]));
    k.lid(WOOD, p, outer - 0.15, true);
    line.slice(1).forEach((b, i) => {
      const a = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 2.2)), at = (j) => [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n];
      for (let j = 0; j <= n; j++) { const [x, y] = at(j); k.turned(WOOD, x, y, [[0.11, floor], [0.11, 1.8], [0.07, 2.2], [0.1, 3.6], [0.13, outer - 0.15]], 8); }
      for (let j = 0; j < n; j++) { const c = at(j), d = at(j + 1), steps = p === porch && c[1] < -2.6 && d[1] < -2.6 && (c[0] + d[0]) / 2 > -12.2 && (c[0] + d[0]) / 2 < -9; k.s.bar(WOOD, up(c, 3.95), up(d, 3.95), 0.06, 0.35); if (!steps) { k.s.bar(WOOD, up(c, 1.6), up(d, 1.6), 0.09); for (let i = 1; i < 6; i++) { const q = [c[0] + ((d[0] - c[0]) * i) / 6, c[1] + ((d[1] - c[1]) * i) / 6]; k.s.bar(WOOD, up(q, floor), up(q, 1.6), 0.05); } } }
    });
  }
  gable(k, SHEET, WOOD, [-12.4, -9, -3, -0.8], 4.8, 6.4, "n", { eave: 0.2 });
  for (let i = 0; i < 4; i++) k.s.box("stone #a39a8c", -10.7, 2.7 + 0.2 + i * 0.35, 2.6, 0.4, 0, floor - (i + 1) * 0.15);
  for (const [x, n] of [[-9.7, 8.3], [-14.7, 1], [-8, 2.9], [-3.5, 5]]) k.square(BRICK, x, n, [[0.45, 9], [0.45, 14.3], [0.6, 14.4], [0.6, 14.8]]);
  k.move(-1.2, 0, 0);
}

function courthouse(k) {
  // Two four-floor wings and the six-floor tower between them. Its red tile roof has corners cut lower.
  const west = box(0, 14.4, -41, 0), east = box(53.3, 68.9, -41, 0), W = { wide: 1.5, side: PALE }, high = [{ y: 7, tall: 2.5, ...W }, { y: 11, tall: 2.5, ...W }, { y: 15, tall: 2.5, ...W }];
  const tower = [[20.5, -32.6], [52.5, -32.6], [52.5, -30.6], [54.6, -30.6], [54.6, -12], [52.5, -12], [52.5, -10], [20.5, -10], [20.5, -12], [18.4, -12], [18.4, -30.6], [20.5, -30.6]];
  const base = [[14.4, -10], [53.3, -10], [53.3, -5], [38.7, -5], [38.7, -3.7], [30, -3.7], [30, -5], [14.4, -5]];
  for (const p of [west, east]) {
    const inward = (f, u, y) => { const [x, , z] = f.at(u, 0, 0.3); return x > 14 && x < 54 && -z > -33 && y < 6; };
    walls(k, GRANITE, p, 0, 1.2, 3.4);
    walls(k, SAND, p, 1.2, 20.1, 3.4, [{ y: 2, tall: 3, wide: 1.6, side: PALE }, ...high], { skip: inward });
    k.ledge(PALE, p, [[0, 5.6], [0.22, 5.75], [0.22, 6.05], [0, 6.2]]);
    piers(k, PALE, p, 6.2, 18.4, 3.4, 0.55, 0.16);
    cornice(k, p, 19.2, 0.4, PALE);
    deck(k, SAND, p, p === west ? 20 : 19.4, p === west ? 0.7 : 1.3);
  }
  const room = box(1.3, 13.2, -39.5, -5); walls(k, SAND, room, 20, 22.2, 4); k.lid(FLAT, room, 22.2);
  // The west entrance to City Hall, and the low rooms at the south end.
  walls(k, SAND, box(-3.4, 0, -24.6, -17.6), 0, 9.5, 7, [{ y: 0.3, tall: 5.2, wide: 3, arch: true, fill: DOOR, side: PALE, bare: true }], { skip: (f) => f.out[0] > -0.8 }); k.lid(PALE, box(-3.4, 0, -24.6, -17.6), 9.5);
  walls(k, SAND, box(0.2, 14.4, -49.5, -41), 0, 5.5, 3.4, [{ y: 1.4, tall: 2.4, wide: 1.4, side: PALE }], { skip: (f) => f.out[1] > 0.8 }); k.lid(FLAT, box(0.2, 14.4, -49.5, -41), 5.5);
  walls(k, SAND, base, 0, 8.9, 3.4, [{ y: 1.4, tall: 5, wide: 1.8, arch: true, fill: DOOR, side: PALE }], { skip: (f) => f.out[1] < 0.8 });
  k.lid(FLAT, base, 8.9); cornice(k, base, 8.9, 0.25, PALE);
  walls(k, PALE, box(30, 38.7, -5.2, -3.7), 8.9, 11.2, 9); k.lid(PALE, box(30, 38.7, -5.2, -3.7), 11.2);
  walls(k, SAND, tower, 0, 31.4, 3.4, [{ y: 2, tall: 3, wide: 1.6, side: PALE }, ...high, { y: 19.6, tall: 3.2, ...W }, { y: 25, tall: 3.2, ...W }], { skip: (f, u, y) => (f.out[1] > 0.8 && y < 9) || (Math.abs(f.out[0]) > 0.8 && y < 19) || f.long < 3 });
  for (const f of sides(tower)) {
    if (f.long < 6) continue;
    const n = round(f.long / 3.4);
    for (let i = 0; i <= n; i++) { const u = max(-f.long / 2 + 0.35, min(f.long / 2 - 0.35, -f.long / 2 + (i * f.long) / n)); k.block(PALE, f, u - 0.35, u + 0.35, Math.abs(f.out[0]) > 0.8 ? 20 : 9, 29.6, 0, 0.3); k.block(PALE, f, u - 0.42, u + 0.42, 29.6, 30.5, 0, 0.55); }
  }
  for (const [x, n] of [[19.2, -31.8], [53.8, -31.8], [53.8, -10.8], [19.2, -10.8]]) { const q = box(x - 0.8, x + 0.8, n - 0.8, n + 0.8); walls(k, SAND, q, 0, 24, 3.4); k.lid(PALE, q, 24); }
  cornice(k, tower, 31.6, 0.5, PALE);
  k.lid(PALE, tower, 31.6);
  k.s.skin(TILE, [lift(grow(tower, 0.35), 31.65), lift(grow(tower, -1), 32.6), lift(box(22.6, 50.4, -28.6, -14), 35.1), lift(box(24.5, 48.5, -26.8, -15.8), 35.4)].map((r, i, a) => (r.length === 4 ? spread(r, a[0]) : r)));
  const top = box(28.2, 42.6, -23.9, -18); walls(k, SAND, top, 35, 36.5, 4); k.lid(TILE, top, 36.5);
}
/** The nearest spot on a rectangle for every corner of a longer ring. */
const spread = (r, ring) => { const x = r.map((p) => p[0]), z = r.map((p) => p[2]); return ring.map((p) => [max(min(...x), min(max(...x), p[0])), r[0][1], max(min(...z), min(max(...z), p[2]))]); };

function luhrs(k) {
  // Shops of one and two floors around the foot, then 14 floors stepping back twice.
  const shops = box(-14.4, 0, -41.9, -0.1), foot = box(-40.4, -14.4, -42.1, -0.1), one = box(-40.2, -14.4, -16, -2.2), rows = (from, count, step, wide = 1.2) => Array.from({ length: count }, (_, i) => ({ y: from + i * step, tall: 1.9, wide, side: STUCCO }));
  walls(k, STUCCO, shops, 0, 5.3, 4.2, [{ y: 0.4, tall: 3.2, wide: 3.2, side: PALE, bare: true }], { skip: (f) => f.out[0] < -0.8 }); deck(k, STUCCO, shops, 5.3, 0.8);
  walls(k, STUCCO, foot, 0, 8.6, 4.2, [{ y: 0.4, tall: 3.4, wide: 3, side: PALE, bare: true }, { y: 5.6, tall: 1.9, wide: 2.2, side: STUCCO }], { skip: (f, u, y) => f.out[0] > 0.8 && y < 5 }); deck(k, STUCCO, foot, 8.6, 0.9);
  // The ground falls by 0.25 m to the south.
  for (const p of [foot, shops]) k.s.skin(STUCCO, [lift(p, -0.6), lift(p, 0)], { cap: false });
  k.ledge(PALE, foot, [[0, 4.4], [0.15, 4.5], [0.15, 4.8], [0, 4.9]]);
  walls(k, STUCCO, one, 8.6, 30, 3, rows(10, 6, 3.35)); deck(k, STUCCO, one, 30, 1.6);
  // The middle floors, with two pavilions to the street and a shallow court between them.
  const two = [[-36.4, -18.3], [-18, -18.3], [-18, 0.5], [-24.4, 0.5], [-24.4, -1.9], [-30, -1.9], [-30, 0.5], [-36.4, 0.5]];
  walls(k, STUCCO, two, 8.6, 41, 3.1, rows(10, 9, 3.35), { least: 2.6 }); deck(k, STUCCO, two, 41, 0.7);
  k.ledge(GREEN, two, [[0, 39.6], [0.12, 39.65], [0.12, 40.5], [0, 40.55]]);
  for (const f of sides(two)) { if (f.long < 5) continue; const u = min(f.long / 2, 3.2); k.slab(STUCCO, f, f.long < 7 ? [[-u, 41.5], [u, 41.5], [u * 0.6, 42.9], [-u * 0.6, 42.9]] : [[-f.long / 2, 41.5], [f.long / 2, 41.5], [f.long / 2 - 2, 42.9], [-f.long / 2 + 2, 42.9]], -0.35, 0.03); }
  for (const x of [-36.1, -30.3, -24.1, -18.3]) { k.square(GREEN, x, 0.2, [[0.4, 39], [0.4, 42.2], [0.05, 43]]); }
  const three = box(-32, -22.1, -15.9, -2.2);
  walls(k, STUCCO, three, 41, 50.6, 3.3, rows(41.9, 3, 2.85)); piers(k, STUCCO, three, 41, 50.2, 3.3, 0.5, 0.2, 5);
  walls(k, STUCCO, box(-31, -23, -17.4, -15.9), 41, 45.5, 9); k.lid(FLAT, box(-31, -23, -17.4, -15.9), 45.5);
  k.ledge(GREEN, three, [[0, 49.4], [0.25, 49.5], [0.25, 50.5], [0, 50.6]]);
  k.lid(FLAT, three, 50.6);
  for (const [x, n] of three) k.square(GREEN, x + (x < -27 ? 0.5 : -0.5), n + (n < -9 ? 0.5 : -0.5), [[0.6, 50.4], [0.6, 51.3], [0.05, 52.1]]);
  gable(k, TILE, STUCCO, [-31.3, -22.8, -15.2, -2.9], 50.9, 55.9, "n", { hip: 4, eave: 0.1 });
}

function orpheum(k) {
  const PALE = "stone #c89d7b", TRIM = "stone #dab58c", RED = "paint #8a3530", IRON = "metal #34433f";
  const hall = box(9.8, 38.6, -42.5, -9.6), stage = box(-7.2, 9.8, -42.6, -9.6), north = box(-8, 38.2, -9.6, 0), east = box(38.6, 45, -42.5, -7), street = (f) => f.out[1] > 0.8 || f.out[0] > 0.8;
  walls(k, PALE, hall, 0, 16.2, 5, []);
  k.s.quad(FLAT, up([9.8, -42.5], 16.2), up([38.6, -42.5], 16.2), up([38.6, -26], 18.6), up([9.8, -26], 18.6)); k.s.quad(FLAT, up([38.6, -9.6], 16.2), up([9.8, -9.6], 16.2), up([9.8, -26], 18.6), up([38.6, -26], 18.6));
  // The gable toward Second Avenue has a curved top.
  k.slab(PALE, sides(hall)[1], [[-16.45, 15], [16.45, 15], [16.45, 17], [9, 17.6], [5.5, 18.8], [2.5, 19.6], [0, 19.8], [-2.5, 19.6], [-5.5, 18.8], [-9, 17.6], [-16.45, 17]], -0.3, 0.5);
  walls(k, PALE, stage, 0, 24.4, 5); deck(k, PALE, stage, 24.4, 1.2);
  cornice(k, stage, 25.6, 0.25);
  // Street sides: red shop fronts, red windows in threes, and a band of cast ornament with small points along its top.
  deck(k, PALE, north, 9.6, 1.3, TILE); deck(k, PALE, east, 9.2, 1.7);
  for (const p of [north, east]) for (const f of sides(p)) {
    const h = f.long / 2; if (!(p === north ? f.out[1] > 0.8 : f.out[0] > 0.8)) { k.pane(PALE, f, -h, h, 0, 10, 0); continue; }
    const n = round(f.long / 5.2), step = f.long / n, spots = Array.from({ length: n }, (_, i) => -h + step * (i + 0.5));
    k.wall(PALE, f, -h, h, 0, 10, 0, spots.flatMap((u) => [opening(k, f, u, { y: 0.3, tall: 3.1, bare: true, deep: 0.35, side: PALE }, 3.6, (o, d) => { k.pane(RED, f, o.u0, o.u1, o.y0, o.y1, d); for (let i = 0; i < 3; i++) k.pane(GLASS, f, o.u0 + 0.12 + i * 1.16, o.u0 + 1.16 + i * 1.16, 0.6, 2.5, d + 0.03); }), ...(p === east && u > h - step ? [] : [-1.1, 0, 1.1]).map((a) => framed(k, f, u + a, 5.3, 1.95, 0.75, RED, { side: PALE, deep: 0.2 }))]));
    k.block(TRIM, f, -h, h, 8.75, 10.7, 0, 0.16); k.mould(TRIM, f, -h, h, [[0, 8.45], [0.35, 8.6], [0.35, 8.85], [0.16, 8.9]]); k.mould(TRIM, f, -h, h, [[0.16, 10.45], [0.32, 10.55], [0.32, 10.8], [0, 10.92]]);
    const m = round(f.long / 2.4), pitch = f.long / m;
    for (let i = 0; i < m; i++) { const u = -h + pitch * (i + 0.5); k.hoop(TRIM, f, [u, 9.7], [[0.66, 0.16], [0.66, 0.3], [0.48, 0.3], [0.48, 0.17]], 14); k.hoop(PALE, f, [u, 9.7], [[0.48, 0.18], [0.01, 0.18]], 14); k.block(TRIM, f, u - pitch / 2 - 0.16, u - pitch / 2 + 0.16, 8.8, 10.75, 0.16, 0.34); const [e, , z] = f.at(u - pitch / 2 + 0.2, 0, -0.05); k.turned(TRIM, e, -z, [[0.17, 10.85], [0.2, 11.05], [0.04, 11.55]], 6); }
  }
  walls(k, PALE, box(36, 40, -43, -39.4), 0, 22, 5); k.lid(TILE, box(36, 40, -43, -39.4), 22.01); cornice(k, box(36, 40, -43, -39.4), 22.4, 0.2);
  // The balcony on Second Avenue.
  const side = sides(east)[1]; k.block(TRIM, side, -4, 4, 4.9, 5.2, 0, 1.1); k.row(TRIM, side, -4, 4, 0.5, 0.16, 5.2, 6.1, 0.85, 1); k.block(TRIM, side, -4, 4, 6.1, 6.25, 0.8, 1.05);
  // The eight-sided corner tower over the entrance: round tracery windows, iron grilles, panels of ornament and an open lantern with a tile roof.
  const x = 41.2, n = -3.7, t = poly(x, n, 4.38, 8, PI / 8), o = poly(x, n, 3.1, 8, PI / 8), inner = (f) => f.out[0] < -0.9 || f.out[1] < -0.9 || (f.out[0] < -0.3 && f.out[1] < -0.3);
  for (const f of sides(t)) {
    const h = f.long / 2, out = !inner(f);
    k.wall(PALE, f, -h, h, 0, 13.5, 0, out ? [opening(k, f, 0, { y: 0.05, tall: 2.6, bare: true, deep: 0.8, side: PALE }, 2.3, (q, d) => { k.pane(DOOR, f, q.u0, q.u1, q.y0, q.y1, d); for (const a of [-0.56, 0.56]) k.pane(GLASS, f, a - 0.45, a + 0.45, 0.3, 2.3, d + 0.03); }), opening(k, f, 0, { y: 3.85, tall: 0.95, arch: true, bare: true, deep: 0.2, side: TRIM, fill: LOUVER }, 1.9), framed(k, f, 0, 5.4, 1.9, 1, RED, { side: PALE, deep: 0.2 })] : []);
    k.hoop(TRIM, f, [0, 10.2], [[0.78, 0], [0.78, 0.14], [0.56, 0.1], [0.56, 0.02]], 24); k.hoop(IRON, f, [0, 10.2], [[0.56, 0.03], [0.01, 0.03]], 24);
    k.hoop(TRIM, f, [0, 10.2], [[0.15, 0.06], [0.01, 0.06]], 8); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; k.s.bar(TRIM, f.at(cos(a) * 0.12, 10.2 + sin(a) * 0.12, 0.06), f.at(cos(a) * 0.56, 10.2 + sin(a) * 0.56, 0.06), 0.06, 0.05); }
    if (out) { for (let i = 0; i < 6; i++) k.block(IRON, f, -0.62 + i * 0.236, -0.58 + i * 0.236, 5.25, 7.45, 0.18, 0.22); for (const y of [5.25, 6.3, 7.4]) k.block(IRON, f, -0.66, 0.66, y, y + 0.06, 0, 0.24); k.hoop(IRON, f, [0, 7.45], [[0.42, 0.18], [0.42, 0.22], [0.36, 0.22], [0.36, 0.18]], 12, 0, 0.5); }
    // Two shield panels on each side of the parapet.
    for (const u of [-h / 2, h / 2]) { k.block(TRIM, f, u - 0.68, u + 0.68, 12.3, 13.35, 0, 0.07); k.hoop(TRIM, f, [u, 12.83], [[0.42, 0.07], [0.42, 0.18], [0.27, 0.18], [0.27, 0.09]], 12); }
    const [e, , z] = f.at(-h, 0, 0); k.turned(TRIM, x + (e - x) * 0.96, n + (-z - n) * 0.96, [[0.16, 13.5], [0.2, 13.75], [0.14, 14.05], [0.03, 14.35]], 8);
  }
  k.ledge(TRIM, t, [[0, 11.95], [0.18, 12.05], [0.18, 12.25], [0, 12.3]]); k.ledge(TRIM, t, [[0, 13.3], [0.16, 13.35], [0.16, 13.52], [-0.4, 13.52]]); k.lid(PALE, t, 13.45);
  for (const f of sides(o)) { const h = f.long / 2; k.wall(PALE, f, -h, h, 13.45, 15.5, 0, [-0.47, 0.47].map((u) => opening(k, f, u, { y: 13.6, tall: 1.75, arch: true, bare: true, deep: 0.45, side: PALE, fill: "paint #9b682c" }, 0.72))); k.block(TRIM, f, -h, h, 15.5, 16.3, 0, 0.05); k.block(TRIM, f, -0.09, 0.09, 13.55, 15, 0, 0.1); }
  k.s.skin(TILE, [lift(poly(x, n, 3.1, 8, PI / 8), 16.2), lift(poly(x, n, 3.5, 8, PI / 8), 16.3), lift(poly(x, n, 3.5, 8, PI / 8), 16.45), lift(poly(x, n, 0.4, 8, PI / 8), 17.95)]);
  k.turned(RED, x, n, [[0.3, 17.9], [0.16, 18.1], [0.1, 18.85], [0.02, 18.9]], 8);
  // The marquee follows the corner, 3.7 m above the sidewalk. Its sign is left blank.
  const sign = [[39, -0.4], [45.2, -0.4], [45.2, -6.6], [47.7, -6.6], [47.7, 0], [44.7, 3.1], [39, 3.1]];
  k.lid("stone #d9c8ac", sign, 2.75, true); k.lid(RED, sign, 3.7);
  for (const f of sides(sign)) { const h = f.long / 2; k.pane(RED, f, -h, h, 2.75, 3.75, 0); if (f.out[0] + f.out[1] > 0.8 && f.long > 3 && f.mid[1] > -4 && !(f.mid[0] < 46 && f.out[0] > 0.9)) { k.block(RED, f, -h, h, 2.75, 2.9, 0, 0.1); k.block(RED, f, -h, h, 3.6, 3.75, 0, 0.1); k.pane(IRON, f, -h + 0.4, h - 0.4, 3, 3.5, 0.03); } }
  for (const [a, b] of [[[45.2, -6], [47.3, -6]], [[45.2, -2], [47.4, -0.4]], [[43, 0.4], [45, 2.6]], [[39.6, 0.2], [39.6, 2.8]]]) k.s.bar(RED, up(a, 5.1), up(b, 3.75), 0.09);
}

/** Plain, because the design is recent: a closed roof of nine curved strips over simple blocks. The strips and heights are the scan's. */
function ballpark(k) {
  const WALL = "brick #96614e", PANEL = "metal #c9c7bd", ROOF = "metal #dcdad2", STEEL = "metal #4f6f68";
  // The ground falls by up to 7.6 m along the east side, so walls at the street go on down into it.
  const DOWN = -8.5;
  const block = (p, top, m = WALL, base = DOWN) => { k.s.skin(m, [lift(p, base), lift(p, top)], { cap: false }); k.lid(FLAT, p, top); };
  const main = box(11.8, 222, -168, 0);
  k.s.skin(WALL, [lift(main, DOWN), lift(main, 20)], { cap: false }); k.ledge(STEEL, main, [[0, 19.6], [0.5, 19.8], [0.5, 20.6], [0, 20.8]]); k.s.skin(PANEL, [lift(main, 20), lift(main, 44)], { cap: false });
  for (const f of sides(main)) k.row(STEEL, f, -f.long / 2, f.long / 2, 12, 0.9, 20.8, 38.5, 0, 0.35);
  // Along the line from north to south, how high the highest strip is.
  const line = [[0, 51.6], [-6, 54.2], [-18, 58.2], [-30, 61.6], [-42, 64.2], [-54, 66.1], [-66, 67.3], [-78, 67.8], [-90, 67.9], [-102, 67.6], [-114, 66.8], [-126, 65.4], [-138, 63.3], [-150, 60.4], [-162, 57.1], [-168, 54.4]];
  const strips = [[11.8, 34, 6.4], [34, 58, 4.2], [58, 86, 2.1], [86, 106, 0.7], [106, 130, 0], [130, 150, 0.7], [150, 178, 2.1], [178, 200, 4.2], [200, 222, 6.4]];
  for (const [x0, x1, down] of strips) for (let i = 0; i + 1 < line.length; i++) {
    const [n0, a] = line[i], [n1, b] = line[i + 1], A = a - down, B = b - down;
    k.s.quad(ROOF, up([x0, n1], B), up([x1, n1], B), up([x1, n0], A), up([x0, n0], A));
    // Each side of a strip goes down to the walls, so no gap shows where the strips step.
    k.s.quad(PANEL, up([x1, n1], 43), up([x1, n0], 43), up([x1, n0], A), up([x1, n1], B)); k.s.quad(PANEL, up([x0, n0], 43), up([x0, n1], 43), up([x0, n1], B), up([x0, n0], A));
    if (!i) k.s.quad(PANEL, up([x1, 0], 43), up([x0, 0], 43), up([x0, 0], A), up([x1, 0], A));
    if (i === line.length - 2) k.s.quad(PANEL, up([x0, -168], 43), up([x1, -168], 43), up([x1, -168], B), up([x0, -168], B));
  }
  const arc = (x, n, a, b, from, to) => Array.from({ length: 25 }, (_, i) => { const t = ((from + ((to - from) * i) / 24) * PI) / 180; return [x + a * cos(t), n + b * sin(t)]; });
  block(box(60.5, 174.5, -206, -168), 19.4); block(arc(117.5, -168, 63, 37, 180, 360), 41.2, PANEL, 19.4);
  block([[50, 0], [181.8, 0], [181.8, 7.2], [166.7, 16.8], [142.4, 27.2], [117.4, 29.8], [93.2, 28], [66.3, 19], [49.7, 6.9]], 10.6);
  block(box(-12.2, 11.8, -144, -36), 19.4); block(box(0, 11.8, -36, 0), 22); block(box(-12.2, 11.8, -168, -144), 18.9); block(box(-47.3, -12.2, -168, -144), 5);
  block(arc(11.8, -88, 10, 46, 90, 270), 41.5, PANEL, 19.4); block(arc(222, -88, 13, 40, -90, 90), 41.6, PANEL, 20);
  block(box(222, 229, -130, 0), 20); block(box(174.5, 221.8, -185, -168), 8.6); block(box(229, 236, -110, -57), 19); block(box(236, 248, -99, -68), 5);
}

/** Carries every wall that ends at the street on below it, by `down` meters, because the ground falls away along a wide building. */
function deepen(s, down) {
  for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => p.slice(i + k, i + k + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.abs(n[1]) < 0.05 * Math.hypot(...n)) for (const k of [1, 4, 7]) if (Math.abs(p[i + k]) < 0.03) p[i + k] = -down;
  }
}

const SCAN = "the USGS laser scan of 2020", UNSEEN = "The model was not compared with photos, so windows, trim and colors are estimated from written descriptions.";
const LANDMARKS = [
  { id: "arizona-capitol-museum", name: "Arizona Capitol Museum", building: "w30694422", replaces: ["w1171874692"], at: [33.4483812, -112.0971284], draw: capitol, notes: `Heights, roofs and the dome follow ${SCAN}, where Winged Victory's top is 28 m above the ground. The figure is plain, at its published 16 feet. SAH Archipedia describes the granite ground floor, tufa walls, columns, pediment and three double doors. Colors, the two rows of windows between pilasters, the portico with its six columns and the parapet were compared with a photo of the east front. The scrolls in the pediment are simplified, and the west wing and the back are estimated.` },
  { id: "st-marys-basilica", deep: 1, name: "St. Mary's Basilica", building: "w37057984", at: [33.4508328, -112.0692536], draw: basilica, notes: `Heights and roofs follow ${SCAN}, where the crosses on the towers end 31.8 m above the ground. The National Register form describes the square towers with eight-sided tops, the rose window, the curved gable, the skylights and the cloister. Colors, the gable, towers, terrace and arches were compared with a photo of the south front. The curve of the gable is approximate, and the sides and the back are estimated.` },
  { id: "rosson-house", name: "Rosson House", building: "w109818819", at: [33.4501533, -112.0658135], draw: rosson, notes: `Roofs, gables, chimneys and the tower follow ${SCAN}, where the tower's finial is 18.5 m above the ground. SAH Archipedia describes the red brick, the copper-covered roof, the four gables with screens, the eight-sided tower and the veranda with turned posts. The posts' number and the roof's shade are estimated. ${UNSEEN}` },
  { id: "historic-city-hall-and-courthouse", name: "Historic City Hall and Maricopa County Courthouse", building: "w37057860", at: [33.4479306, -112.0761203], draw: courthouse, notes: `Heights and roofs follow ${SCAN}: 36.5 m at the top of the tower's roof. SAH Archipedia describes the four-floor wings, the six-floor tower, the scrolls on its pilasters and the red clay tiles. The stone phoenix birds are left out. ${UNSEEN}` },
  { id: "luhrs-tower", name: "Luhrs Tower", building: "w37057924", at: [33.4470166, -112.0745109], draw: luhrs, notes: `Heights and setbacks follow ${SCAN}, where the roof's peak is 55.9 m above the ground. The published height is 185 feet (56.4 m). The Henry Trost archive gives stucco walls with ornamental concrete in oxidized green. The ornament is plain bands. ${UNSEEN}` },
  { id: "orpheum-theatre", name: "Orpheum Theatre", building: "w109819768", at: [33.4492066, -112.077069], draw: orpheum, notes: `Heights and roofs follow ${SCAN}: 25.6 m at the stage house and 18.9 m at the corner tower. SAH Archipedia describes the eight-sided tower over the entrance, stucco made to look like stone and the balcony on Second Avenue. Statues, masks and the lettering on the marquee are left out. Colors, the tower, the marquee and the band of ornament were compared with a photo of the northeast corner. The ornament is simplified, and the windows farther along both streets are estimated.` },
  { id: "chase-field", name: "Chase Field", building: "w24635438", at: [33.446195, -112.0679668], draw: ballpark, notes: `Plain blocks and a closed roof, because the design is recent. Heights and the roof's strips follow ${SCAN}, which reads 68 m above the street. The ballpark gives 255 feet (77.7 m) for the roof's highest point, without saying from where. The roof also opens, which isn't shown. ${UNSEEN}` },
];

const args = process.argv.slice(2), only = process.env.GLB ? args : args.slice(1), folder = process.env.GLB ? undefined : args[0];
if (!process.env.GLB && !folder) throw new Error("Give a place folder, or set GLB to a folder for the .glb files.");
const wrong = only.filter((id) => !LANDMARKS.some((l) => l.id === id));
if (wrong.length) throw new Error(`No landmark is called ${wrong.join(", ")}.`);
const target = process.env.GLB ?? mkdtempSync(join(tmpdir(), "phoenix-"));
try {
  for (const { draw, deep, ...o } of LANDMARKS) {
    if (only.length && !only.includes(o.id)) continue;
    const k = masonry(), file = join(target, `${o.id}.glb`);
    draw(k);
    if (deep) deepen(k.s, deep);
    writeFileSync(file, k.save());
    if (folder) await addLandmark(folder, file, { ...o, by: "gdilla", source: `https://www.openstreetmap.org/way/${o.building.slice(1)}`, license: "ODbL-1.0", credit: "© OpenStreetMap contributors" }, console.log);
    else console.log(file);
  }
} finally {
  if (!process.env.GLB) rmSync(target, { recursive: true });
}
