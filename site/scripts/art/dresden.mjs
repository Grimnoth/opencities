// Draws Dresden's landmarks: the Frauenkirche, the Kronentor of the Zwinger with its long gallery, Dresden Cathedral, the Yenidze, the bridge called the Blue Wonder and the Augustus Bridge.
//   node site/scripts/art/dresden.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as church, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone. Run all of it again after "npm run new", which takes the models off the map.
// Outlines come from OpenStreetMap, and heights are measured in the survey office's surface model of November 2024 (GeoSN, dl-de/by-2-0). Windows, ornaments and colors are estimated from openly licensed photos and from drawings of 1878, which LESSONS.md of the place lists.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { fromGrid } from "../../../packages/opencities/src/builder/berlin.mjs";
import { SURFACE } from "../../../packages/opencities/src/builder/saxony.mjs";
import { gothic, ngon } from "./gothic.mjs";
import { bow, box, grow, sides } from "./masonry.mjs";

const folder = process.argv[2], only = process.argv[3];
if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const PLACE = new URL("../../../places/de/dresden", import.meta.url).pathname, { PI, cos, sin, max, min, abs, hypot, round } = Math;
const GLASS = "glass #343c44", GOLD = "gold #d3a53c", GREEN = "copper #6fa892", LEAD = "lead #69736f", FRAME = "paint #5b574e";
const both = (work) => { for (const q of [-1, 1]) work(q); };
const unit = (v) => { const l = hypot(...v) || 1; return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];

/** The shared tools, and a few of our own. x and y are meters along the building, and h is up. */
function tools() {
  const k = gothic(), { s } = k, P = (x, y, h) => [x, h, -y];
  /** A straight bar between two [x, y, height] spots. */
  k.beam = (m, a, b, w, h = w) => {
    const [p, q] = [P(...a), P(...b)], d = unit(q.map((v, i) => v - p[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (o, i, j) => o.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(p, x, y), at(p, i, j), at(q, i, j), at(q, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(q, i, j))); s.quad(m, ...c.map(([i, j]) => at(p, i, j)));
  };
  /** An upright block over a plan, with a flat top. */
  k.solid = (m, plan, y0, y1, top = m) => { for (const f of sides(plan)) k.pane(m, f, -f.long / 2, f.long / 2, y0, y1, 0); k.lid(top, plan, y1); };
  k.corners = (plan, h) => plan.map(([x, y]) => P(x, y, h));
  /** A stone ledge around a plan: its height, how thick it is and how far it stands out. */
  k.cornice = (m, plan, y, thick, out) => k.ledge(m, plan, [[0, y], [out * 0.45, y + thick * 0.3], [out * 0.55, y + thick * 0.55], [out, y + thick * 0.65], [out, y + thick], [0, y + thick + 0.02]]);
  /** An arch between two piers: a flat stone with a round opening below. */
  k.arch = (m, f, u, w, spring, rise, top, d0, d1) => k.slab(m, f, [...Array.from({ length: 13 }, (_, i) => { const [a, b] = bow(w / 2, rise, i / 12); return [u + a, spring + b]; }), [u + w / 2, top], [u - w / 2, top]], d0, d1);
  /** A railing of small stone posts on one side. */
  k.balusters = (m, f, u0, u1, y, tall, d) => { k.block(m, f, u0, u1, y, y + tall * 0.18, d - 0.32, d); k.block(m, f, u0, u1, y + tall * 0.82, y + tall, d - 0.36, d + 0.04); k.row(m, f, u0, u1, 0.62, 0.26, y + tall * 0.18, y + tall * 0.82, d - 0.28, d - 0.04); };
  /** A standing figure of `t` meters. */
  k.figure = (m, x, y, h, t) => k.turned(m, x, y, [[t * 0.17, h], [t * 0.2, h + t * 0.08], [t * 0.13, h + t * 0.45], [t * 0.18, h + t * 0.74], [t * 0.06, h + t * 0.83], [t * 0.09, h + t * 0.91], [t * 0.02, h + t]], 6);
  /** A flat pilaster with its foot and its leafy head. */
  k.pilaster = (m, f, u, w, y0, y1, d = 0.35, head = m) => { const t = min(1.5, w * 1.1); k.block(m, f, u - w * 0.62, u + w * 0.62, y0, y0 + 0.5, 0, d + 0.15); k.block(m, f, u - w / 2, u + w / 2, y0 + 0.5, y1 - t, 0, d); k.block(head, f, u - w * 0.56, u + w * 0.56, y1 - t, y1 - t * 0.35, 0, d + 0.12); k.block(head, f, u - w * 0.68, u + w * 0.68, y1 - t * 0.35, y1, 0, d + 0.25); };
  /** A round column on a foot, with a wider head. */
  k.column = (m, x, y, y0, y1, r, head = m) => { k.turned(m, x, y, [[r * 1.4, y0], [r * 1.4, y0 + r * 0.5], [r * 1.05, y0 + r], [r, y0 + r * 1.2], [r * 0.86, y1 - r * 2.4]], 10); k.turned(head, x, y, [[r * 0.9, y1 - r * 2.4], [r * 1.15, y1 - r * 1.4], [r * 1.05, y1 - r * 1.2], [r * 1.5, y1 - r * 0.2], [r * 1.5, y1]], 10); };
  /** An arched window for `wall`: glass behind bars. */
  k.light = (f, u, w, y0, y1, { rise = w / 2, deep = 0.45, across = 2, step = 1.3, bar = FRAME, glass = GLASS, side } = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep, arch: rise > 0, rise, side, fill: (h, e) => {
    if (rise > 0) k.face(glass, f, k.arched(u, w, y0, y1, rise, 8), e); else k.pane(glass, f, h.u0, h.u1, y0, y1, e);
    for (let i = 1; i < across; i++) { const v = u - w / 2 + (w * i) / across; k.pane(bar, f, v - 0.05, v + 0.05, y0, y1 - (rise > 0 ? rise * 0.35 : 0), e + 0.05); }
    for (let y = y0 + step; y < y1 - max(rise, 0.3); y += step) k.pane(bar, f, h.u0, h.u1, y - 0.045, y + 0.045, e + 0.05);
  } });
  /** A round window, drawn on the face of a wall. */
  k.porthole = (stone, f, u, y, r, tall = 1) => { const at = (q, d) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI; return [u + q * cos(a), y + q * tall * sin(a)]; }); k.face(GLASS, f, at(r), 0.04); const ring = [at(r), at(r * 1.35)]; for (let i = 0; i < 16; i++) { const j = (i + 1) % 16; s.quad(stone, f.at(...ring[0][i], 0.16), f.at(...ring[1][i], 0.16), f.at(...ring[1][j], 0.16), f.at(...ring[0][j], 0.16)); s.quad(stone, f.at(...ring[1][i], 0.16), f.at(...ring[1][i], 0), f.at(...ring[1][j], 0), f.at(...ring[1][j], 0.16)); } k.pane(FRAME, f, u - 0.05, u + 0.05, y - r * tall, y + r * tall, 0.07); k.pane(FRAME, f, u - r, u + r, y - 0.05, y + 0.05, 0.07); };
  /** A pediment over a side: a low triangle, or a low arch. */
  k.gable = (m, f, u, w, y, tall, out, curved = false) => { const n = curved ? 10 : 2, top = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [u + w / 2 - w * t, y + tall * (curved ? sin(t * PI) ** 0.75 : 1 - abs(2 * t - 1))]; }); k.slab(m, f, [[u - w / 2, y - 0.01], [u + w / 2, y - 0.01], ...top.slice(1, -1)], -0.4, out * 0.5); for (let i = 0; i < n; i++) k.slab(m, f, [[top[i + 1][0], top[i + 1][1]], [top[i][0], top[i][1]], [top[i][0], top[i][1] + 0.5], [top[i + 1][0], top[i + 1][1] + 0.5]], -0.4, out); };
  /** Everything drawn by `work` moves to a spot, turned by some degrees. */
  k.placed = (work, { at: [x, y], turn = 0 }) => {
    const before = new Map([...s.sets].map(([m, p]) => [m, p.length])); work();
    const a = (turn * PI) / 180, c = cos(a), d = sin(a);
    for (const [m, p] of s.sets) for (let i = before.get(m) ?? 0; i < p.length; i += 3) { const u = p[i], v = -p[i + 2]; p[i] = x + u * c - v * d; p[i + 2] = -(y + u * d + v * c); }
  };
  return k;
}
/** A square with its corners cut off: `h` to a side, and `c` off each corner. */
const cut = ([x, y], h, c) => [[x - h + c, y - h], [x + h - c, y - h], [x + h, y - h + c], [x + h, y + h - c], [x + h - c, y + h], [x - h + c, y + h], [x - h, y + h - c], [x - h, y - h + c]];
/** The same shape on both sides of the x axis: corners from the right end to the left, all with y above 0. */
const mirrored = (half) => [...half.map(([x, y]) => [x, y]), ...[...half].reverse().map(([x, y]) => [x, -y])];

const draw = {
  // The Frauenkirche, as photos from before 1900 show the church of 1743. x runs across it, and y toward the side away from the choir.
  async church() {
    const k = tools(), { s } = k, STONE = "ashlar #d6c59f", PALE = "stone #dccdaa", ROOF = "ashlar #cdbd9a", BELL = "ashlar #d0c09b", at = [411797.62, 5656355.75], turn = 76;
    // The body is a square with cut corners, and each side has a middle part that stands out a little.
    const EAVES = 25.4, FOOT = 5.6, body = [[-14.6, -21.4], [-11, -20.2], [-6.9, -20.2], [6.9, -20.2], [11, -20.2], [14.6, -21.4], [21.4, -14.6], [20.2, -11], [20.2, 11], [21.4, 14.6], [14.6, 21.4], [11, 20.2], [-11, 20.2], [-14.6, 21.4], [-21.4, 14.6], [-20.2, 11], [-20.2, -11], [-21.4, -14.6]];
    const plain = (f, u0, u1, d = 0, holes = []) => k.wall(STONE, f, u0, u1, 0, EAVES, d, holes);
    for (const f of sides(body)) {
      const L = f.long / 2;
      if (L < 2.5) { plain(f, -L, L); continue; }
      if (L < 6) { plain(f, -L, L, 0, [k.light(f, 0, 2.9, 9, 20.4), k.light(f, 0, 1.9, 0.4, 4, { rise: 0, glass: "wood #6b4a35", across: 2, step: 9 })]); both((q) => k.pilaster(PALE, f, q * (L - 1.1), 1.5, FOOT + 0.6, EAVES - 2.6)); k.gable(PALE, f, 0, L * 2 - 0.4, EAVES, 2.7, 0.8, true); k.porthole(PALE, { ...f, at: (u, y, d = 0) => f.at(u, y, d + 0.4) }, 0, EAVES + 1.1, 0.85); continue; }
      plain(f, -L, L, 0, [-9, 9].flatMap((u) => [k.light(f, u, 2.4, 9, 20.4), k.light(f, u, 1.6, 1.6, 4.2)]));
      // The middle part, with the tall window and a door below it.
      const mid = 6.9, D = 1.2; k.wall(STONE, f, -mid, mid, 0, EAVES, D, [k.light(f, 0, 3.0, 9, 20.4), k.light(f, 0, 2.3, 0.4, 4.6, { glass: "wood #6b4a35", step: 9 })]);
      both((q) => { s.quad(STONE, ...(q > 0 ? [f.at(mid, 0, D), f.at(mid, 0, 0), f.at(mid, EAVES, 0), f.at(mid, EAVES, D)] : [f.at(-mid, 0, 0), f.at(-mid, 0, D), f.at(-mid, EAVES, D), f.at(-mid, EAVES, 0)])); const g = { ...f, at: (u, y, d = 0) => f.at(u, y, d + D) }; for (const u of [3.1, 5.7]) k.pilaster(PALE, g, q * u, 1.5, FOOT + 0.6, EAVES - 2.6); });
      const g = { ...f, at: (u, y, d = 0) => f.at(u, y, d + D) }; k.block(PALE, g, -mid, mid, FOOT, FOOT + 0.6, 0, 0.35); k.block(PALE, g, -mid - 0.2, mid + 0.2, EAVES - 0.9, EAVES, 0, 0.9); k.gable(PALE, g, 0, mid * 2 + 0.8, EAVES, 3.6, 0.9); k.porthole(PALE, { ...g, at: (u, y, d = 0) => g.at(u, y, d + 0.45) }, 0, EAVES + 1.3, 1.0);
      both((q) => k.pilaster(PALE, f, q * (L - 0.6), 1.0, FOOT + 0.6, EAVES - 2.6));
    }
    k.ledge(PALE, body, [[0, FOOT], [0.35, FOOT + 0.1], [0.35, FOOT + 0.5], [0, FOOT + 0.7]]); k.ledge(PALE, body, [[0, 0], [0.5, 0], [0.5, 1.1], [0, 1.5]]);
    k.cornice(PALE, body, EAVES - 2.5, 0.7, 0.35); k.cornice(PALE, body, EAVES - 1.0, 1.0, 1.0);
    // The choir, a lower half circle on the side toward the river.
    const choir = [[8, -20.2], ...Array.from({ length: 9 }, (_, i) => { const a = -(i / 8) * PI; return [7.9 * cos(a), -22.4 + 6.6 * sin(a)]; }), [-8, -20.2]].reverse();
    sides(choir).forEach((f, i) => { if (f.long < 3 && f.mid[1] < -22.5) plain(f, -f.long / 2, f.long / 2, 0, i % 2 ? [k.light(f, 0, 1.5, 9, 19)] : []); else if (f.mid[1] < -20.5) plain(f, -f.long / 2, f.long / 2); });
    k.cornice(PALE, choir, EAVES - 1.0, 1.0, 0.8); k.ledge(PALE, choir, [[0, FOOT], [0.35, FOOT + 0.1], [0.35, FOOT + 0.5], [0, FOOT + 0.7]]);
    s.skin(ROOF, [k.corners(grow(choir, 0.4), EAVES), k.corners(choir.map(([x, y]) => [x * 0.55, -18 + (y + 18) * 0.5]), EAVES + 4.2), k.corners(choir.map(([x]) => [x * 0.12, -14]), EAVES + 7)], { cap: false });
    // The stone roof sweeps up to the bell. The survey gives how wide it is at each height.
    const N = 32, ring = (r, h) => Array.from({ length: N }, (_, i) => { const a = ((i + 0.5) / N) * 2 * PI; return [r * cos(a), h, -r * sin(a)]; }), square = (r, h, t) => Array.from({ length: N }, (_, i) => { const a = ((i + 0.5) / N) * 2 * PI, c = cos(a), d = sin(a), q = min(20.6 / max(abs(c), abs(d)), 25.6), e = q * (1 - t) + r * t; return [e * c, h, -e * d]; });
    k.lid(ROOF, body, EAVES + 0.02);
    s.skin(ROOF, [square(0, EAVES + 0.02, 0), square(0, EAVES + 1.9, 0)], { cap: false });
    s.skin(ROOF, [square(16.6, EAVES + 1.9, 0), square(16.6, 29.6, 0.45), square(16.2, 31.6, 0.8), square(15.7, 33.4, 1), ring(15.3, 36), ring(15.1, 38.4)], { cap: false });
    k.lathe(PALE, [0, 0], N, [[15.1, 38.4], [15.9, 38.9], [15.9, 39.6], [14.7, 40.1]], 0, false);
    k.lathe(BELL, [0, 0], N, [[14.6, 40.1], [14.2, 42.2], [14.0, 42.4]], 0, false); k.lathe(PALE, [0, 0], N, [[14.0, 42.4], [14.3, 42.7], [14.3, 45.3], [13.5, 45.8]], 0, false);
    k.lathe(BELL, [0, 0], N, [[13.5, 45.8], [13.0, 48], [12.65, 50.2], [12.1, 52], [11.5, 54], [10.8, 56], [9.95, 58], [8.9, 59.6], [7.6, 60.8]], 0, false);
    // Windows in the bell and in the roof below it, in eight directions.
    for (let i = 0; i < 8; i++) k.placed(() => { const f = sides(box(-1.1, 1.1, -13.6, -11))[0]; k.solid(PALE, box(-1.15, 1.15, -13.7, -11), 47, 50.4); k.pane(GLASS, f, -0.7, 0.7, 47.4, 50, 0.14); k.gable(PALE, f, 0, 2.6, 50.4, 0.8, 0.35); const g = sides(box(-0.8, 0.8, -11.6, -9))[0]; k.solid(PALE, box(-0.8, 0.8, -11.7, -9), 54.4, 56.2); k.pane(GLASS, g, -0.45, 0.45, 54.7, 55.9, 0.14); }, { at: [0, 0], turn: i * 45 + 22.5 });
    for (let i = 0; i < 4; i++) k.placed(() => { const f = sides(box(-2, 2, -18.2, -14))[0]; k.solid(PALE, box(-2, 2, -18.2, -14), 29, 34.8); k.pane(GLASS, f, -1.2, 1.2, 30.6, 34, 0.04); k.gable(PALE, f, 0, 4.6, 34.8, 1.5, 0.4); }, { at: [0, 0], turn: i * 90 });
    // The lantern: a round base, eight piers with arches between them, and a copper cap.
    k.lathe(PALE, [0, 0], 24, [[7.6, 60.8], [6.4, 61.2], [6.1, 62], [5.9, 64.6], [6.4, 65], [6.4, 65.6]]);
    const lamp = ngon([0, 0], 4.9, 8); for (const f of sides(lamp)) { k.balusters(PALE, f, -2, 2, 65.6, 1.1, 0.9); k.arch(STONE, f, 0, 2.5, 73.2, 1.25, 75.6, -0.9, 0); both((q) => k.block(STONE, f, q > 0 ? 1.25 : -f.long / 2, q > 0 ? f.long / 2 : -1.25, 65.6, 75.6, -0.9, 0)); k.gable(PALE, f, 0, 3.4, 75.8, 0.8, 0.45, true); }
    for (const [x, y] of lamp) k.column(PALE, x * 1.03, y * 1.03, 65.6, 75.4, 0.38);
    k.lid(STONE, lamp, 75.5, true); k.cornice(PALE, lamp, 75.3, 0.8, 0.7);
    k.lathe(GREEN, [0, 0], 16, [[4.4, 76.2], [4.5, 77.6], [4.1, 79.2], [3.2, 80.8], [2.3, 81.6], [2.4, 82], [1.5, 82.6], [0.9, 83.4], [0.6, 85.6], [0.75, 85.9], [0.35, 86.4], [0.25, 87.4]]);
    k.turned(GOLD, 0, 0, [[0.2, 87.2], [0.62, 87.6], [0.8, 88.2], [0.6, 88.8], [0.1, 89.1], [0.09, 91.2]], 10); k.beam(GOLD, [-0.55, 0, 90.4], [0.55, 0, 90.4], 0.14);
    // A stair tower on each corner.
    for (const [x, y] of [[-14.5, -14.5], [14.5, -14.5], [14.5, 14.5], [-14.5, 14.5]]) k.placed(() => {
      const c = [0, 0]; s.skin(ROOF, [[4.6, 26.5], [3.9, 29], [3.3, 31.5], [2.9, 34]].map(([r, h]) => k.corners(cut(c, r, r * 0.45), h)), { cap: false });
      const shaft = cut(c, 2.7, 0.9); for (const f of sides(shaft)) { k.wall(STONE, f, -f.long / 2, f.long / 2, 34, 41, 0, f.long > 2 ? [k.light(f, 0, 1.4, 34.8, 37.6, { deep: 0.3 })] : []); if (f.long > 2) { k.porthole(PALE, f, 0, 39.4, 0.62); k.gable(PALE, f, 0, 3.4, 41, 1.3, 0.4, true); } }
      k.cornice(PALE, shaft, 40.6, 0.6, 0.45); k.lathe(PALE, c, 8, [[2.3, 41.2], [1.7, 42.6], [1.3, 43.4], [1.75, 44.2], [1.9, 45.2], [1.6, 46.3], [0.9, 47], [1.0, 47.4], [0.55, 48.2], [0.65, 48.8], [0.3, 49.4], [0.42, 50], [0.1, 50.9]]);
    }, { at: [x, y], turn: (Math.atan2(y, x) * 180) / PI + 45 });
    await save(k, "frauenkirche", "Frauenkirche", "w23040893", { at, turn }, "The church was destroyed in 1945 and built again from 1994 to 2005 to George Bähr's old design. The form follows two photos from before 1900, of the church that was lost: the windows, pilasters and gables are simplified from them. The outline is OpenStreetMap's, and the widths of the bell, the roof, the lantern and the stair towers at each height are measured in the surface model of 2024, so on the church that stands today. Newer photos gave only the colors of the stone.");
  },

  // The Kronentor and the long gallery on both sides of it. x runs from the moat to the courtyard, and y along the moat.
  async gate() {
    const k = tools(), { s } = k, STONE = "ashlar #b9a67f", PALE = "stone #c9b78f", DARK = "stone #7b6f5b", COPPER = "copper #3f4b45", at = [411197.5, 5656448.5], turn = 31, TOP = 8.4;
    // The gallery is one story of tall arched windows, with a railing and small figures on its flat roof. It bends a little at the gate.
    const wing = (q) => {
      const y0 = 4.4, y1 = q > 0 ? 62.6 : 64.6, x0 = q > 0 ? [-3.9, -2.8] : [-4, -5.1], x1 = q > 0 ? [3.7, 5.2] : [3.6, 2.6], n = 14, plan = q > 0 ? [[x0[0], y0], [x1[0], y0], [x1[1], y1 - 11], [x0[1] + 0.4, y1 - 11 + 11], [x0[1], y1]] : [[x1[1], -y1 + 11], [x1[0], -y0], [x0[0], -y0], [x0[1], -y1]];
      const quad = q > 0 ? [[x0[0], y0], [x1[0], y0], [x1[1], y1 - 10.6], [x0[1], y1 - 10.6]] : [[x0[1], -y1 + 10.6], [x1[1], -y1 + 10.6], [x1[0], -y0], [x0[0], -y0]];
      sides(quad).forEach((f, i) => {
        if (i % 2 === 0) { k.pane(STONE, f, -f.long / 2, f.long / 2, i === (q > 0 ? 0 : 2) ? 0 : -3, TOP, 0); return; }
        const step = f.long / n, moat = i === 3, low = moat ? -4.2 : -1.8, foot = moat ? 3 : 1.9; k.wall(STONE, f, -f.long / 2, f.long / 2, low, TOP, 0, Array.from({ length: n }, (_, j) => k.light(f, -f.long / 2 + step * (j + 0.5), 2.35, foot + 0.2, 6.6, { deep: 0.6, across: 3, step: 1.1, bar: "paint #45584c" })));
        for (let j = 0; j <= n; j++) k.pilaster(PALE, f, max(-f.long / 2 + 0.5, min(f.long / 2 - 0.5, -f.long / 2 + step * j)), 0.75, foot, 7.2, 0.3);
        k.block(PALE, f, -f.long / 2, f.long / 2, foot - 0.4, foot, 0, 0.35); k.block(PALE, f, -f.long / 2, f.long / 2, 7.2, 7.5, 0, 0.3); k.block(PALE, f, -f.long / 2, f.long / 2, 7.9, TOP, 0, 0.75);
        for (let j = 0; j < n; j++) { const u = -f.long / 2 + step * j; k.balusters(DARK, f, u + 0.35, u + step - 0.35, TOP, 1.05, 0.25); k.block(DARK, f, u - 0.4, u + 0.4, TOP, TOP + 1.2, -0.45, 0.3); if (j % 2) { const [x, h, z] = f.at(u, TOP + 1.2, -0.08); k.figure(PALE, x, -z, h, 1.7); } }
      });
      k.lid("stone #a89f8c", quad, TOP + 0.05);
    };
    wing(1); wing(-1);
    // The wall of the moat, up to a narrow terrace in front of the gallery, 2.9 m above the courtyard in the surface model. Its edge is the moat's on the map. Before the gate it is only as high as the courtyard, and the bridge ends there.
    k.solid(DARK, [[-7.3, -8], [0, -8], [0, 8], [-6.7, 8]], -4.6, 0.03); k.solid(DARK, [[-6.6, 8], [-3, 8], [-2.4, 48.5], [-3.4, 48.5]], -4.6, 2.6); k.solid(DARK, [[-11, -50], [-4.4, -50], [-3.4, -8], [-8, -8]], -4.6, 2.6);
    // The gate: four corner piers with columns, two stories of open arches, and the crown on top.
    const G = 4.55, pier = 2.35, LOWER = [0, 9.2], UPPER = [9.4, 16.2];
    const story = ([y0, y1], g, p, { spring, rise, open, base }) => {
      for (const i of [-1, 1]) for (const j of [-1, 1]) { const c = [i * (g - p / 2), j * (g - p / 2)]; k.solid(STONE, box(c[0] - p / 2, c[0] + p / 2, c[1] - p / 2, c[1] + p / 2), y0, y1); }
      sides(box(-g, g, -g, g)).forEach((f, i) => {
        const moat = i % 2 === 1; k.arch(STONE, f, 0, open, spring, rise, y1, -1.1, 0); both((q) => { if (g - p > open / 2) k.block(STONE, f, q > 0 ? open / 2 : -(g - p), q > 0 ? g - p : -open / 2, y0, y1, -1.1, 0); });
        k.hoop(PALE, f, [0, spring], [[open / 2 + 0.45, 0.02], [open / 2 + 0.45, 0.22], [open / 2, 0.22], [open / 2, 0]], 14, 0, 0.5);
        // Columns in front of the piers, two at a time on the ground floor.
        both((q) => { for (const u of moat ? [open / 2 + 0.75, open / 2 + 1.75] : [open / 2 + 1.3]) { const [x, , z] = f.at(q * u, 0, 0.45); k.solid(STONE, box(x - 0.55, x + 0.55, -z - 0.55, -z + 0.55), y0, y0 + base); k.column(PALE, x, -z, y0 + base, y1 - 1.7, 0.4, DARK); k.solid(PALE, box(x - 0.6, x + 0.6, -z - 0.6, -z + 0.6), y1 - 1.7, y1 - 0.9); } });
      });
      k.cornice(PALE, box(-g, g, -g, g), y1 - 1.0, 1.0, 1.35); k.lid(STONE, box(-g, g, -g, g), y1 - 0.02); k.lid(STONE, box(-g, g, -g, g), y1 - 1.2, true);
    };
    story(LOWER, G, pier, { spring: 5.4, rise: 1.75, open: 3.5, base: 2.1 }); story(UPPER, G - 0.35, pier - 0.4, { spring: 13.1, rise: 1.7, open: 3.4, base: 0.6 });
    sides(box(-G, G, -G, G)).forEach((f) => { both((q) => { k.gable(PALE, f, q * 2.9, 2.6, LOWER[1], 0.9, 1.1, true); k.gable(PALE, f, q * 2.75, 2.5, UPPER[1], 1.0, 0.9, true); const [x, , z] = f.at(q * 3.9, 0, -0.4); k.figure(PALE, x, -z, UPPER[1] + 1.1, 1.8); }); k.block(DARK, f, -0.9, 0.9, 7.2, 9.6, 0.1, 0.7); k.block(DARK, f, -1.25, 1.25, 15.2, 18.2, -0.4, 0.5); k.gable(DARK, f, 0, 2.9, 18.2, 0.8, 0.6, true); });
    k.solid(STONE, box(-3.7, 3.7, -3.7, 3.7), UPPER[1], 17.4);
    // The onion of copper with eight gold leaves, then the eagles as plain wings and the crown.
    const OCT = 8, onion = [[3.3, 17.4], [3.15, 18.1], [3.35, 18.6], [3.75, 19.4], [3.95, 20.3], [3.85, 21.2], [3.4, 22.1], [2.6, 22.7], [1.75, 23.1], [1.4, 23.8], [1.35, 24.3], [1.55, 24.6], [1.55, 24.9], [1.15, 25.1], [1.15, 25.9], [1.75, 26.2], [1.75, 26.5], [1.1, 26.9]];
    k.lathe(COPPER, [0, 0], OCT, onion); k.lathe(GOLD, [0, 0], OCT, [[3.2, 18.05], [3.45, 18.25], [3.4, 18.55]], 0, false); k.lathe(GOLD, [0, 0], OCT, [[1.72, 23.12], [1.5, 23.6]], 0, false);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, leaf = onion.slice(3, 8).map(([r, h]) => [r / cos(PI / 8) + 0.1, h]), wide = [0.2, 0.55, 0.65, 0.5, 0.22], at2 = (r, h, w) => [r * cos(a) - w * sin(a), h, -(r * sin(a) + w * cos(a))]; for (let j = 0; j + 1 < leaf.length; j++) both((q) => { const A = at2(leaf[j][0], leaf[j][1], 0), B = at2(leaf[j + 1][0], leaf[j + 1][1], 0), C = at2(leaf[j + 1][0] - wide[j + 1] * 0.34, leaf[j + 1][1], q * wide[j + 1]), D = at2(leaf[j][0] - wide[j] * 0.34, leaf[j][1], q * wide[j]); if (q > 0) s.quad(GOLD, A, D, C, B); else s.quad(GOLD, A, B, C, D); }); }
    for (let i = 0; i < 4; i++) k.placed(() => { k.turned(GOLD, 1.2, 0, [[0.2, 26.9], [0.34, 27.3], [0.2, 27.9], [0.05, 28.1]], 6); both((q) => { k.beam(GOLD, [1.25, 0, 27.3], [1.25, q * 0.75, 27.9], 0.12, 0.6); }); }, { at: [0, 0], turn: i * 90 + 45 });
    k.lathe(GOLD, [0, 0], 8, [[0.75, 26.9], [0.6, 28.2], [0.62, 28.5], [0.9, 28.8], [0.95, 29.2], [0.8, 29.25]]); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, q = [[0.9, 29.2], [1.2, 29.8], [0.9, 30.4], [0.2, 30.3]]; for (let j = 0; j < 3; j++) k.beam(GOLD, [q[j][0] * cos(a), q[j][0] * sin(a), q[j][1]], [q[j + 1][0] * cos(a), q[j + 1][0] * sin(a), q[j + 1][1]], 0.2); }
    k.turned(GOLD, 0, 0, [[0.1, 30.1], [0.28, 30.4], [0.1, 30.7]], 8); k.beam(GOLD, [0, 0, 30.6], [0, 0, 31.4], 0.12); k.beam(GOLD, [0, -0.3, 31.1], [0, 0.3, 31.1], 0.12);
    await save(k, "kronentor", "Zwinger", "r4283218", { at, turn, more: { open: true, partly: true, replaces: ["w192745235", "w192745237", "w23039955"] } }, "Drawn after Matthäus Daniel Pöppelmann's gate as a photo of 1890 to 1905 and newer ones show it. The outline is OpenStreetMap's, and the heights of the gallery, the gate, the onion and the crown are measured in the surface model of 2024. The arches, columns, ornaments and colors are estimated from the photos. The figures are only simple shapes.");
  },

  // Dresden Cathedral, the former Court Church. x runs along the nave to the tower on the river side.
  async cathedral() {
    const k = tools(), { s } = k, STONE = "ashlar #b39c74", PALE = "stone #c2ab80", DARK = "ashlar #6d6150", SOOT = "stone #5f5546", at = [411504.06, 5656532.96], turn = 25;
    const EAVES = 17, RAIL = 19.4, half = [[46.6, 3.4], [44.2, 7], [39.6, 10.2], [41.5, 16], [34.3, 23.7], [27, 23.8], [26.6, 26.6], [-27.3, 26.6], [-27.6, 23.8], [-34.4, 23.7], [-41.5, 16.4], [-40.3, 10.5], [-44.6, 6.8], [-47, 1.8]], aisle = mirrored(half);
    /** One bay between two pilasters: a tall window, and a round one above it. */
    const bay = (f, u, w, { door = false } = {}) => [k.light(f, u, w, 4.2, 9.6, { deep: 0.55, step: 1.05, across: 3 }), ...(door ? [k.light(f, u, 1.7, 0.3, 3.4, { rise: 0, glass: "wood #5b4636", step: 9 })] : [])];
    for (const f of sides(aisle)) {
      const L = f.long / 2, long = L > 20, mids = long ? [-23.6, -17.9, -10.8, -3.6, 3.6, 10.8, 17.9, 23.6] : L > 3.2 ? [0] : [], front = f.mid[0] > 43;
      k.wall(STONE, f, -L, L, 0, EAVES, 0, front && L < 3.5 ? [k.light(f, 0, 3, 0.3, 6.2, { glass: "wood #5b4636", step: 9 })] : mids.flatMap((u) => bay(f, u, 2.3, { door: long && abs(u) > 20 })));
      for (const u of mids) if (!front || L > 3.5) { k.porthole(PALE, f, u, 12.4, 0.95, 0.75); k.gable(PALE, f, u, 3.6, 10.1, 0.8, 0.45, true); }
      for (const u of long ? [-26, -21, -14.4, -7.2, 0, 7.2, 14.4, 21, 26] : L > 1.5 ? [-L + 0.75, L - 0.75] : [0]) k.pilaster(L > 3 && !long ? PALE : f.mid[0] > 38 ? DARK : PALE, f, u, L > 1.5 ? 1.35 : 0.9, 1.7, 14.2, 0.4);
      // The railing on the roof, with a saint over each pilaster.
      const posts = long ? [-26, -14.4, -7.2, 0, 7.2, 14.4, 26] : L > 2.2 ? [-L + 0.6, L - 0.6] : [0]; for (let i = 0; i + 1 < posts.length; i++) k.balusters(DARK, f, posts[i] + 0.7, posts[i + 1] - 0.7, EAVES + 0.2, 2, 0.1);
      for (const u of posts) { k.block(STONE, f, u - 0.75, u + 0.75, EAVES, RAIL + 0.2, -0.9, 0.2); if (L > 2.2 && !(f.mid[0] > 42)) { const [x, h, z] = f.at(u, RAIL + 0.2, -0.35); k.figure(SOOT, x, -z, h, 3.3); } }
    }
    k.ledge(STONE, aisle, [[0, 0], [0.45, 0], [0.45, 1.5], [0, 1.8]]); k.cornice(PALE, aisle, 14.2, 0.7, 0.4); k.cornice(STONE, aisle, 15.7, 1.3, 1.15);
    // The nave stands free above the aisles. Its walls bend inward at both ends.
    const X = -1, nave = mirrored([[28.6, 3.2], [26.4, 7.6], [21, 11.6], [17, 12.3], [-17, 12.3], [-21, 11.6], [-26.4, 7.6], [-28.6, 3.2]].map(([x, y]) => [x + X, y])), NAVE = 36.6;
    const inner = grow(aisle, -1.1), N = nave.length;
    k.lid(LEAD, inner, EAVES + 0.6);
    // The aisle roof: from the outer walls up to the foot of the nave.
    { const n = 72, hit = (plan, a) => { const d = [cos(a), sin(a)]; let far = 0; plan.forEach((p, i) => { const q = plan[(i + 1) % plan.length], e = [q[0] - p[0], q[1] - p[1]], w = d[0] * e[1] - d[1] * e[0]; if (abs(w) < 1e-9) return; const t = (p[0] * e[1] - p[1] * e[0]) / w, v = (p[0] * d[1] - p[1] * d[0]) / w; if (t > 0 && v >= -1e-6 && v <= 1 + 1e-6) far = max(far, t); }); return [far * d[0], far * d[1]]; }, turnBy = (i) => { const a = ((i + 0.5) / n) * 2 * PI; return Math.atan2(sin(a) * 26, cos(a) * 44); }, ringOf = (plan, h) => Array.from({ length: n }, (_, i) => { const [x, y] = hit(plan, turnBy(i)); return [x, h, -y]; }); s.skin(LEAD, [ringOf(inner, EAVES + 0.7), ringOf(grow(nave, 1.6), 22.9), ringOf(grow(nave, 0.2), 23.9)], { cap: false }); }
    for (const f of sides(nave)) {
      const L = f.long / 2, long = L > 10, mids = long ? [-14.4, -7.2, 0, 7.2, 14.4] : L > 2.2 ? [0] : [];
      k.wall(STONE, f, -L, L, 21, NAVE, 0, mids.map((u) => k.light(f, u, 2.3, 26, 31, { deep: 0.6, step: 0.9, across: 3 }))); for (const u of mids) { k.porthole(PALE, f, u, 33.2, 0.9); k.gable(PALE, f, u, 3.6, 31.4, 0.7, 0.4, true); }
      const posts = long ? [-16.4, -10.8, -3.6, 3.6, 10.8, 16.4] : [-L + 0.5, L - 0.5]; for (const u of posts) { k.pilaster(PALE, f, u, 1.25, 24, 35, 0.4, SOOT); k.block(STONE, f, u - 0.6, u + 0.6, NAVE, 39.4, -0.8, 0.15); }
      for (let i = 0; i + 1 < posts.length; i++) k.balusters(DARK, f, posts[i] + 0.6, posts[i + 1] - 0.6, NAVE + 0.2, 2.2, 0.05);
      for (const u of long ? posts : [L - 0.5]) { const [x, h, z] = f.at(u, 39.4, -0.3); k.figure(SOOT, x, -z, h, 3.2); }
    }
    k.cornice(STONE, nave, 35, 1.6, 1.0);
    { const low = grow(nave, -0.9), top = low.map(([x, y]) => [max(-19, min(17.5, x)), max(-0.15, min(0.15, y))]); k.lid(LEAD, low, NAVE + 0.2); s.skin(LEAD, [k.corners(low, NAVE + 0.3), k.corners(top, 43.1)], { cap: true }); }
    // The tower on the river side, three open stages above the church, with columns at its cut corners.
    const c = [40.8, 0], stage = (h, y0, y1, w, spring, m, glazed) => {
      const plan = cut(c, h, h * 0.42), rise = w / 2, t = 1.3;
      for (const f of sides(plan)) {
        const L = f.long / 2, main = f.long > h; if (!main) { k.pane(m, f, -L, L, y0, y1, 0); k.pane(m, { ...f, at: (u, y, d = 0) => f.at(-u, y, d) }, -L + 0.8, L - 0.8, y0, y1, -t); continue; }
        if (glazed) k.wall(m, f, -L, L, y0, y1, 0, [k.light(f, 0, w, y0 + 2.4, spring + rise, { deep: 0.7, across: 3 })]); else {
          k.arch(m, f, 0, w, spring, rise, y1, -t, 0); both((q) => k.block(m, f, q > 0 ? w / 2 : -L, q > 0 ? L : -w / 2, y0, y1, -t, 0)); k.block(m, f, -w / 2, w / 2, y0, y0 + 1.5, -t * 0.6, 0);
          k.hoop(SOOT, f, [0, spring], [[w / 2 + 0.35, 0.02], [w / 2 + 0.35, 0.2], [w / 2, 0.2], [w / 2, 0]], 12, 0, 0.5);
        }
      }
      // Two columns on each cut corner and one at each side of the arch carry a ledge that steps out over them.
      for (const f of sides(plan)) if (f.long < h) both((q) => { const [x, , z] = f.at(q * f.long * 0.36, 0, 0.5); k.solid(m, box(x - 0.6, x + 0.6, -z - 0.6, -z + 0.6), y0, y0 + 1.3); k.column(m, x, -z, y0 + 1.3, y1 - 1.7, 0.46, SOOT); k.solid(m, box(x - 0.7, x + 0.7, -z - 0.7, -z + 0.7), y1 - 1.7, y1); });
      k.cornice(m, plan, y1 - 1.4, 1.4, 1.2); k.lid(LEAD, plan, y1); k.lid(m, plan, y1 - 1.45, true);
    };
    const foot = cut(c, 6.8, 2.6); for (const f of sides(foot)) k.pane(DARK, f, -f.long / 2, f.long / 2, EAVES - 1, 21, 0); k.lid(DARK, foot, 21);
    stage(6.5, 21, 34.2, 3.4, 29, "ashlar #8d7b5f", true); stage(5.5, 34.6, 48.4, 3.0, 43.6, DARK); stage(4.0, 49.6, 63, 2.3, 58.8, DARK);
    for (const [h, y] of [[6.3, 34.2], [5.2, 48.4]]) for (const f of sides(cut(c, h, h * 0.42))) if (f.long < h) both((q) => { const [x, , z] = f.at(q * f.long * 0.36, 0, 0.4); k.solid(DARK, box(x - 0.55, x + 0.55, -z - 0.55, -z + 0.55), y, y + 1.4); k.figure(SOOT, x, -z, y + 1.4, 3); }); else k.balusters(DARK, f, -f.long / 2, f.long / 2, y, 1.3, 0.3);
    k.solid(DARK, cut(c, 4.9, 2), 48.4, 49.8);
    { const top = cut(c, 3.5, 1.4); for (const f of sides(top)) { k.pane(DARK, f, -f.long / 2, f.long / 2, 63, 66, 0); if (f.long > 3) { k.porthole(SOOT, f, 0, 64.7, 0.6); k.gable(SOOT, f, 0, 3.4, 65.6, 1.1, 0.4, true); } else { const [x, , z] = f.at(0, 0, 0.4); k.turned(GREEN, x, -z, [[0.5, 63.2], [0.3, 64], [0.65, 65], [0.35, 66.2], [0.5, 66.8], [0.05, 67.6]], 7); } } k.cornice(DARK, top, 65.6, 0.6, 0.4); k.lid(DARK, top, 66.2); }
    k.lathe(GREEN, c, 16, [[2.7, 66.2], [2.5, 67], [3.1, 68], [3.3, 69.2], [3.1, 70.6], [2.4, 72], [1.5, 73.2], [0.95, 74.4], [0.75, 77.2], [1.05, 77.7], [1.0, 78.6], [0.5, 79.3], [0.35, 80.4]]); k.ball(c, 80, 81.6, 0.85, 85.6, { flag: 0 }); k.beam(GOLD, [c[0], -0.75, 84.6], [c[0], 0.75, 84.6], 0.16);
    await save(k, "dresden-cathedral", "Dresden Cathedral", "w14879154", { at, turn }, "Gaetano Chiaveri's church. The outline is OpenStreetMap's. The heights of the roofs and of each stage of the tower are measured in the surface model of 2024, and the ledges fit the section drawing in Die Bauten von Dresden (1878). Windows, columns, ornaments and colors are estimated from photos, and the saints on the roof are only simple shapes.");
  },

  // The Yenidze, a cigarette factory of 1909. x runs along the railway to the northeast, and y toward the street.
  async factory() {
    const k = tools(), { s } = k, WALL = "plaster #e3dccb", ROSE = "brick #cf9c8c", TILE = "tile #5f8443", CREST = "stone #a9a08c", STONE = "stone #cfc6b2", at = [410766.69, 5657148.73], turn = 56, TOP = 24.6;
    const plan = [[-19.2, -14], [-17.7, -7.6], [-15.6, -6.7], [38, -6.9], [38, 13.3], [-30.2, 13.2], [-34.6, 9.6], [-38.6, -10]], CREAM = "plaster #ddd3bd";
    /** A row of teeth like small trees along the edge of the roof. */
    const crest = (f, u0, u1, y, d = 0) => { const n = max(1, round((u1 - u0) / 1.15)), w = (u1 - u0) / n; k.block(CREST, f, u0, u1, y, y + 0.35, d - 0.3, d + 0.1); for (let i = 0; i < n; i++) { const u = u0 + w * (i + 0.5); k.slab(CREST, f, [[u - 0.42, y + 0.35], [u + 0.42, y + 0.35], [u + 0.2, y + 0.7], [u + 0.36, y + 0.95], [u, y + 1.4], [u - 0.36, y + 0.95], [u - 0.2, y + 0.7]], d - 0.22, d - 0.02); } };
    const FLOORS = [[1.2, 3.6, 0], [5.0, 7.7, 0], [8.7, 11.2, 0], [12.2, 14.8, 1], [15.8, 18.4, 1], [19.6, 22.4, 1]];
    for (const f of sides(plan)) {
      const L = f.long / 2, bays = max(1, round(f.long / 6.4)), step = f.long / bays, holes = [];
      if (f.long < 3) { k.pane(WALL, f, -L, L, 0, TOP, 0); continue; }
      for (let b = 0; b < bays; b++) { const u = -L + step * (b + 0.5); for (const [y0, y1, round2] of FLOORS) for (const v of [-1.65, 0, 1.65]) if (abs(v) + 0.7 < step / 2 - 0.5) holes.push(k.light(f, u + v, 1.2, y0, y1, { rise: round2 ? 0.62 : 0, deep: 0.35, step: 1.3, bar: "paint #e9e6de", side: ROSE })); }
      k.wall(WALL, f, -L, L, 0, TOP, 0, holes);
      // Bands of rose brick on the ground floor and on the strips between the windows.
      for (let y = 0.4; y < 4.4; y += 1.1) for (const [a, b] of Array.from({ length: bays + 1 }, (_, i) => [max(-L, -L + step * i - 0.75), min(L, -L + step * i + 0.75)])) k.block(ROSE, f, a, b, y, y + 0.5, 0, 0.06);
      for (let i = 0; i <= bays; i++) { const u = max(-L + 0.6, min(L - 0.6, -L + step * i)); k.block(WALL, f, u - 0.6, u + 0.6, 4.6, TOP, 0, 0.18); for (let y = 5.4; y < TOP - 1; y += 1.5) k.block(ROSE, f, u - 0.62, u + 0.62, y, y + 0.6, 0, 0.21); }
      for (let b = 0; b < bays; b++) for (const y of [11.75, 15.35, 19.0]) k.block(STONE, f, -L + step * b + 0.7, -L + step * (b + 1) - 0.7, y, y + 0.22, 0, 0.16);
      k.block(STONE, f, -L, L, 4.4, 4.7, 0, 0.3); k.block(STONE, f, -L, L, TOP - 1.2, TOP, 0, 0.45); k.row(CREST, f, -L, L, 0.7, 0.35, TOP - 1.7, TOP - 1.2, 0, 0.3); crest(f, -L, L, TOP, 0.45);
    }
    // The green mansard roof, with a flat top.
    { const low = grow(plan, -0.5), high = grow(plan, -2.6); k.lid("metal #8d9189", high, 26.7); s.skin(TILE, [k.corners(low, TOP), k.corners(high, 26.7)], { cap: false }); for (const f of sides(high)) if (f.long > 3) { crest(f, -f.long / 2, f.long / 2, 26.6, 0.1); const n = round(f.long / 4.4); for (let i = 0; i < n; i++) { const u = -f.long / 2 + (f.long / n) * (i + 0.5); k.block(WALL, f, u - 0.75, u + 0.75, TOP + 0.3, 26.5, 0, 1.6); k.pane(GLASS, f, u - 0.42, u + 0.42, TOP + 0.6, 26.2, 1.63); k.gable(ROSE, f, u, 1.7, 26.2, 0.5, 1.75, true); } } }
    // The block under the dome, four slim towers at its corners, and the dome of dark glass in metal ribs.
    const D = [17.75, 3.1]; k.solid(WALL, box(D[0] - 9.6, D[0] + 9.6, -7.3, 13.7), TOP - 0.5, 28); for (const f of sides(box(D[0] - 9.6, D[0] + 9.6, -7.3, 13.7))) crest(f, -f.long / 2, f.long / 2, 28, 0.1);
    k.lathe(CREAM, D, 8, [[9.4, 28], [9.3, 30.6], [9.1, 32.6]], 22.5, false); k.lathe(CREAM, D, 32, [[9.2, 32.4], [9.15, 34.9], [9.3, 35.1]], 0, true); for (const f of sides(ngon(D, 9.17, 24))) { k.face(GLASS, f, k.arched(0, 1.1, 33, 34.6, 0.55, 6), 0.06); k.hoop(STONE, f, [0, 34.05], [[0.72, 0.03], [0.72, 0.12], [0.55, 0.12]], 8, 0, 0.5); }
    const dome = [[9.2, 35], [9.15, 37], [9.05, 39], [8.95, 41], [8.75, 43], [8.4, 44.7], [7.85, 46.2], [7.1, 47.4], [6.2, 48.4], [5.1, 49.6], [4.0, 50.8], [2.9, 52], [1.9, 53], [0.9, 53.8]], RIBS = 32;
    s.skin("glass #4a3d35", dome.slice(0, 5).map(([r, h]) => k.corners(ngon(D, r, RIBS), h)), { cap: false }); s.skin("metal #5b554e", dome.slice(4).map(([r, h]) => k.corners(ngon(D, r, RIBS), h)), { cap: true });
    for (let i = 0; i < RIBS; i++) { const a = ((i + 0.5) / RIBS) * 2 * PI, spot = ([r, h]) => [D[0] + (r + 0.06) * cos(a), D[1] + (r + 0.06) * sin(a), h]; for (let j = 0; j + 1 < dome.length - 2; j++) k.beam("metal #2f2d2b", spot(dome[j]), spot(dome[j + 1]), 0.14); }
    for (const [r, h] of dome.slice(0, 6)) k.lathe("metal #2f2d2b", D, RIBS, [[r + 0.02, h - 0.1], [r + 0.12, h - 0.07], [r + 0.12, h + 0.07], [r, h + 0.1]], 0, false);
    k.turned(GOLD, ...D, [[0.95, 53.7], [0.5, 54.1], [0.45, 55], [0.75, 55.4], [0.8, 56.1], [0.5, 56.2]], 10); k.turned("metal #6f7376", ...D, [[0.05, 56.1], [0.03, 58.2]], 4);
    const slim = (x, y, top) => { k.lathe(STONE, [x, y], 8, [[0.9, TOP - 3], [1.35, TOP - 0.8], [1.45, TOP + 1.4], [1.45, TOP + 2.6], [0.95, TOP + 2.7], [0.95, top - 7.2], [1.15, top - 6.9], [1.15, top - 6.2], [0.7, top - 6.1], [0.65, top - 4.6], [0.85, top - 4.4], [0.35, top - 1.8]]); k.turned(GREEN, x, y, [[0.33, top - 1.8], [0.1, top - 0.3], [0.16, top - 0.15], [0.02, top]], 6); };
    for (const [x, y] of [[8.4, 13.4], [27.2, 13.4], [27.2, -7]]) { k.lathe(WALL, [x, y], 8, [[1.0, 0], [1.0, TOP - 3]], 0, false); for (let h = 1; h < TOP - 3; h += 1.5) k.lathe(ROSE, [x, y], 8, [[1.0, h], [1.04, h + 0.02], [1.04, h + 0.6], [1.0, h + 0.62]], 0, false); slim(x, y, 40.6); }
    for (const [x, y] of [[37.6, 12.6], [37.6, -6.2], [-19, -13.4], [-38, -9.6]]) slim(x, y, 35.4);
    // The small dome over the corner toward the bridge.
    { const c = [-30.4, 8.4]; k.solid(WALL, cut(c, 3, 1.1), TOP - 1, 29.4); k.lathe(CREAM, c, 16, [[2.8, 29.4], [2.7, 31]], 0, true); k.lathe(CREST, c, 16, [[2.95, 31], [2.95, 31.2], [2.8, 31.2]], 0, false); k.lathe("metal #45443f", c, 16, [[2.85, 31.2], [2.8, 32], [2.3, 33.1], [1.4, 33.9], [0.2, 34.3]]); k.ball(c, 34, 35, 0.22, 35.3, { flag: 0 }); }
    // The chimney, dressed as a minaret with bands of red and yellow brick.
    { const c = [7.35, -9.55]; k.lathe("brick #cdb98d", c, 12, [[2.5, 0], [2.4, 4], [2.1, 4.4], [2.0, 27.2]], 0, false); for (let h = 5; h < 27; h += 1.5) { k.lathe("brick #b4684f", c, 12, [[2.02, h], [2.12, h + 0.02], [2.12, h + 0.6], [2.02, h + 0.62]], 0, false); } for (const [r, y] of [[2.0, 27], [1.75, 38.4]]) k.lathe(STONE, c, 8, [[r, y - 1.2], [r + 0.85, y + 0.8], [r + 0.85, y + 2.6], [r - 0.2, y + 2.6]], 0, true);
      k.lathe("brick #cdb98d", c, 12, [[1.75, 29.4], [1.6, 38]], 0, false); for (let h = 30; h < 37.5; h += 1.4) k.lathe("brick #b4684f", c, 12, [[1.74, h], [1.8, h + 0.02], [1.8, h + 0.55], [1.7, h + 0.57]], 0, false); k.lathe("brick #cdb98d", c, 12, [[1.5, 40.8], [1.42, 48]], 0, false); for (let h = 41.4; h < 47.5; h += 1.4) k.lathe("brick #b4684f", c, 12, [[1.52, h], [1.58, h + 0.02], [1.58, h + 0.55], [1.5, h + 0.57]], 0, false);
      k.lathe(STONE, c, 12, [[1.42, 47.8], [2.0, 49], [2.0, 49.3], [1.35, 49.3], [1.3, 55], [1.75, 56.4], [1.75, 56.9], [1.2, 56.9]]); for (const f of sides(ngon(c, 1.95, 12))) k.block("metal #44525c", f, -f.long / 2, f.long / 2, 50.2, 50.3, -0.05, 0.02);
      const cage = [[1.3, 56.9], [1.75, 58.1], [1.7, 58.9], [1.1, 60], [0.3, 61.1], [0.12, 61.7]]; for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI; for (let j = 0; j + 1 < cage.length; j++) k.beam("metal #44525c", [c[0] + cage[j][0] * cos(a), c[1] + cage[j][0] * sin(a), cage[j][1]], [c[0] + cage[j + 1][0] * cos(a), c[1] + cage[j + 1][0] * sin(a), cage[j + 1][1]], 0.09); } k.turned("metal #44525c", ...c, [[0.12, 61.5], [0.06, 62]], 5); }
    await save(k, "yenidze", "Yenidze", "w33719917", { at, turn, more: { replaces: ["w225824610", "w33778686"] } }, "Martin Hammitzsch's factory of 1909. The outline is OpenStreetMap's. The heights of the roofs, the dome with its curve, the small dome and the chimney are measured in the surface model of 2024. The windows, bands, battlements, slim towers and colors are estimated from photos. The writing on the dome is left out.");
  },

  // The Loschwitz Bridge, called the Blue Wonder. x runs along it from the southwest bank to Loschwitz, and y across it.
  async bridge() {
    const k = tools(), BLUE = "paint #8fb0bd", DEEP = "paint #7ea1b0", ROAD = "concrete #77797a", PATH = "wood #8d8270", STONE = "ashlar #a8987a", at = [416601.65, 5656434.75], turn = 30.855, L = 136, WATER = 105.9, HALF = 6.3;
    // Heights above the river, measured every 4 m along the bridge.
    const deck = (x) => { const t = abs(x) / L; return 13.2 - 2.2 * t ** 2.2; }, TOWER = 72.4, chordIn = [[TOWER, 36.6], [64, 31.5], [56, 27.6], [48, 24.4], [40, 21.5], [32, 18.7], [24, 16.6], [16, 15.6]], chordOut = [[TOWER, 36.6], [80, 32.9], [88, 28.8], [96, 25.2], [104, 21.8], [112, 18.6], [118, 15.4]];
    const N = 34; for (let i = 0; i < N; i++) { const a = -L + (2 * L * i) / N, b = -L + (2 * L * (i + 1)) / N; k.beam(ROAD, [a, 0, deck(a) - 0.2], [b, 0, deck(b) - 0.2], 10.4, 0.4); both((q) => { k.beam(PATH, [a, q * 8.3, deck(a) - 0.12], [b, q * 8.3, deck(b) - 0.12], 2.9, 0.24); k.beam(BLUE, [a, q * HALF, deck(a) - 0.75], [b, q * HALF, deck(b) - 0.75], 0.45, 1.5); k.beam(BLUE, [a, q * 9.7, deck(a) + 1.05], [b, q * 9.7, deck(b) + 1.05], 0.1); k.beam(BLUE, [a, q * 9.7, deck(a) + 0.5], [b, q * 9.7, deck(b) + 0.5], 0.06); k.beam(BLUE, [a, q * 9.7, deck(a)], [a, q * 9.7, deck(a) + 1.05], 0.09); }); k.beam(DEEP, [a, -9.4, deck(a) - 0.7], [a, 9.4, deck(a) - 0.7], 0.35, 0.8); }
    // The low railing where the middle of the bridge has no truss.
    both((q) => { k.beam(BLUE, [-16, q * HALF, 14.9], [16, q * HALF, 14.9], 0.4, 0.5); for (let x = -14; x <= 14; x += 4) k.beam(BLUE, [x, q * HALF, 13], [x, q * HALF, 15], 0.2); });
    for (const side of [-1, 1]) {
      for (const chord of [chordIn, chordOut]) both((q) => {
        const y = q * HALF;
        chord.forEach(([x, h], i) => {
          const next = chord[i + 1], X = side * x; if (i) k.beam(BLUE, [X, y, deck(X) - 0.4], [X, y, h], 0.32, 0.4);
          if (!next) { k.beam(BLUE, [X, y, h], [side * (chord === chordIn ? 12 : 121), y, deck(X) + 0.9], 0.5, 0.6); return; }
          const Y = side * next[0]; k.beam(BLUE, [X, y, h], [Y, y, next[1]], 0.6, 0.75);
          // Two slanted bars in each part, and a second line of steel halfway up near the tower.
          const mid = (X + Y) / 2; k.beam(BLUE, [X, y, h - 0.4], [mid, y, deck(mid) - 0.3], 0.26, 0.34); k.beam(BLUE, [mid, y, deck(mid) - 0.3], [Y, y, next[1] - 0.3], 0.26, 0.34);
          if (i < 4) { const low = (v, z) => deck(v) + (z - deck(v)) * 0.52; k.beam(BLUE, [X, y, low(X, h)], [Y, y, low(Y, next[1])], 0.24, 0.28); }
        });
      });
      // Bars across the road, high enough for a bus, with crosses between them.
      for (const chord of [chordIn, chordOut]) chord.forEach(([x, h], i) => { if (!i || h < 20.5) return; const X = side * x, p = chord[i - 1]; k.beam(BLUE, [X, -HALF, h - 0.2], [X, HALF, h - 0.2], 0.3, 0.45); k.beam(BLUE, [X, -HALF, h - 0.3], [side * p[0], HALF, p[1] - 0.3], 0.18); k.beam(BLUE, [X, HALF, h - 0.3], [side * p[0], -HALF, p[1] - 0.3], 0.18); if (h > 24) k.beam(BLUE, [X, -HALF, 19.6], [X, HALF, 19.6], 0.26, 0.4); });
      // The tower: two legs of steel on a stone pier, with a platform near the top.
      const T = side * TOWER; both((q) => { const y = q * (HALF + 0.35); for (const e of [-0.75, 0.75]) for (const g of [-0.45, 0.45]) k.beam(DEEP, [T + e, y + g, 12.4], [T + e, y + g, 36.4], 0.28); for (let h = 13; h < 35; h += 2.2) for (const g of [-0.45, 0.45]) { k.beam(BLUE, [T - 0.75, y + g, h], [T + 0.75, y + g, h + 2.2], 0.14); k.beam(BLUE, [T + 0.75, y + g, h], [T - 0.75, y + g, h + 2.2], 0.14); } k.solid(BLUE, box(T - 1.4, T + 1.4, y - 1.4, y + 1.4), 35.9, 36.3); k.solid(DEEP, box(T - 0.9, T + 0.9, y - 0.8, y + 0.8), 36.3, 38.2); k.solid("metal #5d6b70", box(T - 1.3, T + 1.3, y - 1.2, y + 1.2), 38.2, 38.5); });
      for (const h of [19.6, 25.5, 31, 36]) k.beam(BLUE, [T, -HALF, h], [T, HALF, h], 0.4, 0.7); for (const [a, b] of [[19.6, 25.5], [25.5, 31], [31, 36]]) both((q) => k.beam(BLUE, [T, -q * HALF, a], [T, q * HALF, b], 0.24));
      { const pier = box(T - 2.6, T + 2.6, -9.6, 9.6); sides(grow(pier, 0.6)).forEach((f) => k.pane(STONE, f, -f.long / 2, f.long / 2, -1, 3.4, 0)); k.lid(STONE, grow(pier, 0.6), 3.4); k.solid(STONE, pier, 3.4, 11.6); k.cornice(STONE, pier, 11, 0.8, 0.5); }
      // Where the bridge meets the bank.
      { const X = side * 131; k.solid(STONE, box(X - 5, X + 5, -10, 10), 0, deck(X) - 1.6); }
    }
    // The map puts a bridge's height 0 on its road, at the highest point in the middle.
    for (const p of k.s.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] -= deck(0);
    const ends = [-1, 1].map((q) => { const [lon, lat] = fromGrid(at[0] + q * L * cos((turn * PI) / 180), at[1] + q * L * sin((turn * PI) / 180)); return [lat, lon].map((v) => round(v * 1e6) / 1e6); });
    // The measured line of the road goes on over the arches that lead to Loschwitz, 54 m past the steel, where it is level.
    const lift = lowest(), along = [...Array.from({ length: 18 }, (_, i) => -L + (2 * L * i) / 17), 162, 190].map((x) => { const [lon, lat] = fromGrid(at[0] + x * cos((turn * PI) / 180), at[1] + x * sin((turn * PI) / 180)); return [round(lat * 1e6) / 1e6, round(lon * 1e6) / 1e6, round(((x > L ? 11.2 : deck(x)) + WATER - lift) * 10) / 10]; });
    await save(k, "blue-wonder", "Loschwitz Bridge (Blue Wonder)", "w376265021", { at, turn, more: { open: true, road: { height: round((deck(0) + WATER - lift) * 10) / 10, width: 10.4, ends, along } } }, "The outline is OpenStreetMap's. The road, the curved upper steel and the towers are measured every 4 m in the surface model of 2024, as heights above the river. The bars between them, the railings, the piers below the road and the colors are estimated from photos, with fewer bars than there are.");
  },

  // The Augustus Bridge of 1910, nine flat stone arches from the Schlossplatz to the Neustadt. x runs along it from the old town, and y across.
  async arches() {
    const k = tools(), { s } = k, STONE = "ashlar #b39f7a", PALE = "stone #c0ad88", ROAD = "concrete #7a7a77", PATH = "stone #a9a294", at = [411599.48, 5656592.12], turn = 65.266, L = 329.9, W = 9.1, WATER = 1.4;
    // Heights above the river side's lowest ground: the road every 24 m along its middle, and the ground below.
    const prof = [[-6, 11.5], [6, 11.9], [30, 12.7], [54, 13.5], [78, 14.1], [102, 14.7], [126, 15], [140, 15.1], [162, 15], [186, 14.6], [210, 14.1], [234, 13.4], [258, 12.8], [282, 12.1], [306, 11.5], [330, 10.8], [336, 10.6]];
    const ease = (list) => (x) => { const i = max(1, list.findIndex(([a]) => a >= x)), [a, p] = list[i - 1], [b, q] = list[i]; return p + ((q - p) * min(1, max(0, (x - a) / (b - a)))); }, deck = ease(prof), floor = ease([[-6, 4.9], [22, 4.9], [26, 1.4], [184, 1.4], [230, 2.5], [268, 3], [282, 4.5], [336, 5.5]]);
    // The openings between the piers, and how far each pier's round ends stand out.
    const open = [[1.4, 19], [22.7, 46.3], [54.4, 88.7], [97.6, 134.1], [145.3, 181.8], [190.4, 224.6], [233.6, 264.4], [272.2, 299.6], [305.8, 327.7]], piers = [[50.4, 7.6, 4.2], [93.1, 8.8, 4.7], [139.7, 10.8, 6.7], [186.1, 8.4, 4.8], [229.1, 8.6, 4.4], [268.3, 7.6, 3.7], [302.7, 6, 3.2]];
    const n = 20, bows = open.map(([a, b]) => { const mid = (a + b) / 2, r = (b - a) / 2, top = deck(mid) - 1.55, low = max(floor(mid) + 1.3, top - r * 0.52, WATER + 3.3); return Array.from({ length: n + 1 }, (_, i) => { const [x, y] = bow(r, top - low, i / n); return [mid + x, low + y]; }); });
    both((q) => {
      const f = { at: (u, h, d = 0) => [u, h, -q * (W + d)] }, quad = (m, a, b, c, d) => (q < 0 ? s.quad(m, a, b, c, d) : s.quad(m, b, a, d, c));
      const wall = (a, b, ya, yb) => quad(STONE, f.at(a, ya), f.at(b, yb), f.at(b, deck(b)), f.at(a, deck(a)));
      // Plain wall over each pier and at both ends, then the wall over each arch with a ring of long stones.
      [[-0.4, 1.4], ...open.slice(0, -1).map(([, b], i) => [b, open[i + 1][0]]), [327.7, L + 0.4]].forEach(([a, b]) => wall(a, b, floor(a) - 2.5, floor(b) - 2.5));
      bows.forEach((c) => { const mid = (c[0][0] + c[n][0]) / 2; for (const e of [c[0], c[n]]) quad(STONE, f.at(e[0] - 0.01, floor(mid) - 2.5), f.at(e[0] + 0.01, floor(mid) - 2.5), f.at(e[0] + 0.01, e[1]), f.at(e[0] - 0.01, e[1])); for (let i = 0; i < n; i++) { const [a, b] = [c[i], c[i + 1]]; wall(a[0], b[0], a[1], b[1]); const out = ([x, y]) => { const d = hypot(x - mid, (y - c[0][1] + 9)); return [x + ((x - mid) / d) * 0.95, y + ((y - c[0][1] + 9) / d) * 0.95]; }, A = out(a), B = out(b); quad(PALE, f.at(...a, 0.14), f.at(...b, 0.14), f.at(...B, 0.14), f.at(...A, 0.14)); quad(PALE, f.at(...A, 0.14), f.at(...B, 0.14), f.at(...B, 0), f.at(...A, 0)); quad(PALE, f.at(...b, 0.14), f.at(...a, 0.14), f.at(...a, 0), f.at(...b, 0)); } });
      // The ledge below the railing, the stone railing, and the path beside the road.
      const N = 132, bay = (u) => piers.some(([x, wide]) => abs((u[0] + u[1]) / 2 - x) < wide / 2 - 1.2), rail = (u, y0, y1, d0, d1, m) => k.beam(m, [u[0], q * (W + (d0 + d1) / 2), deck(u[0]) + (y0 + y1) / 2], [u[1], q * (W + (d0 + d1) / 2), deck(u[1]) + (y0 + y1) / 2], d1 - d0, y1 - y0);
      for (let i = 0; i < N; i++) { const u = [(L * i) / N, (L * (i + 1)) / N]; rail(u, -0.45, -0.05, -0.1, 0.5, PALE); if (!bay(u)) { rail(u, -0.05, 0.92, -0.32, 0.1, STONE); rail(u, 0.92, 1.12, -0.42, 0.2, PALE); } rail(u, -0.1, 0.13, -W + 5.3, -0.2, PATH); }
      // The piers: a round nose in the river, and above it a round bay that widens the path.
      for (const [x, wide, out] of piers) {
        const half = (r, d, m = 12) => Array.from({ length: m + 1 }, (_, i) => { const a = (i / m) * PI; return [x + r * cos(a), q * (W - 0.3 + d * sin(a))]; }), turned = (plan) => (q > 0 ? plan : [...plan].reverse()), D = deck(x), spring = max(floor(x) + 2.6, min(6.1, D * 0.42)), r = wide / 2, shell = (m, a, ya, b, yb) => s.skin(m, [k.corners(turned(a), ya), k.corners(turned(b), yb)], { cap: false });
        shell(STONE, half(r + 0.9, out + 1.2), floor(x) - 2.5, half(r + 0.9, out + 1.2), floor(x) + 0.6); shell(STONE, half(r + 0.9, out + 1.2), floor(x) + 0.6, half(r, out + 0.3), floor(x) + 0.9); shell(STONE, half(r, out + 0.3), floor(x) + 0.9, half(r, out + 0.3), spring);
        shell(PALE, half(r, out + 0.3), spring, half(r + 0.35, out + 0.7), spring + 0.3); shell(PALE, half(r + 0.35, out + 0.7), spring + 0.3, half(r - 0.7, out - 0.6), spring + 1);
        shell(STONE, half(r - 0.7, out - 0.6), spring + 1, half(r - 0.7, out - 0.6), D - 1.6); shell(PALE, half(r - 0.7, out - 0.6), D - 1.6, half(r, out), D - 0.5); shell(PALE, half(r, out), D - 0.5, half(r, out), D); shell(STONE, half(r, out), D, half(r, out), D + 1); shell(PALE, half(r, out), D + 1, half(r - 0.45, out - 0.45), D + 1.12); shell(STONE, half(r - 0.45, out - 0.45), D + 1.12, half(r - 0.45, out - 0.45), D + 0.1);
        k.lid(PATH, turned(half(r - 0.1, out - 0.1)), D + 0.13);
      }
    });
    // Under the arches, and the road on top.
    bows.forEach((c) => { for (let i = 0; i < n; i++) s.quad(STONE, [c[i][0], c[i][1], W], [c[i][0], c[i][1], -W], [c[i + 1][0], c[i + 1][1], -W], [c[i + 1][0], c[i + 1][1], W]); for (const [e, z] of [[c[0], 1], [c[n], -1]]) { const y0 = floor(e[0]) - 2.5; s.quad(STONE, [e[0], y0, z * W], [e[0], y0, -z * W], [e[0], e[1], -z * W], [e[0], e[1], z * W]); } });
    for (let i = 0; i < 66; i++) { const a = (L * i) / 66, b = (L * (i + 1)) / 66; k.beam(ROAD, [a, 0, deck(a) - 0.25], [b, 0, deck(b) - 0.25], W * 2 - 0.4, 0.5); }
    // The map puts a bridge's height 0 on its road, at the highest point.
    const top = 15.1; for (const p of k.s.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] -= top;
    const spot = (x) => { const [lon, lat] = fromGrid(at[0] + x * cos((turn * PI) / 180), at[1] + x * sin((turn * PI) / 180)); return [lat, lon].map((v) => round(v * 1e6) / 1e6); }, along = prof.map(([x, h]) => [...spot(x), h]);
    await save(k, "augustus-bridge", "Augustus Bridge", "w192544387", { at, turn, more: { open: true, road: { height: top, width: 10.6, ends: [spot(0), spot(L)], along } } }, "Hermann Klette and Wilhelm Kreis's bridge of 1910. The outline with its piers is OpenStreetMap's, and the road is measured every 6 m in the surface model of 2024. The shape of the arches, where they start on the piers, the railings and the colors are estimated from photos.");
  },
};
/** The height above the sea that the map counts from. */
function lowest() { const f = `${PLACE}/scene.json`; if (!fs.existsSync(f)) return 0; const { hills } = JSON.parse(fs.readFileSync(f, "utf8")); return hills?.low ?? 0; }

async function save(k, id, name, building, { at, turn, more = {} }, notes) {
  k.turn(turn);
  notes = `Drawn in code by site/scripts/art/dresden.mjs. ${notes}`;
  if (notes.length > 600) throw new Error(`${id}: the notes have ${notes.length} characters`);
  const file = `${folder}/${id}.glb`, [lon, lat] = fromGrid(...at);
  fs.writeFileSync(file, k.save());
  let n = 0, high = 0; for (const p of k.s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
  console.log(`${id}: ${round(n)} triangles, ${k.s.sets.size} colors, ${high.toFixed(1)} m tall`);
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, name, building, at: [lat, lon], by: "trxphxle", credit: `OpenStreetMap contributors, and ${SURFACE.name}`, source: SURFACE.url, license: "ODbL-1.0", ...more, notes }, console.log);
}

for (const [name, work] of Object.entries(draw)) if (!only || only === name) await work();
