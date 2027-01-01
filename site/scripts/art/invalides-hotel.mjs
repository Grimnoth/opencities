// The Hôtel des Invalides in Paris, drawn in code: Libéral Bruant's courts around the arcaded Cour d'honneur, the lower infirmary and barrack courts, and the soldiers' church of Saint-Louis.
// Every wing, its eaves and its ridge are measured from IGN's LiDAR HD (0.5 m grid), and compared with IGN's aerial photo. The scan shows a cover over a building site on the northeast wing, so that roof repeats its neighbor.
// Fronts are drawn from openly licensed photos on Wikimedia Commons. The fronts on the smaller courts are estimated, and sculpture is simplified.
// Run with: node site/scripts/art/invalides-hotel.mjs places/fr/paris
// Or save them as files: node site/scripts/art/invalides-hotel.mjs --save hotel.glb church.glb
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, lift, masonry } from "./masonry.mjs";

const { PI, cos, sin, abs, max, min, round, sqrt } = Math;
/** The same middle, axes and zero as invalides.mjs: the middle of the dome, x toward the east along its front, y toward the north. */
const AT = [48.855025, 2.312542], TURN = -4.35, FOOT = -1.5;

const WALL = "ashlar #d3c4a2", STONE = "stone #dccfb0", SHADE = "stone #b9ab8b", BACK = "stone #a3967a", SLATE = "slate #4c535b", LEAD = "lead #878e92", GLASS = "metal #37444a", LIT = "lamp #4b5a5c", FRAME = "paint #d9d5c8", DARK = "metal #22272b", BRICK = "brick #a8806a", BRONZE = "copper #3d4a40", DOOR = "paint #3f4a5c", DIAL = "lamp #e9e6d6", GOLD = "gold #d9a838";

/** A front from its middle, looking from outside. `out` is n, s, e or w. */
const front = (way, x, y) => { const [a, b] = { n: [0, 1], s: [0, -1], e: [1, 0], w: [-1, 0] }[way]; return { way, at: (u, h, d = 0) => [x - b * u + a * d, h, -(y + a * u + b * d)] }; };
/** Heights of the two kinds of wings: the edge of the roof, its bend, and the ridge. */
const HIGH = { wall: 15.4, eave: 15.8, bend: null, ridge: 23.9, bay: 4.4 }, WEST = { wall: 7.2, eave: 7.4, bend: [0.9, 8.6], ridge: 11.1, bay: 3.7 }, EAST = { ...WEST, bend: [0.9, 8.3], ridge: 10.1 }, TALL = { ...WEST, bend: [0.9, 9.1], ridge: 12.6 };
const wing = (kind, x0, x1, y0, y1, hips = "", o = {}) => ({ kind, x0, x1, y0, y1, hips, ...o });
const both = (list) => list.flatMap((w) => [w, { ...w, x0: -w.x1, x1: -w.x0, hips: w.hips.replace(/[ew]/g, (c) => (c === "e" ? "w" : "e")) }]);

// Wings that end inside another one stop at its ridge, so that their roofs meet in a valley.
const WINGS = [
  wing(HIGH, -92, 92, 213.5, 227.7), wing(HIGH, -92, 92, 97.3, 111.6),
  ...both([
    wing(HIGH, -97.3, -83, 100, 224), wing(HIGH, -45.6, -31.6, 50, 220.6), wing(HIGH, -90.2, -38.6, 156, 170),
    wing(HIGH, -101, -83, 213, 232.7, "nsew", { top: 24.1, flat: 7.6 }), wing(HIGH, -101, -83, 93, 112, "nsew", { top: 24.1, flat: 7.6 }), wing(HIGH, -50, -31, 42.4, 60.6, "nsew", { top: 24.1, flat: 7.6 }),
    wing(HIGH, -42, -21.4, 89.4, 104.4, "se", { top: 23.8 }), wing(HIGH, -36, -26.6, 100, 116.7, "n", { top: 20 }), wing(HIGH, -36, -26.6, 207.5, 222, "s", { top: 20 }),
  ]),
  // The lower courts in the southwest, the southeast and along the outer sides.
  wing(WEST, -139, -39.2, -23.2, -11.3, "ew"), wing(WEST, -139, -126.8, -23.2, 103.6, "ns"), wing(WEST, -99, -87, -17, 98), wing(WEST, -50.2, -39.2, -23.2, 43.4, "ns"), wing(TALL, -88, -39.2, 31, 43.8, "e"), wing(WEST, -133, -88, 31, 43.8), wing(WEST, -139, -99, 92.8, 103.6, "w"),
  wing(EAST, 40, 135.4, -23.2, -13, "ew"), wing(EAST, 125, 135.4, -23.2, 103.6, "ns"), wing(EAST, 40, 53.6, -23.2, 48, "s"), wing(EAST, 85, 95.2, -18, 55), wing(EAST, 82.4, 92, 54, 98), wing(EAST, 46, 130, 13.8, 23.6), wing(EAST, 45, 88, 47.2, 60.4), wing(EAST, 88, 130, 50.2, 60.4), wing(EAST, 95, 135.4, 93, 103.6, "e"),
];
const COURT = { x0: -31.9, x1: 31.9, y0: 111, y1: 214 };

/** `far` is for the light shape that loads with the city: the same roofs, walls and openings, without small ornament. */
function kit(far = false) {
  const k = masonry(), s = k.s, { quad } = s;
  let turn = 7; const chance = () => (turn = (turn * 16807) % 2147483647) / 2147483647;
  const lump = (m, f, u, y, d, r, h = r, out = r * 0.8) => { const n = 6, ring = (q, o) => Array.from({ length: n }, (_, i) => f.at(u + q * r * cos((i / n) * 2 * PI), y + q * h * sin((i / n) * 2 * PI), d + o)), a = ring(1, 0), b = ring(0.7, out * 0.7), c = f.at(u, y, d + out); for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(m, a[i], a[j], b[j], b[i]); s.tri(m, b[i], b[j], c); } };
  const oval = (u, y, a, b, n = 12) => Array.from({ length: n }, (_, i) => [u + a * cos((i / n) * 2 * PI), y + b * sin((i / n) * 2 * PI)]);
  const glass = (f) => (h, e) => { const r = (h.u1 - h.u0) / 2, c = (h.u0 + h.u1) / 2, rise = h.rise ?? r, top = h.arch ? h.y1 - rise : h.y1, m = chance() < 0.14 ? LIT : GLASS; k.pane(m, f, h.u0, h.u1, h.y0, top, e); if (h.arch) k.slab(m, f, Array.from({ length: 9 }, (_, i) => [c + r * cos((i / 8) * PI), top + rise * sin((i / 8) * PI)]), e - 0.04, e); k.pane(FRAME, f, c - 0.05, c + 0.05, h.y0, top, e + 0.04); for (const t of [0.36, 0.7]) { const y = h.y0 + (top - h.y0) * t; k.pane(FRAME, f, h.u0, h.u1, y - 0.035, y + 0.035, e + 0.04); } };
  const hole = (f, u, w, y0, y1, o = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.3, side: SHADE, fill: glass(f), ...o });
  const rail = (f, u0, u1, y, d) => { k.block(STONE, f, u0, u1, y, y + 0.14, d - 0.25, d); k.block(STONE, f, u0, u1, y + 0.82, y + 1, d - 0.28, d + 0.03); k.row(STONE, f, u0, u1, 0.4, 0.17, y + 0.14, y + 0.82, d - 0.2, d - 0.05); };
  const column = (m, x, y, r, y0, y1) => { k.square(m, x, y, [[r * 1.4, y0], [r * 1.4, y0 + r * 0.5]]); k.turned(m, x, y, [[r * 1.25, y0 + r * 0.5], [r, y0 + r], [r * 0.88, y1 - r * 1.6], [r * 1.25, y1 - r * 0.45]], 10); k.square(m, x, y, [[r * 0.9, y1 - r * 0.45], [r * 1.4, y1 - r * 0.45], [r * 1.4, y1]]); };
  /** A slope that both sides of the map can see. */
  const slope = (m, a, b, c, d) => { quad(m, a, b, c, d); quad(m, d, c, b, a); };
  if (far) { const none = () => {}; k.row = k.mould = k.hoop = none; return { k, s, quad, lump: none, oval, hole: (f, u, w, y0, y1) => ({ u, w, y0, y1 }), rail: none, column, slope, far }; }
  return { k, s, quad, lump, oval, glass, hole, rail, column, slope, chance };
}

export function hotel(light = false) {
  const { k, s, quad, lump, oval, hole, rail, column, slope, far } = kit(light);
  if (far) { const { wall } = k; k.wall = (m, f, u0, u1, y0, y1, d, holes = []) => { wall(m, f, u0, u1, y0, y1, d); for (const h of holes) if (h.fill || h.arch || h.w) k.pane(GLASS, f, h.u0 ?? h.u - h.w / 2, h.u1 ?? h.u + h.w / 2, h.y0, h.y1 - (h.arch ? 0.4 : 0), d + 0.08); }; }
  const holds = (w, x, y) => x > w.x0 + 0.01 && x < w.x1 - 0.01 && y > w.y0 + 0.01 && y < w.y1 - 0.01;
  const inCourt = (x, y) => x > COURT.x0 && x < COURT.x1 && y > COURT.y0 && y < COURT.y1;

  /** A roof with hips at the sides named in `hips`. The other two ends are hidden inside their neighbors. */
  const roof = ({ kind, x0, x1, y0, y1, hips, top = kind.ridge, flat }) => {
    const long = x1 - x0 > y1 - y0, half = min(x1 - x0, y1 - y0) / 2, square = hips.length === 4, o = 0.35;
    const ring = (d, z) => { const e = (c) => (square || (long ? "ns" : "ew").includes(c) || hips.includes(c) ? d : 0); return lift(box(x0 + e("w"), x1 - e("e"), y0 + e("s"), y1 - e("n")), z); };
    s.skin(SLATE, [ring(-o, kind.eave), ...(kind.bend ? [ring(...kind.bend)] : []), ring((flat ?? half) - 0.02, top)], { cap: true });
    if (!flat) { const z = top + 0.04, [a, b] = long ? [[x0 + (hips.includes("w") ? half : 0), (y0 + y1) / 2], [x1 - (hips.includes("e") ? half : 0), (y0 + y1) / 2]] : [[(x0 + x1) / 2, y0 + (hips.includes("s") ? half : 0)], [(x0 + x1) / 2, y1 - (hips.includes("n") ? half : 0)]]; const p = long ? [0, 0.22] : [0.22, 0]; slope(LEAD, [a[0] - p[0], z, -(a[1] - p[1])], [b[0] - p[0], z, -(b[1] - p[1])], [b[0] + p[0], z, -(b[1] + p[1])], [a[0] + p[0], z, -(a[1] + p[1])]); }
    else k.ledge(LEAD, box(x0 + flat, x1 - flat, y0 + flat, y1 - flat), [[0.2, top - 0.2], [0.25, top + 0.15], [-0.2, top + 0.2]]);
  };

  /** A stone dormer with a round window, crowned with armor. */
  const trophy = (f, u, big = 1) => { const y = 15.7, d = 0.05; if (far) return k.block(STONE, f, u - 0.95 * big, u + 0.95 * big, y, y + 2.3 * big, -1.9 * big, d); k.block(STONE, f, u - 0.95 * big, u + 0.95 * big, y, y + 2 * big, -1.9 * big, d); k.block(STONE, f, u - 1.15 * big, u + 1.15 * big, y, y + 0.3, -0.5, d + 0.15); k.hoop(STONE, f, [u, y + 1.15 * big], [[0.85 * big, d], [0.8 * big, d + 0.18], [0.5 * big, d + 0.14], [0.5 * big, d]], 12); k.slab(DARK, f, oval(u, y + 1.15 * big, 0.5 * big, 0.5 * big, 10), d - 0.1, d + 0.03); lump(STONE, f, u, y + 2.35 * big, -0.3, 0.55 * big, 0.6 * big, 0.5); for (const e of [-1, 1]) { lump(STONE, f, u + e * 0.8 * big, y + 2 * big, -0.2, 0.4 * big, 0.5 * big, 0.35); lump(STONE, f, u + e * 1.1 * big, y + 0.9 * big, -0.1, 0.25 * big, 0.6 * big, 0.25); } };
  const dormer = (f, u, y, w, h, deep) => { if (far) return; k.block(SLATE, f, u - w / 2, u + w / 2, y, y + h, -deep, -0.45); k.pane(FRAME, f, u - w / 2 + 0.1, u + w / 2 - 0.1, y + 0.1, y + h - 0.12, -0.43); k.pane(GLASS, f, u - w / 2 + 0.2, u + w / 2 - 0.2, y + 0.2, y + h - 0.22, -0.41); k.block(LEAD, f, u - w / 2 - 0.12, u + w / 2 + 0.12, y + h, y + h + 0.12, -deep, -0.3); };

  /** The two arcades of the great court, with a gallery behind them. */
  const arcade = (f, u0, u1, n, { wide = 2.35, d = 0, back = 3.7, open = false, crowns = true } = {}) => {
    const step = (u1 - u0) / n, at = Array.from({ length: n }, (_, i) => u0 + step * (i + 0.5));
    for (const [y0, y1, low, high] of [[FOOT, 7.2, 0.35, 5.7], [7.2, HIGH.wall, 7.75, 13]]) {
      k.wall(WALL, f, u0, u1, y0, y1, d, at.map((u) => ({ u0: u - wide / 2, u1: u + wide / 2, y0: low, y1: high, arch: true, deep: 0.75, side: STONE, open: false })));
      if (!(open && y0 < 0)) k.pane(BACK, f, u0, u1, low - 0.2, y1, d - back);
      quad(SHADE, f.at(u0, low, d - back), f.at(u0, low, d - 0.7), f.at(u1, low, d - 0.7), f.at(u1, low, d - back)); quad(SHADE, f.at(u0, low, d - 0.7), f.at(u0, low, d - back), f.at(u1, low, d - back), f.at(u1, low, d - 0.7)); quad(BACK, f.at(u0, high + 0.4, d - 0.7), f.at(u0, high + 0.4, d - back), f.at(u1, high + 0.4, d - back), f.at(u1, high + 0.4, d - 0.7));
      for (const u of [u0 + 0.02, u1 - 0.02]) slope(BACK, f.at(u, low, d - 0.75), f.at(u, low, d - back), f.at(u, y1, d - back), f.at(u, y1, d - 0.75));
      for (const u of at) { const r = wide / 2; k.hoop(STONE, f, [u, high - r], [[r + 0.32, d], [r + 0.3, d + 0.1], [r, d + 0.1], [r, d]], 12, 0, 0.5); if (!far) for (const e of [-1, 1]) k.block(STONE, f, u + e * (r + (step - wide) / 4) - (step - wide) / 4, u + e * (r + (step - wide) / 4) + (step - wide) / 4, high - r - 0.3, high - r, d, d + 0.14); if (y0 > 0) rail(f, u - r, u + r, low, d - 0.15); }
    }
    k.mould(STONE, f, u0, u1, [[d, 6.7], [d + 0.15, 6.8], [d + 0.4, 7.05], [d + 0.4, 7.25], [d, 7.35]]); k.mould(STONE, f, u0, u1, [[d, 14.1], [d + 0.12, 14.2], [d + 0.15, 14.8], [d + 0.55, 15.1], [d + 0.6, 15.45], [d, 15.8]]); k.row(SHADE, f, u0, u1, 0.7, 0.3, 14.8, 15.08, d + 0.1, d + 0.42);
    if (crowns) for (const u of at) trophy(f, u);
  };

  /** Four rows of windows on the high fronts, and two on the low ones. */
  const windows = (w, f, u0, u1, show) => {
    const high = w.kind === HIGH, n = max(1, round((u1 - u0) / w.kind.bay)), step = (u1 - u0) / n, at = Array.from({ length: n }, (_, i) => u0 + step * (i + 0.5)), wall = w.kind.wall, room = step > 2;
    const rows = high ? [[1, 3.8, 1.45, true], [5.1, 7.9, 1.35], [9, 11.3, 1.35], [12.5, 14.1, 1.3]] : [[0.9, 3.2, 1.25], [4.4, 6.3, 1.2]];
    k.wall(WALL, f, u0, u1, FOOT, wall, 0, room ? at.flatMap((u) => rows.map(([a, b, wide, arch]) => hole(f, u, wide, a, b, arch ? { arch: true, rise: 0.4 } : {}))) : []);
    if (high) { if (!far) for (const y of [4.3, 11.7]) k.block(STONE, f, u0, u1, y, y + 0.3, 0, 0.14); k.mould(STONE, f, u0, u1, [[0, 14.5], [0.12, 14.6], [0.15, 14.9], [0.5, 15.15], [0.55, 15.5], [0, 15.8]]); } else k.mould(STONE, f, u0, u1, [[0, 6.6], [0.3, 6.85], [0.35, 7.3], [0, 7.4]]);
    if (!far) k.block(STONE, f, u0, u1, FOOT, 0.6, 0, 0.12);
    if (room) at.forEach((u, i) => { if (high) { if (show === "trophies" ? i % 2 === 0 : i % 2 === 0 && u > u0 + 1.6 && u < u1 - 1.6) (show === "trophies" ? trophy(f, u) : dormer(f, u, 16.3, 1.35, 1.8, 2.2)); if (!far) for (const [a, b, wide] of rows.slice(1, 3)) k.block(STONE, f, u - wide / 2 - 0.2, u + wide / 2 + 0.2, b, b + 0.28, 0, 0.1); } else if (i % 2 === 0) dormer(f, u, 7.75, 1.05, 1.15, 1.9); });
  };

  for (const [i, w] of WINGS.entries()) {
    roof(w);
    for (const way of ["n", "s", "e", "w"]) {
      const flat = way === "n" || way === "s", [a, b] = flat ? [w.x0, w.x1] : [w.y0, w.y1], line = { n: w.y1, s: w.y0, e: w.x1, w: w.x0 }[way], out = way === "n" || way === "e" ? 0.3 : -0.3;
      // Only the stretches that no other wing of this height hides.
      const others = WINGS.filter((_, j) => j !== i).filter((q) => q.kind.wall >= w.kind.wall), spot = (t) => (flat ? [t, line + out] : [line + out, t]), cuts = [...new Set([a, b, ...others.flatMap((q) => (flat ? [q.x0, q.x1] : [q.y0, q.y1]))])].filter((t) => t >= a && t <= b).sort((p, q) => p - q), runs = [];
      for (let j = 0; j + 1 < cuts.length; j++) { const [p, q] = [cuts[j], cuts[j + 1]], c = spot((p + q) / 2); if (q - p < 0.3 || others.some((o) => holds(o, ...c))) continue; if (runs.length && abs(runs.at(-1)[1] - p) < 1e-6) runs.at(-1)[1] = q; else runs.push([p, q]); }
      for (let [p, q] of runs) {
        // The middles of the great court's sides, and the middle of the north front, are drawn on their own.
        const court = inCourt(...spot((p + q) / 2)) && w.kind === HIGH, gaps = w.kind !== HIGH ? [] : court ? (flat ? [[-8.6, 8.6]] : [[155.6, 170.4]]) : way === "n" && line > 227 && line < 228 ? [[-14.2, 14.2]] : [];
        for (const [g0, g1] of gaps.length && gaps[0][0] > p && gaps[0][1] < q ? [[p, gaps[0][0]], [gaps[0][1], q]] : [[p, q]]) {
          const c = (g0 + g1) / 2, h = (g1 - g0) / 2, f = flat ? front(way, c, line) : front(way, line, c);
          if (court) { if (h > 1.4) arcade(f, -h, h, max(1, round((2 * h) / 3.5)), { crowns: h > 5, wide: h < 5 ? min(2.3, h * 1.2) : 2.35, back: h < 5 ? 2 : 3.7 }); else k.pane(WALL, f, -h, h, FOOT, HIGH.wall, 0); if (h < 5 && h > 2.8) trophy(f, 0, 1.3); }
          else windows(w, f, -h, h, way === "n" && line > 226 ? "trophies" : "");
        }
      }
    }
  }

  // ---- The middle of each side of the great court: three wider arches under a pediment.
  const gable = (f, half, y, high, deep) => { k.slab(STONE, f, [[-half, y], [half, y], [0, y + high]], -0.4, 0.05); for (const e of [-1, 1]) { const a = f.at(e * (half + 0.5), y, 0.5), b = f.at(0, y + high + 0.45, 0.5), c = f.at(0, y + high + 0.45, -deep), d = f.at(e * (half + 0.5), y, -deep); slope(SLATE, a, b, c, d); const t = (p, q) => f.at(p, q, 0.55), lo = (p, q) => f.at(p, q, 0.05); slope(STONE, t(e * (half + 0.55), y + 0.02), t(0, y + high + 0.5), t(0, y + high - 0.05), t(e * (half - 0.6), y + 0.02)); slope(SHADE, t(e * (half - 0.6), y + 0.02), t(0, y + high - 0.05), lo(0, y + high - 0.05), lo(e * (half - 0.6), y + 0.02)); } };
  const medal = (f, y) => { k.hoop(STONE, f, [0, y], [[1.05, 0.05], [1, 0.25], [0.72, 0.2], [0.72, 0.05]], 16); for (const e of [-1, 1]) { lump(STONE, f, e * 2, y - 0.3, 0.05, 0.8, 0.55, 0.3); lump(STONE, f, e * 3.6, y - 0.75, 0.05, 0.8, 0.35, 0.25); } };
  const cheeks = (f, half, d) => { for (const e of [-1, 1]) { const a = e * half, q = [f.at(a, FOOT, d), f.at(a, FOOT, 0), f.at(a, HIGH.wall, 0), f.at(a, HIGH.wall, d)]; slope(WALL, ...q); } };
  for (const [way, x, y, h] of [["n", 0, 114.3, 8.6], ["s", 0, 211.9, 8.6], ["e", -30.3, 163, 7.4], ["w", 30.3, 163, 7.4]]) {
    const f = front(way, x, y), church = way === "n", deep = way === "n" ? 2.7 : way === "s" ? 1.6 : 1.3; cheeks(f, h, -deep);
    if (!church) { arcade(f, -h, h, 3, { wide: 3, crowns: false, back: 4, open: way === "s" }); for (const u of [-h + 0.4, -h / 3, h / 3, h - 0.4]) k.block(STONE, f, u - 0.45, u + 0.45, 0, 14.1, 0, 0.16); gable(f, h, 15.75, 3.9, 9); medal(f, 17.2); k.slab(DARK, f, oval(0, 17.2, 0.72, 0.72), 0, 0.1); continue; }
    // The door of the soldiers' church, with two orders of paired columns, Napoleon's statue and the clock.
    const door = (u, w, a, b) => ({ u0: u - w / 2, u1: u + w / 2, y0: a, y1: b, deep: 0.8, side: SHADE, fill: (q, e) => k.pane(DOOR, f, q.u0, q.u1, q.y0, q.y1, e) });
    k.wall(WALL, f, -h, h, FOOT, 7.2, -1, [door(-5, 1.6, 0.6, 3.6), door(0, 2.8, 0.6, 5.6), door(5, 1.6, 0.6, 3.6)]);
    k.wall(WALL, f, -h, h, 7.2, HIGH.wall, -1, [hole(f, -5, 1.5, 8, 10.6), { u0: -1.35, u1: 1.35, y0: 7.9, y1: 13, arch: true, deep: 1.6, side: SHADE, fill: (q, e) => k.pane(BACK, f, q.u0, q.u1, q.y0, q.y1, e) }, hole(f, 5, 1.5, 8, 10.6)]);
    for (const e of [-5, 5]) { k.hoop(STONE, f, [e, 12.2], [[0.85, -1], [0.85, -0.85], [0.55, -0.85], [0.55, -1]], 14); k.slab(GLASS, f, oval(e, 12.2, 0.56, 0.56), -1.05, -0.95); }
    for (const u of [-8, -6.9, -3.1, -2, 2, 3.1, 6.9, 8]) { const [cx, , cz] = f.at(u, 0, -0.35); column(STONE, cx, -cz, 0.36, 0.6, 6.5); column(STONE, cx, -cz, 0.33, 7.9, 13.9); }
    for (const [a, b] of [[6.5, 7.4], [13.9, 15.75]]) { k.block(STONE, f, -h, h, a, b - 0.35, -1, 0.05); k.block(STONE, f, -h - 0.2, h + 0.2, b - 0.35, b, -1, 0.4); quad(SHADE, f.at(-h, a, -1), f.at(h, a, -1), f.at(h, a, 0.05), f.at(-h, a, 0.05)); }
    for (const [a, b] of [[-8.4, -2.9], [2.9, 8.4]]) rail(f, a, b, 7.4, 0); { const [cx, , cz] = f.at(0, 0, -1.7); k.turned(BRONZE, cx, -cz, [[0.55, 7.9], [0.55, 8.4], [0.4, 8.5], [0.62, 9.1], [0.5, 10.2], [0.62, 11.1], [0.2, 11.4], [0.25, 11.75], [0.55, 11.95], [0, 12.25]], 10); }
    for (let i = 0; i < 4; i++) k.block(STONE, f, -9.5, 9.5, i * 0.15, (i + 1) * 0.15, -1.2, 2 - i * 0.4);
    gable(f, h, 15.75, 4, 9.6); medal(f, 17.4); k.slab(DIAL, f, oval(0, 17.4, 0.72, 0.72, 16), 0, 0.12); k.block(DARK, f, -0.05, 0.05, 17.4, 17.95, 0.12, 0.15); k.block(DARK, f, -0.03, 0.4, 17.36, 17.44, 0.12, 0.15);
  }

  // ---- The middle of the north front: a giant arch in front of a round roof, with Louis XIV on horseback.
  {
    const f = front("n", 0, 233), Y = 14.4, R = 9.6, r = 7.4, half = (q, n = 24) => Array.from({ length: n + 1 }, (_, i) => [q * cos((i / n) * PI), Y + q * sin((i / n) * PI)]);
    for (const e of [-1, 1]) { k.pane(WALL, f, e > 0 ? r : -R - 1.2, e > 0 ? R + 1.2 : -r, FOOT, Y, 0); slope(STONE, f.at(e * r, FOOT, 0), f.at(e * r, FOOT, -1.3), f.at(e * r, Y, -1.3), f.at(e * r, Y, 0)); }
    k.hoop(STONE, f, [0, Y], [[R, -12], [R, 0.3], [R - 0.5, 0.45], [R - 0.9, 0.15], [r + 0.3, 0.1], [r, 0], [r, -1.3]], 32, 0, 0.5);
    for (let i = 0; i < 17; i++) { const a = ((i + 0.5) / 17) * PI; lump(SHADE, f, 8.1 * cos(a), Y + 8.1 * sin(a), 0.1, 0.42, 0.42, 0.25); }
    if (far) { const p = half(R + 0.15, 10); for (let i = 0; i < 10; i++) quad(LEAD, f.at(...p[i], 0.2), f.at(...p[i], -12.5), f.at(...p[i + 1], -12.5), f.at(...p[i + 1], 0.2)); k.slab(STONE, f, [...half(R, 10)], -0.6, 0.1); }
    k.hoop(LEAD, f, [0, Y], [[R + 0.15, -12.5], [R + 0.15, 0.2], [R - 0.2, 0.32]], 32, 0, 0.5);
    k.wall(WALL, f, -r, r, FOOT, Y, -1.3, [{ u0: -1.9, u1: 1.9, y0: 0, y1: 5.6, arch: true, deep: 0.8, side: STONE, open: true }, ...[-4.9, 4.9].map((u) => hole(f, u, 1.9, 1.4, 4.8, { arch: true })), ...[-4.6, 0, 4.6].map((u) => hole(f, u, 2, 8.1, 12.4, { arch: true, rise: 0.4 }))]);
    k.slab(WALL, f, half(r), -1.7, -1.3); k.block(STONE, f, -r, r, 6.4, 6.9, -1.3, -0.8); k.block(STONE, f, -r, r, 13.3, 14.4, -1.3, -0.6);
    for (const u of [-6.9, -2.4, 2.4, 6.9]) k.block(STONE, f, u - 0.42, u + 0.42, 6.9, 13.3, -1.3, -1.05);
    // The king, his horse, and two figures at his feet.
    lump(STONE, f, 0, 16.7, -1.3, 1.7, 0.85, 0.9); lump(STONE, f, 1.5, 17.7, -1.3, 0.55, 0.9, 0.7); lump(STONE, f, 2, 18.3, -1.2, 0.6, 0.35, 0.6); for (const u of [-1.2, -0.7, 0.9, 1.6]) k.block(STONE, f, u - 0.14, u + 0.14, 14.6, 16.4, -1.3, -0.8); lump(STONE, f, -0.1, 18.1, -1.2, 0.55, 1, 0.8); lump(STONE, f, -0.1, 19.4, -1.1, 0.33, 0.4, 0.5); for (const e of [-1, 1]) lump(STONE, f, e * 4, 15.6, -1.3, 1, 1.2, 0.7);
    for (const e of [-1, 1]) {
      // The front curves back to the long wings on both sides.
      const arc = Array.from({ length: 6 }, (_, i) => { const a = (i / 5) * (PI / 2); return [e * (R + 1.2 + 3.6 * (1 - cos(a))), 233 - 5.3 * sin(a)]; });
      arc.slice(1).forEach((q, i) => { const p = arc[i], [a, b] = e > 0 ? [q, p] : [p, q], v = (z) => [[b[0], z, -b[1]], [a[0], z, -a[1]]], [b0, a0] = v(FOOT), [b1, a1] = v(HIGH.eave); quad(WALL, a0, b0, b1, a1); });
      slope(SLATE, [e * (R - 0.4), 16, -232.6], [e * 14.6, 16, -227.4], [e * 14.6, 23.9, -220.6], [e * (R - 2.5), 21.6, -224]); const [x] = arc[0]; k.block(STONE, f, e > 0 ? x - 1.2 : x, e > 0 ? x : x + 1.2, 14.4, 16, -1.5, 0.3); lump(STONE, f, e * (R + 0.5), 16.7, -0.6, 0.9, 1, 0.8);
    }
    // The passage into the great court.
    for (const e of [-1, 1]) { const x = e * 2, q = [[x, 0, -231], [x, 0, -208], [x, 5.7, -208], [x, 5.7, -231]]; slope(BACK, ...q); } slope(BACK, [-2, 5.7, -231], [2, 5.7, -231], [2, 5.7, -208], [-2, 5.7, -208]);
    for (const [a, b] of [[-8.6, -2], [2, 8.6]]) k.pane(BACK, front("s", 0, 211.9), a, b, 0, 7.2, -4);
    k.block(DARK, f, -0.06, 0.06, Y + R, Y + R + 6, -5, -4.88);
  }

  // ---- Chimneys, where the aerial photo shows them.
  for (const [x, y] of [[-76, 222.8], [-68.5, 222.8], [-61.5, 222.8], [-53.5, 222.8], [-46.5, 222.8], [-21, 222.8], [20, 222.8], [45, 222.8], [52, 222.8], [60, 222.8], [67, 222.8], [74, 222.8]]) { const b = box(x - 1.1, x + 1.1, y - 0.65, y + 0.65); s.skin(BRICK, [lift(b, 19), lift(b, 25.6)]); k.ledge(STONE, b, [[0, 25.2], [0.2, 25.3], [0.2, 25.7], [0, 25.8]]); }
  for (const e of [-1, 1]) for (const y of [215.2, 111, 98]) for (const x of [87, 94]) { const b = box(e * x - 1, e * x + 1, y - 0.5, y + 0.5); s.skin(BRICK, [lift(b, 17), lift(b, 25.2)]); }
  // Carved gables on the north side of the two corner pavilions.
  for (const e of [-1, 1]) { const f = front("n", e * 92, 232.7); k.slab(STONE, f, [[-3.4, 15.8], [3.4, 15.8], [2.6, 18.2], [0, 20.4], [-2.6, 18.2]], -2.5, 0.1); k.block(GLASS, f, -0.6, 0.6, 16.2, 17.8, 0, 0.13); for (const [u, y, q] of [[-1.7, 17.4, 0.8], [1.7, 17.4, 0.8], [0, 19, 1], [-2.9, 16.5, 0.6], [2.9, 16.5, 0.6]]) lump(STONE, f, u, y, 0.1, q, q, 0.4); }

  k.turn(TURN);
  return k.save();
}

/** The soldiers' church, between the great court and the dome. */
export function church() {
  const { k, s, hole, slope } = kit(), X = 8.5, OUT = 13.6, S0 = 41, N0 = 103.4, LOW = 14.6, WALLTOP = 26, EDGE = 26.6;
  const bays = Array.from({ length: 9 }, (_, i) => 45.6 + i * 6);
  for (const e of [-1, 1]) {
    const way = e > 0 ? "e" : "w", mid = (S0 + 97) / 2, low = front(way, e * OUT, mid), high = front(way, e * X, (S0 + N0) / 2), u = (y, f) => (e > 0 ? 1 : -1) * (y - f);
    k.wall(WALL, low, -(97 - S0) / 2, (97 - S0) / 2, FOOT, LOW, 0, bays.filter((y) => y < 96).flatMap((y) => [hole(low, u(y, mid), 2, 2, 5.4, { arch: true, rise: 0.4 }), hole(low, u(y, mid), 2, 8, 12.4, { arch: true })]));
    k.mould(STONE, low, -(97 - S0) / 2, (97 - S0) / 2, [[0, 13.8], [0.4, 14.2], [0.45, 14.7], [0, 14.9]]); k.block(STONE, low, -(97 - S0) / 2, (97 - S0) / 2, 6.6, 6.95, 0, 0.18);
    k.wall(WALL, high, -(N0 - S0) / 2, (N0 - S0) / 2, LOW, WALLTOP, 0, bays.map((y) => hole(high, u(y, (S0 + N0) / 2), 2.6, 18, 24.2, { arch: true }))); k.mould(STONE, high, -(N0 - S0) / 2, (N0 - S0) / 2, [[0, 25], [0.15, 25.2], [0.6, 25.8], [0.65, 26.4], [0, 26.7]]);
    slope(LEAD, [e * X, 16.2, -S0], [e * X, 16.2, -97], [e * OUT, LOW + 0.2, -97], [e * OUT, LOW + 0.2, -S0]);
    // Buttresses that rise from the aisle to the nave.
    for (const y of [42.6, ...bays.map((q) => q + 3)]) if (y < 97) { const f = { at: (a, h, d) => [e * (X + a), h, -(y + e * -d)] }; k.slab(STONE, f, [[0, 15], [OUT - X + 0.3, 14.5], [OUT - X + 0.3, 17.2], [3.2, 18], [0.8, 20.6], [0, 23]], -0.45, 0.45); }
    // Round chapels at the southern corners, with lead domes, and the stair turrets.
    k.turned(WALL, e * 12.6, 37.8, [[4.8, FOOT], [4.8, 9.2]], 28); k.turned(STONE, e * 12.6, 37.8, [[4.8, 9], [5.15, 9.3], [5.15, 9.7], [4.7, 9.8]], 28); k.turned(LEAD, e * 12.6, 37.8, [[4.7, 9.8], [4.4, 11.8], [3.4, 13.7], [2, 14.8], [0.4, 15.3], [0.3, 15.9], [0, 16.1]], 28);
    k.turned(WALL, e * 6.7, 38, [[1.6, 24], [1.6, 28.6]], 14); k.turned(STONE, e * 6.7, 38, [[1.6, 28.4], [1.95, 28.6], [1.95, 29], [1.5, 29.1]], 14); k.turned(LEAD, e * 6.7, 38, [[1.6, 29.1], [1.35, 29.9], [0.7, 30.4], [0, 30.7]], 14);
  }
  // The end toward the dome, and the slate roof with its small vents.
  { const p = box(-9.6, 9.6, 34, 42); s.skin(WALL, [lift(p, FOOT), lift(p, WALLTOP)], { cap: false }); k.ledge(STONE, p, [[0, 25.2], [0.5, 25.8], [0.55, 26.4], [0, 26.6]]); k.lid(LEAD, p, 26.55); }
  k.pane(WALL, front("n", 0, N0), -X, X, 14, WALLTOP, 0);
  s.skin(SLATE, [lift(box(-X - 0.5, X + 0.5, S0 - 0.3, N0 + 0.4), EDGE), lift(box(-0.15, 0.15, 44.6, 98.8), 35.1)], { base: true }); k.block(LEAD, front("e", 0.25, 71.7), -27.2, 27.2, 34.95, 35.25, -0.5, 0);
  for (const y of [44.6, 98.8]) k.turned(LEAD, 0, y, [[0.4, 35], [0.45, 35.6], [0.15, 35.9], [0.12, 37.2], [0, 37.5]], 8);
  for (const e of [-1, 1]) for (const y of bays) { const f = front(e > 0 ? "e" : "w", e * 5.1, y); k.block(LEAD, f, -0.35, 0.35, 29.4, 30.8, -1.2, 0.3); k.pane(DARK, f, -0.22, 0.22, 29.7, 30.6, 0.32); }
  // The bell turret over the door on the great court.
  { const at = [0, 105], T = 23.4; k.square(LEAD, ...at, [[1.7, T - 1], [1.7, T + 0.9], [1.9, T + 1], [1.9, T + 1.2]]); k.turned(SLATE, ...at, [[1.45, T + 1.2], [1.45, T + 4.6]], 8); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4, r = 1.36, c = cos(a), d = sin(a), f = { at: (u, h, o) => [at[0] + (r + o) * c - u * d, h, -(at[1] + (r + o) * d + u * c)] }; k.pane(DARK, f, -0.36, 0.36, T + 1.6, T + 4.2, 0.02); for (let y = T + 1.8; y < T + 4.1; y += 0.4) k.block(LEAD, f, -0.36, 0.36, y, y + 0.14, 0, 0.08); } k.turned(LEAD, ...at, [[1.45, T + 4.5], [1.8, T + 4.7], [1.8, T + 4.95], [1.5, T + 5]], 16); k.turned(SLATE, ...at, [[1.55, T + 5], [1.6, T + 5.5], [1.35, T + 6.5], [0.75, T + 7.2], [0.25, T + 7.5]], 16); k.turned(GOLD, ...at, [[0.25, T + 7.4], [0.3, T + 7.7], [0.08, T + 7.9], [0.06, T + 9.6]], 8); k.block(GOLD, front("n", 0, 105.05), -0.45, 0.45, T + 8.9, T + 9.02, -0.1, 0); }
  k.turn(TURN);
  return k.save();
}

/** A spot in these axes, as latitude and longitude. */
const spot = (x, y) => { const c = cos((TURN * PI) / 180), d = sin((TURN * PI) / 180); return [AT[0] + (x * d + y * c) / 111200, AT[1] + (x * c - y * d) / (111320 * cos((AT[0] * PI) / 180))].map((n) => round(n * 1e6) / 1e6); };

if (process.argv[2] === "--save") { writeFileSync(process.argv[3], hotel()); writeFileSync(process.argv[4], church()); }
else if (process.argv[2]) {
  const dir = mkdtempSync(join(tmpdir(), "invalides-")), mine = { by: "antoninguyot", at: AT, source: "https://github.com/william-wei-zhu/opencities", license: "MIT" };
  for (const [draw, o] of [
    [hotel, { id: "hotel-des-invalides", name: "Hôtel des Invalides", building: "r1463538", hollow: true, gates: [{ width: 3.4, height: 5, ends: [spot(0, 234.2), spot(0, 209.5)] }], notes: "An original model drawn in site/scripts/art/invalides-hotel.mjs. Every wing, its eaves and its ridge are measured from IGN's LiDAR HD. The scan shows a cover over a building site on the northeast wing, so that roof repeats its neighbor. The north front and the great court are drawn from open photos. The fronts on the smaller courts are estimated, and sculpture is simplified." }],
    [church, { id: "saint-louis-des-invalides", name: "Cathédrale Saint-Louis-des-Invalides", building: "w64955027", notes: "An original model drawn in site/scripts/art/invalides-hotel.mjs. The nave, the aisles, the buttresses, the round chapels and the bell turret are placed and measured from IGN's LiDAR HD. The windows are estimated." }],
  ]) { const file = join(dir, `${o.id}.glb`); writeFileSync(file, draw()); const plain = join(dir, `${o.id}-far.glb`); if (draw === hotel) writeFileSync(plain, hotel(true)); await addLandmark(process.argv[2], file, { ...o, ...mine, ...(draw === hotel && { plain }) }, console.log); }
  rmSync(dir, { recursive: true });
}
