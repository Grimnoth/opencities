// Mission High School on 18th Street in San Francisco, by John Reid Jr., 1925 to 1927.
// Every wall, roof and height comes from the points of the 2023 USGS 3DEP laser scan. Windows, terra cotta, tiles and colors were read by eye from openly licensed photos on Wikimedia Commons, listed in places/us/san-francisco/SOURCES.md.
// In meters: x along 18th Street toward the east, n away from the street, and heights above the sea. The whole block stands 4.5 degrees off the compass.
//   node site/scripts/art/san-francisco-mission-high.mjs places/us/san-francisco GITHUB_USERNAME
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { strokes } from "./deco-letters.mjs";
import { putModel } from "./facades.mjs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";

const [folder, by] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the San Francisco folder and a GitHub username.");
const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
if (place.id !== "us/san-francisco") throw new Error("Only for San Francisco.");

/** Where x = 0, n = 0 is, in meters from the middle of the map, and how far the block is turned. */
const SPOT = [-205, -4364], TURN = 4.5, LOW = 12;
const { PI, cos, sin, hypot, max, min, abs } = Math;
const wall = "plaster #ebe6dc", trim = "plaster #f3efe7", deck = "plaster #b9b4aa", clay = "tile #a5533a", brown = "slate #6a4a3e", eave = "paint #4f4038";
const terra = "stone #cda47a", pale = "stone #d9b68f", deep = "stone #a67c55", blue = "paint #5c7590", glass = "glass #46525b", blind = "glass #a9b2ad", dark = "paint #2b2724", door = "paint #4a3226", steel = "metal #55585a", red = "paint #8c4a3f", slat = "paint #6f6a62", white = "metal #dcdcd8", stairs = "concrete #b5aca0";

const p = project(place.center), { lat, lon } = p.from([SPOT[0] * 2, SPOT[1] * 2]), foot = groundFrom(scene.hills)([SPOT[0] * 2, SPOT[1] * 2]);
const drawing = (body, w = 512, h = 512) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`)).png().toBuffer();
const zig = (n, h, y, thick, color) => `<polyline fill="none" stroke="${color}" stroke-width="${thick}" points="${Array.from({ length: n * 2 + 3 }, (_, i) => `${((i - 1) * 512) / (n * 2)},${y + (i % 2 ? h : 0)}`).join(" ")}"/>`;
const star = (r, q, color, turn = 0) => `<polygon fill="${color}" points="${Array.from({ length: 16 }, (_, i) => { const a = ((i + turn) * PI) / 8, d = i % 2 ? q : r; return `${256 + d * cos(a)},${268 + d * 0.82 * sin(a)}`; }).join(" ")}"/>`;
// A quarter of the dome: zigzags of glazed tiles, a dark rib on each side and a star in the middle.
const quarterTiles = await drawing(`<rect width="512" height="512" fill="#e6ddcd"/>${Array.from({ length: 13 }, (_, i) => zig(9, 26, i * 44 - 30, 15, i % 3 === 1 ? "#4d6a86" : "#6f3f38")).join("")}<rect width="16" height="512" fill="#3c3f49"/><rect x="496" width="16" height="512" fill="#3c3f49"/><ellipse cx="256" cy="268" rx="138" ry="114" fill="#3f6f8f"/><ellipse cx="256" cy="268" rx="122" ry="101" fill="#d9c9a5"/>${star(118, 58, "#4b8f97")}${star(84, 40, "#c98a45", 1)}<ellipse cx="256" cy="268" rx="26" ry="21" fill="#7c3a33"/>${Array.from({ length: 16 }, (_, i) => `<circle cx="${256 + 130 * cos((i * PI) / 8)}" cy="${268 + 107 * sin((i * PI) / 8)}" r="7" fill="#e6ddcd"/>`).join("")}`);
const checksTiles = await drawing(Array.from({ length: 48 }, (_, i) => `<rect x="${(i % 16) * 32}" y="${Math.floor(i / 16) * 32}" width="32" height="32" fill="${["#e6ddcd", "#5b86a0", "#e6ddcd", "#6f3f38"][(i + Math.floor(i / 16)) % 4]}"/>`).join(""), 512, 96);
const diamondsTiles = await drawing(`<rect width="512" height="96" fill="#6d5442"/>${Array.from({ length: 8 }, (_, i) => `<polygon points="${i * 64 + 32},8 ${i * 64 + 60},48 ${i * 64 + 32},88 ${i * 64 + 4},48" fill="#7fb0b4"/><polygon points="${i * 64 + 32},30 ${i * 64 + 45},48 ${i * 64 + 32},66 ${i * 64 + 19},48" fill="#e6ddcd"/>`).join("")}`, 512, 96);
const drawings = [quarterTiles, checksTiles, diamondsTiles];
/** Draws the school. The plain one is for far away: flat windows and no carving, so that nothing is lost when the map loads it. */
function draw(plain) {
  const k = masonry(), s = k.s;
  // A wall is cut at the edges of every opening over its whole height, so that no thin cracks open between its pieces.
  const { pane, wall: built } = k;
  k.wall = (m, f, u0, u1, y0, y1, d, holes = []) => {
    if (!plain) k.pane = (n, g, a, b, y, z, e) => { const cuts = n === m && e === d ? [...new Set(holes.flatMap((h) => [h.u0, h.u1]))].filter((u) => u > a + 1e-3 && u < b - 1e-3).sort((p, q) => p - q) : []; [a, ...cuts].forEach((u, i, all) => pane(n, g, u, all[i + 1] ?? b, y, z, e)); };
    built(m, f, u0, u1, y0, y1, d, holes);
    k.pane = pane;
  };
  /** A side from one spot to another, seen from outside with the first spot on the left. `u` counts from there. */
  const from = (a, b) => { const [f] = sides([a, b]); return { long: f.long, at: (u, y, d = 0) => f.at(u - f.long / 2, y, d) }; };
  /** The same side, starting `u0` meters along it. */
  const shift = (f, u0) => ({ ...f, at: (u, y, d = 0) => f.at(u + u0, y, d) });
  /** Always the same number from 0 to 1 for the same window. */
  const chance = (...v) => { const t = sin(v.reduce((a, q, i) => a + q * [12.9898, 78.233, 37.719][i], 0)) * 43758.5453; return t - Math.floor(t); };

  /** A blue steel window in an opening. Shades hang at different heights, as in a school. */
  function sash(f, h, e, { cols = 1, rows = 3, frame = blue, bar = 0.05, shades = true } = {}) {
    if (plain) {
      const r = h.arch ? (h.u1 - h.u0) / 2 : 0, c = (h.u0 + h.u1) / 2, y = h.y1 - r;
      k.pane(glass, f, h.u0, h.u1, h.y0, y, e);
      if (r) k.pane(wall, f, h.u0, h.u1, y, h.y1, e - 0.5);
      if (r) for (let i = 0; i < 10; i++) { const [a, b] = [i, i + 1].map((q) => f.at(c - r * cos((q / 10) * PI), y + r * sin((q / 10) * PI), e)); s.tri(glass, f.at(c, y, e), b, a); }
      return;
    }
    const w = h.u1 - h.u0, tall = h.y1 - h.y0, r = w / 2, c = (h.u0 + h.u1) / 2, top = h.arch ? h.y1 - r : h.y1, p = f.at(c, h.y0), t = chance(...p);
    const drop = shades && !h.arch && t > 0.3 ? top - tall * (0.25 + 0.5 * chance(p[2], p[0], p[1])) : top;
    k.pane(glass, f, h.u0, h.u1, h.y0, drop, e);
    if (drop < top) k.pane(blind, f, h.u0, h.u1, drop, top, e);
    if (h.arch) for (let i = 0; i < 10; i++) { const [a, b] = [i, i + 1].map((q) => PI - (q / 10) * PI); s.tri(glass, f.at(c, top, e), f.at(c + r * cos(b), top + r * sin(b), e), f.at(c + r * cos(a), top + r * sin(a), e)); }
    const strip = (u0, u1, y0, y1, d = 0.07) => k.block(frame, f, u0, u1, y0, y1, e, e + d);
    strip(h.u0, h.u0 + 0.07, h.y0, top); strip(h.u1 - 0.07, h.u1, h.y0, top); strip(h.u0, h.u1, h.y0, h.y0 + 0.08);
    if (!h.arch) strip(h.u0, h.u1, top - 0.07, top);
    for (let i = 1; i < cols; i++) { const u = h.u0 + (w * i) / cols, up = h.arch ? Math.sqrt(max(0, r * r - (u - c) ** 2)) : 0; strip(u - bar / 2, u + bar / 2, h.y0, top + up, 0.05); }
    for (let j = 1; j < rows; j++) { const y = h.y0 + (tall * j) / rows, over = max(0, y - top), half = h.arch ? Math.sqrt(max(0.01, r * r - over * over)) : r; strip(c - half, c + half, y - bar / 2, y + bar / 2, 0.05); }
  }
  const hole = (f, c, w, y0, y1, o = {}) => ({ u0: c - w / 2, u1: c + w / 2, y0, y1: plain && o.arch && w < 1.6 ? y1 - w * 0.12 : y1, deep: plain ? 0 : o.deep ?? 0.24, arch: o.arch && !(plain && w < 1.6), fill: (h, e) => (o.fill ?? sash)(f, h, e, o) });
  /** A gap in a wall behind a carved front, so that its deep openings stay open. */
  const gap = (u0, u1, y0, y1) => ({ u0, u1, y0, y1, deep: 0, arch: false, bare: true });
  /** Rows of windows: `at` holds their middles, `tops` the height of the top of each row. */
  const rowsOf = (f, at, tops, w, tall, o = {}) => at.flatMap((c) => tops.map((y) => hole(f, c, w, y - tall, y, o)));
  /** Middles of pairs of windows, spread evenly between two spots. */
  const pairs = (u0, u1, n, gap) => Array.from({ length: n }, (_, i) => u0 + ((u1 - u0) * (i + 0.5)) / n).flatMap((c) => [c - gap / 2, c + gap / 2]);
  const sills = (f, holes, m = trim) => { if (!plain) for (const h of holes) if (!h.bare) k.block(m, f, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.12, h.y0, 0, 0.09); };

  /** A flat-roofed building behind a low parapet. `faces` gives the openings of a side by its number. */
  function block(plan, top, roof, faces = {}, { cap = true, m = wall, low = LOW } = {}) {
    sides(plan).forEach((side, i) => {
      const f = shift(side, -side.long / 2), holes = faces[i]?.(f, side.long) ?? [];
      k.wall(m, f, 0, side.long, low, top, 0, holes);
      sills(f, holes.filter((h) => !h.arch));
    });
    const inner = grow(plan, -0.35), all = plan.length;
    plan.forEach((_, i) => { const j = (i + 1) % all, [a, b, c, d] = [plan[i], plan[j], inner[j], inner[i]], p = ([x, n], y) => [x, y, -n]; s.quad(m, p(a, top), p(b, top), p(c, top), p(d, top)); s.quad(m, p(c, roof), p(d, roof), p(d, top), p(c, top)); });
    k.lid(deck, inner, roof);
    if (cap) k.ledge(trim, plan, [[0, top - 0.32], [0.1, top - 0.24], [0.1, top + 0.02], [0, top + 0.02]]);
  }
  /** A sloping plane with rows of barrel tiles. The corners run along the eave, then along the ridge above. */
  function tiles(m, a, b, c, d, pitch = 0.62) {
    s.quad(m, a, b, c, d);
    if (plain) return;
    const wide = hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(wide / pitch), mid = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), up = (p, y) => [p[0], p[1] + y, p[2]];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, w = 0.5 / n, l = [mid(a, b, t - w / 2), mid(d, c, t - w / 2)], r = [mid(a, b, t + w / 2), mid(d, c, t + w / 2)], q = [up(mid(a, b, t), 0.11), up(mid(d, c, t), 0.11)];
      s.quad(m, l[0], q[0], q[1], l[1]); s.quad(m, q[0], r[0], r[1], q[1]); s.tri(m, l[0], r[0], q[0]);
    }
  }
  /** Carved work, as a stack of steps [height, width, how far out], drawn on three sides. */
  function carve(m, f, u, d, steps) {
    if (plain) return;
    for (let i = 0; i + 1 < steps.length; i++) {
      const [y, w, o] = steps[i], [z, v, q] = steps[i + 1], a = (e, x, h, r) => f.at(u + (e * x) / 2, h, d + r);
      s.quad(m, a(-1, w, y, o), a(1, w, y, o), a(1, v, z, q), a(-1, v, z, q));
      s.quad(m, a(1, w, y, o), f.at(u + w / 2, y, d), f.at(u + v / 2, z, d), a(1, v, z, q));
      s.quad(m, f.at(u - w / 2, y, d), a(-1, w, y, o), a(-1, v, z, q), f.at(u - v / 2, z, d));
    }
  }
  /** A Churrigueresque pilaster: a tapering shaft between carved blocks, as on Mission Dolores nearby. */
  function estipite(f, u, y0, y1, w, o, d = 0, m = terra) {
    if (plain) return void k.block(m, f, u - w / 2, u + w / 2, y0, y1, d, d + o * 0.9);
    const t = y1 - y0;
    carve(m, f, u, d, [[0, 1, 1], [0.05, 1, 1], [0.06, 0.8, 0.75], [0.1, 0.62, 0.6], [0.34, 1, 0.95], [0.36, 1.12, 1.1], [0.4, 1.12, 1.1], [0.41, 0.7, 0.6], [0.47, 0.75, 0.7], [0.5, 1, 1], [0.6, 1, 1], [0.62, 0.7, 0.62], [0.68, 0.9, 0.95], [0.75, 0.95, 1.05], [0.78, 0.7, 0.62], [0.86, 0.8, 0.75], [0.9, 1.15, 1.15], [0.96, 1.2, 1.25], [1, 1.2, 1.25]].map(([y, a, b]) => [y0 + y * t, a * w, b * o]));
    boss(f, u, y0 + 0.55 * t, d + o, w * 0.32, pale);
  }
  /** A small raised rosette. */
  function boss(f, u, y, d, r, m = terra) {
    if (plain) return;
    for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map((q) => (q * PI) / 4), at = (g, e, x) => f.at(u + r * e * cos(g), y + r * e * sin(g), d + x); s.quad(m, at(a, 1, 0), at(b, 1, 0), at(b, 0.7, r * 0.45), at(a, 0.7, r * 0.45)); s.tri(m, at(a, 0.7, r * 0.45), at(b, 0.7, r * 0.45), f.at(u, y, d + r * 0.3)); }
  }
  /** Garlands under a window. */
  const swag = (f, u0, u1, y, d) => { const n = max(3, Math.round((u1 - u0) / 0.34)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; boss(f, u0 + (u1 - u0) * t, y - 0.32 * sin(t * PI), d, 0.2, i % 2 ? terra : pale); } };
  const urn = (x, n, y, h, r, m = terra, sides = 10) => plain ? r > 0.3 && k.turned(m, x, n, [[0.5, 0], [0.3, 0.15], [1, 0.6], [0.5, 0.8], [0.01, 1]].map(([a, b]) => [a * r, y + b * h]), 6) : k.turned(m, x, n, [[0.55, 0], [0.55, 0.07], [0.3, 0.1], [0.28, 0.16], [0.62, 0.32], [0.95, 0.52], [1, 0.62], [0.8, 0.68], [0.85, 0.72], [0.5, 0.78], [0.42, 0.86], [0.2, 0.93], [0.01, 1]].map(([a, b]) => [a * r, y + b * h]), sides);
  /** The top of a pier: a low pyramid with a ball on it. */
  const pier = (x, n, r, y, ball = 0) => { k.square(trim, x, n, [[r, y], [r + 0.12, y + 0.05], [r + 0.12, y + 0.2], [0.12, y + 0.75]]); if (ball) k.turned(trim, x, n, [[0.1, y + 0.7], [ball, y + 0.7 + ball], [0.7 * ball, y + 0.7 + 1.7 * ball], [0.01, y + 0.7 + 2 * ball]], 10); };
  /** Loose spouts high on the walls. */
  const spout = (f, u, y) => carve(terra, f, u, 0, [[y - 0.35, 0.12, 0.08], [y - 0.1, 0.36, 0.3], [y + 0.08, 0.42, 0.36], [y + 0.1, 0.42, 0.02]]);
  /** Terra cotta brackets under the parapet, between the windows. */
  const bracket = (f, u, y) => carve(terra, f, u, 0, [[y - 0.95, 0.1, 0.06], [y - 0.6, 0.34, 0.2], [y - 0.45, 0.3, 0.16], [y - 0.1, 0.62, 0.34], [y, 0.66, 0.36]]);

  // ---- The wings behind, from west to east ----
  const tall = { cols: 1, rows: 3 };
  {
    const west = [[-87.5, -9.6], [-69.2, -9.6], [-69.2, 20.8], [-34.5, 18.3], [-20, 17.9], [-20, 38.2], [-87.5, 42.4]];
    block(west, 34.1, 33.2, {
      0: (f, l) => rowsOf(f, pairs(0.8, l - 0.8, 3, 1.3), [32.5, 28.5], 1.1, 2.4, tall),
      1: (f, l) => rowsOf(f, pairs(8.5, l - 1, 5, 1.35), [32.5, 28.5, 24.4], 1.15, 2.4, tall),
      2: (f, l) => rowsOf(f, pairs(1, l - 1, 8, 1.35), [32.5, 28.5, 24.4], 1.15, 2.4, tall),
      // The side on the athletic field has the large windows of the shops and studios, and a strip of tiles.
      5: (f, l) => rowsOf(f, Array.from({ length: 14 }, (_, i) => 5 + ((l - 7) * i) / 13), [32.8, 28.3], 2.6, 3.1, { cols: 4, rows: 5, shades: false }),
      6: (f, l) => rowsOf(f, pairs(1, l - 1, 11, 1.35), [32.5, 28.5], 1.15, 2.4, tall),
    });
    const f = from([-22.5, 38.36], [-87.7, 42.42]);
    tiles(clay, f.at(0, 33.3, 0.75), f.at(f.long, 33.3, 0.75), f.at(f.long, 34.05, 0), f.at(0, 34.05, 0));
    s.quad(eave, f.at(0, 33.28, 0), f.at(f.long, 33.28, 0), f.at(f.long, 33.28, 0.75), f.at(0, 33.28, 0.75));
  }
  block([[-35.3, -12.4], [-14, -12.4], [-14, 0], [-22.7, 0], [-22.7, 18.6], [-35.3, 18.6]], 32.35, 31.9, {
    0: (f) => rowsOf(f, pairs(0.8, 6.6, 2, 1.3), [31.2, 27.3], 1.1, 2.3, tall),
    3: (f, l) => rowsOf(f, pairs(1, l - 1, 4, 1.35), [31.2, 27.3], 1.15, 2.3, tall),
    5: (f, l) => rowsOf(f, pairs(1, l - 1, 7, 1.35), [31.2, 27.2, 23.2], 1.15, 2.3, tall),
  });
  k.lid(deck, box(-23, -15, -0.5, 18.5), 23.4);
  block([[-38.4, -21.5], [-27.5, -21.5], [-27.5, -12], [-38.4, -12]], 23.7, 23, { 0: (f) => rowsOf(f, [2, 3.6, 5.2, 7.6, 9.2], [22.4], 1.2, 2.4, tall) });

  // The east wing and the link behind the tower
  {
    const plan = [[23.3, -8], [31.75, -8], [31.75, 14.2], [62.4, 12.1], [62.4, 19.2], [83.4, 19.2], [83.4, 30.95], [-4, 36.7], [-4, 22.5], [23.3, 22.5]], P = 21;
    block(plan, 37.2, 36.5, {
      1: (f, l) => rowsOf(f, pairs(8, l - 0.6, 3, 1.4), [35.5, 31.4, 27.3, 23.2], 1.15, 2.25, tall),
      2: (f, l) => rowsOf(f, pairs(0.4, l - 0.4, 7, 1.4), [35.5, 31.4, 27.3, 23.2], 1.15, 2.25, tall),
      5: (f, l) => rowsOf(f, pairs(0.6, l - 0.6, 2, 1.4), [35.5, 31.4, 27.3, 23.2], 1.15, 2.25, tall),
      6: (f, l, door = l - 26.95) => rowsOf(f, [...pairs(1, 60, 11, 1.4), ...pairs(64.8, 82.6, 3, 1.4)], [35.5, 31.4, 27.3], 1.15, 2.75, tall).filter((h) => h.u1 < door || h.u0 > door + 3.8).concat(gap(door + 0.1, door + 3.7, 23, 35.5)),
    }, { cap: false });
    k.ledge(trim, plan, [[0, 36.95], [0.08, 37], [0.08, 37.22], [0, 37.22]]);
    const south = from(plan[2], plan[3]), north = from(plan[6], plan[7]);
    for (let i = 1; i < 7; i++) bracket(south, 0.4 + ((south.long - 0.8) * i) / 7, 36.6);
    for (let i = 1; i < 11; i++) bracket(north, 1 + (59 * i) / 11, 36.6);
    for (let i = 1; i < 3; i++) bracket(north, 64.8 + (17.8 * i) / 3, 36.6);
    // The terra cotta door to the athletic field
    const f = shift(north, north.long - (P + 4) * 1.002 - 1.9), w = 3.8;
    k.wall(terra, f, 0, w, LOW, 37.3, 0.3, [hole(f, w / 2, 1.5, 23.2, 26.4, { deep: 0.5, fill: (_, h, e) => k.pane(door, f, h.u0, h.u1, h.y0, h.y1, e) }), hole(f, w / 2, 1.3, 27.6, 35.4, { deep: 0.35, arch: true, cols: 3, rows: 9 })]);
    for (const [u, i] of [[0, 0], [w, 1]]) s.quad(terra, f.at(u, LOW, i ? 0.3 : 0), f.at(u, LOW, i ? 0 : 0.3), f.at(u, 37.3, i ? 0 : 0.3), f.at(u, 37.3, i ? 0.3 : 0));
    for (const u of [0.45, w - 0.45]) for (const [a, b] of [[23, 27.2], [27.3, 31.6], [31.7, 36]]) estipite(f, u, a, b, 0.55, 0.3, 0.3);
    k.mould(terra, f, -0.15, w + 0.15, [[0.3, 36], [0.7, 36.25], [0.7, 36.5], [0.3, 36.6]]);
    k.slab(terra, f, [[0, 36.6], [w, 36.6], [w - 0.2, 37.2], [w * 0.72, 37.5], [w * 0.6, 38.1], [w / 2, 38.3], [w * 0.4, 38.1], [w * 0.28, 37.5], [0.2, 37.2]], -0.4, 0.4);
    boss(f, w / 2, 37.3, 0.4, 0.45, pale);
  }

  // The southeast wing, with a terra cotta top floor under low roofs that fall toward a light court
  {
    const plan = [[62.4, -9.2], [83.4, -9.2], [83.4, 19.4], [62.4, 19.4]], inner = [[67.6, -3.2], [77.4, -3.2], [77.4, 15.2], [67.6, 15.2]], split = 32.1;
    sides(plan).forEach((side, i) => {
      if (i === 2) return;
      const f = shift(side, -side.long / 2), l = i === 3 ? 21.4 : side.long, u0 = i === 3 ? side.long - l : 0, n = i === 1 ? 7 : 5, bay = l / n;
      const low = i === 0 ? [...rowsOf(f, [2.6, 11, 15.2, 19.2], [30.2], 1.3, 2.4, { cols: 3, rows: 4 }), ...rowsOf(f, [2.6, 6.8, 11, 15.2], [26], 1.3, 2.4, { cols: 3, rows: 4 })] : rowsOf(f, pairs(u0 + 0.3, u0 + l - 0.3, i === 1 ? 7 : 5, 1.3), [30.4, 26.4, 22.4], 0.95, 2.4, tall);
      k.wall(wall, f, 0, side.long, LOW, split, 0, low); sills(f, low);
      if (u0) k.pane(wall, f, 0, u0, split, 36.3, 0);
      const g = shift(f, u0), holes = Array.from({ length: n }, (_, j) => (i === 0 ? [[bay * (j + 0.5), bay - 1.1, 5]] : [[bay * (j + 0.29), bay * 0.31, 3], [bay * (j + 0.71), bay * 0.31, 3]]).map(([c, w, cols]) => hole(g, c, w, 33.35, 35.45, { deep: 0.4, cols, rows: 3, shades: i === 3 }))).flat();
      k.wall(terra, g, 0, l, split, 36.3, 0.12, holes);
      k.mould(pale, g, -0.12, l + 0.12, [[0, split - 0.12], [0.26, split - 0.05], [0.26, split + 0.12], [0.12, split + 0.2]]);
      k.mould(pale, g, 0, l, [[0.12, 35.65], [0.3, 35.8], [0.3, 35.95], [0.12, 36]]);
      // Red panels with rings under every window
      for (const h of holes) { k.block(red, g, h.u0, h.u1, 32.5, 33.1, 0.12, 0.16); const m = max(2, Math.round((h.u1 - h.u0) / 0.5)); for (let q = 0; q < m; q++) boss(g, h.u0 + ((h.u1 - h.u0) * (q + 0.5)) / m, 32.8, 0.16, 0.2, pale); }
      for (let j = 0; j <= n; j++) estipite(g, min(l - 0.35, max(0.35, bay * j)), split - 0.35, 36.2, 0.62, 0.3, 0.12);
    });
    const out = grow(plan, 0.55), p = ([x, n], y) => [x, y, -n];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tiles(brown, p(out[j], 36.62), p(out[i], 36.62), p(inner[i], 34.8), p(inner[j], 34.8)); s.quad(eave, p(out[i], 36.32), p(out[j], 36.32), p(out[j], 36.64), p(out[i], 36.64)); s.quad(eave, p(plan[i], 36.3), p(plan[j], 36.3), p(out[j], 36.32), p(out[i], 36.32)); s.quad(wall, p(inner[j], 31.8), p(inner[i], 31.8), p(inner[i], 34.8), p(inner[j], 34.8)); }
    k.lid(deck, inner, 31.8);
    for (const [plan, y, z, top] of [[box(74.2, 83.3, 20, 24.9), 36, 38.9, 39.75], [box(74.6, 83.2, -8.7, -4.1), 35, 36.7, 37.3]]) {
      s.skin(wall, [lift(plan, y), lift(plan, z)], { cap: false }); k.ledge(eave, plan, [[0, z - 0.05], [0.4, z], [0.4, z + 0.14]]);
      const [a, b, c, d] = lift(grow(plan, 0.4), z + 0.14), n = -(plan[0][1] + plan[2][1]) / 2, e = [plan[0][0] + 2.4, top, n], w = [plan[1][0] - 2.4, top, n];
      s.quad(brown, a, b, w, e); s.quad(brown, c, d, e, w); s.tri(brown, b, c, w); s.tri(brown, d, a, e);
    }
  }

  // ---- The auditorium and its stage ----
  {
    const plan = [[-15.7, -7.6], [23.9, -7.6], [23.9, 23.2], [-15.7, 23.2]], piers = [-14.85, -8.9, -2.6, 3.7, 9.9, 16.4], f = from(plan[0], plan[1]);
    const louver = (f, h, e) => { k.pane(dark, f, h.u0, h.u1, h.y0, h.y1 - (h.arch ? (h.u1 - h.u0) / 2 : 0), e); for (let y = h.y0 + 0.1; y < h.y1 - 0.25; y += 0.3) k.block(slat, f, h.u0, h.u1, y, y + 0.12, e, e + 0.16); };
    block(plan, 39.4, 38.7, { 0: () => [[2.35, 0.75, 38], [3.95, 1.9, 38.35], [5.55, 0.75, 38]].map(([c, w, y]) => hole(f, c, w, 35, y, { fill: louver, deep: 0.35 })) });
    for (const x of piers) { const w = x === 16.4 ? 2.4 : 1.7; k.block(wall, f, x + 15.7 - w / 2, x + 15.7 + w / 2, 31, 39.4, 0, 0.6); pier(x, -7.75, w / 2 - 0.1, 39.4, x === 16.4 ? 0.22 : 0); }
    for (let i = 0; i + 1 < piers.length; i++) spout(f, (piers[i] + piers[i + 1]) / 2 + 15.7, 38.75);
    // The curved gable over the entrance, with its open arch
    const g = from([19, -7.65], [27.4, -7.65]), L = 8.4, left = [[0, 40.75], [0.9, 40.8], [1.2, 41.05], [1.6, 41.35], [2, 41.4], [2.3, 41.75], [2.75, 42.2], [3.3, 42.5], [4.2, 42.65]], edge = [...left, ...left.slice(0, -1).reverse().map(([u, y]) => [L - u, y])];
    const topAt = (u) => { for (let i = 1; i < edge.length; i++) if (u <= edge[i][0] + 1e-6) { const [a, y] = edge[i - 1], [b, z] = edge[i]; return y + ((z - y) * (u - a)) / (b - a || 1); } return edge.at(-1)[1]; };
    const c = L / 2, r = 0.62, spring = 40.6, cuts = [...edge.map((q) => q[0]), c - r, c + r, ...Array.from({ length: 11 }, (_, i) => c + r * cos((i / 10) * PI))].sort((a, b) => a - b).filter((u, i, all) => !i || u - all[i - 1] > 0.005);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [a, b] = [cuts[i], cuts[i + 1]], under = (u) => spring + Math.sqrt(max(0, r * r - (u - c) ** 2)), open = abs((a + b) / 2 - c) < r, y = (u) => (open ? under(u) : 38);
      for (const [d, turn] of [[0.35, 0], [-0.15, 1]]) { const q = [g.at(a, y(a), d), g.at(b, y(b), d), g.at(b, topAt(b), d), g.at(a, topAt(a), d)]; s.quad(wall, ...(turn ? q.reverse() : q)); if (open && !turn) k.pane(wall, g, a, b, 38, 39.1, d); }
      s.quad(trim, g.at(a, topAt(a), 0.47), g.at(b, topAt(b), 0.47), g.at(b, topAt(b), -0.2), g.at(a, topAt(a), -0.2)); s.quad(trim, g.at(a, topAt(a) - 0.2, 0.47), g.at(b, topAt(b) - 0.2, 0.47), g.at(b, topAt(b), 0.47), g.at(a, topAt(a), 0.47)); s.quad(trim, g.at(a, topAt(a) - 0.2, 0.3), g.at(b, topAt(b) - 0.2, 0.3), g.at(b, topAt(b) - 0.2, 0.47), g.at(a, topAt(a) - 0.2, 0.47));
      if (open) s.quad(wall, g.at(a, under(a), -0.15), g.at(b, under(b), -0.15), g.at(b, under(b), 0.35), g.at(a, under(a), 0.35));
    }
    for (const [u, e] of [[c - r, 1], [c + r, -1]]) s.quad(wall, g.at(u, 39.1, e > 0 ? 0.35 : -0.15), g.at(u, 39.1, e > 0 ? -0.15 : 0.35), g.at(u, spring, e > 0 ? -0.15 : 0.35), g.at(u, spring, e > 0 ? 0.35 : -0.15));
    k.block(trim, g, c - r - 0.2, c + r + 0.2, 38.95, 39.1, -0.2, 0.45);
    for (const u of [0, L]) s.quad(wall, g.at(u, 38, u ? 0.35 : -0.15), g.at(u, 38, u ? -0.15 : 0.35), g.at(u, 40.75, u ? -0.15 : 0.35), g.at(u, 40.75, u ? 0.35 : -0.15));
    // The skylight room and the chimney on the roof
    const room = box(-13.3, -7.6, 3, 12.6); s.skin(wall, [lift(room, 38), lift(room, 41.4)]); k.ledge(trim, room, [[0, 41.1], [0.1, 41.15], [0.1, 41.42], [0, 41.42]]);
    k.square(wall, -11, 21.4, [[1.05, 38], [1.05, 44.2], [0.95, 44.9], [0.72, 45.4], [0.72, 45.6]]); k.square(steel, -11, 21.4, [[0.85, 45.6], [0.85, 45.8]]);
    for (const f of [from([-12.05, 20.35], [-9.95, 20.35]), from([-12.05, 22.45], [-12.05, 20.35])]) { k.block(trim, f, 0.55, 1.55, 42, 42.12, 0, 0.12); k.wall(dark, f, 0.7, 1.4, 42.1, 43.7, 0.03); }
  }
  {
    // The stage house. Its roof runs north and south, and one corner is cut off.
    const plan = [[-22.4, 26.6], [-14.6, 22.4], [-2.8, 22.4], [-2.8, 37.55], [-22.4, 38.75]], X = -12.7, top = (x) => 42.75 - abs(x - X) * (x < X ? 0.305 : 0.32), p = (x, n, up = 0) => [x, top(x) + up, -n], long = hypot(19.6, 1.2);
    const face = from(plan[3], plan[4]), at = [2.8, 7.4, 12.2, 16.8].flatMap((c) => [c - 0.65, c + 0.65]), north = [...rowsOf(face, at, [38.9], 0.75, 4.1, { arch: true, cols: 2, rows: 6, deep: 0.35 }), ...rowsOf(face, at, [32.2], 0.95, 3.1, tall), ...rowsOf(face, at.slice(0, 6), [27.3], 0.95, 3, tall)];
    plan.forEach((a, i) => { const b = plan[(i + 1) % 5], f = from(a, b); k.wall(wall, f, 0, f.long, LOW, 39.3, 0, i === 3 ? north : []); });
    const step = (list) => list.flatMap(([x, n], i) => { const [q, m] = list[(i + 1) % list.length]; return (x < X) !== (q < X) && abs(x - X) > 0.01 && abs(q - X) > 0.01 ? [[x, n], [X, n + ((m - n) * (X - x)) / (q - x)]] : [[x, n]]; }), ring = step(plan);
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; s.quad(wall, [a[0], 39.3, -a[1]], [b[0], 39.3, -b[1]], p(...b, 0.2), p(...a, 0.2)); });
    const n0 = 38.75 - (1.2 * 9.7) / 19.6;
    s.quad(brown, p(-22.4, 26.6), p(-14.6, 22.4), p(-14.6, 38.27), p(-22.4, 38.75)); s.quad(brown, p(-14.6, 22.4), p(X, 22.4), p(X, n0), p(-14.6, 38.27)); s.quad(brown, p(X, 22.4), p(-2.8, 22.4), p(-2.8, 37.55), p(X, n0));
    const half = long * ((X + 2.8) / -19.6), rim = (u0, y0, u1, y1) => { s.quad(trim, face.at(u0, y0 - 0.35, 0.3), face.at(u1, y1 - 0.35, 0.3), face.at(u1, y1, 0.3), face.at(u0, y0, 0.3)); s.quad(trim, face.at(u0, y0, 0.3), face.at(u1, y1, 0.3), face.at(u1, y1, -0.3), face.at(u0, y0, -0.3)); s.quad(trim, face.at(u0, y0 - 0.35, 0), face.at(u1, y1 - 0.35, 0), face.at(u1, y1 - 0.35, 0.3), face.at(u0, y0 - 0.35, 0.3)); };
    rim(-0.2, top(-2.8) + 0.2, half, 43); rim(half, 43, long + 0.2, top(-22.4) + 0.2);
    carve(terra, face, half, 0, [[38.6, 0.1, 0.1], [39.2, 0.6, 0.35], [39.8, 0.9, 0.5], [40.4, 1, 0.55], [40.5, 1.3, 0.6], [41.6, 1.4, 0.65], [41.7, 1.1, 0.5], [42.3, 1.2, 0.55], [42.7, 0.8, 0.4]]); boss(face, half, 41, 0.62, 0.5, pale);
    for (const u of [0.35, long - 0.35]) carve(terra, face, u, 0, [[36.4, 0.3, 0.1], [36.8, 0.7, 0.35], [37.4, 0.7, 0.35], [37.5, 0.5, 0.05]]);
    // A small tiled porch over the back door
    const g = shift(face, long - 5.4); k.wall(trim, g, 0, 3.6, LOW, 26.6, 0.9, [hole(g, 1.2, 1.1, 23.3, 26, { cols: 2, rows: 4 }), hole(g, 2.6, 1.1, 23, 26, { deep: 0.6, fill: (_, h, e) => k.pane(door, g, h.u0, h.u1, h.y0, h.y1, e) })]);
    s.quad(trim, g.at(0, LOW, 0), g.at(0, LOW, 0.9), g.at(0, 26.6, 0.9), g.at(0, 26.6, 0)); s.quad(trim, g.at(3.6, LOW, 0.9), g.at(3.6, LOW, 0), g.at(3.6, 26.6, 0), g.at(3.6, 26.6, 0.9)); tiles(clay, g.at(-0.2, 26.6, 1.3), g.at(3.8, 26.6, 1.3), g.at(3.8, 27.3, 0), g.at(-0.2, 27.3, 0));
  }

  // ---- The classrooms along 18th Street ----
  {
    const f = from([-28.1, -20.8], [15.2, -20.8]), L = 43.3, bay = (i) => 43 - 6.3 * i, band = 28.55, up = 31.72, at = [1.17, 2.7, 4.24], wide = 5.45;
    const low = [0, 1, 2, 3, 4, 5].flatMap((i) => at.flatMap((q) => [27, 22.95].map((y) => hole(f, bay(i) - q, 1.18, y - 2.3, y, tall)))), arch = 2.55;
    low.push(hole(f, arch, 1.2, 21.6, 23.6, { cols: 2, rows: 3 }), hole(f, arch, 1.3, 16.6, 19.6, { deep: 0.5, fill: (_, h, e) => k.pane(door, f, h.u0, h.u1, h.y0, h.y1, e) }));
    k.wall(wall, f, 0, L, LOW, band, 0, low); sills(f, low.slice(0, -1)); k.pane(wall, f, 0, L, band, up, 0);
    for (let i = 0; i < 6; i++) {
      const g = shift(f, bay(i) - wide), holes = at.map((q) => hole(g, wide - q, 1.18, 28.85, 31.1, { deep: 0.1, rows: 3 }));
      k.wall(terra, g, 0, wide, band, up, 0.14, holes); s.quad(terra, g.at(0, band, 0), g.at(0, band, 0.14), g.at(0, up, 0.14), g.at(0, up, 0)); s.quad(terra, g.at(wide, band, 0.14), g.at(wide, band, 0), g.at(wide, up, 0), g.at(wide, up, 0.14));
      k.mould(pale, g, 0, wide, [[0, band - 0.12], [0.24, band - 0.05], [0.24, band + 0.08], [0.14, band + 0.14]]); k.mould(pale, g, 0, wide, [[0.14, 31.3], [0.24, 31.36], [0.24, 31.45], [0.14, 31.5]]);
      for (const u of [0.22, wide - 0.22]) estipite(g, u, band - 0.42, up, 0.4, 0.28, 0.1);
      for (const q of [1.93, 3.47]) for (const y of [29.3, 30, 30.7]) boss(g, wide - q, y, 0.14, 0.12, pale);
    }
    // The tall window at the west end, under a shell that rises through the eaves
    const g = shift(f, arch - 1.75), w = 3.5;
    k.wall(terra, g, 0, w, 26.8, 32, 0.16, [hole(g, w / 2, 1.7, 27.2, 31.5, { deep: 0.12, cols: 3, rows: 6, shades: false })]);
    for (const u of [0, w]) s.quad(terra, g.at(u, 26.8, u ? 0.16 : 0), g.at(u, 26.8, u ? 0 : 0.16), g.at(u, 32, u ? 0 : 0.16), g.at(u, 32, u ? 0.16 : 0));
    for (const u of [0.4, w - 0.4]) { estipite(g, u, 26.3, 29.3, 0.55, 0.32, 0.14); estipite(g, u, 29.4, 32, 0.55, 0.32, 0.14); }
    k.slab(terra, g, [[-0.1, 32], [w + 0.1, 32], ...Array.from({ length: 13 }, (_, i) => [w / 2 + (w / 2 + 0.05) * cos((i / 12) * PI), 32.05 + 1.5 * sin((i / 12) * PI)])], -1.6, 0.3);
    k.hoop(pale, g, [w / 2, 32.05], [[1.45, 0.3], [1.4, 0.45], [1.2, 0.45], [1.15, 0.3]], 32, 0, 0.5); for (let i = 1; i < 8; i++) { const a = (i / 8) * PI; s.bar(pale, g.at(w / 2 + 0.3 * cos(a), 32.1 + 0.3 * sin(a), 0.32), g.at(w / 2 + 1.15 * cos(a), 32.1 + 1.15 * sin(a), 0.38), 0.14); } boss(g, w / 2, 32.2, 0.35, 0.32);
    if (!plain) strokes(s, dark, "MISSION HIGH SCHOOL", 0.5, (u, y) => f.at(24.65 + u, 27.55 + y), { gap: 1.02, thick: 0.16, deep: 0.09 });
    const side = from([-28.1, -8], [-28.1, -20.8]); k.wall(wall, side, 0, side.long, LOW, up, 0);
    // The roof falls to the street and to the west, and behind the ridge to the auditorium
    const e = 31.75, z = 34.65, ridge = -12.5, w0 = -28.6, s0 = -21.3, hip = -19.8;
    tiles(clay, [hip, e, -s0], [15.2, e, -s0], [15.2, z, -ridge], [hip, z, -ridge]);
    s.tri(clay, [w0, e, -s0], [hip, e, -s0], [hip, z, -ridge]); s.tri(clay, [w0, e, -s0], [hip, z, -ridge], [w0, e, -ridge + 0.1]); s.tri(clay, [w0, e, -ridge + 0.1], [hip, z, -ridge], [hip, 32.85, 7.6]); s.tri(clay, [w0, e, -ridge + 0.1], [hip, 32.85, 7.6], [w0, e, 7.6]);
    tiles(clay, [15.2, 32.85, 7.6], [hip, 32.85, 7.6], [hip, z, -ridge], [15.2, z, -ridge]);
    s.bar(clay, [hip, z, -ridge], [15.2, z, -ridge], 0.3, 0.24); s.bar(clay, [w0, e, -s0], [hip, z, -ridge], 0.3, 0.24);
    s.quad(trim, [w0, e - 0.16, -s0], [15.2, e - 0.16, -s0], [15.2, e, -s0], [w0, e, -s0]); s.quad(trim, [w0, e - 0.16, -s0 - 0.6], [15.2, e - 0.16, -s0 - 0.6], [15.2, e - 0.16, -s0], [w0, e - 0.16, -s0]); s.quad(trim, [w0, e - 0.16, 7.6], [w0, e - 0.16, -s0], [w0, e, -s0], [w0, e, 7.6]);
  }

  // ---- The entrance ----
  block([[15.1, -21], [31.95, -21], [31.95, -6], [15.1, -6]], 37.2, 36.5, { 0: () => [gap(1.8, 14.4, LOW, 36.4)], 1: (f) => [...rowsOf(f, [2.2, 3.6], [35, 30.5], 1, 2.3, tall), hole(f, 9.6, 1, 26.6, 28.2, tall)] });
  {
    const f = from([16.8, -21], [29.6, -21]), L = 12.8, D = 0.35, win = [2.65, 4.8, 8.05, 10.15], cols = [0.43, 1.54, 3.74, 5.9, 6.97, 9.1, 11.15, 12.25], niche = [0.98, 6.43, 11.7], floors = [[23.4, 27, 23.65], [27.1, 31.5, 28.2], [31.6, 36, 32.7]];
    const back = (h, e) => { k.pane(deep, f, h.u0, h.u1, h.y0, h.y1 - (h.u1 - h.u0) / 2, e); const r = (h.u1 - h.u0) / 2, c = (h.u0 + h.u1) / 2; for (let i = 0; i < 10; i++) { const [a, b] = [i, i + 1].map((q) => PI - (q * PI) / 10); s.tri(deep, f.at(c, h.y1 - r, e), f.at(c + r * cos(b), h.y1 - r + r * sin(b), e), f.at(c + r * cos(a), h.y1 - r + r * sin(a), e)); } };
    const cell = (c, w, y0, y1, d = 0.3) => ({ u0: c - w / 2, u1: c + w / 2, y0, y1, deep: d, arch: true, fill: back }), holes = [];
    for (const [y0, , sill] of floors) { for (const c of win) holes.push(hole(f, c, 1.3, sill, sill + 2.32, { deep: 0.4, cols: 4, rows: 4, bar: 0.04 })); if (!plain) for (const c of niche) holes.push(cell(c, 0.52, y0 + 1, y0 + 2.4)); }
    const attic = [2.05, 2.64, 3.23, 4.25, 4.82, 5.39, 7.5, 8.04, 8.58, 9.6, 10.13, 10.66]; if (!plain) for (const c of attic) holes.push(cell(c, 0.42, 36.45, 37.75, 0.25));
    // Two round doorways, each with a fanlight over its doors
    const inside = (h, e) => { const c = (h.u0 + h.u1) / 2, r = (h.u1 - h.u0) / 2, y = h.y1 - r; k.pane(deep, f, h.u0, h.u1, h.y0, y, e); for (let i = 0; i < 12; i++) { const [a, b] = [i, i + 1].map((q) => PI - (q * PI) / 12); s.tri(glass, f.at(c, y, e), f.at(c + r * cos(b), y + r * sin(b), e), f.at(c + r * cos(a), y + r * sin(a), e)); if (i) s.bar(blue, f.at(c, y, e + 0.04), f.at(c + r * cos(a), y + r * sin(a), e + 0.04), 0.05); } k.block(terra, f, c - r, c + r, y - 0.35, y, e, e + 0.25); k.block(door, f, c - 0.85, c + 0.85, h.y0, h.y0 + 2.25, e, e + 0.1); k.block(dark, f, c - 0.02, c + 0.02, h.y0, h.y0 + 2.25, e + 0.1, e + 0.12); for (const q of [-0.43, 0.43]) k.pane(glass, f, c + q - 0.25, c + q + 0.25, h.y0 + 1.1, h.y0 + 2, e + 0.11); boss(f, c, y - 0.7, e, 0.45, pale); };
    for (const c of [3.77, 9.2]) holes.push({ u0: c - 1.15, u1: c + 1.15, y0: 17.65, y1: 21.65, deep: 1.1, arch: true, fill: inside });
    k.wall(terra, f, 0, L, LOW, 38.1, D, holes);
    for (const [a, b, u] of [[D, -0.4, 0], [-0.4, D, L]]) s.quad(terra, ...(u ? [f.at(u, LOW, b), f.at(u, LOW, a), f.at(u, 38.1, a), f.at(u, 38.1, b)] : [f.at(u, LOW, b), f.at(u, LOW, a), f.at(u, 38.1, a), f.at(u, 38.1, b)]));
    s.quad(terra, f.at(0, 38.1, D), f.at(L, 38.1, D), f.at(L, 38.1, -0.4), f.at(0, 38.1, -0.4)); s.quad(terra, f.at(L, 36, -0.4), f.at(0, 36, -0.4), f.at(0, 38.1, -0.4), f.at(L, 38.1, -0.4));
    for (const [y0, y1, sill] of floors) {
      for (const u of cols) estipite(f, u, y0 + 0.1, y1 - 0.12, 0.5, 0.36, D);
      k.mould(pale, f, -0.08, L + 0.08, [[D, y0 - 0.2], [D + 0.34, y0 - 0.08], [D + 0.34, y0 + 0.06], [D, y0 + 0.14]]);
      for (const u of cols) k.block(terra, f, u - 0.36, u + 0.36, y0 - 0.22, y0 + 0.16, D, D + 0.52);
      for (const c of win) { swag(f, c - 0.75, c + 0.75, sill - 0.14, D); k.mould(pale, f, c - 0.72, c + 0.72, [[D, sill + 2.36], [D + 0.16, sill + 2.44], [D + 0.16, sill + 2.52], [D, sill + 2.58]]); for (const q of [-0.45, 0, 0.45]) boss(f, c + q, sill + 2.85, D, 0.18, pale); }
      for (const c of niche) { carve(pale, f, c, D, [[y0 + 0.6, 0.2, 0.1], [y0 + 0.85, 0.6, 0.25], [y0 + 0.98, 0.62, 0.26], [y0 + 1, 0.3, 0.02]]); boss(f, c, y0 + 2.75, D, 0.24, pale); boss(f, c, y0 + 3.2, D, 0.18); }
    }
    for (const u of cols) { estipite(f, u, 36.15, 38, 0.48, 0.34, D); k.block(terra, f, u - 0.34, u + 0.34, 35.95, 36.2, D, D + 0.5); }
    k.mould(pale, f, -0.08, L + 0.08, [[D, 35.9], [D + 0.36, 36.02], [D + 0.36, 36.18], [D, 36.3]]); k.mould(pale, f, -0.1, L + 0.1, [[D, 37.85], [D + 0.3, 37.95], [D + 0.3, 38.12], [D, 38.12]]);
    // The hoods that bend up around the niches, and the row of finials
    for (const c of niche) { k.hoop(pale, f, [c, 35.75], [[0.62, D], [0.6, D + 0.45], [0.45, D + 0.45], [0.42, D]], 20, 0, 0.5); boss(f, c, 36.4, D + 0.3, 0.26, pale); }
    const spot = (u) => { const [x, , z] = f.at(u, 0, D - 0.1); return [x, -z]; };
    for (const u of cols) urn(...spot(u), 38.1, 0.95, 0.24); for (const u of [2.35, 2.95, 4.5, 5.15, 7.75, 8.35, 9.85, 10.45]) urn(...spot(u), 38.1, 0.55, 0.13, pale, 8);
    // Carved arches over the doors
    for (const c of [3.77, 9.2]) {
      k.hoop(pale, f, [c, 20.5], [[2, D], [1.95, D + 0.2], [1.7, D + 0.2], [1.65, D + 0.08], [1.35, D + 0.08], [1.3, D + 0.18], [1.15, D + 0.18], [1.15, D]], 32, 0, 0.5);
      for (let i = 0; i < 11; i++) { const a = ((i + 0.5) / 11) * PI; boss(f, c + 1.5 * cos(a), 20.5 + 1.5 * sin(a), D + 0.08, 0.15); }
      for (const q of [-1.6, 1.6]) { estipite(f, c + q, 17.7, 20.45, 0.55, 0.3, D); }
      boss(f, c, 22.35, D, 0.42, pale); for (const q of [-1.75, 1.75]) boss(f, c + q, 22.3, D, 0.4);
    }
    for (const u of [0.75, 6.48, 12.05]) { estipite(f, u, 17.7, 21.4, 0.75, 0.42, D); boss(f, u, 22.2, D + 0.05, 0.5, pale); }
    k.block(terra, f, -0.3, L + 0.3, LOW, 17.65, -0.2, D + 0.12); for (const [a, b] of [[-0.3, 0.3], [L - 0.3, L + 0.3]]) { k.block(terra, f, a, b, 17.6, 24.6, -0.1, D - 0.1); const [x, n] = spot((a + b) / 2); k.turned(terra, x, n, [[0.28, 24.5], [0.34, 25.2], [0.28, 25.6], [0.01, 26]], 10); }
    // Scrolls that join the screen to the white walls
    for (const [u, e] of [[0, -1], [L, 1]]) for (const [q, y, r] of [[0.35, 37.35, 0.32], [0.85, 37.15, 0.26], [1.3, 36.95, 0.2]]) { boss(f, u + e * q, y, 0.1, r, terra); k.block(terra, f, u + e * q - r, u + e * q + r, y - 0.12, y + 0.12, 0, 0.14); }
    // The landing and its steps
    k.block(stairs, f, -1.2, L + 1.2, LOW, 17.65, 0, 2.2); for (let i = 0; i < 6; i++) k.block(stairs, f, -1.2, L + 1.2, LOW, 17.65 - 0.17 * (i + 1), 2.2, 2.55 + 0.34 * i);
    for (const [a, b] of [[-1.5, -1.1], [L + 1.1, L + 1.5]]) k.block(trim, f, a, b, LOW, 18.3, 0, 4.4);
  }

  // ---- The two halls on the corners, and the passages behind them ----
  function hall(x0, x1, windows) {
    const S = -28.75, N = -11.1, R = -19.8, e = 24.05, top = 27.5, f = from([x0, S], [x1, S]), b = from([x1, N], [x0, N]);
    k.wall(wall, f, 0, x1 - x0, LOW, e, 0, windows.map((c) => hole(f, c, 3.5, 17.7, 22.9, { arch: true, deep: 0.4, cols: 5, rows: 5, bar: 0.08 }))); k.wall(wall, b, 0, x1 - x0, LOW, e, 0);
    for (const c of windows) { k.block(trim, f, c - 1.95, c + 1.95, 17.45, 17.7, 0, 0.16); for (const q of [-2.05, 2.05]) k.block(trim, f, c + q - 0.3, c + q + 0.3, 21, 21.25, 0, 0.14); }
    for (const [x, a, c] of [[x0, N, S], [x1, S, N]]) { const g = from([x, a], [x, c]), r = abs(a - R); k.wall(wall, g, 0, g.long, LOW, e, 0); s.tri(wall, g.at(0, e), g.at(g.long, e), g.at(r, top)); }
    tiles(clay, [x0 - 0.25, e - 0.12, -S + 0.5], [x1 + 0.25, e - 0.12, -S + 0.5], [x1 + 0.25, top + 0.05, -R], [x0 - 0.25, top + 0.05, -R]); tiles(clay, [x1 + 0.25, e, -N - 0.3], [x0 - 0.25, e, -N - 0.3], [x0 - 0.25, top + 0.05, -R], [x1 + 0.25, top + 0.05, -R]);
    s.bar(clay, [x0 - 0.25, top + 0.05, -R], [x1 + 0.25, top + 0.05, -R], 0.32, 0.26); s.quad(eave, [x0 - 0.25, e - 0.3, -S + 0.5], [x1 + 0.25, e - 0.3, -S + 0.5], [x1 + 0.25, e - 0.12, -S + 0.5], [x0 - 0.25, e - 0.12, -S + 0.5]); s.quad(eave, [x0, e - 0.3, -S], [x1, e - 0.3, -S], [x1, e - 0.3, -S + 0.5], [x0, e - 0.3, -S + 0.5]);
  }
  hall(-87.7, -38.2, [9.6, 16.2, 22.8, 29.4, 36, 42.6].map((u) => 49.5 - u)); hall(34.3, 83.4, [9.6, 16.2, 22.8, 29.4, 36, 42.6]);
  block([[-69.5, -11.3], [-35, -11.3], [-35, -7.9], [-69.5, -7.9]], 23.8, 22.9, { 2: (f, l) => rowsOf(f, Array.from({ length: 9 }, (_, i) => 2 + ((l - 4) * i) / 8), [22.3], 1.8, 3, { arch: true, cols: 3, rows: 4 }) });
  block([[35.2, -11.3], [62.6, -11.3], [62.6, -7.9], [35.2, -7.9]], 23.8, 22.9, { 2: (f, l) => rowsOf(f, Array.from({ length: 7 }, (_, i) => 2 + ((l - 4) * i) / 6), [22.3], 1.8, 3, { arch: true, cols: 3, rows: 4 }) });
  {
    // Two tiled lean-tos at the foot of the tower
    const a = box(31.6, 35.4, -19.8, -13.4); s.skin(wall, [lift(a, LOW), lift(a, 26.3)], { cap: false });
    tiles(clay, [31.6, 26.35, 20.3], [35.7, 26.35, 20.3], [35.7, 27.95, 15.6], [31.6, 27.95, 15.6]); s.quad(clay, [35.7, 27.2, 13.4], [31.6, 27.2, 13.4], [31.6, 27.95, 15.6], [35.7, 27.95, 15.6]);
    s.quad(wall, [35.4, 26.3, 19.8], [35.4, 26.3, 13.4], [35.4, 27.2, 13.4], [35.4, 27.8, 15.6]);
    const f = from([31.6, -19.85], [35.4, -19.85]); k.wall(wall, f, 0, 3.8, LOW, 26.3, 0, [hole(f, 2.1, 2.2, 21, 25.4, { cols: 4, rows: 6, shades: false }), hole(f, 2.1, 1.6, 16, 18.8, { deep: 0.5, fill: (_, h, e) => k.pane(door, f, h.u0, h.u1, h.y0, h.y1, e) })]);
    const b = box(31.6, 35.5, -7, -1.4); s.skin(wall, [lift(b, LOW), lift(b, 25.4)], { cap: false }); tiles(clay, [35.8, 25.4, 7], [35.8, 25.4, 1.2], [31.6, 26.2, 1.2], [31.6, 26.2, 7]); s.tri(wall, [35.5, 25.4, 1.4], [31.6, 25.4, 1.4], [31.6, 26.2, 1.4]);
  }
  {
    // The small tower over the west court. Only the scan shows it, so it stays plain.
    const p = box(-69.2, -64.85, -8.5, -2.3), r = 1, plan = p.flatMap(([x, n], i) => { const [a, b] = [p.at(i - 1), p[(i + 1) % 4]], go = ([c, d]) => { const l = hypot(c - x, d - n); return [x + ((c - x) * r) / l, n + ((d - n) * r) / l]; }; return [go(a), go(b)]; });
    sides(plan).forEach((side, i) => { const f = shift(side, -side.long / 2); k.wall(wall, f, 0, side.long, LOW, 36.4, 0, i % 2 ? rowsOf(f, [side.long / 2], [35.6, 31.6], 1, 2, { arch: true, cols: 2, rows: 4 }) : []); });
    k.ledge(trim, plan, [[0, 36], [0.18, 36.2], [0.18, 36.45], [0, 36.5]]); s.skin(clay, [lift(grow(plan, 0.12), 36.45), lift(grow(plan, -1.4), 37.1), lift(grow(plan, -1.95), 37.4)]);
  }

  // ---- The tower ----
  const [quarter, checks, diamonds] = drawings.map((png) => k.addPicture(png, "tile", false));
  {
    const X = 31.95, N = -10.05, H = 3.45, plan = box(X - H, X + H, N - H, N + H), faces = sides(plan);
    faces.forEach((f, i) => {
      // The shaft, with a slit in a small bay on every side
      k.wall(wall, f, -H, H, LOW, 48.45, 0, i === 0 ? [hole(f, -2.3, 0.5, 41, 42.2, tall)] : []);
      const bay = [[-0.85, 0], [-0.55, 0.5], [0.55, 0.5], [0.85, 0]], ring = (e, y) => bay.map(([u, d]) => f.at(u * e, y, d * e)), loft = (m, a, b) => { for (let j = 0; j < 3; j++) s.quad(m, a[j], a[j + 1], b[j + 1], b[j]); };
      loft(trim, ring(1, 45), ring(1, 46.7)); k.block(dark, f, -0.2, 0.2, 45.25, 46.5, 0.5, 0.515);
      [[1, 45], [1.12, 44.95], [1.12, 44.75], [0.92, 44.65], [0.92, 44.5], [0.7, 44.3], [0.7, 44.2], [0.42, 43.95], [0.05, 43.6]].forEach(([e, y], j, all) => j && loft(trim, ring(e, y), ring(all[j - 1][0], all[j - 1][1])));
      k.slab(trim, f, [[-1.2, 46.8], [-1.2, 44.4], [-0.95, 44.2], [-0.95, 43.9], [-0.6, 43.7], [0, 42.9], [0.6, 43.7], [0.95, 43.9], [0.95, 44.2], [1.2, 44.4], [1.2, 46.8]], 0, 0.08);
      // The terra cotta balcony
      const n = plain ? 6 : 12, arc = (w, d, y) => Array.from({ length: n + 1 }, (_, j) => { const a = PI - (j / n) * PI; return f.at(w * cos(a), y, d * Math.pow(sin(a), 0.7)); }), cup = [[1, 0.5, 46.55], [1.25, 0.72, 46.75], [1.42, 0.85, 47.1], [1.5, 0.95, 47.35], [1.62, 1.08, 47.4], [1.62, 1.08, 47.52], [1.52, 0.98, 47.58], [1.52, 0.98, 48.25], [1.72, 1.18, 48.35], [1.72, 1.18, 48.62], [1.55, 1, 48.66]].filter((_, j) => !plain || [0, 2, 4, 10].includes(j)).map((q) => arc(...q));
      for (let j = 0; j + 1 < cup.length; j++) for (let q = 0; q < n; q++) s.quad(j % 4 === 2 ? pale : terra, cup[j][q], cup[j][q + 1], cup[j + 1][q + 1], cup[j + 1][q]); const mid = f.at(0, 48.66, 0); for (let q = 0; q < n; q++) s.tri(terra, mid, cup.at(-1)[q], cup.at(-1)[q + 1]);
      boss(f, 0, 47.92, 0.98, 0.32, pale); for (const u of [-0.75, 0.75]) boss(f, u, 47.92, 0.84, 0.26, pale); for (const u of [-1.25, 1.25]) boss(f, u, 47.92, 0.55, 0.2, pale); for (let q = -4; q <= 4; q++) boss(f, q * 0.3, 47.05, 0.86 - abs(q) * 0.055, 0.13, pale);
      for (const u of [-1.95, 1.95]) carve(terra, f, u, 0, [[45.95, 0.2, 0.12], [46.3, 0.5, 0.3], [46.8, 0.42, 0.22], [47.6, 0.6, 0.35], [48.5, 0.7, 0.45]]);
      const [x, , z] = f.at(0, 0, 0.55); urn(x, -z, 48.66, 2.7, 0.36); k.turned(pale, x, -z, [[0.32, 50], [0.42, 50.2], [0.3, 50.45]], 10);
    });
    k.ledge(terra, plan, [[0, 48.25], [0.17, 48.38], [0.17, 48.62], [0.05, 48.75]]); k.lid(terra, grow(plan, 0.05), 48.75);
    // The belfry: eight sides, four of them open
    const a = 3.05, c = 1.85, oct = [[-c, -a], [c, -a], [a, -c], [a, c], [c, a], [-c, a], [-a, c], [-a, -c]].map(([x, n]) => [X + x, N + n]), low = 48.7, top = 56.5;
    const open = (f, w, y0, y1) => [{ u0: -w / 2, u1: w / 2, y0, y1, deep: 0.55, arch: true, rise: 0.45, open: false, side: deep, bow: (r, rise, t) => { const q = t * 2 - 1; return [q * r, rise * (abs(q) > 0.72 ? (1 - abs(q)) * 1.6 : 0.45 + 0.55 * Math.sqrt(max(0, 1 - (q / 0.72) ** 2)))]; } }], eye = (f) => { const r = 0.6, y = 55.35, d = 0, m = plain ? 8 : 24; const w = 1.15; for (let j = 0; j < m; j++) { const [g, h] = [j, j + 1].map((q) => (q * 2 * PI) / m), sq = (t) => { const l = 1 / max(abs(cos(t)), abs(sin(t))); return [w * l * cos(t), 0.98 * l * sin(t)]; }, pt = ([u, v], o = d) => f.at(u, y + v, o), ro = (t, o = d) => f.at(r * cos(t), y + r * sin(t), o); s.quad(terra, ro(g), ro(h), pt(sq(h)), pt(sq(g))); s.quad(deep, ro(h), ro(g), ro(g, -0.55), ro(h, -0.55)); } };
    const inner = sides(grow(oct, -0.55).reverse());
    for (const [f, i] of sides(oct).map((f, i) => [f, i])) {
      const w = f.long / 2;
      if (i % 2 === 0) {
        k.wall(terra, f, -w, w, low, 54.37, 0, open(f, 1.55, 48.95, 53.45)); k.pane(terra, f, -w, -1.15, 54.37, 56.33, 0); k.pane(terra, f, 1.15, w, 54.37, 56.33, 0); eye(f); k.pane(terra, f, -w, w, 56.33, top, 0);
        for (const u of [-0.98, 0.98]) carve(pale, f, u, 0, [[48.8, 0.2, 0.12], [53, 0.2, 0.12], [53.3, 0.3, 0.16], [53.6, 0.1, 0.05]]);
        k.hoop(pale, f, [0, 55.35], [[0.92, 0], [0.9, 0.16], [0.74, 0.2], [0.6, 0.08]], 24); for (let q = 0; q < 8; q++) boss(f, 0.8 * cos((q * PI) / 4 + PI / 8), 55.35 + 0.8 * sin((q * PI) / 4 + PI / 8), 0.17, 0.12);
        k.hoop(pale, f, [0, 52.95], [[1.02, 0.04], [1, 0.2], [0.86, 0.2], [0.84, 0.04]], 16, 0.08, 0.42); boss(f, 0, 53.75, 0.05, 0.28, pale); carve(pale, f, 0, 0, [[56.1, 0.3, 0.2], [56.5, 0.7, 0.4], [56.75, 0.2, 0.2]]);
        for (const u of [-1.52, 1.52]) { estipite(f, u, 48.75, 53.75, 0.56, 0.5, 0.05); estipite(f, u, 54.15, 56.35, 0.5, 0.36, 0.05); const [x, , z] = f.at(u, 0, 0.18); k.turned(pale, x, -z, [[0.16, 56.7], [0.12, 56.85], [0.26, 57.1], [0.2, 57.35], [0.01, 57.42]], 8); }
      } else {
        k.pane(terra, f, -w, w, low, top, 0);
        // A shield above, and a great urn on the corner below
        k.slab(pale, f, [[-0.45, 56], [-0.5, 55], [-0.35, 54.6], [0, 54.35], [0.35, 54.6], [0.5, 55], [0.45, 56], [0, 56.15]], 0, 0.16); boss(f, 0, 55.3, 0.16, 0.3); boss(f, 0, 53.2, 0, 0.4, pale); boss(f, 0, 52.7, 0.05, 0.3);
        const [x, , z] = f.at(0, 0, 0.66); k.square(terra, x, -z, [[0.42, 48.7], [0.42, 49.05], [0.32, 49.1]], 45); urn(x, -z, 49.05, 3.3, 0.62, terra, 14); k.turned(pale, x, -z, [[0.6, 50.95], [0.67, 51.1], [0.6, 51.25]], 14);
      }
      const g = inner.find((h) => hypot(h.mid[0] - f.mid[0], h.mid[1] - f.mid[1]) < 0.8), v = g.long / 2;
      if (i % 2 === 0) { k.wall(deep, g, -v, v, low, 54.37, 0, open(g, 1.55, 48.95, 53.45).map((h) => ({ ...h, deep: 0 }))); k.pane(deep, g, -v, -0.6, 54.37, top, 0); k.pane(deep, g, 0.6, v, 54.37, top, 0); k.pane(deep, g, -0.6, 0.6, 54.37, 54.75, 0); k.pane(deep, g, -0.6, 0.6, 55.95, top, 0); } else k.pane(deep, g, -v, v, low, top, 0);
    }
    for (const e of [-1, 1]) for (const t of [0, 1]) { const p = (q, y) => (t ? [X + 1.7 * q, y, -(N + 1.9 * e)] : [X + 1.9 * e, y, -(N + 1.7 * q)]); s.bar(steel, p(-1, 48.8), p(0.15, 53.4), 0.14); s.bar(steel, p(1, 48.8), p(-0.15, 53.4), 0.14); }
    k.lid(deep, grow(oct, -0.5), 54.2, true); k.ledge(terra, oct, [[0, 53.75], [0.3, 53.88], [0.3, 54.05], [0, 54.15]]); k.ledge(terra, oct, [[0, 56.3], [0.32, 56.45], [0.32, 56.62], [0.1, 56.72]]); k.lid(terra, grow(oct, 0.1), 56.72);
    // The dome of glazed tiles, its lantern and the flagpole
    const skin = (id, turns, steps, across) => { const long = steps.reduce((l, [r, y], i) => l + (i ? hypot(r - steps[i - 1][0], y - steps[i - 1][1]) : 0), 0); for (let q = 0; q < turns; q++) { let v = 0; for (let j = 0; j + 1 < steps.length; j++) { const [r, y] = steps[j], [e, z] = steps[j + 1], w = v + hypot(e - r, z - y) / long; for (let i = 0; i < across; i++) { const f = { at: (u, h) => { const g = ((q + u) / turns) * 2 * PI + PI / 4, t = h + 0.5 > (v + w) / 2 ? 1 : 0, R = t ? e : r; return [X + R * cos(g), t ? z : y, -(N + R * sin(g))]; } }, [l, o] = [i / across - 0.5, (i + 1) / across - 0.5]; const shifted = { at: (u, h) => f.at(u + 0.5, h) }; k.picture(id, shifted, [0, 0], 0, [[l, v - 0.5], [o, v - 0.5], [o, w - 0.5], [l, w - 0.5]], [1, 1]); } v = w; } } };
    skin(checks, 4, [[2.68, 56.72], [2.66, 57.66]], plain ? 3 : 8); k.turned(pale, X, N, [[2.66, 57.6], [2.86, 57.7], [2.86, 57.86], [2.62, 57.98]], 48);
    skin(quarter, 4, [[2.62, 57.95], [2.64, 58.3], [2.58, 58.65], [2.46, 59], [2.27, 59.33], [2.03, 59.64], [1.72, 59.94], [1.36, 60.2], [1, 60.4]], plain ? 3 : 8);
    k.turned(pale, X, N, [[1.05, 60.36], [1, 60.48], [0.86, 60.52]], 24); skin(diamonds, 2, [[0.84, 60.5], [0.84, 61.02]], 12); k.turned(terra, X, N, [[0.84, 61], [1.04, 61.1], [1.04, 61.42], [0.8, 61.5], [0.2, 61.6]], 24);
    k.turned(white, X, N, [[0.1, 61.5], [0.05, 70.6]], 8); k.turned(white, X, N, [[0.05, 70.6], [0.13, 70.75], [0.01, 70.9]], 8);
  }

  k.lower(foot); k.turn(TURN);
  for (const [m, list] of s.sets) if (!list.every(Number.isFinite)) throw new Error(`Broken corners in ${m}`);
  return k.save();
}

// ---- Onto the map ----
await putModel(folder, draw, {
  script: "san-francisco-mission-high.mjs", used: "Shape of Mission High School", id: "mission-high-school", name: "Mission High School", building: "r3493117", at: [lat, lon], by,
  notes: "Walls, roofs and heights were measured in the 2023 USGS laser scan. Windows, carved terra cotta, tiles and colors were read by eye from openly licensed photos. Windows on the Church and Dolores Street sides, on the west hall and in the courts are estimates, and so is the look of the small west tower. Built by site/scripts/art/san-francisco-mission-high.mjs. See SOURCES.md.",
});
