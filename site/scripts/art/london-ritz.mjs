// Draws the Ritz on Piccadilly: an arcade over the pavement, stone floors above it, and steep slate roofs with copper edges.
//   node site/scripts/art/london-ritz.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, landmark, moved, side } from "./london-kit.mjs";
import { plain, railing, stack, steep } from "./london-parts.mjs";

const ZERO = 18.8, STREET = 19.1, LOW = 16, FLOOR = 26.7, LEDGE = 38.8, RAIL = 43.9, ATTIC = 46.8; // The map's ground, the pavement, the top of the arcade, the main cornice, the balustrade, and the foot of the steep roofs.
const B = { ...M, stone: "stone #cfc5b2", trim: "stone #dbd2c1", rough: "ashlar #c3b9a6", slate: "slate #555a5c", green: "copper #7db594", back: "stone #aea594", gold: "gold #c9a04a" };
const NE = [35.9, 24.6], NW = [-35.7, 15.2], SW = [-35.9, -12.6];

await landmark((d) => {
  const { k } = d;
  /** The floors over the arcade. `at` lists the middles of the windows, `piers` the strips of rough stone, `big` the windows with a balcony and a gable. */
  const floors = (f, at, piers, big, w = 1.5) => {
    const all = d.front(f, 0, f.long, FLOOR, LEDGE - 0.6, [
      { y: [27.1, 29.5], w, at, cols: 3, rows: 3, m: B.trim }, { y: [30.4, 33.5], w, at, cols: 3, rows: 4, m: B.trim }, { y: [34.8, 37.2], w, at, cols: 3, rows: 3, arch: true, rise: 0.25, m: B.trim }], { m: B.stone });
    all.push(...d.front(f, 0, f.long, LEDGE - 0.6, RAIL - 1.4, [{ y: [39.3, 41.4], w, at, cols: 3, rows: 3, m: B.trim }], { m: B.stone }));
    for (const [a, b] of piers) for (const [y0, y1] of [[FLOOR + 0.4, LEDGE - 1.2], [LEDGE + 0.2, RAIL - 1.6]]) d.courses(B.rough, f, a, b, y0, y1, { pitch: 0.62, out: 0.13, joint: 0.045 });
    for (const u of at) for (const y of [30.3, 34.7, 39.2]) railing(d, f, u - w / 2 - 0.1, u + w / 2 + 0.1, y, y + 0.85, { d0: 0.22, every: 0.3 });
    d.cornice(f, 0, f.long, LEDGE, { out: 0.95, h: 1, m: B.trim, teeth: 0.7, ends: [1, 1] }); d.band(f, 0, f.long, RAIL - 1.5, RAIL - 1.2, 0.3, B.trim, [1, 1]); d.balustrade(f, 0, f.long, RAIL - 1.2, RAIL, { every: 4.6, m: B.trim });
    for (const u of big) { for (const g of [-1.6, 1.6]) k.block(B.trim, f, u + g - 0.25, u + g + 0.25, 32.6, 34.4, 0, 0.6); k.block(B.trim, f, u - 2.1, u + 2.1, 34.3, 34.6, 0, 1.1); railing(d, f, u - 2, u + 2, 34.6, 35.6, { d0: 1, every: 0.25 }); }
  };
  /** A stone window with a gable that stands in the steep roof. */
  const gable = (f, u) => { const g = moved(f, -0.6); k.wall(B.stone, g, u - 1.9, u + 1.9, RAIL - 1, 49.6, 0, [d.hole(g, u, 1.6, 44.5, 45.9, { cols: 3, rows: 2 }), d.hole(g, u, 1.6, 47, 49.3, { cols: 3, rows: 3 })]); for (const e of [-1, 1]) { k.block(B.stone, g, u + e * 1.4 - 0.5, u + e * 1.4 + 0.5, RAIL - 1, 49.6, -4, 0.02); d.pilaster(g, u + e * 1.4, 0.55, 46.6, 49.6, { m: B.trim, trim: B.trim, out: 0.35 }); } d.pediment(g, u, 1.9, 49.6, 1.3, -4, 0.3, { m: B.stone, trim: B.trim, thick: 0.35, out: 0.45 }); k.hoop(B.trim, g, [u, 50.1], [[0.55, 0.3], [0.45, 0.6], [0.01, 0.65]], 12); };

  // ---------- Piccadilly, with the open arcade ----------
  const P = side(NE, NW), at = [3.9, 8.1, 12.2, 17.1, 21.2, 25.3, 30.8, 35.8, 40.9, 46.3, 50.5, 54.9, 59.5, 63.7, 67.9], piers = [[0.2, 1.9], [13.7, 15.4], [27, 28.9], [42.8, 44.7], [56.4, 58], [70, P.long - 0.2]];
  const arches = at.map((u, i) => d.hole(P, u, i > 5 && i < 9 ? 3.9 : 3, LOW, i > 5 && i < 9 ? 25.2 : 24.9, { arch: true, deep: 0.9 })); for (const h of arches) delete h.fill, (h.open = true);
  k.wall(B.stone, P, 0, P.long, LOW, FLOOR - 0.5, 0, arches); d.courses(B.rough, P, 0, P.long, STREET, FLOOR - 0.6, { pitch: 0.6, out: 0.12, holes: arches });
  { const back = moved(P, -4.2), shops = at.map((u, i) => d.hole(back, u, i > 5 && i < 9 ? 3 : 2.3, STREET + 0.4, 24, { arch: true, cols: 3, rows: 4, deep: 0.2 })); k.wall(B.stone, back, 0, P.long, LOW, 25.6, 0, shops); k.lid(B.trim, [P.plan(0, -4.2), P.plan(P.long, -4.2), P.plan(P.long, -0.9), P.plan(0, -0.9)], STREET + 0.05); k.s.quad(B.trim, P.at(0, 25.6, -4.2), P.at(P.long, 25.6, -4.2), P.at(P.long, 25.6, 0), P.at(0, 25.6, 0)); k.pane(B.stone, side(P.plan(P.long, -0.9), P.plan(0, -0.9)), 0, P.long, 25.2, 25.7, 0); for (const u of at) { const [x, , z] = P.at(u, 0, -2.4); k.turned(B.lamp, x, -z, [[0.05, 24.9], [0.25, 24.5], [0.2, 24.1]], 8); } }
  for (const h of arches) d.dress(P, { ...h, y0: 23 }, 0.1, { m: B.trim, frame: 0, sill: false, key: 0.7 }); d.cornice(P, 0, P.long, FLOOR, { out: 0.6, h: 0.55, m: B.trim, ends: [1, 1] });
  floors(P, at, piers, [8.1, 35.8, 63.7]); for (const u of [8.1, 35.8, 63.7]) gable(P, u);
  for (const u of [at[6], at[7], at[8]]) k.block(B.gold, moved(P, -0.3), u - 1.1, u + 1.1, 23.7, 24.2, 0, 0.12); // Three signs, without their words.

  // ---------- The side on Green Park, with its terrace ----------
  const W = side(NW, SW), wat = [2.9, 8, W.long / 2, W.long - 8, W.long - 2.9]; k.wall(B.stone, W, 0, W.long, LOW, FLOOR, 0, wat.map((u) => d.hole(W, u, 2.6, 21.3, 25.6, { arch: true, cols: 4, rows: 5 }))); d.cornice(W, 0, W.long, FLOOR, { out: 0.5, h: 0.5, m: B.trim, ends: [1, 1] });
  floors(W, wat, [[0.2, 1.6], [4.6, 6], [W.long - 6, W.long - 4.6], [W.long - 1.6, W.long - 0.2]], [W.long / 2], 1.9); gable(W, W.long / 2);
  { const t = side(W.plan(5.5, 4.4), W.plan(W.long - 6, 4.4)), p = [W.plan(5.5), t.plan(0), t.plan(t.long), W.plan(W.long - 6)]; for (const [a, b] of [[p[0], p[1]], [p[1], p[2]], [p[2], p[3]]].map((q) => q)) { const f = side(a, b); k.wall(B.stone, f, 0, f.long, LOW, 24, 0, f.long > 9 ? [2, 5.6, 9.2, 12.8, 16.2].filter((u) => u < f.long - 1).map((u) => d.hole(f, u, 2.4, 20.4, 23.3, { cols: 4, rows: 3 })) : []); d.band(f, 0, f.long, 23.6, 24, 0.25, B.trim, [1, 1]); d.balustrade(f, 0, f.long, 24, 25, { every: 3.6, m: B.trim }); } k.lid(B.lead, p, 24); }

  // ---------- Arlington Street: one bay like the front, then a lower wing ----------
  { const f = side([35.9, 9.6], NE), aat = [3.6, 7.5, 11.4]; k.wall(B.stone, f, 0, f.long, LOW, FLOOR, 0, aat.map((u) => d.hole(f, u, 2.4, STREET + 0.2, 24.8, { arch: true, cols: 3, rows: 5 }))); d.cornice(f, 0, f.long, FLOOR, { out: 0.5, h: 0.5, m: B.trim, ends: [1, 1] }); floors(f, aat, [[0.2, 1.6], [f.long - 1.6, f.long - 0.2]], [7.5]); gable(f, 7.5); }
  plain(d, [[22, -21.4], [35.9, -21.4], [35.9, 9.6], [22, 9.6]], LOW, 41.4, { rows: [20, 24.4, 28.4, 32.2, 36], tall: 2.3, gap: 3.9, w: 0.4, m: B.stone, trim: B.trim, skip: [2], parts: 3, cols: 3 }); plain(d, [[22.4, -12], [29, -12], [29, 0], [22.4, 0]], 41, 45.8, { m: B.back });
  plain(d, [[9.6, -21.4], [26, -21.4], [26, -11], [21.6, -11], [21.6, 10], [13, 8], [13, -13], [9.6, -13]], LOW, 49.4, { rows: [20, 24.4, 28.4, 32.2, 36, 40, 44], gap: 3.7, w: 0.36, m: B.back }); d.box(B.lead, 14.6, 21, -9, 1, 49, 52.2);

  // ---------- The back walls, the attic and the roofs ----------
  const inside = [SW, [-18, -12.6], [-13.6, -4.2], [13.2, -0.6], [13.2, 9.6], [35.9, 9.6]];
  for (let i = 0; i + 1 < inside.length; i++) { const f = side(inside[i], inside[i + 1]), n = Math.round(f.long / 3.4), a = n > 1 ? Array.from({ length: n }, (_, j) => ((j + 0.5) * f.long) / n) : []; d.front(f, 0, f.long, LOW, RAIL - 1.18, [29.6, 33.4, 37, 41].map((y) => ({ y: [y, y + 2], w: 1.2, at: a, cols: 2, rows: 3, frame: 0, sill: false })), { m: B.back }); }
  const body = [...inside, NE, NW], deck = P.plan(16, -9); k.lid(B.lead, body, RAIL - 1.2);
  const strip = (f, a, b, deep, set) => [f.plan(a, -set), f.plan(a, -deep), f.plan(b, -deep), f.plan(b, -set)], wall = (plan, y0, y1, holes) => { for (const f of [...plan.keys()].map((i) => side(plan[i], plan[(i + 1) % plan.length]))) k.wall(B.stone, f, 0, f.long, y0, y1, 0, holes ? holes(f) : []); };
  // One attic floor runs behind the balustrade, with small windows.
  const back = [[-34.7, -11.8], [-18.6, -11.8], [-14.2, -4], [13.2, -0.4], [13.2, 10], P.plan(1.3, -13.5), P.plan(1.3, -1.3), P.plan(P.long - 1.3, -1.3)];
  wall(back, RAIL - 1.2, ATTIC, (f) => (f.long < 25 && f.long !== W.long ? [] : (f.long > 50 ? at.map((u) => u - 1.3) : wat.map((u) => u - 1.3)).map((u) => d.hole(f, u, 1.3, 44.6, 45.8, { cols: 3, rows: 2 })))); for (const f of [side(back[5], back[6]), side(back[6], back[7]), side(back[7], back[0])]) { d.band(f, 0, f.long, ATTIC - 0.25, ATTIC, 0.2, B.trim, [1, 1]); railing(d, f, 0, f.long, ATTIC, ATTIC + 0.9, { every: 0.5 }); }
  k.lid(B.lead, back, ATTIC);
  steep(d, B.slate, B.lead, [[-22.4, -10], [-18.8, -10], [-14.6, -3], [12.8, 0.6], [13, 8], P.plan(16.5, -10.5), P.plan(16.5, -2), P.plan(57.4, -2)], ATTIC, 50, 1.6);
  const tops = [strip(P, 2.2, 15.6, 10.5, 2), strip(P, 30, 42, 14.6, 2)]; for (const t of tops) steep(d, B.slate, B.lead, t, ATTIC, 52.4, 3, { hip: B.green });
  steep(d, B.slate, B.lead, [[-34, -11.2], [-22.2, -11.2], P.plan(57.8, -2), P.plan(P.long - 2, -2)], ATTIC, 52.6, 2.8, { hip: B.green });
  for (const [u, v, h] of [[17.2, 15, 55], [30.6, 14, 55.6], [8.2, 14.2, 54.6], [-2.8, 13, 55.6], [-7.6, 12.6, 54.6], [-16, 12, 54.6], [-25.2, 10.2, 55.6], [-29, 4.6, 55.2], [-26, -7.6, 55.2], [-9, 2, 53.6], [-3.4, 2.4, 53.6], [3, 3.2, 53.6]]) stack(d, u, v, 1.7, 3.8, ATTIC, h, { m: B.stone, trim: B.trim, turn: 7.5 });
  // Skylights in the slate, and the low rooms in the court behind.
  for (const u of [20, 23.4, 26.6, 46, 49.6, 53]) { const a = P.plan(u - 0.6, -2.6), b = P.plan(u + 0.6, -2.6), c = P.plan(u + 0.6, -3.1), e = P.plan(u - 0.6, -3.1); d.roof(B.glass, [...a, 48.1], [...b, 48.1], [...c, 49.2], [...e, 49.2]); }
  plain(d, [[-14, -13.8], [13, -13.8], [13, -0.8], [-14, -4.4]], LOW, 28, { m: B.back }); plain(d, [[-9, -15.8], [9, -15.8], [9, -13.8], [-9, -13.8]], LOW, 25.2, { m: B.back }); d.pole(...P.plan(36, -7), 52.4, 61.5);
}, {
  zero: ZERO, turn: 31.5, building: "w26706806", id: "the-ritz", name: "The Ritz London", at: [51.507039, -0.141599], notes: "Plan and heights are from the Environment Agency's laser scans. The fronts on Piccadilly and Green Park are measured from photos, and the one on Arlington Street follows them. The words on the signs are left out.",
});
