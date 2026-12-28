// Draws the ruins of Kirkstall Abbey: the roofless nave with its round windows, the broken tower, the roofed choir and chapels, and the walls around the cloister.
//   node site/scripts/art/leeds-kirkstall-abbey.mjs places/gb/leeds
// Plan and heights: the Environment Agency's laser scan. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, bays, box, landmark, side } from "./london-kit.mjs";

const G = 39.9, LOW = 36.4; // The floor of the church above the sea, and below the lowest ground of the ruins.
const S = { ...M, stone: "stone #8b7a5e", trim: "stone #9a896b", block: "ashlar #7d6d54", dark: "stone #62553f", slate: "slate #6c6a63", grass: "stone #77755a", plaster: "stone #cfc5ab" };
/** The same uneven stones on every run. */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

await landmark((d) => {
  const { k } = d, W = (u, w, y0, y1, o = {}) => ({ u, w, y0, y1, arch: true, ...o });
  /** A free-standing wall between two spots, `t` thick, open all the way through its windows. `rough` is how uneven its broken top is, and `glass` closes the openings from behind. */
  const wall = (a, b, y0, y1, t, holes = [], { rough = 0, m = S.stone, frame = 0.22, rubble = false } = {}) => {
    const f = side(a, b, t / 2), g = side(b, a, t / 2), L = f.long, cut = (h, u, deep) => ({ u0: u - h.w / 2, u1: u + h.w / 2, y0: h.y0, y1: h.y1, deep, arch: h.arch, rise: h.rise, open: h.y0 <= y0 + 0.01, side: S.trim });
    k.wall(m, f, 0, L, y0, y1, 0, holes.map((h) => cut(h, h.u, t))); k.wall(m, g, 0, L, y0, y1, 0, holes.map((h) => cut(h, L - h.u, 0.01)));
    for (const [e, w] of [[f, (u) => u], [g, (u) => L - u]]) for (const h of holes) if (frame && !h.bare) d.dress(e, { ...cut(h, w(h.u), 0) }, 0, { m: S.trim, frame, out: 0.16, sill: false });
    for (const u of [0, L]) { const [p, q] = [f.at(u, 0, 0), f.at(u, 0, -t)], up = ([x, , z], y) => [x, y, z]; k.s.quad(m, ...(u ? [up(p, y0), up(q, y0), up(q, y1), up(p, y1)] : [up(q, y0), up(p, y0), up(p, y1), up(q, y1)])); }
    k.lid(rough ? S.grass : m, [f.plan(0), f.plan(L), f.plan(L, -t), f.plan(0, -t)], y1);
    // Loose stones along a broken top.
    if (rough) for (let u = 0; u < L - 0.3;) { const w = Math.min(L - u, 0.4 + rnd() * 0.8), h = rnd() ** 2 * rough; if (h > 0.12) d.curb(m, f, u, u + w, y1 - 0.05, y1 + h, -t * (0.75 + rnd() * 0.25), -t * rnd() * 0.2); u += w; }
    if (!rubble) d.courses(S.block, f, 0, L, y0, y1, { pitch: 2.1, joint: 0.04, out: 0.03, holes: holes.map((h) => cut(h, h.u, 0)) });
    return { f, g, L };
  };
  /** A flat buttress on a side. */
  const pier = (f, u, w, y0, y1, out = 0.45) => { k.block(S.stone, f, u - w / 2, u + w / 2, y0, y1 - 0.6, 0, out); k.s.quad(S.trim, f.at(u - w / 2, y1 - 0.6, out), f.at(u + w / 2, y1 - 0.6, out), f.at(u + w / 2, y1, 0), f.at(u - w / 2, y1, 0)); };
  /** A small square turret with narrow arches and a pointed cap, partly broken. */
  const turret = (u, v, r, y0, y1, cap = 1.2) => {
    for (const f of around(box(u - r, u + r, v - r, v + r))) { k.wall(S.stone, f, 0, 2 * r, y0, y1, 0, [-0.45, 0.45].map((q) => ({ u0: r + q * r - 0.2, u1: r + q * r + 0.2, y0: y1 - 2.7, y1: y1 - 0.7, deep: 0.25, arch: true, fill: (h, e) => k.pane(S.dark, f, h.u0, h.u1, h.y0, h.y1, e) }))); d.band(f, 0, 2 * r, y1 - 3.3, y1 - 3.05, 0.12, S.trim, [1, 1]); d.band(f, 0, 2 * r, y1 - 0.3, y1, 0.14, S.trim, [1, 1]); }
    k.lid(S.stone, box(u - r, u + r, v - r, v + r), y1); if (cap) k.square(S.trim, u, v, [[r * 0.8, y1], [r * 0.45, y1 + cap * 0.6], [r * 0.2, y1 + cap]]);
  };
  const lean = (u0, u1, vLow, zLow, vHigh, zHigh) => { d.roof(S.slate, [u0, vLow, zLow], [u1, vLow, zLow], [u1, vHigh, zHigh], [u0, vHigh, zHigh]); d.face(S.dark, [0, -1, 0], [u0, zLow - 0.15, -vLow], [u1, zLow - 0.15, -vLow], [u1, zHigh - 0.15, -vHigh], [u0, zHigh - 0.15, -vHigh]); };

  // ---------- The nave: eight bays without a roof, and an aisle on each side that has one ----------
  const U0 = -53, U1 = -8.4, BAY = (U1 - U0) / 8, mid = bays(0, U1 - U0, 8);
  for (const [v, out, foot] of [[4.2, 10, 49.6], [-6.2, -13.2, 49.8]]) {
    const north = v > 0, a = north ? [U1, v] : [U0, v], b = north ? [U0, v] : [U1, v];
    wall(a, b, G - 0.6, 56, 1.5, [...mid.map((u) => W(u, 3.5, G - 0.6, 48, { rise: 2.6 })), ...mid.map((u) => W(u, 1.5, 52.8, 55.4))], { rough: 0.6 });
    // Round piers made of bundled shafts, half in the wall.
    for (let i = 1; i < 8; i++) { const u = U0 + i * BAY; k.turned(S.trim, u, v, [[1.25, G - 0.1], [1.25, G + 0.4], [1.02, G + 0.5], [1.02, 45], [1.3, 45.4], [1.3, 45.8]], 16); for (let j = 0; j < 8; j++) { const t = (j / 8) * 2 * Math.PI; k.turned(S.stone, u + Math.cos(t) * 1.02, v + Math.sin(t) * 1.02, [[0.22, G + 0.4], [0.22, 45]], 6); } }
    const w = wall(north ? [U1, out] : [U0, out], north ? [U0, out] : [U1, out], LOW + 1, foot, 1.1, mid.map((u) => W(u, 1.4, 44, 47)), {});
    for (let i = 0; i <= 8; i++) pier(w.f, Math.min(w.L - 0.6, Math.max(0.6, i * BAY)), 1.1, LOW + 1, foot - 0.4, 0.4); d.band(w.f, 0, w.L, 43.3, 43.55, 0.12, S.trim); d.cornice(w.f, 0, w.L, foot + 0.1, { out: 0.3, h: 0.35, m: S.trim });
    lean(U0, U1, out + (north ? 0.8 : -0.8), foot + 0.05, v + (north ? 0.75 : -0.75), 52.3);
  }

  // ---------- The west front ----------
  { const u = -54, v0 = -8.4, v1 = 6.6, c = (v0 + v1) / 2 - 0.1, f = wall([u, v1], [u, v0], G - 0.6, 57, 1.9, [W(7.6, 3, G - 0.6, 45, { bare: true }), W(5.7, 2.7, 49.6, 55.6), W(9.5, 2.7, 49.6, 55.6)], { rough: 0.5 }).f;
    // The door's arches step back, under a steep gable.
    for (const [r, o] of [[1.5, 0.55], [1.95, 0.8], [2.4, 1.05]]) { k.hoop(S.trim, f, [7.6, 43.5], [[r + 0.42, o - 0.35], [r + 0.42, o], [r, o], [r, o - 0.5]], 16, 0, 0.5); for (const g of [-1, 1]) k.block(S.trim, f, 7.6 + g * (r + 0.21) - 0.2, 7.6 + g * (r + 0.21) + 0.2, G - 0.6, 43.5, 0, o); }
    for (const g of [-1, 1]) { k.slab(S.stone, f, g > 0 ? [[7.6, 46.4], [10.6, 45.2], [10.6, 45.8], [7.6, 50]] : [[4.6, 45.2], [7.6, 46.4], [7.6, 50], [4.6, 45.8]], 0, 1); k.block(S.stone, f, 7.6 + g * 3.3 - 0.35, 7.6 + g * 3.3 + 0.35, G - 0.6, 45.8, 0, 1.05); } d.bar(S.trim, [u - 1.4, c - 3.3, 45.6], [u - 1.4, c, 50.3], 0.5, 0.35); d.bar(S.trim, [u - 1.4, c + 3.3, 45.6], [u - 1.4, c, 50.3], 0.5, 0.35);
    for (const w of [5.7, 9.5]) k.hoop(S.trim, f, [w, 54.25], [[2.1, 0], [2.1, 0.4], [1.7, 0.5], [1.4, 0.2]], 14, 0, 0.5); d.band(f, 0, 15, 48.9, 49.2, 0.25, S.trim);
    // What is left of the gable, with one pointed window and a tall pinnacle.
    const top = side([u - 0.9, v1], [u - 0.9, v0]), back = side([u + 0.4, v0], [u + 0.4, v1]); for (const [s, w] of [[top, 7.6], [back, 7.4]]) { const pts = (list) => (s === top ? list : list.map(([x, y]) => [2 * w - x, y]).reverse()); k.slab(S.stone, s, pts([[4, 57], [6.7, 57], [6.7, 60.6], [5.8, 59.4], [4.6, 58.6]]), -0.4, 0); k.slab(S.stone, s, pts([[8.5, 57], [11.2, 57], [10.6, 58.4], [9.4, 59.5], [8.5, 60.6]]), -0.4, 0); k.slab(S.stone, s, pts([[6.7, 59.4], [7.6, 60.4], [8.5, 59.4], [8.5, 60.6], [7.6, 61.6], [6.7, 60.6]]), -0.4, 0); }
    k.square(S.trim, u - 0.4, c + 0, [[0.36, 61], [0.32, 64], [0.42, 64.1], [0.3, 64.4], [0.05, 65.6]]); for (const v of [v0 + 0.6, v1 - 0.6]) { d.box(S.stone, u - 1.7, u + 1.2, v - 1.5, v + 1.5, LOW + 1, 56.6); turret(u - 0.3, v, 1.1, 56.6, 61.4, 0.8); for (const g of [-1, 0, 1]) k.block(S.trim, side([u - 1.7, v + 1.5], [u - 1.7, v - 1.5]), 1.5 + g * 1.2 - 0.16, 1.5 + g * 1.2 + 0.16, LOW + 1, 55.8, 0, 0.16); }
    // The ends of the aisles.
    for (const [a, b, hi] of [[10.5, 6.6, 1], [-8.4, -13.7, -1]]) { const e = wall([u + 0.4, Math.max(a, b)], [u + 0.4, Math.min(a, b)], LOW + 1, 49.6, 1.2, [W(Math.abs(a - b) / 2, 1.3, 43.8, 46.8)]); const L = e.L; for (const s of [e.f, e.g]) { const right = (s === e.f) === (hi > 0); k.slab(S.plaster, s, right ? [[0, 49.6], [L, 49.6], [L, 52]] : [[0, 49.6], [L, 49.6], [0, 52]], -0.5, 0); } }
  }

  // ---------- The two arms of the church, each with a roofed row of chapels ----------
  for (const g of [1, -1]) {
    const [near, end] = g > 0 ? [5, 18.6] : [-7, -20.4], L = Math.abs(end - near), tiers = [L * 0.3, L * 0.7].flatMap((u) => [W(u, 1.6, 45, 48.4), W(u, 1.6, 52, 55)]), p = (a, b) => (g > 0 ? [a, b] : [b, a]);
    const w = wall(...p([-8.4, end], [-8.4, near]), LOW + 1, 56, 1.4, g > 0 ? tiers : tiers.filter((h) => h.y0 > 50), { rough: 0.5 }); pier(w.f, L / 2, 1.1, LOW + 1, 55.4, 0.35);
    wall(...p([1.9, near], [1.9, end]), G - 0.6, 56.2, 1.4, [...bays(0, L, 3).map((u) => W(u, 3, G - 0.6, 47.4, { rise: 2 })), ...bays(0, L, 3).map((u) => W(u, 1.4, 52.9, 55.2))], { rough: 0.4 });
    const e = wall(...(g > 0 ? [[3, end - 0.6], [-9, end - 0.6]] : [[-9, end + 0.6], [3, end + 0.6]]), LOW + 1, 56, 1.4, [...bays(1.8, 10.2, 3).flatMap((u) => [W(u, 1.4, 48.4, 51.8), W(u, 1.2, 53, 55.6)]), ...(g > 0 ? [W(2.8, 1.5, 41.5, 45), W(9.2, 1.5, 41.5, 45)] : [])], { rough: 0.3 });
    for (const s of [e.f, e.g]) { k.slab(S.stone, s, [[1.6, 56], [5.2, 56], [5.2, 59], [3.6, 57.9]], -0.7, 0); k.slab(S.stone, s, [[6.8, 56], [10.4, 56], [8.4, 57.9], [6.8, 59]], -0.7, 0); k.slab(S.stone, s, [[5.2, 57.8], [6, 58.6], [6.8, 57.8], [6.8, 59.2], [6, 60.2], [5.2, 59.2]], -0.7, 0); }
    k.square(S.trim, -3, e.f.plan(6, -0.7)[1], [[0.3, 60], [0.22, 61.6], [0.05, 62.3]]); d.band(e.f, 0, 12, 47.6, 47.85, 0.18, S.trim); d.band(e.f, 0, 12, 52.2, 52.4, 0.18, S.trim);
    for (const u of [-8.3, 2.3]) { const v = end - g * 0.7; d.box(S.stone, u - 1.1, u + 1.1, v - 1.1, v + 1.1, LOW + 1, 56.2); turret(u, v, 0.95, 56.2, 59.4, 0.9); }
    const [c0, c1] = [Math.min(near, end), Math.max(near, end)], cw = wall([8.4, c0 + 0.5], [8.4, c1 - 0.5], LOW + 1, 49.2, 1, bays(0, L - 1, 3).map((u) => W(u, 1.3, 43, 46.2)), {}); for (const u of [0.6, (L - 1) / 3, ((L - 1) * 2) / 3, L - 1.6]) pier(cw.f, u, 1, LOW + 1, 48.8, 0.4);
    for (const v of [c0 + 0.5, c1 - 0.5]) { const s = wall([v < near ? 2.4 : 8.9, v], [v < near ? 8.9 : 2.4, v], LOW + 1, 49.2, 0.9); for (const q of [s.f, s.g]) k.slab(S.stone, q, Math.abs(q.plan(0)[0] - 2.4) < 1 ? [[0, 49.2], [6.5, 49.2], [0, 51.5]] : [[0, 49.2], [6.5, 49.2], [6.5, 51.5]], -0.45, 0); }
    d.roof(S.slate, [9.4, c0, 49.1], [9.4, c1, 49.1], [2.6, c1, 51.8], [2.6, c0, 51.8]);
  }

  // ---------- The choir, with its new roof and large east window ----------
  { const [v0, v1] = [-6.4, 5.4], c = -0.5; for (const [a, b] of [[[3, v0 + 0.6], [16.6, v0 + 0.6]], [[16.6, v1 - 0.6], [3, v1 - 0.6]]]) { const w = wall(a, b, LOW + 1, 57.2, 1.3, (a[0] < b[0] ? [8.6, 11.8] : [1.8, 5]).flatMap((u) => [W(u, 1.4, 44.6, 48), W(u, 1.4, 51.4, 55)])); d.cornice(w.f, 0, w.L, 57.4, { out: 0.35, h: 0.5, m: S.trim, teeth: 0.7 }); pier(w.f, a[0] < b[0] ? 10.2 : 3.4, 1.2, LOW + 1, 56.6, 0.4); }
    const w = wall([16, v0], [16, v1], LOW + 1, 57.2, 1.5, [W(5.9, 5, 45.6, 54.6, { rise: 3.4 })]); for (const s of [w.f, w.g]) k.slab(S.stone, s, [[0, 57.2], [11.8, 57.2], [5.9, 61.5]], -0.75, 0);
    for (let i = 1; i < 5; i++) d.box(S.trim, 15.8, 16, v0 + 3.4 + i - 0.09, v0 + 3.4 + i + 0.09, 45.6, 52.5 + (i === 2 || i === 3 ? 1.2 : 0)); d.box(S.trim, 15.8, 16, v0 + 3.4, v0 + 8.4, 50.6, 50.8);
    d.ridged(S.slate, 2.6, 15.3, v0 - 0.3, v1 + 0.3, 57.3, 61.2, { along: "u", wall: S.stone, over: 0.2 }); for (const v of [v0 + 0.7, v1 - 0.7]) { d.box(S.stone, 15, 17.4, v - 1.2, v + 1.2, LOW + 1, 57.4); turret(16.2, v, 1, 57.4, 61.2, 1.4); } }

  // ---------- The crossing: its south side still stands to full height, and the others are broken ----------
  { const T = 75.6, S0 = wall([-9.2, -6.2], [3.2, -6.2], G - 0.6, 74.6, 1.8, [W(6.2, 7.4, G - 0.6, 53, { rise: 5.2 }), W(3.9, 1.5, 58.8, 62.4), W(6.2, 1.5, 58.8, 62.4), W(8.5, 1.5, 58.8, 62.4), W(6.2, 4.4, 65.4, 72.2, { rise: 2.4 })], { rough: 1 });
    for (const y of [56.8, 57.9, 64.2, 73.4]) d.band(S0.f, 0, S0.L, y, y + 0.3, 0.2, S.trim); for (const u of [0.7, S0.L - 0.7]) for (const s of [S0.f, S0.g]) k.block(S.stone, s, u - 0.7, u + 0.7, 56, T, 0, 0.35);
    // Tracery hangs in the top of the great window.
    for (const u of [4.9, 6.2, 7.5]) k.block(S.trim, S0.f, u - 0.1, u + 0.1, 65.4, u === 6.2 ? 72 : 71.4, -1, -0.8);
    // The eastern side steps down to the north, and a stump of the western one is left.
    const E = (a, b, y1, holes = [], o = {}) => wall([2.3, a], [2.3, b], G - 0.6, y1, 1.7, holes, { rough: 0.9, ...o }); E(-7, -4.6, T - 0.4); wall([2.3, -4.6], [2.3, -2.6], 53, 70, 1.7, [], { rough: 1.4 }); wall([2.3, -2.6], [2.3, 0], 53, 66, 1.7, [W(1.3, 1.2, 58.8, 62.4)], { rough: 1.2 }); wall([2.3, 0], [2.3, 5.2], 53, 64, 1.7, [W(1.3, 1.2, 58.8, 62.4), W(3.6, 1.2, 58.8, 62.4)], { rough: 1.6 }); wall([2.3, -4.6], [2.3, 4], G - 0.6, 53, 1.7, [W(4.3, 7.4, G - 0.6, 52.6, { rise: 5.2 })], {});
    wall([-8.4, -4.2], [-8.4, -7], G - 0.6, 71.5, 1.7, [], { rough: 2 }); wall([-8.4, 5.2], [-8.4, 2.8], G - 0.6, 58.4, 1.7, [], { rough: 1.4 }); wall([3, 4.4], [-9, 4.4], G - 0.6, 56.8, 1.7, [W(6, 7.4, G - 0.6, 53, { rise: 5.2 })], { rough: 2.4 }); }

  // ---------- Around the cloister, and the ranges south of it ----------
  const low = (a, b, y1, holes = [], rough = 1.2, t = 1, y0 = LOW) => wall(a, b, y0, y1, t, holes, { rough, frame: 0.14, rubble: true });
  low([-52.4, -14], [-52.4, -47], 46.4, bays(2, 31, 6).map((u) => W(u, 1.1, 41.4, 43.6)), 1.6); low([-52.4, -47], [-52.4, -67.6], 45, bays(1.5, 19, 4).map((u) => W(u, 1.1, 40.6, 43)), 1.8);
  low([-51.8, -47.4], [-30, -47.4], 44.6, [W(5, 1.6, 38.6, 41.6), W(17, 1.6, 38.6, 41.6)], 1.8); low([-30, -47.4], [-8.4, -47.4], 45.6, [W(3.4, 1.8, 38.6, 42), W(10.6, 2.6, 38.6, 43), W(17.6, 1.6, 38.6, 41.6)], 1.6); low([-51.8, -58.4], [-30.2, -58.4], 45.4, bays(1, 20, 4).map((u) => W(u, 1.3, 40.4, 43.4)), 1.2);
  low([-29.8, -47.4], [-29.8, -74.8], 46, bays(1.5, 25, 5).map((u) => W(u, 1.4, 40.6, 44.2)), 2.4); low([-18.8, -57.6], [-18.8, -64], 43, [], 1.8); low([-18.8, -67], [-18.8, -73], 40.6, [], 1.6); low([-19, -57.4], [-14.4, -57.4], 40.8, [], 0.8);
  // The eastern range still has a flat floor over its rooms, and the chapter house beside it.
  low([-8.2, -20], [-8.2, -47.4], 47.4, [W(5.2, 2, G - 1, 42.4), W(9.4, 3, G - 1, 43.4), W(13.4, 3, G - 1, 43.4), W(18.4, 1.8, G - 1, 42.2), W(23, 1.8, G - 1, 42.2)], 1.2); low([-8.2, -47.4], [-8.2, -71], 45.4, bays(1, 23, 5).map((u) => W(u, 1.3, 41, 43.6)), 2.6); low([2.9, -57], [2.9, -36.4], 46.8, bays(1, 20, 5).map((u) => W(u, 1.3, 41.4, 44)), 1.4); low([2.9, -36.4], [2.9, -20], 47.4, [], 1);
  k.lid(S.grass, box(-7.8, 2.6, -47.6, -20.8), 45.25); k.lid(S.dark, box(-7.8, 2.6, -47.6, -20.8), 44.9, true); low([2.9, -47.8], [-8, -47.8], 45.2, [W(5.4, 1.6, 38.4, 41.6)], 0.4);
  low([14, -36], [14, -23.4], 46.6, bays(1, 11.6, 3).map((u) => W(u, 1.5, 41.4, 44.6)), 0.8); low([2.9, -36], [14, -36], 46.6, bays(1, 10.4, 2).map((u) => W(u, 1.5, 41.4, 44.6)), 0.8); low([14, -23.4], [2.9, -23.4], 46.6, [], 0.8); k.lid(S.grass, box(3.2, 13.6, -35.6, -23.8), 46.35);
  // The abbot's house and the infirmary.
  low([-7.4, -77], [4, -77], 44.2, [W(3, 1, 39.6, 41.6), W(8.4, 1, 39.6, 41.6)], 0.3); low([4, -71.4], [-7.4, -71.4], 45, [W(5.6, 1.4, 37.6, 40.6)], 0.4); low([-7.4, -71.4], [-7.4, -84], 44.2, [], 0.6); low([4, -77], [4, -71.4], 44.4, [], 0.4); d.roof(S.slate, [-7.8, -77.4, 44.2], [4.4, -77.4, 44.2], [4.4, -71, 45.2], [-7.8, -71, 45.2]);
  low([-7.4, -80.6], [4, -80.6], 41.6, [], 0.8); low([-7.4, -84.4], [4.4, -84.4], 39.4, [], 0.8); low([4, -84.4], [4, -77], 42.4, [], 1); low([6.6, -78], [20.6, -80], 42.8, [W(4, 1, 39.4, 41.4), W(9, 1, 39.4, 41.4)], 1); low([6.6, -84.4], [6.6, -78], 41.8, [], 1); low([6.6, -84.4], [20.6, -87], 42, [W(5, 1, 38.8, 40.8)], 1.2); low([20.6, -87.4], [20.6, -79.6], 44, [W(3.8, 1.4, 38.4, 41.4)], 2.4);
}, {
  zero: 39.93, turn: -16.2, building: "w156853488", id: "kirkstall-abbey", name: "Kirkstall Abbey", at: [53.820955, -1.606195], open: true,
  notes: "Plan and heights are from the Environment Agency's laser scan. The windows and the west front are estimated from photos, and the windows of the ranges around the cloister are guesses. The broken tops of the walls are uneven at random.",
});
