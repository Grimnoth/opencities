// Draws the three church spires of Bath's skyline: St Michael's at the end of Broad Street, St John the Evangelist near the station, and St Swithin's in Walcot.
//   node site/scripts/art/bath-churches.mjs places/gb/bath [michael|john|swithin]
// Plans and heights: the Environment Agency's laser scan. Fronts: openly licensed photos on Geograph (CC BY-SA 2.0): 3781485 by David Dixon, 4884139 by Alan Hughes, 4191658 by Jaggery, 4377453 by Mike Faherty and 2807697 by Derek Harper.
import { M, around, bath, bays, box, mix, side } from "./bath-kit.mjs";

const { PI, cos, sin } = Math, gray = { stone: "stone #b5a78b", trim: "stone #c2b598" };
const only = process.argv[3]?.startsWith("--") ? null : process.argv[3];

/** The parts that the two Gothic churches share. Heights are meters above the sea. */
function gothic(d, { stone = M.stone, trim = M.trim } = {}) {
  const { k } = d;
  /** A pointed window with stone bars. */
  const lancet = (f, c, w, y0, y1, { lights = 1, deep = 0.4, blind = false } = {}) => d.hole(f, c, w, y0, y1, { arch: true, rise: w * 0.95, deep, fill: () => (h, e) => { k.pane(blind ? M.dark : M.glass, f, h.u0, h.u1, y0, y1, e); for (let i = 1; i < lights; i++) k.block(trim, f, h.u0 + (i * w) / lights - 0.07, h.u0 + (i * w) / lights + 0.07, y0, y1 - w * 0.35, e, e + 0.15); if (y1 - y0 > 4 && !blind) for (let y = y0 + 1.6; y < y1 - w; y += 1.6) k.block(M.iron, f, h.u0, h.u1, y - 0.03, y + 0.03, e, e + 0.06); } });
  /** The molding over a pointed window. */
  const hood = (f, h, o = 0) => { const c = (h.u0 + h.u1) / 2, r = (h.u1 - h.u0) / 2, spring = h.y1 - h.rise, R = (r * r + h.rise ** 2) / (2 * r), top = (x) => spring + Math.sqrt(Math.max(0, R * R - (Math.abs(x) + R - r) ** 2)); let last = null; for (let i = 0; i <= 10; i++) { const x = -r + (i * r) / 5, p = [c + x * 1.12, top(x) + 0.04], q = [c + x * 1.36, top(x) + 0.3]; if (last) { k.s.quad(trim, f.at(...last[0], o + 0.14), f.at(...p, o + 0.14), f.at(...q, o + 0.14), f.at(...last[1], o + 0.14)); k.s.quad(trim, f.at(...last[1], o + 0.14), f.at(...q, o + 0.14), f.at(...q, o), f.at(...last[1], o)); } last = [p, q]; } k.block(trim, f, h.u0 - 0.15, h.u1 + 0.15, h.y0 - 0.22, h.y0, o, o + 0.16); };
  const wall = (f, a, b, y0, y1, holes = [], o = 0) => { k.wall(stone, f, a, b, y0, y1, o, holes); for (const h of holes) hood(f, h, o); };
  const buttress = (f, c, w, stages, y0) => { let y = y0; stages.forEach(([top, out], i) => { const next = stages[i + 1]?.[1] ?? 0, drop = (out - next) * 1.4; k.block(stone, f, c - w / 2, c + w / 2, y, top - drop, -0.05, out); const P = (s, z, e) => f.at(c + s * (w / 2), z, e); k.s.quad(trim, P(-1, top - drop, out + 0.05), P(1, top - drop, out + 0.05), P(1, top, next), P(-1, top, next)); k.s.tri(stone, P(1, top - drop, out), P(1, top - drop, next), P(1, top, next)); k.s.tri(stone, P(-1, top - drop, next), P(-1, top - drop, out), P(-1, top, next)); y = top - drop; }); };
  /** A pinnacle: a square shaft with a small steep spire. */
  const pin = (u, v, r, y0, y1) => { const mid = mix(y0, y1, 0.45); k.square(stone, u, v, [[r, y0], [r, mid]]); k.square(trim, u, v, [[r * 1.25, mid - 0.12], [r * 1.25, mid + 0.06]]); k.square(trim, u, v, [[r * 0.9, mid], [0.04, y1 - 0.2]]); for (const t of [0.3, 0.6]) k.square(trim, u, v, [[0.02, mix(mid, y1, t) - 0.12], [r * (1 - t) + 0.14, mix(mid, y1, t)], [0.02, mix(mid, y1, t) + 0.14]]); k.square(trim, u, v, [[0.03, y1 - 0.4], [0.16, y1 - 0.22], [0.02, y1]]); };
  /** A row of small arches, a belt around a tower. */
  const belt = (f, a, b, y0, y1, n, o = 0) => { d.band(f, a, b, y0, y0 + 0.2, o + 0.16, trim); d.band(f, a, b, y1 - 0.2, y1, o + 0.2, trim); for (const c of bays(a, b, n)) { const w = ((b - a) / n) * 0.6; k.slab(M.dark, f, [[c - w / 2, y0 + 0.25], [c + w / 2, y0 + 0.25], [c + w / 2, y1 - 0.7], [c, y1 - 0.3], [c - w / 2, y1 - 0.7]], o, o + 0.02); } };
  /** An octagonal spire with knobs up its edges, bands, and small gabled windows near its foot. */
  const spire = (u, v, r, y0, y1, { rows = 9 } = {}) => {
    k.turned(stone, u, v, [[r / cos(PI / 8), y0], [0.09, y1]], 8); k.turned(trim, u, v, [[0.05, y1 - 0.3], [0.32, y1], [0.05, y1 + 0.35]], 8);
    d.bar(M.iron, [u, v, y1 + 0.3], [u, v, y1 + 1.9], 0.05); d.bar(M.iron, [u - 0.4, v, y1 + 1.3], [u + 0.4, v, y1 + 1.3], 0.05);
    const edge = (t) => (r / cos(PI / 8)) * (1 - t);
    for (let j = 1; j < rows; j++) { const t = j / rows, y = mix(y0, y1, t); for (let i = 0; i < 8; i++) { const a = (i / 4) * PI, q = edge(t) + 0.02; k.square(trim, u + cos(a) * q, v + sin(a) * q, [[0.02, y - 0.16], [0.13, y], [0.02, y + 0.16]]); } }
    for (const t of [0.33, 0.62]) k.turned(trim, u, v, [[edge(t) + 0.06, mix(y0, y1, t) - 0.12], [edge(t + 0.004) + 0.06, mix(y0, y1, t) + 0.12]], 8);
  };
  /** One gabled opening in front of a face, as around the foot of a spire. */
  const gable = (f, c, w, y0, y1, d0, d1) => { const h = lancet(f, c, w * 0.62, y0 + 0.3, y1 - w * 0.25, { deep: 0.3, blind: true }); k.wall(stone, f, c - w / 2, c + w / 2, y0, y1, d1, [h]); k.slab(stone, f, [[c - w / 2, y1], [c + w / 2, y1], [c, y1 + w * 1.05]], d0, d1); for (const e of [-1, 1]) { k.s.quad(trim, ...(e > 0 ? [f.at(c + w * 0.56, y1 - 0.05, d1 + 0.1), f.at(c + w * 0.56, y1 - 0.05, d0), f.at(c, y1 + w * 1.12, d0), f.at(c, y1 + w * 1.12, d1 + 0.1)] : [f.at(c - w * 0.56, y1 - 0.05, d0), f.at(c - w * 0.56, y1 - 0.05, d1 + 0.1), f.at(c, y1 + w * 1.12, d1 + 0.1), f.at(c, y1 + w * 1.12, d0)])); k.block(stone, f, Math.min(c + (e * w) / 2, c + e * w * 0.42), Math.max(c + (e * w) / 2, c + e * w * 0.42), y0, y1, d0, d1); } };
  return { lancet, hood, wall, buttress, pin, belt, spire, gable };
}
const about = (u, v, r) => box(u - r, u + r, v - r, v + r);
/** The same steps on each of the eight sides of a tower. */
const eight = (u, v, r) => Array.from({ length: 8 }, (_, i) => { const a = (i / 4) * PI, q = r / cos(PI / 8), p = (b) => [u + q * cos(b), v + q * sin(b)]; return side(p(a - PI / 8), p(a + PI / 8)); });

const churches = {
  michael: () => bath((d) => {
    const { k } = d, g = gothic(d), FOOT = 28, [U, V, R] = [0.6, -9.3, 3.35];
    // The hall behind the tower: pairs of tall windows, buttresses with pinnacles, and a low roof.
    const hall = box(-9.2, 8.2, -4.6, 17.6); for (const [i, f] of around(hall).entries()) {
      const long = i % 2 === 1, n = long ? 6 : 4, step = f.long / n, hs = i === 0 ? [] : bays(0, f.long, n).flatMap((c) => [-0.75, 0.75].map((e) => g.lancet(f, c + e, 1.05, 33.2, 39.6))); g.wall(f, 0, f.long, FOOT - 1, 42, hs); if (i === 0) continue;
      d.band(f, 0, f.long, 32.2, 32.5, 0.15); d.band(f, 0, f.long, 41.1, 41.4, 0.2); d.balustrade(f, 0, f.long, 42, 42.9, { every: step, gap: 0.4 }); for (let j = 0; j <= n; j++) { const c = Math.min(f.long - 0.45, Math.max(0.45, j * step)); g.buttress(f, c, 0.8, [[33, 1.1], [38.5, 0.75], [41.4, 0.35]], FOOT - 1); const [x, y] = f.plan(c, 0.1); g.pin(x, y, 0.32, 41.4, 45.2); }
    }
    d.mansard(M.slate, M.lead, hall, 42.05, 44.05, 2.6);
    { const p = [[-9.2, 17.6], [8.2, 17.6], [6, 20.6], [-7, 20.6]].reverse(); d.prism(M.stone, M.lead, p, FOOT - 1, 38.6); }
    // The stairs on either side of the tower follow the corner of the street.
    for (const e of [-1, 1]) { const p = [[U + e * R, -11.9], [U + e * 6.6, -9.8], [U + e * 8.6, -4.6], [U + e * R, -4.6]], q = e > 0 ? p : [...p].reverse(); for (const f of around(q)) { if (f.long < 2 || f.out[1] > 0.5 || Math.abs(f.out[0] + e) < 0.05) continue; g.wall(f, 0, f.long, FOOT - 1, 37.6, [g.lancet(f, f.long / 2, 1, 31.5, 36)]); d.cornice(f, 0, f.long, 37.9, { out: 0.25, h: 0.35 }); g.buttress(f, 0.4, 0.7, [[34, 0.9], [37.4, 0.45]], FOOT - 1); } d.deck(M.slate, q, [], 37.9); const [x, y] = [U + e * 6.4, -9.4]; g.pin(x, y, 0.4, 37.5, 43); }
    // The tower: one great window toward the street, a rose above it, and three belts of small arches.
    for (const [i, f] of around(about(U, V, R)).entries()) {
      const c = R, front = i === 0, hs = front ? [g.lancet(f, c, 1.35, 31.2, 42.2), g.lancet(f, c - 1.55, 1, 31.2, 40), g.lancet(f, c + 1.55, 1, 31.2, 40)] : i === 2 ? [] : [g.lancet(f, c, 1, 39.5, 43.2)]; g.wall(f, 0, f.long, FOOT - 1, 57, hs);
      if (front) { d.band(f, 0, f.long, 30.2, 30.6, 0.2); g.belt(f, 0.7, f.long - 0.7, 28.6, 30, 7); }
      g.belt(f, 0, f.long, 44.4, 46, 8); g.belt(f, 0, f.long, 51.6, 53, 8); k.hoop(M.trim, f, [c, 48.8], [[1.55, 0], [1.55, 0.18], [1.2, 0.18], [1.2, 0]], 24); k.slab(M.glass, f, Array.from({ length: 20 }, (_, j) => [c + 1.2 * cos((j * PI) / 10), 48.8 + 1.2 * sin((j * PI) / 10)]), 0, 0.03); for (let j = 0; j < 4; j++) { const a = (j * PI) / 4, s = (t) => [c + t * cos(a), 48.8 + t * sin(a)], n = [-sin(a) * 0.06, cos(a) * 0.06], [p, q] = [s(-1.2), s(1.2)]; k.s.quad(M.trim, f.at(p[0] - n[0], p[1] - n[1], 0.1), f.at(q[0] - n[0], q[1] - n[1], 0.1), f.at(q[0] + n[0], q[1] + n[1], 0.1), f.at(p[0] + n[0], p[1] + n[1], 0.1)); }
      for (const u of [0.4, f.long - 0.4]) g.buttress(f, u, 0.8, [[36, 1.25], [44.6, 0.8], [54, 0.4]], FOOT - 1);
      d.cornice(f, 0, f.long, 57, { out: 0.4, h: 0.6, ends: [1, 1], teeth: 0.4 }); d.balustrade(f, 0, f.long, 57, 58.1, { every: 2.2, gap: 0.32 });
    }
    k.lid(M.lead, about(U, V, R), 57);
    // The open lantern under the spire, with a gable on each side and slim turrets at the corners.
    for (const [i, f] of eight(U, V, 2.45).entries()) { const h = g.lancet(f, f.long / 2, 1, 58.4, 64.4, { lights: 2 }); g.wall(f, 0, f.long, 57, 66.4, [h]); k.slab(M.stone, f, [[0.15, 65.2], [f.long - 0.15, 65.2], [f.long / 2, 68.4]], 0, 0.28); if (i % 2) { const [x, y] = f.plan(f.long / 2, 0.55); g.pin(x, y, 0.42, 57, 67.6); } }
    g.spire(U, V, 2.35, 66.4, 80.4);
  }, { id: "st-michaels", name: "St Michael's Without", at: [51.383616, -2.359769], turn: 16.4, building: "w92228109", notes: "Plan and heights are from the Environment Agency's laser scan, and the fronts follow openly licensed photos. The sides toward the shops, and details under a meter, are estimated." }),

  john: () => bath((d) => {
    const g = gothic(d, gray), { k } = d, S = gray.stone, FOOT = 19.5, [U, V, R] = [-14.7, 14.1, 3.6];
    const roof = (u0, u1, v0, v1, low, high, along, hip = 0) => d.ridged(M.slate, u0, u1, v0, v1, low, high, { along, hip, wall: S, over: 0.25 });
    // The nave runs east from the tower, with lower aisles, a wide transept and a round end.
    for (const [v, e] of [[10.1, 1], [18.3, -1]]) { const f = e > 0 ? side([-11, v], [19.6, v]) : side([19.6, v], [-11, v]); g.wall(f, 0, f.long, 28, 35.6, bays(0, f.long, 8).flatMap((c) => [-0.6, 0.6].map((q) => g.lancet(f, c + q, 0.8, 32, 34.6)))); d.cornice(f, 0, f.long, 35.7, { out: 0.2, h: 0.3, m: gray.trim }); }
    roof(-11, 19.6, 10.1, 18.3, 35.6, 41, "u");
    for (const [v0, v1, low, high, out] of [[4.6, 10.1, 28.6, 31.8, 0], [18.3, 24, 28.6, 31.4, 1]]) { const f = out ? side([18.6, v1], [-19.6, v1]) : side([-11, v0], [18.6, v0]), n = Math.round(f.long / 3.9); g.wall(f, 0, f.long, FOOT, low, bays(0, f.long, n).map((c) => g.lancet(f, c, 1.7, 23.2, 27.4, { lights: 2 }))); for (let i = 0; i <= n; i++) g.buttress(f, Math.max(0.4, Math.min(f.long - 0.4, (i * f.long) / n)), 0.7, [[24.5, 1], [28, 0.5]], FOOT); d.band(f, 0, f.long, 22.4, 22.7, 0.12, gray.trim); const [a, b, c, e] = out ? [[18.6, v1, low], [-19.6, v1, low], [-19.6, v0, high], [18.6, v0, high]] : [[-11, v0, low], [18.6, v0, low], [18.6, v1, high], [-11, v1, high]]; d.roof(M.slate, a, b, c, e); for (const u of [out ? -19.6 : -11, 18.6]) { const w = u > 0 ? side([u, v0], [u, v1]) : side([u, v1], [u, v0]), hi = (z) => (out === (u > 0 ? 1 : 0) ? [high, low][z] : [low, high][z]); k.slab(S, w, [[0, FOOT], [w.long, FOOT], [w.long, hi(1)], [0, hi(0)]], -0.4, 0); } }
    // The transept, with a rose of seven circles in its north gable.
    for (const [v, e] of [[2.2, -1], [26.6, 1]]) { const f = e < 0 ? side([4.4, v], [11.8, v]) : side([11.8, v], [4.4, v]), c = f.long / 2; g.wall(f, 0, f.long, FOOT, 31, e > 0 ? bays(1.4, f.long - 1.4, 5).map((u) => g.lancet(f, u, 0.6, 21.6, 23.4)) : [g.lancet(f, c, 2.2, 23, 29.5, { lights: 3 })]); k.slab(S, f, [[0, 31], [f.long, 31], [c, 36.7]], -0.5, 0); for (const q of [-1, 1]) { const P = (u, z, o) => f.at(u, z, o), a = c + q * (c + 0.1); k.s.quad(gray.trim, ...(q > 0 ? [P(a, 31, 0.12), P(a, 31, -0.5), P(c, 37, -0.5), P(c, 37, 0.12)] : [P(a, 31, -0.5), P(a, 31, 0.12), P(c, 37, 0.12), P(c, 37, -0.5)])); g.buttress(f, c + q * (c - 0.45), 0.9, [[26, 1.2], [31.5, 0.6]], FOOT); } if (e > 0) { const ring = (x, y, r) => { k.hoop(gray.trim, f, [x, y], [[r + 0.18, 0], [r + 0.18, 0.12], [r, 0.12], [r, 0]], 18); k.slab(M.glass, f, Array.from({ length: 16 }, (_, j) => [x + r * cos((j * PI) / 8), y + r * sin((j * PI) / 8)]), 0, 0.04); }; k.hoop(gray.trim, f, [c, 28.4], [[2.6, 0], [2.6, 0.2], [2.3, 0.2], [2.3, 0]], 28); ring(c, 28.4, 0.62); for (let i = 0; i < 6; i++) ring(c + 1.5 * cos((i * PI) / 3), 28.4 + 1.5 * sin((i * PI) / 3), 0.6); } d.bar(M.iron, [8.1, v, 36.9], [8.1, v, 38], 0.05); d.bar(M.iron, [7.8, v, 37.6], [8.4, v, 37.6], 0.05); }
    for (const [u, a, b] of [[4.4, 26.6, 2.2], [11.8, 2.2, 26.6]]) k.pane(S, side([u, a], [u, b]), 0, 24.4, FOOT, 31, 0); roof(4.4, 11.8, 2.4, 26.4, 31, 36.6, "v");
    { const p = [[19.6, 10.1], [22.4, 11.4], [23.8, 14.2], [22.4, 17], [19.6, 18.3]], tip = [19.6, 14.2, 41]; for (let i = 0; i < 4; i++) { const f = side(p[i], p[i + 1]); g.wall(f, 0, f.long, 18.5, 35.6, [g.lancet(f, f.long / 2, 1.3, 25.5, 33.4, { lights: 2 })]); g.buttress(f, 0.35, 0.7, [[25, 1.2], [34, 0.6]], 18.5); k.s.tri(M.slate, f.at(-0.1, 35.6, 0.2), f.at(f.long + 0.1, 35.6, 0.2), [tip[0], tip[2], -tip[1]]); } }
    // The tower, which narrows toward two tall windows on each side, and the spire.
    for (const f of around(about(U, V, R + 0.35))) { g.wall(f, 0, f.long, FOOT, 38, [g.lancet(f, f.long / 2, 1.4, 27, 33, { lights: 2 })]); d.band(f, 0, f.long, 37.7, 38, 0.2, gray.trim, [1, 1]); }
    k.square(gray.trim, U, V, [[R + 0.45, 38], [R, 39.2]]);
    for (const f of around(about(U, V, R))) { const c = R; g.wall(f, 0, f.long, 38, 56.2, [-1.05, 1.05].map((e) => g.lancet(f, c + e, 1.35, 43.2, 52.4, { lights: 2 }))); d.band(f, 0, f.long, 42, 42.3, 0.15, gray.trim); g.belt(f, 0, f.long, 54.2, 55.6, 8); for (const u of [0.4, f.long - 0.4]) g.buttress(f, u, 0.8, [[30, 1.5], [41, 1], [54, 0.5]], FOOT); d.cornice(f, 0, f.long, 56.3, { out: 0.35, h: 0.5, m: gray.trim, ends: [1, 1] }); d.balustrade(f, 0, f.long, 56.3, 57.3, { every: 1.8, gap: 0.3, m: gray.trim }); }
    k.lid(M.lead, about(U, V, R), 56.3); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.pin(U + a * (R - 0.45), V + b * (R - 0.45), 0.62, 56.2, 64.5);
    for (const [i, f] of eight(U, V, 2.75).entries()) if (i % 2 === 0) g.gable(f, f.long / 2, 1.9, 56.3, 62.2, -1.2, 0.35); g.spire(U, V, 2.8, 56.3, 83, { rows: 13 });
    // The priest's house and the hall beside the church.
    const house = (u0, u1, v0, v1, foot, eave, top, along, hip) => { for (const f of around(box(u0, u1, v0, v1))) { const n = Math.max(1, Math.round(f.long / 3.6)), floors = Math.floor((eave - foot - 1) / 3.5), hs = Array.from({ length: floors }, (_, j) => bays(0, f.long, n).map((c) => d.hole(f, c, 1.2, foot + 1 + j * 3.5, foot + 3.1 + j * 3.5, { cols: 2, rows: 3 }))).flat(); k.wall(S, f, 0, f.long, foot - 1, eave, 0, hs); for (const h of hs) d.dress(f, h, 0, { m: gray.trim, frame: 0.16 }); d.band(f, 0, f.long, foot + 3.7, foot + 3.95, 0.1, gray.trim); } roof(u0, u1, v0, v1, eave, top, along, hip); };
    house(-20.2, -11.4, -20, 9.6, 19.5, 31, 36, "v"); house(-20.4, 4.4, -28.4, -19.8, 19.3, 31.5, 35.8, "u", 3); house(-11.4, -4.6, -9.6, -3.2, 19.6, 31.5, 35.5, "u");
    for (const [u, v] of [[-15.8, -8], [-15.8, 3], [-3.5, -24]]) d.chimney(u, v, 1.6, 0.8, 32, 38, { m: S });
  }, { id: "st-johns", name: "St John the Evangelist", at: [51.379671, -2.355551], turn: 0.1, building: "w217539955", notes: "Plan and heights are from the Environment Agency's laser scan. Its topmost point on the spire is thin stone that the scan passes, so the last two meters follow the spire's slope. The north side follows an openly licensed photo; the rest is estimated." }),

  swithin: () => bath((d) => {
    const { k } = d, U0 = -5.6, U1 = 17.9, V0 = -10, V1 = 8.4, C = -0.8;
    for (const [i, f] of around(box(U0, U1, V0, V1)).entries()) {
      const n = i % 2 ? 3 : 6, foot = i === 3 ? 38.4 : 32, up = bays(0, f.long, n).map((c) => d.hole(f, c, 1.35, 43.2, 46.1, { arch: true, cols: 3, rows: 5 })), low = bays(0, f.long, n).map((c) => d.hole(f, c, 1.3, 40.1, 41.5, { cols: 4, rows: 3, arch: true, rise: 0.2 })), hs = i === 3 ? [up[0], up[2], low[0], low[2]] : [...up, ...low];
      k.wall(M.stone, f, 0, f.long, foot, 47.8, 0, hs); for (const h of hs) d.dress(f, h, 0, { frame: 0.2, key: 0.28 }); d.band(f, 0, f.long, 42.1, 42.4, 0.14); for (let j = 0; j <= n; j++) d.pilaster(f, Math.min(f.long - 0.5, Math.max(0.5, (j * f.long) / n)), 0.7, 42.4, 47, { out: 0.18, cap: "ionic" }); d.cornice(f, 0, f.long, 48.3, { out: 0.5, h: 0.65, ends: [1, 1], teeth: 0.3 }); d.parapet(f, 0, f.long, 48.3, 49.1);
    }
    d.ridged(M.slate, U0 + 0.6, U1 - 0.6, V0 + 0.6, V1 - 0.6, 48.4, 51.7, { hip: 7 });
    // The porch and the steeple: a clock under a pediment, a bell stage, an open drum, and a slim spire.
    const f = side([-9, C + 3.2], [-9, C - 3.2]), door = d.hole(f, 3.2, 1.5, 39.4, 42.2, { arch: true, fill: d.plain(M.door) }); k.wall(M.stone, f, 0, 6.4, 38.4, 47, 0, [door]); for (const w of [side([-9, C - 3.2], [U0, C - 3.2]), side([U0, C + 3.2], [-9, C + 3.2])]) { k.pane(M.stone, w, 0, w.long, 38, 47, 0); d.cornice(w, 0, w.long, 47.2, { out: 0.4, h: 0.5 }); }
    d.dress(f, door, 0, { frame: 0.25, sill: false }); d.pediment(f, 3.2, 1.5, 43, 0.75, 0, 0.4, { thick: 0.25, out: 0.2 }); k.hoop(M.trim, f, [3.2, 45.2], [[0.95, 0], [0.95, 0.15], [0.75, 0.15], [0.75, 0]], 24); k.slab(M.white, f, Array.from({ length: 20 }, (_, j) => [3.2 + 0.75 * cos((j * PI) / 10), 45.2 + 0.75 * sin((j * PI) / 10)]), 0, 0.05); d.pediment(f, 3.2, 3.1, 47.2, 1.3, -0.4, 0, { thick: 0.35, out: 0.4, teeth: 0.28 }); d.deck(M.lead, box(-9, U0, C - 3.2, C + 3.2), [], 47.2);
    const [U, V] = [-7, C]; for (const w of around(about(U, V, 2.4))) { const h = d.hole(w, 2.4, 1.3, 50.6, 53.6, { arch: true, fill: d.plain(M.slate) }); k.wall(M.stone, w, 0, 4.8, 47, 55, 0, [h]); d.dress(w, h, 0, { frame: 0.2, key: 0.25 }); d.band(w, 0, 4.8, 49.6, 49.9, 0.15, M.trim, [1, 1]); d.cornice(w, 0, 4.8, 55.6, { out: 0.4, h: 0.55, ends: [1, 1], teeth: 0.25 }); for (const u of [0.35, 4.45]) d.pilaster(w, u, 0.5, 49.9, 54.6); }
    k.lid(M.lead, about(U, V, 2.4), 55.6); k.turned(M.stone, U, V, [[1.75, 55.6], [1.75, 56.4]], 16); for (const w of eight(U, V, 1.5)) { const h = d.hole(w, w.long / 2, 0.62, 56.7, 58.6, { arch: true, fill: d.plain(M.dark) }); k.wall(M.stone, w, 0, w.long, 56.4, 59.3, 0, [h]); d.cornice(w, 0, w.long, 59.8, { out: 0.35, h: 0.5, ends: [0.4, 0.4] }); }
    k.turned(M.stone, U, V, [[1.7, 59.8], [1.25, 60.3], [1.2, 60.4], [0.08, 69.4]], 16); d.ball(U, V, 69.3, 0.2, M.gold); d.bar(M.iron, [U, V, 69.6], [U, V, 71], 0.04);
  }, { id: "st-swithins", name: "St Swithin's, Walcot", at: [51.388555, -2.359397], turn: -9.4, building: "w74527736", notes: "Plan and heights are from the Environment Agency's laser scan, and the fronts follow openly licensed photos. The spire's thin top, above 64 meters over the sea, follows its slope in the photos." }),
};
for (const [name, draw] of Object.entries(churches)) if (!only || only === name) await draw();
