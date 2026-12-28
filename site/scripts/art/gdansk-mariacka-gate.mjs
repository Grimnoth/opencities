// St. Mary's Gate and the Society house with its tower, at the river end of Mariacka Street in Gdańsk.
// Plans are OpenStreetMap's. Eaves, ridges, gables, the oriel, the turrets and the tower are measured in GUGiK's open 0.5 m surface model. Windows, arches, stone bands and gables are drawn by eye from open photos on Wikimedia Commons.
// Heights count from the real street. The map's own ground falls faster toward the river, so walls go on down below it.
// Run with: node site/scripts/art/gdansk-mariacka-gate.mjs [gate] [society]
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { ground, LASER } from "./gdansk-mariacka.mjs";
import { lighten } from "./gdansk-light.mjs";
import { parts } from "./gdansk-parts.mjs";
import { walls } from "./gdansk-walls.mjs";
import { masonry } from "./masonry.mjs";
import { glb } from "./tools.mjs";

const { PI, cos, sin, hypot, min, max, abs } = Math, LOW = -6;
const BRICK = "brick #9f4f39", OLD = "brick #a5583e", DEEP = "brick #7f3f2f", STONE = "stone #c6bda6", SILL = "stone #a49b87", TILE = "slate #a5462f", ZINC = "lead #55595c", BLACK = "metal #2f3133", GREEN = "paint #6f9c80", DARK = "paint #54302a", GLASS = "glass #3d4d58", IRON = "metal #2b2c2d", GOLD = "gold #c99a35", RED = "paint #a3282a", OAK = "paint #4a3427", SHADE = "paint #221e1c";

/** Drawing tools on a frame: u along a line on Poland's grid, v to its left. */
export function studio(at, [e, n], [de, dn], side = 1) {
  const l = hypot(de, dn), t = [de / l, dn / l], r = [-t[1] * side, t[0] * side], k = masonry(), w = walls(k), p = parts(k, w), P = (u, v) => [e - at[0] + t[0] * u + r[0] * v, n - at[1] + t[1] * u + r[1] * v];
  return { k, w, p, P, s: k.s, side: (a, b) => w.wall(P(...a), P(...b)), grid: (u, v) => [e + t[0] * u + r[0] * v, n + t[1] * u + r[1] * v] };
}
export const rect = (x, w, y0, y1) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], [x - w / 2, y1]];
/** A flat brick arch over a window, with three pale stones in it. */
function lintel({ w, p }, f, x, wide, y, d = 0.02) { const n = 7; for (let i = 0; i < n; i++) { const a = ((i - 3) / 3) * 0.5, c = x + ((i - 3) / 3) * (wide / 2 + 0.12), stone = i % 3 === 0; w.flat(stone ? STONE : DEEP, f, [[c - 0.1 - a * 0.02, y + 0.04], [c + 0.1 - a * 0.02, y + 0.04], [c + 0.13 + a * 0.3, y + 0.42 - abs(a) * 0.1], [c - 0.13 + a * 0.3, y + 0.42 - abs(a) * 0.1]], d + (stone ? 0.03 : 0)); } }
/** Pale stones up a corner, long and short in turn. */
export const quoins = ({ w }, f, x, dir, y0, y1, d = 0.04) => { for (let y = y0, i = 0; y + 0.3 <= y1; y += 0.32, i++) { const l = i % 2 ? 0.28 : 0.46; w.block(STONE, f, dir > 0 ? x : x - l, dir > 0 ? x + l : x, y, y + 0.3, 0, d); } };
const roofSide = (s, m, a, b, c, d) => s.quad(m, a, b, c, d), up = ([e, n], y) => [e, y, -n];
export const vane = (s, k, [e, n], y, h) => { k.turned(BLACK, e, n, [[0.06, y], [0.04, y + h * 0.5], [0.02, y + h]], 6); k.turned(GOLD, e, n, [[0.01, y + h * 0.42], [0.15, y + h * 0.48], [0.01, y + h * 0.54]], 8); s.quad(BLACK, [e, y + h * 0.75, -n], [e + 0.7, y + h * 0.77, -n], [e + 0.6, y + h * 0.92, -n], [e, y + h * 0.94, -n]); s.quad(BLACK, [e, y + h * 0.94, -n], [e + 0.6, y + h * 0.92, -n], [e + 0.7, y + h * 0.77, -n], [e, y + h * 0.75, -n]); };
const place = (id, { s, at, zero, building, name, notes, extra = [] }) => { for (const l of s.sets.values()) for (let i = 1; i < l.length; i += 3) l[i] += zero - ground(...at); const [lon, lat] = fromGrid(...at); return { s, id, building, name, notes, extra, at: `${lat.toFixed(7)}, ${lon.toFixed(7)}` }; };

function gate() {
  const at = [477694.8, 720646.4], q = studio(at, [477696.1, 720658.0], [-7.1, -17]), { k, w, p, P, s, side } = q, { flat, block, pointed } = w, L = 23.6, W = 7.35, EAVE = 11.9, RIDGE = 18.2, MID = 15, HALF = 2.85, V = 3.4;
  // Seen from outside, the street front runs from its north end to the south, and the river front the other way.
  for (const [f, river, c] of [[side([0, 0], [L, 0]), false, MID], [side([L, W], [0, W]), true, L - MID]]) {
    const top = 4.55, arch = pointed(c, 3.9, LOW, top, 0.95, 9), out = 0.22;
    // Brick wings with tall pointed niches, each holding three or four small windows
    for (const [a, b] of [[0, c - HALF], [c + HALF, L]]) {
      const n = max(1, Math.round((b - a) / 2.2)), step = (b - a) / n, holes = [], deep = -0.2;
      for (let i = 0; i < n; i++) holes.push(pointed(a + step * (i + 0.5), step * 0.66, river ? 2.2 : 5.1, 11.3, 0.95, 7));
      flat(OLD, f, [[a, LOW], [b, LOW], [b, EAVE], [a, EAVE]], 0, holes);
      for (const [i, h] of holes.entries()) {
        const x = a + step * (i + 0.5), wide = step * 0.66, rows = river ? [[3.2, 4.5], [6.2, 7.5]] : [[6.0, 7.2]], ws = [...rows.map(([y0, y1]) => rect(x, 0.62, y0, y1)), p.arch(x, 0.68, 8.85, 10.35)];
        p.reveal(OLD, f, h, 0, deep); flat(OLD, f, h, deep, ws); for (const r of ws) { p.reveal(DEEP, f, r, deep, deep - 0.22); p.sash(DARK, GLASS, f, r, deep - 0.22, { bars: [3, 5], wide: 0.06, thin: 0.02, posts: 0 }); block(SILL, f, x - 0.42, x + 0.42, r[0][1] - 0.1, r[0][1], deep, 0.04); }
        // A rib down the middle of the niche, ending in two small arches
        p.trim(DEEP, f, h, 0.12, 0.05);
        if (!river) for (const y of [0.9, 3.0]) { const r = p.arch(x, 0.55, y, y + 1.15); p.trim(DEEP, f, r, 0.12, 0.05, true); flat(SHADE, f, r, 0.015); for (const o of [-0.13, 0, 0.13]) s.bar(IRON, f.at(x + o, y, 0.05), f.at(x + o, y + 1.05, 0.05), 0.025); }
      }
      for (let i = 0; i <= n; i++) { const x = min(b - 0.17, max(a + 0.17, a + step * i)); block(OLD, f, x - 0.16, x + 0.16, river ? 1.6 : 4.6, EAVE - 0.3, 0, 0.12); }
      p.slabs(DEEP, f, a, b, [[EAVE - 0.42, EAVE - 0.28, 0.12], [EAVE - 0.28, EAVE - 0.14, 0.2], [EAVE - 0.14, EAVE, 0.3]]); block(DEEP, f, a, b, river ? 1.45 : 4.45, river ? 1.6 : 4.6, 0, 0.08);
    }
    // The middle, with the gateway, stands a little forward and ends in a stepped gable.
    const steps = [[HALF, 13.9], [HALF * 0.76, 15.3], [HALF * 0.5, 16.7], [HALF * 0.24, 17.6]], outline = [[c - HALF, LOW], [c + HALF, LOW], ...steps.flatMap(([h, y], i) => [[c + h, y], [c + (steps[i + 1]?.[0] ?? 0), y]]).slice(0, -1), ...[...steps].reverse().flatMap(([h, y], i, a) => (i ? [[c - (a[i - 1][0]), y], [c - h, y]] : [[c - h, y]]))];
    const lancet = [-1.75, 0, 1.75].map((o) => pointed(c + o, 1.15, 5.2, o ? 13.1 : 15.4, 0.95, 7)), wins = [];
    flat(BRICK, f, outline, out, [arch, ...lancet]);
    for (const [i, h] of lancet.entries()) {
      const x = c + (i - 1) * 1.75, rows = i === 1 ? [[8.9, 10.3], [11.9, 13.2]] : [[6.4, 7.6], [8.9, 10.3]], ws = [...rows.map(([a, b]) => rect(x, 0.66, a, b)), ...(i === 1 ? [] : [p.arch(x, 0.62, 11.2, 12.3)])]; wins.push(...ws);
      p.reveal(BRICK, f, h, out, out - 0.22); flat(BRICK, f, h, out - 0.22, ws); for (const r of ws) { p.reveal(DEEP, f, r, out - 0.22, out - 0.42); p.sash(DARK, GLASS, f, r, out - 0.42, { bars: [3, 5], wide: 0.06, thin: 0.02, posts: 0 }); }
      p.trim(DEEP, f, h, 0.12, out + 0.05);
    }
    for (const x of [c - HALF, c + HALF]) { s.quad(BRICK, f.at(x, LOW, x < c ? 0 : out), f.at(x, LOW, x < c ? out : 0), f.at(x, 13.9, x < c ? out : 0), f.at(x, 13.9, x < c ? 0 : out)); }
    // Merlons and moulded steps, with the back of the gable
    for (const [i, [h, y]] of steps.entries()) for (const o of [-1, 1]) { const a = steps[i + 1]?.[0] ?? 0, m = c + (o * (h + a)) / 2, wide = h - a; block(BRICK, f, m - wide / 2, m + wide / 2, y - 0.02, y + 0.12, -0.45, out + 0.08); block(BRICK, f, m - wide * 0.32, m + wide * 0.32, y + 0.12, y + 0.62, -0.38, out); block(DEEP, f, m - wide * 0.38, m + wide * 0.38, y + 0.62, y + 0.74, -0.42, out + 0.05); }
    for (const [i, [h, y]] of steps.entries()) { const y0 = i ? steps[i - 1][1] : 10; for (const o of [-1, 1]) s.quad(BRICK, f.at(c + o * h, y0, o > 0 ? out : -0.45), f.at(c + o * h, y0, o > 0 ? -0.45 : out), f.at(c + o * h, y, o > 0 ? -0.45 : out), f.at(c + o * h, y, o > 0 ? out : -0.45)); s.quad(BRICK, f.at(c + h, y0, -0.45), f.at(c - h, y0, -0.45), f.at(c - h, y, -0.45), f.at(c + h, y, -0.45)); }
    // Pale stones around the gateway, and the coat of arms over it
    const big = pointed(c, 3.9 + 0.84, LOW, top + 0.5, 0.95, 9); flat(STONE, f, big, out + 0.05, [arch]); p.reveal(STONE, f, arch, out + 0.05, -0.75); big.forEach((a, i) => { const b = big[(i + 1) % big.length]; s.quad(STONE, f.at(...a, out + 0.05), f.at(...a, out), f.at(...b, out), f.at(...b, out + 0.05)); });
    for (const o of [-1, 1]) block(STONE, f, c + o * 2.2 - 0.35, c + o * 2.2 + 0.35, LOW, 0.9, 0, out + 0.22);
    const y = river ? 5.75 : 5.55; block(river ? STONE : GOLD, f, c - 0.75, c + 0.75, y, y + 0.95, 0, out + 0.1); block(STONE, f, c - 0.85, c + 0.85, y - 0.12, y, 0, out + 0.14);
    if (river) for (const o of [-0.45, 0, 0.45]) { flat(SILL, f, [[c + o, y + 0.12], [c + o + 0.17, y + 0.4], [c + o + 0.17, y + 0.8], [c + o - 0.17, y + 0.8], [c + o - 0.17, y + 0.4]], out + 0.14); }
    else { flat(RED, f, [[c, y + 0.08], [c + 0.22, y + 0.32], [c + 0.22, y + 0.86], [c - 0.22, y + 0.86], [c - 0.22, y + 0.32]], out + 0.13); for (const v of [0.3, 0.52]) { block("paint #e6e0cc", f, c - 0.09, c + 0.09, y + v + 0.05, y + v + 0.09, out, out + 0.15); block("paint #e6e0cc", f, c - 0.02, c + 0.02, y + v, y + v + 0.14, out, out + 0.15); } for (const o of [-0.48, 0.48]) block("gold #a77c2a", f, c + o - 0.12, c + o + 0.12, y + 0.12, y + 0.8, out, out + 0.14); }
    // Iron lanterns beside the gateway
    for (const o of [-3.4, 3.4]) { s.bar(IRON, f.at(c + o, 4.6, 0), f.at(c + o, 4.6, 0.85), 0.045); const [x, , z] = f.at(c + o, 0, 0.85); k.turned("lamp #ffdf9f", x, -z, [[0.09, 3.85], [0.16, 4.3]], 6); k.turned(IRON, x, -z, [[0.2, 4.3], [0.06, 4.52], [0.02, 4.6]], 6); k.turned(IRON, x, -z, [[0.03, 3.78], [0.1, 3.85]], 6); }
  }
  // The way through, under a pointed vault
  const inside = side([0, 0], [L, 0]), tunnel = pointed(MID, 4.1, LOW, 4.75, 0.95, 9); p.reveal("brick #8f4a37", inside, tunnel, -0.7, -W + 0.7);
  // Ends, and a tiled roof with small dormers
  for (const [a, b] of [[[0, W], [0, 0]], [[L, 0], [L, W]]]) { const f = side(a, b), m = f === undefined ? 0 : a[1] ? W - V : V; flat(OLD, f, [[0, LOW], [W, LOW], [W, EAVE], [m, RIDGE + 0.35], [0, EAVE]], 0); flat(OLD, f, [[0, EAVE], [m, RIDGE + 0.35], [W, EAVE], [W, EAVE - 0.4], [0, EAVE - 0.4]], 0.01); }
  const pt = (u, v, y) => up(P(u, v), y);
  for (const [a, b] of [[0, MID - HALF], [MID + HALF, L], [MID - HALF, MID + HALF]]) { const e = b - a > 2 * HALF + 0.1 || a !== MID - HALF ? 0.35 : -0.3, dip = (e * (RIDGE - EAVE)) / V; s.quad(TILE, pt(b, -e, EAVE - dip * 0.9), pt(a, -e, EAVE - dip * 0.9), pt(a, V, RIDGE), pt(b, V, RIDGE)); s.quad(TILE, pt(a, W + e, EAVE - dip * 0.8), pt(b, W + e, EAVE - dip * 0.8), pt(b, V, RIDGE), pt(a, V, RIDGE)); }
  for (let u = 0; u < L; u += 0.4) k.turned(TILE, ...P(u + 0.2, V), [[0.15, RIDGE - 0.1], [0.13, RIDGE + 0.1], [0.05, RIDGE + 0.16]], 6);
  // The gables' own small roofs run back into the main one.
  for (const [o, v0] of [[-1, 0.3], [1, W - 0.3]]) { const y = 17.0; for (const g of [-1, 1]) { const q4 = [pt(MID, v0, y), pt(MID, V, y), pt(MID + g * HALF, V, 13.2), pt(MID + g * HALF, v0, 13.2)]; s.quad(TILE, ...(g * o > 0 ? q4 : [...q4].reverse())); } }
  for (const v of [0, 1]) for (const u of [2.6, 5.2, 7.9, 10.4, 19.4, 21.8]) { if (v && (u < 3 || u > 21)) continue; const d = 0.5, y0 = 13.0, vIn = v ? W - 0.95 : 0.6, dir = v ? -1 : 1, f = v ? side([u + d, vIn], [u - d, vIn]) : side([u - d, vIn], [u + d, vIn]); flat(DARK, f, rect(d, 2 * d, y0, y0 + 0.95), 0); p.sash(DARK, GLASS, f, rect(d, 2 * d - 0.16, y0 + 0.12, y0 + 0.86), 0.02, { bars: [3, 3], wide: 0.05, thin: 0.02 }); const back = vIn + dir * 1.6, r = [pt(u - d - 0.12, vIn - dir * 0.18, y0 + 0.92), pt(u + d + 0.12, vIn - dir * 0.18, y0 + 0.92), pt(u + d + 0.12, back, y0 + 2.3), pt(u - d - 0.12, back, y0 + 2.3)]; s.quad(TILE, ...(v ? r : [r[1], r[0], r[3], r[2]])); s.quad(TILE, ...(v ? [r[1], r[0], r[3], r[2]] : r)); for (const o of [-1, 1]) { const t3 = [pt(u + o * d, vIn, y0), pt(u + o * d, vIn, y0 + 0.93), pt(u + o * d, vIn + dir * 1.5, y0 + 2.2)]; s.tri(TILE, ...t3); s.tri(TILE, t3[0], t3[2], t3[1]); } }
  for (const [u, v, h] of [[11.4, 4.2, 18.9], [18.4, 4.3, 18.8]]) { const [e, n] = P(u, v); k.square(OLD, e, n, [[0.42, 15], [0.42, h - 0.25], [0.5, h - 0.2], [0.5, h]], 21); }
  // Two eight-sided turrets on the river side, with pointed tiled roofs
  for (const [u, v] of [[0.9, 6.0], [24.0, 6.1]]) {
    const [e, n] = P(u, v), R = 1.85, corner = (r, i) => [e + r * cos(((i + 0.5) * PI) / 4 + 0.38), n + r * sin(((i + 0.5) * PI) / 4 + 0.38)], ringAt = (r, y) => Array.from({ length: 8 }, (_, i) => up(corner(r, i), y));
    for (let i = 0; i < 8; i++) { const f = w.wall(corner(R, i), corner(R, i + 1)), l = f.long; const slits = [[3.2, 4.4], [7.6, 8.7], [11.6, 12.7], [15.2, 16.2]].filter((_, j) => (i + j) % 2 === 0).map(([a, b]) => rect(l / 2, 0.26, a, b)); flat(OLD, f, [[0, LOW], [l, LOW], [l, 17.6], [0, 17.6]], 0, slits); for (const r of slits) { p.reveal(DEEP, f, r, 0, -0.3); flat(SHADE, f, r, -0.3); }
      // Pale plaster frames low down, and darker bricks in lozenges higher up
      for (const [a, b] of [[0.4, 4.6], [4.9, 8.6]]) { for (const x of [0.02, l - 0.08]) block(STONE, f, x, x + 0.06, a, b, 0, 0.03); block(STONE, f, 0, l, b, b + 0.09, 0, 0.03); }
      for (let y = 9.6; y < 16.6; y += 1.7) flat(DEEP, f, [[l / 2, y], [l / 2 + 0.36, y + 0.6], [l / 2, y + 1.2], [l / 2 - 0.36, y + 0.6]], 0.012); }
    s.skin(STONE, [ringAt(R + 0.02, 12.95), ringAt(R + 0.1, 13.02), ringAt(R + 0.1, 13.12), ringAt(R, 13.18)], { cap: false }); s.skin(DEEP, [ringAt(R, 17.2), ringAt(R + 0.12, 17.35), ringAt(R + 0.24, 17.6)], { cap: false });
    s.skin(TILE, [ringAt(R + 0.36, 17.5), ringAt(R * 0.92, 18.35), ringAt(0.1, 22.3)], { base: true }); vane(s, k, [e, n], 22.2, 1.5);
  }
  const [a, b] = [q.grid(MID, -1.3), q.grid(MID, W + 1.3)].map((g) => fromGrid(...g).reverse().map((v) => v.toFixed(7)));
  return { s, at, zero: 6.9, building: "w96723943", name: "St. Mary's Gate", extra: ["--gate", `3.8, 4, ${a}, ${b}`], notes: "Drawn by site/scripts/art/gdansk-mariacka-gate.mjs. The plan is OpenStreetMap's. The eaves at 12 m, the ridge and the gables at 18 m and the turrets at 22 m are measured in GUGiK's open surface model (0.5 m, flown in 2024). Niches, windows, the gateway and the arms over it are drawn by eye from open photos on Wikimedia Commons. The size of the gateway is estimated. The map's ground falls 2 m from the street to the river here, more than the real one, so the river side looks a little taller." };
}

function society() {
  const at = [477681.6, 720631.5], q = studio(at, [477679, 720641.6], [4.6, -1.5]), { k, w, p, P, s, side } = q, { flat, block } = w, plan = [[0, 0], [-0.16, -19.2], [8.1, -19.35], [10.16, -3.4], [9.9, 0]], EAVE = 21.2, pt = (u, v, y) => up(P(u, v), y);
  /** A window with green frames, pale corner stones and a brick arch. */
  const window = (f, x, wide, y0, y1, d = 0) => { const r = rect(x, wide, y0, y1); p.reveal(GREEN, f, r, d, d - 0.2); p.sash(GREEN, GLASS, f, r, d - 0.2, { bars: [wide > 1.6 ? 6 : wide > 0.9 ? 4 : 2, 5], wide: 0.1, thin: 0.035, posts: 1, beams: [y0 + (y1 - y0) * 0.6] }); block(STONE, f, x - wide / 2 - 0.12, x + wide / 2 + 0.12, y0 - 0.13, y0, 0, d + 0.09); lintel(q, f, x, wide, y1, d); for (const o of [-1, 1]) for (const y of [y0 + 0.05, y0 + (y1 - y0) * 0.5, y1 - 0.3]) block(STONE, f, x + o * (wide / 2 + 0.13) - 0.13, x + o * (wide / 2 + 0.13) + 0.13, y, y + 0.26, 0, d + 0.03); return r; };
  const band = (f, a, b, y, d = 0) => p.slabs(STONE, f, a, b, [[y, y + 0.1, d + 0.06], [y + 0.1, y + 0.24, d + 0.14], [y + 0.24, y + 0.32, d + 0.08]], 0, d);
  const face = (f, long, list, extra = []) => { const holes = [...list.map(([x, wide, a, b]) => rect(x, wide, a, b)), ...extra]; flat(BRICK, f, [[0, LOW], [long, LOW], [long, EAVE], [0, EAVE]], 0, holes); for (const [x, wide, a, b] of list) window(f, x, wide, a, b); };
  // The street front stands between the tower and the next house. Seen from the street, the tower is on its left.
  const F = 6.55, fr = side([F, 0], [0, 0]), floors = [[4.1, 6.9], [8.1, 10.6], [11.9, 14.3], [15.6, 17.9]], cols = [2.35, 4.95], door = p.arch(1.0, 1.15, 2.6, 5.4);
  face(fr, F, floors.flatMap(([a, b]) => cols.map((x) => [x, 1.55, a, b])), [door]); quoins(q, fr, F, -1, 2.7, EAVE); for (const y of [7.3, 11.05, 14.8, 18.5]) band(fr, 0, F, y);
  p.reveal(STONE, fr, door, 0, -0.35); flat(OAK, fr, door, -0.35); block(OAK, fr, 0.98, 1.02, 2.6, 5.2, -0.35, -0.3); p.trim(STONE, fr, door, 0.26, 0.08); for (const x of cols) { block(STONE, fr, x - 0.05, x + 0.05, 7.62, 8.0, 0, 0.05); }
  // The gable over it: stone scrolls and pinnacles on a brick field
  const gable = (f, c, half, y0, y1, rows, depth = -0.5) => {
    const prof = [[1, 0], [1, 0.17], [0.92, 0.2], [0.86, 0.3], [0.9, 0.33], [0.78, 0.36], [0.72, 0.5], [0.76, 0.53], [0.6, 0.56], [0.52, 0.7], [0.55, 0.73], [0.38, 0.77], [0.24, 0.92], [0.12, 1]], H = y1 - y0, R = prof.map(([a, b]) => [c + a * half, y0 + b * H]), Lh = prof.map(([a, b]) => [c - a * half, y0 + b * H]).reverse(), ring = [...R, ...Lh], holes = rows.flatMap(([n, wide, a, b, step]) => Array.from({ length: n }, (_, i) => [c + (i - (n - 1) / 2) * step, wide, a, b]));
    flat(BRICK, f, ring, 0, holes.map(([x, wide, a, b]) => rect(x, wide, a, b))); flat(BRICK, { at: (x, y, d) => f.at(2 * c - x, y, depth - d) }, ring, 0); for (const h of holes) window(f, ...h);
    for (let i = 0; i + 1 < ring.length; i++) { const a = ring[i], b = ring[i + 1]; s.quad(STONE, f.at(...a, 0.1), f.at(...a, depth - 0.08), f.at(...b, depth - 0.08), f.at(...b, 0.1)); }
    p.trim(STONE, f, ring, 0.02, 0.1, true); const inner = ring.map(([x, y]) => [c + (x - c) * 0.93, y - 0.12]); for (let i = 0; i + 1 < ring.length; i++) s.quad(STONE, f.at(...inner[i], 0.1), f.at(...ring[i], 0.1), f.at(...ring[i + 1], 0.1), f.at(...inner[i + 1], 0.1));
    for (const [a, b] of prof.slice(2).filter((_, i) => i % 3 === 0)) for (const o of [-1, 1]) k.hoop(STONE, f, [c + o * (a * half + 0.05), y0 + b * H + 0.08], [[0.27, -0.1], [0.27, 0.16], [0.13, 0.2], [0.1, 0.12]], 12);
    for (const [i, t] of [0.19, 0.35, 0.55, 0.75].entries()) if (H > 4 || i % 2) { const h = half * (1 - t * 0.85); block(STONE, f, c - h, c + h, y0 + t * H, y0 + t * H + 0.14, 0, 0.09); }
    for (const x of [-0.66, -0.33, 0, 0.33, 0.66]) { const h = min(0.8, (1 - abs(x)) * 0.95) * H; if (H > 4) block(STONE, f, c + x * half - 0.06, c + x * half + 0.06, y0, y0 + h, 0, 0.05); }
    const [x, , z] = f.at(c, 0, depth / 2); k.turned(STONE, x, -z, [[0.34, y1 - 0.05], [0.4, y1 + 0.1], [0.22, y1 + 0.25], [0.32, y1 + 0.6], [0.3, y1 + 0.8], [0.12, y1 + 1.05], [0.17, y1 + 1.2], [0.03, y1 + 1.7]], 10); return [[x, -z], y1 + 1.6];
  };
  const [tip, high] = gable(fr, 2.35, 4.25, EAVE, 28.9, [[2, 1.1, 21.6, 23.3, 2.3], [2, 0.75, 24.6, 25.8, 1.9]]); vane(s, k, tip, high, 2.4); band(fr, 0, F, EAVE - 0.3);
  // The long side toward the river
  const rv = side(plan[2], plan[3]), RL = rv.long, or = [9.3, 14.75], mid = 12, single = [1.25, 8.75, 15.4], storeys = [[3.7, 6.2], [7.7, 9.6], [11.1, 13], [14.6, 16.2]];
  const oriel = (x) => x > or[0] - 0.7 && x < or[1] + 0.3, list = storeys.flatMap(([a, b], j) => [...single.map((x) => [x, j === 3 ? 0.75 : 0.95, a, b]), ...(j < 3 ? [[5.2, 2.4, a, b]] : [[4.4, 0.75, a, b], [6, 0.75, a, b]]), [13.4, 1.4, a, min(b, 16)]]).filter(([x]) => x < RL - 0.6), attic = [1.25, 4.4, 6, 8.5].map((x) => [x, 0.85, 18.4, 20]);
  face(rv, RL, [...list, ...attic]); quoins(q, rv, 0, 1, 0.3, EAVE); band(rv, 0, or[0], 17.4); for (const x of [2, 6.4, 10.6]) { const r = p.arch(x, 1.05, LOW, 2.0); flat(OAK, rv, r, 0.02); p.trim(STONE, rv, r, 0.16, 0.06, false); }
  // The oriel: narrow below, wide above, under two small gables
  const out = 1.35, sidesOf = (a, b, y0, y1, d) => { const f = { at: (x, y, e) => rv.at(x, y, d + e) }, l = { at: (x, y, e) => rv.at(a - e, y, x) }, r = { at: (x, y, e) => rv.at(b + e, y, d - x) }; return [f, l, r]; };
  for (const [a, b, y0, y1, xs, rows] of [[9.4, 12.05, 5.7, 17.6, [10.72], [[7.6, 8.9], [11.2, 12.5], [14.7, 16]]], [or[0], or[1], 17.6, 25.3, [10.75, 13.3], [[18.6, 20], [22.3, 23.7]]]]) {
    const [f, l, r] = sidesOf(a, b, y0, y1, out), holes = xs.flatMap((x) => rows.map(([c, d]) => rect(x, 0.75, c, d))), wall = "brick #a55640";
    flat(wall, f, [[a, y0], [b, y0], [b, y1], [a, y1]], 0, holes); for (const x of xs) for (const [c, d] of rows) window(f, x, 0.75, c, d); for (const g of [l, r]) flat(wall, g, [[0, y0], [out, y0], [out, y1], [0, y1]], 0);
    k.lid(wall, [[a, 0], [b, 0], [b, out], [a, out]].map(([x, d]) => { const [e, , z] = rv.at(x, 0, d); return [e, -z]; }), y0, true);
    quoins({ w }, f, a, 1, y0 + 0.1, y1); quoins({ w }, f, b, -1, y0 + 0.1, y1); if (xs.length > 1) quoins({ w }, f, 12.3, -1, y0 + 0.1, y1);
    for (const y of y0 < 10 ? [y0, 10, 13.6] : [17.6, 21.1, 24.6]) { block(STONE, rv, a - 0.12, b + 0.12, y, y + 0.14, 0, out + 0.1); block(STONE, rv, a - 0.2, b + 0.2, y + 0.14, y + 0.3, 0, out + 0.18); }
  }
  for (const [i, h] of [0.5, 0.9].entries()) block(BLACK, rv, 9.5 + i * 0.1, 11.95 - i * 0.1, 5.7 - h, 5.7 - h + 0.45, 0, out - 0.15 - i * 0.45);
  for (const x of [12.5, 13.5, 14.5]) s.bar(OAK, rv.at(x, 16.3, 0.05), rv.at(x, 17.5, out - 0.1), 0.18);
  const of = { at: (x, y, d) => rv.at(x, y, out + d) }; for (const c of [10.68, 13.38]) gable(of, c, 1.33, 25.3, 27.7, [[1, 0.6, 25.7, 26.7, 1]], -0.4);
  const O = (x, y, d) => rv.at(x, y, d); for (const c of [10.68, 13.38]) for (const o of [-1, 1]) { const r = [O(c, 27.3, out - 0.2), O(c, 27.3, -5), O(c + o * 1.35, 25.3, -5), O(c + o * 1.35, 25.3, out - 0.2)]; s.quad(ZINC, ...(o > 0 ? r : [...r].reverse())); s.quad(ZINC, ...(o > 0 ? [...r].reverse() : r)); }
  for (const x of or) { const r = [O(x, 21, 0), O(x, 21, -3.2), O(x, 25.35, -3.2), O(x, 25.35, 0)]; s.quad(BRICK, ...r); s.quad(BRICK, ...[...r].reverse()); }
  // The other two sides
  const west = side(plan[0], plan[1]), south = side(plan[1], plan[2]), east = side(plan[3], plan[4]);
  face(west, west.long, [2.5, 6, 9.5, 13, 16.5].map((x) => [x, 0.9, 18.2, 19.8])); face(east, east.long, []); face(south, south.long, [[14.6, 16.6], [18, 19.8]].flatMap(([a, b]) => [2.2, 6.1].map((x) => [x, 1.2, a, b])));
  const [tip2, high2] = gable(south, south.long / 2, south.long / 2, EAVE, 28.9, [[2, 0.9, 21.7, 23.1, 2.6]]); vane(s, k, tip2, high2, 2.2);
  // A steep dark roof that bends near its foot
  const prof = [[0, EAVE], [0.75, 23.9], [2.4, 26.2], [4.45, 28.6], [6.4, 26.4], [8.2, 23.6], [9.2, EAVE]], wide = (v) => (v > -3.4 ? 10.0 : 8.1 + ((v + 19.35) / 15.95) * 2.06);
  for (let i = 0; i + 1 < prof.length; i++) for (let j = 0; j < 12; j++) { const v = [-0.45 - j * 1.545, -0.45 - (j + 1) * 1.545], u = (x, y) => (x / 9.2) * (wide(y) + 0.5) - 0.25, c = [[prof[i], v[0]], [prof[i], v[1]], [prof[i + 1], v[1]], [prof[i + 1], v[0]]].map(([[x, h], y]) => pt(u(x, y), y, h)); s.quad(ZINC, ...c); }
  for (let j = 0; j < 26; j++) { const v = -0.7 - j * 0.71; for (let i = 0; i + 1 < prof.length; i++) { const u = (x) => (x / 9.2) * (wide(v) + 0.5) - 0.25; s.bar("lead #484c4f", pt(u(prof[i][0]), v, prof[i][1] + 0.02), pt(u(prof[i + 1][0]), v, prof[i + 1][1] + 0.02), 0.05); } }
  for (const f of [west, rv]) block(BLACK, f, 0, f === rv ? or[0] : f.long, EAVE - 0.25, EAVE + 0.02, 0, 0.35);
  // Dormers with pointed hoods, in two rows
  for (const [x, y, z] of [[3.1, 22.2, 0.7], [7.1, 22.2, 0.7], [3.1, 24.9, 0.5], [7.1, 24.9, 0.5]]) { const d = y < 24 ? 0.15 : -1.35, f = { at: (a, b, e) => rv.at(x + a, b, d + e - 0.2) }; p.sash(GREEN, GLASS, f, rect(0, z * 1.35, y, y + z * 1.75), 0, { bars: [2, 3], wide: 0.08, thin: 0.03 }); block(OAK, f, -z * 0.85, z * 0.85, y - 0.12, y, -1.4, 0.12); for (const o of [-1, 1]) { block(OAK, f, o * z * 0.76 - 0.08, o * z * 0.76 + 0.08, y, y + z * 1.8, -1.4, 0.1); const r = [f.at(0, y + z * 3.1, 0.2), f.at(0, y + z * 3.1, -1.9), f.at(o * z, y + z * 1.7, -1.9), f.at(o * z, y + z * 1.7, 0.2)]; s.quad(OAK, ...(o > 0 ? r : [...r].reverse())); s.quad(OAK, ...(o > 0 ? [...r].reverse() : r)); } flat(OAK, f, [[-z, y + z * 1.72], [z, y + z * 1.72], [0, y + z * 3.05]], 0.12); }
  // The tower: square below, eight-sided from the attic up, then a dark lantern and its spire
  const [te, tn] = P(8.3, 1.05), A = Math.atan2(-1.5, 4.6), half = 2.15, sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => P(8.3 + a * half, 1.05 + b * half)), BROACH = 21.6, OCT = 23.4, TOP = 30.6;
  const oct = (r, y) => Array.from({ length: 8 }, (_, i) => { const a = A + ((i + 0.5) * PI) / 4, q2 = r / cos(PI / 8); return [te + q2 * cos(a), y, -(tn + q2 * sin(a))]; }), edge = (r, i) => { const a = oct(r, 0)[i % 8]; return [a[0], -a[2]]; };
  for (let i = 0; i < 4; i++) {
    const f = w.wall(sq[i], sq[(i + 1) % 4]), l = f.long, rows = i === 0 ? [] : [[1.5, 2.4], [4.9, 6.5], [8.6, 10.2], [12.3, 13.7], [14.9, 16.1], [18.6, 20]], holes = rows.map(([a, b]) => [l / 2, 1, a, b]);
    flat(BRICK, f, [[0, LOW], [l, LOW], [l, BROACH], [0, BROACH]], 0, holes.map((h) => rect(...h))); for (const h of holes) window(f, ...h); quoins(q, f, 0, 1, 0.2, BROACH - 0.3); quoins(q, f, l, -1, 0.2, BROACH - 0.3); for (const y of [2.9, 7.3, 11.05, 14.35, 17.2, 21.2]) band(f, 0, l, y);
    // The corner between a square and eight sides is a sloping stone.
    const o = [oct(half, OCT)[(i * 2 + 5) % 8], oct(half, OCT)[(i * 2 + 6) % 8]], c0 = up(sq[i], BROACH), c1 = up(sq[(i + 1) % 4], BROACH), prev = oct(half, OCT)[(i * 2 + 4) % 8]; s.quad(BRICK, c0, c1, o[1], o[0]); s.tri(STONE, c0, o[0], prev);
  }
  for (let i = 0; i < 8; i++) { const f = w.wall(edge(half, i), edge(half, i + 1)), l = f.long, hole = i % 2 ? [[l / 2, 0.7, 25.1, 26.4], [l / 2, 0.7, 28.4, 29.6]] : []; flat(BRICK, f, [[0, OCT], [l, OCT], [l, TOP], [0, TOP]], 0, hole.map((h) => rect(...h))); for (const h of hole) window(f, ...h); quoins(q, f, 0, 1, OCT + 0.1, TOP); quoins(q, f, l, -1, OCT + 0.1, TOP); }
  const rim = (m, list, o = { cap: false }) => s.skin(m, list.map(([r, y]) => oct(r, y)), o);
  rim(STONE, [[half, OCT - 0.05], [half + 0.16, OCT + 0.05], [half + 0.16, OCT + 0.22], [half, OCT + 0.3]]); rim(STONE, [[half, 27.2], [half + 0.14, 27.3], [half + 0.14, 27.5], [half, 27.58]]);
  rim(STONE, [[half, TOP - 0.3], [half + 0.12, TOP - 0.2], [half + 0.12, TOP]]); rim(BLACK, [[half + 0.1, TOP], [half + 0.42, TOP + 0.35], [half + 0.42, TOP + 0.55], [half + 0.1, TOP + 0.75], [half - 0.12, TOP + 0.8], [half - 0.12, TOP + 1.35]]);
  for (let i = 0; i < 8; i++) { const f = w.wall(edge(half - 0.2, i), edge(half - 0.2, i + 1)), l = f.long; p.sash(GREEN, GLASS, f, rect(l / 2, l - 0.25, TOP + 1.35, TOP + 2.6), 0, { bars: [3, 3], wide: 0.09, thin: 0.035 }); block(BLACK, f, -0.02, 0.14, TOP + 1.3, TOP + 2.65, -0.1, 0.08); block(BLACK, f, l - 0.14, l + 0.02, TOP + 1.3, TOP + 2.65, -0.1, 0.08); }
  rim(BLACK, [[half - 0.15, TOP + 2.6], [half + 0.36, TOP + 2.95], [half + 0.36, TOP + 3.15], [half + 0.05, TOP + 3.3], [half, TOP + 3.75], [half * 0.88, TOP + 4.5], [half * 0.62, TOP + 5.1], [half * 0.3, TOP + 5.45]], {}); k.turned(BLACK, te, tn, [[0.55, 35.9], [0.6, 36.2], [0.28, 36.5], [0.34, 36.8], [0.55, 37.2], [0.3, 37.6], [0.18, 38], [0.32, 38.4], [0.12, 38.8], [0.07, 40.4]], 10); vane(s, k, [te, tn], 40.2, 2.3);
  for (let i = 0; i < 8; i += 2) { const a = A + (i * PI) / 4, e = te + cos(a) * half, n = tn + sin(a) * half; k.square(BLACK, e, n, [[0.34, TOP + 3.1], [0.34, TOP + 4.6], [0.44, TOP + 4.62], [0.44, TOP + 4.75]], (A * 180) / PI); vane(s, k, [e, n], TOP + 4.7, 1.7); }
  // The terrace and its steps, shared with the next house
  const T = 2.6, floor = "ashlar #9b968b", stone = "stone #a59a84", tf = side([5.9, 2.35], [-7.6, 2.35]); block("brick #8d4a38", tf, 2.1, 13.4, LOW, T - 0.15, -2.4, 0); block(floor, tf, 2.1, 13.5, T - 0.15, T, -2.4, 0.08); p.railing(stone, stone, tf, 5.0, 13.3, T, T + 0.95, -0.14, 0.32); for (const x of [5.0, 9.2, 13.3]) block(stone, tf, x - 0.16, x + 0.16, T, T + 1.1, -0.32, 0.03);
  for (const x of [6.6, 9, 11.4]) { const r = p.arch(x, 1.3, LOW, 1.75, 0.8); flat(SHADE, tf, r, 0.02); p.trim(stone, tf, r, 0.16, 0.05, false); }
  const n = 15, run = 0.27; for (let i = 1; i <= n + 8; i++) block(stone, tf, 2.6, 4.7, LOW, T - i * (T / n), -2.4 + 2.35 + (i - 1) * run, -0.05 + i * run + 0.03); block(floor, tf, 2.1, 5.0, T - 0.12, T + 0.005, -2.4, -0.04);
  for (const x of [2.55, 4.75]) { const d = 13 * run; s.bar(IRON, tf.at(x, T + 0.95, -0.1), tf.at(x, T + 0.95 - d * 0.642, d), 0.045); for (let i = 0; i < 8; i++) { const e = (d * i) / 7; s.bar(IRON, tf.at(x, T - e * 0.642 - 0.2, e), tf.at(x, T + 0.95 - e * 0.642, e), 0.022); } }
  return { s, at, zero: 9.0, building: "w300651700", name: "House of the Research Society", extra: ["--replaces", "w300651701,w300651702"], notes: "Drawn by site/scripts/art/gdansk-mariacka-gate.mjs. The plan is OpenStreetMap's. The eaves at 21 m, the ridge at 28.6 m, the oriel, and the tower's cornice at 32 m and dome at 36 m are measured in GUGiK's open surface model (0.5 m, flown in 2024). The tip of the spire is estimated at 42 m. Windows, stone bands, gables and dormers are drawn by eye from open photos on Wikimedia Commons, and simplified. The back is plain." };
}

/** Draws the chosen landmarks and puts them on the map. */
export async function draw(landmarks) {
  const asked = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), "gdansk-"));
  for (const [id, make] of Object.entries(landmarks)) {
    if (asked.length && !asked.includes(id)) continue;
    const m = place(id, await make()), file = join(dir, `${id}.glb`); writeFileSync(file, glb(m.s));
    console.log(execFileSync("npm", ["run", "-s", "landmark", "--", "places/pl/gdansk", file, "--building", m.building, "--name", m.name, "--by", "pablo-mano", "--at", m.at, "--license", "ODbL-1.0", "--source", LASER, "--notes", m.notes, ...m.extra], { encoding: "utf8", cwd: new URL("../../..", import.meta.url).pathname }).trim());
    await lighten([m.building]);
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await draw({ gate, society });
