// The White House: the Residence with both porticos, the West Wing with the west colonnade, and the new East Wing as it stood in November 2026.
//   node site/scripts/art/white-house.mjs OUT_FOLDER           saves the .glb files
//   node site/scripts/art/white-house.mjs OUT_FOLDER --place   also puts them on the map of Washington
// Sizes and heights of the Residence and the West Wing: the USGS laser scan of 2014 (USGS_LPC_MD_VA_Sandy_NCR_2014_LAS_2015, public domain).
// Details: photos of the Historic American Buildings Survey (DC-37, public domain) and other openly licensed photos on Wikimedia Commons, listed in SOURCES.md.
// The new East Wing was designed after 1990, so it is only plain blocks: what stands on the site, measured from an openly licensed photo.
// Meters, from the middle of the Residence: [east, north, height above the sea]. Each model is moved down to its own street at the end.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { gon, kit } from "./temple-kit.mjs";
import { DRIVE, northDrive, WIDE } from "./white-house-drive.mjs";

const out = process.argv[2]; if (!out) throw new Error("Say where to save the models: OUT_FOLDER");
mkdirSync(out, { recursive: true });
const { PI, cos, sin, hypot, floor, min, max, sqrt } = Math, TAU = 2 * PI;
const WALL = "flood #f3f1eb", TRIM = "flood #f8f6f1", ROOF = "lead #a3a8aa", DECK = "concrete #c9c6bf", GLASS = "glass #3a464e", FRAME = "paint #f4f2ec", IRON = "metal #2d3133", GRASS = "lawn #476530", STEP = "stone #d9d5cc", LAMP = "lamp #ffe9c4";
const rad = (d) => (d * PI) / 180, ringOf = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** What the two models share, on top of the kit. */
function parts(o) {
  const k = kit(o), h = {
    k, block: (m, x0, x1, y0, y1, low, high) => k.box(m, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, low, high),
    /** A round column. `ionic` gives it scrolls, facing the way of `turn` in degrees from east. */
    column(x, y, low, high, r, { ionic = false, turn = 90, n = 16, m = TRIM } = {}) {
      k.box(m, x, y, r * 2.7, r * 2.7, low, low + r * 0.4, turn); const cap = high - r * (ionic ? 0.75 : 0.5);
      k.lathe(m, x, y, [[r * 1.3, low + r * 0.4], [r * 1.3, low + r * 0.65], [r * 1.05, low + r * 0.85], [r, low + r], [r * 0.99, low + (high - low) * 0.35], [r * 0.85, cap - r * 0.1], [r * 1.1, cap + r * 0.2]], n, { cap: false });
      k.box(m, x, y, r * 2.5, r * 2.5, high - r * 0.3, high, turn);
      if (ionic) { const a = rad(turn), f = [cos(a), sin(a)], s = [-f[1], f[0]]; for (const q of [-1, 1]) { const c = [x + s[0] * q * r * 1.12, y + s[1] * q * r * 1.12, high - r * 0.62], ends = [-1, 1].map((e) => [c[0] + f[0] * e * r * 1.05, c[1] + f[1] * e * r * 1.05, c[2]]); k.bar(m, ...ends, r * 0.62, r * 0.62); } }
    },
    /** A flat pilaster on a wall with a base and an Ionic capital. */
    pilaster(w, u, low, high, wide = 0.95) { w.block(TRIM, u - wide * 0.62, u + wide * 0.62, low, low + 0.45, 0.3); w.block(TRIM, u - wide / 2, u + wide / 2, low + 0.45, high - 0.6, 0.2); w.block(TRIM, u - wide * 0.7, u + wide * 0.7, high - 0.6, high - 0.15, 0.34); w.block(TRIM, u - wide * 0.62, u + wide * 0.62, high - 0.15, high, 0.3); },
    /** The hood over a window: a triangle or a curve on two brackets. */
    hood(w, u, z, wide, kind) {
      const a = wide / 2 + 0.38, tall = kind === "round" ? 0.42 : 0.5, deep = 0.42, top = kind === "round" ? Array.from({ length: 9 }, (_, i) => { const t = -1 + i / 4; return [u + a * t, z + 0.36 + tall * (1 - t * t)]; }) : [[u - a, z + 0.36], [u, z + 0.36 + tall], [u + a, z + 0.36]];
      w.block(TRIM, u - a, u + a, z + 0.18, z + 0.36, deep); for (const q of [-1, 1]) w.block(TRIM, u + q * (wide / 2 + 0.2) - 0.1, u + q * (wide / 2 + 0.2) + 0.1, z - 0.35, z + 0.18, 0.28);
      for (let i = 0; i + 1 < top.length; i++) { const [p, q] = [top[i], top[i + 1]], up = 0.15; k.quad(TRIM, w.p(p[0], z + 0.36, 0.2), w.p(q[0], z + 0.36, 0.2), w.p(...q, 0.2), w.p(...p, 0.2)); k.quad(TRIM, w.p(...p, deep), w.p(...q, deep), w.p(q[0], q[1] + up, deep), w.p(p[0], p[1] + up, deep)); k.quad(TRIM, w.p(p[0], p[1] + up, deep), w.p(q[0], q[1] + up, deep), w.p(q[0], q[1] + up, 0), w.p(p[0], p[1] + up, 0)); k.quad(TRIM, w.p(...q, deep), w.p(...p, deep), w.p(...p, 0.2), w.p(...q, 0.2)); }
    },
    /** A frame that stands out a little around a flat window. */
    surround(w, u, z0, z1, wide) { const a = wide / 2; w.block(TRIM, u - a - 0.2, u - a, z0, z1 + 0.2, 0.1); w.block(TRIM, u + a, u + a + 0.2, z0, z1 + 0.2, 0.1); w.block(TRIM, u - a, u + a, z1, z1 + 0.2, 0.1); w.block(TRIM, u - a - 0.28, u + a + 0.28, z0 - 0.2, z0, 0.24); },
    /** A cornice around an outline, with small blocks under it. `skip` leaves out sides by number. */
    cornice(ring, z, { tall = 0.9, deep = 0.75, teeth = 0.62, skip = [], mold = true } = {}) {
      if (mold) k.molding(TRIM, ring, [[0, z], [0.12, z + tall * 0.1], [0.12, z + tall * 0.45], [deep * 0.8, z + tall * 0.55], [deep * 0.9, z + tall * 0.6], [deep * 0.9, z + tall * 0.82], [deep, z + tall], [0, z + tall]]);
      ring.forEach(([ax, ay], i) => { if (skip.includes(i)) return; const [bx, by] = ring[(i + 1) % ring.length], l = hypot(bx - ax, by - ay), many = floor(l / teeth); if (l < 0.8) return; const d = [(bx - ax) / l, (by - ay) / l], q = [d[1], -d[0]]; for (let j = 0; j < many; j++) { const u = (j + 0.5) * (l / many), x = ax + d[0] * u, y = ay + d[1] * u; k.bar(TRIM, [x + q[0] * 0.05, y + q[1] * 0.05, z + tall * 0.42], [x + q[0] * deep * 0.7, y + q[1] * deep * 0.7, z + tall * 0.42], 0.26, 0.2); } });
    },
    /** A stone railing along a line: solid panels between groups of small posts. */
    balustrade(line, z, high, { panel = 1.5, open = 2.9, thick = 0.34, every = 0.33 } = {}) {
      for (let i = 0; i + 1 < line.length; i++) {
        const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.2) continue; const d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (u, q) => [a[0] + d[0] * u, a[1] + d[1] * u, q], turn = (Math.atan2(d[1], d[0]) * 180) / PI;
        k.bar(TRIM, at(0, z + 0.12), at(l, z + 0.12), thick, 0.24); k.bar(TRIM, at(0, z + high - 0.09), at(l, z + high - 0.09), thick + 0.06, 0.18);
        const many = max(1, Math.round((l - panel) / (panel + open))), wide = l > panel * 2 + 1 ? (l - panel * (many + 1)) / many : 0, solid = (u0, u1) => { const [x, y] = at((u0 + u1) / 2); k.box(TRIM, x, y, u1 - u0, thick * 0.8, z + 0.2, z + high - 0.15, turn); };
        if (!wide) { const n = floor(l / every); for (let j = 0; j < n; j++) { const [x, y] = at((j + 0.5) * (l / n)); k.lathe(TRIM, x, y, [[0.08, z + 0.24], [0.11, z + high * 0.42], [0.06, z + high - 0.18]], 5, { cap: false }); } continue; }
        for (let p = 0; p <= many; p++) { const u = p * (panel + wide); solid(u, u + panel); if (p < many) { const n = floor(wide / every); for (let j = 0; j < n; j++) { const [x, y] = at(u + panel + (j + 0.5) * (wide / n)); k.lathe(TRIM, x, y, [[0.08, z + 0.24], [0.11, z + high * 0.42], [0.06, z + high - 0.18]], 5, { cap: false }); } } }
      }
    },
    /** An iron railing along a line of [east, north, up]. */
    rail(line, high = 0.95, every = 0.3) { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], up = (p, z) => [p[0], p[1], p[2] + z]; k.bar(IRON, up(a, high), up(b, high), 0.07); k.bar(IRON, up(a, 0.12), up(b, 0.12), 0.04); const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, floor(l / every)); for (let j = 0; j < n; j++) { const p = a.map((v, q) => v + ((b[q] - v) * j) / n); k.bar(IRON, p, up(p, high), 0.03); } } },
    /** Moves the model down so that `zero` is its street, then saves it. */
    save(name, zero) { for (const p of k.s.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] -= zero; const file = join(out, `${name}.glb`); k.save(file); return file; },
  };
  return h;
}

// ---- 1. The Residence ----
const W = 25.8, D = 13.2, NORTH = 18.9, SOUTH = 16.1, STATE = 20.6, HEAD = 31.4, CORNICE = 32.3, DECKZ = 32.6, TOP = 34.5;
/** The land climbs 2.8 m from the south lawn to the north drive. The map is flat here, so the model brings the slope up to the north door. */
const MOUND = NORTH - SOUTH, ramp = (t) => { const v = max(0, min(1, t)); return v * v * (3 - 2 * v); };
const land = (x, y) => SOUTH + MOUND * min(ramp(x > 0 ? (39 - x) / 13 : (50 + x) / 24), ramp((50 - y) / 22), ramp((y + 6) / 15));
// Under the drive the grass lies lower, so none of it pokes through the paving.
const fromDrive = (x, y) => min(...northDrive.slice(1).map(([bx, by], i) => { const [ax, ay] = northDrive[i], dx = bx - ax, dy = by - ay, t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return hypot(ax + dx * t - x, ay + dy * t - y); }));
const dip = (x, y) => -0.15 * max(0, min(1, WIDE / 2 + 0.1 - fromDrive(x, y)));
/** The squares of grass on that slope, `size` meters wide. */
const slope = (size) => { const all = []; for (let x = -52; x < 52; x += size) for (let y = -8; y < 52; y += size) if (land(x + size / 2, y + size / 2) > SOUTH + 0.04 && !(Math.abs(x + size / 2) < W - 1 && y + size / 2 < D - 1)) all.push([[x, y], [x + size, y], [x + size, y + size], [x, y + size]]); return all; };
/** `far` is the drawing for the light shape. It leaves out the two curved stairs, and the grass and the drive on the slope, which `flights` puts back, because people walk on the light shape. */
function residence(far = false) {
  const h = parts({ ground: land }), { k, block } = h, body = ringOf(-W, W, -D, D), bay = 4.55;
  // The walls: rough stone below on the south side, then two tall floors.
  const hoods = ["round", "tri", "round", "tri"], sides = [
    { a: [-W, -D], b: [W, -D], low: SOUTH, us: [-23.1, -19, -14.9, -10.8, 10.8, 14.9, 19, 23.1], pil: [-25.15, -21.05, -16.95, -12.85, -8.85, 8.85, 12.85, 16.95, 21.05, 25.15], base: true },
    { a: [W, D], b: [-W, D], low: SOUTH, us: [-5, -4, -3, -2, 2, 3, 4, 5].map((v) => v * bay), pil: [], base: false },
    { a: [W, -D], b: [W, D], low: SOUTH, us: [-10.4, -6, 6, 10.4], pil: [-12.6, -8.2, -3.7, 3.7, 8.2, 12.6], base: true, end: true },
    { a: [-W, D], b: [-W, -D], low: SOUTH, us: [-10.4, -6, 6, 10.4], pil: [-12.6, -8.2, -3.7, 3.7, 8.2, 12.6], base: true, end: true },
  ];
  sides.forEach(({ a, b, low, us, pil, base, end }, side) => {
    const w = k.wall(WALL, a, b, low, HEAD), mid = w.long / 2, half = us.length / 2;
    us.forEach((v, i) => {
      const u = mid + v, order = i < half ? i : us.length - 1 - i;
      w.window(u, 21.5, 24.7, 1.35, { glass: GLASS, frame: FRAME, deep: 0.35, bars: 3, rows: 3, bar: 0.06 }); h.surround(w, u, 21.5, 24.7, 1.35); h.hood(w, u, 24.8, 1.35, hoods[order % 4]);
      w.window(u, 27.6, 30.0, 1.3, { glass: GLASS, frame: FRAME, deep: 0.35, bars: 3, rows: 3, bar: 0.06 }); h.surround(w, u, 27.6, 30, 1.3);
      if (base && !(side === 3)) w.window(u, 17.4, 19.2, 1.25, { glass: GLASS, frame: FRAME, deep: 0.4, bars: 3, rows: 2, bar: 0.06 });
    });
    if (end) {
      // A great half-round window over a door with a light on each side.
      w.window(mid, 27.3, 27.4, 5.2, { arch: "round", glass: GLASS, frame: FRAME, deep: 0.4, bars: 5, rows: 0, bar: 0.1, hood: 0.14, hoodOf: TRIM, hoodWide: 0.3, parts: 18 }); w.block(TRIM, mid - 3, mid + 3, 27.05, 27.3, 0.3);
      w.window(mid, 20.7, 24.3, 1.7, { glass: GLASS, frame: FRAME, deep: 0.35, bars: 2, rows: 3, bar: 0.07 }); for (const q of [-1, 1]) w.window(mid + q * 1.85, 21.5, 24.3, 0.9, { glass: GLASS, frame: FRAME, deep: 0.35, bars: 2, rows: 3, bar: 0.06 }); for (const q of [-2.5, -1.12, 1.12, 2.5]) w.block(TRIM, mid + q - 0.17, mid + q + 0.17, 20.7, 24.45, 0.22); h.hood(w, mid, 24.4, 4.5, "round");
    }
    if (side === 1) {
      // Behind the north portico: the front door under its fan, and two windows on each side of it.
      for (const q of [-1, 1]) { w.window(mid + q * bay, 21.5, 24.7, 1.35, { glass: GLASS, frame: FRAME, deep: 0.35, bars: 3, rows: 3, bar: 0.06 }); h.surround(w, mid + q * bay, 21.5, 24.7, 1.35); h.hood(w, mid + q * bay, 24.8, 1.35, "tri"); }
      for (const q of [-1, 0, 1]) { w.window(mid + q * bay, 27.6, 30, 1.3, { glass: GLASS, frame: FRAME, deep: 0.35, bars: 3, rows: 3, bar: 0.06 }); h.surround(w, mid + q * bay, 27.6, 30, 1.3); }
      w.window(mid, 20.6, 24.1, 3.1, { arch: "round", rise: 0.75, glass: GLASS, frame: FRAME, deep: 0.45, bars: 4, rows: 2, bar: 0.09, hood: 0.16, hoodOf: TRIM, hoodWide: 0.34, parts: 14 }); w.block(FRAME, mid - 0.8, mid + 0.8, 20.6, 23.5, -0.2, { back: -0.45 });
    }
    pil.forEach((v) => h.pilaster(w, mid + v, STATE, HEAD));
    if (base) for (let z = 16.6; z < 20.2; z += 0.6) w.course("flood #dedbd3", 0, w.long, [[0.005, z], [0.012, z + 0.02], [0.012, z + 0.07], [0.005, z + 0.09]]);
    w.course(TRIM, 0, w.long, [[0, STATE - 0.35], [0.22, STATE - 0.25], [0.22, STATE - 0.02], [0, STATE + 0.05]]);
    w.done();
  });
  k.molding(WALL, body, [[0.02, HEAD], [0.16, HEAD + 0.02], [0.16, HEAD + 0.38], [0.05, HEAD + 0.42], [0.05, CORNICE]]); h.cornice(body, CORNICE, { tall: 0.9, deep: 0.95 });
  k.prism(DECK, body, CORNICE, DECKZ); k.prism(WALL, body, HEAD - 0.1, CORNICE);
  const S = 8.3, P = 9; h.balustrade([[S, -D], [W, -D], [W, D], [P, D]], CORNICE + 0.9, TOP - CORNICE - 0.9); h.balustrade([[-P, D], [-W, D], [-W, -D], [-S, -D]], CORNICE + 0.9, TOP - CORNICE - 0.9);

  // The third floor, set back behind the railing, with its low roof, the sun room and the chimneys.
  const attic = ringOf(-W + 2.8, W - 2.8, -D + 2.8, D - 2.8); attic.forEach((a, i) => { const b = attic[(i + 1) % 4], w = k.wall("paint #eceae3", a, b, DECKZ, 35.2), many = Math.round(w.long / 3.9); for (let j = 0; j < many; j++) w.window((j + 0.5) * (w.long / many), 33.5, 34.8, 1.1, { glass: GLASS, frame: FRAME, deep: 0.15, bars: 2, rows: 1, bar: 0.06 }); w.done(); });
  k.skin(ROOF, [[k.inset(attic, -0.35), 35.1], [k.inset(attic, -0.35), 35.25], [ringOf(-14.5, 16.5, -3, 3), 37.1]], { base: true });
  k.prism("paint #eceae3", gon(0, -9.4, 5.2, 8), DECKZ, 33.6); k.prism(GLASS, gon(0, -9.4, 5.05, 8), 33.6, 35.7); for (const [x, y] of gon(0, -9.4, 5.15, 8)) k.box("paint #eceae3", x, y, 0.3, 0.3, 33.6, 35.7); k.skin("paint #eceae3", [[gon(0, -9.4, 5.4, 8), 35.7], [gon(0, -9.4, 5.4, 8), 36], [gon(0, -9.4, 1, 8), 36.4]], { base: true });
  for (const [x, y] of [[-12.3, -7.3], [-4.4, -7.2], [4.9, -7], [12.9, -6.9], [-12.4, 7.2], [-7.6, 5.7], [9.6, 6.1], [14.9, 7.2]]) { k.box(TRIM, x, y, 2.3, 1.15, 34.5, 38); k.box(TRIM, x, y, 2.6, 1.45, 38, 38.25); for (const q of [-0.7, 0, 0.7]) k.box("concrete #8d6a56", x + q, y, 0.35, 0.35, 38.25, 38.5); }

  // The scan shows the flagpole up to 47.9 m.
  k.lathe(TRIM, 0.6, 1.8, [[0.16, 37], [0.07, 47.7], [0.14, 47.75], [0.14, 47.9], [0.02, 47.98]], 8);

  // The north portico: a gable on tall Ionic columns, with the drive running through it between the steps and the front columns.
  const px = 7.75, front = 25.6;
  for (const x of [-px, -2.7, 2.7, px]) { k.box(TRIM, x, front, 2, 2, NORTH - 0.3, 20.35); h.column(x, front, 20.35, HEAD, 0.6, { ionic: true, n: 20 }); }
  for (const x of [-px, px]) for (const y of [20.4, 15.2]) { k.box(TRIM, x, y, 2, 2, NORTH - 0.3, 20.35); h.column(x, y, 20.35, HEAD, 0.6, { ionic: true, n: 20 }); }
  block(STEP, -px + 1, px - 1, D, 16.4, NORTH - 0.3, 20.58); for (let i = 0; i < 9; i++) block(STEP, -px + 1.1, px - 1.1, 16.4, 16.4 + (9 - i) * 0.34, NORTH - 0.3, NORTH + (i + 1) * 0.18);
  for (const [a, b] of [[-px, -2.7], [2.7, px]]) h.rail([[a + 1, front, NORTH], [b - 1, front, NORTH]], 1.1); h.rail([[-1.7, front, NORTH], [1.7, front, NORTH]], 1.1);
  const beam = ringOf(-px - 0.62, px + 0.62, D, front + 0.62); block(TRIM, ...[-px - 0.6, px + 0.6, D, front + 0.6], HEAD, HEAD + 0.12); k.molding(TRIM, beam, [[0, HEAD], [0, HEAD + 0.42], [0.08, HEAD + 0.46], [0.08, CORNICE]]); h.cornice(beam, CORNICE, { tall: 0.85, deep: 0.75, skip: [0] });
  const gx = px + 1.4, y1 = front + 1.37, z0 = CORNICE + 0.85, zr = 35.6; k.tri(TRIM, [px + 0.62, front + 0.62, z0], [-px - 0.62, front + 0.62, z0], [0, front + 0.62, zr - 0.35]);
  for (const q of [-1, 1]) { const foot = [q * gx, z0], top = [0, zr], far = 9.5; const f = (p, y, d = 0) => [p[0], y, p[1] - d], quad = (...v) => k.quad(...(q > 0 ? v : [v[0], v[4], v[3], v[2], v[1]])); quad(ROOF, f(foot, y1), f(top, y1), f(top, far), f(foot, far)); quad(TRIM, f(top, y1), f(foot, y1), f(foot, y1, 0.02), f(top, y1, 0.42)); quad(TRIM, f(foot, y1, 0.02), f(foot, front + 0.6, 0.02), f(top, front + 0.6, 0.42), f(top, y1, 0.42));
    for (let i = 1; i < 14; i++) { const t = i / 14.5, x = q * gx * t, z = zr - (zr - z0) * t - 0.52; k.bar(TRIM, [x, front + 0.62, z], [x, front + 1.15, z], 0.26, 0.2); } }
  // The lantern that hangs over the door.
  k.bar(IRON, [0, 19.5, HEAD], [0, 19.5, 27.2], 0.05); k.lathe(IRON, 0, 19.5, [[0.08, 27.2], [0.45, 26.9], [0.47, 26.8]], 8); k.lathe(LAMP, 0, 19.5, [[0.27, 25.5], [0.42, 26.8]], 8); k.lathe(IRON, 0, 19.5, [[0.05, 25.25], [0.3, 25.5]], 8);

  // The south portico: a half circle, with arches below, six Ionic columns and the balcony halfway up.
  const cy = -10.9, R = 8.6, P2 = (r, deg) => [r * cos(rad(deg)), cy + r * sin(rad(deg))], arc = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => P2(r, a + ((b - a) * i) / n)), spots = Array.from({ length: 6 }, (_, i) => 200.4 + i * 27.84), closed = (r) => [...arc(r, 194, 346, 40), [P2(r, 346)[0], -D + 0.5], [P2(r, 194)[0], -D + 0.5]];
  for (let i = 0; i < 5; i++) { const w = k.wall(WALL, P2(R + 0.55, spots[i]), P2(R + 0.55, spots[i + 1]), SOUTH, STATE); if (i > 0 && i < 4) w.window(w.long / 2, SOUTH + 0.05, 18.4, 2.1, { arch: "round", glass: GLASS, frame: FRAME, deep: 1.1, bars: 4, rows: 2, bar: 0.07, parts: 12, hood: 0.05, hoodOf: TRIM, hoodWide: 0.3 }); for (let z = 16.6; z < 20.2; z += 0.6) if (i % 4 === 0) w.course("flood #dedbd3", 0, w.long, [[0.005, z], [0.012, z + 0.02], [0.012, z + 0.07], [0.005, z + 0.09]]); w.done(); }
  for (const q of [spots[0], spots[5]]) { const p = P2(R + 0.55, q); block(WALL, min(p[0], p[0] - Math.sign(p[0]) * 0.4), max(p[0], p[0] - Math.sign(p[0]) * 0.4), p[1], -D + 0.1, SOUTH, STATE); }
  k.prism(STEP, closed(R + 0.7), STATE - 0.3, STATE, { base: true });
  // The round wall behind the columns, with three tall windows on each floor.
  const inner = [195, 225, 255, 285, 315, 345]; for (let i = 0; i < 5; i++) { const w = k.wall(WALL, P2(6.3, inner[i]), P2(6.3, inner[i + 1]), STATE, HEAD); w.window(w.long / 2, STATE + 0.1, 25, 1.45, { glass: GLASS, frame: FRAME, deep: 0.3, bars: 3, rows: 5, bar: 0.06 }); w.window(w.long / 2, 26.55, 30, 1.4, { glass: GLASS, frame: FRAME, deep: 0.3, bars: 3, rows: 4, bar: 0.06 }); w.done(); }
  for (const a of spots) { const [x, y] = P2(R, a); h.column(x, y, STATE, HEAD, 0.58, { ionic: true, turn: a, n: 20 }); }
  // The balcony: a thin floor behind the columns with an iron railing, and one between the columns below.
  k.prism(TRIM, closed(R - 0.5), 26.05, 26.4, { base: true }); const round = arc(R - 0.55, 200, 340, 28); h.rail(round.map(([x, y]) => [x, y, 26.4]), 0.95, 0.25); h.rail(arc(R + 0.45, 201, 339, 28).map(([x, y]) => [x, y, STATE]), 1, 0.25);
  const lid = closed(R + 0.55); k.prism(TRIM, lid, HEAD, CORNICE, { base: true }); k.molding(TRIM, lid, [[0, HEAD + 0.4], [0.08, HEAD + 0.44], [0.08, CORNICE]]); h.cornice(lid, CORNICE, { teeth: 0.6 }); k.prism(DECK, lid, CORNICE + 0.5, CORNICE + 0.92); h.balustrade(arc(R + 0.55, 196, 344, 14), CORNICE + 0.9, 34.4 - CORNICE - 0.9, { panel: 0.8 }); for (const a of spots) { const [x, y] = P2(R + 0.55, a); k.box(TRIM, x, y, 1.1, 0.4, CORNICE + 0.9, 34.4, a + 90); }
  // Two curved stairs up to the porch.
  if (!far) for (const q of [-1, 1]) { const n = 27, a0 = 30, a1 = 80, step = (STATE - SOUTH) / n, r0 = R + 0.75, r1 = R + 2.7; for (let i = 0; i < n; i++) { const [s, e] = [a0 + ((a1 - a0) * i) / n, a1 + 3].map((v) => 270 + q * v), e1 = 270 + q * (a0 + ((a1 - a0) * (i + 1)) / n), end = i === n - 1 ? e : e1, ring = [P2(r0, s), P2(r1, s), P2(r1, end), P2(r0, end)]; k.prism(STEP, q > 0 ? ring : ring.reverse(), SOUTH, SOUTH + step * (i + 1)); }
    h.rail(Array.from({ length: 10 }, (_, i) => [...P2(r1 - 0.06, 270 + q * (a0 + ((a1 - a0) * i) / 9)), SOUTH + ((STATE - SOUTH) * (i + 0.6)) / 9.6]), 0.95, 0.3); }

  // The land up to the north door, with the drive that curves through the portico. On the east it stops at the visitor screening building.
  if (!far) for (const quad of slope(2)) k.quad(GRASS, ...quad.map(([x, y]) => k.on(x, y, dip(x, y))));
  if (!far) k.path(DRIVE, northDrive, WIDE, 0.06, { curb: "stone #c4c0b7", curbHigh: 0.05 });
  eastWing(h);
  return h.save(far ? "white-house-far" : "white-house", SOUTH);
}

// ---- 2. The West Wing, the Oval Office and the west colonnade ----
function westWing() {
  const LOW = 17.1, h = parts({ ground: () => LOW }), { k, block } = h, X0 = -110.1, X1 = -79.1, Y0 = -37.8, Y1 = -7.3, EAVE = 23.0, PAR = 23.95;
  const main = ringOf(X0, X1, Y0, Y1), tall = (w, u, wide = 1.3, z = 20.6) => { w.window(u, 18, z, wide, { glass: GLASS, frame: FRAME, deep: 0.28, bars: 3, rows: 3, bar: 0.06 }); h.surround(w, u, 18, z, wide); }, small = (w, u, wide = 1.3) => w.window(u, 21.4, 22.5, wide, { glass: GLASS, frame: FRAME, deep: 0.2, bars: 3, rows: 1, bar: 0.06 });
  main.forEach((a, i) => {
    const b = main[(i + 1) % 4], w = k.wall(WALL, a, b, LOW, EAVE), side = i === 2 ? [1.75, 4.1, 5.95, 8.75, 22, 25.6, 27.6, 29.6] : Array.from({ length: 9 }, (_, j) => (j + 0.5) * (w.long / 9));
    if (i !== 1) side.forEach((u) => { tall(w, u, i === 2 ? 1.15 : 1.3); small(w, u, i === 2 ? 1.15 : 1.3); });
    if (i === 2) { w.window(15.4, 17.35, 20.2, 1.8, { glass: GLASS, frame: FRAME, deep: 0.4, bars: 2, rows: 2, bar: 0.1 }); for (const u of [12.4, 18.4]) tall(w, u, 1.15); }
    w.course(TRIM, 0, w.long, [[0, LOW], [0.12, LOW], [0.12, LOW + 0.55], [0, LOW + 0.65]]); w.done();
  });
  h.cornice(main, EAVE - 0.35, { tall: 0.7, deep: 0.6, teeth: 0.55 }); k.prism(DECK, main, EAVE, EAVE + 0.35); h.balustrade([...main, main[0]], EAVE + 0.33, PAR - EAVE - 0.33, { panel: 2.6, open: 2.2, thick: 0.3 });
  const attic = k.inset(main, 3); attic.forEach((a, i) => { const w = k.wall("paint #eceae3", a, attic[(i + 1) % 4], EAVE + 0.3, 25), many = Math.round(w.long / 2.9); for (let j = 0; j < many; j++) w.window((j + 0.5) * (w.long / many), 23.75, 24.75, 1.1, { glass: GLASS, frame: FRAME, deep: 0.12, bars: 2, bar: 0.06 }); w.done(); });
  k.skin(ROOF, [[k.inset(main, 2.6), 24.95], [k.inset(main, 2.6), 25.1], [k.inset(main, 7), 26.5]], { base: true });
  // The entrance on the north side.
  const p = ringOf(-98.6, -89.1, Y1, -1.6), pz = 20.3; block(STEP, -98.4, -89.3, Y1, -1.7, LOW - 0.1, LOW + 0.2); for (const x of [-97.9, -95.4, -92.3, -89.8]) h.column(x, -2.35, LOW + 0.2, pz, 0.33); for (const x of [-97.9, -89.8]) h.column(x, -6.6, LOW + 0.2, pz, 0.33);
  k.prism(TRIM, p, pz, 20.75, { base: true }); h.cornice(p, 20.7, { tall: 0.5, deep: 0.45, teeth: 0.5, skip: [0] }); k.prism(DECK, p, 20.75, 21.15); h.balustrade([p[1], p[2], p[3], p[0]], 21.15, 0.55, { thick: 0.22 });
  k.bar(IRON, [-93.85, -4, pz], [-93.85, -4, 19.9], 0.04); k.lathe(LAMP, -93.85, -4, [[0.14, 19.35], [0.24, 19.9]], 8);
  // The lower east part, and the Oval Office at its south end.
  const E0 = -79.4, E1 = -66.6, S0 = -31.6, R2 = 22.1, low = ringOf(E0, E1, S0, Y1 - 1), ov = [-73.9, S0, 5.3, 5.7], oval = Array.from({ length: 25 }, (_, i) => { const a = rad(180 + i * 7.5); return [ov[0] + ov[2] * cos(a), ov[1] + ov[3] * sin(a)]; });
  { const w = k.wall(WALL, low[1], low[2], LOW, R2 - 0.6), n = 6; for (let j = 0; j < n; j++) w.window((j + 0.5) * (w.long / n), LOW + 0.3, 20, 1.5, { glass: GLASS, frame: FRAME, deep: 0.25, bars: 4, rows: 4, bar: 0.05 }); w.done(); const v = k.wall(WALL, low[2], low[3], LOW, R2 - 0.6); for (const u of [2, 5, 8, 11]) tall(v, u, 1.2, 20.2); v.done(); k.wall(WALL, low[0], low[1], LOW, R2 - 0.6).done(); }
  k.prism(DECK, low, R2 - 0.6, R2 - 0.3); h.cornice(low, R2 - 0.75, { tall: 0.5, deep: 0.45, teeth: 0.5 }); h.balustrade([low[0], low[1], low[2], low[3]], R2 - 0.3, 0.7, { thick: 0.26 });
  const faces = [180, 206, 224, 242, 258, 282, 298, 316, 334, 360].map((d) => [ov[0] + ov[2] * cos(rad(d)), ov[1] + ov[3] * sin(rad(d))]);
  for (let i = 0; i + 1 < faces.length; i++) { const w = k.wall(WALL, faces[i], faces[i + 1], LOW, 22.3); if ([2, 4, 6].includes(i)) { w.window(w.long / 2, LOW + 0.75, 20.7, 1.25, { glass: GLASS, frame: FRAME, deep: 0.25, bars: 3, rows: 5, bar: 0.05 }); } if (i === 0 || i === 8) w.window(w.long / 2, LOW + 0.3, 20, 1.2, { arch: "flat", glass: GLASS, frame: FRAME, deep: 0.25, bars: 3, rows: 4, bar: 0.05 }); w.done(); }
  k.molding(TRIM, oval, [[0.02, 20.95], [0.14, 21], [0.14, 21.15], [0.02, 21.25]]); k.prism(DECK, oval, 22.2, 22.5); h.cornice([...oval, [ov[0] + 5.3, S0 + 3], [ov[0] - 5.3, S0 + 3]], 21.95, { tall: 0.6, deep: 0.5, teeth: 0.5 }); k.skin(ROOF, [[[...oval, [ov[0] + 5.3, S0 + 3], [ov[0] - 5.3, S0 + 3]], 22.5], [[...oval, [ov[0] + 5.3, S0 + 3], [ov[0] - 5.3, S0 + 3]].map(([x, y]) => [ov[0] + (x - ov[0]) * 0.94, S0 + (y - S0) * 0.94]), 23]]);
  // The covered walk past the Rose Garden: along the east side of the wing, and on to the Residence.
  const walk = (x, y) => h.column(x, y, LOW + 0.12, 20, 0.24, { n: 12 }), cx1 = -26, cy0 = -9.1, cy1 = 2.2, wy = -5.8;
  block(STEP, E1, E1 + 3, S0 - 0.4, cy0, LOW - 0.1, LOW + 0.12); block(STEP, E1, cx1, cy0, wy, LOW - 0.1, LOW + 0.12);
  for (let y = S0 + 0.4; y < cy0 - 1; y += 3.1) walk(E1 + 2.6, y); for (let x = E1 + 2.6; x < cx1 - 0.5; x += 3.12) walk(x, cy0 + 0.4);
  const arm = ringOf(E1, E1 + 3, S0 - 0.4, cy0 + 0.1), hall = ringOf(E0 + 2.4, cx1, cy0, cy1); k.prism(TRIM, arm, 20, 20.5, { base: true }); h.cornice(arm, 20.2, { tall: 0.45, deep: 0.35, teeth: 0.5, skip: [2, 3] }); k.prism(TRIM, hall, 20, 20.5, { base: true }); h.cornice(hall, 20.2, { tall: 0.45, deep: 0.35, teeth: 0.5 }); k.prism(DECK, k.inset(hall, 0.3), 20.5, 20.62);
  h.balustrade([[E1 + 3, cy0], [cx1, cy0]], 20.62, 0.7, { thick: 0.22 }); h.balustrade([[cx1, cy1], [E0 + 2.4, cy1]], 20.62, 0.7, { thick: 0.22 });
  { const w = k.wall(WALL, [E1, wy], [cx1, wy], LOW, 20), n = 12; for (let j = 0; j < n; j++) w.window((j + 0.5) * (w.long / n), LOW + 0.3, 19.1, 1.5, { arch: "round", rise: 0.8, glass: GLASS, frame: FRAME, deep: 0.25, bars: 3, rows: 3, bar: 0.05, parts: 8 }); w.done(); const v = k.wall(WALL, [cx1, cy1], [E0 + 2.4, cy1], LOW, 20), many = 15; for (let j = 0; j < many; j++) v.window((j + 0.5) * (v.long / many), 18, 18.9, 1.5, { arch: "round", rise: 0.9, glass: GLASS, frame: FRAME, deep: 0.25, bars: 3, rows: 1, bar: 0.06, parts: 8, hood: 0.06, hoodOf: TRIM }); v.done(); k.wall(WALL, [E0 + 2.4, cy1], [E0 + 2.4, Y1 - 1], LOW, 20).done(); }
  return h.save("west-wing", LOW);
}

// ---- 3. The new East Wing, while it is being built ----
function eastWing({ k, block }) {
  const LOW = 16.1, RAW = "concrete #b9b5ab", STEEL = "metal #4d4038", PANEL = "paint #e9e7e1", FLOORZ = 20.3, MID = 26.2, TOPZ = 32.6;
  // The concrete floor on its base, and the stair along the west side.
  block(RAW, 57, 95, -88, 7, LOW - 0.1, FLOORZ); for (let i = 0; i < 24; i++) block("concrete #c6c2b8", 52.4, 57, -88 + i * 0.4, -78, LOW - 0.1, LOW + (i + 1) * 0.175); block("concrete #c6c2b8", 52.4, 57, -78, -60, LOW - 0.1, FLOORZ);
  // Concrete piers at the two south corners, and the finished north part.
  for (const [x0, x1, i0, i1] of [[57, 66, 59.5, 66], [85, 94, 85, 91.5]]) { block(RAW, x0, x1, -74.5, -67, FLOORZ, TOPZ - 1.2); block(RAW, i0, i1, -77, -74.5, FLOORZ, TOPZ - 1.2); }
  block(RAW, 57, 68.7, -14.5, 7, FLOORZ, TOPZ - 1.2); block(RAW, 81.4, 94, -14.5, 7, FLOORZ, TOPZ - 1.2); block(RAW, 68.7, 81.4, -9, 7, FLOORZ, TOPZ - 1.2);
  block(PANEL, 94, 94.25, -12, 6.8, FLOORZ, TOPZ - 1.2); for (let i = 0; i < 5; i++) for (const z of [21.6, 27.2]) block(GLASS, 94.2, 94.32, -10 + i * 3.4, -9.2 + i * 3.4, z, z + 3);
  // The steel frame between them, and the roof on top.
  const post = (x, y) => k.box(STEEL, x, y, 0.55, 0.55, FLOORZ, TOPZ - 1.2), ys = Array.from({ length: 8 }, (_, i) => -67 + (i * 52.5) / 7);
  for (const y of ys) { for (const x of [57.6, 93.4]) post(x, y); k.bar(STEEL, [57.6, y, TOPZ - 1.9], [93.4, y, TOPZ - 1.9], 0.45, 1.3); }
  for (let i = 0; i < 6; i++) post(66.4 + i * 3.64, -74.2); for (const x of [57.6, 93.4]) for (const z of [MID, TOPZ - 1.6]) k.bar(STEEL, [x, -67, z], [x, -14.5, z], 0.35, 0.7); k.bar(STEEL, [66, -74.2, TOPZ - 1.6], [85, -74.2, TOPZ - 1.6], 0.35, 0.7);
  block(RAW, 57, 94, -74.8, 7, TOPZ - 1.2, TOPZ - 0.6); k.molding(PANEL, ringOf(57, 94, -74.8, 7), [[0.1, TOPZ - 1.2], [0.1, TOPZ], [-0.4, TOPZ], [-0.4, TOPZ - 0.6]]);
  // The new link to the Residence: a floor on its base, thin columns and a white roof.
  block(RAW, 26.4, 57, -9, 5, LOW - 0.1, 20.5); for (let i = 0; i < 9; i++) for (const y of [-3.8, 4.4]) k.box(PANEL, 28.4 + i * 3.4, y, 0.4, 0.4, 20.5, MID); block(PANEL, 26.4, 57, -4.6, 5, MID, MID + 0.9);
}

const at = [38.897682706, -77.036559331], files = [residence(), westWing(), residence(true)];

/** The slope, its drive and the curved stairs of the light shape: slopes over the steps with straight sides, so people walk on the steps and can't get in from the side. */
function flights(model) {
  const n = 27, a0 = 30, a1 = 83, r0 = 9.35, r1 = 11.3, rise = STATE - SOUTH, up = (a) => Math.min(rise, (rise / n) * (((a - a0) * n) / 50 + 0.7)), last = [0, 0, 0], corners = [...model.corners], add = [];
  for (let i = 0; i < corners.length; i += 3) for (let j = 0; j < 3; j++) last[j] += corners[i + j];
  let next = corners.length / 3;
  const put = (x, z, y) => { const c = [x, z, y].map((v) => Math.round(v * 10)); corners.push(...c.map((v, j) => v - last[j])); last.splice(0, 3, ...c); return next++; };
  for (const q of [-1, 1]) {
    const rows = [30, 33, 38, 44, 50, 56, 62, 68, 74, 80, a1].map((a) => { const t = rad(270 + q * a), at = (r) => [r * cos(t), -10.9 + r * sin(t)], [ix, iy] = at(r0), [ox, oy] = at(r1); return [put(ix, 0, iy), put(ix, up(a), iy), put(ox, up(a), oy), put(ox, 0, oy)]; });
    const quad = (a, b, c, d) => (q > 0 ? add.push(a, b, c, a, c, d) : add.push(a, c, b, a, d, c));
    for (let i = 0; i + 1 < rows.length; i++) { const [a, b] = [rows[i], rows[i + 1]]; quad(a[1], a[2], b[2], b[1]); quad(a[2], a[3], b[3], b[2]); quad(a[0], a[1], b[1], b[0]); }
    quad(rows[0][0], rows[0][3], rows[0][2], rows[0][1]);
  }
  // The same slope as up close, so shoes rest on the grass.
  const known = new Map(), at = ([x, y]) => { const key = `${x} ${y}`; if (!known.has(key)) known.set(key, put(x, land(x, y) + dip(x, y) - SOUTH, y)); return known.get(key); };
  const turf = slope(4).flatMap((quad) => { const [a, b, c, d] = quad.map(at); return [a, b, c, a, c, d]; });
  // The drive, as wide and as high as up close.
  const paving = northDrive.map(([x, y], i) => { const [a, b] = [northDrive[max(0, i - 1)], northDrive[min(northDrive.length - 1, i + 1)]], d = hypot(b[0] - a[0], b[1] - a[1]), [nx, ny] = [(a[1] - b[1]) / d, (b[0] - a[0]) / d]; return [-1, 1].map((q) => { const p = [x + (nx * q * WIDE) / 2, y + (ny * q * WIDE) / 2]; return put(p[0], land(...p) - SOUTH + 0.06, p[1]); }); });
  const drive = paving.slice(1).flatMap(([a, b], i) => { const [c, d] = paving[i]; return [c, a, b, c, b, d]; });
  return { ...model, corners, faces: [...model.faces, ["#d9d5cc", "plain", ...add], [GRASS.split(" ")[1], "plain", ...turf], [DRIVE.split(" ")[1], "plain", ...drive]] };
}
/** A spot on the map from meters east and north of the middle of the house. */
const spot = ([east, north]) => [at[0] + north / 111320, at[1] + east / (111320 * cos(rad(at[0])))].map((v) => Math.round(v * 1e7) / 1e7);
/** The ways under the north portico: the drive from both sides, and the steps up to the door. */
const gates = [[[-9.6, 23], [-5.2, 23], 3.2], [[5.2, 23], [9.6, 23], 3.2], [[0, 24.7], [0, 13.4], 11.3]].map(([a, b, width]) => ({ width, height: 9, ends: [spot(a), spot(b)] }));
/** Where people walk under that roof and along the drive: how wide, then spots with their height over the south lawn. */
const drive = northDrive.map(([x, y]) => [x, y, land(x, y) - SOUTH + 0.06]);
const floors = [[4.8, drive], [4.6, [[-9, 22.6, 2.86], [9, 22.6, 2.86]]], [11.7, [[0, 19.6, 2.86], [0, 16.3, 4.48], [0, 13.6, 4.48]]]];
if (process.argv.includes("--place")) {
  const folder = "places/us/washington", scan = "https://s3-us-west-2.amazonaws.com/usgs-lidar-public/USGS_LPC_MD_VA_Sandy_NCR_2014_LAS_2015/ept.json", keep = readFileSync(join(folder, "facts.json")), say = console.log;
  // Without `terrainFit` the builder would bury the foot of the slope, and shoes would sink into the grass there.
  const house = await addLandmark(folder, files[0], { plain: files[2], gates, building: "r19761182", name: "White House", by: "andyszy", at, source: scan, license: "MIT", replaces: ["w1445440137"], terrainFit: true, notes: "Sizes and heights are from the USGS laser scan of 2014. Windows, columns and trim are drawn by eye from openly licensed photos, so their sizes are estimates. The land climbs 2.8 m from the south lawn to the north drive. The map is flat here, so the model brings the slope up to the north door. The flagpole is bare. The new East Wing is plain blocks that show it as it stood in late November 2026: concrete corners, a steel frame and a roof. They are measured from one photo, so they can be a meter off, and the cranes are left out. Replace it when the building is finished." }, say);
  await addLandmark(folder, files[1], { building: "r19761232", name: "The West Wing", by: "andyszy", at, source: scan, license: "MIT", replaces: ["w1445440857"], notes: "Sizes and heights are from the USGS laser scan of 2014, with the west colonnade. Windows and columns are drawn by eye from openly licensed photos. The land falls 3 m to the west, where a lower floor shows. The map is flat here, so that floor is left out." }, say);
  // `npm run new` leaves the floors out, so run this again after it.
  const { center } = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), file = join(folder, "scene.json"), model = flights(house), up = 111320, east = (at[1] - center[1]) * up * cos(rad(center[0])), north = (at[0] - center[0]) * up, round = (v) => Math.round(v * 100) / 100;
  saveModel(folder, model);
  const scene = addToScene(JSON.parse(readFileSync(file, "utf8")), model, center), others = (scene.floors ?? []).filter(([, x, y]) => Math.hypot(x / 2 - east, y / 2 - north) > 90);
  writeFileSync(file, JSON.stringify({ ...scene, floors: [...others, ...floors.map(([wide, line]) => [wide, ...line.flatMap(([x, y, z]) => [(east + x) * 2, (north + y) * 2, z * 2].map(round))])] }));
  // Both keep the heights that OpenStreetMap gives, without the flagpole.
  writeFileSync(join(folder, "facts.json"), keep);
}
