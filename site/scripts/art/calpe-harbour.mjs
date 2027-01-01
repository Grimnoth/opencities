// Calpe's harbour: the Lonja, the yacht club and the dive center (calpe-harbour-buildings.mjs), and the boats: four long jetties of the Real Club Náutico, the short ones beside them, and the fishing fleet at the quay of the Lonja.
// Run with: node site/scripts/art/calpe-harbour.mjs places/es/calpe GITHUB_USERNAME. It only adds its own models, so it can run again after every rebuild of the place.
// The jetties' lines are from OpenStreetMap. The boats are typical ones, not particular boats: their number follows the 264 moorings on https://calpe.es/en/discover-calpe/real-club-nautico-calpe, and their sizes, looks and places are estimates.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { addBuildings } from "./calpe-harbour-buildings.mjs";
import { glb, shape } from "./tools.mjs";

const { atan2, cos, floor, hypot, max, min, sin, PI } = Math;
const [folder, by] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the place's folder and your GitHub username.");
const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), scene = read("scene.json"), map = project(read("place.json").center), ground = groundFrom(scene.hills);
/** The map paints water onto the ground, which isn't quite level in the harbour, so every boat floats at the height of its own spot. */
const sea = ([e, n]) => ground([e * 2, n * 2]);
/** A number from 0 to 1 that is always the same for the same spot. */
const chance = (a, b) => { const v = sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - floor(v); };
const pick = (list, r) => list[floor(r * list.length) % list.length];

const C = { white: "paint #edece7", cream: "paint #ddd6c4", navy: "paint #24405f", blue: "paint #2f6a9e", red: "paint #9b3a30", green: "paint #3d6b57", gray: "paint #8d9499", teak: "wood #a58a66", plank: "wood #9b8c76", glass: "glass #33424d", steel: "metal #aeb4b7", dark: "metal #43494c", rope: "paint #77736a", net: "cloth #3f6d5a", orange: "paint #d5672c", canvas: "cloth #2b4c75", sand: "cloth #c8bfa9", pile: "metal #6d7376", concrete: "concrete #b3aca0", rubber: "metal #2c2e30" };

/** Half a boat's plan from stern (0) to bow (1), as a share of half its width. */
const PLEASURE = [[0, 0.8], [0.25, 0.97], [0.5, 1], [0.7, 0.82], [0.86, 0.48], [1, 0.03]], WORK = [[0, 0.78], [0.12, 0.95], [0.4, 1], [0.7, 0.98], [0.86, 0.66], [0.95, 0.3], [1, 0.04]], LLAUT = [[0, 0.05], [0.12, 0.55], [0.32, 0.93], [0.55, 1], [0.78, 0.78], [0.92, 0.36], [1, 0.05]];

/** Tools for one boat whose stern is at `from` and whose bow points along `turn`. `u` runs from stern to bow, `v` to its left, `y` up from the water. */
function boat(s, o, from, turn, L, wide, far) {
  const e = [cos(turn), sin(turn)], lift = sea([from[0] + (e[0] * L) / 2, from[1] + (e[1] * L) / 2]) - sea(o);
  const P = (u, v, y) => [from[0] + e[0] * u - e[1] * v - o[0], y + lift, -(from[1] + e[1] * u + e[0] * v - o[1])];
  const b = {
    P, L, half: wide / 2,
    /** Rings around a plan: `list` holds [height, width as a share, how much the bow sweeps up, how far the ends draw in]. */
    hull(m, plan, list, opts) { s.skin(m, list.map(([y, k, rise = 0, cut = 0]) => [...plan.map(([q, w]) => [q, -w]), ...plan.toReversed().map(([q, w]) => [q, w])].map(([q, w]) => P(L * (q > 0.8 ? q - cut * (q - 0.8) : q), w * b.half * k, y + rise * max(0, (q - 0.35) / 0.65) ** 1.6))), { cap: false, ...opts }); },
    /** A block from u0 to u1 whose front and back lean by `front` and `back` and whose sides lean in by `lean`. */
    block(m, u0, u1, w, y0, y1, { front = 0, back = 0, lean = 0, off = 0 } = {}) { s.skin(m, [[y0, 0], [y1, 1]].map(([y, k]) => [[u0 + back * k, -w + lean * k], [u1 - front * k, -w + lean * k], [u1 - front * k, w - lean * k], [u0 + back * k, w - lean * k]].map(([u, v]) => P(u, v + off, y)))); },
    bar(m, a, c, w) { s.bar(m, P(...a), P(...c), w); },
    rail(spots, high = 0.65) { if (far) return; for (const k of [-1, 1]) spots.forEach(([u, v, y], i) => { b.bar(C.steel, [u, k * v, y], [u, k * v, y + high], 0.04); const n = spots[i + 1]; if (n) b.bar(C.steel, [u, k * v, y + high], [n[0], k * n[1], n[2] + high], 0.04); }); },
  };
  return b;
}
/** The hull that all pleasure boats share, with an open well at the stern. */
function shell(b, plan, high, rise, side, band) {
  b.hull(side, plan, [[-0.4, 0.72, 0, 0.6], [high * 0.78, 0.97, rise * 0.8, 0.12]]); b.hull(band, plan, [[high * 0.78, 0.98, rise * 0.8, 0.1], [high, 1, rise]]);
  b.hull(C.white, plan, [[high - 0.02, 1, rise], [high, 0.9, rise]], { cap: true });
}
function motor(b, r, far) {
  const L = b.L, h = L > 9 ? 1.15 : 0.85, w = b.half, side = pick([C.white, C.white, C.white, C.navy, C.cream], r), band = pick([C.white, C.navy, C.blue, C.white, C.red], (r * 7) % 1), rise = L * 0.05;
  shell(b, PLEASURE, h, rise, side, band);
  if (L > 9) {
    // A cruiser: a long cabin with a steering place on its roof.
    b.block(C.white, L * 0.24, L * 0.8, w * 0.72, h, h + 0.95 + rise * 0.3, { front: L * 0.16, lean: 0.12 }); b.block(C.glass, L * 0.25, L * 0.665, w * 0.72, h + 0.95, h + 1.6, { front: L * 0.07, lean: 0.14 }); b.block(C.white, L * 0.12, L * 0.61, w * 0.76, h + 1.6, h + 1.74);
    b.block(C.white, L * 0.26, L * 0.5, w * 0.58, h + 1.74, h + 2.3, { front: 0.5, lean: 0.08 }); if (r > 0.45) { b.block(pick([C.canvas, C.sand, C.white], (r * 11) % 1), L * 0.16, L * 0.42, w * 0.6, h + 3.5, h + 3.58); if (!far) for (const k of [-1, 1]) for (const u of [0.17, 0.41]) b.bar(C.steel, [L * u, k * w * 0.56, h + 1.7], [L * u, k * w * 0.56, h + 3.5], 0.05); }
    b.block(C.teak, L * 0.02, L * 0.24, w * 0.7, h, h + 0.04); b.rail([[L * 0.6, w * 0.88, h + rise * 0.2], [L * 0.75, w * 0.68, h + rise * 0.45], [L * 0.88, w * 0.38, h + rise * 0.75], [L * 0.98, w * 0.07, h + rise]]);
  } else if (r < 0.6) {
    // A small boat with a cabin at the front and a screen.
    b.block(C.white, L * 0.42, L * 0.86, w * 0.66, h, h + 0.55 + rise * 0.4, { front: L * 0.16, lean: 0.12 }); b.block(C.glass, L * 0.42, L * 0.6, w * 0.64, h + 0.55, h + 1.1, { front: 0.6, back: 0.12, lean: 0.16 });
    b.block(pick([C.canvas, C.sand, C.canvas, C.white], (r * 13) % 1), L * 0.16, L * 0.47, w * 0.68, h + 1.35, h + 1.43); if (!far) for (const k of [-1, 1]) for (const u of [0.17, 0.46]) b.bar(C.steel, [L * u, k * w * 0.64, h], [L * u, k * w * 0.64, h + 1.36], 0.045);
    if (!far) { b.block(C.teak, L * 0.05, L * 0.4, w * 0.62, h, h + 0.03); b.block(C.sand, L * 0.06, L * 0.13, w * 0.6, h, h + 0.4); }
  } else {
    // An open boat under a canvas cover.
    b.block(pick([C.canvas, C.sand, C.gray, C.navy], (r * 17) % 1), L * 0.06, L * 0.72, w * 0.8, h - 0.02, h + 0.55, { front: L * 0.2, back: 0.3, lean: w * 0.42 });
  }
  if (L < 8.5) { b.block(C.dark, -0.42, 0, 0.22, -0.3, h + 0.35, { back: 0.12 }); }
}
function sail(b, r, far) {
  const L = b.L, w = b.half, h = 0.95 + L * 0.02, rise = L * 0.035, top = L * 1.28, m = L * 0.57, cover = pick([C.canvas, C.canvas, C.sand, C.green, C.red], (r * 9) % 1);
  shell(b, PLEASURE, h, rise, pick([C.white, C.white, C.white, C.navy], r), pick([C.navy, C.white, C.blue, C.red], (r * 5) % 1));
  b.block(C.white, L * 0.32, L * 0.76, w * 0.58, h, h + 0.5, { front: L * 0.12, back: 0.05, lean: 0.12 }); if (!far) { b.block(C.glass, L * 0.38, L * 0.62, w * 0.585, h + 0.16, h + 0.36, { lean: 0.05 }); b.block(C.teak, L * 0.03, L * 0.31, w * 0.6, h, h + 0.03); }
  b.bar(C.steel, [m, 0, h], [m, 0, top], far ? 0.2 : 0.14); b.bar(cover, [m - 0.15, 0, h + 1.15], [L * 0.17, 0, h + 1.05], 0.3); b.bar(C.white, [L * 0.965, 0, h + rise + 0.3], [m + 0.15, 0, top * 0.95], 0.11);
  if (far) return;
  for (const k of [-1, 1]) { b.bar(C.rope, [m - 0.1, k * w * 0.94, h], [m, 0, top * 0.97], 0.03); b.bar(C.steel, [m, 0, h + (top - h) * 0.52], [m - 0.15, k * w * 0.5, h + (top - h) * 0.52], 0.06); } b.bar(C.rope, [0.1, 0, h], [m, 0, top], 0.03);
  if (r > 0.5) { b.block(cover, L * 0.24, L * 0.38, w * 0.62, h + 0.95, h + 1.25, { front: 0.5, back: 0.1, lean: 0.2 }); } b.rail([[L * 0.05, w * 0.82, h], [L * 0.35, w * 0.94, h], [L * 0.7, w * 0.78, h + rise * 0.35], [L * 0.97, w * 0.1, h + rise]], 0.6);
}
/** A llaüt, the small wooden boat of this coast, pointed at both ends. */
function llaut(b, r, far) {
  const L = b.L, w = b.half, h = 0.8, band = pick([C.blue, C.green, C.red, C.navy], (r * 5) % 1), end = (q) => 0.5 * max(0, (q - 0.5) / 0.5) ** 2;
  b.hull(C.white, LLAUT, [[-0.35, 0.7, 0, 0.3], [h * 0.8, 0.98, 0.45]]); b.hull(band, LLAUT, [[h * 0.8, 1, 0.45], [h, 1.02, 0.5]]); b.hull(C.teak, LLAUT, [[h - 0.02, 1, 0.5], [h - 0.02, 0.9, 0.5]], { cap: true });
  b.bar(band, [L * 0.985, 0, 0.5], [L, 0, h + end(1) + 0.55], 0.12); b.block(C.white, L * 0.34, L * 0.58, w * 0.52, h, h + 1.5, { lean: 0.06, front: 0.1 }); b.block(band, L * 0.32, L * 0.6, w * 0.6, h + 1.5, h + 1.58); if (!far) b.block(C.glass, L * 0.36, L * 0.585, w * 0.53, h + 0.8, h + 1.3, { lean: 0.02, front: 0.05 });
}
/** A trawler: a high bow, the wheelhouse in front of the middle, and a gantry for the net at the stern. */
function trawler(b, r, far) {
  const L = b.L, w = b.half, h = 1.75, rise = 1.9, side = pick([C.white, C.blue, C.white, C.navy, C.green], r), band = side === C.white ? pick([C.blue, C.red, C.green], (r * 7) % 1) : C.white, lift = (u) => rise * max(0, (u / L - 0.35) / 0.65) ** 1.6;
  b.hull(C.red, WORK, [[-0.6, 0.72, 0, 0.7], [0.25, 0.9, 0, 0.45]]); b.hull(side, WORK, [[0.25, 0.9, 0, 0.45], [h - 0.1, 1, rise * 0.85, 0.08]]); b.hull(band, WORK, [[h - 0.1, 1.01, rise * 0.85, 0.07], [h + 0.15, 1.01, rise * 0.92, 0.04]]); b.hull(side, WORK, [[h + 0.15, 1, rise * 0.92, 0.04], [h + 0.8, 1, rise]]);
  b.hull(C.white, WORK, [[h + 0.8, 1, rise], [h + 0.8, 0.94, rise], [h, 0.93, rise * 0.8]].slice(0, 2)); b.hull("wood #8a7a63", WORK, [[h + 0.02, 0.95, rise * 0.8], [h + 0.03, 0.94, rise * 0.8]], { cap: true });
  const u0 = L * 0.42, u1 = L * 0.68, z = h + 0.1;
  b.block(C.white, u0, u1, w * 0.68, z, z + 2.5, { front: 0.15 }); b.block(C.white, L * 0.49, L * 0.67, w * 0.6, z + 2.5, z + 4.7, { front: -0.15, lean: 0.05 }); b.block(C.glass, L * 0.488, L * 0.674, w * 0.61, z + 3.4, z + 4.25, { front: -0.06, lean: 0.03 }); b.block(band, L * 0.47, L * 0.7, w * 0.7, z + 4.7, z + 4.85);
  if (!far) { for (const k of [-1, 1]) for (const u of [0.46, 0.53, 0.6]) b.block(C.glass, L * u, L * u + 0.55, 0.03, z + 1.3, z + 1.85, { off: k * w * 0.69 }); b.rail([[L * 0.43, w * 0.66, z + 2.5], [L * 0.49, w * 0.66, z + 2.5]], 0.9); b.block(C.orange, L * 0.435, L * 0.475, 0.35, z + 2.5, z + 3.1, { off: w * 0.35 }); }
  // The mast with its lamps, and wires fore and aft
  b.bar(C.white, [L * 0.56, 0, z + 4.8], [L * 0.56, 0, z + 8.4], 0.2); b.bar(C.white, [L * 0.56, -1.1, z + 7], [L * 0.56, 1.1, z + 7], 0.1); b.block(C.white, L * 0.545, L * 0.575, 0.75, z + 5.9, z + 6.08);
  const g = L * 0.06, y = h + 4.6; for (const k of [-1, 1]) { b.bar(band, [g, k * w * 0.72, h], [g + 0.3, k * w * 0.66, y], 0.24); b.bar(band, [g + 0.3, k * w * 0.66, y], [g + 2.4, k * w * 0.72, h], 0.16); if (!far) { b.block(C.dark, g - 0.55, g - 0.4, 0.7, h + 0.7, h + 2.2, { off: k * w * 0.62 }); b.bar(C.rope, [g + 0.3, k * w * 0.4, y], [L * 0.56, 0, z + 7.9], 0.05); } } b.bar(band, [g + 0.3, -w * 0.72, y], [g + 0.3, w * 0.72, y], 0.24);
  if (!far) b.bar(C.rope, [L * 0.98, 0, h + 0.8 + rise], [L * 0.56, 0, z + 8.2], 0.05);
  // Nets on the drum and on deck, and the winch
  b.block(C.net, L * 0.13, L * 0.2, w * 0.5, h, h + 1.25, { front: 0.4, back: 0.4 }); b.block(pick([C.net, C.orange, C.blue], (r * 3) % 1), L * 0.24, L * 0.31, w * 0.34, h, h + 0.65, { front: 0.3, back: 0.3, lean: 0.3, off: w * 0.3 }); b.block(C.gray, L * 0.35, L * 0.4, w * 0.5, h, h + 0.95); void lift;
}
const KINDS = { motor: [motor, (L) => 1.05 + L * 0.225], sail: [sail, (L) => 1.05 + L * 0.21], llaut: [llaut, (L) => 0.5 + L * 0.29], trawler: [trawler, (L) => 1.2 + L * 0.225] };

/** A floating jetty along a line, 2.4 m wide, with a pile every 12 m and posts for water and power. */
function jetty(s, o, line, { wide = 2.4, far } = {}) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, c] = [line[i], line[i + 1]], long = hypot(c[0] - a[0], c[1] - a[1]); if (long < 1) continue;
    const t = [(c[0] - a[0]) / long, (c[1] - a[1]) / long], P = (u, v, y) => { const q = [a[0] + t[0] * u - t[1] * v, a[1] + t[1] * u + t[0] * v]; return [q[0] - o[0], sea([a[0] + t[0] * u, a[1] + t[1] * u]) - sea(o) + y, -(q[1] - o[1])]; };
    const n = max(1, Math.round(long / 6)), ring = (u, y0, y1, w) => [P(u, -w, y0), P(u, w, y0), P(u, w, y1), P(u, -w, y1)];
    for (let k = 0; k < n; k++) {
      const [u, q] = [(long * k) / n, (long * (k + 1)) / n], piece = (m, y0, y1, w) => { const A = ring(u, y0, y1, w), B = ring(q, y0, y1, w); for (let j = 0; j < 4; j++) { const g = (j + 1) % 4; s.quad(m, A[g], A[j], B[j], B[g]); } s.quad(m, ...B); s.quad(m, ...A.toReversed()); };
      piece(C.concrete, -0.35, 0.5, wide / 2); piece(k % 2 ? C.plank : C.teak, 0.5, 0.58, wide / 2 - 0.12);
      if (k % 2 === 0) s.bar(C.pile, P(u + 0.4, (k % 4 ? 1 : -1) * (wide / 2 + 0.15), -1), P(u + 0.4, (k % 4 ? 1 : -1) * (wide / 2 + 0.15), 2.3), 0.28); if (!far && k % 2) s.bar(C.white, P(u, 0.75, 0.58), P(u, 0.75, 1.6), 0.22);
    }
  }
}
/** Boats side by side with their sterns to a line. `out` is 1 for its left side and -1 for its right. Longer boats lie toward the jetty's end, where the water is deeper. */
function row(list, a, c, out, { from = 3, to = 2, gap = 1.3, full = 0.88, sizes = [6.5, 11], sails = 0.4, llauts = 0.06, clear = () => true } = {}) {
  const long = hypot(c[0] - a[0], c[1] - a[1]), t = [(c[0] - a[0]) / long, (c[1] - a[1]) / long], v = [-t[1] * out, t[0] * out];
  for (let u = from; u < long - to;) {
    const r = chance(a[0] + u, a[1] - u * out), q = chance(u * 3.1, a[0] + out), d = u / long, L = sizes[0] + (sizes[1] - sizes[0]) * min(1, max(0, d * 0.65 + q * 0.5 - 0.08)), kind = L > 7.5 && r < sails ? "sail" : L < 8 && r > 1 - llauts * 2 ? "llaut" : "motor", wide = KINDS[kind][1](L), mid = u + wide / 2;
    if (mid + wide / 2 > long - to) break;
    const spot = [a[0] + t[0] * mid + v[0] * gap, a[1] + t[1] * mid + v[1] * gap];
    // Some boats lie with the bow to the jetty, as in the photos.
    if (chance(r * 91, u) < full && clear(spot, v, L)) list.push(chance(u, r * 37) < 0.16 ? { from: [spot[0] + v[0] * L, spot[1] + v[1] * L], turn: atan2(-v[1], -v[0]), L, wide, kind, r: q } : { from: spot, turn: atan2(v[1], v[0]), L, wide, kind, r: q });
    u += wide + 0.55;
  }
}
function draw(o, boats, jetties, far) { const s = shape(); for (const j of jetties) jetty(s, o, j, { far }); for (const { from, turn, L, wide, kind, r } of boats) KINDS[kind][0](boat(s, o, from, turn, L, wide, far), r, far); return s; }

const flat = (list) => list.map(([lat, lon]) => { const [x, y] = map.exact({ lat, lon }); return [x / 2, y / 2]; });
export { boat, draw, flat, row, C };

// The jetties as on OpenStreetMap: ways 26318799, 26318827, 26318842, 26318849, 26318850 and 168275368, each from its foot on the quay.
const LINES = { b: [[38.6389926, 0.0711833], [38.6386638, 0.0701512]], c: [[38.6386896, 0.071352], [38.6382978, 0.0701515]], d: [[38.6382677, 0.0715625], [38.6378799, 0.0703644]], e: [[38.6379162, 0.0717118], [38.6375099, 0.070476]], f: [[38.6368994, 0.071021], [38.6373051, 0.0708115]], g: [[38.6359342, 0.0697485], [38.6361973, 0.0686499]] };
const J = Object.fromEntries(Object.entries(LINES).map(([k, l]) => [k, flat(l)]));
const both = (list, [a, c], o) => { row(list, a, c, 1, o); row(list, a, c, -1, o); };
const north = [], south = [], fleet = [];
both(north, J.b, { sizes: [6.2, 10], sails: 0.25, llauts: 0.14, from: 5 }); both(north, J.c, { sizes: [6.8, 11.5], from: 5 });
both(south, J.d, { sizes: [7.5, 12.5], sails: 0.45, from: 5 }); both(south, J.e, { sizes: [8, 14], sails: 0.5, from: 14 });
row(south, ...J.f, 1, { sizes: [6, 8], sails: 0, from: 8 }); row(south, ...J.g, -1, { sizes: [9.5, 14], sails: 0.6, full: 0.7 });
// The fishing fleet lies along the quay of the Lonja, on the west side of the basin: bows out, sterns to the quay.
const QUAY = [[967, -207], [941, -287], [997, -423]];
const TRAWLERS = [[0, 12, 20], [0, 20, 22], [0, 28, 19], [0, 36, 21.5], [0, 44, 23], [0, 52, 20], [0, 60, 18.5], [1, 14, 21], [1, 22, 19.5], [1, 38, 22], [1, 46, 18], [1, 54, 20.5]];
for (const [i, u, L] of TRAWLERS) { const [a, c] = [QUAY[i], QUAY[i + 1]], long = hypot(c[0] - a[0], c[1] - a[1]), t = [(c[0] - a[0]) / long, (c[1] - a[1]) / long], v = [-t[1], t[0]], turn = atan2(v[1], v[0]) ; fleet.push({ from: [a[0] + t[0] * u + v[0] * 2, a[1] + t[1] * u + v[1] * 2], turn, L, wide: KINDS.trawler[1](L), kind: "trawler", r: chance(u, L) }); }

// The Lonja and the yacht club come first. The boats use the same map ids, so any from an earlier run would be taken for the buildings.
writeFileSync(join(folder, "scene.json"), JSON.stringify({ ...scene, models: (scene.models ?? []).filter((m) => !/^calpe-(marina|fishing)/.test(m.name)) }));
await addBuildings(folder, by);

const temp = mkdtempSync(join(tmpdir(), "calpe-harbour-"));
try {
  for (const m of [
    { id: "calpe-marina-north", name: "Real Club Náutico de Calpe", building: "w141309218", o: [1100, -262], boats: north, jetties: [J.b, J.c], ways: "ways 26318799 and 26318827" },
    { id: "calpe-marina-south", name: "Real Club Náutico de Calpe", building: "w141309218", o: [1060, -400], boats: south, jetties: [J.d, J.e, J.f, J.g], ways: "ways 26318842, 26318849, 26318850 and 168275368" },
    { id: "calpe-fishing-fleet", name: "Lonja de Pescadores", building: "w23949692", o: [975, -290], boats: fleet, jetties: [] },
  ]) {
    const { lat, lon } = map.from(m.o.map((v) => v * 2)), at = [lat, lon].map((v) => Math.round(v * 1e6) / 1e6), file = join(temp, `${m.id}.glb`), plain = join(temp, `${m.id}-far.glb`);
    writeFileSync(file, glb(draw(m.o, m.boats, m.jetties, false))); writeFileSync(plain, glb(draw(m.o, m.boats, m.jetties, true)));
    await addLandmark(folder, file, { id: m.id, name: m.name, building: m.building, by, at, plain, partly: true, open: true, credit: "OpenStreetMap contributors", license: "ODbL-1.0", source: "https://www.openstreetmap.org/copyright",
      notes: `Drawn in code by site/scripts/art/calpe-harbour.mjs. ${m.jetties.length ? `The jetties' lines are from OpenStreetMap (${m.ways}). ` : "The quay's line is from OpenStreetMap. "}The ${m.boats.length} boats are typical ones, not particular boats, and their sizes and places are estimates.` }, console.log);
    console.log(`  ${m.boats.length} boats`);
  }
} finally { rmSync(temp, { recursive: true }); }
