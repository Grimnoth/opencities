// Canterbury Cathedral with its cloister and chapter house, drawn in code. Run: node site/scripts/art/canterbury-cathedral.mjs places/gb/canterbury
// The plan, walls, roofs and towers are measured from the Environment Agency's laser scans of 2008 (the west end, which had scaffolding
// later) and 2017. Windows, buttresses and carving follow photos of about 1900 that are out of copyright, in Hartley Withers' book on the
// cathedral (gutenberg.org/ebooks/22832), so their sizes are estimates. u runs along the church toward the east, v to the north.
import { BOTH, M, around, bays, box, canterbury, cross, long, ring, side } from "./canterbury-kit.mjs";

const d = canterbury(), { k } = d, { stone, trim, worn, dark, lead, oak } = M, { PI, cos, max, min, sin, abs } = Math;
const flat = (f, e) => ({ ...f, at: (s, y, z = 0) => f.at(s, y, z + e) });
/** A figure in a niche: a small canopy, a ledge and a simple statue. */
const niche = (f, c, y, h = 2.4, w = 0.9) => { d.flat(f, c, w, y, y + h, { lights: 1, glass: dark }); k.block(trim, f, c - w * 0.6, c + w * 0.6, y - 0.18, y, 0, 0.3); const [u, v] = f.plan(c, 0.14); k.square(trim, u, v, [[0.17, y], [0.2, y + h * 0.4], [0.13, y + h * 0.52], [0.11, y + h * 0.66], [0.03, y + h * 0.7]]); };
/** The tall pinnacle of a tower: an open shaft with four small ones around it. */
const spire = ([u, v], y0, y1, r) => { k.turned(stone, u, v, [[r, y0], [r, y0 + (y1 - y0) * 0.42], [r * 1.18, y0 + (y1 - y0) * 0.44], [r * 1.18, y0 + (y1 - y0) * 0.47]], 8); for (const f of around(ring([u, v], r * 0.99, 8, 22.5))) k.pane(dark, f, f.long * 0.25, f.long * 0.75, y0 + (y1 - y0) * 0.1, y0 + (y1 - y0) * 0.38, 0.03); d.pinnacle(trim, [u, v], y0 + (y1 - y0) * 0.45, y1, r * 0.62, { shaft: 0.25, knobs: 3 }); for (const q of ring([u, v], r * 1.05, 4, 45)) d.pinnacle(trim, q, y0 + (y1 - y0) * 0.36, y0 + (y1 - y0) * 0.68, r * 0.2, { knobs: 0 }); };

// The nave, of about 1400: tall aisle windows, a row of small square ones, flying buttresses and a lead roof.
const NAVE = Array.from({ length: 8 }, (_, i) => -49.1 + 6.1 * i);
for (const g of BOTH) {
  const low = long(g, g * 12.3, -54, -5.4), high = long(g, g * 7.3, -54, -5.8), mids = NAVE.slice(1).map((u, i) => (u + NAVE[i]) / 2);
  const foot = g < 0 ? 3.4 : 6;
  k.wall(stone, low, 0, low.long, 0, 19.4, 0, mids.flatMap((c) => [d.window(low, low.x(c), 3.5, foot, 14.2, { lights: 4, bars: g < 0 ? [8.4] : [], head: "bars" }), d.light(low, low.x(c), 0.9, 16.2, 17.2, { up: 1 })]));
  for (const y of g < 0 ? [2.6, 15.3] : [15.3]) d.band(trim, low, 0, low.long, y, 0.35, 0.2); if (g < 0) k.block(worn, low, 0, low.long, 0, 0.9, 0, 0.3); d.curb(low, 0, low.long, 19.4, 0.7);
  k.lid(lead, box(-54, -5.4, ...(g < 0 ? [-12, -7.3] : [7.3, 12])), 19.7);
  k.wall(stone, high, 0, high.long, 19.7, 31.1, 0, mids.map((c) => d.window(high, high.x(c), 3.7, 21.8, 29.4, { lights: 3, head: "bars" })));
  d.band(trim, high, 0, high.long, 20.9); d.band(trim, high, 0, high.long, 30.9, 0.5, 0.3);
  for (const u of NAVE.slice(0, -1)) {
    d.buttress(stone, low, low.x(u), 1.25, [[5.6, 2.9], [11.6, 2.3], [18.6, 1.6]], 0); d.pinnacle(trim, low.plan(low.x(u), 0.55), 19.4, 24.2, 0.42, { knobs: 2 });
    d.flyer(stone, high, high.x(u), 0.7, [5.1, 21.6], [0, 27.4], 0.75);
    d.buttress(trim, high, high.x(u), 0.8, [[30.6, 0.5]], 20); d.pinnacle(trim, high.plan(high.x(u), 0.05), 31, 35, 0.32, { knobs: 2 });
  }
}
d.ridged(lead, -62, -5.8, -7.6, 7.6, 31.1, 33.8, { wall: null });
for (let u = -52; u < -6; u += 1.52) for (const g of BOTH) d.roof(lead, [u, g * 7.6, 31.16], [u + 0.12, g * 7.6, 31.16], [u + 0.12, 0, 33.88], [u, 0, 33.88]);

// The west front: two towers around the great west window.
{
  const f = cross(-1, -62.4, -3.7, 3.7), m = f.long / 2;
  k.wall(stone, f, 0, f.long, 0, 30.4, 0, [d.door(f, m, 2.6, 5, { rise: 1.7, deep: 1.2 }), d.window(f, m, 6, 8, 26.4, { lights: 7, bars: [12.6, 17.2], rise: 5.2, deep: 0.9, head: "bars", w: 0.18 })]);
  d.gablet(f, m, 4.4, 4.2, 7.4, trim, 0.4); for (const y of [6.6, 28.6]) d.band(trim, f, 0, f.long, y, 0.4, 0.3);
  d.gable(stone, f, 0, f.long, 30.4, 36.4, { cross: true }); d.flat(f, m, 1.7, 30.6, 33.6, { lights: 2 });
}
for (const g of BOTH) {
  const [v0, v1] = g < 0 ? [-13.5, -3.7] : [3.7, 13.5], plan = box(-64, -53.6, v0, v1);
  around(plan).forEach((f, i) => {
    // Sides run south, east, north and west. The one beside the nave starts above its roof.
    const m = f.long / 2, inner = i === (g < 0 ? 2 : 0), foot = i === 1 ? 19.7 : inner ? 30 : 0, pair = (w, a, b) => [-1.9, 1.9].map((c) => d.window(f, m + c, w, a, b, { lights: 2, head: "bars" }));
    const holes = [...pair(1.7, 33.2, 36.6), ...pair(1.6, 27.6, 31), ...pair(1.6, 21.4, 25.2)]; if (!foot) holes.push(d.window(f, m, 3, 5, 12.6, { lights: 3 }), d.light(f, m, 1.1, 17, 18.6));
    k.wall(stone, f, 0, f.long, 0, 38.2, 0, holes.filter((h) => h.y0 >= foot));
    for (const y of [4, 15.4, 20, 26.4, 32.2, 38]) if (y > foot) d.band(trim, f, 0, f.long, y, 0.4, 0.24);
    d.parapet(f, 0, f.long, 38.2, 1.1); d.battlements(stone, f, 0, f.long, 39.2, { low: 0.1, h: 0.75, w: 0.8, gap: 0.6 });
    for (const c of [1, f.long - 1]) {
      const hidden = inner || i === 1; d.buttress(stone, f, c, 1.8, [...(hidden ? [] : [[14.6, 2.4], [25, 1.8]]), [31.6, 1.2], [37, 0.6]], hidden ? 30.5 : 0);
      if (!hidden) { for (const [y, e] of [[5, 2.4], [9.6, 2.4], [18, 1.8], [21.6, 1.8]]) d.flat(flat(f, e), c, 0.9, y, y + 3.2, { lights: 1, glass: worn }); d.pinnacle(trim, f.plan(c, 2), 14.6, 19, 0.32, { knobs: 1 }); d.pinnacle(trim, f.plan(c, 1.45), 25, 29.4, 0.3, { knobs: 1 }); }
    }
    k.block(trim, f, m - 0.14, m + 0.14, 20.4, 38, 0, 0.2); d.pinnacle(trim, f.plan(m, -0.15), 39.4, 42.4, 0.26, { knobs: 1 });
  });
  k.lid(lead, plan, 38.4); for (const [u, v] of plan) spire([u + (u < -60 ? 0.7 : -0.7), v + (v === v0 ? 0.7 : -0.7)], 37.6, 47.4, 1.02);
}
{ // The clock on the southwest tower, and the porch below it, the way in for visitors.
  const f = long(-1, -13.5, -64, -53.6), m = f.long / 2; k.hoop(trim, f, [m, 27.1], [[1.5, 0], [1.45, 0.34], [1.15, 0.34], [1.1, 0.2]], 24); k.slab(M.oak, f, Array.from({ length: 24 }, (_, i) => [m + 1.12 * cos((i * PI) / 12), 27.1 + 1.12 * sin((i * PI) / 12)]), 0, 0.22);
  for (const [a, l] of [[1.1, 0.95], [2.9, 0.65]]) d.rib("paint #c39a3c", f, [[m, 27.1], [m + l * cos(a), 27.1 + l * sin(a)]], 0.12, 0.22, 0.05);
  const P = box(-63.4, -54.4, -18.6, -13.5); around(P).forEach((q, i) => {
    if (i === 2) return; const c = q.long / 2;
    k.wall(stone, q, 0, q.long, 0, 10.6, 0, i === 0 ? [d.door(q, c, 3, 4.6, { rise: 1.9, deep: 0.9 })] : [d.window(q, c, 1.8, 2, 7, { lights: 2 })]); k.block(worn, q, 0, q.long, 0, 0.9, 0, 0.35);
    for (const y of [5.5, 10.4]) d.band(trim, q, 0, q.long, y, 0.35, 0.25); d.parapet(q, 0, q.long, 10.6, 1.1, trim);
    for (const u of i === 0 ? [0.9, 2.1, q.long - 2.1, q.long - 0.9] : [0.8, q.long - 0.8]) niche(q, u, 1.6, 2.8, 0.85);
    for (const u of i === 0 ? [0.9, 2.2, 3.4, q.long - 3.4, q.long - 2.2, q.long - 0.9] : [0.8, c - 0.7, c + 0.7, q.long - 0.8].filter((x) => i === 0 || abs(x - c) > 1)) niche(q, u, 6.5, 2.9, 0.9);
  }); k.lid(lead, P, 10.7);
}

// Bell Harry, the central tower of about 1500, with an eight-sided turret on each corner.
{
  const T = box(-5.8, 6.4, -6.1, 6.1);
  for (const f of around(T)) {
    const m = f.long / 2, two = [-2.15, 2.15].map((c) => m + c);
    k.wall(stone, f, 0, f.long, 22, 58.6, 0, two.flatMap((c) => [d.window(f, c, 2.5, 48.4, 57, { lights: 2, bars: [52.4], deep: 0.7, head: "bars", w: 0.2 }), d.window(f, c, 2.3, 34, 41.4, { lights: 2, bars: [], deep: 0.7, head: "bars", w: 0.2, glass: worn })]));
    for (const c of two) d.gablet(f, c, 3, 55, 58.6, trim, 0.2);
    for (const y of [32.8, 42.6, 47.4, 58.6]) d.band(trim, f, 0, f.long, y, 0.45, 0.3);
    // Two rows of lozenges between the windows.
    for (const c of bays(1.7, f.long - 1.7, 6)) for (const y of [43.9, 46.1]) d.rib(trim, f, [[c - 0.62, y], [c, y - 0.95], [c + 0.62, y], [c, y + 0.95], [c - 0.62, y]], 0.13, 0, 0.12);
    d.buttress(trim, f, m, 0.8, [[41.6, 0.55], [57.6, 0.4]], 30); for (const c of [0.62, 3.6 - 1.15, m - 0.95, m + 0.95, f.long - 2.45, f.long - 0.62]) k.block(trim, f, c - 0.08, c + 0.08, 32.8, 58.4, 0, 0.12);
    d.parapet(f, 0, f.long, 58.7, 1.3); d.battlements(stone, f, 0, f.long, 60, { low: 0.1, h: 0.8, w: 0.85, gap: 0.6 });
    d.pinnacle(trim, f.plan(m, -0.1), 60, 65, 0.36, { knobs: 2 }); for (const c of [m - 2.6, m + 2.6]) d.pinnacle(trim, f.plan(c, -0.1), 60, 63.4, 0.26, { knobs: 1 });
  }
  for (const [u, v] of T) {
    const c = [u + (u < 0 ? 0.5 : -0.5), v + (v < 0 ? 0.5 : -0.5)], r = 1.62; k.turned(stone, ...c, [[r, 22], [r, 60.6]], 8);
    for (const f of around(ring(c, r * 1.0, 8, 0))) for (const [a, b] of [[33.4, 42], [43.2, 47], [48.2, 58]]) { k.pane(worn, f, f.long * 0.2, f.long * 0.8, a, b, 0.02); d.rib(trim, f, [[f.long * 0.14, a], [f.long * 0.14, b - 0.5], [f.long * 0.5, b], [f.long * 0.86, b - 0.5], [f.long * 0.86, a]], 0.1, 0.02, 0.06); }
    for (const y of [32.8, 42.6, 47.4, 58.6]) k.turned(trim, ...c, [[r, y - 0.35], [r + 0.2, y - 0.1], [r + 0.2, y + 0.1], [r, y + 0.3]], 8);
    spire(c, 60.5, 71.6, 1.35);
  }
  k.lid(lead, T, 58.8); d.slopes(lead, box(-5.2, 5.8, -5.5, 5.5), 58.8, [0.3, 0], 59.4);
}

// The western arms, north and south of the tower.
for (const g of BOTH) {
  const end = g < 0 ? -20.8 : 20.4, [v0, v1] = g < 0 ? [end, -6] : [6, end], f = long(g, end, -5.5, 6.2), m = f.long / 2;
  k.wall(stone, f, 0, f.long, 0, 24.4, 0, [d.window(f, m, 6.2, g < 0 ? 7.4 : 9, 22.8, { lights: 7, bars: [11.6, 16], rise: 4.6, deep: 0.8, head: "bars", w: 0.17 }), ...(g < 0 ? [d.window(f, m, 3.4, 2, 5.6, { lights: 3 })] : [])]);
  for (const y of [6.6, 24.2]) d.band(trim, f, 0, f.long, y, 0.4, 0.25); d.parapet(f, 0, f.long, 24.4, 1.3); d.gable(stone, f, 0.9, f.long - 0.9, 24.4, 31.6, { cross: false });
  for (const c of [-1.6, 0, 1.6]) d.flat(f, m + c, 1, 26, 29.2 - abs(c) * 0.9, { lights: 1 }); d.pinnacle(trim, f.plan(m, -0.35), 31.4, 34, 0.28, { knobs: 1 });
  for (const w of BOTH) {
    const s = cross(w, w < 0 ? -5.5 : 6.2, v0, v1), at = s.x((v0 + v1) / 2 + g * 0.7);
    k.wall(stone, s, 0, s.long, 0, 24.4, 0, [d.window(s, at, 4.2, 15.6, 22.8, { lights: 4, head: "bars" }), ...(w < 0 || g > 0 ? [d.window(s, at, 4, 5.6, 13, { lights: 4, head: "bars" })] : [])]);
    for (const y of [14.2, 24.2]) d.band(trim, s, 0, s.long, y, 0.4, 0.25); d.curb(s, 0, s.long, 24.4, 0.7);
  }
  d.ridged(lead, -5.3, 6, ...(g < 0 ? [v0 + 0.5, -5] : [5, v1 - 0.5]), 24.6, 31.4, { along: "v", wall: null });
  // Corner turrets: the ornate one at the southwest is the tallest.
  for (const [u, top] of g < 0 ? [[-5.5, 37.4], [6.2, 29.6]] : [[-5, 35.2], [5.7, 35.6]]) {
    const p = [u + (u < 0 ? 0.3 : -0.3), end - g * 0.3], tall = top > 33; k.turned(stone, ...p, [[1.35, 0], [1.35, 24.6], [tall ? 1.2 : 0.9, 25]], 8);
    if (tall) { k.turned(stone, ...p, [[1.1, 24.6], [1.1, 29.4], [1.35, 29.6], [1.35, 30]], 8); for (const q of around(ring(p, 1.1, 8, 0))) k.pane(dark, q, q.long * 0.22, q.long * 0.78, 25.6, 28.8, 0.03); for (const q of ring(p, 1.15, 8, 22.5)) d.pinnacle(trim, q, 29.6, 31.8, 0.14, { knobs: 0 }); }
    d.pinnacle(trim, p, tall ? 29.8 : 24.8, top, tall ? 0.75 : 0.45, { shaft: 0.3, knobs: 4 });
    d.buttress(stone, f, f.x(u) + (f.x(u) < m ? 0.4 : -0.4), 1.5, [[6, 2], [14, 1.6], [22.6, 1.1]]);
  }
}
d.part([6.6, 16.6], [-21, -14.4], [0, 15], { m: stone, roof: lead, walls: "sew", win: [2.6, 4.4, 12.6, 4], n: 2, props: true, crown: true });

// The Norman and early Gothic choir. Low round windows light the crypt, with rows of small arches over them.
/** One wall of an aisle: crypt windows, crossing arches, a tall window in each bay, and a smaller one above. */
const aisle = (f, n, top, { round = true, upper = true, foot = 0, narrow = false } = {}) => {
  const w = f.long / n, one = narrow ? min(1.5, w * 0.5) : min(2.2, w * 0.55), holes = bays(0, f.long, n).flatMap((c) => [d.norman(f, c, min(1.5, w * 0.45), 0.7, 2.7), (round ? d.norman : d.window)(f, c, one, 5.6, 11.8, round ? { lights: 2, glass: M.pane } : { lights: 2, rise: one * 0.75 }), ...(upper ? [(round ? d.norman : d.window)(f, c, one * 0.72, 13.6, min(16.4, top - 0.9), { lights: 1 })] : [])]).filter((h) => h.y0 >= foot);
  const rows = round && w > 2 ? bays(0, f.long, n).flatMap((c) => d.arcade(f, c - w / 2 + 0.55, c + w / 2 - 0.55, 3.3, 4.9, max(2, Math.round((w - 1.1) / 0.8)), { laced: true })) : [];
  k.wall(stone, f, 0, f.long, 0, top, 0, [...holes, ...rows]); for (const y of [3.1, 5.2, 12.7, top - 0.1]) d.band(trim, f, 0, f.long, y, 0.28, 0.17); d.curb(f, 0, f.long, top, 0.7);
  for (let i = 0; i <= n; i++) d.buttress(stone, f, min(f.long - 0.45, max(0.45, i * w)), 0.9, [[5, 0.9], [top - 1.4, 0.55]]);
};
for (const g of BOTH) {
  const low = long(g, g * 14.3, 6.2, 31.4), high = long(g, g < 0 ? -8 : 7.2, 6.2, 31.4), n = 5, h = g < 0 ? 18.7 : 15.4;
  aisle(low, n, h); d.roof(lead, ...[[14.1, h + 0.1], [g < 0 ? 8 : 7.2, 19.4]].flatMap(([v, z], i) => (i ? [31.4, 6.2] : [6.2, 31.4]).map((u) => [u, g * v, z])));
  k.wall(stone, high, 0, high.long, 19, 24.8, 0, bays(0, high.long, n).map((c) => d.window(high, c, 1.7, 20.2, 23.9, { lights: 1 }))); d.band(trim, high, 0, high.long, 24.8, 0.4, 0.25);
  for (let i = 1; i < n; i++) d.buttress(stone, high, (high.long * i) / n, 0.9, [[24, 0.45]], 19);
}
d.ridged(lead, 6, 38, -8.3, 7.5, 24.7, 32.3, { wall: null }); d.ridged(lead, 37.6, 44.4, -8.6, 7.1, 24.5, 32.3, { wall: null });

// The eastern arms with their round-headed windows, and the two stair towers of about 1120 beside them.
for (const g of BOTH) {
  const end = g < 0 ? -25.5 : 24.6, [v0, v1] = g < 0 ? [end, -7.6] : [6.8, end], f = long(g, end, 31.4, 44.2), m = f.long / 2;
  const trio = (y0, y1, w, gap = 3.6) => [-gap, 0, gap].map((c) => d.norman(f, m + c, w, y0, y1)), hid = g > 0 ? 14 : 0;
  k.wall(stone, f, 0, f.long, 0, 24.4, 0, [...trio(0.8, 2.8, 1.5), ...trio(5.8, 11.4, 1.9), ...trio(13.6, 16.8, 1.5), ...trio(18.6, 23, 1.7), ...d.arcade(f, 1.6, f.long - 1.6, 3.3, 4.9, 12, { laced: true }), ...d.arcade(f, 1.6, f.long - 1.6, 11.9, 13.2, 14)].filter((h) => h.y0 > hid));
  for (const y of [3.1, 5.2, 11.7, 13.4, 17.6, 24.2]) d.band(trim, f, 0, f.long, y, 0.28, 0.17);
  d.gable(stone, f, 0, f.long, 24.4, 32.8, { cross: false }); d.rose(f, [m, 27.4], 1.75, { spokes: 8 });
  for (const c of [0.8, f.long - 0.8]) { d.buttress(stone, f, c, 1.6, [[12, 0.7], [23.6, 0.45]]); d.pinnacle(trim, f.plan(c, -0.4), 24.4, 27.4, 0.42, { knobs: 0 }); }
  for (const w of BOTH) {
    const s = cross(w, w < 0 ? 31.4 : 44.2, v0, v1), n = 2, out = s.x(g < 0 ? v0 + 5 : v1 - 4.6);
    k.wall(stone, s, 0, s.long, 0, 24.4, 0, [...bays(out - 4.4, out + 4.4, n).flatMap((c) => [d.norman(s, c, 1.9, 5.8, 11.4), d.norman(s, c, 1.4, 13.6, 16.6)]), ...bays(0, s.long, 4).map((c) => d.norman(s, c, 1.6, 19, 23))]);
    for (const y of [3.1, 5.2, 12.7, 17.6, 24.2]) d.band(trim, s, 0, s.long, y, 0.28, 0.17);
  }
  d.ridged(lead, 31.2, 44.4, ...(g < 0 ? [v0 + 0.5, -0.5] : [-0.5, v1 - 0.5]), 24.4, 32.2, { along: "v", wall: null });
  const c = g < 0 ? [30, -16.4] : [30.8, 15.8], tip = g < 0 ? 38 : 39, T = box(c[0] - 2.5, c[0] + 2.5, c[1] - 2.6, c[1] + 2.6), top = tip - 6;
  for (const q of around(T)) {
    const rows = [[17.6, 19.6], [20.4, 22.8], [23.6, 26], [26.8, 28.8], [29.4, top - 0.7]]; k.wall(stone, q, 0, q.long, 0, top, 0, [...rows.flatMap(([a, b], i) => d.arcade(q, 0.6, q.long - 0.6, a, b, i % 2 ? 4 : 5, { laced: i === 2 })), d.norman(q, q.long / 2, 0.9, 6, 9), ...d.arcade(q, 0.6, q.long - 0.6, 11.6, 13.6, 4)]);
    for (const [a] of rows) d.band(trim, q, 0, q.long, a - 0.4, 0.24, 0.16); d.band(trim, q, 0, q.long, top, 0.4, 0.3); for (const e of [0.3, q.long - 0.3]) k.block(trim, q, e - 0.22, e + 0.22, 0, top, 0, 0.12);
  }
  k.lid(stone, T, top); d.slopes(lead, box(c[0] - 2.75, c[0] + 2.75, c[1] - 2.85, c[1] + 2.85), top + 0.05, c, tip);
}

// The presbytery and the Trinity Chapel, where the shrine of Thomas Becket stood. The church narrows, then ends in a half circle.
const curve = (list, c, r, n = 7) => [...list, ...Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 + (PI * i) / n; return [c[0] + r * cos(a), c[1] + r * sin(a)]; })];
{
  const c = [75.4, -1.2], inner = [...curve([[44.2, -8.5], [50, -8.4], [56, -8.1], [62, -7.4], [69, -7.2]], c, 6), [69, 4.8], [62, 5.2], [56, 6.3], [50, 6.9], [44.2, 7.1]], outer = [...curve([[44.2, -15.2], [50, -15], [56, -14.6], [62, -13.8], [69, -13.2]], c, 11.7), [69, 11], [62, 11.6], [56, 12.8], [50, 14], [44.2, 14.4]];
  const walls = (plan) => plan.slice(0, -1).map((p, i) => side(p, plan[i + 1])), rows = [walls(outer), walls(inner)];
  rows[0].forEach((f, i) => { const gothic = i > 2 && i < outer.length - 4; aisle(f, 1, 16, { round: !gothic, upper: !gothic, narrow: i > 4 && i < 12 }); });
  rows[1].forEach((f) => { k.wall(stone, f, 0, f.long, 17.6, 24.5, 0, f.long > 4 ? bays(0, f.long, 2).map((s) => d.window(f, s, 1.3, 19.8, 23.6, { lights: 1 })) : [d.window(f, f.long / 2, 1.15, 19.8, 23.6, { lights: 1 })]); d.band(trim, f, 0, f.long, 24.4, 0.4, 0.25); d.band(trim, f, 0, f.long, 19, 0.25, 0.14); });
  const crest = inner.map(([u]) => [min(u, 75.4), -0.8 - (min(u, 75.4) - 44) * 0.013]), high = (u) => 32.3 - (u - 44) * 0.052;
  for (let i = 0; i + 1 < inner.length; i++) {
    const [a, b, p, q, x, y] = [inner[i], inner[i + 1], outer[i], outer[i + 1], crest[i], crest[i + 1]];
    d.roof(lead, [...p, 16.2], [...q, 16.2], [...b, 18.7], [...a, 18.7]); d.roof(lead, [...a, 24.5], [...b, 24.5], [...y, high(y[0])], ...(x[0] === y[0] ? [] : [[...x, high(x[0])]]));
    // Low props carry the weight of the vault over the aisle.
    if (i > 0) { const l = Math.hypot(p[0] - a[0], p[1] - a[1]), o = [(p[0] - a[0]) / l, (p[1] - a[1]) / l], f = side([a[0] - o[1] * -0.5, a[1] + o[0] * -0.5], [a[0] - o[1] * 0.5, a[1] + o[0] * 0.5]); d.flyer(stone, f, 0.5, 0.6, [l + 0.2, 17.6], [0, 21.6], 0.6); k.square(trim, ...f.plan(0.5, l + 0.05), [[0.42, 15.8], [0.42, 18], [0.05, 19]]); }
  }
}

// The Corona, the round chapel at the far east end, with two stair turrets. Its top was never finished.
{
  const c = [91.2, -2.2], R = 6.7, plan = ring(c, R, 14, 90 / 7);
  around(plan).forEach((f) => { if (f.out[0] < -0.72) return; const m = f.long / 2; k.wall(stone, f, 0, f.long, 0, 23.6, 0, [d.window(f, m, 1.25, 1, 3.4, { lights: 1 }), d.window(f, m, 1.35, 6, 12.8, { lights: 1 }), d.window(f, m, 1.35, 15.4, 21.6, { lights: 1 })]); for (const y of [4.6, 14.2, 23.4]) d.band(trim, f, 0, f.long, y, 0.35, 0.2); d.battlements(worn, f, 0, f.long, 23.6, { low: 0.5, h: 0.9, w: 1, gap: 0.8 }); });
  plan.forEach((p, i) => { const a = ((90 / 7 + (i * 360) / 14) * PI) / 180, o = [cos(a), sin(a)]; if (o[0] < -0.5) return; const f = side([p[0] + o[1] * 0.5, p[1] - o[0] * 0.5], [p[0] - o[1] * 0.5, p[1] + o[0] * 0.5]); d.buttress(stone, f, 0.5, 1, [[4.6, 1.3], [13.4, 1], [22, 0.6]]); });
  k.lid(lead, plan, 23.5); for (const v of [5.2, -9.7]) { const p = [86.8, v]; k.turned(stone, ...p, [[1.9, 0], [1.9, 26], [2.05, 26.1], [2.05, 26.5]], 8); k.turned(lead, ...p, [[2, 26.5], [0.05, 28.2]], 8); for (const f of around(ring(p, 1.9, 8, 0))) for (const y of [8, 16, 22]) k.pane(dark, f, f.long * 0.4, f.long * 0.6, y, y + 1.4, 0.03); }
  for (const g of BOTH) { const f = long(g, g < 0 ? -8.4 : 4, 83, 88); k.wall(stone, f, 0, f.long, 0, 23.6, 0); } const w = cross(-1, 83, -8.4, 4); k.wall(stone, w, 0, w.long, 15.8, 23.6, 0); k.lid(lead, box(83, 88, -8.4, 4), 23.5);
}

// The two chapels that stand at an angle: St Anselm's on the south, and St Andrew's with the treasury on the north.
const chapel = (plan, y0, h, n, windows) => { around(plan).forEach((f, i) => { if (windows.includes(i)) { const q = n[i] ?? 1; aisle(f, q, h, { upper: h > 15.5 }); } else k.wall(stone, f, 0, f.long, y0, h, 0); }); k.lid(lead, plan, h + 0.05); };
chapel([[50.4, -13], [51.2, -19.2], [54.6, -18.8], [56.4, -22], [58.6, -22.8], [61.4, -21.6], [63.8, -19], [65.6, -12.6]], 0, 15.9, {}, [0, 1, 2, 3, 4, 5, 6]);
chapel([[50.6, 12], [64.4, 11], [67, 20], [57.6, 22.4], [55.2, 17.2], [51.2, 17]], 0, 15.9, {}, [1, 2, 3, 4, 5]);
chapel([[57.6, 22.4], [67, 20], [69, 26.7], [60.8, 29.4]], 0, 13.4, {}, [1, 2, 3]);

// The buildings of the monks on the north side: the cloister, the chapter house, the library, and the passage with the water tower.
{
  const y = 4.2, X = [-46, -40.4, -10.6, -4.8], Y = [12.4, 18.2, 49, 55];
  for (const a of [box(X[0], X[3], Y[0], Y[1]), box(X[0], X[3], Y[2], Y[3]), box(X[0], X[1], Y[1], Y[2]), box(X[2], X[3], Y[1], Y[2])]) k.lid(lead, a, y + 0.05);
  for (const f of [side([X[2], Y[1]], [X[1], Y[1]]), side([X[1], Y[1]], [X[1], Y[2]]), side([X[1], Y[2]], [X[2], Y[2]]), side([X[2], Y[2]], [X[2], Y[1]])]) {
    const n = Math.round(f.long / 3.7), w = f.long / n;
    k.wall(stone, f, 0, f.long, 0, y, 0, bays(0, f.long, n).map((c) => d.window(f, c, w - 1, 0.8, 3.7, { lights: 4, rise: 1.5, glass: dark }))); d.battlements(trim, f, 0, f.long, y, { low: 0.3, h: 0.4, w: 0.7, gap: 0.5 });
    for (let i = 0; i <= n; i++) { const c = min(f.long - 0.3, max(0.3, i * w)); d.buttress(trim, f, c, 0.55, [[3.4, 0.7]]); d.pinnacle(trim, f.plan(c, 0.3), 3.8, 6, 0.2, { knobs: 1 }); }
  }
  for (const f of [side([X[0], Y[3]], [X[0], Y[0]]), side([X[3], Y[3]], [X[0], Y[3]])]) { k.wall(stone, f, 0, f.long, 0, y, 0, [d.door(f, f.long / 2, 1.8, 3, { rise: 1.2 })]); d.battlements(stone, f, 0, f.long, y, { low: 0.3, h: 0.4, w: 0.9, gap: 0.6 }); for (const c of bays(0, f.long, 9)) d.buttress(stone, f, c - 2, 0.6, [[3.4, 0.6]]); }

  // The chapter house has a large window in each end.
  const big = (f) => [d.window(f, f.long / 2, 7, 5.2, 14.6, { lights: 7, bars: [9.6], rise: 4.2, head: "bars", w: 0.17 })], C = box(-4.7, 25.2, 24.2, 37.4);
  around(C).forEach((f, i) => { k.wall(stone, f, 0, f.long, 0, i % 2 ? 15.4 : 14, 0, i % 2 ? big(f) : bays(0, f.long, 7).map((c) => d.window(f, c, 2.2, 10.2, 13.2, { lights: 2 }))); if (i % 2) d.gable(stone, f, 0, f.long, 15.4, 19.2); else { d.battlements(stone, f, 0, f.long, 14, { low: 0.4, h: 0.5, w: 1, gap: 0.7 }); for (let j = 0; j <= 7; j++) d.buttress(stone, f, min(f.long - 0.4, max(0.4, (j * f.long) / 7)), 0.8, [[7, 0.9], [13.2, 0.5]]); } });
  d.ridged(lead, -4.3, 24.8, 24.6, 37, 14.3, 18.7, { wall: null });
  d.part([-3.6, 21.2], [37.4, 54.6], [0, 9], { m: "stone #a59b84", roof: lead, walls: "enw", win: [1.6, 4.6, 7.6, 2], n: 5, crown: true }); d.part([0.8, 17.8], [40.2, 49.6], [9, 10.2, 13.9], { m: "stone #a59b84", roof: lead, over: 0.1 });
  d.part([7.4, 18.4], [14.6, 21.6], [0, 11.6], { m: stone, roof: lead, walls: "new", win: [1.6, 5, 9.4, 2], n: 2, crown: true }); d.part([6.2, 27.8], [21.4, 24.2], [0, 7], { m: stone, roof: lead });
  d.part([22, 31.8], [33, 41], [0, 11.6], { m: stone, roof: lead, win: [1.5, 5.4, 9.6, 2], n: 2, crown: true, round: true }); d.part([31.6, 40.2], [24.4, 37], [0, 13.4], { m: stone, roof: lead, walls: "enw", win: [1.7, 6, 11, 2], n: 3, crown: true, round: true });
  d.part([40.2, 60], [31.6, 39.6], [0, 7.6, 10.6], { m: "stone #a59b84", win: [1.4, 3.4, 6.2, 2], n: 5 });
  // The water tower stands on open arches, and once fed the whole monastery.
  const c = [35.9, 39.4], O = ring(c, 4.5, 8, 22.5); around(O).forEach((f) => { const m = f.long / 2; k.wall(stone, f, 0, f.long, 0, 13.4, 0, [d.norman(f, m, 2.3, 0.2, 4.4, { glass: dark, lights: 1 }), d.window(f, m, 1.7, 7, 11.4, { lights: 2, head: "bars" }), ...d.arcade(f, 0.3, f.long - 0.3, 5.3, 6.4, 4)]); for (const y of [5, 6.7, 13.2]) d.band(trim, f, 0, f.long, y, 0.25, 0.16); d.battlements(stone, f, 0, f.long, 13.4, { low: 0.3, h: 0.5, w: 0.8, gap: 0.6 }); }); d.slopes(lead, O, 13.4, c, 14.6);
}

d.count("cathedral");
await d.place(process.argv[2], {
  home: [51.2798186, 1.0827173], turn: -7.5, id: "canterbury-cathedral", name: "Canterbury Cathedral", building: "w28021345", replaces: ["w150766534"],
  notes: "The plan, walls, roofs and towers are measured from the Environment Agency's laser scans. The tips of the pinnacles, which a scan misses, are raised to the heights of about 72 m (Bell Harry) and 47 m (west towers). Windows, buttresses, small arches and carving follow photos of about 1900 that are out of copyright, so their sizes and number are estimates. The statues are simple shapes.",
});
