// Draws Liberty: black oak frames and white plaster under steep tiled gables, with twisted brick chimneys.
//   node site/scripts/art/london-liberty.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, box, landmark, mix, side } from "./london-kit.mjs";

const ZERO = 24.36, STREET = 25, LOW = 23.4, SHOP = 29.2, EAVES = 39.4; // The map's ground, the street, the top of the shop windows, and the edge of the roof.
const B = { ...M, oak: "paint #2b2723", plaster: "stone #e6e1d3", tile: "slate #6b473a", stone: "stone #cbc3b1", brick: "brick #8f4a34", gold: "gold #b98f3c" };
const FLOORS = [SHOP + 0.3, 32.8, 36.2, EAVES];

await landmark((d) => {
  const { k } = d;
  const beam = (f, a, b, half = 0.09, out = 0.14) => { const [n, t] = [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.atan2(b[1] - a[1], b[0] - a[0])], [x, y] = [-Math.sin(t) * half, Math.cos(t) * half]; if (n > 0.05) k.slab(B.oak, f, [[a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y], [a[0] + x, a[1] + y]], 0, out); };
  /** Leaded windows in a dark frame. `out` makes a bay that hangs in front of the wall. */
  const window = (f, c, w, y0, y1, out = 0) => {
    if (out) { k.block(B.oak, f, c - w / 2, c + w / 2, y0 - 0.35, y0, 0, out); k.slab(B.oak, f, [[c - w / 2 + 0.3, y0 - 0.8], [c + w / 2 - 0.3, y0 - 0.8], [c + w / 2, y0 - 0.35], [c - w / 2, y0 - 0.35]], 0, out * 0.7); k.block(B.oak, f, c - w / 2, c + w / 2, y1, y1 + 0.3, 0, out + 0.1); k.block(B.glass, f, c - w / 2 + 0.08, c + w / 2 - 0.08, y0, y1, 0, out - 0.06); }
    else k.pane(B.glass, f, c - w / 2, c + w / 2, y0, y1, 0.03);
    const n = Math.max(2, Math.round(w / 0.62)), o = out || 0.02, h = 0.1; for (let i = 0; i <= n; i++) k.block(B.oak, f, c - w / 2 + (w * i) / n - (i ? 0.05 : 0), c - w / 2 + (w * i) / n + (i < n ? 0.05 : 0), y0, y1, 0, o + h); for (const y of [y0, mix(y0, y1, 0.62), y1 - 0.1]) k.block(B.oak, f, c - w / 2, c + w / 2, y, y + 0.1, 0, o + h);
  };
  /** Upright posts between two heights, leaving out what the windows cover. */
  const posts = (f, a, b, y0, y1, skip = [], gap = 0.74) => { const n = Math.max(1, Math.round((b - a) / gap)); for (let i = 0; i <= n; i++) { const u = mix(a + 0.1, b - 0.1, i / n), thick = i % 4 && i !== n ? 0.085 : 0.15; if (!skip.some(([s, e]) => u > s - 0.12 && u < e + 0.12)) k.block(B.oak, f, Math.max(a, u - thick), Math.min(b, u + thick), y0, y1, 0, 0.13); } };
  /** Dark shop windows, with a stone foot and a carved beam above. */
  const shop = (f, a, b) => { k.pane(B.glass, f, a, b, STREET + 0.7, SHOP - 0.6, 0.02); k.block(B.stone, f, a, b, LOW, STREET + 0.7, 0, 0.16); const n = Math.max(1, Math.round((b - a) / 2.6)); for (let i = 0; i <= n; i++) k.block(B.oak, f, Math.max(a, mix(a, b, i / n) - 0.16), Math.min(b, mix(a, b, i / n) + 0.16), STREET + 0.7, SHOP - 0.6, 0, 0.3); k.block(B.oak, f, a, b, 27.8, 27.9, 0, 0.12); k.block(B.oak, f, a, b, SHOP - 0.7, SHOP + 0.1, 0, 0.42); k.block(B.oak, f, a, b, SHOP + 0.1, SHOP + 0.3, 0, 0.55); };
  /** The timber floors above, with windows given as [floor, middle, width, how far a bay hangs out]. */
  const timber = (f, a, b, wins, { from = 0 } = {}) => {
    k.pane(B.plaster, f, a, b, SHOP, EAVES, 0);
    for (let i = from; i < 3; i++) { const [y0, y1] = [FLOORS[i], FLOORS[i + 1]], here = wins.filter((w) => w[0] === i), skip = here.map(([, c, w]) => [c - w / 2, c + w / 2]); k.block(B.oak, f, a, b, y1 - 0.24, y1 + 0.06, 0, 0.22); posts(f, a, b, y0, y1 - 0.24, skip); for (const [, c, w, out = 0] of here) { window(f, c, w, y0 + 1, y1 - 0.75, out); posts(f, c - w / 2, c + w / 2, y0, y0 + (out ? 0.3 : 1), [], 0.55); posts(f, c - w / 2, c + w / 2, y1 - 0.75 + (out ? 0.3 : 0), y1 - 0.24, [], 0.55); } if (b - a > 6 && i < 2 && here.length === 1) for (const g of [-1, 1]) { const c = here[0][1], u = c + g * (here[0][2] / 2 + 0.3), e = g < 0 ? a + 0.3 : b - 0.3; if (Math.abs(e - u) > 1) beam(f, [e, y0 + 0.1], [u, y1 - 0.4], 0.12, 0.17); } }
  };
  /** A gable that stands forward, with curved braces, carved edges and a tiled roof running back. */
  const gable = (a, b, wins, peak, back, { out = 0.9, small = 1.9 } = {}) => {
    const base = side(a, b), w = base.long, f = side(a, b, out), c = w / 2, rise = peak - EAVES;
    for (const [s, e] of [[a, f.plan(0)], [f.plan(0), a], [f.plan(w), b], [b, f.plan(w)]]) { const g = side(s, e); k.pane(B.plaster, g, 0, g.long, SHOP, EAVES, 0); k.pane(B.oak, g, 0, g.long, LOW, SHOP, 0); for (const y of FLOORS.slice(1)) k.block(B.oak, g, 0, g.long, y - 0.24, y + 0.06, 0, 0.1); }
    shop(f, 0, w); timber(f, 0, w, wins); k.slab(B.plaster, f, [[0, EAVES], [w, EAVES], [c, peak]], -0.4, 0);
    const wide = (y) => c * (1 - (y - EAVES) / rise), y1 = EAVES + rise * 0.18, y2 = EAVES + rise * 0.48; window(f, c, small, y1, y2); k.block(B.oak, f, c - wide(y2), c + wide(y2), y2, y2 + 0.18, 0, 0.16); for (const u of [-0.7, -0.35, 0, 0.35, 0.7]) { const x = u * wide(y2), top = EAVES + rise * (1 - Math.abs(x) / c); k.block(B.oak, f, c + x - 0.08, c + x + 0.08, y2, top - 0.1, 0, 0.13); }
    for (const g of [-1, 1]) for (const t of [0.46, 0.62, 0.78]) { const x = t * c; if (x > small / 2 + 0.1) beam(f, [c + g * x, EAVES], [c + g * (x - 0.35), EAVES + rise * (1 - t) - 0.05], 0.08, 0.13); }
    // Roof slopes with a deep edge, and dark carved boards along it.
    const over = 0.75, low = EAVES - (over * rise) / c; for (const g of [-1, 1]) { const at = (x, y, e) => { const [u, v] = f.plan(c + g * x, e); return [u, v, y]; }, q = [at(0, peak + 0.12, 0.7), at(c + over, low + 0.12, 0.7), at(c + over, low + 0.12, -back), at(0, peak + 0.12, -back)]; d.roof(B.tile, ...(g > 0 ? q : [q[3], q[2], q[1], q[0]])); const r = [at(0, peak - 0.1, 0.7), at(c + over, low - 0.1, 0.7), at(c + over, low - 0.1, -0.4), at(0, peak - 0.1, -0.4)]; k.s.quad(B.oak, ...(g > 0 ? r : r.reverse()).map(([u, v, y]) => [u, y, -v])); const p = (x, y) => f.at(c + g * x, y, 0.62); d.k.s.bar(B.oak, p(0, peak - 0.1), p(c + over, low - 0.1), -0.2, 0.2); }
    const [u, v] = f.plan(c, 0.7); k.turned(B.oak, u, v, [[0.12, peak - 0.7], [0.12, peak + 0.5], [0.18, peak + 0.7], [0.02, peak + 1.4]], 6);
  };
  /** A cluster of round brick chimneys with fat tops, on a stone or brick stack. */
  const stacks = (u, v, n, top, along = "u", m = B.brick) => { const w = n * 0.95; d.box(m, u - (along === "u" ? w / 2 : 0.6), u + (along === "u" ? w / 2 : 0.6), v - (along === "u" ? 0.6 : w / 2), v + (along === "u" ? 0.6 : w / 2), EAVES - 0.5, top - 3); for (let i = 0; i < n; i++) { const g = (i - (n - 1) / 2) * 0.95, [x, y] = along === "u" ? [u + g, v] : [u, v + g]; k.turned(B.brick, x, y, [[0.46, top - 3], [0.46, top - 2.7], [0.36, top - 2.5], [0.36, top - 0.9], [0.44, top - 0.7], [0.4, top - 0.55], [0.52, top - 0.3], [0.52, top], [0.3, top]], 8); for (let j = 0; j < 6; j++) { const a0 = j * 1.05, a1 = a0 + 2.1, p = (a, z) => [x + Math.cos(a) * 0.38, z, -(y + Math.sin(a) * 0.38)]; k.s.bar(B.brick, p(a0, top - 2.5), p(a1, top - 0.9), -0.05, 0.05); } } };

  // ---------- Great Marlborough Street: gables with recessed galleries between them ----------
  const V = 16.8, seg = (a, b) => [[b, V], [a, V]]; // Seen from the street, the front runs from high u to low u.
  const link = (a, b, stone = false) => {
    const f = side(...seg(a, b)), w = f.long; shop(f, 0, w); if (stone) { k.pane(B.stone, f, 0, w, SHOP, EAVES, 0.3); for (const y of [30.4, 33.6]) for (const u of [w * 0.3, w * 0.7]) window({ ...f, at: (s, y0, e) => f.at(s, y0, e + 0.3) }, u, 1.2, y, y + 2); }
    else timber(f, 0, w, [[0, w / 2, w * 0.6], [1, w / 2, w * 0.62], [2, w / 2, w * 0.62]]);
    if (!stone) { const g = side(...seg(a, b)); k.block(B.oak, g, 0, w, SHOP + 0.3, SHOP + 0.42, 0, 1); k.block(B.oak, g, 0, w, 30.4, 30.55, 0.8, 1); for (let u = 0.15; u < w; u += 0.3) k.block(B.oak, g, u - 0.05, u + 0.05, SHOP + 0.4, 30.4, 0.86, 0.94); d.roof(B.tile, [...g.plan(0, 1.1), 32.6], [...g.plan(w, 1.1), 32.6], [...g.plan(w, 0), 33.4], [...g.plan(0, 0), 33.4]); for (const u of [0.1, w / 2, w - 0.1]) k.block(B.oak, g, u - 0.09, u + 0.09, SHOP + 0.4, 32.7, 0.8, 0.98); }
    k.block(B.oak, f, 0, w, EAVES - 0.1, EAVES + 0.1, 0, 0.5);
  };
  const bay = (w, c = w / 2) => [[0, c, w * 0.42], [1, c - w * 0.27, 1.1], [1, c + w * 0.27, 1.1], [1, c, 1.7], [2, c, 2.2, 0.8]];
  const plan = [[30.6, 40.25, 44.4], [18.6, 26, 43.8], [2.6, 10.4, 43.6], [-9.8, -3.2, 43.4], [-20.6, -13.2, 43.6], [-36.4, -28.6, 44.2]];
  plan.forEach(([a, b, peak], i) => gable(...seg(a, b), i % 2 ? [[0, (b - a) / 2, 3, 0.7], [1, (b - a) / 2, 3.2], [2, (b - a) / 2, 2.6, 0.7]] : bay(b - a), peak, 12));
  for (const [a, b, s] of [[26, 30.6], [10.4, 18.6], [-3.2, 2.6, true], [-13.2, -9.8], [-28.6, -20.6]]) link(a, b, s);
  // The gilded ship on its stone gable.
  { const f = side(...seg(-3.2, 2.6)), c = f.long / 2; k.slab(B.stone, f, [[0.4, EAVES], [f.long - 0.4, EAVES], [c + 0.9, 42.6], [c - 0.9, 42.6]], -0.8, 0.3); const [u, v] = f.plan(c, -0.3); k.turned(B.gold, u, v, [[0.08, 42.6], [0.08, 45.2], [0.01, 45.4]], 5); k.slab(B.gold, f, [[c - 0.6, 43], [c + 0.6, 43], [c + 0.95, 43.6], [c - 0.95, 43.7]], -0.55, -0.05); k.slab(B.gold, f, [[c - 0.75, 43.9], [c + 0.6, 43.9], [c + 0.5, 44.9], [c - 0.5, 44.9]], -0.35, -0.25); }

  // ---------- The two ends: Kingly Street and the side toward Regent Street ----------
  const E = 39.4;
  gable([E, 0], [E, 7.6], [[0, 3.8, 3], [1, 3.8, 3.2, 0.6], [2, 3.8, 2.8]], 43.6, 9); gable([E, 7.6], [E, 17.65], [[0, 5, 3.6], [1, 5, 3.8], [2, 5, 3.8]], 45, 9);
  const wa = [-37, V], wb = [-39.6, 12.4], wc = [-37.7, 0.6], wd = [-34, -17]; { const f = side(wa, wb); shop(f, 0, f.long); timber(f, 0, f.long, [[1, f.long / 2, 1.8]]); } gable(wb, wc, [[0, 6, 3.6], [1, 6, 3.4, 1], [2, 6, 3.4, 1]], 45, 10); { const f = side(wc, wd); k.pane(B.stone, f, 0, f.long, LOW, EAVES, 0); for (const y of [30.4, 33.8]) for (const u of [2.4, 6, 9.6, 13.2]) window(f, u, 1.7, y, y + 2.2); }
  const back = [wd, [-8, -12.6], [-7.8, -10.9], [25, -7.5], [25, -9], [36.8, -7.9], [36.4, -2.8], [E, 0]]; for (let i = 0; i + 1 < back.length; i++) { const f = side(back[i], back[i + 1]); k.pane(B.brick, f, 0, f.long, LOW, EAVES, 0); if (f.long > 8) for (const y of [27, 30.4, 33.8, 36.8]) for (let u = 2; u < f.long - 1; u += 3.6) window(f, u, 1.6, y, y + 1.8); }
  k.lid(B.lead, [...back.slice(0, -1), [E, 0], [E, V], wa, wb, wc], EAVES);

  // ---------- Roofs behind the gables, and the chimneys ----------
  d.ridged(B.tile, -37.4, E, 9.4, V + 0.2, EAVES, 42.7, { along: "u", hip: 2.6, wall: B.plaster }); d.ridged(B.tile, -36.6, 20, -6.4, 4, EAVES, 43.6, { along: "u", hip: 3, wall: B.plaster }); for (const u of [-16.4, -4.6, 3.4, 26]) d.ridged(B.tile, u - 3.6, u + 3.6, -6, 10, EAVES, 43.8, { along: "v", hip: 0.5, wall: B.plaster });
  for (const [a, b, c, e, h] of [[-21, -9, -12, -4.4, 46.4], [-9, 2.4, -9.8, -4.6, 46.4], [6, 20, -7.4, 0.4, 46.3]]) d.prism(B.brick, B.lead, box(a, b, c, e), EAVES, h); d.ridged(B.tile, 24.4, 36, -6.4, 6, EAVES, 44, { along: "v", hip: 1, wall: B.plaster });
  stacks(20.5, 9.2, 4, 47.4); stacks(-25.4, 7.8, 5, 46.6); stacks(2.2, 9.9, 6, 46.4); stacks(-38.2, 0, 4, 49, "v", B.stone);
}, {
  zero: ZERO, turn: 23.98, building: "w48180840", id: "liberty", name: "Liberty", at: [51.513825, -0.140038], notes: "Plan and heights are from the Environment Agency's laser scans. The timber fronts are estimated from photos, with simpler carving. The clock bridge beside it isn't part of this model. Names and flags are left out.",
});
