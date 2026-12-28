// York Minster, drawn in code. Run: node site/scripts/art/york-minster.mjs places/gb/york
// Its plan, walls, roofs and towers are measured from the Environment Agency's laser scan. The windows, buttresses and stonework
// follow openly licensed photos, with their sizes estimated from them. u runs along the church toward the east, v to the north.
import { M, around, bays, box, ring, side, york } from "./york-kit.mjs";

const d = york(), { k } = d, { stone, trim, worn, dark, lead, pane } = M;
const MID = -0.8, HIGH = 9.6, LOW = 17.85, CROSS = -10;
/** The long wall facing south (-1) or north (1), `h` meters from the middle, with `x(u)` for a spot along it. */
const long = (g, u0, u1, h) => { const v = MID + g * h, f = g < 0 ? side([u0, v], [u1, v]) : side([u1, v], [u0, v]); return Object.assign(f, { x: (u) => (g < 0 ? u - u0 : u1 - u) }); };
/** A wall across, facing west (-1) or east (1), between two spots north and south. */
const cross = (g, v0, v1, u) => { const f = g > 0 ? side([u, v0], [u, v1]) : side([u, v1], [u, v0]); return Object.assign(f, { x: (v) => (g > 0 ? v - v0 : v1 - v) }); };
const BOTH = [-1, 1];
/** A pierced parapet: a rail on small posts, with a dark gap showing between them. */
const parapet = (f, a, b, y, h = 1.5, m = stone) => {
  k.pane(dark, f, a, b, y, y + h, -0.12); d.back(m, f, a, b, y - 0.1, y + h, -0.45);
  k.block(m, f, a, b, y + h - 0.35, y + h, -0.45, 0.06); k.block(m, f, a, b, y - 0.1, y + 0.3, -0.45, 0.06);
  const n = Math.max(1, Math.round((b - a) / 0.95)), w = (b - a) / n; for (let i = 0; i <= n; i++) k.pane(m, f, Math.max(a, a + i * w - 0.17), Math.min(b, a + i * w + 0.17), y + 0.3, y + h - 0.35, 0.03);
};
const window = (f, c, w, y0, y1, o) => { const h = d.gothic(f, c, w, y0, y1, o); d.hood(f, h, trim, 0.24, 0.14); return h; };
/** A window drawn on the wall, for gables that aren't cut open. */
const flat = (f, c, w, y0, y1, o = {}) => { const h = d.gothic(f, c, w, y0, y1, o); h.fill(h, 0.03); d.hood(f, h, trim, 0.2, 0.18); };

// The nave and the choir: high walls with large windows over lower aisles, buttresses with pinnacles, and lead roofs.
const NAVE = [-73, -65, -57, -49, -41, -33, -25.2], CHOIR = [5.5, 14, 22, 30, 38, 45.6, 53.5, 61.3, 68.5];
for (const g of BOTH) for (const [edges, high0, high1, bars, nave] of [[NAVE, -73, -19.7, [9.2], true], [CHOIR, -0.3, 68.5, [8.2, 11.4], false]]) {
  const a = edges[0], b = edges.at(-1), low = long(g, a, b, LOW), high = long(g, high0, high1, HIGH), mids = edges.slice(1).map((u, i) => [(u + edges[i]) / 2, u - edges[i]]);
  const small = ([c]) => !nave && c > 30 && c < 38;
  k.wall(stone, low, 0, low.long, 0, 16.6, 0, mids.filter((q) => !small(q)).map(([c]) => window(low, low.x(c), nave ? 4.3 : 4.5, 4.4, 14.6, { lights: nave ? 3 : 4, bars: nave ? [] : [8.6], head: nave ? "ring" : "bars" })));
  d.band(trim, low, 0, low.long, 3.7); d.band(trim, low, 0, low.long, 16.6, 0.5, 0.3); parapet(low, 0, low.long, 16.7, 1.4);
  k.wall(stone, high, 0, high.long, 17.5, 29.4, 0, [...mids, ...(nave ? [] : [[2.6, 5]])].map(([c, w]) => window(high, high.x(c), Math.min(5.2, w - 2.2), 20.3, 28.8, { lights: nave ? 5 : 5, bars: nave ? [] : [24], head: nave ? "ring" : "bars" })));
  d.band(trim, high, 0, high.long, 29.4, 0.5, 0.3); parapet(high, 0, high.long, 29.5, 1.6);
  d.roof(lead, ...[[a, LOW - 0.4, 16.5], [b, LOW - 0.4, 16.5], [b, HIGH, 19.7], [a, HIGH, 19.7]].map(([u, h, z]) => [u, MID + g * h, z]));
  for (const [u, w] of [[a, -1], [b, 1]]) d.face(stone, [w, 0, 0], ...[[LOW - 0.4, 16.5], [HIGH, 16.5], [HIGH, 19.7]].map(([h, z]) => [u, z, -(MID + g * h)]));
  for (const u of edges) {
    if (u === -73 || u === 5.5 || u === 68.5) continue;
    const inner = !nave && (u === 30 || u === 38);
    if (!inner) {
      d.buttress(stone, low, low.x(u), 1.7, [[4, 2.4], [10.5, 2.1], [17.6, 1.6]]);
      d.pinnacle(trim, [u, MID + g * (LOW + 0.75)], 17.2, nave ? 26.6 : 27.6, 0.62, { shaft: 0.42, knobs: 4 });
      // Props over the aisle: the nave's are of 1905, the choir has none.
      if (nave) d.flyer(stone, high, high.x(u), 0.9, [LOW - HIGH + 0.3, 19.6], [0, 26.2], 0.9);
    }
    d.buttress(trim, high, high.x(u), 1, [[29.2, 0.55]], 18.6); d.pinnacle(trim, [u, MID + g * (HIGH + 0.15)], 30.6, nave ? 34 : 35.4, 0.36);
  }
  if (g > 0) d.ridged(lead, high0, high1, MID - HIGH + 0.45, MID + HIGH - 0.45, 29.6, 35.4);
}
// The two small arms of the choir, with a tall window from the ground to the top.
for (const g of BOTH) {
  const front = long(g, 30, 38, LOW + 0.25);
  k.wall(stone, front, 0, front.long, 0, 29.6, 0, [window(front, 4, 5, 5, 28.4, { lights: 5, bars: [9.5, 14, 18.5, 22.8], head: "bars" })]);
  parapet(front, 0, front.long, 29.6, 1.6);
  for (const [w, u] of [[-1, 30], [1, 38]]) { const s = cross(w, ...(g < 0 ? [MID - LOW - 0.25, MID - HIGH] : [MID + HIGH, MID + LOW + 0.25]), u); k.wall(stone, s, 0, s.long, 14, 29.6, 0, [window(s, s.long / 2, 3, 20, 28, { lights: 3, head: "bars" })]); parapet(s, 0, s.long, 29.6, 1.6); }
  const [v0, v1] = g < 0 ? [MID - LOW, MID - HIGH + 1] : [MID + HIGH - 1, MID + LOW]; d.ridged(lead, 30.4, 37.6, v0, v1, 29.8, 32, { along: "v" });
  for (const u of [30, 38]) { d.buttress(stone, front, front.x(u) + (u === 30 ? 0.4 : -0.4) * (g < 0 ? 1 : -1), 1.5, [[5, 2], [16, 1.6], [27, 1.1]]); d.pinnacle(trim, [u, MID + g * (LOW + 0.4)], 29.6, 37, 0.6, { knobs: 4 }); }
}

// The east end, with the largest medieval window in England.
{
  const f = cross(1, MID - LOW, MID + LOW, 68.5), at = (v) => f.x(MID + v);
  k.wall(stone, f, at(-HIGH), at(HIGH), 0, 32.4, 0, [window(f, at(0), 10.2, 5.4, 30.2, { lights: 9, bars: [8.6, 11.8, 15, 18.2, 21.2], deep: 0.8, rise: 8.4, head: "bars", w: 0.2 })]);
  d.hood(f, { u0: at(-5.1), u1: at(5.1), y1: 30.2, rise: 8.4 }, trim, 0.5, 0.4);
  k.slab(stone, f, [[at(-HIGH), 32.4], [at(HIGH), 32.4], [at(HIGH), 33.4], [at(0), 36.4], [at(-HIGH), 33.4]], -0.5, 0);
  for (const v of bays(-8, 8, 11)) d.pinnacle(trim, [68.4, MID + v], 33.2 + (1 - Math.abs(v) / 9.6) * 2.4, 36 + (1 - Math.abs(v) / 9.6) * 3, 0.22, { knobs: 1 });
  for (const g of BOTH) {
    const [a, b] = [at(g * HIGH), at(g * LOW)].sort((x, y) => x - y), mid = (a + b) / 2;
    k.wall(stone, f, a, b, 0, 17.5, 0, [window(f, mid, 4.3, 4.6, 14.8, { lights: 4, bars: [8.6], head: "bars" })]); parapet(f, a, b, 17.5, 1.5);
    for (const [v, w, r, tip, top] of [[HIGH + 0.2, 2.2, 1, 42.6, 33.4], [LOW - 0.2, 2, 0.95, 31.5, 20]]) {
      d.buttress(stone, f, at(g * v), w, [[4.5, 2.2], [12, 1.9], [22, 1.4]].filter(([h]) => h < top - 4).concat([[top - 1.6, 0.9]]));
      d.prism(stone, trim, box(66.9, 69, MID + g * v - 1.1, MID + g * v + 1.1), 14, top); d.pinnacle(trim, [67.9, MID + g * v], top, tip, r, { shaft: 0.36, knobs: 5 });
    }
  }
}

// The arms north and south of the tower, about 200 years older, with narrow pointed windows.
for (const g of BOTH) {
  const end = g < 0 ? -37.6 : 35.6, start = MID + g * LOW, [v0, v1] = [Math.min(start, end), Math.max(start, end)], mids = bays(v0, v1, 3);
  for (const w of BOTH) {
    const high = cross(w, Math.min(end, MID + g * HIGH), Math.max(end, MID + g * HIGH), CROSS + w * 9.7), low = cross(w, v0, v1, CROSS + w * 15.5);
    const lancets = (f, list, wide, y0, y1, n, gap) => list.flatMap((v) => bays(-0.5 * n * gap, 0.5 * n * gap, n).map((q) => window(f, f.x(v) + q, wide, y0, y1, { lights: 1 })));
    k.wall(stone, low, 0, low.long, 0, 13.6, 0, lancets(low, mids, 1.1, 4.6, 11, 2, 2.4)); d.band(trim, low, 0, low.long, 3.6); d.band(trim, low, 0, low.long, 13.6, 0.6, 0.35); k.block(stone, low, 0, low.long, 13.6, 14.4, -0.4, 0.1);
    k.wall(stone, high, 0, high.long, 13.6, 24, 0, lancets(high, mids, 1.05, 18.6, 22.8, 3, 1.75)); d.band(trim, high, 0, high.long, 24, 0.7, 0.4); k.block(stone, high, 0, high.long, 24, 24.9, -0.4, 0.15);
    d.roof(lead, [CROSS + w * 15.2, v0, 14], [CROSS + w * 15.2, v1, 14], [CROSS + w * 9.7, v1, 18.1], [CROSS + w * 9.7, v0, 18.1]);
    for (let i = 1; i < 3; i++) d.buttress(stone, low, (low.long * i) / 3, 1.2, [[7, 1.2], [12.4, 0.8]]);
  }
  d.ridged(lead, CROSS - 9.4, CROSS + 9.4, Math.min(MID, end - g * 0.4), Math.max(MID, end - g * 0.4), 24.3, 34.8, { along: "v" });
  const f = long(g, CROSS - 15.5, CROSS + 15.5, Math.abs(end - MID)), at = (u) => f.x(CROSS + u);
  const row = (y0, y1, wide, list) => list.map((u) => window(f, at(u), wide, y0, y1, { lights: 1, deep: 0.7 }));
  const door = { u0: at(0) - 1.9, u1: at(0) + 1.9, y0: 0.4, y1: 6, arch: true, rise: 3, deep: 1.6, fill: (h, e) => k.pane(M.oak, f, h.u0, h.u1, h.y0, h.y1, e) };
  // South: a door between pairs of windows, three tall groups and the rose. North: the Five Sisters, each over 16 m tall.
  const middle = g < 0 ? [door, ...row(6.6, 11, 1.2, [-7, -4.8, 4.8, 7]), ...row(13.6, 22.6, 1.7, [-5.6, -1.2, 1.2, 5.6])] : row(5.6, 21.6, 1.62, [-4.7, -2.35, 0, 2.35, 4.7]);
  k.wall(stone, f, Math.min(at(-9.7), at(9.7)), Math.max(at(-9.7), at(9.7)), 0, 24, 0, middle);
  k.slab(stone, f, [[at(-9.7) , 24], [at(9.7), 24], [at(0), 36.2]].sort((p, q) => p[0] - q[0]).toSorted((p, q) => (p[1] === q[1] ? p[0] - q[0] : p[1] - q[1])), -0.7, 0);
  d.rib(trim, f, [[at(-9.7), 24.2], [at(0), 36.4], [at(9.7), 24.2]].sort((p, q) => p[0] - q[0]), 0.5, -0.5, 0.75); d.back(trim, f, Math.min(at(-9.7), at(9.7)), Math.max(at(-9.7), at(9.7)), 23.4, 24.4, -0.7);
  for (const y of g < 0 ? [12.4, 24] : [4.4, 22.4]) d.band(trim, f, Math.min(at(-9.7), at(9.7)), Math.max(at(-9.7), at(9.7)), y, 0.5, 0.3);
  if (g < 0) {
    d.rose(f, [at(0), 28.2], 3.6); for (const u of [-6.8, 6.8]) flat(f, at(u), 0.9, 24.6, 27, { lights: 1 });
    // The porch, with three steep gables.
    d.prism(stone, null, box(CROSS - 5.4, CROSS + 5.4, end - 1.3, end), 0, 6.4); const p = side([CROSS - 5.4, end - 1.3], [CROSS + 5.4, end - 1.3]);
    d.ridged(lead, CROSS - 5.4, CROSS + 5.4, end - 1.3, end + 0.2, 6.4, 7, { wall: null });
    for (const [c, w, y, tip] of [[5.4, 4.2, 5.6, 11.4], [1.7, 2.2, 4.8, 8.2], [9.1, 2.2, 4.8, 8.2]]) { const h = { u0: c - w / 2, u1: c + w / 2, y0: 0.4, y1: y, rise: w * 0.7, arch: true }; k.pane(c === 5.4 ? M.oak : dark, p, h.u0 + 0.2, h.u1 - 0.2, 0.4, y - w * 0.42, 0.03); d.hood(p, h, trim, 0.4, 0.3); d.gablet(p, c, w + 1.2, y - 0.6, tip); }
    d.slopes(stone, box(CROSS - 6, CROSS + 6, end - 4.6, end - 1.3), 0, box(CROSS - 5.4, CROSS + 5.4, end - 2.8, end - 1.3), 1); k.lid(trim, box(CROSS - 5.4, CROSS + 5.4, end - 2.8, end - 1.3), 1);
  } else [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].forEach((u) => flat(f, at(u), 0.95, 23.4, 31 - Math.abs(u) * 1.15, { lights: 1 }));
  for (const w of BOTH) {
    const lo = [at(w * 9.7), at(w * 15.5)].sort((x, y) => x - y), mid = (lo[0] + lo[1]) / 2;
    k.wall(stone, f, ...lo, 0, 13.6, 0, [window(f, mid, 1.3, 5, 11.4, { lights: 1 })]); k.slab(stone, f, w * (g < 0 ? 1 : -1) > 0 ? [[lo[0], 13.6], [lo[1], 13.6], [lo[1], 14.4], [lo[0], 18.8]] : [[lo[0], 13.6], [lo[1], 13.6], [lo[1], 18.8], [lo[0], 14.4]], -0.6, 0);
    d.buttress(stone, f, at(w * 9.5), 2, [[7, 1.6], [16, 1.2], [24.5, 0.8]]); d.turret(stone, [CROSS + w * 9.5, end - g * 0.8], 1.35, 13, 25, 28.8, 34.2);
    d.buttress(stone, f, at(w * 14.7), 1.8, [[6, 1.4], [13.2, 1]]); d.turret(stone, [CROSS + w * 14.7, end - g * 0.8], 1.05, 0, 14.6, 17.4, 22);
  }
}

// The central tower. The scan puts its parapet 60.7 m above the street.
{
  const plan = box(-20, 0, MID - 9.9, MID + 9.9);
  for (const f of around(plan)) {
    const m = f.long / 2;
    k.wall(stone, f, 0, f.long, 24, 57.6, 0, [-3.75, 3.75].map((c) => window(f, m + c, 4.7, 36.6, 54.6, { lights: 3, bars: [42, 47.6], deep: 0.9, head: "bars", w: 0.24 })));
    for (const c of [-3.75, 3.75]) d.gablet(f, m + c, 5.4, 53, 58, trim, 0.4);
    d.buttress(trim, f, m, 1, [[56.4, 0.7]], 36); for (const y of [35.4, 57.6]) d.band(trim, f, 0, f.long, y, 0.7, 0.45);
    for (const c of bays(1.8, f.long - 1.8, 12)) k.block(trim, f, c - 0.12, c + 0.12, 55.6, 57.2, 0, 0.12);
    parapet(f, 0, f.long, 57.7, 1.7); d.battlements(stone, f, 0, f.long, 59.4, { low: 0.15, h: 1.15, w: 1.15, gap: 0.85 });
    for (const c of [1.3, f.long - 1.3]) { d.buttress(stone, f, c, 2.3, [[44, 1.7], [51.6, 1.35], [58.4, 0.95]], 24); flat({ ...f, at: (s, y, e = 0) => f.at(s, y, e + 1.7) }, c, 1.2, 37, 42.6, { lights: 1 }); flat({ ...f, at: (s, y, e = 0) => f.at(s, y, e + 1.35) }, c, 1.2, 46, 50.6, { lights: 1 }); }
  }
  for (const [u, v] of plan) d.prism(stone, trim, box(u - 1.1, u + 1.1, v - 1.1, v + 1.1), 24, 60.7);
  k.lid(lead, plan, 57.8); d.slopes(lead, box(-19.4, -0.6, MID - 9.3, MID + 9.3), 57.9, [CROSS, MID], 59.8);
}

// The west front: two towers around the great west window.
{
  const f = cross(-1, -7.8, 6, -83.4), m = f.long / 2;
  const door = { u0: m - 2.6, u1: m + 2.6, y0: 0.3, y1: 8.6, arch: true, rise: 4.8, deep: 1.5, fill: (h, e) => { k.pane(M.oak, f, h.u0, h.u1, 0.3, 4.4, e); d.tracery(f, 4, { head: "ring" })({ ...h, y0: 4.4 }, e); k.block(trim, f, m - 0.18, m + 0.18, 0.3, 5, e, e + 0.3); } };
  k.wall(stone, f, 0, f.long, 0, 32, 0, [door, window(f, m, 7.8, 11, 28.6, { lights: 8, deep: 0.8, rise: 7.2, bars: [], w: 0.2 })]);
  d.gablet(f, m, 7.6, 6.4, 11.4, trim, 0.7); d.gablet(f, m, 9.4, 24.6, 34.6, trim, 0.5); d.hood(f, { u0: m - 2.6, u1: m + 2.6, y1: 8.6, rise: 4.8 }, trim, 0.6, 0.5);
  for (const y of [10.2, 29.6]) d.band(trim, f, 0, f.long, y, 0.5, 0.35); parapet(f, 0, f.long, 32, 1.7);
  for (const c of bays(0.8, f.long - 0.8, 12)) if (Math.abs(c - m) > 4.6) for (const y of [11.4, 17.2, 23]) k.block(trim, f, c - 0.12, c + 0.12, y, y + 5, 0, 0.16);
  d.prism(stone, lead, box(-83, -72, -7.8, 6), 28, 31.6);
}
for (const [v0, v1, g] of [[-19.4, -7.8, -1], [6, 17.4, 1]]) {
  const plan = box(-83, -72.4, v0, v1);
  around(plan).forEach((f, i) => {
    const m = f.long / 2, inside = (g < 0 && i === 2) || (g > 0 && i === 0), hidden = i === 1 ? 19.5 : inside ? 29 : 0;
    const holes = [window(f, m, 4.1, 35.2, 48.6, { lights: 3, bars: [41.4], deep: 0.8, head: "bars", w: 0.2 })];
    if (!hidden) holes.push(window(f, m, 3.6, 4.6, 13.2, { lights: 3 }), window(f, m, 3.6, 17, 28.6, { lights: 3, bars: [22] }));
    k.wall(stone, f, 0, f.long, hidden, 53.2, 0, holes.filter((h) => h.y0 >= hidden));
    d.gablet(f, m, 5, 46.6, 52.4, trim, 0.4);
    for (const y of [15, 32.6, 53.2]) if (y > hidden) d.band(trim, f, 0, f.long, y, 0.55, 0.4);
    parapet(f, 0, f.long, 53.3, 1.5); d.battlements(stone, f, 0, f.long, 54.8, { low: 0.1, h: 0.9, w: 0.95, gap: 0.75 });
    if (!hidden) for (const c of [2.35, f.long - 2.35]) for (const y of [4.6, 9.6, 17.4, 23, 34, 40]) k.block(trim, f, c - 0.12, c + 0.12, y, y + 4.4, 0, 0.16);
    for (const [j, c] of [[0, 1], [1, f.long - 1]]) {
      const buried = (i === 1) || inside, steps = [[14.6, 2.7], [31, 2.1], [44, 1.3], [51.6, 0.7]];
      d.buttress(stone, f, c, 1.9, buried ? steps.slice(2) : steps, buried ? 32 : 0);
      if (!buried) for (const [y, e] of [[14.4, 2.35], [30.8, 1.75]]) d.pinnacle(trim, f.plan(c, e), y, y + 5.4, 0.36);
      if (!buried) for (const [y0, y1, e] of [[5, 13, 2.7], [18, 29, 2.1]]) flat({ ...f, at: (s, y, z = 0) => f.at(s, y, z + e) }, c, 1, y0, y1, { lights: 1, glass: worn });
      void j;
    }
    d.pinnacle(trim, f.plan(m, -0.2), 55.4, 58.8, 0.36);
  });
  for (const [u, v] of plan) d.pinnacle(trim, [u + (u < -80 ? 0.4 : -0.4), v + (v === v0 ? 0.4 : -0.4)], 53.4, 60, 0.78, { shaft: 0.4, knobs: 5 });
  k.lid(lead, plan, 53.4);
}

// The chapter house: eight sides, with a lead roof and no pillar inside, and the passage to it.
{
  const c = [24.7, 45.3], plan = ring(c, 9.9 / Math.cos(Math.PI / 8), 8, 22.5);
  for (const f of around(plan)) { const m = f.long / 2; k.wall(stone, f, 0, f.long, 0, 21, 0, [window(f, m, 5.1, 6.4, 18.8, { lights: 5 })]); d.band(trim, f, 0, f.long, 5.2); d.band(trim, f, 0, f.long, 21, 0.5, 0.3); parapet(f, 0, f.long, 21.1, 1.4); }
  for (let i = 0; i < 8; i++) {
    const a = ((22.5 + i * 45) * Math.PI) / 180, o = [Math.cos(a), Math.sin(a)], t = [-o[1], o[0]], p = (r, s) => [c[0] + o[0] * r + t[0] * s, c[1] + o[1] * r + t[1] * s], f = side(p(10.5, -0.75), p(10.5, 0.75));
    d.buttress(stone, f, 0.75, 1.5, [[6, 3.8], [13.6, 3.3], [19.4, 2.7]]); d.pinnacle(trim, p(12.6, 0), 19.6, 26, 0.6, { knobs: 4 }); d.pinnacle(trim, p(10.5, 0), 20.6, 25.4, 0.42);
  }
  const eave = ring(c, 9.9, 8, 22.5); d.slopes(lead, eave, 21.4, ring(c, 9.2, 8, 22.5), 23); d.slopes(lead, ring(c, 9.2, 8, 22.5), 23, ring(c, 0.35, 8, 22.5), 40);
  k.turned(lead, ...c, [[0.35, 40], [0.2, 40.4], [0.45, 40.8], [0.2, 41.1], [0.05, 42]], 8);
  for (const [u0, u1, v0, v1, faces, along] of [[-4.6, 5.6, 35.4, 49.6, [1, 2, 3], "v"], [5.6, 16, 41, 50.4, [0, 2], "u"]]) {
    around(box(u0, u1, v0, v1)).forEach((f, i) => { if (!faces.includes(i)) return; const n = Math.max(1, Math.round(f.long / 5)); k.wall(stone, f, 0, f.long, 0, 17, 0, bays(0, f.long, n).map((s) => window(f, s, 3, 6, 15.6, { lights: 4 }))); d.band(trim, f, 0, f.long, 17, 0.5, 0.3); parapet(f, 0, f.long, 17.1, 1.2); for (let j = 0; j <= n; j++) d.buttress(stone, f, Math.min(f.long - 0.5, Math.max(0.5, (f.long * j) / n)), 1, [[8, 1.5], [15.6, 1]]); });
    d.ridged(lead, u0 + 0.4, u1 - 0.4, v0 + 0.4, v1 - 0.4, 17.4, 20.8, { along });
  }
}

// Low buildings against the church: the vestries, the shop and the lodge.
for (const [u0, u1, v0, v1, low, high, n] of [[8, 29, -28.2, -18.4, 6.8, 8.6, 5], [29, 38.4, -27, -18.6, 5.8, 7, 2], [-41, -26, -36, -26, 7.2, 10.2, 4], [-41, -26, -26, -19.4, 4.4, 5.4, 0]]) {
  around(box(u0, u1, v0, v1)).forEach((f) => { k.wall(stone, f, 0, f.long, 0, low, 0, n ? bays(0, f.long, Math.max(1, Math.round((f.long / (u1 - u0)) * n))).map((s) => window(f, s, 1.7, 1.8, low - 1.2, { lights: 2 })) : []); k.block(trim, f, 0, f.long, low, low + 0.5, -0.4, 0.12); d.back(trim, f, 0, f.long, low - 0.2, low + 0.5, -0.4); });
  d.ridged(lead, u0 + 0.4, u1 - 0.4, v0 + 0.4, v1 - 0.4, low, high, { hip: Math.min(4, (v1 - v0) / 2), wall: null });
}

let count = 0; for (const p of k.s.sets.values()) count += p.length / 9; console.log(Math.round(count), "triangles");
await d.place(process.argv[2], {
  home: [53.96225, -1.08195], turn: 1.15, id: "york-minster", name: "York Minster", building: "w28750371",
  notes: "Plan, walls, roofs and towers are measured from the Environment Agency's laser scan, which puts the central tower's parapet 61 m above the street. The windows, buttresses, pinnacles and carved stone follow openly licensed photos on Geograph and Wikimedia Commons, so their sizes and number are estimates. The statues and gargoyles are left out.",
});
