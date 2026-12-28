// The Musée d'Orsay in Paris, drawn in code: Victor Laloux's station of 1900 with its two clock pavilions, the glazed vestibule and nave, and the former hotel around the west court.
// The plan follows OpenStreetMap. Every roof, the clock pavilions, the statues' height and the belvederes are measured from IGN's LiDAR HD (0.5 m grid), and the roofs' materials from IGN's aerial photo.
// The river front and the west front are measured from openly licensed photos on Wikimedia Commons, scaled to the scan. The Rue de Lille front is estimated from its corner, and ornament is simplified.
// Run with: node site/scripts/art/orsay.mjs places/fr/paris
// Or save it as a file: node site/scripts/art/orsay.mjs --save out.glb
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, lift, masonry, sides } from "./masonry.mjs";
import { egg, join as blend, mesh, rod, box as brick } from "./sculpt.mjs";

const { PI, cos, sin, abs, max, min, round } = Math;
/** Drawn square to the river front: x runs along it toward the east, y toward the river. TURN is counterclockwise from true east. Heights are meters above 33.57 m, and the quay is at ZERO. */
const AT = [48.8599, 2.3266], TURN = -25.1, ZERO = 0.35;

const WALL = "ashlar #d9ccac", STONE = "stone #e1d6ba", SHADE = "stone #c9bb99", SLATE = "slate #4b5157", ZINC = "lead #a3abad", PALE = "metal #c3c9c8", ROOF = "lead #b1b7b8", PANES = "metal #71868a", GABLE = "lamp #4b5a5c", GLASS = "metal #434f55", LIT = "lamp #39444a", TALL = "lamp #55645e", IRON = "metal #59645a", CANOPY = "metal #8d9b8e", DOOR = "paint #6d3b2b", DIAL = "lamp #e9e6d6", FACE = "metal #59666b", DARK = "metal #25282a", BALCONY = "metal #33383a";

/** Real glass on this map lights up after dark in squares that would cut these windows in two. So every window here is wholly lit or wholly dark, about one small one in three. */
let count = 0;
const choose = () => ((count++ * 0.618 * 7.3) % 1 < 0.34 ? LIT : GLASS);

const line = (ax, ay, bx, by) => sides([[ax, ay], [bx, by]])[0];
/** Fronts seen from outside, around a middle. To the right is west on the river front, and east on the Rue de Lille. */
const north = (x, y) => line(x + 1, y, x - 1, y), south = (x, y) => line(x - 1, y, x + 1, y), west = (x, y) => line(x, y + 1, x, y - 1), east = (x, y) => line(x, y - 1, x, y + 1);
/** Where the Rue de Lille front runs: the plan isn't quite square there. */
const street = (x) => -37.9 + (x + 88.4) * 0.0173;
/** The seven bays of the river front, from east to west, with the names over them. */
const BAYS = [["RODEZ", "TULLE"], ["POITIERS", "LIMOGES"], ["ORLEANS", "BOURGES"], ["BORDEAUX", "TOULOUSE"], ["NANTES", "ANGERS"], ["VANNES", "LORIENT"], ["QUIMPER", "AURILLAC"]].map((names, i) => ({ names, x: 55.3 - i * 14.5, statue: i % 2 === 1 }));
const EAST = 72.65, WEST = -49.1, FRONT = 39;

// Capital letters as strokes on a grid 4 wide and 6 high.
const STROKES = { A: ["0,0 2,6 4,0", "1,2 3,2"], B: ["0,0 0,6 3,6 3.6,4.6 3,3.2 0,3.2", "3,3.2 4,1.8 3.2,0 0,0"], C: ["4,5 2.6,6 1,5.6 0,3 1,.4 2.6,0 4,1"], D: ["0,0 0,6 2.4,6 4,4 4,2 2.4,0 0,0"], E: ["4,6 0,6 0,0 4,0", "0,3 3,3"], G: ["4,5 2.6,6 1,5.6 0,3 1,.4 2.6,0 4,.8 4,2.8 2.6,2.8"], I: ["2,0 2,6"], L: ["0,6 0,0 4,0"], M: ["0,0 0,6 2,2 4,6 4,0"], N: ["0,0 0,6 4,0 4,6"], O: ["2,0 .4,1 0,3 .4,5 2,6 3.6,5 4,3 3.6,1 2,0"], P: ["0,0 0,6 3,6 4,4.6 3,3 0,3"], Q: ["2,0 .4,1 0,3 .4,5 2,6 3.6,5 4,3 3.6,1 2,0", "2.4,1.6 4.2,-.6"], R: ["0,0 0,6 3,6 4,4.6 3,3 0,3", "2,3 4,0"], S: ["4,5 2.6,6 .8,5.6 .4,4.2 3.6,2.2 3.4,.6 1.6,0 0,1"], T: ["0,6 4,6", "2,6 2,0"], U: ["0,6 0,1.2 1.4,0 2.6,0 4,1.2 4,6"], V: ["0,6 2,0 4,6"], X: ["0,0 4,6", "0,6 4,0"], Z: ["0,6 4,6 0,0 4,0"], "-": ["1,3 3,3"] };

export function orsay() {
  const k = masonry(), s = k.s, { quad } = s;
  const roofPlane = (m, x0, x1, [ya, za], [yb, zb]) => quad(m, [x0, zb, -yb], [x1, zb, -yb], [x1, za, -ya], [x0, za, -ya]);
  /** A strip between two spots on a front. */
  const stroke = (m, f, [a, b], [c, d], w, out) => { const l = Math.hypot(c - a, d - b) || 1, p = (-(d - b) / l) * w / 2, q = ((c - a) / l) * w / 2; quad(m, f.at(a - p, b - q, out), f.at(c - p, d - q, out), f.at(c + p, d + q, out), f.at(a + p, b + q, out)); };
  const write = (m, f, text, u, y, high, out) => {
    const g = high / 6, step = g * 5.6, from = u - (text.length * step - g * 1.6) / 2;
    [...text].forEach((c, i) => STROKES[c].forEach((l) => { const p = l.split(" ").map((q) => q.split(",").map(Number)); for (let j = 1; j < p.length; j++) stroke(m, f, [from + i * step + p[j - 1][0] * g, y + p[j - 1][1] * g], [from + i * step + p[j][0] * g, y + p[j][1] * g], g * 0.95, out); }));
  };
  const half = (r, n = 16) => Array.from({ length: n + 1 }, (_, i) => [r * cos((i / n) * PI), r * sin((i / n) * PI)]);
  /** Glass behind an opening with a frame, `bars` upright ones and `rows` across. */
  const glazed = (f, bars, rows, frame = IRON, w = 0.07, glass) => (h, e) => {
    const pane = glass ?? choose();
    const r = (h.u1 - h.u0) / 2, c = (h.u0 + h.u1) / 2, top = h.arch ? h.y1 - r : h.y1, high = (u) => (h.arch ? top + Math.sqrt(max(0, r * r - (u - c) ** 2)) : top);
    k.pane(pane, f, h.u0, h.u1, h.y0, top, e);
    if (h.arch) k.slab(pane, f, half(r).map(([a, b]) => [c + a, top + b]), e - 0.05, e);
    for (let i = 1; i <= bars; i++) { const u = h.u0 + (2 * r * i) / (bars + 1); k.pane(frame, f, u - w / 2, u + w / 2, h.y0, high(u) - 0.02, e + 0.05); }
    for (let i = 1; i <= rows; i++) { const y = h.y0 + ((h.y1 - h.y0) * i) / (rows + 1), wide = y > top ? Math.sqrt(max(0, r * r - (y - top) ** 2)) : r; k.pane(frame, f, c - wide, c + wide, y - w / 2, y + w / 2, e + 0.05); }
    for (const u of [h.u0 + w / 2, h.u1 - w / 2]) k.pane(frame, f, u - w / 2, u + w / 2, h.y0, top, e + 0.05);
  };
  const hole = (f, u, w, y0, y1, o = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.35, side: STONE, fill: glazed(f, o.bars ?? 1, o.rows ?? 1, o.frame ?? DARK, 0.07, o.arch ? TALL : undefined), ...o });
  /** The cornice that crosses a front, with small blocks under it. */
  const cornice = (f, u0, u1, y, d, big = 1) => {
    k.mould(STONE, f, u0, u1, [[d, y], [d + 0.15 * big, y + 0.1 * big], [d + 0.2 * big, y + 0.35 * big], [d + 0.7 * big, y + 0.45 * big], [d + 0.8 * big, y + 0.8 * big], [d, y + 0.9 * big]]);
    k.row(STONE, f, u0, u1, 0.62, 0.3, y + 0.14 * big, y + 0.42 * big, d + 0.1, d + 0.55 * big);
  };
  const rail = (f, u0, u1, y, d) => { k.block(STONE, f, u0, u1, y, y + 0.12, d - 0.3, d); k.block(STONE, f, u0, u1, y + 0.72, y + 0.9, d - 0.32, d + 0.02); k.row(STONE, f, u0, u1, 0.42, 0.2, y + 0.12, y + 0.72, d - 0.24, d - 0.06); };
  /** Leaves and fruit as a sagging row of lumps. */
  const lump = (m, f, u, y, d, r, h = r) => { const n = 8, ring = (q, o) => Array.from({ length: n }, (_, i) => f.at(u + q * r * cos((i / n) * 2 * PI), y + q * h * sin((i / n) * 2 * PI), d + o)); const a = ring(1, 0), b = ring(0.72, r * 0.55), c = f.at(u, y, d + r * 0.8); for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(m, a[i], a[j], b[j], b[i]); s.tri(m, b[i], b[j], c); } };
  const garland = (f, u0, u1, y, d, sag, r) => { const n = max(4, round(abs(u1 - u0) / (r * 1.15))); for (let i = 0; i <= n; i++) { const t = i / n; lump(STONE, f, u0 + (u1 - u0) * t, y - sag * 4 * t * (1 - t), d, r * (0.75 + sin(t * PI) * 0.45)); } };
  /** The mask over an arch. */
  const mask = (f, u, y, d, k1 = 1) => { k.block(STONE, f, u - 0.45 * k1, u + 0.45 * k1, y - 1.3 * k1, y + 0.7 * k1, d, d + 0.45); lump(STONE, f, u, y, d + 0.4, 0.75 * k1, 0.95 * k1); lump(STONE, f, u, y - 0.95 * k1, d + 0.35, 0.5 * k1, 0.8 * k1); lump(STONE, f, u, y - 1.75 * k1, d + 0.2, 0.3 * k1, 0.65 * k1); for (const e of [-1, 1]) lump(STONE, f, u + e * 0.65 * k1, y + 0.35 * k1, d + 0.2, 0.4 * k1); };
  /** Stones around an arch. */
  const voussoirs = (f, u, y, r0, r1, d, n) => { for (let i = 0; i < n; i++) { const a = (i + 0.04) / n * PI, b = (i + 0.96) / n * PI, q = (r, t) => [u + r * cos(t), y + r * sin(t)]; k.slab(STONE, f, [q(r0, a), q(r1, a), q(r1, b), q(r0, b)], d, d + 0.12); } };

  // ---- The river front between the pavilions.
  const X0 = WEST + 10, X1 = EAST - 10;
  for (const { x, names, statue } of BAYS) {
    const f = north(x, FRONT), r = 4.75, y = 7.75;
    k.wall(WALL, f, -5.15, 5.15, 0, 14.2, 0, [{ u0: -r, u1: r, y0: 0, y1: y + r, arch: true, deep: 0.55, side: STONE, open: true }]);
    // A carved border, then the great window behind it.
    k.hoop(STONE, f, [0, y], [[r, -0.55], [4.15, -0.55], [4.15, -1.1]], 28, 0, 0.5);
    for (const e of [-1, 1]) { k.block(STONE, f, e > 0 ? 4.15 : -r, e > 0 ? r : -4.15, 0, y, -1.1, -0.55); k.row(SHADE, f, e > 0 ? 4.25 : -r + 0.1, e > 0 ? r - 0.1 : -4.25, 1, 0.3, 0.4, y, -0.54, -0.52); }
    for (let i = 0; i < 34; i++) { const a = ((i + 0.5) / 34) * PI; lump(SHADE, f, 4.45 * cos(a), y + 4.45 * sin(a), -0.55, 0.14); }
    glazed(f, 13, 9, IRON, 0.06, TALL)({ u0: -4.15, u1: 4.15, y0: 0, y1: y + 4.15, arch: true }, -1.05);
    for (const u of [-2.2, 2.2]) k.block(PALE, f, u - 0.16, u + 0.16, 0, y + 3.5, -1.04, -0.75);
    k.block(IRON, f, -4.15, 4.15, 4.55, 4.95, -1.04, -0.7);
    // The glass canopy over the doors.
    const deep = 3.1; quad(CANOPY, f.at(-5, 4.62, deep), f.at(5, 4.62, deep), f.at(5, 5.15, -0.6), f.at(-5, 5.15, -0.6)); quad(CANOPY, f.at(5, 4.6, deep), f.at(-5, 4.6, deep), f.at(-5, 5.1, -0.6), f.at(5, 5.1, -0.6));
    k.block(IRON, f, -5, 5, 4.42, 4.66, deep - 0.08, deep); for (let i = 0; i <= 10; i++) quad(IRON, f.at(-5 + i - 0.04, 4.66, deep), f.at(-5 + i + 0.04, 4.66, deep), f.at(-5 + i + 0.04, 5.19, -0.6), f.at(-5 + i - 0.04, 5.19, -0.6));
    for (const u of [-3.6, 0, 3.6]) stroke(IRON, { at: (a, b, c) => f.at(u + c, b, a) }, [deep - 0.2, 4.7], [-0.6, 6.6], 0.07, 0);
    voussoirs(f, 0, y, r + 0.05, 6, 0, 21);
    // Names, cornice and mask.
    k.pane(STONE, f, -5.15, 5.15, 14, 15.5, 0.06); write(SHADE, f, names[0], -2.95, 14.75, 0.5, 0.1); write(SHADE, f, names[1], 2.95, 14.75, 0.5, 0.1);
    cornice(f, -5.15, 5.15, 15.4, 0.06); mask(f, 0, 14.3, 0.1);
    // The attic with its garlands and either a statue or a coat of arms.
    k.block(WALL, f, -6.3, 6.3, 16.2, 19.4, -1.1, -0.15); k.block(STONE, f, -6.3, 6.3, 19.4, 19.9, -1.2, 0);
    for (const e of [-1, 1]) { garland(f, e * 1.5, e * 5, 18.7, -0.15, 0.75, 0.42); lump(STONE, f, e * 5.1, 17.8, -0.15, 0.4, 0.9); lump(STONE, f, e * 2.4, 20.5, -0.6, 0.75); lump(STONE, f, e * 3.2, 20.2, -0.6, 0.45); }
    if (statue) {
      k.block(STONE, f, -1.45, 1.45, 17.6, 20.9, -1.3, 0.35); k.block(STONE, f, -1.7, 1.7, 20.9, 21.5, -1.6, 0.6); k.block(SHADE, f, -1, 1, 18.6, 20.3, 0.35, 0.42); lump(STONE, f, 0, 20.3, 0.4, 0.45, 0.6); lump(STONE, f, 0, 17.3, 0, 0.9, 1);
      seated(f, 21.5);
    } else {
      const oval = (a, b, n = 20) => Array.from({ length: n }, (_, i) => [a * cos((i / n) * 2 * PI), 19 + b * sin((i / n) * 2 * PI)]);
      k.slab(STONE, f, oval(1.55, 2), -1, 0.3); k.slab(STONE, f, oval(1.05, 1.45), 0.3, 0.5); lump(STONE, f, 0, 17, 0.1, 0.8, 0.9); for (const e of [-1, 1]) lump(STONE, f, e * 1.4, 20.3, 0.1, 0.5, 0.8);
      k.block(STONE, f, -0.75, 0.75, 21, 21.5, -0.6, 0.35); k.block(STONE, f, -0.9, 0.9, 21.5, 22, -0.7, 0.45); lump(STONE, f, 0, 21, 0.3, 0.5); k.row(STONE, f, -0.9, 0.9, 0.6, 0.36, 22, 22.4, -0.6, 0.4);
    }
  }
  /** Pairs of flat columns on a pier, from its base to its cornice. */
  const pier = (f, wide, d, single = false) => {
    k.block(WALL, f, -wide, wide, 0, 5.1, -0.8, d); k.block(STONE, f, -wide - 0.08, wide + 0.08, 0, 1.1, -0.8, d + 0.1); k.block(STONE, f, -wide - 0.12, wide + 0.12, 4.7, 5.15, -0.8, d + 0.15);
    k.block(WALL, f, -wide, wide, 5.1, 15.5, -0.8, d - 0.3);
    for (const e of single ? [0] : [-1, 1]) {
      const u = e * wide * 0.48, w = wide * (single ? 0.75 : 0.36); k.block(STONE, f, u - w, u + w, 5.15, 13.6, d - 0.3, d); k.block(STONE, f, u - w - 0.12, u + w + 0.12, 5.15, 5.6, d - 0.3, d + 0.12); k.block(STONE, f, u - w - 0.12, u + w + 0.12, 13.6, 14.2, d - 0.3, d + 0.14);
      k.row(SHADE, f, u - w + 0.08, u + w - 0.08, 0.27, 0.12, 6.3, 7.5, d, d + 0.03); k.block(STONE, f, u - w, u + w, 14.2, 15.5, d - 0.3, d + 0.02); k.row(SHADE, f, u - w + 0.15, u + w - 0.15, 0.3, 0.12, 14.55, 15.2, d + 0.02, d + 0.05);
    }
    cornice(f, -wide - 0.1, wide + 0.1, 15.4, d);
  };
  /** A pedestal with the railway's PO and a ball on top. */
  const pedestal = (f, d, w = 1.4) => { k.block(STONE, f, -w, w, 16.25, 19.8, d - 1.4, d); k.block(STONE, f, -w - 0.12, w + 0.12, 16.25, 16.7, d - 1.4, d + 0.12); write(SHADE, f, "PO", 0, 17.7, 0.95, d + 0.03); const c = f.at(0, 0, d - 0.7); s.skin(STONE, [[1.5, 19.8], [1.5, 20], [0.75, 20.7], [0.6, 21]].map(([r, y]) => [225, 315, 45, 135].map((a) => [c[0] + r * cos((a * PI) / 180), y, c[2] - r * sin((a * PI) / 180)]))); k.turned(STONE, c[0], -c[2], [[0.35, 21], [0.62, 21.4], [0.62, 21.75], [0.35, 22.1], [0, 22.2]], 10); };
  for (let i = 1; i < 7; i++) { const f = north(BAYS[0].x + 7.25 - i * 14.5, FRONT); pier(f, 2.1, 0.7); pedestal(f, 0.2); }
  for (const x of [EAST - 11, WEST + 11]) { const f = north(x, FRONT); k.block(WALL, f, -1.5, 1.5, 0, 19.4, -1.2, 0); pier(f, 0.95, 0.7, true); pedestal(f, 0.2, 0.95); }

  /** A seated figure in long robes, about 4.3 m tall. */
  function seated(f, y) {
    const body = (x, h, z) => {
      let d = brick(x, h - 0.75, z + 0.2, 1.05, 0.75, 0.75, 0.1);
      d = blend(d, rod(x, h, z, [0, 1.5, -0.1], [0, 2.9, -0.15], 0.72, 0.6), 0.3); d = blend(d, egg(x, h - 3.05, z + 0.12, 0.85, 0.35, 0.42), 0.25); d = blend(d, rod(x, h, z, [0, 3.2, -0.1], [0, 3.55, -0.05], 0.2, 0.18), 0.12); d = blend(d, egg(x, h - 3.88, z, 0.3, 0.42, 0.34), 0.08);
      for (const e of [-1, 1]) { d = blend(d, rod(x, h, z, [e * 0.35, 1.55, 0.1], [e * 0.5, 1.5, 1.05], 0.42, 0.36), 0.25); d = blend(d, rod(x, h, z, [e * 0.5, 1.5, 1.05], [e * 0.45, 0.1, 1.2], 0.38, 0.42), 0.25); d = blend(d, rod(x, h, z, [e * 0.78, 3, -0.1], [e * 1.15, 2, 0.1], 0.24, 0.2), 0.12); d = blend(d, rod(x, h, z, [e * 1.15, 2, 0.1], [e * 0.95, 1.75, 0.85], 0.2, 0.15), 0.1); }
      return d + 0.035 * sin(x * 9 + z * 5) * min(1, max(0, 2 - h));
    };
    const { position: p, index } = mesh(body, [-1.6, -0.2, -1.4, 1.6, 4.6, 1.9], 0.17), at = (i) => f.at(p[i * 3], y + max(0, p[i * 3 + 1]), p[i * 3 + 2] - 0.6);
    for (let i = 0; i < index.length; i += 3) s.tri(STONE, at(index[i]), at(index[i + 1]), at(index[i + 2]));
  }

  // ---- The two clock pavilions.
  for (const c of [EAST, WEST]) {
    const f = north(c, FRONT);
    k.wall(WALL, f, -3.9, 3.9, 0, 14.2, 0, [{ u0: -2.1, u1: 2.1, y0: 0, y1: 6.4, deep: 0.8, side: STONE, fill: glazed(f, 5, 4, DOOR, 0.16, GLASS) }, { u0: -2.1, u1: 2.1, y0: 8.7, y1: 12, arch: true, deep: 0.8, side: STONE, fill: glazed(f, 5, 3, DOOR, 0.12, TALL) }]);
    voussoirs(f, 0, 9.9, 2.9, 3.85, 0, 15); k.block(STONE, f, -2.6, 2.6, 6.5, 7.1, 0, 0.35); k.block(STONE, f, -2.3, 2.3, 7.75, 8, 0, 0.4); rail(f, -2.2, 2.2, 7.9, 0.3); lump(STONE, f, 0, 6.7, 0.3, 0.6, 0.5); mask(f, 0, 14.4, 0.1);
    k.pane(STONE, f, -3.9, 3.9, 14, 15.5, 0.06); const [l, r] = c === EAST ? ["AGEN", "ALBI"] : ["BLOIS", "TOURS"]; write(SHADE, f, l, -2.5, 14.75, 0.5, 0.1); write(SHADE, f, r, 2.5, 14.75, 0.5, 0.1); cornice(f, -3.9, 3.9, 15.4, 0.06);
    for (const e of [-1, 1]) {
      const g = north(c - e * 5.95, FRONT); pier(g, 2.05, 1); pedestal(g, 0.95, 1.35);
      const [a, b] = e > 0 ? [8, 10.1] : [-10.1, -8]; k.block(WALL, f, a, b, 0, 23.4, -1, 0.6); for (let y = 0.6; y < 23; y += 0.62) k.block(STONE, f, a, b, y, y + 0.5, 0.6, 0.68); k.block(STONE, f, a, b, 4.7, 5.15, 0, 0.85); cornice(f, a, b, 15.4, 0.6);
      const [q, t] = e > 0 ? [4.9, 8] : [-8, -4.9]; k.block(WALL, f, q, t, 16.2, 23.4, -0.9, 0.3); for (let y = 16.6; y < 22.5; y += 0.62) k.block(STONE, f, q, t, y, y + 0.5, 0.3, 0.36);
      const [m, n] = e > 0 ? [6.4, 10.3] : [-10.3, -6.4]; k.mould(STONE, f, m, n, [[0.3, 22.6], [0.8, 22.8], [0.9, 23.2], [1.4, 23.4], [1.5, 23.9], [0.2, 24.2], [-0.8, 24.2]]); k.row(STONE, f, m, n, 0.6, 0.3, 22.9, 23.3, 0.7, 1.25); k.block(STONE, f, m, n, 23.4, 23.9, -0.8, 1.4);
    }
    // The niche, its arch, and the clock. They stand forward of the roof, like a great dormer.
    const y = 22.9, front = north(c, FRONT + 1.05); k.slab(WALL, front, [[-5, 16.2], [5, 16.2], ...half(5, 24).map(([a, b]) => [a, y + b])], -1.2, -0.9);
    k.hoop(STONE, front, [0, y], [[6.4, -7], [6.4, 0.4], [6.2, 0.5], [6, 0.2], [5.5, 0.1], [5.3, -0.2], [4.9, -0.3], [4.9, -0.95]], 40, 0, 0.5);
    const Y = 22.7; k.hoop(STONE, front, [0, Y], [[3.9, -0.9], [3.9, -0.55], [3.5, -0.45], [3.3, -0.3], [3.1, -0.5]], 40); k.hoop(DARK, front, [0, Y], [[3.1, -0.5], [2.95, -0.48]], 40); k.hoop(DIAL, front, [0, Y], [[2.95, -0.5], [1.95, -0.5]], 48); k.slab(FACE, front, Array.from({ length: 32 }, (_, i) => [1.95 * cos((i / 32) * 2 * PI), Y + 1.95 * sin((i / 32) * 2 * PI)]), -0.7, -0.5);
    for (let i = 0; i < 16; i++) { const a = (i / 12) * 2 * PI, on = i / 16; if (i < 12) stroke(DARK, front, [0.3 * cos(a), Y + 0.3 * sin(a)], [1.95 * cos(a), Y + 1.95 * sin(a)], 0.05, -0.49); const b = (-0.12 + on * 1.24) * PI; lump(STONE, front, 4.35 * cos(b), Y + 4.35 * sin(b), -0.85, 0.42); }
    ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((t, i) => {
      // Numbers stand on the ring with their feet toward the middle.
      const a = (i / 12) * 2 * PI, wide = { I: 0.17, V: 0.36, X: 0.36 }, all = [...t].reduce((n, q) => n + wide[q], 0), spot = (p, q) => { const R = 2.08 + q * 0.72; return [R * sin(a) + p * cos(a), Y + R * cos(a) - p * sin(a)]; };
      let u = -all / 2; for (const q of t) { const w = wide[q] - 0.08; for (const [p, o] of q === "I" ? [[[0.5, 0], [0.5, 1]]] : q === "V" ? [[[0, 1], [0.5, 0]], [[1, 1], [0.5, 0]]] : [[[0, 0], [1, 1]], [[0, 1], [1, 0]]]) stroke(DARK, front, spot(u + 0.04 + p[0] * w, p[1]), spot(u + 0.04 + o[0] * w, o[1]), 0.075, -0.49); u += wide[q]; }
    });
    for (const [turn, long, w] of [[(10 + 10 / 60) / 12, 1.75, 0.22], [10 / 60, 2.6, 0.15]]) { const a = turn * 2 * PI; stroke(DARK, front, [-0.5 * sin(a), Y - 0.5 * cos(a)], [long * sin(a), Y + long * cos(a)], w, -0.42); }
    lump(DARK, front, 0, Y, -0.48, 0.25); lump(STONE, front, 0, 27.1, -0.7, 0.75, 0.6); k.block(STONE, front, -2.7, 2.7, 17.4, 18.5, -0.9, -0.6); write(SHADE, front, "PARIS-ORLEANS", 0, 17.75, 0.42, -0.57); lump(STONE, front, 0, 16.9, -0.7, 0.6, 0.5);
    // The other three sides, up to the cornice.
    const plan = [c - 10, c + 10, 13.8, 39]; for (const [g, wide] of [[east(plan[1], 26.4), 12.6], [west(plan[0], 26.4), 12.6], [south(c, plan[2]), 10]]) { k.pane(WALL, g, -wide, wide, 16, 23.4, 0); k.mould(STONE, g, -wide, wide, [[0, 22.6], [0.3, 22.9], [0.8, 23.3], [0.9, 23.9], [0, 24.2]]); k.row(STONE, g, -wide, wide, 0.6, 0.3, 22.9, 23.3, 0.2, 0.7); }
    // The tall roof: slate between pale ribs, a zinc edge, and the obelisk.
    const rings = [[9.4, 14.2, 38.6, 24.1], [7.4, 16.2, 36.9, 29.6], [6, 17.2, 35.4, 34.6]].map(([w, a, b, z]) => lift(box(c - w, c + w, a, b), z)); s.skin(SLATE, rings, { cap: true });
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < 4; j++) s.bar(ZINC, rings[i][j], rings[i + 1][j], 1.9, 0.6);
    k.ledge(ZINC, box(c - 6, c + 6, 17.2, 35.4), [[0, 33.4], [0.3, 33.5], [0.35, 34.4], [0.6, 34.6], [0.7, 35.1], [0, 35.4]]); for (const g of [north(c, 35.8), south(c, 16.8)]) k.row(ZINC, g, -6, 6, 1.1, 0.8, 34.7, 35.6, -0.4, 0.4); for (const g of [east(c + 6.4, 26.3), west(c - 6.4, 26.3)]) k.row(ZINC, g, -9, 9, 1.1, 0.8, 34.7, 35.6, -0.4, 0.4);
    s.skin(ZINC, [[6, 17.2, 35.4, 35.4], [2.6, 20, 31.6, 36.5]].map(([w, a, b, z]) => lift(box(c - w, c + w, a, b), z)));
    for (const [n, q, z] of [[29.2, 1, 36.4], [21.6, 0.42, 36]]) { k.square(ZINC, c, n, [[2.3, 0], [2.3, 0.7], [1.7, 0.8], [1.7, 1.3], [1.1, 1.5]].map(([w, h]) => [w * q, z + h * q])); k.square(SLATE, c, n, [[1.25, 1.5], [1.55, 1.9], [1.35, 2.5], [1.5, 2.9], [0.95, 3.3], [0.6, 6], [0.72, 6.1], [0.3, 6.35]].map(([w, h]) => [w * q, z + h * q])); k.turned(ZINC, c, n, [[0.2, 6.3], [0.42, 6.6], [0.3, 6.9], [0, 7]].map(([w, h]) => [w * q, z + h * q]), 8); }
    for (const e of [-1, 1]) for (const [z, w, n] of [[26, 8.8, 5], [30.8, 7.05, 4]]) for (let i = 0; i < n; i++) oculus((e > 0 ? east : west)(c + e * w, 26.4 + (i - (n - 1) / 2) * 3.6), z, 0.55);
  }
  /** A small round window in a roof. */
  function oculus(f, y, r) { k.hoop(ZINC, f, [0, y], [[r, -1], [r, 0.3], [r * 0.62, 0.3], [r * 0.62, 0.1]], 12); k.slab(GLASS, f, Array.from({ length: 12 }, (_, i) => [r * 0.65 * cos((i / 12) * 2 * PI), y + r * 0.65 * sin((i / 12) * 2 * PI)]), 0, 0.12); }

  // The lower strip beside the east pavilion.
  { const f = north(83.7, FRONT); k.block(WALL, f, -1.1, 1.1, 0, 20.4, -24, -0.1); for (const y of [4.8, 8.6]) k.block(DARK, f, -0.3, 0.3, y, y + 2, -0.1, -0.08); cornice(f, -1.1, 1.1, 15.4, -0.1); k.block(STONE, f, -1.2, 1.2, 20.4, 20.8, -24, 0.1); }

  // ---- The terrace and the vestibule's long roof behind the statues.
  roofPlane(ROOF, X0, X1, [FRONT - 1, 19.45], [31, 19.5]);
  const mid = (X0 + X1) / 2, long = X1 - X0, v = north(mid, 31);
  k.wall(WALL, v, -long / 2, long / 2, 19.5, 23, 0, BAYS.flatMap(({ x }) => [-4, 4].map((e) => hole(v, mid - x + e, 3, 19.9, 21.1, { bars: 2, rows: 0 })))); cornice(v, -long / 2, long / 2, 21.7, 0, 1.2);
  const hall = [[31.4, 22.9], [28.3, 26.9], [26.3, 29.3], [25, 30], [22, 30.6], [19, 30.2], [16, 28.9], [14.6, 26], [13.8, 24.6]];
  [SLATE, SLATE, ZINC, PANES, PANES, PANES, ZINC, ZINC].forEach((m, i) => roofPlane(m, X0, X1, hall[i], hall[i + 1]));
  for (let x = X0 + 3; x < X1; x += 3) for (let i = 3; i < 6; i++) roofPlane(ZINC, x - 0.08, x + 0.08, hall[i].map((q, j) => q + j * 0.06), hall[i + 1].map((q, j) => q + j * 0.06));
  for (const { x } of BAYS) for (const e of [-2.7, 2.7]) oculus(north(x + e, 29.9), 24.9, 0.42);

  // ---- The nave: glass toward the river, zinc toward the street, between two glazed gables.
  const N0 = -57.4, N1 = 82.2, nave = [[13.8, 24.6], [11.6, 26.2], [8, 29.2], [5.6, 31.4], [3.6, 32.4], [0, 33.4], [-4, 34.4], [-6.4, 35.1], [-6.6, 35.8], [-8.6, 35.8], [-8.8, 34.9], [-14, 33.4], [-18, 32.4], [-20.4, 31.2], [-22.4, 29.3], [-24.4, 27.3], [-26.4, 25.5]];
  nave.slice(1).forEach((b, i) => roofPlane(i >= 3 && i <= 6 ? PANES : i < 3 ? ZINC : ROOF, N0, N1, nave[i], b));
  for (let x = N0 + 2.2; x < N1; x += 2.2) for (let i = 3; i < 7; i++) roofPlane(ZINC, x - 0.06, x + 0.06, nave[i].map((q, j) => q + j * 0.05), nave[i + 1].map((q, j) => q + j * 0.05));
  for (const i of [4, 5, 6]) { const [y, z] = nave[i]; roofPlane(ZINC, N0, N1, [y + 0.1, z + 0.05], [y - 0.1, z + 0.1]); }
  for (const [f, turn] of [[west(N0, -6.3), 1], [east(N1, -6.3), -1]]) {
    const edge = nave.filter((_, i) => i !== 7 && i !== 8 && i !== 9 && i !== 10).map(([y, z]) => [turn * (-6.3 - y), z]), big = [...edge, [0, 35.2]].sort((a, b) => b[0] - a[0]), inner = big.map(([u, z]) => [u * 0.84, 24.9 + (z - 24.9) * 0.86]);
    k.slab(STONE, f, [[-20.6, 24], [20.6, 24], ...big.map(([u, z]) => [u, z + 0.45])], -0.4, 0.8); k.slab(GABLE, f, [[inner.at(-1)[0], 25.6], [inner[0][0], 25.6], ...inner.filter(([, z]) => z > 25.7)], 0.8, 0.86);
    for (let i = 1; i < 14; i++) { const u = -15 + (30 * i) / 14, a = inner.findIndex(([q]) => q <= u), [p, q] = [inner[max(0, a - 1)], inner[max(1, a)]], z = p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0] || 1); k.pane(IRON, f, u - 0.07, u + 0.07, 25.6, z, 0.92); }
    {
      // One bar across, from edge to edge of the glass.
      const ends = inner.slice(1).flatMap((q, i) => { const p = inner[i]; return (p[1] - 28.6) * (q[1] - 28.6) < 0 ? [p[0] + ((q[0] - p[0]) * (28.6 - p[1])) / (q[1] - p[1])] : []; }); k.pane(IRON, f, Math.min(...ends), Math.max(...ends), 28.4, 28.6, 0.93);
    } k.pane(WALL, f, -20.6, 20.6, 0, 24, 0.6); k.block(STONE, f, -1.5, 1.5, 35, 36, -0.4, 1.2); lump(STONE, f, 0, 35.9, 0.9, 1.2, 1.3); lump(STONE, { at: (u, y, d) => f.at(-u, y, 0.4 - d) }, 0, 35.9, 0.4, 1.2, 1.3);
  }

  // ---- The former hotel. Its rows of windows run around the west end and along the Rue de Lille.
  /** Bays between two spots on a front. `tall` is the main floor: a French window with a balcony, or a wide arch. */
  const rows = (f, u0, u1, at, { tall = "window", plain = false } = {}) => {
    const arches = tall === "arch", holes = at.flatMap((u) => [hole(f, u, 1.25, 1.2, 4, { bars: 1 }), hole(f, u, 1.2, 5.2, 6.8, { bars: 1, rows: 1 }), ...(arches ? [hole(f, u, 2.7, 7.9, 13.5, { arch: true, bars: 2, rows: 2, deep: 0.5 })] : [hole(f, u, 1.5, 7.95, 11.3, { bars: 1, rows: 2 }), hole(f, u, 1.2, 13, 14.8, { bars: 1, rows: 1 })]), hole(f, u, 1.25, 16.3, 17.8, { bars: 1, rows: 1 })]);
    k.wall(WALL, f, u0, u1, 0, 18.4, 0, holes); k.block(STONE, f, u0, u1, 0, 1, 0, 0.15); k.block(STONE, f, u0, u1, 4.5, 4.9, 0, 0.14); k.block(STONE, f, u0, u1, 15.5, 16, 0, 0.28);
    if (!plain) for (const u of at) {
      if (arches) { voussoirs(f, u, 12.15, 1.4, 1.95, 0, 9); lump(STONE, f, u, 14.4, 0.1, 0.5); for (const e of [-1, 1]) garland(f, u + e * 0.5, u + e * 1.7, 14.6, 0.05, -0.05, 0.26); k.block(BALCONY, f, u - 1.4, u + 1.4, 7.6, 7.75, 0, 0.7); }
      else { k.block(STONE, f, u - 1.05, u - 0.8, 7.9, 11.5, 0, 0.12); k.block(STONE, f, u + 0.8, u + 1.05, 7.9, 11.5, 0, 0.12); k.block(STONE, f, u - 1.3, u + 1.3, 11.6, 12, 0, 0.4); lump(STONE, f, u, 12.1, 0.1, 0.35); k.block(STONE, f, u - 1.9, u + 1.9, 7.4, 7.7, 0, 0.95); for (const e of [-1, 1]) k.block(STONE, f, u + e * 1.3 - 0.18, u + e * 1.3 + 0.18, 6.4, 7.4, 0, 0.6); }
      const w = arches ? 1.4 : 1.85, d = arches ? 0.68 : 0.9; k.block(BALCONY, f, u - w, u + w, 8.6, 8.68, d - 0.05, d); k.row(BALCONY, f, u - w, u + w, 0.3, 0.06, 7.7, 8.6, d - 0.04, d);
    }
    // The carved frieze between its windows, then the great balcony.
    const edges = [u0, ...at, u1]; edges.slice(1).forEach((b, i) => { const a = edges[i], u = (a + b) / 2, room = b - a; for (const e of room > 3.2 ? [-0.95, 0.95] : [0]) k.block(STONE, f, u + e - 0.2, u + e + 0.2, 16.3, 18.4, 0, 0.7); if (room > 3.2) garland(f, u - 0.6, u + 0.6, 17.6, 0.02, 0.35, 0.24); });
    k.mould(STONE, f, u0, u1, [[0, 18.1], [0.6, 18.4], [0.95, 18.45], [1.05, 18.95], [0, 19]]); k.pane(STONE, f, u0, u1, 18.4, 19, 0); rail(f, u0, u1, 19, 0.95);
    quad(STONE, f.at(u0, 19, 1), f.at(u1, 19, 1), f.at(u1, 19, -1.3), f.at(u0, 19, -1.3));
    k.wall(WALL, f, u0, u1, 19, 21.9, -0.9, at.map((u) => hole(f, u, 1.2, 19.7, 21.1, { rows: 0 }))); k.mould(STONE, f, u0, u1, [[-0.9, 21.6], [-0.4, 21.8], [-0.3, 22.2], [-0.9, 22.35]]);
  };
  const dormer = (f, u) => { k.block(ZINC, f, u - 0.95, u + 0.95, 22.4, 23.9, -3, -1.1); k.slab(ZINC, f, half(0.95, 10).map(([a, b]) => [u + a, 23.85 + b * 0.75]), -3, -1.05); k.pane(GLASS, f, u - 0.5, u + 0.5, 22.7, 23.8, -1.08); k.slab(GLASS, f, half(0.5, 8).map(([a, b]) => [u + a, 23.8 + b * 0.8]), -1.2, -1.02); k.pane(PALE, f, u - 0.04, u + 0.04, 22.7, 24.1, -1); };
  const spread = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);

  // North end, west front and street front.
  { const f = north(-73.85, 38.1), at = [-12.35, -7.25, -2.15, 2.95, 8.05]; rows(f, -14.75, 14.55, at); at.forEach((u) => dormer(f, u)); k.block(CANOPY, f, -5, 0.8, 4.3, 4.45, 0.2, 2.6); k.block(IRON, f, -5, 0.8, 4.2, 4.3, 2.4, 2.6); }
  const w = west(-88.4, 0);
  rows(w, -38.1, -23.2, [-34.4, -28.4]); rows(w, -12.6, 27.6, spread(-12.6, 27.6, 9), { tall: "arch" }); [-34.4, -28.4, ...spread(-12.6, 27.6, 9)].forEach((u) => dormer(w, u));
  for (const c of [-17.9, 32.7]) {
    // The pavilions under the two belvederes.
    const f = west(-88.8, -c), l = 5.25; k.wall(WALL, f, -l, l, 0, 18.4, 0, [hole(f, 0, 3.8, 0.5, 6.4, { bars: 3, rows: 2 }), hole(f, 0, 4, 7.9, 14, { arch: true, bars: 3, rows: 3, deep: 0.5 }), hole(f, -1.9, 1.3, 16.3, 17.8), hole(f, 1.9, 1.3, 16.3, 17.8)]);
    for (const e of [-1, 1]) { k.block(WALL, f, min(e * l, e * (l - 0.3)), max(e * l, e * (l - 0.3)), 0, 22.4, -3.2, 0); k.block(STONE, f, e * 4.3 - 0.6, e * 4.3 + 0.6, 0.5, 15.4, 0, 0.12); lump(STONE, f, e * 3.4, 13.7, 0, 0.75, 1); for (const q of [0.4, 3.2, 4.6]) k.block(STONE, f, e * q - 0.2, e * q + 0.2, 16.3, 18.4, 0, 0.7); }
    k.block(BALCONY, f, -2.3, 2.3, 8.6, 8.68, 0.65, 0.7); k.row(BALCONY, f, -2.3, 2.3, 0.3, 0.06, 7.7, 8.6, 0.66, 0.7); k.block(STONE, f, -2.4, 2.4, 7.4, 7.7, 0, 0.75); voussoirs(f, 0, 12, 2.05, 2.9, 0, 11); lump(STONE, f, 0, 14.7, 0.1, 0.5); k.block(STONE, f, -l, l, 0, 1, 0, 0.15); k.block(STONE, f, -l, l, 15.5, 16, 0, 0.28);
    k.mould(STONE, f, -l - 0.4, l + 0.4, [[0, 18.1], [0.6, 18.4], [0.95, 18.45], [1.05, 18.95], [0, 19.1]]); k.wall(WALL, f, -l, l, 18.4, 22.2, 0, [hole(f, -2, 1.3, 19.5, 21.2), hole(f, 2, 1.3, 19.5, 21.2)]);
    for (const e of [-1, 1]) k.slab(STONE, f, e > 0 ? [[2.9, 19], [5.8, 19], [5.8, 19.5], [2.9, 20.9]] : [[-5.8, 19], [-2.9, 19], [-2.9, 20.9], [-5.8, 19.5]], 0, 0.9);
    k.slab(STONE, f, Array.from({ length: 16 }, (_, i) => [cos((i / 16) * 2 * PI), 20.6 + 1.6 * sin((i / 16) * 2 * PI)]), 0, 0.55); lump(STONE, f, 0, 20.6, 0.5, 0.65, 1); k.mould(STONE, f, -l, l, [[0, 22], [0.4, 22.2], [0.5, 22.6], [0, 22.7]]);
    const X = -83.5, y = -c, plan = (r, z) => lift(box(X - r, X + r, y - r, y + r), z); s.skin(SLATE, [plan(5.2, 22.5), plan(5.1, 24), plan(4.7, 25.7), plan(3.8, 27.2), plan(2.3, 28.2)]);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) [[5.2, 22.5], [5.1, 24], [4.7, 25.7], [3.8, 27.2], [2.3, 28.2]].forEach(([r, z], i, all) => { if (i) { const [q, o] = all[i - 1]; s.bar(ZINC, [X + a * q, o, -(y + b * q)], [X + a * r, z, -(y + b * r)], 0.6, 0.35); } });
    for (const g of [west(X - 5.1, y), north(X, y + 5.1), south(X, y - 5.1)]) for (const u of [-2, 2]) { k.block(ZINC, g, u - 0.75, u + 0.75, 22.8, 24.3, -1, 0.15); k.slab(ZINC, g, half(0.75, 8).map(([a, b]) => [u + a, 24.3 + b * 0.8]), -1.5, 0.15); k.pane(GLASS, g, u - 0.42, u + 0.42, 23.1, 24.4, 0.18); }
    k.square(ZINC, X, y, [[2.4, 28], [2.4, 28.3], [1.7, 28.4], [1.7, 29.1]]); for (const g of [west(X - 2.3, y), east(X + 2.3, y), north(X, y + 2.3), south(X, y - 2.3)]) { k.pane(BALCONY, g, -2.3, 2.3, 29.15, 29.22, 0); k.row(BALCONY, g, -2.3, 2.3, 0.35, 0.05, 28.3, 29.15, -0.04, 0); }
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; k.turned(ZINC, X + 1.35 * cos(a), y + 1.35 * sin(a), [[0.24, 29], [0.18, 29.2], [0.17, 31.3], [0.27, 31.5]], 8); }
    k.turned(ZINC, X, y, [[1.3, 31.45], [1.7, 31.5], [1.75, 31.9], [1.55, 32], [1.5, 32.5], [1.2, 33.1], [0.7, 33.5], [0.25, 33.7], [0.25, 34], [0, 34.2]], 16);
  }
  { const a = [-88.4, street(-88.4)], b = [85, street(85)], f = line(...a, ...b), l = f.long / 2, at = spread(-l + 11, l, 32); rows(f, -l, l, [-l + 3, -l + 8, ...at]); at.forEach((u) => dormer(f, u)); }

  // Roofs of the hotel, from its cornice up. The court stays open.
  const slope = (...p) => quad(...p), Z = (x, y, z) => [x, z, -y];
  slope(SLATE, Z(-59, 37.3, 22.2), Z(-88, 37.3, 22.2), Z(-86.2, 35.6, 25), Z(-59, 35.6, 25)); slope(ROOF, Z(-59, 35.6, 25), Z(-86.2, 35.6, 25), Z(-76, 24, 26.2), Z(-59, 24, 26.2)); slope(ROOF, Z(-59, 24, 26.2), Z(-76, 24, 26.2), Z(-76, 8, 25.6), Z(-59, 8, 25.6));
  slope(SLATE, Z(-87.6, 37.7, 22.2), Z(-87.6, -37.2, 22.2), Z(-86, -35.6, 25), Z(-86, 35.6, 25)); slope(ZINC, Z(-86, 35.6, 25), Z(-86, -35.6, 25), Z(-82.4, -30, 27.3), Z(-82.4, 24, 27.3)); slope(PANES, Z(-82.4, 24, 27.3), Z(-82.4, -30, 27.3), Z(-76, -28, 25.9), Z(-76, 24, 25.9));
  // The corner where the two roofs meet.
  for (const [a, b, c] of [[[-86.2, 35.6, 25], [-82.4, 24, 27.3], [-76, 24, 26.2]], [[-86.2, 35.6, 25], [-86, 35.6, 25], [-82.4, 24, 27.3]]]) { s.tri(ROOF, Z(...a), Z(...b), Z(...c)); s.tri(ROOF, Z(...a), Z(...c), Z(...b)); }
  for (let y = -20; y < 12; y += 2.2) slope(ZINC, Z(-82.4, y + 0.08, 27.36), Z(-82.4, y - 0.08, 27.36), Z(-76, y - 0.08, 25.96), Z(-76, y + 0.08, 25.96)); slope(ZINC, Z(-76, 24, 25.9), Z(-76, -28, 25.9), Z(-74.4, -28, 25.3), Z(-74.4, 24, 25.3));
  for (const [x0, x1, y0, y1, z] of [[-76.5, -70, 26.5, 33.2, 27.8], [-66.5, -61.5, 15.5, 30, 28.3]]) s.skin(PANES, [lift(box(x0, x1, y0, y1), 25), lift(box(x0, x1, y0, y1), z)]);
  const cut = (x, d, z) => Z(x, street(x) + d, z);
  slope(SLATE, cut(-88, 0.9, 22.2), cut(85, 0.9, 22.2), cut(85, 2.4, 24.9), cut(-86.2, 2.4, 24.9)); slope(ROOF, cut(-86.2, 2.4, 24.9), cut(85, 2.4, 24.9), Z(85, -27.6, 26.5), Z(-76, -27.6, 26.7)); slope(ROOF, Z(-76, -27.6, 26.7), Z(85, -27.6, 26.5), Z(85, -26.4, 25), Z(-76, -26.4, 25));
  for (const f of [east(-74.4, -6.6), west(-58.2, -6.6)]) { k.pane(WALL, f, -15.4, 15.4, 9.8, 25.4, 0); for (const u of spread(-14, 14, 6)) for (const y of [12, 16.4, 20.6]) k.pane(choose(), f, u - 0.7, u + 0.7, y, y + 2.4, 0.05); } k.pane(WALL, south(-66.5, 8.4), -8.2, 8.2, 9.8, 25.6, 0); k.pane(WALL, north(-66.5, -21.6), -8.2, 8.2, 9.8, 23.4, 0); k.pane(WALL, north(-66.5, -26.4), -9, 9, 23.2, 25.6, 0); slope(ROOF, Z(-75, -22, 10.3), Z(-58, -22, 10.3), Z(-58, 9, 10.3), Z(-75, 9, 10.3)); slope(ROOF, Z(-75, -27, 23.3), Z(-58, -27, 23.3), Z(-58, -21.6, 23.3), Z(-75, -21.6, 23.3));
  // The east end, which the neighbors mostly hide.
  { const f = east(85, 0); k.pane(WALL, f, -34.9, 38.9, 0, 20.4, 0); k.pane(WALL, f, -34.9, -26.4, 20.4, 25, 0); k.slab(WALL, f, [[-33.9, 22], [-26.4, 22], [-26.4, 25], [-27.6, 26.5], [-32.6, 24.9]], -0.4, 0.02); roofPlane(ROOF, 82, 85, [15, 20.4], [-27, 20.4]); k.pane(WALL, north(83.5, -26.4), -1.6, 1.6, 20.3, 25, 0); }
  // The entrance hall on the square is recent, so it is only a plain glass block under a flat roof.
  { const p = box(-102.6, -88.4, -25.9, 10.1); s.skin(TALL, [lift(p, 0), lift(p, 4.8)], { cap: false }); k.ledge(IRON, p, [[0, 4.7], [0.6, 4.8], [0.6, 5.2], [0, 5.3]]); s.skin(CANOPY, [lift(p, 5.2), lift(box(-98, -92, -21, 5.5), 6)]); }

  k.lower(ZERO); k.turn(TURN);
  return k.save();
}

if (process.argv[2] === "--save") writeFileSync(process.argv[3], orsay());
else if (process.argv[2]) {
  const dir = mkdtempSync(join(tmpdir(), "orsay-")), file = join(dir, "model.glb");
  writeFileSync(file, orsay());
  await addLandmark(process.argv[2], file, {
    id: "musee-d-orsay", name: "Musée d'Orsay", building: "w63178753", by: "antoninguyot", at: AT, source: "https://github.com/william-wei-zhu/opencities", license: "MIT",
    notes: "An original model drawn in site/scripts/art/orsay.mjs. Plan from OpenStreetMap. Roofs, clock pavilions, statues and belvederes measured from IGN's LiDAR HD, and roof materials from IGN's aerial photo. The river front and the west front are measured from open photos scaled to the scan. The Rue de Lille front and the walls of the court are estimated, sculpture is simplified, and the recent entrance hall is a plain block.",
  }, console.log);
  rmSync(dir, { recursive: true });
}
