// Draws the Kahala hotel in Honolulu: the tower on its columns over the lagoon, the pergola on its roof, the lobby, the raised drive, the restaurant by the beach, the two-story beach wing, the pool and the gardens. Then it plants the palms.
//   node --experimental-strip-types site/scripts/art/kahala-hotel.mjs examples/kahala/map
// Run it again after examples/kahala/build.mjs, or after another change of the ground.
// Sizes are measured in the 2020 laser scan of the US Geological Survey (HI_NOAAMauiOahu_2_B20), at full depth, about 40 points to a square meter on the roofs. kahala-hotel.json holds what the scan shows of the trees, the water and the loungers.
// Colors, posts, balconies and windows follow openly licensed photos on Wikimedia Commons, which SOURCES.md lists. What stands under the tower's west half, and the walls of the lobby and the restaurant below their roofs, are partly guessed.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { PALM, SPREADING, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { around, box, london, side } from "./london-kit.mjs";

const { PI, abs, cos, hypot, max, min, round, sin } = Math;
const D = JSON.parse(readFileSync(new URL("kahala-hotel.json", import.meta.url), "utf8"));
const FRAME = "paint #f0ece2", WALL = "paint #87a698", GLASS = "glass #3d5560", CREAM = "paint #e8dfc9", SOFFIT = "paint #dcd4c2", ROOF = "concrete #b9b6ac", SHINGLE = "slate #55604f", PALE = "slate #a3a59d", SAGE = "paint #93a08f", STONE = "stone #8d7f6d", LAVA = "stone #3f3a36", PAVED = "concrete #c9bfae", ASPHALT = "concrete #77756f", DARK = "paint #3b3a36", PLANT = "planting #55713e", LAWN = "lawn #6f8449", WATER = "paint #4aa3b5", BLUE = "paint #2f6fa8", WOOD = "paint #8a5a3a", LAMP = "lamp #ead9b0";
/** The scan's height of the lawns around the hotel, and of the lagoon. */
const YARD = 2.6, POND = 2.37;

// ---------- The tower ----------
const FLOORS = [13.4, 16.3, 19.1, 21.9, 24.7, 27.5, 30.35, 33.2, 36, 38.8], TOP = 41.7, BASE = 12.6;
/** How far the free-standing posts are from the walls. */
const OUT = 1.85;

/** A railing of thin upright bars along a line of [u, d] spots on a side. */
function railing(d, f, line, y, { gap = 0.17, m = FRAME } = {}) {
  const { s } = d;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / gap)), at = (t, h) => f.at(a[0] + (b[0] - a[0]) * t, h, a[1] + (b[1] - a[1]) * t);
    s.bar(m, at(0, y + 1.08), at(1, y + 1.08), 0.09, 0.06);
    // Each bar is one flat piece that shows from both sides, because there are thousands of them.
    for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, w = 0.022 / hypot(b[0] - a[0], b[1] - a[1]), q = [at(t - w, y + 0.06), at(t + w, y + 0.06), at(t + w, y + 1.06), at(t - w, y + 1.06)]; s.quad(m, ...q); s.quad(m, ...q.reverse()); }
  }
}
/** A balcony: its floor along a curved edge, and its railing. */
function balcony(d, f, a, b, y, reach, bow, simple) {
  const { s } = d, n = simple ? 4 : 10, edge = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a + (b - a) * t, reach + bow * (1 - (2 * t - 1) ** 2)]; });
  for (let i = 0; i < n; i++) {
    const [p, q] = [edge[i], edge[i + 1]];
    s.quad(FRAME, f.at(p[0], y, p[1]), f.at(q[0], y, q[1]), f.at(q[0], y, 0), f.at(p[0], y, 0));
    s.quad(FRAME, f.at(p[0], y - 0.24, 0), f.at(q[0], y - 0.24, 0), f.at(q[0], y - 0.24, q[1]), f.at(p[0], y - 0.24, p[1]));
    s.quad(FRAME, f.at(p[0], y - 0.24, p[1]), f.at(q[0], y - 0.24, q[1]), f.at(q[0], y, q[1]), f.at(p[0], y, p[1]));
  }
  for (const [u, w] of [[a, -1], [b, 1]]) { const q = [f.at(u, y - 0.24, 0), f.at(u, y - 0.24, reach), f.at(u, y, reach), f.at(u, y, 0)]; s.quad(FRAME, ...(w > 0 ? q.reverse() : q)); }
  if (!simple) railing(d, f, [[a + 0.05, 0.05], ...edge.map(([u, e]) => [u, e - 0.07]), [b - 0.05, 0.05]], y);
}
/** Sliding doors: two or three wide panes in white frames. */
const doors = (d, f, panes) => (h, e) => {
  d.k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, e);
  for (let i = 0; i <= panes; i++) { const u = h.u0 + ((h.u1 - h.u0) * i) / panes; d.k.pane(FRAME, f, max(h.u0, u - 0.05), min(h.u1, u + 0.05), h.y0, h.y1, e + 0.04); }
  for (const y of [h.y0, h.y1 - 0.08]) d.k.pane(FRAME, f, h.u0, h.u1, y, y + 0.08, e + 0.04);
};
const pair = (d, f, u, y0, y1, out = OUT, simple) => { for (const e of simple ? [0] : [-0.3, 0.3]) d.curb(FRAME, f, u + e - (simple ? 0.3 : 0.13), u + e + (simple ? 0.3 : 0.13), y0, y1, out - 0.13, out + 0.13); };

/** One of the tower's two blocks. `foot(u, v)` is how deep a post outside goes. */
function block(d, { u0, u1, v0, v1, lines, bowed, foot, ends }, simple) {
  const { k, s } = d, plan = box(u0, u1, v0, v1), [south, east, north, west] = around(plan);
  // Along both long sides, every bay has a room with a balcony: a bowed one, or a flat one behind the frame.
  for (const [f, flip] of [[south, false], [north, true]]) {
    const at = lines.map((x) => (flip ? u1 - x : x - u0)).sort((a, b) => a - b);
    if (simple) k.pane(WALL, f, 0, f.long, BASE, TOP, 0);
    else {
      const holes = [];
      for (let i = 0; i + 1 < at.length; i++) for (const y of FLOORS) { const c = (at[i] + at[i + 1]) / 2 + 0.35; holes.push({ u0: max(0.3, c - 2.1), u1: min(f.long - 0.3, c + 2.1), y0: y + 0.05, y1: y + 2.3, deep: 0.35, side: FRAME, fill: doors(d, f, 3) }); }
      k.wall(WALL, f, 0, f.long, BASE, TOP, 0, holes);
    }
    for (let i = 0; i + 1 < at.length; i++) {
      const [a, b] = [at[i], at[i + 1]], x = flip ? u1 - (a + b) / 2 : u0 + (a + b) / 2, bow = bowed(x);
      if (simple) for (const y of FLOORS) k.pane(GLASS, f, a + 1.2, b - 0.7, y + 0.1, y + 2.3, 0.05);
      for (const y of FLOORS) balcony(d, f, a + 0.45, b - 0.45, y, bow ? 1.15 : 1.0, bow ? 1.75 : 0, simple);
    }
    for (const u of at) {
      const x = flip ? u1 - u : u0 + u;
      pair(d, f, u, foot(x, flip ? v1 + OUT : v0 - OUT), 46.1, OUT, simple);
      // Short arms hold each post to the wall, a bit below every floor.
      if (!simple) for (const y of [...FLOORS, TOP]) d.curb(FRAME, f, u - 0.11, u + 0.11, y - 0.36, y - 0.1, 0, OUT);
      d.curb(FRAME, f, u - 0.36, u + 0.36, TOP, 46.05, -0.72, 0);
      if (!simple) d.curb(FRAME, f, u - 0.2, u + 0.2, BASE, TOP, 0, 0.14);
    }
    for (const y of [...FLOORS, TOP]) d.curb(FRAME, f, at[0] - 0.4, at.at(-1) + 0.4, y - 0.34, y - 0.12, OUT - 0.11, OUT + 0.11);
  }
  // The ends: green walls with two broad piers, small windows at the edges, and a balcony in the middle.
  for (const [f, balconies, free] of [[east, ends[1], true], [west, ends[0], true]]) {
    if (!balconies) { k.pane(WALL, f, 0, f.long, BASE, TOP, 0); continue; }
    const L = f.long, mid = L / 2, holes = simple ? [] : FLOORS.flatMap((y) => [...[1.7, L - 1.7].map((u) => ({ u0: u - 0.55, u1: u + 0.55, y0: y + 1, y1: y + 2.2, deep: 0.18, side: FRAME, fill: doors(d, f, 1) })), { u0: mid - 1.9, u1: mid + 1.9, y0: y + 0.05, y1: y + 2.3, deep: 0.9, side: WALL, fill: doors(d, f, 3) }]);
    k.wall(WALL, f, 0, L, BASE, TOP, 0, holes);
    if (simple) for (const y of FLOORS) k.pane(GLASS, f, mid - 1.8, mid + 1.8, y + 0.1, y + 2.3, 0.05);
    for (const u of [L * 0.31, L * 0.69]) { d.curb(FRAME, f, u - 0.62, u + 0.62, BASE, 46.05, -0.6, 0.28); }
    for (const y of FLOORS) balcony(d, f, mid - 2.75, mid + 2.75, y, 1.5, 1.0, simple);
    if (free) for (const u of [0.35, mid - 3.05, mid + 3.05, L - 0.35]) {
      pair(d, f, u, foot(f === east ? u1 + 1.7 : u0 - 1.7, 0), u < 1 || u > L - 1 ? 46.1 : TOP + 1.7, 1.7, simple);
      if (!simple) for (const y of [...FLOORS, TOP]) d.curb(FRAME, f, u - 0.11, u + 0.11, y - 0.36, y - 0.1, 0, 1.7);
    }
    for (const y of [...FLOORS, TOP]) d.curb(FRAME, f, 0, L, y - 0.34, y - 0.12, 1.59, 1.81);
  }
  k.lid(ROOF, plan, TOP);
  // A low edge around the roof.
  for (const f of around(plan)) d.curb(WALL, f, 0, f.long, TOP, TOP + 0.35, -0.2, 0);
  // The pergola: a beam across at every line of posts, and rafters along the roof on top.
  for (const x of lines) d.box(FRAME, x - 0.24, x + 0.24, v0 - 2.35, v1 + 2.35, 45.95, 46.6);
  const n = simple ? 7 : 13, [r0, r1] = [min(...lines) - 0.9, max(...lines) + 0.9];
  for (let i = 0; i < n; i++) { const v = v0 + 0.2 + ((v1 - v0 - 0.4) * i) / (n - 1), w = simple ? 0.28 : 0.14; d.box(FRAME, r0, r1, v - w, v + w, 46.6, 47); }
  // The slab that the rooms stand on, with beams under it.
  k.lid(SOFFIT, grown(plan, 0.5), 11.95, true);
  for (const f of around(grown(plan, 0.5))) k.pane(FRAME, f, 0, f.long, 11.95, BASE + 0.02, 0);
  k.lid(FRAME, grown(plan, 0.5), BASE + 0.02);
  for (const x of lines) d.box(FRAME, x - 0.42, x + 0.42, v0 - 0.4, v1 + 0.4, 11.1, 11.96);
}
const grown = (plan, e) => { const [w, , b] = [plan[0], plan[1], plan[2]]; return box(w[0] - e, b[0] + e, w[1] - e, b[1] + e); };

const EAST = { u0: -30.8, u1: 21.2, v0: 76, v1: 94.4, lines: [-30.2, -23.9, -17.5, -11, -4.6, 1.7, 8.1, 14.6, 21], bowed: (x) => [-20.7, -7.8, 4.9, 17.8].some((c) => abs(x - c) < 2), ends: [true, true], foot: (u) => (u > -10 ? POND - 1 : u > -30 ? 6 : 2) };
const WEST = { u0: -81.5, u1: -30, v0: 88, v1: 107, lines: [-81.3, -74.9, -68.5, -62, -55.6, -49.3, -42.9, -36.5, -30.1], bowed: (x) => [-78, -65.3, -52.5, -39.7].some((c) => abs(x - c) < 2), ends: [true, false], foot: (u, v) => (v < 90 ? 7 : 1.6) };

function tower(d, simple) {
  const { k, s } = d;
  block(d, EAST, simple); block(d, WEST, simple);
  // Stairs and lifts, where the two blocks meet.
  d.prism(WALL, ROOF, box(-36.6, -25, 88, 99), TOP, 47.2);
  // The east half stands free over the lagoon, on square columns.
  for (const u of [-4.6, 1.7, 8.1, 14.6, 20.6]) for (const v of [77.2, 85.2, 93.2]) d.box(FRAME, u - 0.5, u + 0.5, v - 0.5, v + 0.5, POND - 1.2, 11.2);
  // Under the rest are the lobby's lounge, with tall windows, and offices.
  hall(d, box(-30.8, -10.6, 77.4, 93.4), 2, 11.95, { base: 6.4, bay: 4.1 }, simple);
  hall(d, box(-80, -30.8, 89.6, 105.4), 1.8, 11.95, { base: 3, bay: 4.7, low: true }, simple);
}

/** Walls with white posts and tall windows between them. */
function hall(d, plan, y0, y1, { base = y0 + 0.4, bay = 4.5, wall = SAGE, low = false, lid } = {}, simple) {
  const { k } = d;
  for (const f of around(plan)) {
    const n = max(1, round(f.long / bay)), step = f.long / n, tops = low ? [[base, (base + y1) / 2 - 0.5], [(base + y1) / 2 + 0.4, y1 - 0.9]] : [[base, y1 - 1]];
    if (simple) { k.pane(wall, f, 0, f.long, y0, y1, 0); for (let i = 0; i < n; i++) for (const [a, b] of tops) k.pane(GLASS, f, step * i + 0.7, step * (i + 1) - 0.7, a, b, 0.05); continue; }
    k.wall(wall, f, 0, f.long, y0, y1, 0, Array.from({ length: n }, (_, i) => tops.map(([a, b]) => ({ u0: step * i + 0.6, u1: step * (i + 1) - 0.6, y0: a, y1: b, deep: 0.3, side: FRAME, fill: d.sash(f, 3, low ? 1 : 3, { m: FRAME, glass: GLASS }) }))).flat());
    for (let i = 0; i <= n; i++) { const u = min(f.long - 0.25, max(0.25, step * i)); k.block(FRAME, f, u - 0.25, u + 0.25, y0, y1, 0, 0.3); }
    k.block(FRAME, f, 0, f.long, y1 - 0.4, y1, 0, 0.35);
  }
  if (lid) k.lid(lid, plan, y1);
}
/** A flat roof with a white edge that reaches over the walls. */
const plate = (d, plan, z, thick = 0.45, m = ROOF, edge = FRAME) => { d.k.lid(m, plan, z); d.k.lid(SOFFIT, plan, z - thick, true); for (const f of around(plan)) d.k.pane(edge, f, 0, f.long, z - thick, z, 0); };

// ---------- The lobby, the drive and the restaurant ----------
function lobby(d, simple) {
  const { k, s } = d;
  // The hall is as tall as three floors, with galleries along both sides and three shallow domes on its roof.
  hall(d, box(-36.9, -17.2, 30.6, 77.4), 12.8, 15.9, { base: 13.4, bay: 4.7, wall: CREAM }, simple); plate(d, box(-37.5, -16.6, 30, 78), 16.3);
  hall(d, box(-40.4, -13.6, 33.6, 76), 2, 12.9, { base: 7.6, bay: 4.7, wall: CREAM }, simple); plate(d, box(-41, -13, 33, 76.4), 13.3);
  for (const v of [42, 54, 66]) k.turned(FRAME, -27, v, [[4, 16.28], [3.7, 16.75], [2.7, 17.15], [1.4, 17.35], [0.1, 17.42]], simple ? 10 : 24);
  if (!simple) { railing(d, side([-40.8, 76], [-40.8, 33.2]), [[0, 0], [42.8, 0]], 13.3, { gap: 0.3 }); railing(d, side([-13.2, 33.2], [-13.2, 76]), [[0, 0], [42.8, 0]], 13.3, { gap: 0.3 }); }
  // The terrace above the garden, and stairs down to it.
  d.prism(STONE, PAVED, box(-13.6, -9.6, 33.6, 73), 1.6, 6.1);
  if (!simple) railing(d, side([-9.7, 33.6], [-9.7, 73]), [[0, 0], [39.4, 0]], 6.1, { gap: 0.25 });
  for (let i = 0; i < (simple ? 1 : 12); i++) d.box(PAVED, -13.4, -9.8, 33.6 - (simple ? 3.6 : (i + 1) * 0.3), 33.6 - i * 0.3, 1.8, 6.1 - (i + (simple ? 6 : 1)) * 0.3);
  // The wing behind the lobby.
  hall(d, box(-36.4, -15.6, 94.4, 117.4), 1.8, 13.1, { base: 3, bay: 4.6, low: true }, simple); plate(d, box(-37, -15, 94.4, 118), 13.5);
  hall(d, box(-61.4, -36.4, 105.4, 116.4), 1.8, 11.6, { base: 3, bay: 4.6, low: true }, simple); plate(d, box(-62, -37, 107, 117), 12);
}

function drive(d, simple) {
  const { k, s } = d;
  // Guests arrive on a raised court with a star of plants in the middle. Cars park underneath.
  d.prism(STONE, ASPHALT, box(-81, -40.6, 37, 79), 1.6, 7.1);
  for (const f of around(box(-81, -40.6, 37, 79))) if (f.t[0] > 0.5 || f.t[1] < -0.5) d.curb(CREAM, f, 0, f.long, 7.1, 8, -0.25, 0);
  const star = (r, q, n = 8) => Array.from({ length: n * 2 }, (_, i) => { const a = (i * PI) / n, l = i % 2 ? q : r; return [-59 + l * cos(a), 55 + l * sin(a)]; });
  d.prism(STONE, null, star(8.4, 5.6), 7.1, 7.55); k.lid(PLANT, star(8.4, 5.6), 7.5);
  for (const [u, v] of [[-65, 60.5], [-52, 61], [-65, 48.5], [-52, 48.5]]) { k.turned(STONE, u, v, [[1.5, 7.1], [1.5, 7.6]], simple ? 6 : 14); k.turned(PLANT, u, v, [[1.3, 7.62], [0.1, 7.75]], simple ? 6 : 14); }
  // The roof that cars stop under, and a planted roof beside it.
  plate(d, box(-57, -34, 79, 87.6), 11.4, 0.7); plate(d, box(-76, -57, 74.6, 87.6), 11, 0.7);
  d.prism(STONE, PLANT, box(-74.5, -57.6, 75.4, 80.6), 11, 11.6);
  for (const [a, b, v] of [[-56.4, -41.4, 79.6], [-75.4, -57.6, 75.2]]) for (let i = 0, n = round((b - a) / 5); i <= n; i++) { const u = a + ((b - a) * i) / n; d.box(FRAME, u - 0.3, u + 0.3, v - 0.3, v + 0.3, 7.1, 10.8); }
}

/** The parking deck beside the drive, on two levels, under a white trellis like the one on the tower. */
function parking(d, simple) {
  const { k } = d, p = (a, b) => [-61.5 - 0.902 * a - 0.432 * b, -2.5 - 0.432 * a + 0.902 * b], rows = [7.8, 13.4, 18.1, 23.7, 31.2, 36.5, 41.9, 47.2];
  for (const [y, plan, a0, a1, over] of [[9.85, [p(0, 0), p(0, 52), p(21.5, 50), p(21.5, 1.8)], 0.3, 21.2, 3], [11.3, [p(21.5, 1.8), p(21.5, 60), p(37, 61), p(42.6, 3.6)], 21.8, 37, 2.9]]) {
    d.prism(CREAM, ASPHALT, plan, 1.6, y);
    for (const f of around(plan)) { d.curb(CREAM, f, 0, f.long, y, y + 1, -0.25, 0); for (const h of [y - 6.4, y - 3]) k.pane(DARK, f, 0.6, f.long - 0.6, h, h + 1.5, 0.04); }
    const at = (a, b) => [...p(a, b), y + over];
    for (const b of rows) { d.bar(FRAME, at(a0, b), at(a1, b), 0.3, 0.45); for (let i = 0; i <= 3; i++) { const [u, v] = p(a0 + ((a1 - a0) * i) / 3, b); d.box(FRAME, u - 0.16, u + 0.16, v - 0.16, v + 0.16, y, y + over); } }
    for (let i = 0, n = simple ? 5 : 12; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; d.bar(FRAME, at(a, rows[0] - 0.8), at(a, rows.at(-1) + 0.8), simple ? 0.3 : 0.14, 0.3); }
  }
}

function restaurant(d, simple) {
  const { k, s } = d;
  // Upstairs is a dining room with windows all around, under a gray shingled roof. Downstairs opens to the beach.
  const upper = box(-36, -11.2, 14.2, 27.2), f0 = around(upper);
  for (const f of f0) {
    const n = round(f.long / 3.1), step = f.long / n;
    if (simple) { k.pane(CREAM, f, 0, f.long, 6.1, 10.6, 0); k.pane(GLASS, f, 0.6, f.long - 0.6, 7.5, 9.8, 0.05); continue; }
    k.wall(CREAM, f, 0, f.long, 6.1, 10.6, 0, Array.from({ length: n }, (_, i) => ({ u0: step * i + 0.25, u1: step * (i + 1) - 0.25, y0: 7.4, y1: 9.8, deep: 0.2, side: FRAME, fill: d.sash(f, 2, 1, { m: FRAME, glass: GLASS }) })));
  }
  d.ridged(PALE, -36, -11.2, 14.2, 27.2, 10.6, 15.5, { hip: 7.2, over: 1.4 });
  k.lid(CREAM, box(-37.4, -9.8, 12.8, 28.6), 10.35, true);
  plate(d, box(-37.6, -9.8, 12.6, 28), 6.2, 0.5, PAVED);
  hall(d, box(-52.5, -36, 17.6, 36.8), 1.8, 10.9, { base: 7, bay: 4.2, wall: CREAM }, simple); plate(d, box(-53, -36, 17, 37), 11.4);
  hall(d, box(-36, -13.6, 27.2, 33.6), 1.8, 12.4, { base: 7, bay: 4.2, wall: CREAM }, simple); plate(d, box(-41, -13, 27.8, 33.4), 13);
  hall(d, box(-72.4, -52.5, 13.6, 34), 1.8, 7.1, { base: 3, bay: 5, wall: CREAM }, simple); plate(d, box(-73, -53, 13, 34.4), 7.5);
  // The open floor below: cream posts, with the room set back in the shade.
  k.wall(DARK, side([-36, 18], [-11.2, 18]), 0, 24.8, 1.8, 5.7, 0, []); k.pane(CREAM, side([-11.2, 18], [-11.2, 28]), 0, 10, 1.8, 5.7, 0);
  for (let i = 0; i <= 6; i++) { const u = -37 + (26.6 * i) / 6; d.box(CREAM, u - 0.25, u + 0.25, 13, 13.5, 1.8, 5.75); }
  k.lid(PAVED, box(-40, -9, 3.5, 18), YARD + 0.1);
  if (!simple) for (const [u, v] of D.umbrellas) umbrella(d, u, v, YARD, FRAME, 1.7);
}
function umbrella({ k }, u, v, y, m, r) { k.turned("metal #c9c9c4", u, v, [[0.04, y], [0.04, y + 2.3]], 4); k.turned(m, u, v, [[r, y + 2.15], [0.05, y + 2.85]], 8); k.turned(m, u, v, [[0.05, y + 2.8], [r, y + 2.12]], 8); }

// ---------- The beach wing ----------
/** The roof's outer edge from the west end of the north arm to the end of the south arm, and its inner edge. The two pairs with the ridge between them make the slopes. */
const RIM = [[7, 136], [108, 91.7], [108, 63.5], [56.7, 44]], COURT = [[6.7, 111.7], [84, 81.7], [84, 73], [51.7, 60]], RIDGE = [[17, 119.8, 12.5], [96, 87, 12.4], [96, 71.5, 12.2], [64, 56.2, 11.8]], EAVE = 8.6;

function beachWing(d, simple) {
  const { k, s } = d, mid = (a, b, t, z) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z], e = (p) => [...p, EAVE];
  // Each slope is a little steeper near the ridge, as the scan shows.
  const slope = (a, b, r1, r0) => { const h = (r) => EAVE + (r[2] - EAVE) * 0.44, c = mid(b, r1, 0.5, h(r1)), g = mid(a, r0, 0.5, h(r0)); d.roof(SHINGLE, e(a), e(b), c, g); d.roof(SHINGLE, g, c, r1, r0); };
  for (let i = 0; i < 3; i++) { slope(RIM[i + 1], RIM[i], RIDGE[i], RIDGE[i + 1]); slope(COURT[i], COURT[i + 1], RIDGE[i + 1], RIDGE[i]); }
  d.roof(SHINGLE, e(RIM[0]), e(COURT[0]), RIDGE[0]); d.roof(SHINGLE, e(COURT[3]), e(RIM[3]), RIDGE[3]);
  if (!simple) for (let i = 0; i < 3; i++) d.bar("slate #48523f", RIDGE[i].with(2, RIDGE[i][2] + 0.05), RIDGE[i + 1].with(2, RIDGE[i + 1][2] + 0.05), 0.4, 0.2);
  const all = [...RIM].reverse().concat(COURT); // Counterclockwise: the outside, then back along the court.
  k.lid(SOFFIT, all, EAVE - 0.25, true);
  for (const f of around(all)) k.pane(FRAME, f, 0, f.long, EAVE - 0.3, EAVE + 0.02, 0);
  for (const f of around(all)) rooms(d, f, simple);
  // A square end toward the beach, and the low roof beside the pool.
  hall(d, box(107, 113, 64, 77.4), 1.6, 8.4, { base: 2.9, bay: 4, low: true }, simple); d.ridged(SHINGLE, 106, 113.4, 63.4, 78, 8.6, 11, { hip: 4, over: 0.4, along: "v" });
  hall(d, [[39.5, 44.5], [50.5, 41.8], [55, 46], [51.5, 58.5], [39, 60]], 1.6, 5.6, { base: 2.9, bay: 4 }, simple); plate(d, [[38, 43], [50, 40], [56.7, 45], [52.4, 60], [38, 61.5]], 6, 0.4, SHINGLE);
  // The link to the lobby.
  hall(d, [[-25.5, 119], [-15.4, 119], [6, 124], [5, 135], [-25.8, 129]], 1.6, 10.4, { base: 2.9, bay: 4.4, low: true }, simple); plate(d, [[-27.5, 117.5], [-15, 118], [8, 122.5], [6.6, 137], [-27.5, 130.6]], 11, 0.5, SHINGLE);
}
/** Two floors of rooms with doors to a balcony or a patio, behind white posts. */
function rooms(d, f, simple) {
  const { k } = d, back = 2.3, L = f.long, n = max(1, round(L / 4.4)), step = L / n, y1 = 5.8, far = -0.75;
  if (L < 16) { k.pane(SAGE, f, 0.3, L - 0.3, 1.6, EAVE - 0.25, -1); return; }
  if (simple) k.pane(SAGE, f, 0, L, 1.6, EAVE - 0.25, -back);
  else k.wall(SAGE, f, 0, L, 1.6, EAVE - 0.25, -back, Array.from({ length: n }, (_, i) => [YARD + 0.1, y1 + 0.05].map((y) => ({ u0: step * i + 0.8, u1: step * (i + 1) - 0.8, y0: y, y1: y + 2.15, deep: 0.2, side: FRAME, fill: doors(d, f, 2) }))).flat());
  d.curb(FRAME, f, 0, L, y1 - 0.3, y1, -back, far);
  for (let i = 0; i <= n; i++) { const u = min(L - 0.2, max(0.2, step * i)); d.curb(FRAME, f, u - 0.13, u + 0.13, 1.6, EAVE - 0.25, far - 0.26, far); if (simple) continue; d.curb(SAGE, f, u - 0.08, u + 0.08, y1, y1 + 1.9, -back, far - 0.4); }
  if (!simple) railing(d, f, [[0.1, far - 0.1], [L - 0.1, far - 0.1]], y1, { gap: 0.2 });
  else d.curb(FRAME, f, 0, L, y1 + 0.85, y1 + 1, far - 0.15, far);
}

// ---------- The garden ----------
/** A lawn over the ground, in pieces small enough to follow it. */
function lawn({ s }, ring, ground, step) {
  const list = ShapeUtils.triangulateShape(ring.map((q) => new Vector2(...q)), []).map((t) => t.map((i) => ring[i]));
  while (list.length) {
    const t = list.pop(), long = [0, 1, 2].map((i) => hypot(t[i][0] - t[(i + 1) % 3][0], t[i][1] - t[(i + 1) % 3][1])), i = long.indexOf(max(...long));
    if (long[i] > step) { const [a, b, c] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]], h = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; list.push([a, h, c], [h, b, c]); continue; }
    const turn = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]);
    s.tri(LAWN, ...(turn > 0 ? t : [t[0], t[2], t[1]]).map(([u, v]) => [u, ground(u, v) + 0.06, -v]));
  }
}
function garden(d, simple, ground, shore) {
  const { k, s } = d, [px, py, pw, ph] = [26, 43, 11.8, 5], oval = (e, n = simple ? 16 : 48) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [px + (pw + e) * cos(a), py + (ph + e) * sin(a)]; });
  const ring = (m, a, b, y, z = y) => a.forEach((p, i) => { const j = (i + 1) % a.length; d.roof(m, [...p, y], [...a[j], y], [...b[j], z], [...b[i], z]); }), up = YARD + 0.12;
  // The oval pool, its stone edge and the paving around it.
  ring(PAVED, oval(9), oval(0.5), up); for (const [i, p] of oval(9).entries()) { const q = oval(9)[(i + 1) % oval(9).length]; k.pane(PAVED, side(p, q), 0, hypot(q[0] - p[0], q[1] - p[1]), 1.5, up, 0); }
  ring(FRAME, oval(0.5), oval(0), up + 0.06); k.lid(WATER, oval(0), up - 0.08);
  if (!simple) for (const [u, v, turn] of D.loungers) lounger(d, u, v, turn, up);
  if (!simple) for (const [u, v] of D.shades) umbrella(d, u, v, up, BLUE, 1.35);
  // A round hut between the pool and the lagoon.
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4; d.box(FRAME, 13 + 2.8 * cos(a) - 0.1, 13 + 2.8 * cos(a) + 0.1, 51 + 2.8 * sin(a) - 0.1, 51 + 2.8 * sin(a) + 0.1, 1.8, 5); }
  k.turned(SHINGLE, 13, 51, [[3.5, 4.9], [1.8, 5.75], [0.1, 6.3]], 8); k.turned(SOFFIT, 13, 51, [[0.05, 4.88], [3.5, 4.88]], 8);
  // Lava rocks along the water, and the waterfall by the wall behind the tower.
  for (const ring of D.lawns) lawn(d, ring, ground, simple ? 12 : 4);
  if (!simple) shore.forEach(([u, v], i) => { const roll = (n) => abs(sin(i * 91.7 + n * 37.3) * 4375.85) % 1; if (i % 4 === 3) rock(d, u, v, 0.7 + roll(1) * 0.6, ground(u, v) - 0.1, i, PLANT); else rock(d, u + roll(1) - 0.5, v + roll(2) - 0.5, 0.3 + roll(3) * 0.45, POND - 0.15, i); });
  D.rocks.forEach(([u, v, r], i) => { if (!simple || r > 1) rock(d, u, v, r, POND - 0.3, i); });
  if (!simple) { for (const [u, z, w] of [[-12.6, 5.2, 1.5], [-12, 4.3, 2], [-11.3, 3.4, 2.4]]) { d.box(LAVA, u - 0.7, u + 0.5, 105.5 - w, 105.5 + w, 1.5, z); k.pane("paint #e4eef0", side([u + 0.52, 105.5 - w * 0.6], [u + 0.52, 105.5 + w * 0.6]), 0, w * 1.2, z - 1.2, z, 0.03); k.lid("paint #e4eef0", box(u - 0.7, u + 0.55, 105.5 - w * 0.6, 105.5 + w * 0.6), z + 0.03); } }
  // The clipped hedge between the lawn and the beach.
  for (const [line, wide, tall, m] of D.hedges) for (let i = 0; i + 1 < line.length; i++) {
    const f = side(line[i], line[i + 1]), n = max(1, round(f.long / (simple ? 12 : 3)));
    for (let j = 0; j < n; j++) { const a = (f.long * j) / n, b = (f.long * (j + 1)) / n, y = ground(...f.plan((a + b) / 2)), h = tall + (simple ? 0 : 0.12 * sin(j * 7.3 + i)); d.curb(m ?? PLANT, f, a, b + 0.05, y - 0.6, y + h, -wide / 2, wide / 2); }
  }
  // Torches along the paths.
  if (!simple) for (const [u, v] of D.torches) { const y = ground(u, v); k.turned(WOOD, u, v, [[0.05, y - 0.2], [0.04, y + 2]], 4); k.turned(LAMP, u, v, [[0.09, y + 2], [0.14, y + 2.2], [0.02, y + 2.45]], 5); }
}
function lounger({ k, s }, u, v, turn, y) {
  const c = cos(turn), e = sin(turn), at = (a, b, z) => [u + a * c - b * e, y + z, -(v + a * e + b * c)], w = 0.33;
  for (const [a0, z0, a1, z1] of [[-0.95, 0.34, 0.35, 0.34], [0.35, 0.34, 0.95, 0.75]]) { const q = [at(a0, -w, z0), at(a1, -w, z1), at(a1, w, z1), at(a0, w, z0)]; s.quad(BLUE, ...q); s.quad(FRAME, ...q.map(([x, z, n]) => [x, z - 0.06, n]).reverse()); }
  for (const b of [-w, w]) { const q = [at(-0.9, b, 0), at(0.9, b, 0), at(0.9, b, 0.3), at(-0.9, b, 0.3)]; s.quad(FRAME, ...q); s.quad(FRAME, ...q.reverse()); }
}
/** A rough stone: a squashed ball with uneven corners. */
function rock({ s }, u, v, r, y, seed, m = LAVA) {
  const roll = (i) => abs(sin(seed * 91.7 + i * 37.3) * 4375.85) % 1, ringAt = (h, w, k) => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 2 * PI + roll(9), l = r * w * (0.75 + roll(i + k) * 0.5); return [u + l * cos(a), y + r * h, -(v + l * sin(a))]; });
  s.skin(m, [ringAt(0, 1, 0), ringAt(0.55, 0.95, 6), ringAt(1 + roll(3) * 0.3, 0.5, 12)]);
}

export function draw(simple, ground, zero, shore) {
  const d = london();
  tower(d, simple); lobby(d, simple); drive(d, simple); restaurant(d, simple); beachWing(d, simple); parking(d, simple); garden(d, simple, ground, shore);
  d.lower(zero);
  return d.save();
}

/** OpenStreetMap has everything here 2.5 m west of where the scan has it. The model follows the map, so its lagoon and paths fit. */
const SHIFT = [-2.5, -0.2], AT = [21.2713, -157.7735], ID = "w1222687928", HUT = "w1222687934";
const spot = (u, v) => ({ lat: AT[0] + (v + SHIFT[1]) / 111320, lon: AT[1] + (u + SHIFT[0]) / (111320 * cos((AT[0] * PI) / 180)) });
const within = ([x, y], ring) => ring.reduce((on, [a, c], i) => { const [e, f] = ring[(i + 1) % ring.length]; return c > y !== f > y && x < ((e - a) * (y - c)) / (f - c) + a ? !on : on; }, false);

/** Plants the trees of the scan. Any that the first map or an earlier run put on the grounds goes first. */
function plant(folder, half, more) {
  const file = join(folder, "trees.bin"), b = readFileSync(file), all = Array.from({ length: b.length / 6 }, (_, i) => [0, 2, 4].map((o) => b.readInt16LE(i * 6 + o))), edge = D.edge.map((q) => half(...q)), kinds = { p: PALM, s: SPREADING, r: 0 };
  const kept = all.filter((t) => !within(t, edge)), own = [...D.trees, ...more].map(([u, v, tall, , kind]) => [...half(u, v).map(round), withShape(round(tall * 10), kinds[kind])]), far = ([x, y]) => hypot(x, y);
  const out = [...kept, ...own].sort((q, r) => far(q) - far(r)), to = Buffer.alloc(out.length * 6);
  out.forEach((t, i) => t.forEach((v, j) => to.writeInt16LE(v, i * 6 + j * 2)));
  writeFileSync(file, to);
  console.log(`${own.length} trees planted, ${all.length - kept.length} taken out.`);
}

const folder = process.argv[2];
if (folder) {
  const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), p = project(json("place.json").center), hills = json("scene.json").hills, viewed = groundOf(hills), half = (u, v) => p.exact(spot(u, v));
  // The scan's lawn goes on the map's ground, wherever that lies.
  const map = (u, v) => { const [x, y] = half(u, v); return viewed(x / 2, -y / 2); }, off = map(-5, 40) - YARD, ground = (u, v) => map(u, v) - off, zero = groundFrom(hills)(half(0, 0)) - off;
  console.log("The map's ground, in the scan's meters:", [[-5, 40], [40, 80], [26, 43], [-60, 55], [-60, 5], [100, 45], [0, 110], [60, 15], [-25, 85]].map(([u, v]) => `${u},${v}: ${ground(u, v).toFixed(1)}`).join("  "));
  // The edges of the lagoon and the garden's ponds, about every 1.5 m, and the small island under the tower.
  const { water, land } = json("scene.json"), [x0, y0] = half(0, 0), rings = [...water, ...land].map((w) => Array.from({ length: w.length / 2 }, (_, i) => [(w[i * 2] - x0) / 2, (w[i * 2 + 1] - y0) / 2])).filter((r) => r.every((q) => within(q, D.edge)) && !within([26, 43], r));
  const shore = rings.flatMap((r) => r.flatMap((a, i) => { const b = r[(i + 1) % r.length], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); return Array.from({ length: n }, (_, j) => [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); }));
  const palms = [[5, 81, 5.6, 2, "p"], [11.5, 89, 6.2, 2, "p"], [17.6, 80.5, 5, 2, "p"]];
  const dir = mkdtempSync(join(tmpdir(), "kahala-")), [full, plain] = ["full.glb", "plain.glb"].map((f) => join(dir, f)), at = spot(0, 0);
  writeFileSync(full, draw(false, ground, zero, shore)); writeFileSync(plain, draw(true, ground, zero, shore));
  // People walk between the columns that carry the tower's east half.
  const gates = [[-1.45, 5.2], [4.9, 5.3], [11.35, 5.4], [17.6, 4.9]].map(([u, width]) => ({ width, height: 8, ends: [71.5, 98.8].map((v) => { const { lat, lon } = spot(u, v); return [lat, lon].map((n) => round(n * 1e6) / 1e6); }) }));
  await addLandmark(folder, full, {
    id: "kahala-hotel", name: "The Kahala Hotel and Resort", building: ID, replaces: [HUT], terrainFit: true, plain, at: [at.lat, at.lon], gates, by: "andyszy", source: "https://www.usgs.gov/3d-elevation-program", license: "ODbL-1.0", credit: "US Geological Survey 3DEP",
    notes: "Roofs, floors, balconies, the pergola, the pool, loungers and rocks are measured in the 2020 USGS laser scan, or placed where it shows them. Colors, posts and windows follow openly licensed photos on Wikimedia Commons. The walls under the tower's west half, the back of the lobby and the lower floors of the restaurant are partly guessed.",
  }, console.log);
  rmSync(dir, { recursive: true });
  plant(folder, half, palms);
}
