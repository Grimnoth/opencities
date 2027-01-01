// Draws the former Russell Hotel on Russell Square, now the Kimpton Fitzroy: striped terracotta gables, open arcades, and a tall middle between two green cones.
//   node site/scripts/art/london-russell-hotel.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scan. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, arc, around, bays, landmark, mix, moved, side, within } from "./london-kit.mjs";

const ZERO = 24.12, LOW = 22, STREET = 24.9, HALL = 32.4, LOGGIA = 36.9, EAVES = 48.8, WALL = 55, TOP = 61.2; // The map's ground, the foot of the walls, the pavement, and the ledges above it.
const B = { ...M, stone: "stone #d2a680", trim: "stone #dcb591", dark: "stone #b98a66", brick: "brick #a9593d", slate: "slate #5b5f69", copper: "copper #86cdb0", back: "brick #b98f68", white: "paint #f0ebe0", door: "paint #35281f" };
const NW = [-20.9, 37.2], SW = [-20.9, -27.4], SE = [20.6, -40.4], EE = [23.4, -33.4], NE = [23.4, 27.1], NN = [-10.1, 37.2];
const FLOORS = [[37.9, 40.3], [41.7, 44], [45.2, 47.5]], HIGH = [[49.6, 51.5], [52.5, 54.3]];

await landmark((d) => {
  const { k } = d, open = () => () => {};
  const panes = (cols = 2, rows = 2) => (f) => d.sash(f, cols, rows, { bar: 0.09, edge: 0.1 });
  /** Pale terracotta stripes across a brick wall, stopping at the windows. */
  const stripes = (f, a, b, y0, y1, holes, pitch = 0.62) => { for (let y = y0; y < y1; y += pitch) d.courses(B.stone, f, a, b, y, y + 0.27, { pitch: 1, joint: 0, out: 0.035, holes }); };
  /** An iron balcony on brackets. */
  const balcony = (f, a, b, y, out = 0.95) => {
    d.curb(B.stone, f, a, b, y - 0.22, y, 0, out); d.curb(B.iron, f, a, b, y + 0.95, y + 1.02, out - 0.09, out - 0.03); d.curb(B.iron, f, a, b, y + 0.16, y + 0.2, out - 0.08, out - 0.04); const n = Math.round((b - a) / 0.24); for (let i = 0; i <= n; i++) { const u = mix(a + 0.03, b - 0.03, i / n); k.block(B.iron, f, u - 0.02, u + 0.02, y, y + 0.95, out - 0.08, out - 0.04); }
    for (const u of [a, b]) { const s = u === a ? side(f.plan(a, 0), f.plan(a, out)) : side(f.plan(b, out), f.plan(b, 0)); d.curb(B.iron, s, 0, s.long, y + 0.95, y + 1.02, -0.06, 0); d.curb(B.iron, s, 0, s.long, y + 0.5, y + 0.54, -0.06, 0); }
    for (const u of bays(a, b, Math.max(2, Math.round((b - a) / 2.6)))) k.block(B.trim, f, u - 0.14, u + 0.14, y - 0.62, y - 0.22, 0, out * 0.7);
  };
  /** Dutch gable: a wall that steps and curves in to a small pointed head. */
  const gable = (f, c, half, base = WALL, top = TOP) => {
    const h = top - base, right = [[half, 0], [half, 0.16], [half * 0.94, 0.2], [half * 0.78, 0.25], [half * 0.68, 0.34], [half * 0.62, 0.46], [half * 0.62, 0.5], [half * 0.5, 0.54], [half * 0.38, 0.62], [half * 0.3, 0.72], [half * 0.3, 0.77], [half * 0.38, 0.79], [half * 0.38, 0.82], [0, 0.98]].map(([x, y]) => [x, base + y * h]), line = [...right.map(([x, y]) => [c + x, y]), ...right.slice(0, -1).reverse().map(([x, y]) => [c - x, y])];
    k.slab(B.brick, f, line, -0.45, 0); const at = (y) => { for (let i = 0; i + 1 < right.length; i++) if (y <= right[i + 1][1]) return mix(right[i][0], right[i + 1][0], (y - right[i][1]) / Math.max(0.001, right[i + 1][1] - right[i][1])); return 0.05; };
    for (let y = base + 0.3; y < top - 0.7; y += 0.62) k.block(B.stone, f, c - at(y) + 0.02, c + at(y) - 0.02, y, y + 0.27, 0, 0.04);
    for (let i = 0; i + 1 < line.length; i++) { const [q, p] = [line[i], line[i + 1]], g = (x) => x + 0.1 * Math.sign(x - c); k.s.quad(B.trim, f.at(g(p[0]), p[1] + 0.02, 0.14), f.at(g(q[0]), q[1] + 0.02, 0.14), f.at(g(q[0]), q[1] + 0.02, -0.5), f.at(g(p[0]), p[1] + 0.02, -0.5)); k.s.quad(B.trim, f.at(g(p[0]), p[1] - 0.2, 0.14), f.at(g(q[0]), q[1] - 0.2, 0.14), f.at(g(q[0]), q[1] + 0.02, 0.14), f.at(g(p[0]), p[1] + 0.02, 0.14)); }
    k.hoop(B.trim, f, [c, base + h * 0.5], [[0.62, 0], [0.62, 0.2], [0.4, 0.2]], 16); k.hoop(B.glass, f, [c, base + h * 0.5], [[0.41, 0.06], [0.01, 0.06]], 16); k.hoop(B.trim, f, [c, base + h * 0.88], [[half * 0.2, 0.14], [half * 0.2, 0.2], [0.02, 0.2]], 12); d.ball(...f.plan(c, -0.15), top - 0.12, 0.22, B.trim, 8);
    if (half > 2.6) for (const u of [-1.35, 0, 1.35]) { k.pane(B.glass, f, c + u - 0.35, c + u + 0.35, base + 0.55, base + 1.75, 0.06); d.dress(f, { u0: c + u - 0.35, u1: c + u + 0.35, y0: base + 0.55, y1: base + 1.75 }, 0, { frame: 0.12, out: 0.14, m: B.trim }); }
  };
  /** A many-sided tower in terracotta with windows on every floor and a rounded cap. */
  const turret = (plan, faces, top, cap, r, { low = LOW, centre, closed = false } = {}) => {
    for (const i of faces) { const f = side(plan[i], plan[(i + 1) % plan.length]), c = f.long / 2, w = Math.min(1.25, f.long * 0.6), rows = [[26.3, 30.6], [33.3, 36.1], ...FLOORS, ...HIGH].filter(([a, b]) => b < top - 0.6 && a > low); d.front(f, 0, f.long, low, top, rows.map((y) => ({ y, w, at: closed || f.long < 1 ? [] : [c], frame: 0, fill: panes(f.long > 2 ? 2 : 1, 2) })), { m: B.stone }); for (const y of [HALL, LOGGIA + 0.2, 41, 44.6]) if (y > low) d.band(f, 0, f.long, y, y + 0.32, 0.16, B.trim, [0.4, 0.4]); if (low < EAVES) d.cornice(f, 0, f.long, EAVES, { out: 0.85, h: 0.9, m: B.trim, ends: [0.41, 0.41] }); d.cornice(f, 0, f.long, top, { out: 0.35, h: 0.5, m: B.trim, ends: [0.41, 0.41] }); k.pane(B.dark, f, 0.02, f.long - 0.02, STREET - 0.4, 25.8, 0.05); }
    if (centre) { const [u, v] = centre; k.turned(B.stone, u, v, [[r, top], [r * 0.98, top + cap * 0.25], [r * 0.86, top + cap * 0.55], [r * 0.6, top + cap * 0.82], [r * 0.3, top + cap * 0.96], [0.2, top + cap], [0.26, top + cap + 0.3], [0.3, top + cap + 0.6], [0.02, top + cap + 1]], 8); }
  };
  /** Part of a front: `at` lists its windows, `bay` the middle of a round window tower, and `peak` the middle and half width of its gable. */
  const part = (f, a, b, { at, bay, peak, arcade = true, low = [a, b] }) => {
    const row = (y, o = {}) => ({ y, w: 1.75, at, frame: 0.16, m: B.trim, fill: panes(2, 2), ...o });
    const h1 = d.front(f, a, b, LOW, HALL, [{ y: [26.2, 30.9], w: 1.7, at, arch: true, frame: 0.25, key: 0.4, m: B.trim, cols: 2, rows: 3 }], { m: B.stone }); d.courses(B.dark, f, a, b, 25.9, 29.6, { pitch: 0.6, out: 0.03, joint: 0.2, holes: h1.map((h) => ({ ...h, u0: h.u0 - 0.3, u1: h.u1 + 0.3 })) }); k.pane(B.dark, f, a, b, STREET - 0.4, 25.8, 0.05);
    d.front(f, a, b, HALL, LOGGIA, [{ y: [32.9, 35.9], w: 1.6, at, arch: true, rise: 0.5, frame: 0, fill: panes(2, 2) }], { m: B.stone }); const h2 = d.front(f, a, b, LOGGIA, EAVES, FLOORS.map((y) => row(y, y === FLOORS[2] ? { hood: undefined } : {})), { m: B.brick }); stripes(f, a, b, 38.1, 47.6, h2.map((h) => ({ ...h, u0: h.u0 - 0.2, u1: h.u1 + 0.2 })), 1.24);
    const h3 = d.front(f, a, b, EAVES, WALL, HIGH.map((y) => row(y)), { m: B.brick }); stripes(f, a, b, EAVES + 0.35, WALL - 0.2, h3.map((h) => ({ ...h, u0: h.u0 - 0.2, u1: h.u1 + 0.2 }))); d.band(f, a, b, 51.95, 52.2, 0.12, B.trim);
    d.cornice(f, a, b, EAVES, { out: 0.85, h: 0.9, teeth: 0.55, m: B.trim }); d.band(f, a, b, 47.6, 47.85, 0.1, B.trim); if (peak) gable(f, ...peak); else d.parapet(f, a, b, WALL, WALL + 0.7, { m: B.stone, cap: B.trim });
    // An open arcade on the first floor, over a row of brackets and columns.
    for (const [p, q] of arcade ? (bay === undefined ? [low] : [[a, bay - 2], [bay + 2, b]]) : []) {
      if (q - p < 1.2) continue; const g = moved(f, 1.05), n = Math.max(1, Math.round((q - p) / 1.3)), w = (q - p) / n; const holes = bays(p, q, n).map((c) => d.hole(g, c, w - 0.34, 33.5, 36.1, { arch: true, deep: 0.3, side: B.trim, fill: open })); k.wall(B.stone, g, p, q, HALL - 0.2, LOGGIA + 0.1, 0, holes); k.pane(B.stone, side(g.plan(q, -0.3), g.plan(p, -0.3)), 0, q - p, LOGGIA - 0.75, LOGGIA, 0);
      for (let i = 0; i <= n; i++) { const u = Math.min(q - 0.17, Math.max(p + 0.17, p + i * w)); k.turned(B.trim, ...f.plan(u, 1.08), [[0.2, 33.5], [0.13, 33.7], [0.12, 35.1], [0.22, 35.35]], 8); }
      d.curb(B.trim, f, p, q, HALL - 0.35, HALL, 0, 1.35); d.balustrade(moved(f, 1.3), p, q, HALL, 33.4, { every: 2.6, m: B.trim, d0: -0.2 }); d.curb(B.trim, f, p, q, LOGGIA - 0.05, LOGGIA + 0.2, 0, 1.3); d.balustrade(moved(f, 1.2), p, q, LOGGIA + 0.2, LOGGIA + 1.05, { every: 2.6, m: B.trim, d0: -0.2 }); k.row(B.trim, f, p, q, 0.42, 0.22, LOGGIA - 0.4, LOGGIA - 0.05, 1.05, 1.25);
      for (const s of [side(f.plan(p), g.plan(p)), side(g.plan(q), f.plan(q))]) d.curb(B.stone, s, 0, s.long, HALL - 0.2, LOGGIA, -0.12, 0); for (const u of bays(p, q, Math.max(2, Math.round((q - p) / 1.3)) + 1)) { k.block(B.trim, f, u - 0.13, u + 0.13, 31.2, HALL - 0.35, 0, 1.05); k.block(B.trim, f, u - 0.11, u + 0.11, 30.6, 31.2, 0, 0.55); }
      for (const y of [41.3, 44.9]) balcony(f, p + 0.05, q - 0.05, y);
    }
    if (bay !== undefined) { const c = f.plan(bay, -0.1), g = [[-1.9, 0], [-1.25, 1.35], [1.25, 1.35], [1.9, 0]].map(([u, e]) => f.plan(bay + u, e)); turret(g, [0, 1, 2], 53.6, 2.1, 1.75, { centre: f.plan(bay, 0.1) }); k.lid(B.lead, [...g], 53.55); void c; }
  };
  const stack = (u, v, w, l, top, z = 52) => { d.box(B.brick, u - w / 2, u + w / 2, v - l / 2, v + l / 2, z, top - 0.8); for (let y = z + 0.3; y < top - 1; y += 0.62) d.box(B.stone, u - w / 2 - 0.03, u + w / 2 + 0.03, v - l / 2 - 0.03, v + l / 2 + 0.03, y, y + 0.27); d.box(B.trim, u - w / 2 - 0.2, u + w / 2 + 0.2, v - l / 2 - 0.2, v + l / 2 + 0.2, top - 0.8, top - 0.4); d.box(B.brick, u - w / 2, u + w / 2, v - l / 2, v + l / 2, top - 0.4, top); const n = Math.round(Math.max(w, l) / 0.55); for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * Math.max(w, l); k.turned(B.pot, u + (w > l ? t : 0), v + (w > l ? 0 : t), [[0.17, top], [0.13, top + 0.6], [0.16, top + 0.65]], 7); } };

  // ---------- The front on Russell Square ----------
  const F = side(NW, SW), L = F.long, mid = L / 2, half = 6.3;
  for (const e of [-1, 1]) {
    const m = (u) => (e < 0 ? u : L - u), span = (a, b) => [m(a), m(b)].sort((p, q) => p - q), list = (...us) => us.map(m);
    part(F, ...span(1.4, 10.8), { at: list(3.9, 6.5, 9.1), peak: [m(6.6), 3.7] }); part(F, ...span(10.8, 20), { at: list(11.9, 19), bay: m(15.4), peak: [m(15.4), 4.4] }); part(F, ...span(20, mid - half), { at: list(21.7, 24.3), peak: [m(23), 2.9] });
    stack(-19.4, NW[1] - m(10.8), 1.9, 1.3, 62.5); stack(-19.2, NW[1] - m(19.9), 2, 1.3, 62.5);
  }
  // The tall middle: two piers, a recess under a great arch, a carved head with the name, and two round towers with green cones.
  { const g = moved(F, 1.3), a = mid - half, b = mid + half, arch = d.hole(g, mid, 5.2, 37.5, 56.3, { arch: true, rise: 2.6, deep: 1.7, side: B.trim, fill: open }), door = d.hole(g, mid, 3, LOW + 2.6, 30.9, { arch: true, deep: 2.6, side: B.trim, fill: d.plain(B.door) }), at = [mid - 4.55, mid + 4.55], T = 57.2;
    d.front(g, a, b, LOW, 37.5, [{ y: [26.3, 28.4], w: 1.3, at, frame: 0.2, m: B.trim, fill: panes(2, 1) }, { y: [29, 31], w: 1.3, at, frame: 0.2, m: B.trim, fill: panes(2, 1) }, { y: [33.2, 36], w: 1.5, at, frame: 0.2, m: B.trim, fill: panes(2, 2) }, { y: [33.2, 36.1], w: 1.15, at: [mid - 1.6, mid, mid + 1.6], arch: true, frame: 0.14, m: B.trim, cols: 1, rows: 2 }], { m: B.stone, extra: [door] });
    d.front(g, a, b, 37.5, T, FLOORS.map((y, i) => ({ y, w: 1.1, at, frame: 0.22, hood: i === 1 ? "tri" : undefined, m: B.trim, fill: panes(1, 2) })), { m: B.brick, extra: [arch] }); for (const u of at) for (const s of [-1.35, 1.35]) d.pilaster(g, u + s, 0.42, 37.6, 47.8, { m: B.stone, trim: B.trim, cap: "leaf" });
    const back = moved(F, -0.4); d.front(back, mid - 2.6, mid + 2.6, 37.5, 56.3, [...FLOORS, ...HIGH].map((y) => ({ y, w: 1.25, at: [mid - 1.6, mid, mid + 1.6], frame: 0, cols: 2, rows: 2 })), { m: B.stone }); for (const y of [41.2, 44.8]) balcony(moved(F, 0.2), mid - 2.55, mid + 2.55, y, 0.8); d.curb(B.trim, moved(F, -0.4), mid - 2.6, mid + 2.6, EAVES - 0.4, EAVES, 0, 1.2);
    for (const s of [side(F.plan(a), g.plan(a)), side(g.plan(b), F.plan(b))]) { k.pane(B.stone, s, 0, s.long, LOW, 37.5, 0); k.pane(B.brick, s, 0, s.long, 37.5, T, 0); }
    for (const [p, q] of [[a, mid - 2.75], [mid + 2.75, b]]) { d.cornice(g, p, q, 51.4, { out: 0.9, h: 0.95, teeth: 0.5, m: B.trim }); d.band(g, p, q, 48, 48.3, 0.15, B.trim); } for (const y of [HALL - 0.3, LOGGIA]) { d.curb(B.trim, g, a, b, y, y + 0.4, 0, 0.5); d.balustrade(moved(g, 0.45), a, b, y + 0.4, y + 1.2, { every: 3.1, m: B.trim, d0: -0.2 }); }
    k.hoop(B.trim, g, [mid, 28.4 + 1], [[2.1, 0], [2.1, 0.35], [1.5, 0.35], [1.5, 0]], 18, 0, 0.5); k.hoop(B.trim, g, [mid, 53.7], [[3.15, 0], [3.15, 0.4], [2.6, 0.4], [2.6, 0]], 22, 0, 0.5); for (const u of [mid - 2.3, mid + 2.3]) { d.column(g, u, 0.55, STREET + 0.4, 31.6, 0.34, { cap: "leaf", m: B.trim, trim: B.trim }); d.figure(...g.plan(u, 0.6), 33.4, 2, B.trim); }
    d.steps(g, mid - 1.8, mid + 1.8, STREET, 25.4, 0, 0.4, B.dark); for (const u of [mid - 3.1, mid + 3.1]) { k.turned(B.iron, ...g.plan(u, 1.6), [[0.3, STREET - 0.5], [0.12, 25.6], [0.08, 28]], 8); d.ball(...g.plan(u, 1.6), 28, 0.34, B.lamp, 10); }
    // Over the arch: the name in a carved panel, and a small gable.
    k.slab(B.brick, g, [[mid - 2.9, T], [mid + 2.9, T], [mid + 2.9, 58.7], [mid + 2.1, 59.4], [mid + 1.6, 61], [mid + 1.1, 61.4], [mid, 62.9], [mid - 1.1, 61.4], [mid - 1.6, 61], [mid - 2.1, 59.4], [mid - 2.9, 58.7]], -0.6, 0.05); d.curb(B.trim, g, mid - 2.5, mid + 2.5, 57.1, 58.4, 0.05, 0.3); k.row(B.gold, g, mid - 2.2, mid + 2.2, 0.36, 0.22, 57.4, 58.1, 0.3, 0.36); d.curb(B.trim, g, mid - 1.8, mid + 1.8, 60.7, 61, -0.6, 0.3); k.hoop(B.trim, g, [mid, 59.7], [[0.75, 0.05], [0.75, 0.25], [0.02, 0.25]], 16); d.ball(...g.plan(mid, -0.2), 62.7, 0.25, B.trim);
    for (const e of [-1, 1]) { const c = g.plan(mid + e * 4.55, -0.9), p = arc(c, 1.95, 0, 337.5, 15); d.drum(B.stone, p, 51, 60.4, (f, i) => (i % 2 ? HIGH.map(([y0, y1]) => d.hole(f, f.long / 2, 0.62, y0 + 2.7, y1 + 2.7, { cols: 1, rows: 2, deep: 0.12 })) : null)); for (const f of around(p)) { for (const y of [54.7, 57.7]) d.band(f, 0, f.long, y, y + 0.25, 0.12, B.trim, [0.2, 0.2]); d.cornice(f, 0, f.long, 60.6, { out: 0.4, h: 0.6, m: B.trim, ends: [0.2, 0.2] }); } k.turned(B.copper, ...c, [[2.3, 60.6], [1.95, 61.2], [1.5, 62.7], [0.95, 64.8], [0.3, 66.9], [0.12, 67.2], [0.2, 67.5], [0.02, 68.8]], 20); for (let y = 61.4; y < 66.4; y += 0.5) { const r = 1.98 - (y - 61.2) * 0.29; k.turned("copper #72b89c", ...c, [[r - 0.08, y], [r + 0.05, y + 0.02], [r - 0.1, y + 0.12]], 20); }
      const f = side([c[0] - 1.2, c[1] + 1], [c[0] - 1.2, c[1] - 1]); d.dormer(f, 1, 0.9, 61.1, 62.5, 0.35, -0.6, { m: B.copper, cols: 1, rows: 2 }); } }

  // ---------- The two side fronts ----------
  const run = (f, from, to, parts) => { const total = parts.reduce((s, p) => s + p[1], 0), z = (to - from) / total; let u = from; for (const [kind, w] of parts) { const a = u, b = (u += w * z), c = (a + b) / 2; if (kind === "bay") part(f, a, b, { at: [a + 1.1, b - 1.1], bay: c, peak: [c, (b - a) / 2 - 0.2] }); else { const n = kind === "wide" ? 3 : 2; part(f, a, b, { at: bays(a + 0.3, b - 0.3, n), peak: [c, (b - a) / 2 - 0.7] }); } } };
  const S = side(SW, SE), N1 = side(NN, NW), N2 = side(NE, NN); run(S, 1.4, S.long - 2.4, [["wide", 8.6], ["bay", 9.2], ["wide", 8.4], ["bay", 9.2], ["two", 6]]); run(N1, 0, N1.long - 1.4, [["wide", 9]]); run(N2, 0, N2.long, [["two", 6], ["bay", 9.2], ["wide", 8.6], ["bay", 9.2]]);
  for (const [f, us] of [[S, [10, 18.6, 27.5]], [N2, [8, 17, 26]]]) for (const u of us) stack(...f.plan(u, -1.8), 1.3, 1.9, 61);
  // Corner towers.
  for (const [u, v] of [NW, SW]) { const c = [u + 1, v - Math.sign(v) * 1], p = arc(c, 2.35, 22.5, 337.5, 7); turret(p, [0, 1, 2, 3, 4, 5, 6, 7], 55.8, 2.3, 2.2, { centre: c }); }
  { const c = [20.4, -36.8], p = arc(c, 3.1, 22.5, 337.5, 7); turret(p, [0, 1, 2, 3, 4, 5, 6, 7], 58.4, 0.9, 2.6, { centre: c }); }

  // ---------- The back, the court and the roofs ----------
  const rear = (f, top, m = B.back) => { const at = bays(0, f.long, Math.max(1, Math.round(f.long / 3))); d.front(f, 0, f.long, LOW, top, [[26.4, 28.6], [30, 32.2], [33.6, 35.6], [37.4, 39.4], [41.2, 43], [44.6, 46.4], [47.8, 49.4]].map((y) => ({ y, w: 1.2, at, frame: 0, cols: 2, rows: 2 })), { m }); for (const y of [32.8, 40.2]) d.band(f, 0, f.long, y, y + 0.25, 0.08, B.trim); d.cornice(f, 0, f.long, top, { out: 0.35, h: 0.5, m: B.trim }); };
  rear(side(EE, NE), 50.6); const court = [[-6.6, -16.8], [8, -21.4], [10.6, -20.6], [10.6, 17], [8, 17.2], [-6.6, 20.6]]; within(court).forEach((f, i) => { if (f.long > 1.5) rear(f, f.long > 30 && f.plan(1)[0] > 5 ? 50.6 : 54.5); else k.pane(B.back, f, 0, f.long, LOW, 54.5, 0); }); k.lid(B.lead, court, 32.8); d.box(B.lead, 0, 7.4, -11.4, 7.6, 32.7, 38);
  k.pane(B.back, side([10.6, 17], [23.4, 17]), 0, 12.8, 50, 54.6, 0); k.pane(B.back, side([23.4, -20.8], [10.6, -20.8]), 0, 12.8, 50, 54.6, 0); for (const f of [side([23.4, 17], [23.4, 27.1]), side([23.4, -33.4], [23.4, -20.8])]) k.pane(B.brick, f, 0, f.long, 50, 54.6, 0);
  d.ridged(B.slate, 10.6, 23.4, -20.8, 17, 50.6, 53.8, { along: "v", wall: B.back }); d.ridged(B.slate, -20.7, -6.6, -27, 37, 54.4, 58.7, { along: "v", hip: 4 });
  // The two side ranges, each with a slate slope to the street and one to the court.
  const wing = (a, b, c, e) => { const h = 58; const m0 = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], m1 = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2]; d.roof(B.slate, [...a, 54.4], [...b, 54.4], [...m1, h], [...m0, h]); d.roof(B.slate, [...e, 54.4], [...c, 54.4], [...m1, h], [...m0, h]); d.face(B.back, [1, 0, 0], [b[0], 54.4, -b[1]], [c[0], 54.4, -c[1]], [m1[0], h, -m1[1]]); };
  wing([-15, -29.2], [22.6, -39], [22.6, -20.8], [-15, -14.4]); wing([-15, 37], [23.4, 27.1], [23.4, 17], [-15, 21.6]); d.box(B.slate, -17, -6.8, -1.6, 10.6, 55, 60.3);
  for (const [u, v, w, l, z] of [[-13.4, -1.6, 5.4, 1.4, 65], [-14.4, 10.2, 4.6, 1.4, 65.2], [-16, -7.8, 3.6, 1.3, 61.8], [-16.2, 16, 3.2, 1.3, 62.6], [-15.4, 26.2, 3.6, 1.3, 61.4], [-15.4, -18, 3, 1.3, 61.4], [-9.4, -18, 1.3, 2, 60], [-4.6, -26, 1.3, 3.4, 58.8], [2.2, -23.6, 1.3, 3, 59], [4.4, -31.4, 1.3, 2, 60.6], [13.4, -34.6, 1.3, 2, 60.4], [10.6, -26.6, 1.3, 2, 58], [-7, 31.8, 1.3, 3.4, 60.4], [0, 29.8, 1.3, 3.4, 60.6], [5.6, 28.6, 1.3, 3, 60], [11.8, 26, 1.3, 2.4, 60], [2.6, 20, 1.3, 2, 58], [14, 10.6, 1.4, 1.4, 55.8], [20.2, 6.4, 1.2, 3, 55.9], [14.2, 1.6, 1.3, 1.6, 55.4], [20.4, -2.4, 1.3, 1.8, 55.4], [14, -11, 1.3, 1.6, 55.4], [20, -11.6, 1.3, 2.2, 55.6]]) stack(u, v, w, l, z, z < 56.5 ? 50 : 53);
  // A low stone wall along the pavement.
  for (const f of [side([-23.8, 38], [-23.8, 9]), side([-23.8, 1.8], [-23.8, -27.4])]) { d.balustrade(f, 0, f.long, STREET - 0.3, 26.1, { every: 3.4, m: B.trim }); }
}, {
  zero: ZERO, turn: 37.82, building: "r1524557", id: "russell-hotel", name: "Kimpton Fitzroy London Hotel", at: [51.52267, -0.125021], notes: "The former Russell Hotel. Plan and heights are from the Environment Agency's laser scan. The front on Russell Square is estimated from photos. The two side fronts repeat its gables and window towers, and the back is plain. The carvings and figures are simple shapes.",
});
