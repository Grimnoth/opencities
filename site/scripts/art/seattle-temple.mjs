// The Seattle Washington Temple in Bellevue: white cast-stone panels between tall slots of glass, sheaves of thin ribs that open at the top, and a cross-shaped tower that rises in three steps to a slender mast.
// Plan, roofs, tower steps and mast come from the public 2021 laser scan of King County. The rhythm of the panels, the ribs, the canopy and the entrance follow photos on Wikimedia Commons:
//   "SeattleTempleFront" by Rjgalindo (public domain), "Seattle Mormon Temple 01" and "02" by Joe Mabel (CC BY-SA 3.0), "Seattle Temple in Bellevue" by Kpsudeep (CC BY-SA 4.0),
//   "Temple of The Church of Jesus Christ of Latter-Day Saints - Bellevue" by Outdoorchronicle (CC BY-SA 4.0) and "Seattle Temple" by Antipus (CC BY-SA 2.0).
// The back, the curved wall, its inscription and the rear part of the south side follow photos by evanderswar on Mapillary (CC BY-SA 4.0), linked in SOURCES.md.
// The north side, the rest of the south side and the long faces of the two wings are plain, with their outline and height from the scan.
//   node site/scripts/art/seattle-temple.mjs OUT.glb
import { kit, rect } from "./temple-kit.mjs";
import { bold, levelOf } from "./seattle-temple-level.mjs";
import { outward, text } from "./south-jordan-parts.mjs";

const [out] = process.argv.slice(2), { PI, abs, cos, hypot, max, min, sign, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/seattle-temple.mjs OUT.glb");
const k = outward(kit()), WALL = "paint #e6e2d8", RIB = "paint #dcd7cb", TRIM = "paint #efece4", CAP = "metal #a9aaa8", JOINT = "paint #cfcabe", SHADE = "paint #a09b8d", DARK = "glass #2d2825", BRONZE = "metal #4b3e35", PANE = "glass #8d8a80", SOFFIT = "paint #d6d0c3", ROOF = "dull #c9c5bb", TILE = "dull #d8d4ca", GEAR = "metal #b9bab7";
// Heights are the scan's own, so 4 is the paving at the doors. They are moved to the map's ground at the very end.
const DOOR = 4, LOW = -4, YC = 0.2;
const num = (v, z) => (typeof v === "function" ? v(z) : v);

// The windows behind the slots of the back, measured in the photos.
const REAR = [[13.35, 15.8], [17.9, 20.2]];

// ---- Panels of stone in front of one long sheet of glass ----

/** A panel from `L` to `R` along a wall, in front of the glass. Both may be functions of the height. `zs` are the heights where it bends. */
function slab(w, L, R, zs, { front = 0, deep = 0.62, m = WALL, both = false, top = true } = {}) {
  const p = w.p, b = front - deep;
  for (let i = 0; i + 1 < zs.length; i++) {
    const [z, q] = [zs[i], zs[i + 1]], [l0, l1, r0, r1] = [num(L, z), num(L, q), num(R, z), num(R, q)];
    if (r0 - l0 < 1e-3 && r1 - l1 < 1e-3) continue;
    k.quad(m, p(l0, z, front), p(r0, z, front), p(r1, q, front), p(l1, q, front));
    k.quad(m, p(l0, z, b), p(l0, z, front), p(l1, q, front), p(l1, q, b)); k.quad(m, p(r0, z, front), p(r0, z, b), p(r1, q, b), p(r1, q, front));
    if (both) k.quad(m, p(r0, z, b), p(l0, z, b), p(l1, q, b), p(r1, q, b));
  }
  const z = zs.at(-1), [l, r] = [num(L, z), num(R, z)]; if (top && r - l > 0.01) k.quad(TRIM, p(l, z, front), p(r, z, front), p(r, z, b), p(l, z, b));
}
/** The line of light metal along the top of a wall. */
const cap = (w, u0, u1, z, front = 0) => w.block(CAP, u0, u1, z - 0.02, z + 0.09, front + 0.05, { back: front - 0.7 });
/** A sheaf of ribs: straight and close below, and opening to both sides at the top. */
function sheaf(w, u0, u1, z0, z1, { ribs = 6, deep = 0.3, open = 0.88, rows = 14, from = 0.3 } = {}) {
  const c = (u0 + u1) / 2, h = (u1 - u0) / 2, n = ribs * 2, zs = Array.from({ length: rows + 1 }, (_, i) => { const t = i / rows; return z0 + (z1 - z0) * (t < 0.3 ? t * (from / 0.3) : from + (1 - from) * ((t - 0.3) / 0.7)); });
  const spot = (i, z) => {
    const s = -1 + (2 * i) / n, t = max(0, (z - z0) / (z1 - z0) - from) / (1 - from), e = t ** 2.1 * open, a = abs(s), up = a ? sign(s) * a ** 0.5 : 0, x = s * (1 - e) + up * e;
    // The middle opens into one deep fold near the top.
    const valley = i % 2 ? 1 : i === 0 || i === n ? 0 : 0.12 + (a < 0.01 ? t * 0.95 : 0);
    return w.p(c + x * h, z, -0.04 - deep * valley * (0.75 + 0.35 * (1 - a)));
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) k.quad(i % 2 ? WALL : RIB, spot(i, zs[j]), spot(i + 1, zs[j]), spot(i + 1, zs[j + 1]), spot(i, zs[j + 1]));
  for (const [i, u] of [[0, u0], [n, u1]]) { const P = [w.p(u, z0, -0.62), w.p(u, z0, -0.04), w.p(u, z1, -0.04), w.p(u, z1, -0.62)]; k.quad(WALL, ...(i ? P.reverse() : P)); }
  for (let i = 0; i < n; i++) k.quad(TRIM, spot(i, z1), spot(i + 1, z1), w.p(c + ((i + 1) / n - 0.5) * 2 * h, z1, -0.62), w.p(c + (i / n - 0.5) * 2 * h, z1, -0.62));
}
/** Two slots of glass with a bar of stone between them, which grows at the top until the slots end in points. */
function slots(w, u0, u1, z0, z1, { thin = 0.17, horn = 4.4, tip = 0.35 } = {}) {
  const c = (u0 + u1) / 2, h = (u1 - u0) / 2, from = z1 - horn, half = (z) => thin + (h - thin) * min(1, max(0, (z - from) / (horn - tip))) ** 1.9, zs = [z0, from, ...[0.25, 0.42, 0.56, 0.68, 0.78, 0.87, 0.94, 1].map((t) => from + (horn - tip) * t), z1];
  slab(w, (z) => c - half(z), (z) => c + half(z), zs, { front: -0.03 });
}
/** A folded surface between straight or bending lines. `lines` are places along the wall, or functions of the height, from one edge to the other. Each fold rises from one line to the next and steps back there, with a thin shadow line at the step. `down` turns that around. */
function folds(w, lines, zs, { deep = 0.13, near = 0.03, down = false, line = 0.045, m = [WALL, RIB] } = {}) {
  const p = w.p;
  for (let i = 0; i + 1 < zs.length; i++) for (let j = 0; j + 1 < lines.length; j++) {
    const [z, q] = [zs[i], zs[i + 1]], [a0, a1, b0, b1] = [num(lines[j], z), num(lines[j], q), num(lines[j + 1], z), num(lines[j + 1], q)], [da, db] = down ? [-near, -deep] : [-deep, -near];
    if (b0 - a0 > 1e-3 || b1 - a1 > 1e-3) k.quad(m[j % m.length], p(a0, z, da), p(b0, z, db), p(b1, q, db), p(a1, q, da));
    // The step between two folds.
    if (down) k.quad(RIB, p(a0, z, -deep), p(a0, z, -near), p(a1, q, -near), p(a1, q, -deep)); else k.quad(RIB, p(b0, z, -near), p(b0, z, -deep), p(b1, q, -deep), p(b1, q, -near));
    if (b0 - a0 > 2 * line && b1 - a1 > 2 * line) { const o = 0.012; if (down) k.quad(SHADE, p(a0, z, -near + o), p(a0 + line, z, -near + o), p(a1 + line, q, -near + o), p(a1, q, -near + o)); else k.quad(SHADE, p(b0 - line, z, -near + o), p(b0, z, -near + o), p(b1, q, -near + o), p(b1 - line, q, -near + o)); }
  }
}
/** The ribs of the back: a plain strip at each edge, broad faces, and a thin bundle in the middle whose lines leave it one after another and bend out to the edges near the top. */
function leaf(w, u0, u1, z0, z1, { fan = true } = {}) {
  const c = (u0 + u1) / 2, h = (u1 - u0) / 2, G = h - 0.3, ease = (z, a, b, from, to) => { const t = min(1, max(0, (z - a) / (b - a))); return from + (to - from) * t ** 1.5; };
  const out = fan ? [(z) => ease(z, 14.8, 18.3, 0.46, G), (z) => ease(z, 17.9, 21.9, 0.28, G), (z) => ease(z, 21.4, z1, 0.12, G * 0.85)] : [0.46, 0.28, 0.12], zs = fan ? [z0, 14.8, 15.6, 16.4, 17.2, 17.9, 18.6, 19.4, 20.2, 21, 21.5, 22.2, 23, 23.8, 24.6, z1] : [z0, z1];
  slab(w, u0, u0 + 0.3, [z0, z1]); slab(w, u1 - 0.3, u1, [z0, z1]);
  folds(w, [c - G, ...out.map((f) => (z) => c - num(f, z)), c], zs); folds(w, [c, ...out.slice().reverse().map((f) => (z) => c + num(f, z)), c + G], zs, { down: true });
}
/** The ribs beside the two thin slots on the south side: an edge, one broad face, and two narrow folds next to the glass. */
const reeds = (w, u0, u1, z0, z1, down) => { const l = u1 - u0, f = [0, 0.1, 0.66, 0.83, 1]; folds(w, down ? f.map((t) => u1 - t * l).reverse() : f.map((t) => u0 + t * l), [z0, z1], { down, deep: 0.2 }); };
/** One wall from its parts, left to right as seen from outside: ["b", w] a plain wall, ["p", w] a panel, ["s", w] a pair of slots, ["t", w] a pair that stays straight, ["f", w] a sheaf, ["l", w] the ribs of the back, ["h", w] and ["i", w] the ribs left and right of a pair of slots, ["g", w] open glass. */
function front(a, b, z0, z1, parts, { bands = [], joints = [], capped = true, horn, rows, fan = true } = {}) {
  const w = k.wall(WALL, a, b, z0, z1), q = w.long / parts.reduce((t, p) => t + p[1], 0); let u = 0;
  for (const [kind, wide] of parts) {
    const v = u + wide * q;
    if (kind === "b") slab(w, u, v, [z0, z1]); else if (kind === "l") leaf(w, u, v, z0, z1, { fan }); else if (kind === "h" || kind === "i") reeds(w, u, v, z0, z1, kind === "i"); else if (kind === "t") { panes(w, u, v, z0, z1, bands); const c = (u + v) / 2; slab(w, c - 0.175, c + 0.175, [z0, z1], { front: -0.03 }); }
    else if (kind === "p") { slab(w, u, v, [z0, z1]); for (const z of joints) w.block(JOINT, u + 0.02, v - 0.02, z - 0.02, z + 0.02, 0.012); const many = Math.floor((v - u) / 3.2); for (let i = 1; i <= many; i++) { const x = u + ((v - u) * i) / (many + 1); w.block(JOINT, x - 0.018, x + 0.018, z0, z1 - 0.3, 0.012); } }
    else if (kind === "f") sheaf(w, u, v, z0, z1, { ribs: 7, rows });
    else { panes(w, u, v, z0, z1, bands); if (kind === "s") slots(w, u, v, z0, z1, { horn: horn ?? min(4.4, (z1 - z0) * 0.3) }); }
    u = v;
  }
  if (capped) cap(w, 0, w.long, z1);
  return w;
}
/** What stands behind the stone: dark bronze glass, and between it the curtained windows of each floor. */
function panes(w, u, v, z0, z1, bands, back = -0.6) {
  const pane = bands === REAR ? "glass #64625c" : PANE;
  let z = z0; const l = back ? 0.6 : 0, strip = (m, a, b) => k.quad(m, w.p(max(0, u - l), a, back), w.p(min(w.long, v + l), a, back), w.p(min(w.long, v + l), b, back), w.p(max(0, u - l), b, back));
  for (const [a, b] of bands) { if (a > z) strip(DARK, z, a); strip(pane, a, b); const c = (u + v) / 2, h = (v - u) * 0.3; k.quad("lamp #a09a8a", w.p(c - h, a + 0.12, back + 0.03), w.p(c + h, a + 0.12, back + 0.03), w.p(c + h, b - 0.12, back + 0.03), w.p(c - h, b - 0.12, back + 0.03)); for (const y of [a, b]) w.block(BRONZE, u, v, y - 0.05, y + 0.05, back + 0.07, { back }); z = b; }
  strip(DARK, z, z1); for (let y = z + 2; y < z1 - 1; y += 2) w.block(BRONZE, u, v, y - 0.03, y + 0.03, back + 0.05, { back });
}

// ---- The upper hall ----

const FOOT = 8.1, TOP = 25.3, FLOORS = [[11.6, 14.0], [16.6, 19.0]], JOINTS = [12.4, 16.7, 21], N = 14.7, S = -14.3, W = -16, E = 34.6;
const hall = { bands: FLOORS, joints: JOINTS }, rear = { bands: REAR, joints: [13.1, 17.65, 21.25] };
{
  const half = [["p", 1.9], ["s", 1.3], ["f", 3.2], ["s", 1.3], ["p", 1.6]];
  front([W, YC + 13], [W, YC + 4.15], FOOT, TOP, half, hall); front([W, YC - 4.15], [W, YC - 13], FOOT, TOP, half.slice().reverse(), hall);
  const bay = [["s", 1.26], ["l", 3.02], ["s", 1.26]];
  front([E, YC - 13], [E, YC + 13], FOOT, TOP, [["p", 1.58], ...bay, ["p", 3.26], ...bay, ["p", 3.26], ...bay, ["p", 1.58]], rear);
  // The south side is plain up to the wing. Behind it come one band of ribs with two thin slots, and a long panel to the corner.
  front([W + 0.8, S], [E - 0.8, S], FOOT, TOP, [["b", 35.4], ["p", 2.7], ["h", 1.35], ["s", 1.36], ["i", 1.35], ["p", 6.84]], rear); front([E - 0.8, N], [W + 0.8, N], FOOT, TOP, [["b", 1]]);
  // The corners: a tall slot of glass between the fronts and the sides, which end in a plain edge.
  for (const [x, d] of [[W, 1], [E, -1]]) for (const [y, e] of [[N, -1], [S, 1]]) {
    const y0 = YC + (e < 0 ? 13 : -13), xg = x + d * 1.45, [a, b] = [[xg, y], [xg, y0]], w = k.wall(DARK, ...((d > 0) === (e < 0) ? [a, b] : [b, a]), FOOT, TOP);
    panes(w, 0, w.long, FOOT, TOP - 0.05, d > 0 ? FLOORS : REAR, 0); k.box(WALL, x + d * 1.13, y + e * 0.31, 0.66, 0.62, FOOT, TOP); k.box(WALL, x + d * 0.72, y0 - e * -0.05, 1.44, 0.1, FOOT, TOP); k.box(CAP, x + d * 1.1, y + e * 0.85, 0.8, 1.75, TOP - 0.3, TOP + 0.06);
  }
}
const deck = (m, x0, x1, y0, y1, z) => k.quad(m, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
deck(ROOF, W + 0.5, E - 0.5, S + 0.4, N - 0.4, 24.75);
// The inner side of the walls around the roof.
for (const [a, b] of [[[E - 0.62, S + 0.62], [W + 0.62, S + 0.62]], [[W + 0.62, N - 0.62], [E - 0.62, N - 0.62]], [[E - 0.62, N - 0.62], [E - 0.62, S + 0.62]], [[W + 0.62, S + 0.62], [W + 0.62, YC - 4]], [[W + 0.62, YC + 4], [W + 0.62, N - 0.62]]]) k.quad(WALL, [...a, 24.7], [...b, 24.7], [...b, TOP], [...a, TOP]);

// ---- The two side wings, four meters deep, and what stands on the roof ----

for (const s of [1, -1]) {
  const y1 = s > 0 ? 19 : -18.5, wall = s > 0 ? N : S, T = 21.7, BACK = 20.1;
  // The long faces are plain, and so is the rear end of the northern one.
  front(...(s > 0 ? [[BACK, y1], [0.1, y1]] : [[0.1, y1], [BACK - 0.9, y1]]), FOOT, T, [["b", 1]]); if (s > 0) front([BACK, wall], [BACK, y1], FOOT, T, [["b", 1]]);
  for (const [x, d] of s > 0 ? [[-0.9, -1]] : [[-0.9, -1], [BACK, 1]]) { const a = [x, y1 - s * 0.62], b = [x, wall], end = [["g", 0.85], ["p", 1.75], ["g", 0.95]], left = (d < 0) === (s > 0); front(...(left ? [a, b] : [b, a]), FOOT, T, left ? end : end.slice().reverse(), { bands: d < 0 ? FLOORS : REAR }); }
  deck(ROOF, -0.5, BACK - 0.4, min(y1 - s * 0.5, wall), max(y1 - s * 0.5, wall), 21.3);
}
k.box(WALL, 10, YC, 6, 6.8, 24.7, 27.65); k.box(CAP, 10, YC, 6.2, 7, 27.65, 27.78); k.box(BRONZE, 6.97, YC - 1, 0.08, 1, 24.8, 26.9);
for (const [x, y, w, d, h] of [[6, 9.5, 3, 3.6, 0.65], [8.5, -8.3, 6, 3.4, 0.95], [17, 0.4, 1.6, 1.4, 0.7], [-5, -4.4, 2.2, 1.4, 0.9], [25.5, -7.8, 1.6, 1.8, 1.2], [14, 11, 1.4, 1, 0.6], [28, 6, 1.2, 1.2, 0.5]]) { k.box(GEAR, x, y, w, d, 24.7, 24.75 + h); k.box("metal #9fa19f", x, y, w * 0.86, d * 0.86, 24.75 + h, 24.83 + h); }
for (const [x, y] of [[0, 7], [21, 9], [30, -3], [-8, 10], [3, -11], [19, -11.5], [31, 11], [-7, -9]]) k.lathe(GEAR, x, y, [[0.14, 24.7], [0.14, 25.2], [0.28, 25.25], [0.28, 25.36], [0.04, 25.44]], 10);

// ---- The ground floor ----

const PX0 = -25.2, PX1 = 35, PN = 22.9, PS = -22.1, LIP = 8.6, ES = -20.8, EN = 20.95;
{
  const ground = { bands: [], joints: [], horn: 1.3, rows: 6 }, group = [["s", 1.3], ["f", 3.2], ["s", 1.3]];
  front([PX0, 20.6], [PX0, YC + 4.7], LOW, LIP, [["p", 7.1], ...group, ["p", 2.4]], ground); front([PX0, YC - 4.7], [PX0, -20], LOW, LIP, [["p", 2.4], ...group, ["p", 7.1]], ground);
  // The back: plain walls, and next to the curved wall two slots and ribs that end on a plain base. A low white wall stands before them.
  for (const s of [1, -1]) {
    const far = s > 0 ? EN : ES, a = YC + s * 11.65, b = YC + s * 7.28, SILL = 4.1, go = (y, q, z0, z1, parts, o) => front(...(s > 0 ? [[PX1, q], [PX1, y]] : [[PX1, y], [PX1, q]]), z0, z1, s > 0 ? parts.slice().reverse() : parts, o);
    go(far, a, LOW, LIP, [["b", 1]]); go(a, b, LOW, SILL, [["b", 1]], { capped: false }); go(a, b, SILL, LIP, [["t", 1.26], ["l", 3.11]], { fan: false });
    k.box(WALL, PX1 + 1.35, YC + s * 9.42, 2.7, 1.74, LOW, SILL - 0.06); k.box(TRIM, PX1 + 1.37, YC + s * 9.43, 2.74, 1.8, SILL - 0.1, SILL); k.box(WALL, PX1 - 0.4, b, 0.8, 0.12, LOW, LIP);
  }
  k.box(WALL, PX1 - 0.95, YC, 0.4, 14.6, LOW, LIP);
  front([PX0 + 1.5, PS], [PX1 - 1.5, PS], LOW, LIP, [["b", 1]]); front([PX1 - 1.5, PN], [PX0 + 1.5, PN], LOW, LIP, [["b", 1]]);
  for (const [x, d] of [[PX0, 1], [PX1, -1]]) for (const [y, e] of [[PN, -1], [PS, 1]]) {
    const y0 = d > 0 ? (e < 0 ? 20.6 : -20) : e < 0 ? EN : ES, xg = x + d * 2, [a, b] = [[xg, y], [xg, y0]], w = k.wall(DARK, ...((d > 0) === (e < 0) ? [a, b] : [b, a]), LOW, LIP);
    panes(w, 0, w.long, LOW, LIP - 0.05, [], 0); k.box(WALL, x + d * 1.8, y + e * 0.31, 0.62, 0.62, LOW, LIP); k.box(WALL, x + d * 1, y0, 2, 0.12, LOW, LIP); k.box(CAP, x + d * 1.4, y + e * 1.1, 1.8, 2.2, LIP - 0.3, LIP + 0.05);
  }
  // Its roof, with rows of paving along the edge.
  for (const [a, b, c, d] of [[PX0 + 0.5, W + 1.6, PS + 0.4, PN - 0.4], [W + 1.6, PX1 - 0.4, N - 0.5, PN - 0.4], [W + 1.6, PX1 - 0.4, PS + 0.4, S + 0.5]]) deck(ROOF, a, b, c, d, 8.12);
  deck(TILE, -23.8, -18, -20, 20.8, 8.15); deck(TILE, -18, 33.4, 19.6, 21, 8.15); deck(TILE, -18, 33.4, -20.4, -19.2, 8.15);
  for (const y of [-8.1, YC, 8.5]) k.box(TRIM, -20.6, y, 0.5, y === YC ? 9 : 5.8, 8.1, 8.5);
}

// ---- The curved wall at the back, with its inscription ----

{
  // Its middle touches the hall's foot, and its two ends stand 2.3 m farther out.
  const R = 17.3, half = 8.6, MID = 35.06, H = LIP + 0.03, at = (y, o = 0) => { const a = Math.asin(y / R); return [MID + R - (R - o) * cos(a), YC + (R - o) * sin(a)]; }, n = 24, ys = Array.from({ length: n + 1 }, (_, i) => -half + (2 * half * i) / n);
  for (let i = 0; i < n; i++) {
    const [y, q] = [ys[i], ys[i + 1]], [a, b, c, d] = [at(y), at(q), at(q, -0.38), at(y, -0.38)];
    k.quad(WALL, [...a, LOW], [...b, LOW], [...b, H], [...a, H]); k.quad(WALL, [...c, LOW], [...d, LOW], [...d, H], [...c, H]);
    const [e, f, g, h] = [at(y, 0.06), at(q, 0.06), at(q, -0.42), at(y, -0.42)]; k.quad(CAP, [...e, H + 0.08], [...f, H + 0.08], [...g, H + 0.08], [...h, H + 0.08]); k.quad(CAP, [...e, H - 0.04], [...f, H - 0.04], [...f, H + 0.08], [...e, H + 0.08]); k.quad(CAP, [...g, H - 0.04], [...h, H - 0.04], [...h, H + 0.08], [...g, H + 0.08]);
    // The narrow roof between it and the hall.
    if (abs((y + q) / 2) < 7.28) { const [g0, h0] = [c, d]; k.quad(ROOF, [E - 0.5, h0[1], 8.42], [h0[0] + 0.05, h0[1], 8.42], [g0[0] + 0.05, g0[1], 8.42], [E - 0.5, g0[1], 8.42]); }
  }
  for (const s of [-1, 1]) for (const [m, z0, z1, o, i] of [[WALL, LOW, H, 0, -0.38], [CAP, H - 0.04, H + 0.08, 0.06, -0.42]]) { const [a, b] = [at(s * half, o), at(s * half, i)], P = [[...b, z0], [...a, z0], [...a, z1], [...b, z1]]; k.quad(m, ...(s < 0 ? P : P.reverse())); }
  const put = (z) => (u, v) => { const a = u / (R - 0.03); return [MID + R - (R - 0.03) * cos(a), YC + (R - 0.03) * sin(a), z + v]; };
  // Each line has the width that it has in the photos.
  for (const [words, high, z, wide] of [["THE HOUSE OF THE LORD   HOLINESS TO THE LORD", 0.44, 7.5, 16.2], ["THE CHURCH OF JESUS CHRIST OF LATTER-DAY SAINTS", 0.25, 7.1, 9], ["SEATTLE TEMPLE", 0.31, 6.62, 4.5]]) {
    const long = (gap) => text({ tri() {} }, "", words, high, (u, v) => [u, v, 0], { gap }), l0 = long(0), gap = (wide - l0) / (long(1) - l0); bold(k, "gold #a98f55", words, high, put(z), { gap });
  }
}

// ---- The tower: a cross of tall panels whose inner edges bend toward each other like the halves of an arch ----

const C = [-12.5, YC];
/** Four arms, each of two panels that face each other. `reach` is how far an arm goes from the middle, `half` half its width, `foot` how wide a panel is below the arch. */
function cross(low, high, reach, half, foot, bend, { thick = 0.5, beads = true, tall = 0 } = {}) {
  for (let q = 0; q < 4; q++) {
    const d = [[-1, 0], [0, 1], [1, 0], [0, -1]][q], n = [-d[1], d[0]], up = high + (q % 2 ? 0 : tall);
    for (const s of [-1, 1]) {
      // From the tip of the arm to the inner corner, with the outer face away from the arm's middle.
      const tip = [C[0] + d[0] * reach + n[0] * s * half, C[1] + d[1] * reach + n[1] * s * half], inn = [C[0] + d[0] * (half - thick) + n[0] * s * half, C[1] + d[1] * (half - thick) + n[1] * s * half], long = reach - half + thick, first = s < 0;
      const w = k.wall(WALL, ...(first ? [tip, inn] : [inn, tip]), low, up), edge = (z) => foot + (long - foot) * min(1, max(0, (z - bend) / (high - 1.5 - bend))) ** 2.1, zs = [low, bend, ...[0.2, 0.36, 0.5, 0.62, 0.72, 0.81, 0.89, 0.95, 1].map((t) => bend + (high - 1.5 - bend) * t), up];
      slab(w, first ? 0 : (z) => long - edge(z), first ? edge : long, zs, { deep: thick, both: true });
      if (beads) for (let z = low + 0.4; z < up - 0.3; z += 0.36) for (const o of [0, -thick]) { const u = first ? 0.12 : long - 0.12; w.block(TRIM, u - 0.07, u + 0.07, z, z + 0.16, o + (o ? -0.0 : 0.05), { back: o - (o ? 0.05 : 0) }); }
      w.block(CAP, first ? 0 : 0, long, up, up + 0.07, 0.04, { back: -thick - 0.04 });
    }
  }
}
// First step: it stands before the hall and rises just above its roof. Glass fills the corners between its arms.
{
  const low = FOOT, high = 28.05, reach = 3.95, half = 2.0, in1 = half - 0.8;
  cross(low, high, reach, half, 0.95, 15.5, { thick: 0.78, tall: 0.85 });
  const back = k.wall(DARK, [W + 1.9, YC + 4.15], [W + 1.9, YC - 4.15], low, 25.2); for (const [a, b] of [[0, 2.3], [6, 8.3]]) panes(back, a, b, low, 25.2, FLOORS, 0);
  for (const s of [1, -1]) k.box(WALL, W + 0.95, YC + s * 4.2, 1.9, 0.1, low, TOP);
  // Between the two western panels: bars of stone, and before the colored glass a lattice of bronze that weaves like reeds.
  const g = k.wall(DARK, [C[0] - 3.05, YC + in1], [C[0] - 3.05, YC - in1], low, 27), wide = g.long, tone = ["glass #57332b", "glass #5f4632", "glass #35435a", "glass #3a4c56", "glass #665840", "glass #746648"];
  for (let i = 0; i < 24; i++) { const z = low + (i * (27 - low)) / 24, z1 = low + ((i + 1) * (27 - low)) / 24; for (let j = 0; j < 3; j++) k.quad(tone[min(5, max(0, Math.floor((i / 24) * 6 + ((i * 7 + j * 5) % 3) - 1)))], g.p((j * wide) / 3, z, 0), g.p(((j + 1) * wide) / 3, z, 0), g.p(((j + 1) * wide) / 3, z1, 0), g.p((j * wide) / 3, z1, 0)); }
  for (const u of [wide / 3, (2 * wide) / 3]) g.block(WALL, u - 0.22, u + 0.22, low, 27.2, 0.75, { back: 0 });
  for (let j = 0; j < 3; j++) { const c = (wide * (j + 0.5)) / 3, a = wide / 6 - 0.24; for (const s of [-1, 1]) for (const f of [1, 0.45]) for (let i = 0; i < 30; i++) { const o = (t) => g.p(c + s * f * a * cos((t * PI) / 5), low + 0.2 + (t * (26.6 - low)) / 30, 0.12); k.bar(BRONZE, o(i), o(i + 1), 0.045); } }
  g.block(WALL, 0, wide, 27, high, 0.4, { back: -0.1 });
  // The other three arms are closed above the roof, and a lid lies over the cross.
  for (const [x, y, w, d] of [[C[0] + 3.3, YC, 0.3, 2 * in1], [C[0], YC + 3.3, 2 * in1, 0.3], [C[0], YC - 3.3, 2 * in1, 0.3]]) k.box(DARK, x, y, w, d, low, high - 0.6);
  k.box(DARK, C[0], C[1], 2 * half - 0.5, 2 * half - 0.5, low, high - 0.7);
  for (const r of [rect(...C, 2 * reach - 1.2, 2 * in1), rect(...C, 2 * in1, 2 * reach - 1.2)]) k.prism(TRIM, r, high - 0.75, high - 0.45, { base: true });
}
// Second step: open to the sky, around a slender core of ribs.
cross(27.4, 39.05, 2.05, 0.95, 0.4, 30.2, { thick: 0.42 });
const star = (r, q, x = C[0], y = C[1], n = 8) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * 2 * PI; return [x + (i % 2 ? q : r) * cos(a), y + (i % 2 ? q : r) * sin(a)]; });
k.skin(RIB, [[star(0.62, 0.42), 27.3], [star(0.6, 0.4), 38.4]]); k.box(TRIM, ...C, 1.9, 1.9, 38.3, 38.7);
// Third step, close around the mast.
cross(38.5, 45.95, 0.98, 0.42, 0.22, 40.2, { thick: 0.2, beads: false }); k.skin(WALL, [[star(0.46, 0.32), 38.5], [star(0.44, 0.3), 45.6]]);
// The mast: eight ribs that taper to a small plain cap.
k.skin("paint #d3d0c8", [[star(0.4, 0.26), 45.5], [star(0.27, 0.18), 53.4]]);
k.lathe("metal #c2bfb6", ...C, [[0.27, 53.3], [0.38, 53.42], [0.38, 53.6], [0.26, 53.7], [0.2, 53.86], [0.02, 53.92]], 20);

// ---- The entrance. Its canopy is drawn with the grounds, so people can walk under it ----

{
  // The recess with its bronze doors, between two plain piers.
  k.box("dull #b9b2a4", -23.7, YC, 3.2, 9.4, DOOR - 0.3, DOOR + 0.03); k.box(SOFFIT, -23.7, YC, 3.2, 9.4, 6.9, 7.1); k.box(WALL, PX0 + 0.3, YC, 0.6, 9.4, 7, LIP); k.box(CAP, PX0 + 0.3, YC, 0.75, 9.4, LIP, LIP + 0.09);
  for (const s of [1, -1]) k.box(WALL, -23.7, YC + s * 4.72, 3.2, 0.12, LOW, 7.1);
  const d = k.wall(DARK, [-22.2, YC + 4.7], [-22.2, YC - 4.7], DOOR, 7); panes(d, 0, d.long, DOOR, 7, [], 0); for (let i = 0; i <= 8; i++) { const u = (d.long * i) / 8; d.block(BRONZE, u - 0.06, u + 0.06, DOOR, 6.95, 0.12, { back: 0 }); if (i < 8) { d.block(BRONZE, u, u + d.long / 8, 6.2, 6.3, 0.12, { back: 0 }); d.block("gold #b59a5e", u + (i % 2 ? 0.16 : d.long / 8 - 0.2), u + (i % 2 ? 0.2 : d.long / 8 - 0.16), DOOR + 0.8, DOOR + 1.8, 0.2, { back: 0.05 }); } }
  d.block("lamp #e8cf9f", 1.2, d.long - 1.2, 6.4, 6.6, 0.03, { back: 0 });
}

const up = levelOf() - DOOR; for (const list of k.s.sets.values()) for (let i = 1; i < list.length; i += 3) list[i] += up;
k.save(out);
