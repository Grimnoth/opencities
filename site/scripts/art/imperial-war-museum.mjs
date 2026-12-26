// The Imperial War Museum in London, drawn in code: the Bethlem Hospital of 1812 to 1846 in detail, and the newer atrium and rear wing as plain shapes.
// Walls and roofs are measured from the Environment Agency's laser scan of 12 December 2020 (National LIDAR Programme, 1 m).
// An openly licensed photo from the garden, whose camera was found from corners that the scan knows, gave the dome, the columns and the windows of the front.
// The west side is read from open photos, and the older part of the east side is drawn like it. Parts smaller than about half a meter are estimated. The flags are left out.
// Run with: node site/scripts/art/imperial-war-museum.mjs places/gb/london
// Or save it as a file: node site/scripts/art/imperial-war-museum.mjs --save out.glb
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, lift, masonry } from "./masonry.mjs";
import { along, mix, round } from "./tools.mjs";

const { PI, cos, sin, hypot, max, abs, tan } = Math;
/** Under the middle of the dome. Plans are [east, north] in meters from here along the building, which is turned `TURN` degrees from true north, and heights are meters above the sea.
 *  The map's ground is smoother than the real one, which drops 2 m from the garden in front to the park beside it. `ZERO` fits it to the garden, so the foot of the sides is a little below the map's ground. */
const AT = [51.496221, -0.108593], TURN = 0.98, ZERO = 4.6, FOOT = 2.4;

// The far-away version keeps 18 colors, so the whole museum uses no more than that.
const BRICK = "brick #8d7450", SIDE = "brick #a88d60", MODERN = "brick #75604a", STONE = "ashlar #dcd6c8", WHITE = "paint #ece8dc", YELLOW = "paint #d3b35f", DRUM = "paint #cdbd95", COPPER = "copper #7db59d", RIB = "copper #93c6ae", SLATE = "slate #676c75", LEAD = "lead #9a9fa4", BARREL = "metal #dad9cb", GLASS = "glass #3d4850", DARK = "metal #2c2f31", GUN = "metal #8ea2ac", BRONZE = "paint #6c4629", CONCRETE = "concrete #74716b", SHELL = "paint #e2b01d";

/** A wall from one corner to the next, with the outside on the right. `at(s, y, d)` is s meters along it as seen from outside, and d meters out. */
function side(a, b) {
  const long = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  return { long, at: (s, y, d = 0) => [a[0] + t[0] * s + t[1] * d, y, -(a[1] + t[1] * s - t[0] * d)] };
}

/** Capital letters in strokes, on a grid 4 wide and 6 high. */
const LETTERS = { A: [[0, 0, 2, 6, 4, 0], [0.8, 2, 3.2, 2]], C: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0, 4, 1]], D: [[0, 0, 0, 6, 2.6, 6, 4, 4.4, 4, 1.6, 2.6, 0, 0, 0]], E: [[3.4, 6, 0, 6, 0, 0, 3.4, 0], [0, 3, 2.7, 3]], F: [[3.4, 6, 0, 6, 0, 0], [0, 3, 2.7, 3]], G: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 4, 0, 4, 2.7, 2.6, 2.7]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], I: [[0, 0, 0, 6]], L: [[0, 6, 0, 0, 3.2, 0]], M: [[0, 0, 0.4, 6, 2.2, 1, 4, 6, 4.4, 0]], N: [[0, 0, 0, 6, 4, 0, 4, 6]], P: [[0, 0, 0, 6, 2.6, 6, 3.4, 5.2, 3.4, 3.6, 2.6, 2.8, 0, 2.8]], R: [[0, 0, 0, 6, 2.6, 6, 3.4, 5.2, 3.4, 3.8, 2.6, 3, 0, 3], [1.8, 3, 3.8, 0]], S: [[3.4, 5.2, 2.6, 6, 0.8, 6, 0, 5.2, 0, 4, 3.4, 2.2, 3.4, 0.8, 2.6, 0, 0.8, 0, 0, 0.8]], T: [[0, 6, 4, 6], [2, 6, 2, 0]], U: [[0, 6, 0, 1, 1, 0, 3, 0, 4, 1, 4, 6]], V: [[0, 6, 2, 0, 4, 6]], W: [[0, 6, 1.2, 0, 2.7, 5, 4.2, 0, 5.4, 6]], "·": [[0, 2.7, 0, 3.4]], " ": [] };

export function museum() {
  const k = masonry(), { s } = k, wide = (c) => max(0, ...LETTERS[c].flat().filter((_, i) => i % 2 === 0)), flip = (list) => list.map(([u, v]) => [-u, v]).reverse();
  const quad = (m, ...p) => s.quad(m, ...p.map(([u, v, z]) => [u, z, -v])), tri = (m, ...p) => s.tri(m, ...p.map(([u, v, z]) => [u, z, -v])), bar = (m, [u, v, z], [x, y, w], t, h = t) => s.bar(m, [u, z, -v], [x, w, -y], -t, h);
  const block = (m, u0, u1, v0, v1, z0, z1) => s.box(m, (u0 + u1) / 2, -(v0 + v1) / 2, u1 - u0, v1 - v0, z0, z1);
  /** A block along the edge of a roof, with a back that shows from above. */
  const curb = (m, f, a, b, y0, y1, d0, d1) => { k.block(m, f, a, b, y0, y1, d0, d1); s.quad(m, f.at(b, y0, d0), f.at(a, y0, d0), f.at(a, y1, d0), f.at(b, y1, d0)); };
  /** A word on a wall, from its middle. `size` is the height of a letter. */
  const write = (m, f, mid, y, d, size, words, long) => {
    const q = size / 6, gap = 1.7, all = [...words].reduce((w, c) => w + wide(c) + gap, -gap), stretch = long / (all * q);
    let x = mid - long / 2;
    for (const c of words) {
      for (const line of LETTERS[c]) for (let i = 0; i + 3 < line.length; i += 2) {
        const [a, b, e, g] = line.slice(i, i + 4), p = [x + a * q * stretch, y + b * q], r = [x + e * q * stretch, y + g * q], l = hypot(r[0] - p[0], r[1] - p[1]), n = [(-(r[1] - p[1]) / l) * size * 0.075, ((r[0] - p[0]) / l) * size * 0.075];
        s.quad(m, f.at(p[0] + n[0], p[1] + n[1], d), f.at(p[0] - n[0], p[1] - n[1], d), f.at(r[0] - n[0], r[1] - n[1], d), f.at(r[0] + n[0], r[1] + n[1], d));
      }
      x += (wide(c) + gap) * q * stretch;
    }
  };

  // ---------- Windows ----------
  /** Glass behind white glazing bars, `cols` panes wide and `rows` high. */
  const sash = (f, cols, rows, thick = 0.05) => (h, e) => {
    const r = (h.u1 - h.u0) / 2, c = (h.u0 + h.u1) / 2, top = h.arch ? h.y1 - r : h.y1;
    k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, e + 0.01);
    for (const [a, b] of [[h.u0, h.u0 + 0.08], [h.u1 - 0.08, h.u1]]) k.pane(WHITE, f, a, b, h.y0, top, e + 0.05);
    k.pane(WHITE, f, h.u0, h.u1, h.y0, h.y0 + 0.1, e + 0.05);
    for (let i = 1; i < cols; i++) { const u = mix(h.u0, h.u1, i / cols); k.pane(WHITE, f, u - thick / 2, u + thick / 2, h.y0, h.arch ? top + 0.8 * Math.sqrt(max(0, r * r - (u - c) ** 2)) : top, e + 0.03); }
    for (let i = 1; i <= rows; i++) { const y = mix(h.y0, top, i / rows), t = i === rows || i * 2 === rows ? 0.09 : thick; k.pane(WHITE, f, h.u0, h.u1, y - t, y, e + 0.03); }
  };
  const hole = (f, mid, w, y0, y1, more = {}) => ({ u0: mid - w / 2, u1: mid + w / 2, y0, y1, deep: 0.18, side: STONE, fill: sash(f, 3, 4), ...more });
  const round_ = (f, mid, w, y0, y1, rows = 4, m = SIDE) => hole(f, mid, w, y0, y1, { arch: true, side: m, fill: sash(f, 3, rows) });
  /** A flat stone frame around a window. */
  const frame = (f, mid, w, y0, y1, d = 0.08, t = 0.26, m = STONE) => { for (const [a, b, c, e] of [[mid - w / 2 - t, mid - w / 2, y0, y1 + t], [mid + w / 2, mid + w / 2 + t, y0, y1 + t], [mid - w / 2, mid + w / 2, y1, y1 + t]]) k.block(m, f, a, b, c, e, 0, d); };
  /** The three rows of the old front: tall windows with an apron, tall windows on the stone band, and small ones under the cornice. */
  const column = (f, mid, { cap = true, apron = true, blind = false } = {}) => {
    const fill = blind && ((h, e) => k.pane(BRICK, f, h.u0, h.u1, h.y0, h.y1, e)), more = fill ? { fill, deep: 0.1 } : {};
    frame(f, mid, 1.13, 8.2, 10.83); frame(f, mid, 1.13, 12.67, 15.47); frame(f, mid, 1.2, 17.6, 18.52, 0.08, 0.22);
    k.block(STONE, f, mid - 0.82, mid + 0.82, 17.38, 17.6, 0, 0.1);
    if (apron) k.block(STONE, f, mid - 0.82, mid + 0.82, 7.48, 8.2, 0, 0.1);
    if (cap) k.block(STONE, f, mid - 1.08, mid + 1.08, 15.92, 16.14, 0, 0.32);
    return [hole(f, mid, 1.13, 8.2, 10.83, more), hole(f, mid, 1.13, 12.67, 15.47, more), hole(f, mid, 1.2, 17.6, 18.52, fill ? more : { fill: sash(f, 4, 2) })];
  };
  const cornice = (f, a, b, z0, z1, out, m = STONE) => { k.mould(m, f, a, b, [[0, z0], [out * 0.35, mix(z0, z1, 0.3)], [out * 0.45, mix(z0, z1, 0.55)], [out, mix(z0, z1, 0.65)], [out, z1], [0, z1 + 0.05]]); };

  // ---------- The middle of the front, 11 windows wide ----------
  const V = 5.85, X = 20.5, F = side([X, V], [-X, V]), here = (u) => X - u;
  const holes = [18.2, 15.1, 12.0].flatMap((u) => [u, -u]).flatMap((u) => column(F, here(u)));
  for (const u of [7.72, -7.72]) holes.push(...column(F, here(u), { apron: false }).slice(0, 2));
  for (const u of [3.87, 0, -3.87]) holes.push(...column(F, here(u), { apron: false }).slice(1, 2));
  for (const u of [7.72, 3.87, 0, -3.87, -7.72]) holes.push(round_(F, here(u), 1.27, 17.04, 18.7, 3, BRICK));
  for (const [u, w] of [[3.87, 1.35], [0, 1.9], [-3.87, 1.35]]) {
    holes.push({ u0: here(u) - w / 2, u1: here(u) + w / 2, y0: 7.48, y1: 10.65, deep: 0.4, side: STONE, fill: (h, e) => { k.pane(u ? BRONZE : DARK, F, h.u0, h.u1, h.y0, 9.45, e); k.pane(GLASS, F, h.u0, h.u1, 9.45, h.y1, e); k.block(STONE, F, h.u0, h.u1, 9.38, 9.52, e, e + 0.12); } });
    frame(F, here(u), w, 7.3, 10.65, 0.12, u ? 0.25 : 0.42);
  }
  k.block(STONE, F, here(1.55), here(-1.55), 11.1, 12.3, 0, 0.14); k.block(STONE, F, here(1.7), here(-1.7), 12.15, 12.3, 0, 0.3);
  k.wall(BRICK, F, 0, 2 * X, 7.48, 19.54, 0, holes);
  k.block(STONE, F, -0.1, 2 * X + 0.1, FOOT, 7.48, -0.3, 0.12);
  k.block(STONE, F, -0.08, here(10.15), 12.3, 12.67, 0, 0.09); k.block(STONE, F, here(-10.15), 2 * X + 0.08, 12.3, 12.67, 0, 0.09);
  k.block(STONE, F, here(9), here(-9), 12.3, 12.67, 0, 0.07);
  cornice(F, -0.45, here(10.2), 19.54, 20.13, 0.5); cornice(F, here(-10.2), 2 * X + 0.45, 19.54, 20.13, 0.5);
  /** A parapet with openings filled with balusters. `open` lists [from, to]. */
  const parapet = (f, a, b, open) => {
    curb(STONE, f, a, b, 20.13, 20.91, -0.35, 0); curb(STONE, f, a - 0.04, b + 0.04, 21.62, 21.85, -0.4, 0.06);
    let u = a;
    for (const [p, q] of open) {
      curb(STONE, f, u, p, 20.91, 21.62, -0.35, 0); u = q;
      const many = Math.round((q - p) / 0.25);
      for (let i = 0; i < many; i++) { const mid = p + ((i + 0.5) * (q - p)) / many, w = (y0, y1, r) => curb(STONE, f, mid - r, mid + r, y0, y1, -0.17 - r, -0.17 + r); w(20.91, 21.02, 0.09); w(21.02, 21.3, 0.085); w(21.3, 21.62, 0.05); }
    }
    curb(STONE, f, u, b, 20.91, 21.62, -0.35, 0);
  };
  const gaps = [[1.3, 3.45], [4.4, 6.6], [7.5, 9.6]];
  parapet(F, 0, here(10.2), gaps); parapet(F, here(-10.2), 2 * X, gaps.map(([a, b]) => [2 * X - b, 2 * X - a]).reverse());
  for (const [a, b] of [[[-X, V], [-X, -0.2]], [[X, -0.2], [X, V]]]) {
    // The windows here are bricked up.
    const f = side(a, b), mid = a[0] < 0 ? 3.9 : f.long - 3.9;
    k.wall(BRICK, f, 0, f.long, 7.48, 19.54, 0, column(f, mid, { blind: true })); k.block(STONE, f, 0, f.long, FOOT, 7.48, -0.3, 0.12); k.block(STONE, f, 0, f.long, 12.3, 12.67, 0, 0.09);
    cornice(f, a[0] < 0 ? -0.45 : 0, a[0] < 0 ? f.long : f.long + 0.45, 19.54, 20.13, 0.5); parapet(f, 0, f.long, [[1.2, 2.9], [3.5, 5.0]]);
  }

  // ---------- The two ends of the front, with rounded corners toward the back ----------
  const PIPE = (f, u, z0, z1) => { k.block(DARK, f, u - 0.07, u + 0.07, z0, z1, 0.04, 0.18); k.block(DARK, f, u - 0.2, u + 0.2, z1, z1 + 0.35, 0, 0.3); };
  const END = 29.7, bend = [[END, -0.2], [END, -10], [29.25, -11.6], [28.45, -12.55], [27.3, -13.05]];
  for (const w of [1, -1]) {
    const run = (list) => (w > 0 ? flip(list.map(([u, v]) => [-u, v])) : list.map(([u, v]) => [-u, v])), walls = (list) => { const p = run(list); return p.slice(1).map((b, i) => side(p[i], b)); };
    const front = w > 0 ? side([END, -0.2], [X, -0.2]) : side([-X, -0.2], [-END, -0.2]), mids = [27.95, 25.1, 22.3].map((u) => (w > 0 ? END - u : u - X)).sort((a, b) => a - b);
    k.wall(BRICK, front, 0, front.long, 7.4, 19.73, 0, mids.flatMap((u) => column(front, u, { cap: false, apron: false }))); k.block(STONE, front, 0, front.long, FOOT, 7.4, -0.3, 0.06); k.block(STONE, front, 0, front.long, 12.36, 12.65, 0, 0.09);
    const all = walls(bend); if (w > 0) all.reverse();
    all.forEach((f, i) => {
      const from = (d) => (w > 0 ? f.long - d : d), list = i === 0 ? [3.05, 6.75].flatMap((d) => column(f, from(d), { cap: false, apron: false })) : i === 1 ? [[8.1, 10.9], [12.7, 15.5], [17.6, 19.1]].map(([a, b]) => hole(f, f.long / 2, 0.95, a, b, { side: SIDE })) : [];
      k.wall(i ? SIDE : BRICK, f, 0, f.long, 7.2, i ? 21 : 19.73, 0, list);
      const doors = i === 0 ? [3.05, 6.75].map((d) => ({ u0: from(d) - 0.5, u1: from(d) + 0.5, y0: 3.3, y1: 6.5, arch: true, deep: 0.3, side: WHITE, fill: (h, e) => k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1, e) })) : [];
      k.wall(WHITE, f, 0, f.long, FOOT, 7.2, 0.05, doors); k.block(STONE, f, 0, f.long, 12.33, 12.62, 0, 0.09); k.block(STONE, f, 0, f.long, 7.2, 7.42, 0, 0.09);
      if (i) { curb(STONE, f, 0, f.long, 21, 21.25, -0.35, 0.05); s.quad(SIDE, f.at(f.long, 20, -0.35), f.at(0, 20, -0.35), f.at(0, 21, -0.35), f.at(f.long, 21, -0.35)); }
      if (i === 0) PIPE(f, from(9.7), FOOT, 19.4);
    });
    // A plain stone parapet, and a low hipped roof of slate behind it.
    for (const f of [front, all[0]]) { cornice(f, -0.25, f.long + 0.25, 19.6, 19.95, 0.28); curb(STONE, f, 0, f.long, 19.95, 20.5, -0.35, 0.04); }
    const p = (u, v, z) => [u * w, v, z], face = (...q) => (q.length > 3 ? quad : tri)(SLATE, ...(w > 0 ? q : q.reverse()));
    const a = p(29.4, -0.5, 20.15), b = p(29.4, -12.2, 20.15), c = p(24.4, -6.2, 21.95), d = p(X - 0.3, -6.2, 21.95);
    // The roof over the front is lower, so the end of this one shows above it.
    face(p(X - 0.3, -0.5, 20.15), p(X - 0.3, -12.2, 20.15), d);
    face(a, p(X - 0.3, -0.5, 20.15), d, c); face(b, a, c); face(p(X - 0.3, -12.2, 20.15), b, c, d);
    k.lid(LEAD, [[29.4, -9.5], [29.4, -10], [29, -11.5], [28.3, -12.4], [27.2, -12.9], [27.2, -14.6], [8, -14.6], [8, -9.5]].map(([u, v]) => [u * w, v]), 20.1);
    // The roof over the front, in two ridges.
    const rows = [[5.5, 20.3], [0.75, 21.6], [-3.8, 20.12], [-7.6, 21.7], [-12.6, 20.35]];
    rows.slice(1).forEach((r, i) => { const q = rows[i]; face(p(X - 0.2, ...q), p(8, ...q), p(8, ...r), p(X - 0.2, ...r)); });
    for (let i = 0; i + 2 < rows.length; i += 2) face(p(X - 0.2, ...rows[i + 1]), p(X - 0.2, ...rows[i]), p(X - 0.2, ...rows[i + 2]));

    // ---------- The long side wings ----------
    // Meters from the middle of the dome toward the back. The windows stand 2.62 m apart, with a wider gap at each old joint.
    const old = w > 0 ? -62.8 : -90.2, group = (from, n) => Array.from({ length: n }, (_, i) => from - i * 2.62);
    const W = 27.6, [f] = w > 0 ? [side([W, old], [W, -14.7])] : [side([-W, -14.7], [-W, old])], at = (v) => (w > 0 ? v - old : -14.7 - v), g = w > 0 ? side([27.3, -14.7], [27.3, -13.05]) : side([-27.3, -13.05], [-27.3, -14.7]);
    const first = [-16.5, -19.1, -21.8], second = group(-25.3, 5), third = group(-38.3, 4), last = group(-48.7, 5), back = w > 0 ? [] : group(-67.4, 9), list = [], doors = [];
    const three = (q, u, short, high) => [round_(q, u, 1.1, short ? 9.15 : 8.05, 11, short ? 2 : 4), round_(q, u, 1.1, short ? 13.65 : 12.7, 15.5, short ? 2 : 4), high ? hole(q, u, 1.1, 17.55, 20.2, { side: SIDE }) : round_(q, u, 1.1, 17.55, 19.3, 2)];
    for (const v of first) list.push(...three(f, at(v), v === -16.5, false));
    for (const v of [...second, ...third]) list.push(...three(f, at(v), false, false));
    for (const v of last) list.push(...three(f, at(v), false, true));
    for (const v of back) list.push(...three(f, at(v), false, false));
    if (w < 0) for (const [a0, b0] of [[8.1, 10.4], [12.8, 15.1], [17.4, 19.2]]) list.push(hole(f, at(-62.8), 1.1, a0, b0, { side: SIDE }));
    k.wall(SIDE, f, 0, f.long, 7.2, 21, 0, list); k.wall(SIDE, g, 0, g.long, 7.2, 21, 0, three(g, g.long / 2, true, false));
    const arch = (q, u, m) => ({ u0: u - 0.55, u1: u + 0.55, y0: 3.3, y1: 6.55, arch: true, deep: 0.3, side: m, fill: (h, e) => { k.pane(GLASS, q, h.u0, h.u1, h.y0, h.y1, e); k.pane(DARK, q, u - 0.04, u + 0.04, h.y0, h.y1, e + 0.03); } });
    const joint = at(-23.5), low = w > 0 ? [joint, f.long] : [0, joint], rest = w > 0 ? [0, joint] : [joint, f.long];
    for (const v of [...first]) doors.push(arch(f, at(v), WHITE));
    for (const v of [...second, ...third, ...last, ...back]) doors.push(arch(f, at(v), SIDE));
    k.wall(WHITE, f, ...low, FOOT, 7.2, 0.05, doors); k.wall(SIDE, f, ...rest, FOOT, 7.2, 0, doors); k.wall(WHITE, g, 0, g.long, FOOT, 7.2, 0.05, [arch(g, g.long / 2, WHITE)]);
    for (const q of [f, g]) { k.block(STONE, q, 0, q.long, 7.2, 7.42, 0, 0.07); k.block(STONE, q, 0, q.long, 12.33, 12.6, 0, 0.07); curb(STONE, q, 0, q.long, 21, 21.25, -0.35, 0.05); }
    k.block(SIDE, f, at(-37.0) - 0.62, at(-37.0) + 0.62, FOOT, 22.4, -0.6, 0.55); k.block(STONE, f, at(-37.0) - 0.7, at(-37.0) + 0.7, 22.4, 22.6, -0.7, 0.63);
    for (const v of [-15.0, -47.3, ...(w < 0 ? [-60.2, -65.6] : [])]) PIPE(f, at(v), FOOT, 20.4);
    // The returns where a wall steps in or out.
    k.pane(SIDE, w > 0 ? side([27.6, -14.7], [27.3, -14.7]) : side([-27.3, -14.7], [-27.6, -14.7]), 0, 0.3, FOOT, 21.25, 0);
  }

  // ---------- The porch ----------
  const EAVE = 20.05, TOP = 22.5, P = side([10.15, 10.6], [-10.15, 10.6]), px = (u) => 10.15 - u, posts = [9.6, 5.77, 1.92, -1.92, -5.77, -9.6];
  for (const u of posts) {
    block(STONE, u - 0.85, u + 0.85, 9.15, 10.85, FOOT, 7.32);
    const c = (list, n = 24) => k.turned(STONE, u, 10.0, list, n);
    block(STONE, u - 0.78, u + 0.78, 9.22, 10.78, 7.32, 7.45); c([[0.76, 7.45], [0.78, 7.52], [0.72, 7.6], [0.66, 7.64], [0.7, 7.7], [0.63, 7.78], [0.61, 7.9], [0.605, 10.5], [0.57, 14], [0.51, 16.95], [0.55, 17.0], [0.51, 17.05], [0.52, 17.25]]);
    // An Ionic capital: a cushion with a scroll at each end, front and back.
    block(STONE, u - 0.62, u + 0.62, 9.38, 10.62, 17.3, 17.62); block(STONE, u - 0.72, u + 0.72, 9.3, 10.7, 17.68, 17.86); block(STONE, u - 0.66, u + 0.66, 9.36, 10.64, 17.6, 17.7);
    for (const e of [-1, 1]) {
      const x = u + e * 0.62, ring = (r, v) => round(r, 0, 16).map(([a, , b]) => [x + a, 17.38 - b, -v]);
      s.skin(STONE, [ring(0.29, 10.6), ring(0.2, 10.3), ring(0.2, 9.7), ring(0.29, 9.4)], { cap: true, base: true });
      s.skin(STONE, [ring(0.29, 10.66), ring(0.29, 10.55)], { cap: true, base: true });
      const f = side([20, 10.66], [-20, 10.66]); k.hoop(STONE, f, [20 - x, 17.38], [[0.29, 0], [0.27, 0.05], [0.2, 0.05], [0.18, 0]], 16); k.hoop(STONE, f, [20 - x, 17.38], [[0.1, 0], [0.07, 0.06], [0.01, 0.07]], 10);
    }
  }
  for (const u of [9.6, -9.6]) { block(STONE, u - 0.55, u + 0.55, V - 0.1, V + 0.32, FOOT, 17.4); block(STONE, u - 0.62, u + 0.62, V - 0.1, V + 0.4, 17.4, 17.86); block(STONE, u - 0.66, u + 0.66, V - 0.1, V + 0.42, 7.3, 7.6); }
  // Beams on the columns, then the frieze with its words, and a ledge.
  const beam = box(-10.15, 10.15, V, 10.6);
  s.skin(STONE, [[0, 17.86], [0, 18.1], [0.05, 18.1], [0.05, 18.5], [0.14, 18.55], [0.14, 18.66], [0, 18.66], [0, 19.5]].map(([e, z]) => lift(box(-10.15 - e, 10.15 + e, V, 10.6 + e), z)), { cap: false });
  k.lid(WHITE, beam, 17.87, true);
  write(DARK, P, px(0), 18.78, 0.03, 0.56, "HEN·VIII·REGE·FVNDATVM·CIVIVM·LARGITAS·PERFECIT", 19.5);
  for (const f of [P, side([10.15, V], [10.15, 10.6]), side([-10.15, 10.6], [-10.15, V])]) cornice(f, f === P ? -0.6 : 0, f === P ? f.long + 0.6 : f.long, 19.5, EAVE, 0.62);
  // The gable: a flat field set back, two sloping ledges and a low roof.
  const slope = (TOP - EAVE) / 10.85, field = side([10.15, 10.45], [-10.15, 10.45]);
  k.slab(STONE, field, [[0, EAVE - 0.1], [20.3, EAVE - 0.1], [10.15, TOP - 0.25]], -0.2, 0);
  for (const e of [1, -1]) {
    const at = (t, v, down) => [e * 10.85 * (1 - t), v, EAVE + t * (TOP - EAVE) - down], put = (m, ...q) => quad(m, ...(e < 0 ? q : q.reverse()));
    put(STONE, at(0, 11.22, 0.17), at(0, 11.22, 0), at(1, 11.22, 0), at(1, 11.22, 0.17)); put(STONE, at(0, 10.95, 0.32), at(0, 11.22, 0.17), at(1, 11.22, 0.17), at(1, 10.95, 0.32)); put(STONE, at(0.02, 10.95, 0.55), at(0.02, 10.95, 0.3), at(1, 10.95, 0.3), at(1, 10.95, 0.55)); put(STONE, at(0.02, 10.45, 0.55), at(0.02, 10.95, 0.55), at(1, 10.95, 0.55), at(1, 10.45, 0.55));
    put(LEAD, at(0, 11.22, 0), at(0, V - 0.2, 0), at(1, V - 0.2, 0), at(1, 11.22, 0));
    put(STONE, [e * 10.85, V, EAVE - 0.17], [e * 10.85, V, EAVE], [e * 10.85, 11.22, EAVE], [e * 10.85, 11.22, EAVE - 0.17]);
  }
  // The royal arms: a round shield under a crown, between a lion and a horse. Their outlines are simplified.
  const arms = side([10, 10.45], [-10, 10.45]), left = (list) => list.reduce((t, [x, y], i) => { const [a, b] = list[(i + 1) % list.length]; return t + x * b - a * y; }, 0) > 0, on = (points, d0, d1) => k.slab(CONCRETE, arms, (left(points) ? points : [...points].reverse()).map(([x, y]) => [10 + x, 20.2 + y]), d0, d1);
  for (const [r, d] of [[0.72, 0.16], [0.52, 0.24]]) on(Array.from({ length: 20 }, (_, i) => [r * cos((i / 10) * PI), 0.78 + r * sin((i / 10) * PI)]), 0, d);
  on([[-0.35, 1.45], [0.35, 1.45], [0.42, 1.75], [0.2, 1.68], [0, 1.88], [-0.2, 1.68], [-0.42, 1.75]], 0, 0.3); on([[-2.2, 0.02], [2.2, 0.02], [2.3, 0.2], [0.5, 0.14], [-0.5, 0.14], [-2.3, 0.2]], 0, 0.24);
  // Each animal is a few rounded shapes: haunch, chest, head, legs and tail.
  const oval = (x, y, a, b, tilt = 0) => Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * 2 * PI, p = a * cos(t), q = b * sin(t), c = cos(tilt), d = sin(tilt); return [x + p * c - q * d, y + p * d + q * c]; });
  for (const e of [1, -1]) {
    const put = (list, d) => on(e > 0 ? list : flip(list), 0, d);
    put(oval(1.5, 0.5, 0.42, 0.3, 0.3), 0.26); put(oval(1.22, 0.85, 0.3, 0.45, 0.5), 0.3); put(oval(1.0, 1.35, 0.24, 0.27), 0.36); put(oval(0.86, 1.28, 0.16, 0.11), 0.4);
    put(oval(0.85, 0.95, 0.28, 0.08, 0.35), 0.3); put(oval(0.85, 0.65, 0.3, 0.08, -0.1), 0.28); put(oval(1.25, 0.28, 0.32, 0.09, 0.15), 0.28); put(oval(1.85, 0.3, 0.32, 0.09, -0.2), 0.24); put(oval(2.0, 0.72, 0.09, 0.4, -0.25), 0.18);
    if (e > 0) put([[0.8, 1.52], [0.92, 1.54], [0.62, 1.85]], 0.3);
  }
  // Floor and steps.
  block(STONE, -10.2, 10.2, V, 9.4, FOOT, 7.3);
  for (let i = 0; i < 13; i++) { const v = 12.7 - i * 0.27; block(STONE, -10.4, 10.4, 9.3, v, i ? 4.85 + i * 0.18 : FOOT, 5.03 + i * 0.18); }
  for (const u of [3.85, -3.85]) { const p = [[12.6, 5.95], [10.9, 7.0], [9.3, 8.2]]; for (const e of [0.9, -0.9]) { p.slice(1).forEach((q, i) => bar(DARK, [u + e, ...p[i]], [u + e, ...q], 0.06)); for (const [v, z] of p) bar(DARK, [u + e, v, z - 0.95], [u + e, v, z], 0.06); } }

  // ---------- The base of the dome ----------
  const lowBlock = box(-10.1, 10.1, -6.3, 5.75), rear = box(-8.7, 8.7, -12.5, -6.3);
  for (const f of [side([10.1, 5.75], [-10.1, 5.75]), side([-10.1, 5.75], [-10.1, -6.3]), side([10.1, -6.3], [10.1, 5.75]), side([-10.1, -6.3], [10.1, -6.3])]) { k.pane(YELLOW, f, 0, f.long, 20, 22.8, 0); cornice(f, -0.15, f.long + 0.15, 22.75, 23.1, 0.22); curb(STONE, f, 0, f.long, 23.1, 23.45, -0.4, 0.02); }
  for (const u of [9.72, -9.72]) for (const v of [5.35, -5.9]) { block(YELLOW, u - 0.38, u + 0.38, v - 0.38, v + 0.38, 23.4, 24.15); block(YELLOW, u - 0.44, u + 0.44, v - 0.44, v + 0.44, 24.15, 24.28); }
  for (const f of [side([-8.7, -6.3], [-8.7, -12.5]), side([-8.7, -12.5], [8.7, -12.5]), side([8.7, -12.5], [8.7, -6.3])]) k.pane(YELLOW, f, 0, f.long, 20, 24.05, 0);
  k.lid(LEAD, rear, 24.05);
  // A lead roof curves up from the low block to the square base.
  const lead = [[0.45, 23.4], [1.2, 24.1], [2.2, 24.6], [3.7, 24.95]].map(([e, z]) => { const q = 1 - e / 10.1; return lift(box(-10.1 * q, 10.1 * q, -6.25, 5.75 - e * 0.05), z); });
  s.skin(LEAD, lead);
  const B = 6.3, base = box(-B, B, -6.05, 6.15);
  for (const f of [side([B, 6.15], [-B, 6.15]), side([-B, 6.15], [-B, -6.05]), side([-B, -6.05], [B, -6.05]), side([B, -6.05], [B, 6.15])]) {
    k.pane(YELLOW, f, 0, f.long, 22, 25.4, 0); for (const [a, b] of [[0, 1.3], [f.long - 1.3, f.long]]) k.block(YELLOW, f, a, b, 23.7, 25.3, 0, 0.07); k.block(YELLOW, f, 3.5, f.long - 3.5, 23.7, 25.3, 0, 0.09);
    k.block(STONE, f, -0.05, f.long + 0.05, 23.42, 23.72, 0, 0.13);
  }
  k.ledge(COPPER, base, [[0, 25.28], [0.12, 25.34], [0.25, 25.45], [0.25, 25.68], [0, 25.76]]); k.lid(COPPER, base, 25.76);
  const signs = side([B, 6.15], [-B, 6.15]); write(DARK, signs, B, 24.92, 0.12, 0.33, "IMPERIAL", 2.3); write(DARK, signs, B, 24.28, 0.12, 0.44, "WAR MUSEUM", 4.1);
  const west = side([-B, 6.15], [-B, -6.05]); write(DARK, west, 6.1, 24.92, 0.12, 0.33, "IMPERIAL", 2.3); write(DARK, west, 6.1, 24.28, 0.12, 0.44, "WAR MUSEUM", 4.1);
  // Curled stone brackets on both sides of the base.
  for (const v of [5.7, -5.55]) for (const e of [1, -1]) {
    const f = side([20, v], [-20, v]), curl = [[6.25, 23.42], [9.05, 23.42], [9.1, 23.85], [8.85, 24.2], [8.4, 24.3], [8.05, 24.2], [7.75, 24.35], [7.5, 24.75], [7.15, 24.85], [7.1, 25.25], [6.85, 25.45], [6.55, 25.4], [6.25, 25.2]].map(([u, z]) => [20 - u * e, z]);
    k.slab(STONE, f, e > 0 ? curl.reverse() : curl, -0.45, 0.1); for (const [u, z, r] of [[8.55, 23.95, 0.3], [6.8, 25.13, 0.24]]) k.hoop(STONE, f, [20 - u * e, z], [[r, 0.1], [r * 0.85, 0.2], [r * 0.5, 0.2], [r * 0.35, 0.1]], 14);
  }
  // A copper ball on scrolls at each corner.
  for (const u of [5.6, -5.6]) for (const v of [5.45, -5.35]) {
    k.square(COPPER, u, v, [[0.62, 25.7], [0.62, 26.2], [0.7, 26.25], [0.7, 26.35], [0.5, 26.4]]); k.square(COPPER, u, v, [[0.55, 26.35], [0.5, 26.6], [0.26, 26.8], [0.22, 27.0], [0.32, 27.15], [0.3, 27.25]], 45);
    k.turned(RIB, u, v, [[0.2, 27.15], [0.42, 27.42], [0.44, 27.5], [0.4, 27.55], [0.38, 27.75], [0.24, 27.93], [0.02, 28.0]], 14);
  }

  // ---------- The drum and the dome, with eight sides ----------
  const MID = 0.05, eight = (r, turn = 22.5) => Array.from({ length: 8 }, (_, i) => { const a = ((i * 45 + turn) * PI) / 180, q = r / cos(PI / 8); return [q * cos(a), MID + q * sin(a)]; }), ring = (r, z) => eight(r).map(([u, v]) => [u, z, -v]), faces = (r) => { const p = eight(r); return p.map((a, i) => side(a, p[(i + 1) % 8])); };
  s.skin(STONE, [ring(6.05, 25.7), ring(6.05, 26.02), ring(5.95, 26.1), ring(5.95, 26.25), ring(5.7, 26.27)], { cap: false });
  const R = 5.68, half = R * tan(PI / 8);
  for (const f of faces(R)) {
    const c = half, r = 0.71;
    k.wall(DRUM, f, 0, 2 * c, 26.2, 32.5, 0, [{ u0: c - r, u1: c + r, y0: 26.9, y1: 30.7, arch: true, deep: 0.3, fill: (h, e) => { k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, e + 0.01); for (const t of [-0.25, 0.25]) k.pane(DARK, f, c + t - 0.03, c + t + 0.03, h.y0, 30.55, e + 0.04); for (let i = 0; i <= 6; i++) k.pane(DARK, f, h.u0, h.u1, 26.9 + i * 0.51, 26.96 + i * 0.51, e + 0.04); } }]);
    k.block(STONE, f, c - 0.75, c + 0.75, 26.25, 26.9, 0, 0.1);
    k.hoop(DRUM, f, [c, 29.99], [[1.0, 0], [0.98, 0.09], [0.84, 0.09], [0.8, 0.04], [0.71, 0.04], [0.71, 0]], 18, 0, 0.5);
    for (const [a, b] of [[0.95, c - 0.71], [c + 0.71, 2 * c - 0.95]]) { k.block(DRUM, f, a, b, 29.45, 29.6, 0, 0.07); k.block(DRUM, f, a, b, 29.78, 29.95, 0, 0.1); }
  }
  // Two flat columns meet at each corner, with leafy tops.
  for (const f of faces(5.88)) {
    const long = f.long, one = (m, w, z0, z1, d) => { for (const [a, b] of [[-0.02, w], [long - w, long + 0.02]]) k.block(m, f, a, b, z0, z1, -0.25, d); };
    one(STONE, 1.1, 26.25, 26.5, 0.08); one(STONE, 1.02, 26.5, 31.65, 0); one(STONE, 1.06, 31.65, 31.75, 0.05); one(STONE, 1.05, 31.75, 32.05, 0.05); one(STONE, 1.12, 32.05, 32.3, 0.11); one(STONE, 1.2, 32.3, 32.5, 0.17);
    for (const m of [0.2, 0.52, 0.85]) for (const u of [m, long - m]) { k.block(STONE, f, u - 0.1, u + 0.1, 31.8, 32.0, 0.05, 0.13); k.block(STONE, f, u - 0.12, u + 0.12, 32.08, 32.26, 0.11, 0.2); }
  }
  s.skin(STONE, [[5.85, 32.5], [5.95, 32.5], [5.95, 32.72], [6.0, 32.74], [6.0, 32.92], [6.1, 32.98], [5.92, 33.02], [5.92, 33.4]].map(([r, z]) => ring(r, z)), { cap: false });
  for (const f of faces(5.92)) k.row(STONE, f, 0.1, f.long - 0.1, 0.72, 0.2, 33.08, 33.42, 0, 0.36);
  s.skin(STONE, [ring(5.92, 33.38), ring(6.35, 33.44), ring(6.4, 33.6)], { cap: false }); s.skin(COPPER, [ring(6.4, 33.6), ring(6.45, 33.72), ring(6.45, 33.9), ring(5.85, 34.05), ring(5.85, 34.6), ring(5.72, 34.66)], { cap: false });
  const curve = [[34.6, 5.72], [36.2, 5.62], [37.2, 5.5], [38.0, 5.36], [39.5, 4.98], [41.0, 4.32], [41.8, 3.78], [42.4, 3.27], [43.2, 2.35], [43.65, 1.72], [44.0, 1.2]], levels = Array.from({ length: 23 }, (_, i) => 34.6 + 9.4 * sin((i / 22) * (PI / 2)));
  s.skin(COPPER, levels.map((z) => ring(along(curve, z), z)));
  // Rolled seams on the corners and thinner ones on each side.
  levels.slice(1).forEach((z, i) => {
    const y = levels[i], a = eight(along(curve, y) + 0.01), b = eight(along(curve, z) + 0.01);
    a.forEach((p, n) => { bar(RIB, [...p, y], [...b[n], z], 0.17, 0.12); const o = (n + 1) % 8; for (const t of [0.25, 0.75]) if (z < 43.4 && (y > 36.6 || t !== 0.5)) bar(RIB, [mix(p[0], a[o][0], t), mix(p[1], a[o][1], t), y], [mix(b[n][0], b[o][0], t), mix(b[n][1], b[o][1], t), z], 0.06, 0.05); });
  });
  // A round opening in a stone frame at the foot of each side.
  for (const f of faces(5.6)) {
    const c = f.long / 2, shape = [[-1.2, 34.1], [1.2, 34.1], [1.22, 34.5], [1.0, 34.75], [0.95, 35.3], [1.0, 35.75]], bow = Array.from({ length: 11 }, (_, i) => [cos((i / 10) * PI), 35.75 + sin((i / 10) * PI)]);
    k.slab(STONE, f, [...shape, ...bow.slice(1, -1), ...[[-1.0, 35.75], [-0.95, 35.3], [-1.0, 34.75], [-1.22, 34.5]]].map(([u, z]) => [c + u, z]), -1.6, 0.2);
    k.hoop(STONE, f, [c, 35.75], [[0.95, 0.2], [0.9, 0.32], [0.72, 0.34], [0.6, 0.26], [0.57, 0.21]], 24); k.hoop(DARK, f, [c, 35.75], [[0.58, 0.225], [0.005, 0.225]], 24);
    for (const e of [-1, 1]) k.hoop(STONE, f, [c + e * 0.98, 34.52], [[0.19, 0.2], [0.17, 0.3], [0.01, 0.3]], 10);
    const [u, , v] = f.at(c, 0, 0.05); k.turned(COPPER, u, -v, [[0.14, 36.72], [0.08, 36.85], [0.17, 37.0], [0.13, 37.14], [0.05, 37.2], [0.01, 37.55]], 8);
  }
  // The lantern on top, with its own small dome, a ball and a spike.
  s.skin(COPPER, [ring(1.3, 43.9), ring(1.3, 44.12), ring(1.08, 44.2), ring(1.08, 44.35), ring(0.94, 44.38), ring(0.94, 45.85)], { cap: false });
  for (const f of faces(0.94)) { k.pane(DARK, f, f.long / 2 - 0.15, f.long / 2 + 0.15, 44.5, 45.6, 0.02); k.block(RIB, f, -0.06, 0.12, 44.35, 45.85, 0, 0.1); k.block(RIB, f, f.long - 0.12, f.long + 0.06, 44.35, 45.85, 0, 0.1); }
  s.skin(COPPER, [ring(1.0, 45.83), ring(1.05, 46.0), ring(1.24, 46.2), ring(1.28, 46.42), ring(1.0, 46.55), ring(0.93, 46.58), ring(0.92, 46.9), ring(0.84, 47.35), ring(0.68, 47.85), ring(0.45, 48.25), ring(0.2, 48.5), ring(0.16, 48.58)]);
  k.turned(RIB, 0, MID, [[0.2, 48.55], [0.1, 48.7], [0.22, 48.88], [0.24, 49.0], [0.16, 49.15], [0.06, 49.22], [0.08, 49.35], [0.012, 49.95]], 10);
  // Flagpoles, without flags.
  k.turned(WHITE, 0, 7.4, [[0.1, 22.3], [0.055, 31.6], [0.14, 31.65], [0.1, 31.8], [0.01, 31.85]], 8); for (const u of [17.2, -17.2]) k.turned(WHITE, u, 3.6, [[0.07, 20.7], [0.04, 25.4], [0.01, 25.5]], 6);

  // ---------- The newer roofs behind: a vault over the atrium between two low roofs ----------
  const N = -13.2, S = -91.2, SPRING = 24.5, VAULT = 6.6, bow = (r, v, n = 24) => Array.from({ length: n + 1 }, (_, i) => [r * cos((i / n) * PI), v, SPRING + r * sin((i / n) * PI)]);
  const vault = (m, r, v0, v1) => { const a = bow(r, v0), b = bow(r, v1); a.slice(1).forEach((p, i) => quad(m, a[i], p, b[i + 1], b[i])); };
  vault(BARREL, VAULT, N, -50); vault(LEAD, VAULT, -50, S);
  for (let v = N; v > S; v -= 2.44) { const a = bow(VAULT + 0.03, v, 12); a.slice(1).forEach((p, i) => bar(v > -50 ? WHITE : DARK, a[i], p, 0.08)); }
  for (const v of [-48.9, -51.2]) for (const r of [VAULT + 0.1, VAULT + 0.55]) { for (const o of [-0.35, 0.35]) { const a = bow(r, v + o, 16); a.slice(1).forEach((p, i) => bar(WHITE, a[i], p, 0.09)); } const a = bow(r, v - 0.35, 16), b = bow(r, v + 0.35, 16); a.forEach((p, i) => bar(WHITE, p, b[i], 0.07)); }
  for (const [v, w] of [[N, 1], [S, -1]]) {
    const f = side([w * 10, v], [-w * 10, v]), fan = (r, n = 24) => Array.from({ length: n + 1 }, (_, i) => [10 + r * cos((i / n) * PI), SPRING + r * sin((i / n) * PI)]), out = fan(VAULT);
    out.slice(1).forEach((p, i) => s.tri(GLASS, f.at(10, SPRING, 0), f.at(...out[i], 0), f.at(...p, 0))); k.hoop(WHITE, f, [10, SPRING], [[VAULT + 0.1, 0], [VAULT + 0.05, 0.12], [VAULT - 0.3, 0.12], [VAULT - 0.35, 0]], 28, 0, 0.5); k.hoop(WHITE, f, [10, SPRING], [[3.1, 0.06], [2.95, 0.06]], 24, 0, 0.5);
    for (let i = 1; i < 18; i++) { const a = (i / 18) * PI; s.bar(WHITE, f.at(10 + 0.6 * cos(a), SPRING + 0.6 * sin(a), 0.05), f.at(10 + (VAULT - 0.2) * cos(a), SPRING + (VAULT - 0.2) * sin(a), 0.05), -0.07, 0.07); }
    k.block(LEAD, f, 10 - 7.2, 10 + 7.2, w > 0 ? 20 : 17.7, SPRING, -0.3, 0.05);
  }
  // Each low roof rises in one step near the wall, and then gently toward the vault. A slot crosses both.
  const profile = [[27.3, 21.05], [21.2, 21.55], [20.3, 21.6], [19.7, 23.05], [7.1, 25.35], [VAULT - 0.1, 25.4]];
  const strip = (w, v0, v1, list, m = () => LEAD) => { list.slice(1).forEach((q, i) => { const p = list[i], c = [[w * p[0], v0, p[1]], [w * q[0], v0, q[1]], [w * q[0], v1, q[1]], [w * p[0], v1, p[1]]]; quad(m(i), ...(w > 0 ? c : c.reverse())); }); };
  const close = (w, v, list, north) => list.slice(1).forEach((q, i) => { const p = list[i], c = [[w * p[0], v, 20], [w * q[0], v, 20], [w * q[0], v, q[1]], [w * p[0], v, p[1]]]; quad(LEAD, ...((w > 0) === north ? c : c.reverse())); });
  const low = profile.slice(0, 3), high = profile.slice(2), east = [[20.3, 21.6], [20.2, 23.3], [VAULT - 0.1, 23.4]];
  for (const w of [1, -1]) {
    strip(w, -14.2, -90, low); close(w, -14.2, profile, true);
    strip(w, -14.2, -51.7, high); close(w, -51.7, high, false); strip(w, -51.7, -53.6, [[20.3, 21.5], [VAULT - 0.1, 21.5]]); close(w, -53.6, w > 0 ? east : high, true);
    for (let v = -16; v > -50; v -= 2.44) bar(WHITE, [w * 19.6, v, 23.12], [w * 14.5, v, 24.05], 0.07);
    quad(BARREL, ...((q) => (w > 0 ? q : q.reverse()))([[w * 19.5, -15, 23.12], [w * 14.5, -15, 24.03], [w * 14.5, -50.5, 24.03], [w * 19.5, -50.5, 23.12]]));
  }
  strip(-1, -53.6, -90, high); close(-1, -90, profile, false);
  // On the east the low roof ends in five rows of skylights and a plant room.
  strip(1, -53.6, -92.8, east); close(1, -92.8, east, false);
  for (const f of [side([VAULT, S], [VAULT, N]), side([-VAULT, N], [-VAULT, S])]) k.pane(LEAD, f, 0, f.long, 21, SPRING, 0);
  for (let i = 0; i < 5; i++) { const v = -55.2 - i * 3.72, a = [9.3, v, 23.35], b = [18.6, v, 23.35], c = [18.6, v - 1.7, 24.7], d = [9.3, v - 1.7, 24.7], e = [18.6, v - 3.6, 23.35], g = [9.3, v - 3.6, 23.35]; quad(GLASS, b, a, d, c); quad(LEAD, c, d, g, e); tri(LEAD, b, c, e); tri(LEAD, a, g, d); }
  block(LEAD, 9.3, 18.7, -92.8, -79.4, 23, 25.2);

  // ---------- The rear ----------
  // The back of the west wing, a brick stair tower, and the porch of the loading bay under the vault.
  const back = side([-27.6, -90.2], [-13.9, -90.2]), rows = [3, 6, 9].flatMap((u) => [[8.05, 11], [12.7, 15.5]].map(([a, b]) => round_(back, u, 1.1, a, b)));
  k.wall(SIDE, back, 0, back.long, FOOT, 21, 0, rows); curb(STONE, back, 0, back.long, 21, 21.25, -0.35, 0.05); k.block(STONE, back, 0, back.long, 12.33, 12.6, 0, 0.07);
  block(SIDE, -27.5, -19.85, -94.1, -90.1, FOOT, 7.6);
  block(SIDE, -13.9, -6.7, -93.6, -89.9, FOOT, 23.3); quad(LEAD, [-13.9, -93.6, 23.35], [-6.7, -93.6, 23.35], [-6.7, -89.9, 23.35], [-13.9, -89.9, 23.35]);
  const tower = side([-13.9, -93.6], [-6.7, -93.6]); k.slab(SIDE, tower, [[2, 23.3], [7.2, 23.3], [7.2, 25.4], [4.8, 25.4]], -3.5, 0); for (const y of [8, 12.5, 17, 21.5]) k.pane(DARK, tower, 5.1, 6.6, y, y + 1.4, 0.03);
  block(LEAD, -6.7, 6.6, -93.1, -91.1, 17.7, 23.5); block(CONCRETE, -6.7, 6.6, -93.1, -91.1, 16.8, 17.7); block(MODERN, -6.7, 6.6, -91.3, -90.9, FOOT, 17); for (const u of [-5.2, 5.4]) k.turned(WHITE, u, -92.5, [[0.3, FOOT], [0.3, 16.8]], 12);
  block(DARK, 6.6, 13.1, -96.6, -90.5, FOOT, 21.8);
  // The rear wing of the east side: brown brick with pale bands, and dark windows between them.
  const E = 27.4, SOUTH = -104.1, plan = [[13.1, SOUTH], [E, SOUTH], [E, -62.8], [20, -62.8], [20, -92.8], [13.1, -92.8]];
  plan.forEach((a, i) => {
    const f = side(a, plan[(i + 1) % plan.length]); k.pane(MODERN, f, 0, f.long, FOOT, 21, 0);
    if (i === 3 || i === 4) return;
    for (const [z0, z1, d] of [[6.9, 7.7, 0.12], [12.0, 12.35, 0.08], [15.7, 16.05, 0.08], [19.3, 19.65, 0.08], [20.75, 21.35, 0.2]]) curb(WHITE, f, 0, f.long, z0, z1, -0.1, d);
    if (i === 1) for (let n = 0; n < 14; n++) { const u = 4.2 + n * 2.62; for (const [z0, z1] of [[7.8, 11.9], [12.45, 15.6], [16.15, 19.2]]) { if (n % 3 === 2 && z0 < 8) continue; k.block(LEAD, f, u - 0.08, u + 1.63, z0, z1, 0, 0.05); k.pane(GLASS, f, u, u + 1.55, z0 + 0.08, z1 - 0.08, 0.06); k.pane(LEAD, f, u, u + 1.55, mix(z0, z1, 0.38), mix(z0, z1, 0.38) + 0.1, 0.08); } if (n > 2 && n < 10) k.pane(GLASS, f, u, u + 1.4, 19.75, 20.65, 0.03); }
  });
  k.lid(LEAD, plan, 21.3); block(MODERN, 14.2, 26.4, -103, -93.2, 21.3, 22.3); block(MODERN, 20.6, 26.4, -93.2, -63.5, 21.3, 22.2);

  // ---------- Two 15-inch naval guns in the garden ----------
  // The scan shows them 0.6 m west of the building's middle.
  const BASE = 5.1, BREECH = [30.6, 7.3], WEST = -0.6, rise = 0.13, tube = (u, list, n = 24) => { // `list` holds [meters from the breech, radius].
    const c = cos(rise), d = sin(rise), at = list.map(([t, r]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI, x = r * cos(a), y = r * sin(a); return [u - x, BREECH[1] + t * d + y * c, -(BREECH[0] + t * c - y * d)]; })); return at; };
  for (const e of [1, -1]) {
    const u = WEST + e * 2.05;
    s.skin(BRONZE, tube(u, [[-0.02, 0.74], [-0.02, 0.8], [0.18, 0.8]]), { cap: false, base: true });
    s.skin(GUN, tube(u, [[0.18, 0.81], [1.2, 0.8], [1.45, 0.67], [2.3, 0.66], [2.31, 0.7], [2.55, 0.7], [2.56, 0.65], [4.1, 0.63], [4.11, 0.68], [4.55, 0.68], [4.56, 0.62], [8.4, 0.54], [8.42, 0.5], [15.7, 0.37], [15.72, 0.385], [16.5, 0.385]]), { cap: false });
    s.skin(WHITE, tube(u, [[15.75, 0.39], [16.52, 0.39], [16.52, 0.2]]), { cap: false }); s.skin(DARK, tube(u, [[16.4, 0.22], [16.5, 0.21]]));
    // The breech: a pale block in a dark ring, with its hinge and arm on the outer side.
    s.skin(GUN, tube(u, [[0.3, 0.56], [-0.05, 0.56]]).map((r) => r.reverse())); block(BRONZE, u + e * 0.45 - 0.55, u + e * 0.45 + 0.55, 30.28, 30.52, 7.2, 7.52); block(BRONZE, u + e * 0.82 - 0.2, u + e * 0.82 + 0.2, 30.25, 30.95, 6.75, 8.1); block(BRONZE, u + e * 0.4 - 0.6, u + e * 0.4 + 0.6, 30.35, 30.6, 7.85, 8.08);
    for (const t of [2.75, 5.0]) { const v = BREECH[0] + t; block(GUN, u - 0.85, u + 0.85, v - 0.25, v + 0.25, 6.7, BREECH[1] + t * rise - 0.42); }
  }
  // They rest on one block of concrete, which stands on a narrower foot.
  const prism = (m, w, points) => { const f = { at: (a, y, d) => [WEST + d, y, -a] }; k.slab(m, f, points, -w, w); };
  prism(CONCRETE, 2.75, [[33.0, 6.35], [35.2, 5.95], [36.4, 5.95], [36.9, 6.9], [36.7, 7.05], [33.1, 6.8]]); block(CONCRETE, WEST - 1.9, WEST + 1.9, 34.7, 36.2, FOOT, 6.1); block(GUN, WEST - 2.55, WEST + 2.55, 33.1, 34.8, FOOT, 6.32);
  for (const [side, v] of [[1.5, 27.4], [-1.5, 27.4], [4.6, 32.2], [-4.6, 32.2], [4.6, 37.4], [-4.6, 37.4]]) { const u = WEST + side; k.turned(SHELL, u, v, [[0.2, BASE - 0.4], [0.2, BASE + 1.05], [0.17, BASE + 1.3], [0.07, BASE + 1.62]], 12); k.turned(DARK, u, v, [[0.075, BASE + 1.6], [0.01, BASE + 1.75]], 6); k.turned(DARK, u, v, [[0.21, BASE + 0.1], [0.21, BASE + 0.18]], 12); }

  k.lower(ZERO); k.turn(-TURN);
  return k.save();
}

if (process.argv[2] === "--save") writeFileSync(process.argv[3], museum());
else if (process.argv[2]) {
  const dir = mkdtempSync(join(tmpdir(), "museum-")), file = join(dir, "museum.glb");
  writeFileSync(file, museum());
  await addLandmark(process.argv[2], file, {
    building: "w8614496", id: "imperial-war-museum", name: "Imperial War Museum London", by: "jasoncartwright", at: AT,
    source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme",
    notes: "Drawn in site/scripts/art/imperial-war-museum.mjs. Walls and roofs measured from the Environment Agency's 1 m laser scan of 12 December 2020. Dome, columns and front windows measured from an open photo matched to the scan, so the top of the spike, 45 m above the ground under the dome, is good to about half a meter. The older east side is drawn like the west side, and parts under about half a meter are estimated. The newer atrium and rear wing are plain shapes. The flags are left out.",
  }, console.log);
  rmSync(dir, { recursive: true });
  // The map scatters typical trees over the park, and one grew through the guns. The scan shows none there.
  const trees = join(process.argv[2], "trees.bin"), b = readFileSync(trees), list = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), { center } = JSON.parse(readFileSync(join(process.argv[2], "place.json"), "utf8"));
  const [x, y] = project(center).to({ lat: AT[0], lon: AT[1] }), clear = (east, north) => abs(east) < 5 && north > 27 && north < 49, kept = [];
  for (let i = 0; i < list.length; i += 3) if (!clear((list[i] - x) / 2, (list[i + 1] - y) / 2)) kept.push(list[i], list[i + 1], list[i + 2]);
  if (kept.length < list.length) { writeFileSync(trees, Buffer.from(Int16Array.from(kept).buffer)); console.log(`Trees taken away: ${(list.length - kept.length) / 3}`); }
}
