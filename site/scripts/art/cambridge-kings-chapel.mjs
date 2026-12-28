// King's College Chapel, Cambridge: twelve bays of tall windows between deep buttresses, low side chapels between their feet, and a turret at each corner.
//   node site/scripts/art/cambridge-kings-chapel.mjs places/gb/cambridge
// The plan and the heights are from the Environment Agency's laser scan of 2023. Meters along the chapel from west to east, and across it from south to north.
// Estimated: the width of the windows, the steps of the buttresses, and everything smaller than about a meter.
import { around, box, landmark, mix } from "./london-kit.mjs";
import { lathe, ngon, pinnacle } from "./college-kit.mjs";
import { C, hood, upright } from "./cambridge-kit.mjs";

const { PI, cos, sin } = Math;
const G = 9.6, HEAD = 38.3, MID = 0.5, HALF = 8.3, OUT = 12.6, WEST = -46.4, EAST = 45.6, FIRST = -45.4, BAY = 7.45, N = 12, SPIN = PI / 8;
const at = (i) => FIRST + BAY * i;

function chapel(d) {
  const { k } = d, walls = around(box(WEST, EAST, MID - HALF, MID + HALF)), [south, east, north, west] = walls;
  // ---------- The long sides ----------
  for (const f of [south, north]) {
    const u = (x) => (f === south ? x - WEST : EAST - x), holes = [];
    for (let i = 0; i < N; i++) { const c = u(at(i) + BAY / 2), low = i === 0 || i === N - 1 ? 17.6 : 18.4; holes.push({ u0: c - 2.55, u1: c + 2.55, y0: low, y1: 36.6, deep: 0.8, arch: true, rise: 2.5, fill: upright(d, f, { lights: 5 }) }); }
    k.wall(C.cream, f, 0, f.long, G - 1.5, HEAD, 0, holes);
    for (const h of holes) { hood(d, f, h); k.s.quad(C.trim, f.at(h.u0 - 0.1, h.y0 - 0.5, 0.35), f.at(h.u1 + 0.1, h.y0 - 0.5, 0.35), f.at(h.u1 + 0.1, h.y0, 0), f.at(h.u0 - 0.1, h.y0, 0)); }
    // Buttresses in four steps, each with a sloping top, and a pinnacle over them.
    for (let i = 1; i < N; i++) {
      const c = u(at(i)); let y = G - 1.5;
      for (const [z, o, w] of [[20.6, OUT - HALF, 0.8], [27.2, 2.9, 0.72], [33.2, 2.0, 0.64], [37.6, 1.2, 0.56]]) {
        const next = z < 21 ? 2.9 : z < 28 ? 2.0 : z < 34 ? 1.2 : 0.5;
        k.block(C.cream, f, c - w, c + w, y, z, 0, o); d.band(f, c - w, c + w, z - 0.3, z - 0.08, o + 0.1, C.trim); const t = z + (o - next) * 1.15; k.s.quad(C.trim, f.at(c - w, z, o + 0.06), f.at(c + w, z, o + 0.06), f.at(c + w, t, next), f.at(c - w, t, next));
        for (const g of [-1, 1]) { const q = [f.at(c + g * w, z, o), f.at(c + g * w, z, next), f.at(c + g * w, t, next)]; k.s.tri(C.cream, ...(g > 0 ? q : q.reverse())); } y = z;
      }
      k.block(C.cream, f, c - 0.5, c + 0.5, 37, HEAD + 1, -0.3, 0.55); pinnacle(d, f.plan(c, 0.12), 0.46, HEAD + 0.9, 4.6, C.trim);
    }
    crest(d, f, 1.2, f.long - 1.2, HEAD);
    // The side chapels between the buttresses. The first and the last bay have none.
    for (let i = 1; i < N - 1; i++) {
      const [a, b] = [u(at(i)), u(at(i + 1))].sort((p, q) => p - q), o = OUT - HALF - 0.9, g = { ...f, at: (s, y, e = 0) => f.at(s, y, e + o), plan: (s, e = 0) => f.plan(s, e + o) }, c = (a + b) / 2, porch = i === 1;
      const h = porch ? { u0: c - 1.15, u1: c + 1.15, y0: G - 0.05, y1: G + 3.5, deep: 1, arch: true, rise: 1.1, fill: (q, e) => k.pane("paint #4a3a2c", g, q.u0, q.u1, q.y0, q.y1, e) } : { u0: c - 2.1, u1: c + 2.1, y0: G + 1.5, y1: 14.7, deep: 0.5, arch: true, rise: 1.3, fill: upright(d, g, { lights: 4, across: [], bar: 0.13 }) };
      k.wall(C.cream, g, a, b, G - 1.5, 15.7, 0, [h]); hood(d, g, h, C.trim, { drop: 0.25 }); d.band(g, a, b, G + 0.7, G + 0.95, 0.14, C.trim); d.band(g, a, b, G - 1.5, G + 0.4, 0.2, C.worn);
      crest(d, g, a + 0.75, b - 0.75, 15.7, 0.62); k.s.quad(C.lead, g.at(a, 15.75, -0.3), g.at(b, 15.75, -0.3), g.at(b, 17.4, -o), g.at(a, 17.4, -o));
    }
    for (const [a, b] of [[at(0), at(1)], [at(N - 1), at(N)]]) { const [p, q] = [u(a), u(b)].sort((x, y) => x - y); d.band(f, p, q, G + 0.7, G + 0.95, 0.2, C.trim); d.band(f, p, q, G - 1.5, G + 0.4, 0.28, C.worn); d.band(f, p, q, 16.4, 16.7, 0.2, C.trim); }
  }
  // ---------- The two ends, with a window of nine lights each ----------
  for (const f of [east, west]) {
    const c = f.long / 2, h = { u0: c - 5.1, u1: c + 5.1, y0: 18.2, y1: 37.4, deep: 0.9, arch: true, rise: 4.2, fill: upright(d, f, { lights: 9, across: [0.33, 0.68], bar: 0.17 }) }, holes = [h];
    if (f === west) holes.push({ u0: c - 1.7, u1: c + 1.7, y0: G - 0.05, y1: G + 5.2, deep: 1.2, arch: true, rise: 1.7, fill: (q, e) => { k.pane("paint #4a3a2c", f, q.u0, q.u1, q.y0, q.y1, e); k.pane(C.trim, f, c - 0.12, c + 0.12, q.y0, q.y1 - 0.2, e + 0.1); } });
    k.wall(C.cream, f, 0, f.long, G - 1.5, HEAD, 0, holes); hood(d, f, h, C.trim, { wide: 0.3, out: 0.24 });
    // A low gable over the window, as the roof behind it is.
    k.slab(C.cream, f, [[1.6, HEAD], [f.long - 1.6, HEAD], [c, HEAD + 2.9]], -0.6, 0); for (const g of [-1, 1]) for (let i = 0; i < 7; i++) { const [a, b] = [i / 7, (i + 0.55) / 7].map((t) => mix(1.7, c, t)), y = HEAD + (2.9 * (a - 1.6)) / (c - 1.6), p = g < 0 ? [a, b] : [f.long - b, f.long - a]; d.curb(C.trim, f, ...p, y - 0.2, y + 1.15, -0.5, 0.08); }
    d.band(f, 1.6, f.long - 1.6, HEAD - 0.1, HEAD + 0.15, 0.2, C.trim); d.band(f, 1.6, f.long - 1.6, 17.2, 17.5, 0.24, C.trim); d.band(f, 1.6, f.long - 1.6, G - 1.5, G + 0.4, 0.28, C.worn);
    if (f === west) {
      hood(d, f, holes[1], C.trim, { wide: 0.35, out: 0.35, drop: 0 }); k.block(C.trim, f, c - 2.6, c - 2.1, G, G + 6.1, 0, 0.45); k.block(C.trim, f, c + 2.1, c + 2.6, G, G + 6.1, 0, 0.45); k.block(C.trim, f, c - 2.6, c + 2.6, G + 5.8, G + 6.2, 0, 0.5);
      for (const g of [-1, 1]) { k.block(C.trim, f, c + g * 4.1 - 0.75, c + g * 4.1 + 0.75, G + 2.6, G + 6.2, 0, 0.16); k.block(C.worn, f, c + g * 4.1 - 0.5, c + g * 4.1 + 0.5, G + 3, G + 5.5, 0.05, 0.3); pinnacle(d, f.plan(c + g * 2.35, 0.24), 0.2, G + 6.1, 1.7, C.trim); }
    }
  }
  // ---------- The roof ----------
  const r = HALF - 0.4;
  for (const g of [-1, 1]) d.roof(C.lead, [WEST + 0.5, MID + g * r, 38.9], [EAST - 0.5, MID + g * r, 38.9], [EAST - 0.5, MID, 41.6], [WEST + 0.5, MID, 41.6]);
  d.bar(C.lead, [WEST + 0.5, MID, 41.65], [EAST - 0.5, MID, 41.65], 0.3, 0.2);
  // ---------- The corner turrets ----------
  for (const u of [WEST + 0.5, EAST - 0.3]) for (const g of [-1, 1]) {
    const c = [u, MID + g * (HALF - 0.1)], R = 2.0, step = (m, ...list) => lathe(d, m, c, 8, list, SPIN * 0);
    step(C.cream, [R + 0.25, G - 1.5], [R + 0.25, G + 0.6], [R, G + 0.9], [R, 40]);
    for (const z of [17.3, 24.4, 31.6, HEAD]) step(C.trim, [R, z - 0.18], [R + 0.18, z - 0.08], [R + 0.18, z + 0.1], [R, z + 0.25]);
    // An open upper stage: panels of dark stone tracery between eight piers.
    step("stone #6f695c", [R - 0.35, 40], [R - 0.35, 46.2]);
    for (const f of around(ngon(c, R - 0.05, 8))) { for (const [a, b] of [[0, 0.24], [f.long - 0.24, f.long], [f.long / 2 - 0.08, f.long / 2 + 0.08]]) k.block(C.cream, f, a, b, 40, 46.2, -0.3, 0); for (const y of [40, 41.7, 43.3, 44.9]) k.block(C.trim, f, 0, f.long, y, y + 0.28, -0.3, 0.04); }
    step(C.trim, [R - 0.05, 46], [R + 0.28, 46.25], [R + 0.28, 46.55], [R - 0.05, 46.6]);
    for (const f of around(ngon(c, R + 0.05, 8))) { d.curb(C.trim, f, f.long * 0.14, f.long * 0.86, 46.5, 47.3, -0.2, 0); d.curb(C.trim, f, f.long * 0.38, f.long * 0.62, 47.3, 47.9, -0.2, 0); }
    // The cap curves in like a bell, with ribs, and ends in a stone flower.
    const cap = [[1.75, 46.5], [1.75, 47.2], [1.62, 48.2], [1.28, 49.2], [0.78, 50.1], [0.4, 51], [0.2, 52.2]]; step(C.pale, ...cap);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, p = ([q, z]) => [c[0] + cos(a) * (q * 1.08 + 0.05), c[1] + sin(a) * (q * 1.08 + 0.05), z]; for (let j = 1; j + 1 < cap.length; j++) d.bar(C.trim, p(cap[j]), p(cap[j + 1]), 0.17); }
    k.turned(C.trim, ...c, [[0.16, 52], [0.48, 52.5], [0.18, 52.9], [0.34, 53.3], [0.05, 54]], 8);
  }
}
/** A parapet of small openings with battlements on it. */
function crest(d, f, a, b, y, size = 1) {
  d.band(f, a, b, y - 0.12 * size, y + 0.14 * size, 0.2 * size, C.trim); d.curb(C.trim, f, a, b, y + 0.1, y + 0.3 * size, -0.3, 0); d.curb(C.trim, f, a, b, y + 1.0 * size, y + 1.2 * size, -0.32, 0.05);
  const n = Math.max(1, Math.round((b - a) / 0.62)); for (let i = 0; i <= n; i++) { const u = mix(a, b - 0.17, i / n); d.curb(C.trim, f, u, u + 0.17, y + 0.3 * size, y + 1.0 * size, -0.22, -0.04); }
  const t = Math.max(1, Math.round((b - a) / 1.85)); for (let i = 0; i < t; i++) { const u = mix(a, b, (i + 0.5) / t); d.curb(C.trim, f, u - 0.46, u + 0.46, y + 1.2 * size, y + 1.85 * size, -0.3, 0); }
}

await landmark(chapel, {
  zero: G, turn: 6.2, at: [52.2047829, 0.1165424], building: "w164848633", name: "King's College Chapel",
  notes: "Drawn on a plan and heights measured from the Environment Agency's laser scan of 2023. The width of the windows, the steps of the buttresses and small parts are estimated. The low gray cover that the scan shows beside the south-east corner in 2023 was left out.",
});
