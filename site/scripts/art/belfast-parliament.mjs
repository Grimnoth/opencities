// Draws Parliament Buildings at Stormont: a long front of pale Portland stone, six tall columns in the middle, and Britannia between two lions on top.
//   node site/scripts/art/belfast-parliament.mjs places/gb/belfast
// Plan and heights: Belfast's laser scan of 2013. Front and west side: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { CITY } from "../../../packages/opencities/src/builder/belfast.mjs";
import { groundAt } from "./belfast-ground.mjs";
import { M, around, bays, box, grow, landmark, moved, side, within } from "./london-kit.mjs";

// Heights are meters above the terrace, which is 82.2 m above the sea. The front looks down the avenue, toward -v.
const B = { ...M, stone: "stone #cdc2aa", block: "ashlar #c2b79f", trim: "stone #d6ccb6", dark: "stone #afa48f", slate: "slate #5b6067" }, TERRACE = 82.2, AT = [54.605004, -5.832057];
const LOW = -1.5, BASE = 5.6, CAP = 18.3, LEDGE = 20, RAIL = 22, STEP = 3.97;

await landmark((d) => {
  const { k } = d;
  /** The bronze-dark ground floor of large stones, with a band over it. */
  const base = (f, at, more = [], ends = [0, 0]) => { const holes = [...at.map((u) => d.hole(f, u, 1.35, 1.2, 3.9, { cols: 3, rows: 4 })), ...more]; k.wall(B.stone, f, 0, f.long, LOW, BASE, 0, holes); d.courses(B.block, f, 0, f.long, 0.6, BASE - 0.75, { pitch: 0.7, out: 0.09, holes }); d.band(f, 0, f.long, 0, 0.6, 0.25, B.trim, ends); d.band(f, 0, f.long, BASE - 0.7, BASE - 0.1, 0.4, B.trim, ends); };
  const rows = (at, w = 1.35) => [{ y: [6.6, 9.8], w, at, cols: 3, rows: 6, hood: "flat", frame: 0.12, m: B.trim }, { y: [11.5, 13.7], w, at, cols: 3, rows: 4, frame: 0.1, m: B.trim }, { y: [15.2, 17.2], w, at, cols: 3, rows: 4, frame: 0.1, m: B.trim }];
  const ledges = (f, ends = [0, 0]) => { d.band(f, 0, f.long, CAP - 0.35, CAP, 0.15, B.trim, ends); d.cornice(f, 0, f.long, LEDGE, { out: 0.95, h: 1, m: B.trim, teeth: 0.6, ends }); d.parapet(f, 0, f.long, LEDGE, RAIL, { m: B.stone, cap: B.trim, d0: -0.6 }); d.curb(B.stone, f, 0, f.long, 17.6, LEDGE + 0.02, -0.6, -0.05); };
  const wall = (f, at, { ends, plain = false } = {}) => { base(f, at, [], ends); d.front(f, 0, f.long, BASE, CAP, rows(at)); k.pane(B.stone, f, 0, f.long, CAP, LEDGE, 0.02); ledges(f, ends); if (!plain) for (const u of at) d.balustrade(f, u - 1.05, u + 1.05, BASE - 0.1, 6.5, { every: 9, d0: 0.05, d1: 0.36, gap: 0.42 }); };

  // ---------- The long front ----------
  const F = -26, E = 55.2, N = 25.8, MID = 15.4;
  const spots = (f, a, b) => Array.from({ length: 27 }, (_, i) => (i - 13) * STEP).filter((u) => u > a && u < b).map((u) => (f.t[0] > 0 ? u - f.plan(0)[0] : f.plan(0)[0] - u));
  for (const [a, b, ends] of [[-E, -MID, [1, 0]], [MID, E, [0, 1]]]) { const f = side([a, F], [b, F]); wall(f, spots(f, a, b), { ends, plain: true }); const at = spots(f, a, b); for (const u of [at[1] + STEP * 3, at[1] + STEP * 5]) if (u < f.long) d.balustrade(f, u - 1.4, u + STEP + 1.4 > f.long ? f.long : u + 1.4, BASE - 0.1, 6.5, { every: 9, d0: 0.05, d1: 0.4, gap: 0.42 }); }
  // The middle stands a little forward. Its wall behind the columns has five windows, and one more at each side.
  {
    const f = side([-MID, F - 0.6], [MID, F - 0.6]), m = f.long / 2, at = [-3, -2, -1, 0, 1, 2, 3].map((i) => m + i * STEP), doors = at.slice(1, 6);
    base(f, [at[0], at[6]], doors.map((u) => d.hole(f, u, 2, 0, 4.2, { fill: d.plain(B.door), deep: 0.5 })), [1, 1]);
    d.front(f, 0, f.long, BASE, CAP, rows(at).map((r, i) => (i ? r : { ...r, hood: "tri" }))); k.pane(B.stone, f, 0, f.long, CAP, LEDGE, 0.02); ledges(f, [1, 1]);
    for (const w of [side([-MID, F], [-MID, F - 0.6]), side([MID, F - 0.6], [MID, F])]) k.pane(B.stone, w, 0, w.long, LOW, RAIL, 0);
  }
  // The porch: square piers below, six fluted columns above, and carved figures under the gable.
  {
    const P = 11.1, V = -31.9, f = side([-P, V], [P, V]), m = f.long / 2, piers = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((i) => m + i * STEP);
    for (const u of piers) { d.box(B.stone, u - P - 0.95, u - P + 0.95, V, V + 1.9, LOW, 4.4); d.courses(B.block, f, u - 0.95, u + 0.95, 0.2, 4.3, { pitch: 0.7, out: 0.08 }); d.box(B.stone, u - P - 0.6, u - P + 0.6, V + 1.9, F - 0.4, 4, 4.4); }
    d.prism(B.stone, B.dark, box(-P, P, V, F - 0.4), 4.4, BASE); k.lid(B.trim, box(-P, P, V, F - 0.4), 4.4, true); for (const [g, ends] of [[f, [1, 1]], [side([P, V], [P, F - 0.6]), [1, 0]], [side([-P, F - 0.6], [-P, V]), [0, 1]]]) { d.band(g, 0, g.long, BASE - 0.7, BASE - 0.1, 0.4, B.trim, ends); d.balustrade(g, 0.3, g.long - 0.3, BASE, 6.45, { every: STEP, d0: -0.4, d1: -0.05 }); }
    for (const u of piers) d.column(f, u, -1, BASE, 17.7, 0.72, { cap: "ionic", trim: B.trim, m: B.stone, n: 20 });
    for (const u of [piers[0], piers[5]]) d.pilaster(side([-MID, F - 0.6], [MID, F - 0.6]), u - P + MID, 1.35, BASE, 17.7, { cap: "ionic", trim: B.trim, m: B.stone, out: 0.3 });
    const top = box(-P, P, V + 0.25, F - 0.5); d.prism(B.stone, null, top, 17.7, LEDGE - 0.3); k.lid(B.trim, top, 17.7, true);
    for (const [g, ends] of [[side([-P, V + 0.25], [P, V + 0.25]), [1, 1]], [side([P, V + 0.25], [P, F - 0.6]), [1, 0]], [side([-P, F - 0.6], [-P, V + 0.25]), [0, 1]]]) { d.band(g, 0, g.long, 18.35, 18.6, 0.14, B.trim, ends); d.cornice(g, 0, g.long, LEDGE, { out: 0.9, h: 1, m: B.trim, teeth: 0.6, ends }); }
    const g = moved(f, -0.25); d.pediment(g, m, P, LEDGE, 3.7, -1, 0.05, { out: 0.9, teeth: 0.7, m: B.stone, trim: B.trim, thick: 0.6 });
    // The group in the gable, as low shapes that grow toward the middle.
    for (let i = -7; i <= 7; i++) { const h = 3.4 * (1 - Math.abs(i) / 9.4) - 0.35, u = m + i * 1.08; k.slab(B.trim, g, [[u - 0.38, LEDGE + 0.08], [u + 0.38, LEDGE + 0.08], [u + 0.26, LEDGE + h * 0.75], [u, LEDGE + h], [u - 0.26, LEDGE + h * 0.75]], 0, 0.45); }
    for (const e of [-1, 1]) d.roof(B.lead, [0, V, 24.1], [e * (P + 0.8), V, LEDGE - 0.1], [e * (P + 0.8), F, LEDGE - 0.1], [0, F, 24.1]);
    for (let i = -5; i <= 5; i++) d.ball(i * 2.05, V - 0.3, 23.75 - Math.abs(i) * 0.67, 0.24, B.trim, 6);
  }

  // ---------- The tall block over the middle, with Britannia ----------
  {
    const q = box(-14.8, 14.8, F - 0.3, -14.4); d.prism(B.stone, B.lead, q, 18, 26.4);
    for (const f of around(q)) { d.band(f, 0, f.long, 24.4, 24.7, 0.15, B.trim, [1, 1]); k.row(B.trim, f, 0.4, f.long - 0.4, 1.5, 0.7, 24.95, 25.8, 0, 0.14); d.cornice(f, 0, f.long, 26.9, { out: 0.8, h: 0.9, m: B.trim, teeth: 0.7, ends: [1, 1] }); d.parapet(f, 0, f.long, 26.9, 28.3, { m: B.stone, cap: B.trim, d0: -0.6 }); for (const u of bays(0, f.long, Math.round(f.long / 1.35))) d.curb(B.trim, f, u - 0.25, u + 0.25, 28.28, 28.75, -0.45, -0.05); }
    k.lid(B.lead, grow(q, -0.5), 27);
    d.prism(B.stone, B.trim, box(-2.7, 2.7, F - 0.5, F + 2.2), 26.9, 29.4); d.prism(B.trim, B.trim, box(-1.1, 1.1, F - 0.2, F + 1.7), 29.4, 30.3); d.figure(0, F + 0.7, 30.3, 3.9, B.trim); d.bar(B.trim, [0.9, F + 0.3, 30.3], [0.9, F + 0.3, 34.4], 0.06);
    // A lion at each side.
    for (const e of [-1, 1]) { const x = e * 2; d.limb(B.trim, [x, F + 1.8, 29.75], [x, F + 0.5, 30.5], 0.42, 0.36); d.limb(B.trim, [x, F + 0.6, 30.3], [x, F + 0.1, 30.95], 0.36, 0.3); d.ball(x, F - 0.05, 30.75, 0.3, B.trim); for (const v of [-0.2, 0.2]) d.limb(B.trim, [x + v, F + 0.15, 30.5], [x + v, F, 29.4], 0.11); }
    for (const u of [-6.8, 6.8]) d.pole(u, F + 4, 27, 38);
  }

  // ---------- The sides, with columns set between two blocks ----------
  for (const e of [-1, 1]) {
    const at3 = (f) => bays(0.6, f.long - 0.6, 3), x = e * E, y = e * (E + 1.7), run = (u0, v0, v1) => (e > 0 ? side([u0, v0], [u0, v1]) : side([u0, v1], [u0, v0]));
    for (const [v0, v1, ends] of [[F, -14.4, e > 0 ? [1, 0] : [0, 1]], [14.2, N, e > 0 ? [0, 1] : [1, 0]]]) { const f = run(x, v0, v1); wall(f, at3(f), { ends, plain: true }); }
    const f = run(y, -14.4, 14.2), m = f.long / 2, at = bays(0, f.long, 7), inner = at.slice(1, 6);
    base(f, at, [], [1, 1]); for (const [a, b, u] of [[0, at[1] - 2.04, at[0]], [at[5] + 2.04, f.long, at[6]]]) d.front(f, a, b, BASE, CAP, rows([u]));
    const g = moved(f, -1.5); d.front(g, at[1] - 2.04, at[5] + 2.04, BASE, CAP, rows(inner)); k.lid(B.trim, [f.plan(at[1] - 2.04, -1.5), f.plan(at[1] - 2.04), f.plan(at[5] + 2.04), f.plan(at[5] + 2.04, -1.5)].reverse(), BASE); k.lid(B.trim, [f.plan(at[1] - 2.04, -1.5), f.plan(at[1] - 2.04), f.plan(at[5] + 2.04), f.plan(at[5] + 2.04, -1.5)].reverse(), CAP - 0.6, true);
    for (const [a, b] of [[at[1] - 2.44, at[1] - 2.04], [at[5] + 2.04, at[5] + 2.44]]) d.curb(B.stone, f, a, b, BASE, CAP, -1.6, -0.02);
    k.pane(B.stone, f, at[1] - 2.04, at[5] + 2.04, CAP - 0.6, CAP, 0.01); for (let i = 0; i <= 5; i++) d.column(f, Math.min(at[5] + 1.5, Math.max(at[1] - 1.5, at[1] - 2.04 + i * 4.086)), -0.7, BASE, CAP - 0.6, 0.6, { cap: "ionic", trim: B.trim, m: B.stone, n: 16 });
    k.pane(B.stone, f, 0, f.long, CAP, LEDGE, 0.02); ledges(f, [1, 1]); for (const v of [-14.4, 14.2]) { const s = (v < 0) === (e > 0) ? side([x, v], [y, v]) : side([y, v], [x, v]); k.pane(B.stone, s, 0, s.long, LOW, RAIL, 0); }
    d.box(B.lead, Math.min(x, y) - (e > 0 ? 6.5 : 0), Math.max(x, y) + (e < 0 ? 6.5 : 0), -13.8, 13.6, 17.5, 18.05);
    d.prism(B.stone, B.lead, box(e * 51 - 3.3, e * 51 + 3.3, -5, 6), 18, 23.2);
  }

  // ---------- The back ----------
  { const f = side([E, N], [11.4, N]), g = side([-11.4, N], [-E, N]), h = side([11.4, N + 2.2], [-11.4, N + 2.2]); for (const [w, a, b, ends] of [[f, 11.4, E, [1, 0]], [g, -E, -11.4, [0, 1]]]) wall(w, spots(w, a, b), { ends, plain: true }); wall(h, bays(0, h.long, 5), { ends: [1, 1], plain: true }); for (const w of [side([11.4, N], [11.4, N + 2.2]), side([-11.4, N + 2.2], [-11.4, N])]) k.pane(B.stone, w, 0, w.long, LOW, RAIL, 0); d.box(B.lead, -11, 11, 16, N + 1.8, 18, 22.8); }

  // ---------- Roofs and courts ----------
  const flip = (q) => [q, q.map(([u, v]) => [-u, v]).reverse()], courts = [...flip(box(-44.4, -30.2, 9.4, 13.6)), ...flip(box(-44.4, -30.2, -13.8, -10)), ...flip(box(-17.4, -10.6, -13.6, 0.4)), ...flip(box(-17.4, -10.6, 3.6, 13.6))];
  d.deck(B.lead, box(-E + 0.4, E - 0.4, F + 0.4, N - 0.4), courts, 18);
  for (const q of courts) { for (const f of within(q)) d.front(f, 0, f.long, -1, 18, [[1.2, 3.9], [6.6, 9.4], [11.5, 13.7], [15.2, 17.2]].map((y) => ({ y, w: 1.2, at: bays(0, f.long, Math.max(1, Math.round(f.long / 3.6))), cols: 2, rows: 4, frame: 0 }))); k.lid(B.dark, q, -1); }
  // The storey set back over the inner wings, and the long roof over the central hall and the two chambers.
  for (const [a, b] of [[-29.5, -17.5], [17.5, 26]]) { const q = box(a, b, -24.6, 15); d.prism(B.stone, B.lead, q, 18, 22); for (const f of around(q)) d.band(f, 0, f.long, 21.7, 22.05, 0.2, B.trim, [1, 1]); }
  { const q = box(-10.4, 8.6, -14.4, 15.4); d.prism(B.stone, null, q, 18, 24.2); for (const f of around(q)) d.band(f, 0, f.long, 23.9, 24.25, 0.25, B.trim, [1, 1]); d.ridged(B.slate, -10.4, 8.6, -14.4, 15.4, 24.2, 27, { along: "v", hip: 5 }); d.box("glass #8f9ca3", -1.7, -0.1, -8, 9, 26.3, 27.3); }
  d.prism(B.stone, B.lead, box(6.6, 13.6, 13.4, 16.6), 18, 28.4);
  for (const e of [-1, 1]) for (const v of [-20.6, 19]) d.box(B.lead, e * 41 - 4, e * 41 + 4, v - 1.6, v + 1.6, 18, 19.6);

  // ---------- The terrace and its steps ----------
  const T = -36.6;
  for (const [a, b] of [[-60, -14.4], [14.4, 60]]) { const f = side([a, T], [b, T]); d.balustrade(f, 0, f.long, 0, 1.05, { every: 5.6, d0: -0.4, d1: 0, m: B.trim }); d.curb(B.stone, f, 0, f.long, -2.5, 0, -0.5, 0.05); }
  const f = side([-13.6, T], [13.6, T]); // The map's ground is smoother than the real bank, so the steps lie half a meter higher to stay clear of it.
  for (let i = 0; i < 39; i++) d.k.block(B.trim, f, 0, f.long, -8, 0.5 - i * 0.165, 0, 0.6 + i * 0.62); k.block(B.trim, f, 0, f.long, -2, 0.5, -1.2, 0.02); for (const u of [0, f.long]) for (let i = 0; i < 6; i++) d.curb(B.stone, f, u - 0.4, u + 0.4, -9, 1.2 - i, i * 3.8 - 0.4, (i + 1) * 3.8);
}, {
  zero: groundAt(AT, TERRACE) - TERRACE, turn: -26.7, building: "r6010674", id: "belfast-parliament", name: "Parliament Buildings", at: AT, source: CITY.url, credit: CITY.name,
  notes: "Plan and heights are from Belfast's laser scan of 2013. The front and the west side are drawn from photos. The east side and the back follow them, and the courts, the carved figures and all details under a meter are estimated.",
});
