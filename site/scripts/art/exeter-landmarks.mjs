// Draws Exeter's best-known old buildings: node site/scripts/art/exeter-landmarks.mjs places/gb/exeter, with names at the end to do only those.
// Plans are from OpenStreetMap, and heights from the Environment Agency's laser scan. Fronts follow openly licensed photos on Geograph and the texts of the National Heritage List, at likely sizes.
import { M, lathe, mullions, pinnacle, tracery } from "./college-kit.mjs";
import { hood, rose } from "./church-kit.mjs";
import { around, bays, box, mix, moved, side } from "./london-kit.mjs";
import { BRICK, TRAP, run } from "./exeter.mjs";

const { PI, cos, sin } = Math, WHITE = "paint #e6e2d6", BLACK = "paint #2a2623";
const wall = (d, m, f, y0, y1, holes = [], u0 = 0, u1 = f.long) => d.k.wall(m, f, u0, u1, y0, y1, 0, holes);
/** Walls all around a plan and nothing else. */
const shell = (d, m, plan, y0, y1, skip = []) => around(plan).forEach((f, i) => { if (!skip.includes(i)) d.k.pane(m, f, 0, f.long, y0, y1, 0); });

// ---------- The Custom House of 1681 ----------
function customHouse(d) {
  const { k } = d, S = "stone #ddd6c4", E = 6.3, plan = [[-10.8, -4.5], [11, -4.4], [11.1, 4.4], [-10.8, 9]], [front, east, back, west] = around(plan), joint = 15.4;
  // Five arches that were once open, with a window or a door in each, and five windows over them.
  const five = bays(0.7, joint - 0.5, 5), low = five.map((u, i) => ({ u0: u - 1.05, u1: u + 1.05, y0: i === 2 ? 0 : 0.35, y1: 2.95, deep: 0.3, arch: true, fill: i === 2 ? (h, e) => { k.pane("paint #2d5f8f", front, h.u0, h.u1, h.y0, h.y1, e); k.pane(S, front, u - 0.05, u + 0.05, 0, 2, e + 0.05); } : d.sash(front, 4, 4) }));
  const up = five.map((u) => ({ u0: u - 0.72, u1: u + 0.72, y0: 3.75, y1: 5.55, deep: 0.1, fill: d.sash(front, 4, 4) })), side2 = [joint + 1.9, joint + 4.7].flatMap((u) => [[1, 2.7], [3.75, 5.45]].map(([y0, y1]) => ({ u0: u - 0.7, u1: u + 0.7, y0, y1, deep: 0.1, fill: d.sash(front, 4, 4) })));
  wall(d, BRICK, front, -1.5, E, [...low, ...up, ...side2]); for (const h of low) d.dress(front, h, 0, { frame: 0.3, m: S, sill: false, key: 0.2, out: 0.2 }); for (const h of [...up, ...side2]) d.dress(front, h, 0, { frame: 0.17, m: S });
  for (const u of [0, joint - 0.05]) for (let i = 0; i < 14; i++) { const l = i % 2 ? 0.62 : 0.38; k.block(S, front, u ? u - l : 0, u ? u : l, 0.05 + i * 0.42, 0.42 + i * 0.42, 0, 0.09); }
  for (const f of [east, back, west]) { const at = f === west ? [] : bays(0.8, f.long - 0.8, f === back ? 6 : 2), h = at.flatMap((u) => [[1, 2.7], [3.75, 5.45]].map(([y0, y1]) => ({ u0: u - 0.6, u1: u + 0.6, y0, y1, deep: 0.1, fill: d.sash(f, 3, 4) }))); wall(d, BRICK, f, -1.5, E, h); for (const q of h) d.dress(f, q, 0, { frame: 0.15, m: S }); }
  for (const f of [front, east, back, west]) { d.cornice(f, 0, f.long, E + 0.35, { out: 0.55, h: 0.5, m: S, teeth: 0.55, ends: [1, 1] }); d.band(f, 0, f.long, -1.5, 0.3, 0.06, "stone #8a5848"); }
  const mid = five[2]; d.pediment(front, mid, 3.5, E + 0.3, 1.5, -1.6, 0.35, { m: S, trim: S, thick: 0.3, out: 0.3 });
  k.slab("paint #b88a3c", front, Array.from({ length: 10 }, (_, i) => [mid + 0.42 * cos((i / 10) * 2 * PI), E + 0.95 + 0.42 * sin((i / 10) * 2 * PI)]), 0.35, 0.42); for (const g of [-1, 1]) k.slab("paint #b88a3c", front, [[mid + g * 0.45 - 0.15, E + 0.5], [mid + g * 0.45 + 0.15, E + 0.5], [mid + g * 0.5, E + 1.3]], 0.35, 0.42);
  // The long roof along the quay and the ones that run back from it.
  d.ridged(M.slate, -11.2, 11.5, -4.9, 2.7, E + 0.3, 9, { hip: 3.4, cap: "slate #6d7075" });
  for (const [u, w] of [[-8.3, 2.5], [-2.9, 2.6], [2.5, 2.6], [8, 3]]) { const v = 9 - ((u + 10.8) / 21.9) * 4.6 + 0.3; for (const g of [-1, 1]) d.roof(M.slate, [u + g * w, 0, E + 0.3], [u + g * w, v, E + 0.3], [u, v - w, 8.9], [u, -0.6, 8.9]); d.roof(M.slate, [u - w, v, E + 0.3], [u + w, v, E + 0.3], [u, v - w, 8.9]); }
  const rf = moved(front, 0); d.dormer(rf, joint + 2.4, 2, E + 0.7, E + 2.1, -0.7, -2.6, { m: M.slate, wall: WHITE, cols: 4, rows: 2, top: "tri", rise: 0.7, trim: WHITE });
  d.chimney(4.6, -1, 1.6, 0.8, 7.6, 10.6, { m: BRICK, pots: 2, cap: BRICK }); d.pole(-3.6, -1.4, 8.6, 14.4);
  // Two old cannon stand in front of it.
  for (const u of [3.4, 9.6]) { const [x, y] = front.plan(u, 2.6); d.limb("metal #26282a", [x - 1.1, y, 0.75], [x + 1.1, y, 0.95], 0.26, 0.17, 10); for (const e of [-0.7, 0.4]) d.box("metal #26282a", x + e - 0.2, x + e + 0.2, y - 0.4, y + 0.4, 0, 0.6); }
}

// ---------- The Guildhall and its porch over the High Street ----------
function guildhall(d) {
  const { k } = d, S = "stone #ddd5c2", TRIM = "stone #e7e0d0", G = "stone #a8a39a", x0 = 10.6, x1 = 14.3, v0 = -4.9, v1 = 5, front = side([x1, v0], [x1, v1]), L = front.long, posts = [0.42, 3.35, 6.55, L - 0.42];
  // Granite columns carry round arches. The room above rests on heavy brackets.
  const floor = 4.55, bearers = [front, side([x0, v0], [x1, v0]), side([x1, v1], [x0, v1])];
  for (const f of bearers) {
    const p = f === front ? posts : f === bearers[1] ? [0.2, f.long - 0.42] : [0.42, f.long - 0.2];
    const holes = p.slice(1).map((b, i) => { const a = p[i], r = (b - a) / 2 - 0.42; return { u0: (a + b) / 2 - r, u1: (a + b) / 2 + r, y0: 2.35, y1: 2.35 + r + 0.35, deep: 0.55, arch: true, rise: r, open: true }; });
    wall(d, S, f, 2.35, floor, holes); for (const h of holes) k.hoop(TRIM, f, [(h.u0 + h.u1) / 2, h.y1 - h.rise], [[h.rise + 0.22, 0], [h.rise + 0.2, 0.1], [h.rise, 0.1]], 12, 0, 0.5);
    const back = moved(f, -0.55); k.pane(S, { ...back, at: (u, y, e = 0) => back.at(f.long - u, y, -e) }, 0, f.long, 3.6, floor, 0);
    d.cornice(f, 0, f.long, floor + 0.15, { out: 0.35, h: 0.45, m: TRIM, teeth: 0.4, ends: [1, 1] });
    for (const u of p) for (const [y, o, w] of [[3.55, 0.2, 0.5], [4.05, 0.32, 0.56], [4.7, 0.45, 0.6], [5.15, 0.32, 0.54]]) k.block(TRIM, f, Math.max(0, u - w), Math.min(f.long, u + w), y, y + 0.44, 0, o);
    // Upper room: wide windows with stone bars between pairs of small columns.
    const win = p.slice(1).map((b, i) => ({ u0: p[i] + 0.72, u1: b - 0.72, y0: 5.7, y1: 8.2, deep: 0.25 })).filter((h) => h.u1 - h.u0 > 0.6); for (const h of win) h.fill = mullions(d, f, { lights: h.u1 - h.u0 > 1.4 ? 3 : 2, transom: 0.55, m: TRIM, arched: false });
    wall(d, S, f, floor, 8.7, win); for (const u of p) for (const e of [-0.28, 0.28]) if (u + e > 0.1 && u + e < f.long - 0.1) d.column(f, u + e, 0.2, 5.6, 8.35, 0.15, { cap: "leaf", m: TRIM, trim: TRIM, n: 8 });
    d.cornice(f, 0, f.long, 9, { out: 0.45, h: 0.6, m: TRIM, teeth: 0.35, ends: [1, 1] }); d.balustrade(f, 0, f.long, 9, 9.95, { m: TRIM, every: 3.2, gap: 0.3 });
  }
  for (const [u, v] of [...posts.map((u) => front.plan(u, -0.42)), [x0 + 0.3, v0 + 0.42], [x0 + 0.3, v1 - 0.42]]) k.turned(G, u, v, [[0.48, -0.8], [0.48, 0.35], [0.36, 0.45], [0.33, 2.05], [0.42, 2.15], [0.46, 2.35], [0.46, 2.4]], 12);
  k.lid(S, box(x0, x1, v0, v1), 3.62, true); k.lid(M.lead, box(x0, x1, v0, v1), 9.05);
  // The front of the hall behind the porch, and the hall with its long slate roof.
  const h = side([x0, v0], [x0, v1]), m = h.long / 2, door = { u0: m - 1.1, u1: m + 1.1, y0: 0, y1: 3.1, deep: 0.4, arch: true, rise: 1.5, fill: (q, e) => { k.pane(M.door, h, q.u0, q.u1, q.y0, q.y1, e); for (let i = 1; i < 6; i++) k.pane("wood #3a2a20", h, q.u0 + i * 0.36, q.u0 + i * 0.36 + 0.05, 0, 2.6, e + 0.04); } };
  wall(d, S, h, -1.5, 3.7, [door]); hood(d, h, m, door.y1, 1.1, 1.5, TRIM); k.pane(S, h, 0, h.long, 8.9, 10.4, 0);
  d.ridged(M.slate, 2.6, x0 + 0.05, -4.6, 4.8, 10.3, 13, { wall: WHITE }); k.slab(TRIM, h, [[0.2, 10.4], [h.long - 0.2, 10.4], [m, 13.2]], -0.2, 0.06); k.slab(WHITE, h, [[1.3, 10.65], [h.long - 1.3, 10.65], [m, 12.7]], 0, 0.1);
  shell(d, TRAP.wall, box(2.6, x0, -4.8, 4.9), -1.5, 10.4, [1]); shell(d, TRAP.wall, box(-14.7, 2.6, -4.8, 5.2), -1.5, 8, [1]); d.ridged(M.slate, -14.7, 2.7, -4.8, 5.2, 8, 11.6, { wall: TRAP.wall, cap: M.lead });
  k.turned(M.lead, -6, 0.2, [[0.7, 11.2], [0.7, 12.4], [0.85, 12.5], [0.1, 13.6]], 8); d.pole(12.6, 3.6, 9, 16);
}

// ---------- The museum on Queen Street ----------
function museum(d) {
  const { k } = d, W = "stone #7d5a4c", T = "stone #c3ac8a", RS = "stone #a45f47", front = side([-30.4, 17.1], [-29, -25.7]), L = front.long, bay = L / 17, E = 10.2, ring = [[-29, -25.7], [-9, -25.5], [-9, -22.7], [8.4, -22.8], [8.2, -29.3], [14.4, -28.2], [14.4, -12.3], [19, -8.2], [18.8, 17.9], [18.8, 27], [-12.4, 27], [-12, 18], [-30.4, 17.1]];
  // Two floors of pointed windows in striped arches, 17 bays long. The second and fourth parts stand back a little.
  const groups = [[0, 4, 0.5], [4, 7, 0], [7, 10, 0.7], [10, 13, 0], [13, 17, 0.5]];
  const striped = (f, h, r) => { const n = 9, c = (h.u0 + h.u1) / 2, foot = h.y1 - h.rise; for (let i = 0; i < n; i++) { const a = (i / n) * PI, b = ((i + 1) / n) * PI, q = (t, g) => [c - (r + g) * cos(t), foot + (h.rise + g) * sin(t)]; k.slab(i % 2 ? RS : T, f, [q(a, 0), q(b, 0), q(b, 0.42), q(a, 0.42)].reverse(), 0, 0.1); } };
  for (const [a, b, out] of groups) {
    const f = moved(front, out), u0 = a * bay, u1 = b * bay, mid = a === 7, list = bays(u0, u1, b - a), holes = [];
    for (const u of list) {
      if (mid) holes.push({ u0: u - 1.05, u1: u + 1.05, y0: 0, y1: 4.3, deep: 1.1, arch: true, rise: 1.5, fill: (h, e) => k.pane(M.door, f, h.u0, h.u1, h.y0, h.y1, e) });
      else { const h = { u0: u - 0.85, u1: u + 0.85, y0: 1.3, y1: 4.4, deep: 0.4, arch: true, rise: 1.25 }; h.fill = tracery(d, f, { lights: 2, m: T, wheel: true }); holes.push(h); }
      const h = { u0: u - 0.82, u1: u + 0.82, y0: 5.7, y1: 9.1, deep: 0.4, arch: true, rise: 1.3 }; h.fill = tracery(d, f, { lights: 2, m: T, wheel: true }); holes.push(h);
    }
    wall(d, W, f, -1.5, E, holes, u0, u1); for (const h of holes) striped(f, h, (h.u1 - h.u0) / 2);
    for (const [y, t] of [[0.6, 0.25], [4.95, 0.3], [5.4, 0.2]]) d.band(f, u0, u1, y, y + t, 0.16, T, [0, 0]);
    for (const y of [1.6, 2.4, 6, 6.8, 7.6]) d.courses(RS, f, u0, u1, y, y + 0.3, { pitch: 9, out: 0.03, joint: 0, holes });
    for (const u of [...list.map((q) => q - bay / 2), u1]) for (const y of [0, 5.6]) { const [x, n] = f.plan(Math.min(u1 - 0.12, Math.max(u0 + 0.12, u)), 0.16); k.turned("stone #a35a48", x, n, [[0.14, y + 0.8], [0.1, y + 0.95], [0.1, y + 2.4], [0.18, y + 2.65]], 7); }
    // Parapet with openings, and small stone spires.
    d.band(f, u0, u1, E - 0.35, E, 0.35, T, [0, 0]); k.row(T, f, u0, u1, 0.55, 0.24, E - 0.75, E - 0.35, 0, 0.24); d.curb(T, f, u0, u1, E, E + 0.25, -0.3, 0); d.curb(T, f, u0, u1, E + 0.95, E + 1.15, -0.34, 0.05); const n = Math.round((u1 - u0) / 0.6); for (let i = 0; i <= n; i++) { const u = mix(u0 + 0.05, u1 - 0.25, i / n); d.curb(T, f, u, u + 0.2, E + 0.25, E + 0.95, -0.25, -0.03); }
    if (out) for (const [u, g] of [[u0, 1], [u1, -1]]) { k.pane(W, side(front.plan(g > 0 ? u0 : u1, g > 0 ? 0 : out), front.plan(g > 0 ? u0 : u1, g > 0 ? out : 0)), 0, out, -1.5, E, 0); pinnacle(d, f.plan(u + g * 0.35, -0.2), 0.42, E + 0.2, 3.8, T, Math.atan2(front.t[1], front.t[0])); }
    if (mid) { const c = (u0 + u1) / 2, r = (u1 - u0) / 2; k.slab(W, f, [[u0, E], [u1, E], [c, E + 5.2]], -0.7, 0.02); rose(d, moved(f, 0.03), c, E + 1.75, 1.15, { trim: T }, 8); for (const g of [-1, 1]) { const q = (u, z) => { const [x, y, z2] = f.at(u, z, -0.3); return [x, -z2, y]; }; d.bar(T, q(c + g * r, E + 0.1), q(c, E + 5.3), 0.75, 0.25); } pinnacle(d, f.plan(c, -0.3), 0.25, E + 4.8, 1.8, T); for (const y of [0.6, 1.4, 2.6, 3.2]) k.slab(RS, f, [[c - r * (1 - y / 5.2) + 0.2, E + y], [c - 1.35, E + y], [c - 1.35, E + y + 0.25], [c - r * (1 - y / 5.2) + 0.35, E + y + 0.25]].map((p) => (p[0] > c - 1.3 ? [c - 1.35, p[1]] : p)), 0, 0.05); }
  }
  // The rest of the long block behind it, with plainer walls.
  around(ring).forEach((f, i) => { if (i === ring.length - 1) return; const n = Math.max(1, Math.round(f.long / 4.2)), holes = f.long < 5 ? [] : bays(0.6, f.long - 0.6, n).flatMap((u) => [[1.4, 4.2], [5.7, 8.7]].map(([y0, y1]) => { const h = { u0: u - 0.8, u1: u + 0.8, y0, y1, deep: 0.3, arch: true, rise: 1.1 }; h.fill = tracery(d, f, { lights: 2, m: T, wheel: false }); return h; })); wall(d, i < 5 ? W : BRICK, f, -1.5, E, holes); d.band(f, 0, f.long, E - 0.3, E, 0.2, T, [0, 0]); d.curb(T, f, 0, f.long, E, E + 0.5, -0.3, 0); });
  k.lid(M.lead, ring, E - 0.02); shell(d, BRICK, box(14.4, 21.7, -27.6, -12.3), -1.5, 7.2, [3]); d.roof(M.slate, [21.7, -27.6, 7.2], [21.7, -12.3, 7.2], [14.4, -12.3, 9.4], [14.4, -27.6, 9.4]);
  const hipped = (u0, u1, v0, v1, z, along, glass) => d.ridged(glass ? "slate #737f88" : M.slate, u0, u1, v0, v1, E, z, { along, hip: 2.6, cap: M.lead });
  hipped(-28.6, -9.5, -24, -15.2, 13.6, "u"); hipped(-28.8, -9.8, 9, 16.4, 13.4, "u"); hipped(-28.6, -24.6, -12, 8, 12.4, "v"); hipped(-8.5, 7, 8.6, 17, 13.9, "u", 1); hipped(2, 7.4, -7.6, 6.6, 14.2, "v", 1); hipped(-6, 6.6, -18.6, -11, 14.3, "u", 1); hipped(-14.6, -10.6, -8, 8, 12.3, "v");
}

// ---------- The gatehouse of Rougemont Castle ----------
function gatehouse(d) {
  const { k } = d, S = TRAP.wall, RED2 = "stone #8d5543", T = "stone #b3a386", X = 3.4, IN = 1.35, V0 = -6, V1 = 6, H = 13.4;
  // Two deep buttresses joined by a high arch. The old gate behind it was walled up long ago, and people go around it.
  const f = side([-X, V0], [X, V0]), r = X - IN, inner = moved(f, -2.6);
  wall(d, S, f, -2, H, [{ u0: IN, u1: 2 * X - IN, y0: -2, y1: 10.7, deep: 2.6, arch: true, rise: r, open: true }]);
  k.hoop(T, f, [X, 10.7 - r], [[r + 0.6, 0], [r + 0.6, 0.06], [r, 0.06], [r, -0.35]], 16, 0, 0.5); for (let i = 0; i < 15; i += 2) { const a = [i, i + 1].map((j) => (j / 15) * PI); k.slab(RED2, f, [[X + r * cos(a[0]), 10.7 - r + r * sin(a[0])], [X + (r + 0.6) * cos(a[0]), 10.7 - r + (r + 0.6) * sin(a[0])], [X + (r + 0.6) * cos(a[1]), 10.7 - r + (r + 0.6) * sin(a[1])], [X + r * cos(a[1]), 10.7 - r + r * sin(a[1])]], 0.05, 0.08); }
  wall(d, RED2, inner, -2, H, [], IN - 0.2, 2 * X - IN + 0.2); k.hoop(T, inner, [X, 4.6], [[1.75, 0], [1.75, 0.3], [1.3, 0.3], [1.3, 0]], 14, 0, 0.5); for (const g of [-1, 1]) { k.block(T, inner, X + g * 1.52 - 0.22, X + g * 1.52 + 0.22, 1.9, 4.6, 0, 0.3); k.block("stone #1f1a18", inner, X + g * 0.42 - 0.12, X + g * 0.42 + 0.12, 3.5, 4.7, 0, 0.02);
    // The two windows with pointed heads are older in style than the castle.
    k.slab("stone #1f1a18", inner, [[X + g * 0.62 - 0.36, 8.7], [X + g * 0.62 + 0.36, 8.7], [X + g * 0.62 + 0.36, 9.7], [X + g * 0.62, 10.3], [X + g * 0.62 - 0.36, 9.7]], 0, 0.02); k.slab(T, inner, [[X + g * 0.62 - 0.6, 9.65], [X + g * 0.62 - 0.4, 9.65], [X + g * 0.62, 10.3], [X + g * 0.62 + 0.4, 9.65], [X + g * 0.62 + 0.6, 9.65], [X + g * 0.62, 10.65]], 0, 0.12); } k.block(T, inner, X - 0.12, X + 0.12, 8.6, 9.7, 0, 0.14); k.block(T, inner, X - 1.2, X + 1.2, 8.45, 8.7, 0, 0.18);
  // The tower behind them has lost its roof and its floors.
  const [a, b] = [side([X, V0], [X, V1]), side([-X, V1], [-X, V0])]; for (const q of [a, b]) { wall(d, S, q, -2, 12); d.band(q, 0, q.long, 5.9, 6.1, 0.08, T); }
  const rear = side([X, V1], [-X, V1]); wall(d, S, rear, 0, 11.4, [{ u0: X - 1.6, u1: X + 1.6, y0: 3.5, y1: 8.2, deep: 1, arch: true, rise: 1.6, fill: (h, e) => k.pane("stone #4a3932", rear, h.u0, h.u1, h.y0, h.y1, e) }]);
  const t = 1.1; for (const q of [side([X - t, V1 - t], [X - t, V0 + 2.6 + 0.4]), side([-X + t, V0 + 3], [-X + t, V1 - t]), side([-X + t, V1 - t], [X - t, V1 - t])]) k.pane(RED2, q, 0, q.long, 4, 12, 0); k.lid("grass #6a7a4c", box(-X + t, X - t, V0 + 3, V1 - t), 4.6);
  k.lid(T, box(-X, X, V0, V0 + 3), H); k.lid(S, box(X - t, X, V0 + 3, V1), 12); k.lid(S, box(-X, -X + t, V0 + 3, V1), 12); k.lid(S, box(-X, X, V1 - t, V1), 11.4); k.pane(RED2, side([X - t, V0 + 3], [-X + t, V0 + 3]), 0, 2 * X - 2 * t, 4.6, H, 0);
  for (const [u0, u1, h] of [[0, 1.5, 1], [2.1, 3.4, 0.5], [4.1, 6.8, 1.3]]) d.curb(S, f, u0, u1, H, H + h, -0.9, 0); for (const u of [1, 4.6, 8]) d.curb(S, a, u, u + 1.6, 12, 12.7, -0.8, 0); for (const u of [2, 5.4, 9]) d.curb(S, b, u, u + 1.5, 12, 12.6, -0.8, 0);
}

// ---------- The old law courts in the castle ----------
function courts(d) {
  const { k } = d, S = "stone #aaa08c", T = "stone #bfb6a2", E = 10.2, [U0, U1, V0, V1] = [-20.6, 12.8, -2.3, 18.4], plan = box(U0, U1, V0, V1), [f, east, back, west] = around(plan), L = f.long, m = L / 2, G = "stone #978d79";
  const mid = [m - 7.4, m + 7.4], five = bays(mid[0], mid[1], 5), out = moved(f, 0.5), wings = [...bays(0.6, mid[0], 3), ...bays(mid[1], L - 0.6, 3)];
  const arch = five.map((u) => ({ u0: u - 0.95, u1: u + 0.95, y0: 0, y1: 3.7, deep: 0.9, arch: true, fill: (h, e) => { k.pane(M.glass, out, h.u0, h.u1, h.y0, h.y1, e); k.pane(M.white, out, u - 0.04, u + 0.04, 0, 3.6, e + 0.04); } }));
  const high = (q, list, w = 1.15) => list.map((u) => ({ u0: u - w / 2, u1: u + w / 2, y0: 5.5, y1: 8.2, deep: 0.25, fill: d.sash(q, 3, 6) })), low = (q, list) => list.map((u) => ({ u0: u - 0.58, u1: u + 0.58, y0: 1.2, y1: 3.5, deep: 0.25, fill: d.sash(q, 3, 4) }));
  const h1 = [...arch, ...high(out, five)], h2 = [...low(f, wings), ...high(f, wings)]; wall(d, S, out, -1.5, E, h1, ...mid); wall(d, S, f, -1.5, E, h2, 0, mid[0]); wall(d, S, f, -1.5, E, h2, mid[1], L); d.courses(G, out, ...mid, 0.2, 4.4, { pitch: 0.52, out: 0.07, holes: arch }); for (const h of high(out, five)) d.dress(out, h, 0, { hood: "flat", m: T }); for (const h of h2) d.dress(f, h, 0, { m: T });
  for (const [q, a, b] of [[out, ...mid], [f, 0, mid[0]], [f, mid[1], L]]) { d.band(q, a, b, 4.5, 4.85, 0.18, T, [0, 0]); d.cornice(q, a, b, E + 0.25, { out: 0.6, h: 0.7, m: T, teeth: 0.5 }); if (q === f) d.curb(T, q, a, b, E + 0.25, E + 1, -0.4, 0); } for (const g of [0, 1]) k.pane(S, g ? side(f.plan(mid[1], 0.5), f.plan(mid[1], 0)) : side(f.plan(mid[0], 0), f.plan(mid[0], 0.5)), 0, 0.5, -1.5, E, 0);
  d.pediment(out, m, 7.1, E + 0.25, 2.6, -3, 0.1, { m: S, trim: T, thick: 0.45, out: 0.4, teeth: 0.5 });
  for (const q of [east, back, west]) { const list = bays(1, q.long - 1, Math.round(q.long / 4)), h = [...low(q, list), ...high(q, list)]; wall(d, S, q, -1.5, E, h); d.cornice(q, 0, q.long, E + 0.25, { out: 0.4, h: 0.5, m: T }); d.curb(T, q, 0, q.long, E + 0.25, E + 0.9, -0.4, 0); }
  k.lid(M.lead, plan, E); for (const u of [-14.6, -3.8, 7.6]) d.ridged(M.slate, u - 4.3, u + 4.3, V0 + 2.6, V1 - 0.8, E + 0.1, 12.8, { along: "v", hip: 3, cap: M.lead }); d.ridged(M.slate, U0 + 1, U1 - 1, V0 + 0.7, V0 + 7, E + 0.1, 12.6, { hip: 3, cap: M.lead });
  // A lower wing on the left, and the later block on the right side of the yard.
  const w1 = box(-31, U0, -2.2, 3); around(w1).forEach((q, i) => { if (i === 1) return; const list = bays(0.6, q.long - 0.6, Math.max(1, Math.round(q.long / 3.4))), h = [...low(q, list), ...high(q, list).map((o) => ({ ...o, y0: 5.2, y1: 7.6 }))]; wall(d, S, q, -1.5, 9.2, h); d.cornice(q, 0, q.long, 9.4, { out: 0.3, h: 0.4, m: T }); }); d.ridged(M.slate, -31, U0, -2.2, 3, 9.4, 10.9, { hip: 2 }); shell(d, S, box(-31, -26.2, 3, 12), -1.5, 7.6); d.ridged(M.slate, -31, -26.2, 3, 12, 7.6, 9.6, { along: "v", hip: 2 });
  const w2 = box(12.8, 23.6, -25, -1.4); around(w2).forEach((q, i) => { if (i === 2) return; const list = bays(1, q.long - 1, Math.round(q.long / 3.4)), h = [...low(q, list), ...high(q, list)]; wall(d, S, q, -1.5, E, h); for (const o of h) d.dress(q, o, 0, { m: T }); d.band(q, 0, q.long, 4.5, 4.8, 0.14, T, [1, 1]); d.cornice(q, 0, q.long, E + 0.25, { out: 0.45, h: 0.55, m: T, ends: [1, 1] }); }); d.ridged(M.slate, 12.5, 23.9, -25.3, 0.5, E + 0.25, 13.5, { along: "v", hip: 4, cap: M.lead });
  shell(d, S, box(10.3, 12.8, -18.6, -12.6), -1.5, E); d.ridged(M.slate, 10.3, 16, -18.6, -12.6, E, 12, { wall: S });
}

// ---------- Mol's Coffee House ----------
function mols(d) {
  const { k } = d, plan = [[-4.8, 2], [-2.6, -3.5], [5.4, -1.3], [3.6, 2.4]], [f, south, , north] = around(plan), L = f.long, m = L / 2, PANES = "glass #47525a", E = 10.4;
  for (const q of [south, around(plan)[2], north]) k.pane(WHITE, q, 0, q.long, -1.5, E, 0);
  k.pane(WHITE, f, 0, L, -1.5, E, 0);
  /** A bay of small panes in black timber that stands out from the wall. */
  const oriel = (u, w, y0, y1, out, cols, rows) => {
    const a = [u - w / 2, 0], b = [u - w / 2 + out * 0.7, out], c = [u + w / 2 - out * 0.7, out], e = [u + w / 2, 0], p = [a, b, c, e].map(([s, o]) => f.plan(s, o)), n = [2, cols, 2];
    for (let i = 0; i < 3; i++) { const s = side(p[i], p[i + 1]); k.pane(PANES, s, 0, s.long, y0, y1, 0); for (let j = 0; j <= n[i]; j++) k.block(BLACK, s, mix(0, s.long - 0.09, j / n[i]), mix(0, s.long - 0.09, j / n[i]) + 0.09, y0, y1, 0, 0.05); for (let j = 0; j <= rows; j++) k.block(BLACK, s, 0, s.long, mix(y0, y1 - 0.07, j / rows), mix(y0, y1 - 0.07, j / rows) + 0.07, 0, 0.04); k.pane(BLACK, s, 0, s.long, y0 - 0.5, y0, 0.02); k.pane(BLACK, s, 0, s.long, y1, y1 + 0.25, 0.08); }
    for (const y of [y0 - 0.5, y1 + 0.25]) { const q = [...p]; d.k.lid(BLACK, q, y, y < y0); }
  };
  // Shop windows, a band of glass across the first floor, two bays above it, and a white curled gable with a balcony.
  for (const [u, w] of [[m - 1.65, 2.1], [m + 1.65, 2.1]]) { k.block(M.glass, f, u - w / 2, u + w / 2, 0.7, 2.6, 0, 0.06); k.row(M.white, f, u - w / 2, u + w / 2, 0.52, 0.06, 0.7, 2.6, 0.02, 0.1); k.block(BLACK, f, u - w / 2 - 0.1, u + w / 2 + 0.1, 0, 0.7, 0, 0.12); } k.block(M.door, f, m - 0.45, m + 0.45, 0, 2.5, 0, 0.05); k.block(BLACK, f, 0, L, 2.7, 3.15, 0, 0.35);
  k.block(PANES, f, 0.2, L - 0.2, 3.9, 5.5, 0, 0.05); for (const y of [3.85, 4.4, 4.95, 5.5]) k.block(BLACK, f, 0.1, L - 0.1, y, y + 0.09, 0, 0.1); k.row(BLACK, f, 0.2, L - 0.2, 0.42, 0.07, 3.9, 5.5, 0, 0.09);
  for (const u of [m - 1.6, m + 1.6]) { oriel(u, 2.4, 3.9, 5.5, 0.6, 4, 3); oriel(u, 2.2, 6.7, 8.2, 0.55, 4, 3); } k.block("paint #a8513c", f, m - 0.4, m + 0.4, 6.9, 8, 0, 0.08); d.ball(...f.plan(m, 0.12), 7.2, 0.18, M.gold, 6);
  k.block(BLACK, f, 0, L, 8.75, 8.95, 0, 0.7); for (const y of [9.75]) k.block(BLACK, f, 0.05, L - 0.05, y, y + 0.07, 0.6, 0.67); k.row(BLACK, f, 0.05, L - 0.05, 0.22, 0.04, 8.95, 9.78, 0.61, 0.65); k.block(M.glass, f, m - 1.1, m + 1.1, 9, 10.6, 0, 0.06); k.row(M.white, f, m - 1.1, m + 1.1, 0.55, 0.07, 9, 10.6, 0.02, 0.1);
  const half = [[0, E], [0, 11.1], [0.25, 11.5], [0.7, 11.6], [0.75, 12.1], [1.2, 12.5], [1.75, 12.6], [1.9, 13.1], [2.4, 13.5], [m, 13.7]], g = [...half.map(([u, y]) => [L - u, y]).reverse().slice(1).reverse(), ...half.slice().reverse()]; k.slab(WHITE, f, g, -0.35, 0.05); for (let i = 0; i + 1 < half.length; i++) for (const s of [0, 1]) { const q = ([u, y]) => { const [x, z, n] = f.at(s ? L - u : u, y, -0.1); return [x, -n, z]; }; if (i) d.bar(BLACK, q(half[i]), q(half[i + 1]), 0.5, 0.1); }
  const c = [[-4.4, 1.2], [-2.4, -3.2], [5.2, -1.2], [3.5, 2.2]], e = [mix(c[0][0], c[1][0], 0.5), mix(c[0][1], c[1][1], 0.5), 13], z = [mix(c[2][0], c[3][0], 0.5), mix(c[2][1], c[3][1], 0.5), 13]; d.roof(M.slate, [...plan[1], E], [...plan[2], E], z, e); d.roof(M.slate, [...plan[0], E], [...plan[3], E], z, e); d.face(WHITE, [1, 0, 0], ...[[...plan[2], E], [...plan[3], E], z].map(([x, y, h]) => [x, h, -y])); d.chimney(3, -0.6, 0.8, 1.6, 11, 14.6, { m: BRICK, pots: 3, cap: BRICK });
}

// ---------- The clock tower on Queen Street, a memorial with drinking troughs ----------
function clockTower(d) {
  const { k } = d, R = "stone #9b6748", T = "stone #c4b294", at = [0, 0];
  k.square(R, ...at, [[2.1, -1], [2.1, 0.5], [1.75, 0.6], [1.7, 3.4], [2, 3.5], [2, 3.8], [1.25, 4.4]]); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { k.turned("stone #a35a48", x * 1.75, y * 1.75, [[0.24, 0.5], [0.16, 0.7], [0.16, 2.6], [0.26, 2.9]], 8); k.square(R, x * 1.75, y * 1.75, [[0.34, 2.9], [0.34, 3.7], [0.04, 4.9]]); }
  for (const f of around(box(-1.75, 1.75, -1.75, 1.75))) k.slab("stone #4b3a30", f, [[0.7, 0.9], [2.8, 0.9], [2.8, 2.2], [1.75, 3], [0.7, 2.2]], 0, 0.02);
  k.square(T, ...at, [[1.15, 4.3], [1.05, 9.2]]); for (const f of around(box(-1.1, 1.1, -1.1, 1.1))) { for (const u of [0.25, 0.8, 1.35, 1.9]) k.block(T, f, u, u + 0.12, 4.8, 8.8, -0.05, 0.12); }
  k.square(T, ...at, [[1.05, 9.1], [1.55, 9.6], [1.55, 9.9], [1.35, 10], [1.35, 12.2], [1.7, 12.5], [1.7, 12.7]]);
  for (const f of around(box(-1.35, 1.35, -1.35, 1.35))) { k.slab("paint #ece8da", f, Array.from({ length: 24 }, (_, i) => [1.35 + 0.85 * cos((i / 24) * 2 * PI), 11.1 + 0.85 * sin((i / 24) * 2 * PI)]), 0, 0.12); k.hoop(BLACK, f, [1.35, 11.1], [[0.9, 0.05], [0.9, 0.16], [0.78, 0.16], [0.78, 0.12]], 24); k.block(BLACK, f, 1.32, 1.38, 11.1, 11.75, 0.12, 0.15); k.block(BLACK, f, 1.35, 1.8, 11.07, 11.13, 0.12, 0.15); k.slab(T, f, [[0.1, 12.6], [2.6, 12.6], [1.35, 13.6]], -0.3, 0.2); }
  lathe(d, T, at, 8, [[1.15, 12.6], [1.1, 13.6], [1.3, 13.8], [1.2, 14.2], [0.8, 14.9], [0.5, 15.1], [0.5, 15.6], [0.62, 15.7], [0.3, 16.3], [0.05, 17]]); d.pole(0, 0, 16.8, 18, BLACK);
}

const LIST = {
  custom: { building: "w200071228", name: "Custom House", at: [-1308, 208], turn: 12.1, draw: customHouse, notes: "The plan is from OpenStreetMap, and the heights are from the Environment Agency's laser scan. The front follows openly licensed photos on Geograph, and its windows, arches and moldings have likely sizes, not measured ones." },
  guildhall: { building: "w287278414", name: "Exeter Guildhall", at: [-1327, 710], turn: -50.9, draw: guildhall, open: true, notes: "The plan is from OpenStreetMap, and the heights of the hall and the porch are from the Environment Agency's laser scan. The porch follows openly licensed photos on Geograph, at likely sizes." },
  museum: { building: "w191449778", name: "Royal Albert Memorial Museum", at: [-1345, 917], turn: 38.9, draw: museum, notes: "The plan is from OpenStreetMap, and the roofs are from the Environment Agency's laser scan. The 17 bays, the colors of the stone and the pierced parapet follow the text of the National Heritage List and a photo on Geograph. The gable, the rose window and the backs of the building are estimated." },
  gatehouse: { building: "w191449762", name: "Rougemont Castle", id: "rougemont-castle", at: [-1185.4, 986.7], turn: 31, draw: gatehouse, notes: "The plan is from OpenStreetMap, and the height of the walls is from the Environment Agency's laser scan. The arches and windows follow openly licensed photos on Geograph, at likely sizes." },
  courts: { building: "w82429867", name: "The Castle", id: "castle-courts", at: [-1213, 1055], turn: 31.8, draw: courts, notes: "The wings and roofs are from the Environment Agency's laser scan. The front of the old law courts, with its arches and pediment, is estimated." },
  mols: { building: "w287694614", name: "Mol's Coffee House", at: [-1196, 712], turn: 28.3, draw: mols, notes: "The plan is from OpenStreetMap, and the height is from the Environment Agency's laser scan. The front with its bays of small panes and curled gable follows the text of the National Heritage List and photos on Geograph, at likely sizes." },
  clock: { building: "w1130957989", name: "The Clock Tower", at: [-1588.2, 1163.9], turn: 29, draw: clockTower, notes: "Drawn after an openly licensed photo on Geograph. The height is estimated from the photo, because the laser scan missed the tower." },
};
run(LIST);
