// Draws Mansion House: six giant columns under a carved gable, tall arched windows on the sides, and an attic with a railing.
//   node site/scripts/art/london-mansion-house.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, bays, box, landmark, moved, side, within } from "./london-kit.mjs";

const ZERO = 12.97, STREET = 15.4, LOW = 12.8, BASE = 20, CAP = 30, LEDGE = 32.4, ATTIC = 35.6; // The map's ground, the street, the top of the rough stone floor, the columns' top, the main cornice, and the attic's cornice.
const B = { ...M, stone: "stone #cbc4b5", trim: "stone #d8d2c4", block: "ashlar #b9b2a4", blue: "paint #3a4a63" };

await landmark((d) => {
  const { k } = d, [W, E, S, N, A] = [-16, 14, -32.8, 28.6, 22.4];
  /** The rough stone ground floor, with round-topped windows. */
  const base = (f, at, e, wide = 1.3) => { const holes = at.map((u) => d.hole(f, u, wide, STREET + 0.9, 17.9, { arch: true, cols: 3, rows: 3 })); k.wall(B.stone, f, 0, f.long, LOW, BASE - 0.4, 0, holes); d.courses(B.block, f, 0, f.long, STREET, BASE - 0.5, { pitch: 0.62, joint: 0.1, out: 0.08, holes }); d.band(f, 0, f.long, BASE - 0.4, BASE, 0.28, B.trim, e); };
  const beam = (f, e) => { d.band(f, 0, f.long, CAP, CAP + 0.7, 0.12, B.trim, e); k.pane(B.stone, f, 0, f.long, CAP, LEDGE - 0.8, 0.06); d.cornice(f, 0, f.long, LEDGE, { out: 0.95, h: 0.9, m: B.trim, teeth: 0.55, ends: e }); };
  const pilasters = (f, list) => { for (const u of list) d.pilaster(f, u, 1, BASE, CAP, { cap: "leaf", m: B.stone, trim: B.trim, out: 0.35 }); };
  const rows = (at) => [{ y: [21.4, 24], w: 1.4, at, rows: 5, m: B.trim, hood: "seg" }, { y: [26.4, 28.8], w: 1.4, at, rows: 4, m: B.trim }];
  /** A side: two ends that stand forward, each with a giant window that breaks through the cornice, and a plainer middle. */
  const flank = (f) => {
    const L = f.long, end = 14.6, g = moved(f, 0.7);
    for (const [a, b] of [[0, end], [L - end, L]]) {
      const sub = side(g.plan(a), g.plan(b)), m = sub.long / 2, e = [1, 1]; base(sub, [], e);
      k.hoop(B.trim, sub, [m, 17.2], [[1.95, 0.05], [1.95, 0.25], [1.6, 0.25], [1.6, 0.1]], 16, 0, 0.5); k.pane(B.blue, sub, m - 1.6, m + 1.6, STREET + 0.6, 17.2, 0.1); k.hoop(B.blue, sub, [m, 17.2], [[1.6, 0.1], [0.01, 0.1]], 16, 0, 0.5);
      const low = d.hole(sub, m, 1.5, 21.2, 24, { arch: true, cols: 3, rows: 6 }), big = d.hole(sub, m, 3, 26.2, 32, { arch: true, cols: 5, rows: 9, deep: 0.5 }), sideWin = [-1.5, 1.5].map((q) => d.hole(sub, m + q, 0.7, 21.2, 23.6, { cols: 1, rows: 5 })), blank = [m - 5, m + 5].flatMap((u) => [d.hole(sub, u, 1.3, 21.4, 24, { fill: d.plain(B.stone), arch: true, deep: 0.25 }), d.hole(sub, u, 1.3, 26.4, 28.8, { fill: d.plain(B.stone), deep: 0.2 })]);
      k.wall(B.stone, sub, 0, sub.long, BASE, 34.2, 0, [low, big, ...sideWin, ...blank]); for (const h of [low, ...sideWin]) d.dress(sub, h, 0, { m: B.trim }); d.dress(sub, big, 0, { m: B.trim, frame: 0.5, key: 0.5 }); for (const h of blank) d.dress(sub, h, 0, { m: B.trim }); d.balustrade(sub, m - 1.7, m + 1.7, 25, 26.1, { d0: 0, d1: 0.4, m: B.trim }); pilasters(sub, [m - 6.6, m - 3.5, m - 2.35, m + 2.35, m + 3.5, m + 6.6]);
      for (const [p, q] of [[0, m - 1.9], [m + 1.9, sub.long]]) { const s = side(sub.plan(p), sub.plan(q)); beam(s, [p ? 0 : 1, p ? 1 : 0]); } d.band(sub, 0, sub.long, 34.2, 34.6, 0.2, B.trim, e); k.lid(B.lead, [sub.plan(0), sub.plan(sub.long), f.plan(b, -2), f.plan(a, -2)], 34.62);
      const cap = [sub.plan(0), sub.plan(sub.long), f.plan(b, -2), f.plan(a, -2)]; for (const w of around(cap).slice(1)) k.pane(B.stone, w, 0, w.long, LEDGE - 0.1, 34.6, 0);
      for (const [p, q] of [[g.plan(b), f.plan(b)], [f.plan(a), g.plan(a)]]) { const r = side(p, q); k.pane(B.stone, r, 0, r.long, LOW, 34.4, 0); d.cornice(r, 0, r.long, LEDGE, { out: 0.95, h: 0.9, m: B.trim, ends: [0, 0] }); }
    }
    const sub = side(f.plan(end), f.plan(L - end)), at = bays(0.8, sub.long - 0.8, 9), e = [-1, -1]; base(sub, at, e); d.front(sub, 0, sub.long, BASE, CAP, rows(at), { m: B.stone }); d.band(sub, 0, sub.long, 25.2, 25.5, 0.2, B.trim, e); beam(sub, e);
  };
  flank(side([W, N], [W, S])); flank(side([E, S], [E, N]));
  { const f = side([W, S], [E, S]), at = bays(1, f.long - 1, 7); base(f, at, [1, 1]); d.front(f, 0, f.long, BASE, CAP, rows(at), { m: B.stone }); beam(f, [1, 1]); }

  // ---------- The front: six columns on a high base, with steps on both sides ----------
  { const f = side([E, N], [W, N]), c = 14.8, half = 9.8, deep = 4, at = [c - 12.7, ...bays(c - half + 0.9, c + half - 0.9, 5), c + 12.7]; base(f, [at[0], at[6]], [1, 1]); d.front(f, 0, f.long, BASE, CAP, rows(at), { m: B.stone }); beam(f, [1, 1]); pilasters(f, [0.7, 4.2, c - half + 0.5, c + half - 0.5, f.long - 4.2, f.long - 0.7]);
    const g = side(f.plan(c - half, deep), f.plan(c + half, deep)), sides = [side(f.plan(c - half), f.plan(c - half, deep)), side(f.plan(c + half, deep), f.plan(c + half))]; base(g, bays(0.9, g.long - 0.9, 5), [1, 1], 1.4); for (const s of sides) base(s, [], [1, 1]); k.lid(B.trim, [g.plan(0), g.plan(g.long), f.plan(c + half), f.plan(c - half)], BASE);
    for (let i = 0; i < 6; i++) d.column(g, 0.9 + ((g.long - 1.8) * i) / 5, -0.85, BASE, CAP, 0.62, { cap: "leaf", m: B.stone, trim: B.trim, n: 20 }); for (const s of [0.9, g.long - 0.9]) d.column(g, s, -deep + 0.75, BASE, CAP, 0.6, { cap: "leaf", m: B.stone, trim: B.trim, n: 16 }); for (let i = 0; i < 5; i++) { const u = 0.9 + ((g.long - 1.8) * (i + 0.5)) / 5; d.balustrade(g, u - 1.1, u + 1.1, BASE, 21, { m: B.trim, piers: false }); }
    for (const s of [g, ...sides]) { k.block(B.stone, s, 0, s.long, CAP, LEDGE - 0.6, -1.4, 0); d.cornice(s, 0, s.long, LEDGE, { out: 0.95, h: 0.9, m: B.trim, teeth: 0.55, ends: [1, 1] }); d.band(s, 0, s.long, CAP + 0.65, CAP + 0.8, 0.1, B.trim, [1, 1]); } k.s.quad(B.trim, ...[[0, 0], [0, -deep], [g.long, -deep], [g.long, 0]].map(([u, e]) => g.at(u, CAP + 0.05, e)));
    d.pediment(g, g.long / 2, half, LEDGE, 3.5, -1.2, 0.1, { m: B.stone, trim: B.trim, thick: 0.55, out: 0.85, teeth: 0.55 }); for (const [u, h] of [[-4.6, 0.9], [-3, 1.4], [-1.4, 1.8], [0, 2.3], [1.4, 1.8], [3, 1.4], [4.6, 0.9]]) { const [x, , z] = g.at(g.long / 2 + u, 0, 0.25); d.figure(x, -z, LEDGE + 0.1, h, B.trim); }
    { const [a, b] = [g.plan(0)[0], g.plan(g.long)[0]]; d.ridged(B.lead, Math.min(a, b) - 0.6, Math.max(a, b) + 0.6, A, N + deep, LEDGE + 0.02, 35.8, { along: "v", wall: B.stone }); }
    for (const [u0, u1, s] of [[c - half - 4.4, c - half, 1], [c + half, c + half + 4.4, -1]]) for (let i = 0; i < 14; i++) { const t = (i + 1) / 14, y = STREET + (BASE - STREET) * t; k.block(B.trim, f, s > 0 ? u0 + (u1 - u0) * (i / 14) : u0, s > 0 ? u1 : u1 - (u1 - u0) * (i / 14), LOW, y, 0.4, 2.2); } }

  // ---------- The attic, the court and the roofs ----------
  const plan = box(W + 0.5, E - 0.5, S + 0.6, A), court = box(-6, 5, -7.6, 6.4); k.lid(B.lead, box(W, E, S, N), LEDGE - 0.02);
  for (const f of around(plan)) { const n = Math.round(f.long / 4.1), at = bays(0, f.long, n); d.front(f, 0, f.long, LEDGE - 0.1, ATTIC - 0.3, [{ y: [33, 34.6], w: 1.3, at, rows: 3, m: B.trim }], { m: B.stone }); for (const u of bays(-2.05, f.long + 2.05, n + 1)) k.block(B.trim, f, Math.max(0, u - 0.45), Math.min(f.long, u + 0.45), LEDGE, ATTIC - 0.3, 0, 0.15); d.cornice(f, 0, f.long, ATTIC, { out: 0.4, h: 0.4, m: B.trim, ends: [1, 1] }); d.balustrade(f, 0, f.long, ATTIC, 36.6, { every: 4.1, m: B.trim }); }
  d.deck(B.lead, plan, [court], ATTIC); for (const f of within(court)) { const at = bays(0, f.long, 3); d.front(f, 0, f.long, 26.2, ATTIC, [{ y: [27.6, 30], w: 1.3, at, rows: 4, m: B.trim }, { y: [32, 33.8], w: 1.3, at, rows: 3, m: B.trim }], { m: B.stone }); } d.k.lid(B.lead, court, 26.2); d.box(B.glass, -3, 2, -4.6, 3.4, 26.2, 27.2);
  d.ridged(B.slate, W + 2.6, E - 2.6, 13, 21, ATTIC, 37, { along: "u", hip: 2.4 }); d.ridged(B.slate, W + 2.6, E - 2.6, -29, -16, ATTIC, 37.2, { along: "u", hip: 3 }); d.box(B.lead, 7, 12, -7, 7.6, ATTIC, 37.4); for (const [u, v] of [[-6, 7.6], [3.6, 7.6], [-12, 8.4], [-9.6, -10.4], [9.4, -13], [-3, -13.4]]) d.chimney(u, v, 2.4, 1, ATTIC - 0.2, 38.5, { m: B.stone }); d.pole(-1, 21, ATTIC, 50);
}, {
  zero: ZERO, turn: -19.61, building: "w33695114", id: "mansion-house", name: "Mansion House", at: [51.512979, -0.089477], notes: "Plan and heights are from the Environment Agency's laser scans. The fronts are estimated from photos. The carving in the gable is simplified, and the flag is left out.",
});
