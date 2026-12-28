// Draws Belfast City Hall: Portland stone around a court, a tower on each corner, and the great copper dome.
//   node site/scripts/art/belfast-city-hall.mjs places/gb/belfast
// Plan and heights: Belfast's laser scan of 2006. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, arc, around, bays, box, grow, landmark, moved, side, within } from "./london-kit.mjs";
import { CITY } from "../../../packages/opencities/src/builder/belfast.mjs";

// Heights are meters above the street. The front looks north, along v.
const B = { ...M, copper: "copper #6fb39a", slate: "slate #565b62" }, { PI, cos, sin } = Math;
const LOW = -1, BASE = 6.4, FOOT = 7, CAP = 14, LEDGE = 15.9, RAIL = 17.3;

await landmark((d) => {
  const { k } = d, col = (f, u, e = 0.32, o = {}) => d.column(f, u, e, FOOT, CAP, 0.46, { cap: "ionic", trim: B.trim, m: B.stone, n: 14, ...o });
  /** The ledges that every wall shares. */
  const ledges = (f, ends = [0, 0], from = 0) => {
    d.band(f, 0, f.long, 0, 1, 0.3, B.trim, ends, from); d.band(f, 0, f.long, BASE - 0.55, BASE, 0.4, B.trim, ends, from); k.pane(B.stone, f, 0, f.long, CAP, LEDGE - 0.8, from + 0.12); d.band(f, 0, f.long, CAP, CAP + 0.35, 0.3, B.trim, ends, from);
    d.cornice(f, 0, f.long, LEDGE, { out: 1.05, h: 1, m: B.trim, teeth: 0.7, ends, from });
  };
  /** The ground floor: large stones with deep joints. */
  const base = (f, at, w = 1.25) => { const holes = at.map((u) => d.hole(f, u, w, 1.5, 5, { cols: 3, rows: 6 })); k.wall(B.stone, f, 0, f.long, LOW, BASE, 0, holes); d.courses(B.block, f, 0, f.long, 1, BASE - 0.55, { pitch: 0.6, out: 0.1, holes }); };
  /** Two rows of windows, the lower ones under small pediments. */
  const upper = (at) => [{ y: [7.6, 10], w: 1.2, at, cols: 3, rows: 4, hood: "tri", frame: 0.28, m: B.trim }, { y: [11.7, 13.4], w: 1.2, at, cols: 3, rows: 3, frame: 0.28, m: B.trim }];
  /** The tall arched windows of the great rooms. */
  const arched = (at, w = 1.9) => [{ y: [7.7, 12.2], w, at, arch: true, cols: 4, rows: 5, frame: 0.38, key: 0.75, m: B.trim }];
  /** A long front with `n` windows. `pairs` puts two columns between them, and otherwise there is one flat pier. */
  const range = (f, n, { great = false, pairs = false, rail = true, ends } = {}) => {
    const at = bays(0, f.long, n), step = f.long / n;
    base(f, great ? at.flatMap((u) => [u - 0.85, u + 0.85]) : at, great ? 1.05 : 1.25); d.front(f, 0, f.long, BASE, CAP, great ? arched(at) : upper(at)); ledges(f, ends);
    for (let i = 0; i <= n; i++) { const u = i * step; if (pairs) { for (const e of i === 0 ? [0.6] : i === n ? [-0.6] : [-0.56, 0.56]) col(f, u + e); } else if (i && i < n) d.pilaster(f, u, 0.95, BASE, CAP, { cap: "ionic", trim: B.trim, out: 0.3 }); }
    if (great) for (const u of at) d.balustrade(f, u - 1, u + 1, BASE, 7.3, { every: 9, d0: 0.05, d1: 0.35 });
    if (rail) d.balustrade(f, 0, f.long, LEDGE, RAIL, { every: step });
  };

  // ---------- The four corners and their towers ----------
  const CORNERS = [[-41.6, 30.1], [42.2, 30.1], [-41.6, -32.1], [42.2, -32.1]], H = 4.8;
  for (const [cu, cv] of CORNERS) {
    const plan = box(cu - H, cu + H, cv - H, cv + H);
    for (const f of around(plan)) {
      const m = H; base(f, [m]); d.front(f, 0, f.long, BASE, CAP, upper([m])); ledges(f, [1, 1]); for (const u of [0.55, 1.75, f.long - 1.75, f.long - 0.55]) col(f, u);
      // The attic, with a round-headed window under a curved hood, and vases on its corners.
      const g = moved(f, -0.28); k.wall(B.stone, g, 0.28, f.long - 0.28, LEDGE, 18.3, 0, [d.hole(g, m, 1.7, 16.3, 17.9, { cols: 4, rows: 2 })]); d.band(g, 0.28, f.long - 0.28, 18, 18.35, 0.25, B.trim, [1, 1]);
      d.pediment(g, m, 1.9, 18, 0.9, -1.2, 0.15, { curved: true, m: B.stone, trim: B.trim, thick: 0.3, out: 0.3 });
    }
    k.lid(B.lead, grow(plan, -0.28), 18.3); for (const [u, v] of grow(plan, -0.95)) d.urn(u, v, 18.35, 1.9);
    // The open stage: a round core, columns around it, and four piers on the slant that carry the ledge out.
    d.prism(B.stone, null, arc([cu, cv], 3.9, 0, 360, 24).slice(0, -1), 18.3, 19.4); k.lid(B.trim, arc([cu, cv], 3.9, 0, 360, 24).slice(0, -1), 19.4);
    d.drum(B.stone, arc([cu, cv], 2.2, 22.5, 382.5, 8).slice(0, -1), 19.4, 25, (f) => d.hole(f, f.long / 2, 1, 19.9, 23.6, { arch: true, fill: d.plain(B.door), deep: 0.3 }));
    d.ring(cu, cv, 3.35, 19.4, 25, 16, 0.3, { cap: "ionic", turn: 0.5 });
    for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2, c = [cu + 3.9 * cos(a), cv + 3.9 * sin(a)]; for (const e of [-0.65, 0.65]) { const x = c[0] - sin(a) * e, y = c[1] + cos(a) * e, f = side([x + sin(a), y - cos(a)], [x - sin(a), y + cos(a)]); d.column(f, 1, 0, 18.6, 25, 0.32, { cap: "ionic", trim: B.trim, n: 10 }); } const q = (r, w) => [[r, -w], [r, w], [2.6, w], [2.6, -w]].map(([p, t]) => [cu + p * cos(a) - t * sin(a), cv + p * sin(a) + t * cos(a)]); d.prism(B.stone, B.trim, [...q(4.5, 1.15)], 18.3, 18.6); d.prism(B.stone, B.trim, q(4.45, 1.1), 25, 26.5); d.prism(B.trim, B.trim, q(4.75, 1.4), 26.1, 26.45); k.lid(B.trim, q(4.45, 1.1), 25, true); k.lid(B.trim, q(4.75, 1.4), 26.1, true); d.urn(cu + 4.1 * cos(a), cv + 4.1 * sin(a), 26.5, 1.7); }
    k.turned(B.trim, cu, cv, [[2.1, 25], [3.7, 25], [3.7, 25.9], [4.2, 26.1], [4.3, 26.45], [3.4, 26.5], [2.75, 27.6]], 28);
    d.drum(B.stone, arc([cu, cv], 2.75, 0, 360, 16).slice(0, -1), 27.4, 30.4, (f, i) => (i % 2 ? null : d.hole(f, f.long / 2, 0.6, 28.4, 29.6, { fill: d.plain(B.door), deep: 0.3 })));
    k.turned(B.trim, cu, cv, [[2.75, 30.1], [3, 30.3], [3, 30.55], [2.7, 30.6]], 28);
    k.turned(B.copper, cu, cv, [[2.75, 30.55], [2.8, 31], [2.55, 31.6], [2.2, 31.9], [2.1, 32.4], [1.85, 33.3], [1.3, 34.1], [0.6, 34.6], [0.45, 34.75], [0.5, 34.95], [0.3, 35.1]], 24); d.ball(cu, cv, 35, 0.32, B.copper);
  }

  // ---------- The long fronts ----------
  const N = 33.9, S = -35.9, W = -45.4, E = 46;
  // The front: five great windows on each side of the middle.
  range(side([37.4, N], [14.2, N]), 5, { great: true, pairs: true }); range(side([-13, N], [-36.8, N]), 5, { great: true, pairs: true });
  range(side([-36.8, S], [-9, S]), 7); range(side([10.6, S], [37.4, S]), 7);
  range(side([W, 25.3], [W, -27.3]), 13);
  range(side([E, -27.3], [E, -20]), 2); range(side([E, 22.2], [E, 25.3]), 1);
  // The middle of the south front, under a pediment.
  { const f = side([-9, S - 0.9], [10.6, S - 0.9]), at = bays(0, f.long, 5), step = f.long / 5; base(f, at); d.front(f, 0, f.long, BASE, CAP, upper(at)); ledges(f, [1, 1]); for (let i = 0; i <= 5; i++) col(f, Math.min(f.long - 0.6, Math.max(0.6, i * step))); d.pediment(f, f.long / 2, f.long / 2 - 0.4, LEDGE, 4.6, -1, 0.1, { out: 0.9, teeth: 0.7, trim: B.trim }); d.ridged(B.slate, -8.6, 10.2, -36, -27, LEDGE + 0.2, 20.4, { along: "v" }); for (const w of [side([-9, S], f.plan(0)), side(f.plan(f.long), [10.6, S])]) k.pane(B.stone, w, 0, w.long, LOW, LEDGE, 0); }
  // The Great Hall stands out on the east side.
  { const f = side([50.2, -20], [50.2, 22.2]); range(f, 8, { great: true, pairs: true }); for (const w of [side([E, -20], [50.2, -20]), side([50.2, 22.2], [E, 22.2])]) range(w, 1); }

  // ---------- The middle of the front ----------
  {
    const V = 37.4, f = side([12.9, V], [-11.1, V]), m = f.long / 2, at = [m - 5.4, m, m + 5.4], holes = at.flatMap((u) => [u - 0.85, u + 0.85]).filter((u) => Math.abs(u - m) > 2).map((u) => d.hole(f, u, 1.05, 1.5, 5, { rows: 6 }));
    holes.push(d.hole(f, m, 2.6, 0, 5.2, { arch: true, fill: d.plain(B.door), deep: 0.6 })); k.wall(B.stone, f, 0, f.long, LOW, BASE, 0, holes); d.courses(B.block, f, 0, f.long, 1, BASE - 0.55, { pitch: 0.6, out: 0.1, holes });
    d.front(f, 0, f.long, BASE, CAP, arched(at, 2.1)); ledges(f, [1, 1]);
    for (const u of [m - 8.1, m - 2.7, m + 2.7, m + 8.1]) for (const e of [-0.6, 0.6]) col(f, u + e, 0.45);
    // Rough stone at both ends.
    for (const [a, b] of [[0, 2.6], [f.long - 2.6, f.long]]) d.courses(B.block, f, a, b, BASE + 0.1, CAP - 0.1, { pitch: 0.62, out: 0.14 });
    for (const w of [side([12.9, N], [12.9, V]), side([-11.1, V], [-11.1, N]), side([14.2, N], [12.9, N]), side([-11.1, N], [-13, N])]) { k.pane(B.stone, w, 0, w.long, LOW, CAP, 0); ledges(w); d.courses(B.block, w, 0, w.long, 1, CAP - 0.1, { pitch: 0.62, out: 0.1 }); }
    d.pediment(f, m, 8.9, LEDGE, 4.7, -1, 0.15, { out: 1, teeth: 0.7, trim: B.trim, thick: 0.6 }); d.ridged(B.slate, -8, 9.8, 26, 37, LEDGE + 0.2, 20.6, { along: "v" });
    // Figures in the pediment, as low shapes.
    for (let i = -6; i <= 6; i++) { const h = 3.7 * (1 - Math.abs(i) / 8.4) - 0.3; k.slab(B.trim, f, [[m + i * 1.05 - 0.36, LEDGE + 0.1], [m + i * 1.05 + 0.36, LEDGE + 0.1], [m + i * 1.05 + 0.24, LEDGE + h * 0.8], [m + i * 1.05, LEDGE + h], [m + i * 1.05 - 0.24, LEDGE + h * 0.8]], 0.1, 0.5); }
    // A turret stands behind each end of the pediment.
    for (const u of [11, -9.2]) {
      const v = 33.6, q = box(u - 2, u + 2, v - 2, v + 2); d.prism(B.stone, B.trim, q, LEDGE - 0.5, 19); for (const g of around(q)) d.band(g, 0, g.long, 18.6, 19, 0.25, B.trim, [1, 1]);
      d.drum(B.stone, arc([u, v], 1, 22.5, 382.5, 8).slice(0, -1), 19, 23); for (const [x, y] of box(u - 1.3, u + 1.3, v - 1.3, v + 1.3)) for (const [p, r] of [[0.35, 0], [0, 0.35]]) d.ring(x - Math.sign(x - u) * p, y - Math.sign(y - v) * r, 0.001, 19, 23, 1, 0.2, { cap: "ionic", sides: 8 });
      k.square(B.trim, u, v, [[0.01, 23], [1.6, 23], [1.6, 23.5], [2, 23.75], [2, 24], [1.2, 24.1]]); for (const [x, y] of box(u - 1.55, u + 1.55, v - 1.55, v + 1.55)) d.ball(x, y, 24, 0.24); k.turned(B.stone, u, v, [[1.25, 24], [1.25, 24.7], [1.45, 24.8], [1.2, 25.3], [0.8, 25.9], [0.3, 26.2], [0.28, 26.5], [0.06, 27]], 16);
    }
    k.lid(B.lead, box(-11.1, 12.9, 26, V), LEDGE + 0.05);
  }
  // The porch for carriages: columns in pairs, an arch on each side, and a copper dome.
  {
    const q = box(-5, 6.8, 39.6, 48.2), c = [0.9, 43.9];
    for (const f of around(q)) {
      const m = f.long / 2, w = 2.1; for (const u of [0.5, 1.6, f.long - 1.6, f.long - 0.5]) d.column(f, u, -0.5, 0.2, 5.3, 0.36, { cap: "plain", trim: B.trim, n: 12 });
      for (const e of [-1, 1]) { const a = e < 0 ? 0 : m + w, b = e < 0 ? m - w : f.long; d.curb(B.stone, f, a, b, 5.3, 6.5, -1, 0); d.curb(B.trim, f, a - 0.15, b + 0.15, 6.5, 6.9, -1, 0.35); }
      k.hoop(B.stone, f, [m, 5.6], [[w + 0.7, -1], [w + 0.7, 0.1], [w, 0.1], [w, -1], [w + 0.7, -1]], 16, 0, 0.5); k.hoop(B.trim, f, [m, 5.6], [[w + 0.95, -1], [w + 0.95, 0.35], [w + 0.65, 0.35], [w + 0.65, -1], [w + 0.95, -1]], 16, 0, 0.5);
      for (const [a, b] of [[0, 2.4], [f.long - 2.4, f.long]]) d.curb(B.stone, f, a, b, 6.9, 7.8, -1.3, -0.1); d.curb(B.dark, f, 0, 2.1, -1, 0.2, -1.1, 0.1); d.curb(B.dark, f, f.long - 2.1, f.long, -1, 0.2, -1.1, 0.1);
    }
    k.lid(B.lead, grow(q, -0.5), 7.3); for (const f of around(grow(q, -0.95))) k.pane(B.stone, f, 0, f.long, 6.4, 7.3, 0); k.lid(B.stone, grow(q, -0.9), 6.4, true); d.dome(B.copper, ...c, 3.4, 7.3, 2.2, { ribs: 12, n: 28, stop: 1, bend: 1.1 }); d.curb(B.stone, side([4, 37.4], [-2.2, 37.4]), 0, 6.2, 5.3, 6.8, 0, 2.4);
  }

  // ---------- The great dome ----------
  {
    const c = [0.7, 18], q = box(-8.4, 9.8, 8.9, 27.1), round = (r, n = 32) => arc(c, r, 0, 360, n).slice(0, -1);
    d.prism(B.stone, B.lead, q, LEDGE - 1, 22.22); for (const f of around(q)) d.cornice(f, 0, f.long, 22.2, { out: 0.6, h: 0.8, m: B.trim, ends: [1, 1] });
    d.prism(B.stone, B.trim, round(8.2), 22, 24); d.drum(B.stone, round(6.6, 16), 24, 31.2, (f, i) => (i % 2 ? null : d.hole(f, f.long / 2, 1.3, 25.4, 29.4, { arch: true, cols: 3, rows: 5, deep: 0.35 })));
    d.ring(...c, 7.6, 24, 31.2, 24, 0.36, { cap: "ionic", turn: 0.5, sides: 12 });
    k.turned(B.trim, ...c, [[6.5, 31.2], [7.95, 31.2], [7.95, 32.1], [8.5, 32.4], [8.6, 32.8], [7.6, 32.85]], 48);
    for (const f of around(round(8, 16))) d.balustrade(f, 0, f.long, 32.8, 34, { every: 9, d0: -0.35 }); k.lid(B.lead, round(7.8), 32.84);
    // Four pairs of columns stand forward on the slant, each with its own little pediment.
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i * PI) / 2, at = (r, t) => [c[0] + r * cos(a) - t * sin(a), c[1] + r * sin(a) + t * cos(a)], block = (r, w, y0, y1, m = B.stone) => d.prism(m, B.trim, [at(r, -w), at(r, w), at(6, w), at(6, -w)], y0, y1);
      block(10.4, 2.1, 20, 24); for (const [r, t] of [[9.8, -1.45], [9.8, 1.45], [8.7, -1.45], [8.7, 1.45]]) { const p = at(r, t), f = side([p[0] + sin(a), p[1] - cos(a)], [p[0] - sin(a), p[1] + cos(a)]); d.column(f, 1, 0, 24, 31.2, 0.42, { cap: "ionic", trim: B.trim, n: 12 }); }
      block(10.3, 2, 31.2, 32.3); block(10.8, 2.5, 32.3, 32.8, B.trim); for (const [r, w, y] of [[10.3, 2, 31.2], [10.8, 2.5, 32.3]]) k.lid(B.trim, [at(r, -w), at(r, w), at(6, w), at(6, -w)], y, true); block(8.9, 1.7, 32.8, 35.6); block(9.1, 1.95, 35.6, 36, B.trim); k.lid(B.trim, [at(9.1, -1.95), at(9.1, 1.95), at(6, 1.95), at(6, -1.95)], 35.6, true); const g = side(at(8.9, -1.7), at(8.9, 1.7)); k.hoop(B.trim, g, [1.7, 33.8], [[0.95, 0], [0.95, 0.15], [0.7, 0.15], [0.7, 0]], 14, 0, 0.5); k.pane(B.door, g, 1.15, 2.25, 33, 33.9, 0.03); k.slab(B.trim, g, [[-0.25, 36], [3.65, 36], [1.7, 37]], -2.5, 0.2); d.urn(...at(9.8, -1.5), 32.8, 1.5); d.urn(...at(9.8, 1.5), 32.8, 1.5);
    }
    d.drum(B.stone, round(7.3, 32), 32.8, 36.8, (f, i) => (i % 2 ? null : d.hole(f, f.long / 2, 0.8, 34.6, 36, { fill: d.plain(B.glass), deep: 0.3 })));
    k.turned(B.trim, ...c, [[7.3, 36.5], [7.7, 36.8], [7.75, 37.1], [7.2, 37.15]], 48);
    d.dome(B.copper, ...c, 7.2, 37.1, 8.3, { ribs: 32, n: 48, steps: 14, stop: 0.84, wide: 0.16 });
    k.turned(B.trim, ...c, [[2, 44.8], [2.1, 45.3], [1.7, 45.5], [1.5, 46]], 16); d.drum(B.stone, arc(c, 1.15, 22.5, 382.5, 8).slice(0, -1), 45.8, 48.4, (f) => d.hole(f, f.long / 2, 0.5, 46.3, 47.9, { arch: true, fill: d.plain(B.door), deep: 0.2 })); d.ring(...c, 1.45, 45.9, 48.3, 8, 0.14, { sides: 7 });
    k.turned(B.trim, ...c, [[1.6, 48.3], [1.75, 48.6], [1.2, 48.8], [1.1, 49.9], [1.25, 50.1], [0.8, 50.4], [0.65, 51.3], [0.72, 51.5], [0.3, 51.9], [0.22, 52.4], [0.32, 52.6], [0.05, 53]], 14);
  }

  // ---------- Roofs and the court ----------
  const court = [[-32.5, -19], [27, -19], [27, 14.6], [-32.5, 14.6]];
  d.deck(B.lead, box(W + 0.3, E - 0.3, S + 0.3, N - 0.3), [court], LEDGE + 0.02); k.lid(B.lead, box(E - 0.4, 49.9, -19.7, 21.9), LEDGE + 0.02);
  d.ridged(B.slate, 13.2, 36.4, 20.6, 32.9, LEDGE, 20, { hip: 4 }); d.ridged(B.slate, -35.8, -11.4, 20.6, 32.9, LEDGE, 20, { hip: 4 });
  d.ridged(B.slate, -44.4, -35.2, -26.2, 24.2, LEDGE, 18.8, { along: "v", hip: 4 }); d.ridged(B.slate, -35.8, 36.4, -34.8, -24.6, LEDGE, 18.8, { hip: 4 }); d.ridged(B.slate, 33.4, 49.2, -19.2, 21.4, LEDGE, 22.8, { along: "v", hip: 5 });
  for (const f of within(court)) { const at = bays(0, f.long, Math.round(f.long / 4)); d.front(f, 0, f.long, LOW, LEDGE, [[1.5, 4.6], [7.6, 10], [11.7, 13.4]].map((y) => ({ y, w: 1.2, at, cols: 3, rows: 4, frame: 0 }))); d.cornice(f, 0, f.long, LEDGE + 0.1, { out: 0.4, h: 0.6, m: B.trim }); }
  k.lid(B.dark, court, 0.02);
  // Wings in the court, chimneys, and the small tower beside the hall.
  for (const [q, z] of [[box(-5.6, 6.8, 1.3, 10), 13], [box(19.2, 27, -9, 6.4), 13.5], [box(-32.5, -27, -6, 0.2), 16], [box(-14, -6, -19, -15.4), 16], [box(9, 15.4, -19, -15.4), 16]]) for (const f of around(q)) d.front(f, 0, f.long, 0, z, [[1.5, 4.6], [7.6, 10]].map((y) => ({ y, w: 1.2, at: bays(0, f.long, Math.max(1, Math.round(f.long / 3.6))), frame: 0 }))), k.lid(B.lead, q, z);
  { const q = box(34, 38, -21.6, -17.6); d.prism(B.stone, B.lead, q, LEDGE, 23.82); for (const f of around(q)) { d.cornice(f, 0, f.long, 23.8, { out: 0.4, h: 0.6, m: B.trim, ends: [1, 1] }); k.pane(B.door, f, 1.2, 2.8, 20.4, 22.4, 0.03); } }
  for (const [u, v, w, l, z] of [[-32, 26.5, 1.6, 4, 21.6], [33, 26.5, 1.6, 4, 21.6], [-28.5, -30.5, 1.4, 3, 20.6], [-13, -30.5, 1.4, 3, 20.6], [13.8, -30.5, 1.4, 3, 20.6], [26, -30.5, 1.4, 3, 20.6], [-40, 16.5, 4, 1.4, 20.4], [-40, -5.5, 4, 1.4, 20.4], [-40, -16, 4, 1.4, 20.4]]) d.chimney(u, v, w, l, LEDGE, z, { m: B.stone, cap: B.trim, pots: 4 });
  for (const u of [-24.5, 25.5]) d.pole(u, 33.2, LEDGE, 25);
}, {
  zero: 0, turn: 5.7, building: "w539787113", id: "belfast-city-hall", name: "Belfast City Hall", at: [54.59644, -5.93004], source: CITY.url, credit: CITY.name,
  notes: "Plan and heights are from Belfast's laser scan of 2006. The north and west fronts are drawn from photos. The south and east fronts follow them, and the court, the figures in the pediment and all details under a meter are estimated.",
});
