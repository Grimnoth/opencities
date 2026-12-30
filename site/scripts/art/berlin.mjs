// Draws Berlin's landmarks: the Brandenburg Gate, the Reichstag Building, Berlin Cathedral, the Victory Column, the old tower of the Memorial Church and the Oberbaum Bridge.
//   node site/scripts/art/berlin.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as gate, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone. Run all of it again after "npm run new", which takes the models off the map.
// Outlines and columns stand where OpenStreetMap has them, and heights are measured in Berlin's laser scan of 2025 (DOM1, Datenlizenz Deutschland Zero 2.0). Windows, ornaments, figures and colors are estimated from openly licensed photos, which LESSONS.md of the place lists.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { fromGrid, SURFACE } from "../../../packages/opencities/src/builder/berlin.mjs";
import { gothic, ngon } from "./gothic.mjs";
import { box, grow, lift, sides } from "./masonry.mjs";

const folder = process.argv[2], only = process.argv[3];
if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const PLACE = new URL("../../../places/de/berlin", import.meta.url).pathname, { PI, cos, sin, max, min, abs, hypot, round } = Math;
const GLASS = "glass #343c44", GOLD = "gold #cfa545", GREEN = "copper #7ba596", DARKGREEN = "copper #55806f", BRONZE = "copper #5d8f7d";

const unit = (v) => { const l = hypot(...v) || 1; return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
/** The shared tools, with bars whose faces point outward, as in munich.mjs, and a few of our own. */
function tools() {
  const k = gothic(), { s } = k;
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(b.map((v, i) => v - a[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  /** A round limb along a path of [x, y, height, radius] spots. */
  k.limb = (m, path, n = 6) => {
    const p = path.map(([x, y, h]) => [x, h, -y]);
    s.skin(m, p.map((q, i) => { const d = unit(p[min(i + 1, p.length - 1)].map((v, j) => v - p[max(i - 1, 0)][j])), a = unit(cross(abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)), b = cross(d, a), r = path[i][3]; return Array.from({ length: n }, (_, j) => { const t = (j / n) * 2 * PI; return q.map((v, o) => v + r * (cos(t) * a[o] + sin(t) * b[o])); }); }), { base: true });
  };
  /** A thin sheet that shows from both sides, such as a wing. */
  k.sheet = (m, points) => { const p = points.map(([x, y, h]) => [x, h, -y]); for (let i = 1; i + 1 < p.length; i++) { s.tri(m, p[0], p[i], p[i + 1]); s.tri(m, p[0], p[i + 1], p[i]); } };
  /** A fluted column: `flutes` grooves on a shaft that narrows a little toward the top. */
  k.column = (m, x, y, h0, h1, r0, r1, flutes = 16) => s.skin(m, [0, 0.35, 0.7, 1].map((t) => { const r = r0 + (r1 - r0) * t ** 1.5; return Array.from({ length: flutes * 2 }, (_, i) => { const a = (i / flutes) * PI, q = r * (i % 2 ? 0.93 : 1); return [x + q * cos(a), h0 + (h1 - h0) * t, -(y + q * sin(a))]; }); }), { cap: false });
  /** A Doric column with its low base, its round cushion and its square slab. */
  k.doric = (m, x, y, h0, h1, r, flutes) => {
    const cap = r * 0.75, slab = r * 0.42;
    k.turned(m, x, y, [[r * 1.18, h0], [r * 1.18, h0 + r * 0.2], [r * 1.04, h0 + r * 0.34]], 20);
    k.column(m, x, y, h0 + r * 0.3, h1 - cap, r, r * 0.83, flutes);
    k.turned(m, x, y, [[r * 0.84, h1 - cap], [r * 0.88, h1 - cap + 0.02], [r * 1.12, h1 - slab]], 20);
    const q = r * 1.17; s.box(m, x, -y, q * 2, q * 2, h1 - slab, h1);
  };
  /** A column with a leafy head, drawn as a bell under a slab. */
  k.corinthian = (m, x, y, h0, h1, r, flutes = 0) => {
    const t = r * 2.1;
    k.square(m, x, y, [[r * 1.35, h0], [r * 1.35, h0 + r * 0.5]]); k.turned(m, x, y, [[r * 1.3, h0 + r * 0.5], [r * 1.25, h0 + r * 0.8], [r * 1.02, h0 + r]], 12);
    if (flutes) k.column(m, x, y, h0 + r, h1 - t, r, r * 0.86, flutes); else k.turned(m, x, y, [[r, h0 + r], [r * 0.98, h0 + (h1 - h0) * 0.5], [r * 0.86, h1 - t]], 12);
    k.turned(m, x, y, [[r * 0.9, h1 - t], [r * 1.12, h1 - t * 0.75], [r * 0.98, h1 - t * 0.66], [r * 1.25, h1 - t * 0.36], [r * 1.08, h1 - t * 0.28], [r * 1.42, h1 - t * 0.12]], 10); k.square(m, x, y, [[r * 1.38, h1 - t * 0.12], [r * 1.38, h1]]);
  };
  /** A roof over a plan of four corners whose ridge runs along x or y, with gables of the wall's color. */
  k.gabled = (roof, wall, [x0, x1, y0, y1], low, high, along) => {
    const P = (x, y, h) => [x, h, -y], mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    if (along === "y") { s.quad(roof, P(x1, y0, low), P(x1, y1, low), P(mx, y1, high), P(mx, y0, high)); s.quad(roof, P(x0, y1, low), P(x0, y0, low), P(mx, y0, high), P(mx, y1, high)); s.tri(wall, P(x0, y0, low), P(x1, y0, low), P(mx, y0, high)); s.tri(wall, P(x1, y1, low), P(x0, y1, low), P(mx, y1, high)); } else { s.quad(roof, P(x0, y0, low), P(x1, y0, low), P(x1, my, high), P(x0, my, high)); s.quad(roof, P(x1, y1, low), P(x0, y1, low), P(x0, my, high), P(x1, my, high)); s.tri(wall, P(x1, y0, low), P(x1, y1, low), P(x1, my, high)); s.tri(wall, P(x0, y1, low), P(x0, y0, low), P(x0, my, high)); }
  };
  /** A standing figure of `t` meters, with a slight turn of the shoulders. */
  k.figure = (m, x, y, h, t) => k.turned(m, x, y, [[t * 0.17, h], [t * 0.2, h + t * 0.08], [t * 0.13, h + t * 0.45], [t * 0.18, h + t * 0.74], [t * 0.06, h + t * 0.83], [t * 0.09, h + t * 0.91], [t * 0.02, h + t]], 7);
  /** Everything drawn by `work` moves to a spot, turned by some degrees and made larger or smaller. */
  k.placed = (work, { at: [x, y], up = 0, turn = 0, scale = 1 }) => {
    const before = new Map([...s.sets].map(([m, p]) => [m, p.length])); work();
    const a = (turn * PI) / 180, c = cos(a) * scale, d = sin(a) * scale;
    for (const [m, p] of s.sets) for (let i = before.get(m) ?? 0; i < p.length; i += 3) { const u = p[i], v = -p[i + 2]; p[i] = x + u * c - v * d; p[i + 1] = up + p[i + 1] * scale; p[i + 2] = -(y + u * d + v * c); }
  };
  return k;
}
const span = (u, w, y0, y1, o) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.35, ...o });
/** Dark glass behind bars: `across` panes side by side and `down` above each other. */
const sash = (k, f, across = 2, down = 3, bar = "paint #4b4a46", thick = 0.09) => (h, d) => {
  const top = h.arch ? h.y1 - (h.rise ?? (h.u1 - h.u0) / 2) : h.y1, w = h.u1 - h.u0;
  k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1 - 0.01, d);
  for (let i = 1; i < across; i++) { const u = h.u0 + (w * i) / across; k.pane(bar, f, u - thick / 2, u + thick / 2, h.y0, top, d + 0.05); }
  for (let j = 1; j <= down; j++) { const y = h.y0 + ((top - h.y0) * j) / down; if (j < down || h.arch) k.pane(bar, f, h.u0, h.u1, y - thick / 2, y + thick / 2, d + 0.05); }
};

/** One of the four horses, walking toward +y, with its feet at 0. */
function horse(k, m, lift = 1) {
  k.limb(m, [[0, -1.2, 1.72, 0.3], [0, -0.95, 1.78, 0.46], [0, -0.35, 1.72, 0.46], [0, 0.3, 1.74, 0.46], [0, 0.75, 1.86, 0.44], [0, 1.0, 2.0, 0.28]], 8);
  k.limb(m, [[0, 0.72, 1.95, 0.4], [0, 1.02, 2.4, 0.29], [0, 1.2, 2.85, 0.2], [0, 1.24, 3.02, 0.14]], 7);
  k.limb(m, [[0, 1.14, 3.02, 0.17], [0, 1.42, 2.84, 0.17], [0, 1.68, 2.52, 0.1]], 6);
  for (const x of [-0.08, 0.08]) k.limb(m, [[x, 1.18, 3.08, 0.05], [x, 1.2, 3.28, 0.01]], 4);
  k.sheet(m, [[0, 0.62, 2.3], [0, 0.95, 2.75], [0, 1.08, 3.15], [0, 1.2, 2.95], [0, 0.95, 2.35]]);
  k.limb(m, [[0, -1.2, 1.95, 0.1], [0, -1.5, 1.75, 0.13], [0, -1.62, 1.1, 0.12], [0, -1.58, 0.55, 0.04]], 5);
  for (const [x, y, bend] of [[-0.24, -0.95, 0], [0.24, -0.85, 0.15]]) k.limb(m, [[x, y, 1.6, 0.26], [x, y - 0.02 + bend, 0.95, 0.12], [x, y - 0.2 + bend, 0.65, 0.09], [x, y - 0.05 + bend, 0.12, 0.08], [x, y + 0.03 + bend, 0, 0.12]], 6);
  for (const x of [-0.24, 0.24]) {
    if (x > 0 === lift > 0) k.limb(m, [[x, 0.72, 1.6, 0.2], [x, 1.2, 1.35, 0.12], [x, 1.16, 0.85, 0.08], [x, 1.02, 0.72, 0.1]], 6);
    else k.limb(m, [[x, 0.75, 1.6, 0.2], [x, 0.8, 0.9, 0.1], [x, 0.78, 0.12, 0.08], [x, 0.84, 0, 0.12]], 6);
  }
}

const draw = {
  // x runs along the gate from north to south, and y from the Tiergarten to Pariser Platz.
  async gate() {
    const k = tools(), { s } = k, SAND = "stone #c4ab86", PALE = "stone #cdb794", WALL = "stone #c9ae8b", WARM = "stone #b79a75", ROOF = "copper #86a596";
    const at = [389918, 5819699], turn = -84.73, X = [-15.42, -8.99, -3.2, 4.02, 9.7, 15.1], walls = [[-16.75, -14.35], [-9.91, -8.05], [-4.14, -2.28], [3.12, 4.97], [8.81, 10.66], [14.24, 16.4]];
    // The passages lie between six walls, each with a tall column at both ends.
    for (const x of X) for (const y of [-4.3, 4.1]) k.doric(SAND, x, y, 0, 13.5, 0.88, 20);
    walls.forEach(([a, b], i) => {
      const plan = box(a, b, -3.3, 3.07), f = sides(plan);
      k.ledge(WALL, plan, [[0.12, -0.6], [0.12, 0.7], [0, 0.8], [0, 13.5]]);
      for (const q of [1, 3]) {
        if ((i === 0 && q === 3) || (i === 5 && q === 1)) continue;
        // A round relief above a square one, and two flat panels below.
        k.hoop(PALE, f[q], [0, 10.7], [[0.98, 0], [0.98, 0.1], [0.78, 0.1], [0.72, 0.03]], 24); k.hoop(WARM, f[q], [0, 10.7], [[0.72, 0.03], [0.4, 0.12], [0.01, 0.16]], 16);
        k.block(PALE, f[q], -1.35, 1.35, 6.9, 8.75, 0, 0.06); k.pane(WARM, f[q], -1.2, 1.2, 7.05, 8.6, 0.08); for (let j = 0; j < 5; j++) k.block(WARM, f[q], -1.05 + j * 0.45, -0.8 + j * 0.45, 7.15, 8.1 + (j % 2) * 0.25, 0.06, 0.18);
        for (const u of [-1.5, 1.5]) k.block(PALE, f[q], u - 0.95, u + 0.95, 1.2, 5.6, 0, 0.05);
      }
    });
    const beam = box(-16.35, 16.02, -5.2, 5.0), front = sides(beam);
    k.lid(PALE, beam, 13.5, true);
    k.ledge(SAND, beam, [[0, 13.5], [0, 14.45], [0.12, 14.45], [0.12, 14.62], [0, 14.62], [0, 15.85], [0.18, 15.9], [0.35, 16.05]]);
    // The frieze: three upright bars, a relief, three bars again, all around.
    front.forEach((f) => {
      const n = round(f.long / 2.02), step = (f.long - 0.9) / n;
      for (let i = 0; i <= n; i++) { const u = -f.long / 2 + 0.45 + step * i; for (const d of [-0.28, 0, 0.28]) k.block(PALE, f, u + d - 0.1, u + d + 0.1, 14.62, 15.75, 0, 0.13); k.block(PALE, f, u - 0.42, u + 0.42, 14.3, 14.42, 0, 0.14); k.block(PALE, f, u - 0.45, u + 0.45, 16.0, 16.12, 0.3, 1.0); }
      for (let i = 0; i < n; i++) { const u = -f.long / 2 + 0.45 + step * (i + 0.5), h = 14.75; k.block(WARM, f, u - 0.32 + (i % 3) * 0.05, u + 0.12, h, h + 0.72, 0, 0.12); k.block(WARM, f, u + 0.05, u + 0.36, h + 0.3 - (i % 2) * 0.2, h + 0.86, 0, 0.1); }
    });
    k.ledge(SAND, beam, [[0.35, 16.05], [1.02, 16.14], [1.02, 16.5], [1.2, 16.72], [1.2, 16.82]]); k.lid(ROOF, grow(beam, 1.2), 16.82);
    // The wall above, with green steps that climb to the middle block on both long sides.
    const top = box(-16.0, 15.65, -3.4, 3.05); k.ledge(PALE, top, [[0, 16.8], [0, 19.2], [0.15, 19.25], [0.3, 19.55], [0.3, 19.75]]); k.lid(ROOF, grow(top, 0.3), 19.75);
    for (const f of sides(top)) k.row(PALE, f, -f.long / 2, f.long / 2, 1.3, 0.35, 19.25, 19.5, 0, 0.26);
    for (let i = 0; i < 6; i++) for (const [a, b] of [[-4.0 - 9.5 * (1 - i / 6.5), -4.0], [4.85, 4.85 + 9 * (1 - i / 6.5)]]) { const e = 1.75 - i * 0.27, p = box(a, b, -3.4 - e, 3.05 + e); k.ledge(PALE, p, [[0, 16.8 + i * 0.37], [0, 17.1 + i * 0.37]]); k.ledge(ROOF, p, [[0.06, 17.1 + i * 0.37], [0.06, 17.17 + i * 0.37]]); k.lid(ROOF, grow(p, 0.06), 17.17 + i * 0.37); }
    const block = box(-4.05, 4.9, -5.65, 5.45); k.ledge(SAND, block, [[0.15, 16.8], [0.15, 17.1], [0, 17.15], [0, 19.75], [0.2, 19.85], [0.2, 20.1], [0.55, 20.25], [0.55, 20.55]]); k.lid(ROOF, grow(block, 0.55), 20.55);
    sides(block).forEach((f, i) => {
      k.row(PALE, f, -f.long / 2, f.long / 2, 1.1, 0.4, 19.95, 20.22, 0.18, 0.5); if (i % 2) return;
      k.block(PALE, f, -3.75, 3.75, 17.45, 19.55, 0, 0.07); k.pane(WARM, f, -3.6, 3.6, 17.6, 19.4, 0.085);
      for (let j = 0; j < 17; j++) { const u = -3.4 + j * 0.42, t = 1.15 + ((j * 7) % 5) * 0.09; k.block(WARM, f, u - 0.12, u + 0.12, 17.65, 17.65 + t, 0.08, 0.2); k.block(WARM, f, u - 0.07, u + 0.07, 17.65 + t, 17.85 + t, 0.08, 0.22); }
    });
    // The Quadriga: four horses, a chariot, and Victory with her staff, all looking at the square.
    const MID = 0.43;
    for (const [i, x] of [-2.75, -0.95, 0.95, 2.75].entries()) k.placed(() => horse(k, BRONZE, i % 2 ? 1 : -1), { at: [MID + x, 2.5], up: 20.55, turn: x * -5, scale: 1.02 });
    k.placed(() => {
      k.turned(BRONZE, 0, 0, [[0.75, 0.75], [0.95, 0.85], [1.0, 1.35], [0.9, 1.75]], 14);
      for (const x of [-1.12, 1.12]) { const f = sides(x > 0 ? box(0, x, -1, 1) : box(x, 0, -1, 1))[x > 0 ? 1 : 3]; k.hoop(BRONZE, f, [0, 0.72], [[0.72, -0.08], [0.72, 0.08], [0.58, 0.08], [0.58, -0.08]], 18); for (let i = 0; i < 4; i++) { const a = (i * PI) / 4; s.bar(BRONZE, f.at(-0.6 * cos(a), 0.72 - 0.6 * sin(a), 0), f.at(0.6 * cos(a), 0.72 + 0.6 * sin(a), 0), 0.09); } }
      s.bar(BRONZE, [-1.15, 0.72, 0], [1.15, 0.72, 0], 0.12); s.bar(BRONZE, [0, 0.9, -0.9], [0, 1.45, -3.6], 0.1);
      k.turned(BRONZE, 0, -0.1, [[0.45, 0.9], [0.42, 1.6], [0.3, 2.45], [0.4, 3.0], [0.33, 3.2], [0.11, 3.32], [0.19, 3.5], [0.18, 3.7], [0.04, 3.86]], 9);
      k.limb(BRONZE, [[-0.32, -0.1, 3.05, 0.12], [-0.55, 0.3, 2.75, 0.1], [-0.35, 0.85, 2.8, 0.07]], 5); k.limb(BRONZE, [[0.32, -0.1, 3.05, 0.12], [0.62, 0.2, 2.95, 0.1], [0.62, 0.55, 3.35, 0.08]], 5);
      for (const q of [-1, 1]) k.sheet(BRONZE, [[q * 0.15, -0.35, 3.05], [q * 0.55, -0.7, 3.6], [q * 0.95, -1.05, 3.75], [q * 1.1, -1.2, 3.1], [q * 0.8, -1.05, 2.1], [q * 0.35, -0.65, 1.6]]);
      const S = (h) => [0.62, h, -0.6]; s.bar(DARKGREEN, S(0.9), S(4.7), 0.08);
      const f = { at: (u, y, d) => [0.62 + u, y, -0.6 - d] }; k.hoop(DARKGREEN, f, [0, 5.05], [[0.42, -0.06], [0.42, 0.06], [0.28, 0.06], [0.28, -0.06]], 18); for (const [a, b] of [[1, 0], [0, 1]]) s.bar(DARKGREEN, [0.62 - a * 0.3, 5.05 - b * 0.3, -0.6], [0.62 + a * 0.3, 5.05 + b * 0.3, -0.6], 0.1);
      k.limb(DARKGREEN, [[0.62, 0.5, 5.45, 0.08], [0.62, 0.6, 5.7, 0.15], [0.62, 0.64, 5.95, 0.12], [0.62, 0.74, 6.12, 0.07]], 6);
      for (const q of [-1, 1]) k.sheet(DARKGREEN, [[0.62 + q * 0.08, 0.6, 5.85], [0.62 + q * 0.4, 0.55, 6.1], [0.62 + q * 0.8, 0.5, 6.5], [0.62 + q * 0.72, 0.5, 6.0], [0.62 + q * 0.35, 0.55, 5.6]]);
    }, { at: [MID, -1.2], up: 20.55 });
    // The two wings: an open hall beside the gate and a house like a small temple toward the square, on Doric columns of their own.
    const N = [[-17.87, 4.8], [-17.86, -4.38], [-21.2, -4.4], [-24.8, -4.4], [-28.35, -4.4], [-31.93, -4.43], [-31.93, -1.35], [-31.94, 1.73], [-31.95, 4.8], [-28.37, 4.8], [-24.8, 4.83], [-21.2, 4.84], [-21.2, 1.77], [-21.2, -1.3], [-28.36, 1.74], [-28.36, -1.33], ...[8.06, 11.63, 15.2, 18.77, 22.34].flatMap((y) => [[-20.5, y], [-29.87, y]]), [-26.72, 22.35], [-23.6, 22.34]];
    const S = [[17.65, 4.65], [17.66, -4.57], [21.23, -4.55], [24.8, -4.55], [28.39, -4.54], [31.96, -4.52], [31.96, -1.45], [31.94, 1.62], [31.94, 4.7], [28.37, 4.7], [24.8, 4.68], [21.21, 4.67], [21.22, 1.59], [21.23, -1.48], [28.37, 1.61], [28.37, -1.46], ...[8.05, 11.62, 15.19, 18.76, 22.33].flatMap((y) => [[21.25, y], [30.6, y - 0.02]]), [24.4, 22.32], [27.51, 22.31]];
    for (const [x, y] of [...N, ...S]) k.doric(SAND, x, y, 0, 8.15, 0.45, 12);
    for (const [hall, house, room] of [[[-32.5, -17.3, -4.98, 5.4], [-30.45, -19.95, 5.4, 22.9], [-29.26, -21.04, 8.06, 21.4]], [[17.05, 32.55, -5.1, 5.25], [20.7, 31.15, 5.25, 22.88], [21.87, 30.1, 8.2, 21.4]]]) {
      for (const [q, along] of [[hall, "x"], [house, "y"]]) { const p = box(...q); k.lid(PALE, p, 8.15, true); k.ledge(SAND, p, [[0, 8.15], [0, 8.75], [0.07, 8.75], [0.07, 8.85], [0, 8.85], [0, 9.35], [0.42, 9.5], [0.42, 9.72]]); const [a, b, c, d] = q, e = 0.42; k.gabled(ROOF, WALL, along === "y" ? [a - e, b + e, c, d + 0.1] : [a - e, b + e, c - e, d + e], 9.72, 10.95, along); }
      // The front of the little temple: a sloping ledge on both sides of its gable.
      const [a, b, , d] = house, mid = (a + b) / 2, P = (x, h) => [x, h, -(d + 0.25)]; s.bar(SAND, P(a - 0.4, 9.75), P(mid, 11.02), 0.3, 0.26); s.bar(SAND, P(mid, 11.02), P(b + 0.4, 9.75), 0.3, 0.26); k.block(SAND, sides(box(a, b, 5, d))[2], -(b - a) / 2 - 0.42, (b - a) / 2 + 0.42, 9.5, 9.72, 0, 0.45);
      for (const f of sides(box(...house)).filter((_, i) => i)) for (let i = 0, n = round(f.long / 1.2); i <= n; i++) k.block(PALE, f, -f.long / 2 + (i * (f.long - 0.5)) / n, -f.long / 2 + 0.5 + (i * (f.long - 0.5)) / n, 8.87, 9.33, 0, 0.06);
      sides(box(...room)).forEach((f, i) => { const holes = i % 2 ? [-4.8, -1.6, 1.6, 4.8].flatMap((u) => [span(u, 1.05, 1.3, 3.3, { deep: 0.25, fill: sash(k, f, 2, 3, "paint #dcd6c8") }), span(u, 1.05, 5.0, 6.4, { deep: 0.25, fill: sash(k, f, 2, 2, "paint #dcd6c8") })]) : i === 2 ? [span(0, 1.5, 0, 3.4, { deep: 0.3, open: true, fill: (h, e) => k.pane("wood #4a3c30", f, h.u0, h.u1, h.y0, h.y1, e) })] : []; k.wall(WALL, f, -f.long / 2, f.long / 2, -0.6, 8.15, 0, holes); });
    }
    const [e, n] = at, spot = (x, y) => { const a = (turn * PI) / 180, [lon, lat] = fromGrid(e + x * cos(a) - y * sin(a), n + x * sin(a) + y * cos(a)); return [lat, lon].map((v) => round(v * 1e6) / 1e6); };
    const gates = walls.slice(1).map(([a], i) => { const b = walls[i][1]; return { width: round((a - b - 0.4) * 10) / 10, height: 13, ends: [spot((a + b) / 2, -6.4), spot((a + b) / 2, 6.2)] }; });
    await save(k, "brandenburg-gate", "Brandenburg Gate", "w518071791", { at, turn, more: { replaces: ["r7288267", "w206159289", "w375247938", "w518071762", "w518071779"], gates } }, "All 64 columns stand where OpenStreetMap has them. The heights of the walls, roofs and figures are measured. The profile of the columns, the reliefs, the horses, the chariot and Victory are estimated from photos.");
  },
  // x runs along the front from north to south, and y from the Lustgarten to the Spree.
  async dom() {
    const k = tools(), { s } = k, PALE = "stone #c6b594", SAND = "stone #b5a384", DARK = "stone #75685a", SOOT = "stone #5b5148", ROOF = "metal #8b8f8c", FRAME = "paint #5b574f";
    const at = [391507.7, 5819976.4], turn = -59.5, TOP = 28.7;
    /** A bay of the giant order: a lower and an upper window, each with a frame and a hood. */
    const windows = (f, u, w = 2.3, low = true) => [low && span(u, w, 4.6, 9.4, { deep: 0.45, fill: sash(k, f, 2, 4, FRAME) }), span(u, w, 16.6, 21.2, { deep: 0.45, fill: sash(k, f, 2, 4, FRAME) })].filter(Boolean);
    const hood = (f, u, w, y, round_) => { k.block(PALE, f, u - w / 2 - 0.35, u - w / 2, 16.4, y, 0, 0.16); k.block(PALE, f, u + w / 2, u + w / 2 + 0.35, 16.4, y, 0, 0.16); k.block(PALE, f, u - w / 2 - 0.6, u + w / 2 + 0.6, y, y + 0.4, 0, 0.4); k.block(PALE, f, u - w / 2 - 0.5, u + w / 2 + 0.5, 16.1, 16.45, 0, 0.3); const pts = round_ ? Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI; return [u + (w / 2 + 0.55) * cos(a), y + 0.4 + 1.0 * sin(a)]; }) : [[u - w / 2 - 0.6, y + 0.4], [u + w / 2 + 0.6, y + 0.4], [u, y + 1.5]]; k.slab(PALE, f, pts, 0, 0.3); };
    const pilaster = (f, u, m = DARK, w = 1.35, out = 0.5) => { k.block(SAND, f, u - w * 0.65, u + w * 0.65, 0, 5.3, 0, out + 0.2); k.block(m, f, u - w * 0.6, u + w * 0.6, 5.3, 6.0, 0, out + 0.12); k.block(m, f, u - w / 2, u + w / 2, 6.0, 23.2, 0, out); k.block(SOOT, f, u - w * 0.55, u + w * 0.55, 23.2, 24.2, 0, out + 0.12); k.block(SOOT, f, u - w * 0.68, u + w * 0.68, 24.2, 25.3, 0, out + 0.28); };
    const wall = (f, bays = max(1, round(f.long / 6)), o = {}) => {
      const L = f.long / 2, step = f.long / bays, at_ = Array.from({ length: bays }, (_, i) => -L + step * (i + 0.5));
      k.wall(PALE, f, -L, L, -0.8, 25.3, 0, [...at_.flatMap((u) => windows(f, u, 2.3, !o.porch)), ...(o.holes ?? [])]);
      at_.forEach((u, i) => hood(f, u, 2.3, 21.6, i % 2 === 0));
      for (let i = 0; i <= bays; i++) pilaster(f, max(-L + 0.75, min(L - 0.75, -L + step * i)), i % bays ? SAND : DARK);
      k.block(SAND, f, -L, L, 12.9, 13.6, 0, 0.3); k.block(SAND, f, -L, L, 14.2, 14.5, 0, 0.15);
    };
    const body = [[-43.2, -30.6], [-26.5, -30.6], [-26.5, -28.1], [23.5, -28.1], [23.5, -30.6], [40.2, -30.6], [40.2, -14.5], [28.7, -14.5], [28.7, 26], [31.3, 26], [31.3, 37.3], [21.3, 37.3], [21.3, 35.8], [10.2, 35.8], [7.2, 38.4], [3.2, 40.9], [-1, 41.7], [-5.2, 40.9], [-9.2, 38.4], [-12.2, 35.8], [-24.6, 35.8], [-24.6, 37.2], [-36.2, 37.2], [-36.2, 26.6], [-31.8, 26.6], [-31.8, -15], [-43.2, -15]];
    const faces = sides(body);
    faces.forEach((f, i) => {
      if (i === 2) {
        // The middle of the front: a deep arch behind two pairs of tall columns.
        const M = -1.4 - f.mid[0], L = f.long / 2, side = (h, e) => {
          k.pane(SAND, f, h.u0, h.u1, h.y0, h.y1, e); k.block(PALE, f, h.u0, h.u1, 12.6, 13.6, e, e + 0.7);
          k.face("stone #b08c4a", f, k.arched(M, 11.4, 14.2, 22.6, 5.7), e + 0.06); k.face("stone #8f8a5c", f, k.arched(M, 9.6, 14.6, 21.6, 4.8), e + 0.1); for (const u of [-2.6, 0, 2.6]) k.block(PALE, f, M + u - 0.5, M + u + 0.5, 15.2, u ? 18.2 : 19.4, e + 0.1, e + 0.16);
          for (const u of [-4.7, 0, 4.7]) { k.pane("wood #3d3228", f, M + u - 1.3, M + u + 1.3, 1.2, 8.2, e + 0.05); k.block(PALE, f, M + u - 1.7, M + u + 1.7, 8.2, 8.8, e, e + 0.4); }
          for (const u of [-6.6, -2.4, 2.4, 6.6]) { const q = f.at(M + u, 0, e + 1); k.corinthian(PALE, q[0], -q[2], 1.2, 12.6, 0.5); }
        };
        const porch = [-21.6, 21.6].map((u) => span(M + u, 5.4, 0.8, 11.6, { deep: 2.6, fill: (h, e) => { k.pane(SOOT, f, h.u0, h.u1, h.y0, h.y1, e); for (const v of [-1.5, 1.5]) { const q = f.at(M + u + v, 0, -0.7); k.corinthian(PALE, q[0], -q[2], 0.8, 11.6, 0.45); } } }));
        const ups = [-21.6, 21.6].map((u) => windows(f, M + u, 2.3, false)[0]);
        k.wall(PALE, f, -L, L, -0.8, 25.3, 0, [span(M, 14.2, 0.8, 23.8, { deep: 5.2, arch: true, side: PALE, fill: side }), ...porch, ...ups]);
        for (const [w, d, m] of [[14.2, 0.25, SAND], [16.4, 0.45, PALE]]) k.hoop(m, f, [M, 16.7], [[w / 2 + 0.9, 0], [w / 2 + 0.9, d], [w / 2, d], [w / 2, 0]], 24, 0, 0.5);
        for (const u of [-21.6, 21.6]) { hood(f, M + u, 2.3, 21.6, true); k.block(SAND, f, M + u - 3.4, M + u + 3.4, 12.9, 13.6, 0, 0.3); for (const v of [-3.1, 3.1]) pilaster(f, M + u + v, SAND, 1.1, 0.35); }
        // A copper coat of arms over the arch, as a bunch of leaves around a shield.
        for (let j = 0; j < 9; j++) { const a = (j / 8) * PI, q = f.at(M + 2.6 * cos(a), 23.7 + 1.5 * sin(a), 0.9); k.limb(DARKGREEN, [[q[0], -q[2] + 0.6, q[1] - 0.7, 0.35], [q[0], -q[2], q[1], 0.75], [q[0], -q[2] + 0.5, q[1] + 0.8, 0.2]], 5); }
        k.block(DARKGREEN, f, M - 1.2, M + 1.2, 22.6, 25.4, 0.4, 1.1);
        for (const u of [-12.9, 12.9]) {
          // Each pair of columns stands on a high base and carries a corner of the cornice.
          const p = f.at(M + u, 0, 1.9), b = box(p[0] - 4.2, p[0] + 4.2, -p[2] - 2.0, -p[2] + 2.2); k.ledge(SAND, b, [[0.25, -0.8], [0.25, 0.9], [0, 1.0], [0, 4.7], [0.25, 4.8], [0.25, 5.3]]); k.lid(SAND, grow(b, 0.25), 5.3);
          for (const v of [-2.3, 2.3]) k.corinthian(DARK, p[0] + v, -p[2] - 0.4, 5.3, 25.3, 0.95, 14);
          const e = box(p[0] - 3.9, p[0] + 3.9, -p[2] - 1.8, -p[2] + 2.2); k.ledge(SAND, e, [[0, 25.3], [0.1, 26.4], [0, 26.4], [0, 27.4], [0.6, 27.8], [0.9, 28.2], [0.9, TOP]]); k.lid(SAND, e, 25.3, true); k.lid(ROOF, grow(e, 0.9), TOP);
          k.figure(GREEN, p[0] - 0.5, -p[2] - 2.6, 5.3, 3.6); k.figure(GREEN, p[0] + 0.7, -p[2] - 2.5, 5.3, 3.4);
          // The turret above it, with a crown.
          k.square(SOOT, p[0], -p[2] + 0.6, [[2.6, TOP], [2.6, 30], [2.1, 30.2], [2.1, 32.6], [2.6, 32.9], [2.6, 33.3], [1.5, 33.6], [1.3, 35.6], [1.7, 35.9], [0.9, 36.6], [0.6, 37.6]]); k.turned(GREEN, p[0], -p[2] + 0.6, [[0.6, 37.5], [1.0, 38.0], [0.95, 38.8], [0.3, 39.4]], 8);
          for (const v of [-2.9, 2.9]) k.figure(SOOT, p[0] + v, -p[2] - 0.8, TOP, 3.6);
        }
      } else if (i === 0 || i === 4) {
        // The fronts of the two big towers, with a small temple porch at the foot.
        const w = 6.4; wall(f, 1, { porch: true, holes: [span(0, 4.2, 0.8, 11.2, { deep: 2.8, fill: (h, e) => k.pane(SOOT, f, h.u0, h.u1, h.y0, h.y1, e) })] });
        for (const v of [-2.7, 2.7]) for (const d of [0.7]) { const q = f.at(v, 0, d); k.corinthian(PALE, q[0], -q[2], 0.6, 11.4, 0.55); }
        k.block(SAND, f, -w / 2 - 0.4, w / 2 + 0.4, 11.4, 13.3, 0, 1.5); k.slab(SAND, f, [[-w / 2 - 0.8, 13.3], [w / 2 + 0.8, 13.3], [0, 15.7]], 0, 1.7); k.block(SAND, f, -w / 2 - 0.6, w / 2 + 0.6, -0.6, 0.6, 0, 2.4);
        for (const v of [-5.4, 5.4]) pilaster(f, v, SAND, 1.0, 0.35);
      } else if (f.long > 9) wall(f); else if (f.long > 3.5 && i >= 13 && i <= 20) { k.wall(PALE, f, -f.long / 2, f.long / 2, -0.8, 25.3, 0, windows(f, 0, 1.9)); pilaster(f, -f.long / 2 + 0.4, SAND, 0.9, 0.3); } else k.pane(PALE, f, -f.long / 2, f.long / 2, -0.8, 25.3, 0);
      const L = f.long / 2; if (f.long > 3) { k.row(PALE, f, -L, L, 1.5, 0.55, 27.3, 27.85, 0.1, 0.75); k.block(SAND, f, -L, L, -0.8, 1.4, 0, 0.3); }
    });
    k.ledge(SAND, body, [[0.05, 25.3], [0.12, 26.4], [0, 26.45], [0, 27.3], [0.2, 27.85], [0.85, 28.15], [0.85, TOP]]); k.lid(ROOF, grow(body, 0.85), TOP);
    // The attic with its golden words, and the gable with a figure under a copper group.
    const attic = box(-13.6, 10.8, -27.6, -22); k.ledge(PALE, attic, [[0, TOP], [0, 32.6], [0.3, 32.8], [0.3, 33.3]]); k.lid(ROOF, grow(attic, 0.3), 33.3);
    const af = sides(attic)[0]; for (const u of [-7.6, 7.6]) { k.block(SOOT, af, u - 3.3, u + 3.3, 29.9, 32.1, 0, 0.12); for (let j = 0; j < 3; j++) k.block(GOLD, af, u - 2.8 + j * 0.2, u + 2.8 - j * 0.5, 31.4 - j * 0.6, 31.68 - j * 0.6, 0.12, 0.16); }
    const nook = box(-4.4, 1.6, -29.2, -25.5), nf = sides(nook)[0]; k.lid(SOOT, nook, 36.2); sides(nook).slice(1).forEach((f) => k.pane(SOOT, f, -f.long / 2, f.long / 2, TOP, 36.2, 0)); k.wall(SOOT, nf, -3, 3, TOP, 36.2, 0, [span(0, 2.6, 29.6, 34.6, { arch: true, deep: 1.2, fill: (h, e) => k.pane(SAND, nf, h.u0, h.u1, h.y0, h.y1, e) })]); k.figure(GREEN, -1.4, -28.9, 29.6, 4.0); k.slab(SOOT, nf, [[-3.5, 36.2], [3.5, 36.2], [0, 38.2]], -2, 0.4);
    k.sheet(GREEN, [[-5, -29.4, 36.6], [-1.4, -29.4, 38.8], [-1.4, -26, 38.8], [-5, -26, 36.6]]); k.sheet(GREEN, [[2.2, -29.4, 36.6], [-1.4, -29.4, 38.8], [-1.4, -26, 38.8], [2.2, -26, 36.6]]); for (const [x, h, t] of [[-3.2, 37.4, 2.6], [0.4, 37.4, 2.6]]) k.figure(GREEN, x, -27.8, h, t); s.bar(GOLD, [-1.4, 38.6, 27.8], [-1.4, 42.6, 27.8], 0.3); s.bar(GOLD, [-2.5, 41.4, 27.8], [-0.3, 41.4, 27.8], 0.3);
    // The low wing on the south side, with the stairs that were made for the emperor's family.
    const wing = box(28.7, 42.2, -13.4, 27.3); sides(wing).forEach((f, i) => { if (i === 3) return; const n = round(f.long / 5.8), L = f.long / 2, us = Array.from({ length: n }, (_, j) => -L + (f.long * (j + 0.5)) / n); k.wall(PALE, f, -L, L, -0.8, 17.2, 0, us.flatMap((u) => [span(u, 1.5, 2.6, 5.4, { fill: sash(k, f, 2, 2, FRAME) }), span(u, 1.9, 9.4, 13.6, { arch: true, fill: sash(k, f, 2, 3, FRAME) })])); for (let j = 0; j <= n; j++) { const u = max(-L + 0.5, min(L - 0.5, -L + (f.long * j) / n)); k.block(SAND, f, u - 0.5, u + 0.5, 0, 17.2, 0, 0.35); } k.row(PALE, f, -L, L, 1.4, 0.5, 17.9, 18.3, 0, 0.5); });
    k.ledge(SAND, wing, [[0, 17.2], [0.1, 17.8], [0, 17.8], [0.15, 18.3], [0.6, 18.6], [0.6, 19.0], [0.1, 19.0], [0.1, 20.2]]); k.lid(ROOF, wing, 19.4);
    const pf = sides(box(28.7, 42.2, 0.2, 16.3))[1]; for (const u of [-6.2, -2.6, 2.6, 6.2]) { const q = pf.at(u, 0, 1.4); k.corinthian(PALE, q[0], -q[2], 1.4, 11.4, 0.6); } k.block(SAND, pf, -8, 8, -0.8, 1.4, 0, 2.3); k.block(SAND, pf, -7.6, 7.6, 11.4, 13.0, 0, 2.2); k.slab(SAND, pf, [[-8.1, 13.0], [8.1, 13.0], [0, 16.4]], 0, 2.4); { const a = pf.at(-8.2, 13.05, 2.5), b = pf.at(-8.2, 13.05, 0), c = pf.at(0, 16.6, 2.5), d = pf.at(0, 16.6, 0), e = pf.at(8.2, 13.05, 2.5), g = pf.at(8.2, 13.05, 0); s.quad(GREEN, a, c, d, b); s.quad(GREEN, c, e, g, d); } k.pane(SOOT, pf, -1.6, 1.6, 1.4, 7.6, 0.05);

    /** A corner tower: a base with round windows, an open belfry with column pairs at its corners, four small gables, and a plain round dome with a pole. Its foot is at 0. */
    const tower = () => {
      const base = box(-7.4, 7.4, -7.4, 7.4), bell = box(-5.6, 5.6, -5.6, 5.6);
      k.ledge(DARK, base, [[0.5, 0], [0.5, 0.8], [0, 0.9], [0, 5.6], [0.5, 5.9], [0.5, 6.6]]); k.lid(DARK, grow(base, 0.5), 6.6);
      for (const f of sides(base)) { k.hoop(PALE, f, [0, 3.2], [[1.75, 0], [1.75, 0.3], [1.25, 0.3], [1.2, 0.05]], 20); k.hoop(GLASS, f, [0, 3.2], [[1.22, 0.06], [0.01, 0.06]], 16); k.block(PALE, f, -3.1, 3.1, 1.2, 5.2, 0, 0.1); for (const u of [-4.6, 4.6]) k.block(DARK, f, u - 1, u + 1, 0.9, 5.7, 0, 0.45); }
      for (const f of sides(bell)) {
        k.wall(DARK, f, -5.6, 5.6, 6.6, 15.4, 0, [span(0, 3.3, 7.6, 13.4, { arch: true, deep: 1.1, open: true })]); k.hoop(PALE, f, [0, 11.75], [[2.15, 0], [2.15, 0.2], [1.65, 0.2], [1.65, 0]], 16, 0, 0.5);
        for (const u of [-3.1, 3.1]) k.block(PALE, f, u - 0.55, u + 0.55, 6.6, 14.6, 0, 0.3);
        k.slab(DARK, f, [[-3.7, 17.2], [3.7, 17.2], [0, 19.3]], -1.6, 1.15); { const a = f.at(-4, 17.2, 1.3), b = f.at(-4, 17.2, -2), c = f.at(0, 19.5, 1.3), d = f.at(0, 19.5, -2), e = f.at(4, 17.2, 1.3), g = f.at(4, 17.2, -2); s.quad(GREEN, a, c, d, b); s.quad(GREEN, c, e, g, d); }
      }
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (const [a, b] of [[6.4, 4.9], [4.9, 6.4]]) k.corinthian(DARK, x * a, y * b, 6.6, 15.4, 0.52); k.turned(SOOT, x * 6.3, y * 6.3, [[0.8, 17.2], [0.8, 18.0], [0.35, 18.3], [0.75, 19.2], [0.3, 20.2], [0.4, 20.6], [0.02, 21.4]], 7); k.figure(SOOT, x * 8.2, y * 8.2, 0, 3.4); }
      k.lid(SOOT, bell, 7, false); k.lid(SOOT, bell, 15.4, true);
      const belt = grow(bell, 0.75); k.ledge(DARK, belt, [[0, 15.4], [0.1, 16.1], [0, 16.1], [0, 16.6], [0.5, 16.8], [0.5, 17.2]]); k.lid(DARK, grow(belt, 0.5), 17.2);
      k.turned(DARK, 0, 0, [[6.3, 17.2], [6.3, 19.0], [6.6, 19.2], [6.6, 19.5]], 28);
      const r = 6.35, H = 8.2, dome = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * (PI / 2); return [r * cos(a), 19.5 + H * sin(a)]; }); k.turned(GREEN, 0, 0, [...dome, [0.5, 19.5 + H]], 28);
      k.turned(GOLD, 0, 0, [[0.2, 27.7], [0.2, 32.6]], 8);
    };
    for (const x of [-34.85, 31.85]) k.placed(tower, { at: [x, -22.7], up: TOP }); for (const x of [-30.4, 26.3]) k.placed(tower, { at: [x, 31.8], up: TOP, scale: 0.71 });

    // The drum and the great dome over the middle.
    const C = [-1.6, 7], ring = (m, steps, n = 48) => k.turned(m, ...C, steps, n), face = (a, r) => { const c = cos(a), e = sin(a); return { at: (u, y, d) => [C[0] + (r + d) * c - u * e, y, -(C[1] + (r + d) * e + u * c)] }; };
    const under = ngon(C, 22.4, 8, 22.5); k.ledge(SAND, under, [[0, TOP], [0, 33.2], [0.5, 33.5], [0.5, 34]]); k.lid(ROOF, grow(under, 0.5), 34);
    ring(PALE, [[19.4, 34], [19.4, 46.2]]); ring(SAND, [[19.5, 45.9], [20.1, 46.1], [20.1, 47.2], [20.8, 47.6], [20.8, 48.2], [18.9, 48.21]]); ring(PALE, [[18.9, 48.2], [18.9, 53.2], [19.4, 53.5], [19.4, 54.2]]); ring(SOOT, [[19.2, 54.2], [18.7, 56]]);
    for (let i = 0; i < 48; i++) k.block(DARK, face((i / 48) * 2 * PI, 20.3), -0.5, 0.5, 48.2, 49.5, -0.15, 0.15);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI + PI / 8, f = face(a, 19.4);
      k.block(DARK, f, -2.6, 2.6, 34, 46.1, 0, 1.2); for (const u of [-1.9, 1.9]) { const q = f.at(u, 0, 1.75); k.corinthian(DARK, q[0], -q[2], 35, 46.1, 0.6); } k.block(DARK, f, -2.9, 2.9, 34, 35, 0, 2.6); k.block(SAND, f, -2.8, 2.8, 46.1, 48.2, 0, 2.6); k.block(DARK, f, -2.4, 2.4, 48.2, 51.4, 0, 1.9); k.block(PALE, f, -0.9, 0.9, 37, 42.4, 1.2, 1.35);
      for (const [u, t] of [[0, 4.6], [-1.3, 3], [1.3, 3]]) { const p = f.at(u, 0, 0.9); k.figure(GREEN, p[0], -p[2], 51.4, t); }
      for (const e of [-0.2, 0.2]) { const w = face(a + PI / 8 + e * 0.62, 19.4); k.block(PALE, w, -1.75, 1.75, 35.6, 45.4, -0.2, 0.2); k.pane(GLASS, w, -1.35, 1.35, 36, 45, 0.24); for (const u of [-0.45, 0.45]) k.pane(FRAME, w, u - 0.05, u + 0.05, 36, 45, 0.28); for (let j = 1; j < 6; j++) k.pane(FRAME, w, -1.35, 1.35, 36 + j * 1.5 - 0.05, 36 + j * 1.5 + 0.05, 0.28); }
      const mid = face(a + PI / 8, 19.4).at(0, 0, 0.5); k.corinthian(SAND, mid[0], -mid[2], 35, 46.1, 0.5); for (const e of [-0.13, 0.13]) k.pane(GLASS, face(a + PI / 8 + e, 18.95), -1.1, 1.1, 50.4, 52.4, 0.02);
    }
    // Only plain round shapes from here up, with the width and height of the scan: today's domes are from the rebuilding that began in 1975, so their designers may still hold rights.
    const R = 18.6, H = 23.2; ring(GREEN, [[R, 54.2], ...Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * (PI / 2); return [R * cos(a), 55.4 + H * sin(a)]; }), [0.01, 55.4 + H]]);
    ring(GREEN, [[3, 78], [3, 86], [0.4, 93.4]], 24); ring(GOLD, [[0.2, 93], [0.2, 98]], 8);
    await save(k, "berlin-cathedral", "Berlin Cathedral", "w313670734", { at, turn }, "Walls follow OpenStreetMap's outline. The laser scan gives the roofs, the four towers and the great dome. Windows, columns, porches, figures and colors are estimated from photos, and the pictures under the great arch are only patches of color. The domes are plain round shapes on purpose, because their form is from the rebuilding that began in 1975.");
  },

  // x runs from north to south, and y from Platz der Republik to the Spree. The dome is a plain glass shell, because its architect may still hold rights.
  async reichstag() {
    const k = tools(), { s } = k, STONE = "stone #aca18d", PALE = "stone #b9af9b", BASE = "stone #9d927f", DARK = "stone #7c7366", ROOF = "metal #9da3a3", FRAME = "paint #7d8a8c";
    const at = [389815, 5819959.7], turn = -91.35;
    const order = (f, u, w = 1.5, out = 0.5) => { k.block(BASE, f, u - w * 0.62, u + w * 0.62, 6.2, 7.2, 0, out + 0.15); k.block(STONE, f, u - w / 2, u + w / 2, 7.2, 19.2, 0, out); k.block(PALE, f, u - w * 0.6, u + w * 0.6, 19.2, 20.6, 0, out + 0.22); };
    /** A stretch of wall: a rough base with small windows, and three rows of windows between flat pillars. */
    const wall = (f, a = -f.long / 2, b = f.long / 2, pitch = 5.4) => {
      const n = max(1, round((b - a) / pitch)), step = (b - a) / n, us = Array.from({ length: n }, (_, i) => a + step * (i + 0.5));
      k.wall(BASE, f, a, b, -0.8, 6, 0.35, us.map((u) => span(u, 1.7, 1.6, 4.4, { arch: true, rise: 0.5, deep: 0.6, fill: sash(k, f, 2, 2, FRAME) }))); for (let y = 0.6; y < 5.8; y += 1.05) { let u0 = a; for (const u of [...us, b + 0.85]) { if (y > 1 && y < 4.4) { k.pane(DARK, f, u0, u - 0.86, y, y + 0.09, 0.36); u0 = u + 0.86; } } if (!(y > 1 && y < 4.4)) k.pane(DARK, f, a, b, y, y + 0.09, 0.36); }
      k.mould(BASE, f, a, b, [[0.35, 6], [0.55, 6.05], [0.55, 6.3], [0, 6.35]]);
      k.wall(STONE, f, a, b, 6, 20.6, 0, us.flatMap((u) => [span(u, 1.75, 7.4, 10.1, { fill: sash(k, f, 2, 2, FRAME) }), span(u, 1.65, 11.7, 13.9, { fill: sash(k, f, 2, 2, FRAME) }), span(u, 1.75, 15.6, 18.7, { fill: sash(k, f, 2, 2, FRAME) })]));
      for (const u of us) { k.block(PALE, f, u - 1.3, u + 1.3, 15.1, 15.5, 0, 0.3); k.block(PALE, f, u - 1.35, u + 1.35, 18.9, 19.2, 0, 0.35); k.slab(PALE, f, [[u - 1.4, 19.2], [u + 1.4, 19.2], [u, 20.1]], 0, 0.35); }
      for (let i = 0; i <= n; i++) order(f, max(a + 0.8, min(b - 0.8, a + step * i)));
    };
    const cornice = (plan, o = 0) => { k.ledge(STONE, plan, [[0.1 + o, 20.6], [0.2 + o, 21.6], [0.05 + o, 21.65], [0.05 + o, 23.4], [0.3 + o, 23.9], [1.1 + o, 24.2], [1.1 + o, 24.9], [0.1 + o, 25], [0.1 + o, 26.6], [0.35 + o, 26.65], [0.35 + o, 26.9]]); for (const f of sides(plan)) if (f.long > 2) k.row(PALE, f, -f.long / 2, f.long / 2, 1.5, 0.6, 23.5, 24.15, 0.1 + o, 0.95 + o); };
    // The long outer walls between the corner blocks.
    const outer = [-65, 64.8, -43, 43.4], [X0, X1, Y0, Y1] = outer, main = box(...outer), out = sides(main);
    wall(out[0], -49, -18.6); wall(out[0], 18.6, 49); for (const i of [1, 3]) wall(out[i], -27, 27.2, 5.7); wall(out[2], -49, -14.5); wall(out[2], 14.5, 49);
    cornice(main);
    const yards = [[-41.3, -25.8, -14, 14.4], [26.1, 41.55, -14, 14.1]];
    // The roof rises a little toward the middle, around two open yards.
    s.skin(ROOF, [[0.3, 26.9], [-3.5, 29.4]].map(([e, y]) => lift(grow(main, e), y)), { cap: false });
    const [a0, a1, b0, b1] = [X0 + 3.5, X1 - 3.5, Y0 + 3.5, Y1 - 3.5]; for (const q of [[a0, a1, b0, -14], [a0, a1, 14.4, b1], [a0, -41.3, -14, 14.4], [-25.8, 26.1, -14, 14.4], [41.55, a1, -14, 14.4], [26.1, 41.55, 14.1, 14.4]]) k.lid(ROOF, box(...q), 29.4);
    for (const q of yards) { const p = box(...q); sides(p).forEach((f) => { const g = { long: f.long, at: (u, y, d = 0) => f.at(-u, y, -d) }, n = round(f.long / 4), us = Array.from({ length: n }, (_, i) => -f.long / 2 + (f.long * (i + 0.5)) / n); k.wall(PALE, g, -f.long / 2, f.long / 2, -0.6, 29.4, 0, us.flatMap((u) => [2, 8, 14, 20].map((y) => span(u, 1.8, y, y + 3.2, { fill: sash(k, g, 2, 2, FRAME) })))); }); }
    // The four corner blocks with their square towers.
    for (const [x0, x1, y0, y1] of [[-68.3, -48.4, -46, -25.7], [-68.2, -48, 27, 47], [48.4, 68.2, -46.6, -26.6], [48.4, 68.5, 26.3, 46.4]]) {
      const p = box(x0, x1, y0, y1), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      sides(p).forEach((f, i) => {
        const outside = [y0 < 0, x1 > 0, y0 > 0, x1 < 0][i], L = f.long / 2;
        if (!outside) { k.wall(STONE, f, -L, L, -0.8, 20.6, 0, []); return; }
        k.wall(BASE, f, -L, L, -0.8, 6, 0.35, [span(0, 2, 1.6, 4.4, { arch: true, rise: 0.6, deep: 0.6, fill: sash(k, f, 2, 2, FRAME) })]); for (let y = 0.6; y < 5.8; y += 1.05) { for (const [u, v] of y > 1 && y < 4.4 ? [[-L, -1.02], [1.02, L]] : [[-L, L]]) k.pane(DARK, f, u, v, y, y + 0.09, 0.36); } k.mould(BASE, f, -L, L, [[0.35, 6], [0.55, 6.05], [0.55, 6.3], [0, 6.35]]);
        k.wall(STONE, f, -L, L, 6, 20.6, 0, [span(0, 4.6, 7.4, 19.6, { arch: true, deep: 0.8, fill: (h, d) => { k.pane(STONE, f, h.u0, h.u1, h.y0, h.y1, d); k.pane(GLASS, f, -1.4, 1.4, 7.6, 12.2, d + 0.05); k.block(PALE, f, -2.1, 2.1, 12.6, 13.2, d, d + 0.6); k.slab(PALE, f, [[-2.2, 13.2], [2.2, 13.2], [0, 14.5]], d, d + 0.6); k.face(GLASS, f, k.arched(0, 3.6, 15, 19.2, 1.8), d + 0.05); for (const v of [-0.6, 0.6]) k.pane(FRAME, f, v - 0.06, v + 0.06, 15, 18.9, d + 0.09); } })]);
        for (const u of [-5, 5]) { k.block(BASE, f, u - 1.35, u + 1.35, 5.9, 7.4, 0, 1.9); const q = f.at(u, 0, 0.75); k.corinthian(STONE, q[0], -q[2], 7.4, 20.6, 0.98, 12); k.block(STONE, f, u - 1.4, u + 1.4, 20.6, 24.9, 0, 1.9); k.block(BASE, f, u - 1.5, u + 1.5, -0.8, 5.9, 0, 2.0); } for (const u of [-L + 0.9, L - 0.9]) order(f, u, 1.6, 0.45);
        for (const u of [-5, 5]) { const q = f.at(u, 0, 0.9); k.figure(DARK, q[0], -q[2], 26.9, 3.8); }
      });
      cornice(p); k.lid(ROOF, grow(p, 0.35), 26.9);
      const t = box(cx - 7.4, cx + 7.4, cy - 7.4, cy + 7.4); k.ledge(STONE, t, [[0.8, 26.9], [0.8, 28.6], [0.3, 28.9], [0, 31.6], [0.35, 31.8], [0.35, 32.3], [0, 32.4]]);
      for (const f of sides(t)) { k.wall(PALE, f, -7.4, 7.4, 32.3, 37.4, 0, [-3.6, 0, 3.6].map((u) => span(u, 1.7, 33.2, 36.6, { arch: true, deep: 0.5, fill: sash(k, f, 2, 2, FRAME) }))); for (const u of [-6.4, -5.2, -1.8, 1.8, 5.2, 6.4]) k.block(STONE, f, u - 0.35, u + 0.35, 32.3, 37.4, 0, 0.25); k.row(PALE, f, -7.4, 7.4, 1.25, 0.5, 38.1, 38.6, 0, 0.6); for (let i = 0; i <= 8; i++) k.block(DARK, f, -7 + i * 1.75 - 0.35, -7 + i * 1.75 + 0.35, 40.7, 41.3, -0.2, 0.3); }
      k.ledge(STONE, t, [[0.1, 37.4], [0.1, 38.1], [0.25, 38.6], [0.9, 38.8], [0.9, 39.3], [0.25, 39.4], [0.25, 40.6], [0.4, 40.7]]); k.lid(ROOF, grow(t, 0.4), 40.7);
    }
    // The west porch: six tall columns in front, a gable, and wide steps.
    const deck = box(-16.2, 15.8, -52, Y0); k.ledge(BASE, deck, [[0.2, -0.8], [0.2, 4.6], [0.4, 4.7], [0.4, 5.1]]); k.lid(BASE, grow(deck, 0.4), 5.1); for (let i = 0; i < 15; i++) s.box(BASE, -0.2, 52.4 + 0.29 + i * 0.58, 29, 0.6, -0.8, 4.76 - i * 0.33);
    for (const x of [-15.9, 15.5]) { s.box(STONE, x, 56.2, 3.4, 7.6, -0.8, 4.2); }
    const X = [-14.3, -8.65, -3, 2.65, 8.3, 13.95]; for (const x of X) k.corinthian(PALE, x, -50.4, 5.1, 20.6, 1.0, 14); for (const x of [X[0], X[5]]) k.corinthian(PALE, x, -46, 5.1, 20.6, 1.0, 14);
    k.wall(STONE, out[0], -18.6, 18.6, -0.8, 20.6, 0, X.slice(1).map((x, i) => span((x + X[i]) / 2 - (X0 + X1) / 2, 3.2, 5.1, 18.6, { deep: 1, fill: sash(k, out[0], 3, 6, FRAME) })));
    const beam = box(-16, 15.7, -51.7, Y0 + 3); k.lid(PALE, beam, 20.6, true); cornice(beam, 0); k.lid(ROOF, grow(beam, 0.3), 26.9); k.pane(PALE, sides(beam)[0], -9, 9, 21.9, 23.2, 0.1);
    { const f = sides(beam)[0], L = 16.9, P = (u, y, d) => f.at(u, y, d); k.slab(STONE, f, [[-L, 25], [L, 25], [0, 32.4]], -0.4, 0); for (const q of [-1, 1]) { const a = P(q * (L + 0.3), 25.1, 0.55), b = P(0, 32.7, 0.55); s.bar(PALE, a, b, 1.5, 0.7); for (let i = 1; i < 14; i++) { const t = i / 14, c = P(q * L * (1 - t), 25 + 7.4 * t - 0.75, 0.3); s.box(PALE, c[0], c[2], 0.6, 0.6, c[1] - 0.3, c[1] + 0.2); } const A = P(q * (L + 0.3), 25.2, 0.6), B = P(q * (L + 0.3), 25.2, -11), C = P(0, 32.8, 0.6), D = P(0, 32.8, -11); if (q < 0) s.quad(ROOF, A, C, D, B); else s.quad(ROOF, C, A, B, D); }
      // The relief in the gable: a shield under a crown between groups of figures.
      k.block(PALE, f, -1.5, 1.5, 26.4, 30, 0, 0.5); for (let i = 0; i < 9; i++) for (const q of [-1, 1]) { const u = q * (2.3 + i * 1.15), t = max(0.5, 5.0 - i * 0.5 - (i % 2) * 0.3); k.limb(DARK, [[P(u, 0, 0.25)[0], 51.95 * -1, 25.6, 0.34], [P(u, 0, 0.25)[0], -52, 25.6 + t * 0.6, 0.42], [P(u, 0, 0.25)[0], -51.95, 25.6 + t * 0.95, 0.2]], 5); }
      for (const x of [-17.4, 17.1]) { k.square(DARK, x, -44.2, [[1.8, 26.9], [1.8, 28.4], [1.1, 28.8], [1.1, 31.6], [1.7, 32], [0.9, 33], [0.6, 34.2], [0.1, 35.4]]); } }
    // The block over the east door: three arches, wide windows and a flat top.
    const east = box(-14.8, 14.9, Y1 - 3, 51.6); sides(east).forEach((f, i) => {
      const L = f.long / 2; if (i !== 2) { if (i) k.wall(STONE, f, -L, L, -0.8, 26.6, 0, []); return; } const us = [-8.4, 0, 8.4];
      k.wall(STONE, f, -L, L, -0.8, 26.6, 0, [...us.map((u) => span(u, 5.2, 0, 15.6, { arch: true, deep: 5, open: true, fill: (h, d) => { k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, d); for (let j = 1; j < 4; j++) k.pane(FRAME, f, h.u0 + j * 1.3 - 0.07, h.u0 + j * 1.3 + 0.07, 0, 15.6, d + 0.05); for (let j = 1; j < 7; j++) k.pane(FRAME, f, h.u0, h.u1, j * 2.2 - 0.07, j * 2.2 + 0.07, d + 0.05); } })), ...us.flatMap((u) => [-1.75, 0, 1.75].map((v) => span(u + v, 1.35, 18.4, 24, { fill: sash(k, f, 1, 3, FRAME) })))]);
      for (const u of us) k.hoop(PALE, f, [u, 13], [[3.3, 0], [3.3, 0.3], [2.6, 0.3], [2.6, 0]], 18, 0, 0.5);
      for (const u of [-12.6, -4.2, 4.2, 12.6]) { k.block(BASE, f, u - 1.4, u + 1.4, -0.8, 7.6, 0, 1.6); const q = f.at(u, 0, 0.6); k.corinthian(STONE, q[0], -q[2], 7.6, 24.6, 1.05, 14); k.block(STONE, f, u - 1.4, u + 1.4, 24.6, 28.6, 0, 1.7); k.block(STONE, f, u - 1.1, u + 1.1, 28.6, 34.2, 0, 0.5); }
    });
    k.ledge(STONE, east, [[0.1, 24.6], [0.2, 25.8], [0.05, 25.8], [0.05, 27], [0.3, 27.5], [1.2, 27.9], [1.2, 28.6], [0, 28.7], [0, 33.6], [0.5, 33.9], [0.5, 34.5]]); k.lid(ROOF, grow(east, 0.5), 34.5);
    // The two higher halls inside.
    for (const [q, h] of [[[-19, 18.6, -40, -21.5], 35.6], [[-6.5, 17.5, 22, 40.4], 35], [[-10, -6.5, 34, 40.4], 35]]) { const p = box(...q); k.ledge(STONE, p, [[0, 29.4], [0, h - 0.6], [0.3, h - 0.5], [0.3, h]]); k.lid(ROOF, grow(p, 0.3), h); }
    // The glass dome, only as a plain shell with a few level bands.
    const C = [0.5, -0.1], SHELL = "glass #93a7ae", R = 19.2, prof = [[R, 29.4], [19.1, 34], [18.2, 38.4], [16.6, 42.4], [14.2, 46], [11.2, 49], [7.8, 51.2], [4.4, 52.6]]; k.turned(SHELL, ...C, prof, 36); k.turned(ROOF, ...C, [[4.4, 52.6], [4.2, 52.8], [0.01, 52.8]], 24);
    for (const [r, y] of prof.slice(1)) k.turned("metal #c3c9c9", ...C, [[r + 0.02, y - 0.16], [r + 0.16, y - 0.08], [r + 0.16, y + 0.08], [r - 0.1, y + 0.16]], 36);
    await save(k, "reichstag-building", "Reichstag Building", "r2201742", { at, turn }, "Outlines follow OpenStreetMap, and the laser scan gives the height of every roof, tower and yard. Windows, columns, figures and colors are estimated from photos. The glass dome is only a plain shell, without its ramps and mirrors, because its architect may still hold rights.");
  },

  async column() {
    const k = tools(), { s } = k, GRANITE = "stone #8d5f52", POLISHED = "stone #7d4f45", SAND = "stone #8b816d", FLUTE = "stone #b3a78c", PALE = "stone #a9a294";
    const at = [388041.3, 5819545.4], turn = 5.2;
    // The round steps, then a square base of red granite with bronze pictures.
    k.turned(PALE, 0, 0, [[29.6, -0.5], [29.6, 0.3], [23.6, 0.31], [23.6, 0.65], [22.9, 0.66], [22.9, 1.0], [22.2, 1.01], [22.2, 1.35], [21.7, 1.36], [21.7, 1.7]], 72);
    const base = box(-12.1, 12.1, -12.1, 12.1);
    k.ledge(GRANITE, base, [[0.7, 1.7], [0.7, 2.7], [0.2, 2.9], [0, 3.1], [0, 7.2], [0.4, 7.5], [0.6, 7.7], [0.6, 8.1]]); k.lid(GRANITE, grow(base, 0.6), 8.1);
    sides(base).forEach((f, i) => { k.block(GRANITE, f, -7.2, 7.2, 1.7, 8.1, 0, 1.5); k.block(BRONZE, f, -6, 6, 3.6, 6.9, 1.5, 1.62); for (let j = 0; j < 22; j++) { const u = -5.6 + j * 0.53, t = 1.5 + ((j * 5) % 7) * 0.18; k.block(DARKGREEN, f, u - 0.16, u + 0.16, 3.75, 3.75 + t, 1.6, 1.78); } if (i === 1) k.pane("wood #3a2f28", f, -1, 1, 1.7, 4.4, 1.8); });
    // The round hall of sixteen columns, with a band of pictures in color behind them.
    k.turned(GRANITE, 0, 0, [[8.7, 8.1], [8.7, 8.7], [8.3, 8.75], [8.3, 9.2]], 48); for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * 2 * PI; k.turned(POLISHED, 7.4 * cos(a), 7.4 * sin(a), [[0.62, 9.2], [0.62, 9.45], [0.47, 9.6], [0.41, 14.6]], 12); k.turned(GOLD, 7.4 * cos(a), 7.4 * sin(a), [[0.42, 14.6], [0.62, 15.1], [0.62, 15.3]], 10); }
    k.turned("stone #a98a4e", 0, 0, [[4.6, 9.2], [4.6, 15.3]], 32); for (let i = 0; i < 32; i++) { const a = (i / 32) * 2 * PI; k.turned(["paint #4d5f7a", "paint #8a4a3c", "paint #6d6a4a", "paint #c0ab7c"][(i * 7) % 4], 4.65 * cos(a), 4.65 * sin(a), [[0.3, 10.4], [0.34, 12], [0.14, 13.2]], 5); }
    k.turned(GRANITE, 0, 0, [[4.5, 15.3], [8.0, 15.31], [8.0, 16.3], [8.3, 16.5], [8.7, 17], [8.7, 17.4], [4, 18.3]], 48);
    // The shaft: four drums, each a little thinner, with golden gun barrels between ribs of sandstone.
    k.turned(SAND, 0, 0, [[4.5, 17.9], [4.5, 18.6], [3.9, 19], [3.7, 19.6], [3.2, 20.1]], 40);
    const drums = [[19.8, 27.4, 3.15], [27.4, 35.2, 2.95], [35.2, 42.8, 2.75], [42.8, 49.6, 2.6]];
    drums.forEach(([a, b, r]) => {
      k.turned(SAND, 0, 0, [[r + 0.25, a], [r + 0.25, a + 0.5], [r - 0.1, a + 0.7]], 40); k.turned(FLUTE, 0, 0, [[r - 0.12, a + 0.7], [r - 0.12, b - 0.8]], 40); k.turned(SAND, 0, 0, [[r - 0.12, b - 0.8], [r + 0.22, b - 0.6], [r + 0.22, b]], 40);
      for (let i = 0; i < 20; i++) { const c = (i / 20) * 2 * PI, e = c + PI / 20, p = (q, y, d) => [(r + d) * cos(q), y, -(r + d) * sin(q)]; s.bar(SAND, p(c, a + 0.6, 0), p(c, b - 0.7, 0), 0.38, 0.38); k.turned(GOLD, (r + 0.05) * cos(e), (r + 0.05) * sin(e), [[0.24, a + 0.9], [0.24, a + 1.3], [0.17, a + 1.4], [0.15, a + (b - a) * 0.4], [0.2, a + (b - a) * 0.41], [0.2, a + (b - a) * 0.44]], 6); }
      k.turned(GOLD, 0, 0, [[r + 0.1, a + 0.75], [r + 0.3, a + 0.85], [r + 0.3, a + 1.0], [r + 0.1, a + 1.1]], 40);
    });
    k.turned(SAND, 0, 0, [[2.65, 49.5], [2.8, 50], [3.4, 51.2], [3.5, 51.8]], 32); k.lid(PALE, ngon([0, 0], 3.4, 24), 51.8); k.square(SAND, 0, 0, [[2.4, 51.8], [2.4, 52]]);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, b = ((i + 1) / 24) * 2 * PI, p = (q, y) => [3.35 * cos(q), y, -3.35 * sin(q)]; s.bar("metal #4a4d4c", p(a, 51.8), p(a, 53.2), 0.07); s.bar("metal #4a4d4c", p(a, 53.2), p(b, 53.2), 0.08); s.bar("metal #4a4d4c", p(a, 52.5), p(b, 52.5), 0.05); }
    k.turned(GOLD, 0, 0, [[3.42, 51.85], [3.42, 52.45]], 24);
    k.turned(SAND, 0, 0, [[1.9, 51.8], [1.9, 54], [2.1, 54.2], [2.1, 54.5], [1.6, 54.8]], 20);
    // Victory in gold, looking west down the avenue, with a wreath in her raised hand and a staff in the other.
    k.placed(() => {
      k.turned(GOLD, 0, 0, [[1.05, 0], [1.2, 0.5], [0.9, 2.2], [0.72, 3.5], [0.86, 4.5], [0.72, 5.0], [0.26, 5.3], [0.4, 5.7], [0.4, 6.05], [0.3, 6.35], [0.05, 6.5]], 12);
      k.limb(GOLD, [[0, 0.4, 0.4, 0.5], [0.1, 0.75, 1.6, 0.42], [0, 0.4, 2.8, 0.5]], 7); k.limb(GOLD, [[0.1, -0.9, 0.3, 0.45], [0, -0.7, 1.3, 0.5], [0, -0.3, 2.6, 0.5]], 7);
      k.limb(GOLD, [[0.65, 0, 4.75, 0.26], [1.1, 0.5, 5.4, 0.2], [1.1, 0.9, 6.5, 0.14]], 6); k.limb(GOLD, [[-0.65, 0, 4.75, 0.26], [-1.25, 0.2, 4.2, 0.2], [-1.35, 0.9, 4.1, 0.14]], 6);
      const f = { at: (u, y, d) => [1.1 + u, y, -(0.95 + d)] }; k.hoop(GOLD, f, [0, 7.1], [[0.55, -0.12], [0.55, 0.12], [0.32, 0.12], [0.32, -0.12]], 16);
      s.bar(GOLD, [-1.35, 1.2, -0.95], [-1.35, 8.1, -0.95], 0.13); const g = { at: (u, y, d) => [-1.35 + u, y, -(0.95 + d)] }; k.hoop(GOLD, g, [0, 8.55], [[0.45, -0.08], [0.45, 0.08], [0.28, 0.08], [0.28, -0.08]], 14);
      for (const q of [-1, 1]) k.sheet(GOLD, [[q * 0.3, -0.6, 4.7], [q * 0.9, -1.2, 5.9], [q * 1.7, -1.8, 7.1], [q * 2.5, -2.3, 7.5], [q * 2.5, -2.3, 6.2], [q * 2.1, -2.0, 4.7], [q * 1.4, -1.5, 3.3], [q * 0.7, -0.9, 3.0]]);
    }, { at: [0, 0], up: 54.8, turn: 90 - turn, scale: 1.34 });
    await save(k, "victory-column", "Victory Column", "w718035022", { at, turn }, "Outlines follow OpenStreetMap, and the laser scan gives the height of the base, the hall of columns, the platform and the figure. Windows, reliefs, the golden barrels, Victory's shape and all colors are estimated from photos.");
  },
  // The old bell tower of the Memorial Church, left as a ruin. x runs from west to east. The new church beside it is recent, so it keeps its plain mapped shape.
  async ruin() {
    const k = tools(), { s } = k, PALE = "stone #b3a588", SAND = "stone #a39577", DARK = "stone #6f6557", SOOT = "stone #574f45", RAW = "brick #a28b72", COPPER = "copper #67877a", HOLE = "stone #3f3a34";
    const at = [387003.6, 5818486], turn = -10.1, arched = (f, u, w, y0, y1, deep, back = HOLE) => span(u, w, y0, y1, { arch: true, deep, fill: (h, d) => k.pane(back, f, h.u0, h.u1, h.y0, h.y1, d) });
    /** Round windows in pairs, under a shared arch. */
    const pair = (f, u, w, y0, y1) => { k.hoop(PALE, f, [u, y1 - w / 2], [[w / 2 + 0.35, 0], [w / 2 + 0.35, 0.18], [w / 2, 0.18], [w / 2, 0]], 14, 0, 0.5); k.block(PALE, f, u - w / 2 - 0.4, u + w / 2 + 0.4, y0 - 0.35, y0, 0, 0.25); return arched(f, u, w, y0, y1, 0.5, GLASS); };
    const block = (plan, y1, holes = () => [], m = PALE, y0 = -0.8) => { sides(plan).forEach((f, i) => k.wall(m, f, -f.long / 2, f.long / 2, y0, y1, 0, holes(f, i))); k.lid(DARK, plan, y1); };
    // The hall at the foot of the tower. Its east side is the broken wall where the nave began.
    const foot = box(-8.6, 9.1, -12.4, 14.2);
    block(foot, 20, (f, i) => i === 1 ? [arched(f, 0.4, 7.4, 0.2, 15.6, 3.4), arched(f, -7.6, 2.4, 1, 9.5, 1.6), arched(f, 8.2, 2.4, 1, 9.5, 1.6)] : i === 3 ? [arched(f, 0, 3.4, 0.2, 7.6, 1.6), pair(f, 0, 3.2, 10, 15.6), pair(f, -6.4, 1.3, 9, 12.4), pair(f, 6.4, 1.3, 9, 12.4)] : i === 0 ? [arched(f, 0.4, 3.6, 0.2, 7, 1.4), pair(f, -5.6, 1.3, 5, 8.4), pair(f, 5.6, 1.4, 11, 14.6)] : [pair(f, 6.6, 1.4, 10, 14)]);
    sides(foot).forEach((f, i) => { const L = f.long / 2; k.block(SAND, f, -L, L, -0.8, 1, 0, 0.35); if (i === 1) { k.hoop(RAW, f, [0.4, 11.9], [[4.9, 0], [4.7, 0.5], [3.7, 0.3], [3.7, 0]], 22, 0, 0.5); for (const [u, w, a, b] of [[-11.3, 2, 6, 19], [-5, 1.8, 11, 20.8], [5.3, 1.6, 9, 20.6], [11, 2.6, 4, 17.6]]) { k.block(RAW, f, u - w / 2, u + w / 2, 0, b, 0, 0.7); k.block(RAW, f, u - w / 2 - 0.3, u + w / 2, a, b - 3, 0, 1.0); } } else { k.block(DARK, f, -L, L, 8.0, 8.4, 0, 0.25); k.row(SAND, f, -L, L, 1.2, 0.5, 18.6, 19.3, 0, 0.35); k.block(DARK, f, -L, L, 19.3, 20.1, 0, 0.5); for (const u of [-L + 0.7, L - 0.7, -3.6, 3.6]) k.block(SAND, f, u - 0.6, u + 0.6, 1, 18.8, 0, 0.35); } });
    // The gable of the west front, between two turrets.
    const front = box(-8.4, -5.6, -6.8, 8.4); block(front, 26, (f, i) => (i === 3 ? [-3.4, 0, 3.4].map((u) => pair(f, u, 1.7, 21, u ? 24.6 : 25.6)) : []), PALE, 20); { const f = sides(front)[3]; k.slab(PALE, f, [[-7.6, 26], [7.6, 26], [0, 33]], -2.8, 0); for (const q of [-1, 1]) s.bar(DARK, f.at(q * 7.8, 26, 0.15), f.at(0, 33.2, 0.15), 0.7, 0.5); k.hoop(DARK, f, [0, 28.6], [[1.3, 0], [1.3, 0.2], [0.9, 0.2], [0.9, 0.02]], 16); k.hoop(GLASS, f, [0, 28.6], [[0.9, 0.03], [0.01, 0.03]], 12); }
    const turret = (x, y, spire) => {
      const r = 2.75, c = [x, y]; k.lathe(PALE, c, 8, [[r, 19.5], [r, 26.4], [r + 0.3, 26.7], [r + 0.3, 27.2], [r, 27.3], [r, 35.6]], 0, false); k.lathe(DARK, c, 8, [[r, 35.4], [r + 0.45, 36], [r + 0.45, 36.7], [r, 36.9]], 0);
      sides(ngon(c, r, 8, 0)).forEach((f) => { k.pane(GLASS, f, -0.35, 0.35, 21.5, 25, 0.03); k.pane(HOLE, f, -0.65, 0.65, 29.5, 33.6, 0.03); k.hoop(DARK, f, [0, 33.4], [[1.0, 0.02], [1.0, 0.2], [0.65, 0.2], [0.65, 0.02]], 12, 0, 0.5); for (const u of [-0.95, 0.95]) k.block(DARK, f, u - 0.16, u + 0.16, 28.4, 33.4, 0, 0.2); });
      if (!spire) return; sides(ngon(c, r, 8, 0)).forEach((f) => k.slab(DARK, f, [[-1.1, 36.8], [1.1, 36.8], [0, 38.8]], -0.5, 0.25)); k.lathe(DARK, c, 8, [[r - 0.1, 36.8], [0.22, 46.6]], 0); s.bar(SOOT, [x, 46.4, -y], [x, 48.6, -y], 0.28); s.bar(SOOT, [x - 0.7, 47.7, -y], [x + 0.7, 47.7, -y], 0.28);
    };
    turret(-6.1, -9.5, true); turret(-6.1, 11, false);
    // The round chapel, the round steps, and two low side roofs.
    k.turned(PALE, 1.5, 14.3, [[4.6, -0.8], [4.6, 12.4]], 24); k.turned(DARK, 1.5, 14.3, [[4.6, 12.2], [5.0, 12.7], [5.0, 13.3], [4.7, 13.4], [4.6, 14.6], [0.01, 15.2]], 24); for (let i = 1; i < 6; i++) { const a = (i / 6) * PI, f = { at: (u, y, d) => [1.5 + (4.6 + d) * cos(a) - u * sin(a), y, -(14.3 + (4.6 + d) * sin(a) + u * cos(a))] }; k.pane(HOLE, f, -0.7, 0.7, 6, 10.6, 0.08); k.hoop(DARK, f, [0, 10.5], [[1.0, 0], [1.0, 0.25], [0.7, 0.25], [0.7, 0.05]], 12, 0, 0.5); for (const u of [-1, 1]) k.block(SAND, f, u - 0.15, u + 0.15, 5.4, 10.5, 0, 0.3); k.block(DARK, f, -1.4, 1.4, 4.9, 5.4, -0.2, 0.3); }
    k.turned(SAND, 1.1, -13.6, [[4.7, -0.8], [4.7, 3.0], [4.4, 3.1]], 24);
    k.gabled(DARK, PALE, [-3.4, 6.6, 12.2, 14.2], 20, 27, "y"); block(box(5, 9, 8.4, 14), 20.5, () => [], RAW, 19.5);
    // The great tower: square below, with its corners cut off above the clocks.
    const C = [1.4, 0.8], H = 7.55, eight = (e = 0, cutOff = 3.4) => { const h = H + e, q = h - cutOff; return [[-q, -h], [q, -h], [h, -q], [h, q], [q, h], [-q, h], [-h, q], [-h, -q]].map(([x, y]) => [C[0] + x, C[1] + y]); }, big = (f) => f.long > 6;
    const low = box(C[0] - H, C[0] + H, C[1] - H, C[1] + H); sides(low).forEach((f, i) => { k.wall(i === 1 ? RAW : PALE, f, -H, H, 19.5, 33, 0, i === 1 ? [arched(f, 0, 7, 21, 30.4, 2.6)] : [pair(f, -2.6, 1.3, 24, 28.4), pair(f, 2.6, 1.3, 24, 28.4)]); if (i === 1) k.hoop(PALE, f, [0, 26.9], [[4.4, 0], [4.2, 0.4], [3.5, 0.3], [3.5, 0]], 20, 0, 0.5); for (const u of [-H + 0.7, H - 0.7]) k.block(SAND, f, u - 0.7, u + 0.7, 19.5, 33, 0, 0.3); });
    // Sloping stone shoulders from the square up to eight sides.
    { const e = eight(), P = ([x, y], h) => [x, h, -y]; low.forEach((c, i) => { const a = e[(i * 2 + 7) % 8], b = e[(i * 2) % 8]; s.tri(DARK, P(a, 36.5), P(c, 33), P(b, 36.5)); s.tri(DARK, P(b, 36.5), P(c, 33), P(a, 36.5)); const f = sides(low)[i]; s.tri(PALE, f.at(-H, 33, 0), P(e[(i * 2) % 8], 33), P(e[(i * 2) % 8], 36.5)); s.tri(PALE, P(e[(i * 2 + 1) % 8], 33), f.at(H, 33, 0), P(e[(i * 2 + 1) % 8], 36.5)); }); }
    const tower = eight(), faces = sides(tower);
    for (const f of faces) {
      const L = f.long / 2, wide = big(f), arch = wide ? [-2.55, -0.85, 0.85, 2.55] : [-1.2, 1.2]; k.wall(PALE, f, -L, L, 33, 46.4, 0, arch.map((u) => arched(f, u, 1.05, 43, 45.6, 0.7)));
      if (wide) { k.hoop(GOLD, f, [0, 38.3], [[2.4, 0], [2.4, 0.25], [2.05, 0.25]], 28); k.hoop(SOOT, f, [0, 38.3], [[2.05, 0.2], [1.3, 0.2]], 28); k.hoop(GOLD, f, [0, 38.3], [[1.3, 0.22], [1.15, 0.22]], 24); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; s.bar(GOLD, f.at(1.35 * cos(a), 38.3 + 1.35 * sin(a), 0.26), f.at(1.98 * cos(a), 38.3 + 1.98 * sin(a), 0.26), 0.2, 0.06); } for (const [a, l] of [[2.6, 1.2], [0.55, 1.8]]) s.bar(GOLD, f.at(0, 38.3, 0.32), f.at(l * cos(a), 38.3 + l * sin(a), 0.32), 0.18, 0.06); }
      for (const [y, d] of [[41.6, 0.35], [46.4, 0.45]]) { k.block(DARK, f, -L - d * 0.4, L + d * 0.4, y, y + 0.5, 0, d); k.row(SAND, f, -L, L, 0.9, 0.4, y - 0.5, y, 0, d * 0.7); }
      // The open floor with the bells: a tall arch with a slim column in it, and a gable on top.
      k.wall(DARK, f, -L, L, 46.9, 55, 0, [span(0, wide ? 4.6 : 2.6, 48, 54, { arch: true, rise: wide ? 2.3 : 1.3, deep: 1.0, open: true, side: SOOT })]); for (const u of wide ? [-0.8, 0.8] : [0]) k.turned(SAND, f.at(u, 0, -0.5)[0], -f.at(u, 0, -0.5)[2], [[0.25, 47.6], [0.2, 51.3], [0.34, 51.8]], 8); if (wide) { k.block(DARK, f, -2.3, 2.3, 51.7, 52.2, -0.8, -0.2); k.block(SAND, f, -2.2, 2.2, 47, 48.2, 0, 0.12); }
      k.slab(DARK, f, [[-L - 0.1, 55], [L + 0.1, 55], [0, wide ? 58.6 : 57.4]], -0.7, 0.3); for (const u of [-L, L]) k.turned(SOOT, f.at(u, 0, 0)[0], -f.at(u, 0, 0)[2], [[0.55, 46.9], [0.5, 54.6], [0.8, 55.2], [0.4, 55.9], [0.05, 57.6]], 7);
    }
    k.lid(DARK, tower, 47.2); k.lid(SOOT, tower, 54.9, true); k.lid(COPPER, grow(tower, -0.6), 57);
    // What is left of the steep copper roof: high in the west, and broken off lower and lower toward the east.
    const N = 32, rim = Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * 2 * PI, west = (1 - cos(a)) / 2, jag = [0, 0.9, -0.5, 0.6, -0.9, 0.3, 1.1, -0.2][i % 8], h = min(70.4, max(58.4, 57.6 + 13.4 * west ** 0.75 + jag)); return { a, h }; }), ringAt = (a, h) => { const oct = cos(PI / 8) / cos((((a + PI / 8) % (PI / 4)) + PI / 4) % (PI / 4) - PI / 8), r = (7.7 - (h - 55.5) * 0.19) * oct; return [C[0] + r * cos(a), C[1] + r * sin(a), h]; };
    for (let i = 0; i < N; i++) { const p = rim[i], q = rim[i + 1], h = (p.h + q.h) / 2; k.sheet(COPPER, [ringAt(p.a, 55.5), ringAt(q.a, 55.5), ringAt(q.a, h), ringAt(p.a, h)]); if (i % 2 === 0) { const [a, b] = [ringAt(p.a, 55.5), ringAt(p.a, h)]; s.bar("copper #557468", [a[0], a[2], -a[1]], [b[0], b[2], -b[1]], 0.22); } }
    await save(k, "memorial-church-tower", "Kaiser Wilhelm Memorial Church, Old Tower", "w15218373", { at, turn }, "The outline follows OpenStreetMap. The laser scan gives the height of the walls, the turrets and the broken roof. Windows, clocks, the damage on the east side and colors are estimated from photos.");
  },
  // The Oberbaum Bridge. x runs over the river from southwest to northeast, y from the towers' side to the road. Its middle is only a plain steel arch here.
  async bridge() {
    const k = tools(), { s } = k, BRICK = "brick #a5563f", RED = "brick #b4634a", DARK = "stone #6a625c", GRANITE = "stone #857c73", STEEL = "metal #46504f", TILE = "tile #a65640", PAVE = "stone #8b8780";
    const at = [394494.2, 5817980.3], turn = 50.5, rise = (x) => 0.7 + 2.0 * (1 - (x / 75) ** 2), LOW = -3, both = (work) => { for (const q of [-1, 1]) work(q); };
    /** A box whose long sides get holes at places along the bridge. `u` turns such a place into one on that side. */
    const long = (x0, x1, y0, y1) => { const plan = box(x0, x1, y0, y1), c = (x0 + x1) / 2, f = sides(plan); return { plan, ends: [f[1], f[3]], faces: [[f[0], (x) => x - c], [f[2], (x) => c - x]] }; };
    /** A block that shows from all sides, which a wall seen from behind needs. */
    const solid = (m, f, u0, u1, y0, y1, d0, d1) => s.bar(m, f.at(u0, (y0 + y1) / 2, (d0 + d1) / 2), f.at(u1, (y0 + y1) / 2, (d0 + d1) / 2), d1 - d0, y1 - y0);
    const teeth = (f, y) => { const L = f.long / 2, n = round(f.long / 1.5), step = f.long / n; solid(RED, f, -L, L, y - 0.5, y, -0.45, 0.2); for (let i = 0; i < n; i++) solid(BRICK, f, -L + step * (i + 0.2), -L + step * (i + 0.8), y, y + 0.9, -0.45, 0.12); };
    // The stone bridge below: piers with wide, low arches between them. The middle lies open for the ships.
    const piers = [[-75, -69], [-45, -39], [-20, -10.8], [10.8, 20], [38, 43], [59, 75]], arcs = [[-69, -45], [-39, -20], [20, 38], [43, 59]];
    for (const [a, b] of piers) {
      const m = (a + b) / 2, { plan, faces } = long(a, b, -15.6, 15.6), top = rise(m); sides(plan).forEach((f) => k.wall(DARK, f, -f.long / 2, f.long / 2, LOW, top)); k.lid(PAVE, plan, top - 0.2);
      const foot = grow(plan, 0.7); sides(foot).forEach((f) => k.wall(GRANITE, f, -f.long / 2, f.long / 2, LOW, -0.6)); k.lid(GRANITE, foot, -0.6);
      for (const [f] of faces) k.block(GRANITE, f, -f.long / 2, f.long / 2, top - 0.35, top, 0, 0.3);
    }
    for (const [a, b] of arcs) {
      const m = (a + b) / 2, { plan, faces } = long(a, b, -15.4, 15.4), top = rise(m), crown = top - 0.75;
      faces.forEach(([f, u], i) => { k.wall(BRICK, f, -f.long / 2, f.long / 2, LOW, top, 0, [span(u(m), b - a - 0.3, LOW, crown, { arch: true, rise: crown + 1.6, deep: i ? 30.8 : 0.02, open: true, side: BRICK })]); k.block(GRANITE, f, -f.long / 2, f.long / 2, top - 0.3, top, 0, 0.25); });
      k.lid(PAVE, plan, top - 0.2);
    }
    // The road's parapet, on the side away from the railway.
    for (const [a, b] of [[-75, -39], [-39, -10.8], [10.8, 43], [43, 75]]) { const n = 6; for (let i = 0; i < n; i++) { const x0 = a + ((b - a) * i) / n, x1 = a + ((b - a) * (i + 1)) / n; s.bar(BRICK, [x0, rise(x0) + 0.4, -15.2], [x1, rise(x1) + 0.4, -15.2], 0.5, 0.95); s.bar(GRANITE, [x0, rise(x0) + 0.95, -15.2], [x1, rise(x1) + 0.95, -15.2], 0.7, 0.2); } }
    s.bar(STEEL, [-10.8, 1.9, -15.2], [10.8, 1.9, -15.2], 0.5, 1.6); for (const y of [-7, 4]) s.bar(STEEL, [-10.8, 1.6, -y], [10.8, 1.6, -y], 0.5, 1.3);
    // The walkway under the railway: pointed arches on both sides, and a wall with battlements on top.
    const Y0 = -15.2, Y1 = -7.2, DECK = 6.5, WALL = 7.9;
    for (const [a, b, n] of [[-73, -43, 7], [-38.4, -20, 4], [20, 38, 4], [43, 58.5, 4]]) {
      const { plan, faces, ends } = long(a, b, Y0, Y1), low = min(rise(a), rise(b)) - 0.1, step = (b - a) / n;
      for (const [f, u] of faces) {
        k.wall(BRICK, f, -f.long / 2, f.long / 2, low, WALL, 0, Array.from({ length: n }, (_, i) => span(u(a + step * (i + 0.5)), step * 0.72, low + 0.05, 6.1, { arch: true, rise: step * 0.44, deep: 0.9, open: true, side: RED })));
        for (let i = 0; i < n; i++) k.hoop(DARK, f, [u(a + step * (i + 0.5)), 6.1 - step * 0.44], [[step * 0.36 + 0.35, 0], [step * 0.36 + 0.35, 0.12], [step * 0.36, 0.12], [step * 0.36, 0]], 12, 0, 0.5);
        for (let i = 0; i <= n; i++) k.block(DARK, f, max(-f.long / 2, u(a + step * i) - 0.35), min(f.long / 2, u(a + step * i) + 0.35), low, low + 1.0, 0, 0.15);
        k.row(DARK, f, -f.long / 2, f.long / 2, 0.9, 0.45, 6.7, 7.1, 0, 0.1); teeth(f, WALL);
      }
      for (const f of ends) k.wall(BRICK, f, -f.long / 2, f.long / 2, low, WALL, 0, [span(0, 5.4, low + 0.05, 5.9, { arch: true, rise: 2.6, deep: 0.8, open: true, side: RED })]);
      k.lid("plaster #c9c0ae", plan, 6.2, true); k.lid(DARK, plan, DECK);
      // The inner faces of the two walls above the arches.
      both((q) => { const y = q < 0 ? Y0 + 0.45 : Y1 - 0.45; k.sheet(BRICK, [[a, y, DECK], [b, y, DECK], [b, y, WALL], [a, y, WALL]]); });
    }
    // Gables with a clock over two of the piers.
    for (const x of [-40.7, 40.5]) { const { plan, faces } = long(x - 2.4, x + 2.4, Y0 - 0.5, Y1 + 0.5); sides(plan).forEach((f, i) => k.wall(BRICK, f, -f.long / 2, f.long / 2, rise(x) - 0.1, i % 2 ? 6.5 : 9, 0, i % 2 ? [span(0, 5.4, rise(x), 5.9, { arch: true, rise: 2.6, deep: 0.8, open: true, side: RED })] : [span(0, 2.6, rise(x), 5.8, { arch: true, rise: 1.7, deep: 0.9, open: true, side: RED })])); k.lid(DARK, plan, DECK);
      for (const [f] of faces) { for (const [w, y0, y1] of [[2.4, 9, 10], [1.7, 10, 11], [1.0, 11, 12]]) solid(BRICK, f, -w, w, y0, y1, -0.7, 0); solid(BRICK, f, -2.4, 2.4, 6.5, 9, -0.7, -0.02); for (const [w, y] of [[2.4, 10], [1.7, 11]]) both((q) => solid(RED, f, q * w - 0.2, q * w + 0.2, y, y + 0.9, -0.5, 0.1)); k.hoop("paint #e6e0d0", f, [0, 9.4], [[0.95, 0.06], [0.01, 0.06]], 20); k.hoop(DARK, f, [0, 9.4], [[1.15, 0], [1.15, 0.14], [0.95, 0.14]], 20); k.block(DARK, f, -0.05, 0.05, 9.4, 10.1, 0.06, 0.1); k.block(DARK, f, 0, 0.5, 9.35, 9.45, 0.06, 0.1); } }
    // The gatehouse at the northeast bank, with a turret at each of its outer corners.
    { const { plan, faces, ends } = long(59, 75, Y0 - 0.2, Y1 + 0.2); for (const [f, u] of faces) { k.wall(BRICK, f, -f.long / 2, f.long / 2, 0.4, 9, 0, [62.6, 67, 71.4].map((x) => span(u(x), 2.8, 1.2, 5.6, { arch: true, rise: 1.7, deep: 0.9, open: true, side: RED }))); k.row(DARK, f, -f.long / 2, f.long / 2, 0.9, 0.45, 7.3, 7.8, 0, 0.1); teeth(f, 9); } for (const f of ends) k.wall(BRICK, f, -f.long / 2, f.long / 2, 0.4, 6.5, 0, [span(0, 5.4, 1.2, 5.9, { arch: true, rise: 2.6, deep: 0.8, open: true, side: RED })]); k.lid(DARK, plan, DECK); both((q) => { const y = q < 0 ? Y0 + 0.25 : Y1 - 0.25; k.sheet(BRICK, [[59, y, DECK], [75, y, DECK], [75, y, 9], [59, y, 9]]); }); }
    for (const [x, y] of [[60.2, Y0], [73.8, Y0]]) { k.turned(BRICK, x, y, [[1.5, 0.2], [1.5, 10.6], [1.8, 11.1], [1.8, 11.6], [1.5, 11.7], [1.5, 13.6], [1.75, 13.9]], 8); k.turned(TILE, x, y, [[1.8, 13.9], [0.12, 17.6], [0.01, 18.3]], 8); for (const f of sides(ngon([x, y], 1.5, 8))) k.pane(GLASS, f, -0.25, 0.25, 12, 13.3, 0.03); }
    // The steel arch between the towers, which carries the railway over the ships.
    for (const y of [Y0 + 0.4, Y1 - 0.4]) { s.bar(STEEL, [-20, 6.1, -y], [20, 6.1, -y], 0.5, 0.8); const arc = Array.from({ length: 13 }, (_, i) => { const x = -11 + (22 * i) / 12; return [x, 5.8 - 3.6 * (x / 11) ** 2, -y]; }); for (let i = 0; i < 12; i++) s.bar(STEEL, arc[i], arc[i + 1], 0.4, 0.45); for (const i of [1, 2, 3, 9, 10, 11]) s.bar(STEEL, arc[i], [arc[i][0], 5.9, -y], 0.18); s.bar(STEEL, [-20, 7.7, -y], [20, 7.7, -y], 0.12); for (let x = -20; x <= 20; x += 2) s.bar(STEEL, [x, 6.4, -y], [x, 7.7, -y], 0.1); }
    // The two towers on the piers of the opening.
    for (const [x, y, beast] of [[14.3, -17, 1], [-15.3, -17, -1]]) {
      const c = [x, y]; both((q) => { const b = box(x - 4.7, x + 4.7, q < 0 ? Y0 - 0.1 : Y1 - 1.1, q < 0 ? Y0 + 0.9 : Y1 + 0.1); sides(b).forEach((f, i) => k.wall(BRICK, f, -f.long / 2, f.long / 2, 1.8, 7.9, 0, i % 2 ? [] : [span(0, 3, 2.6, 6, { arch: true, rise: 1.8, deep: 0.99, open: true, side: RED })])); k.lid(DARK, b, 7.9); });
      const stem = ngon(c, 4.5, 8, PI / 8); sides(grow(stem, 1.1)).forEach((f) => k.wall(GRANITE, f, -f.long / 2, f.long / 2, LOW, 0.2)); k.lid(GRANITE, grow(stem, 1.1), 0.2);
      sides(stem).forEach((f, i) => { k.wall(DARK, f, -f.long / 2, f.long / 2, LOW, 12, 0, i % 2 ? [] : [span(0, 1.5, 6.6, 9.6, { arch: true, deep: 0.5, fill: (h, d) => k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, d) })]); k.block(GRANITE, f, -f.long / 2, f.long / 2, 5.2, 5.6, 0, 0.2); });
      // The wide gallery on its brackets, with a row of round windows.
      const wide = ngon(c, 5.5, 8, PI / 8); k.lid(DARK, wide, 14, true); sides(wide).forEach((f) => { const L = f.long / 2; for (const u of [-1.5, -0.5, 0.5, 1.5]) s.bar(BRICK, f.at(u, 11.7, -0.9), f.at(u * 1.05, 14, -0.1), 0.5); k.row(DARK, f, -L, L, 1.0, 0.55, 13.6, 14.2, -0.2, 0.05); k.wall(RED, f, -L, L, 14, 17.6); k.block(BRICK, f, -L, L, 14.2, 14.5, 0, 0.15); k.block(BRICK, f, -L, L, 17.1, 17.6, 0, 0.3); for (const u of [-1.1, 1.1]) { k.hoop(GRANITE, f, [u, 15.8], [[0.62, 0], [0.62, 0.12], [0.42, 0.12], [0.42, 0.03]], 14); k.hoop(GLASS, f, [u, 15.8], [[0.42, 0.03], [0.01, 0.03]], 12); } });
      k.lathe(TILE, c, 8, [[5.95, 17.6], [3.35, 19.2]], PI / 8);
      k.turned(RED, x, y, [[3.3, 18.8], [3.3, 24.4], [3.65, 24.8], [3.65, 25.3]], 20); k.turned(BRICK, x, y, [[3.65, 25.3], [3.3, 25.3], [3.3, 25.0], [0.01, 25.0]], 20);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; k.placed(() => s.box(BRICK, 3.42, 0, 0.5, 1.0, 25.2, 26.2), { at: c, turn: (a * 180) / PI }); }
      for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * PI, f = { at: (u, h, d) => [x + (3.3 + d) * cos(a) - u * sin(a), h, -(y + (3.3 + d) * sin(a) + u * cos(a))] }; k.pane(GLASS, f, -0.42, 0.42, 20.6, 22.8, 0.1); k.hoop(DARK, f, [0, 22.7], [[0.75, 0.02], [0.75, 0.2], [0.42, 0.2], [0.42, 0.1]], 10, 0, 0.5); k.block(DARK, f, -0.75, 0.75, 20.2, 20.6, 0, 0.25); }
      k.turned(TILE, x, y, [[2.95, 25.1], [0.2, 32.6]], 16); k.turned(DARK, x, y, [[0.22, 32.4], [0.35, 32.8], [0.1, 33.1], [0.07, 33.9]], 8);
      // An eagle on one, and a bear on the other, only as small dark shapes.
      if (beast < 0) { k.limb(STEEL, [[x, y, 33.7, 0.1], [x, y, 34.5, 0.3], [x, y, 35.3, 0.12]], 6); both((q) => k.sheet(STEEL, [[x, y, 34.2], [x + q * 1.0, y, 35.5], [x + q * 1.1, y, 34.4], [x + q * 0.6, y, 33.9]])); } else { k.limb(STEEL, [[x - 0.2, y, 33.7, 0.2], [x, y, 34.4, 0.38], [x + 0.1, y, 35, 0.28], [x + 0.35, y, 35.4, 0.22], [x + 0.65, y, 35.35, 0.1]], 6); for (const h of [34.3, 34.8]) k.limb(STEEL, [[x, y, h, 0.14], [x + 0.75, y, h + 0.25, 0.08]], 5); }
    }
    await save(k, "oberbaum-bridge", "Oberbaum Bridge", "w288514442", { at, turn, more: { open: true, replaces: ["w288514445", "w373626464", "w439029208"] } }, "The towers, turrets and piers stand where OpenStreetMap has them. The laser scan gives the heights of the road, the railway and the towers. The arches, windows, brickwork, figures and colors are estimated from photos.");
  },
};

async function save(k, id, name, building, { at, turn, more = {} }, notes) {
  k.turn(turn);
  notes = `Drawn in code by site/scripts/art/berlin.mjs. ${notes}`;
  if (notes.length > 600) throw new Error(`${id}: the notes have ${notes.length} characters`);
  const file = `${folder}/${id}.glb`, [lon, lat] = fromGrid(...at);
  fs.writeFileSync(file, k.save());
  let n = 0, high = 0; for (const p of k.s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
  console.log(`${id}: ${round(n)} triangles, ${k.s.sets.size} colors, ${high.toFixed(1)} m tall`);
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, name, building, at: [lat, lon], by: "trxphxle", credit: `OpenStreetMap contributors, and ${SURFACE.name}`, source: SURFACE.url, license: "ODbL-1.0", ...more, notes }, console.log);
}

for (const [name, work] of Object.entries(draw)) if (!only || only === name) await work();

// Some shops write a phone number or an email address into their opening hours on the map. Those stay out, and so do the hours they stand in.
const STREET = `${PLACE}/street.json`, CONTACT = /[\w.-]+@[\w-]+\.\w|(?:\+|\b0)\d[\d /-]{5,}\d/;
if (!only && !process.env.DRAW_ONLY) { const street = fs.readFileSync(STREET, "utf8"), clean = street.split("\n").map((l) => l.replace(/,"hours":"((?:[^"\\]|\\.)*)"/, (all, hours) => (CONTACT.test(hours) ? "" : all))).join("\n"); if (clean !== street) fs.writeFileSync(STREET, clean); }
