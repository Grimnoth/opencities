// Draws an old church from boxes: nave, aisles, chancel, transepts, porches and apses, each with its own roof, windows, buttresses and parapet.
// All boxes stand in the church's own frame: u runs along the nave toward the altar, v to the left of it, and heights are meters above the ground outside.
import { M, buttress, mix, side, tower, tracery } from "./college-kit.mjs";
import { around, bays, moved } from "./london-kit.mjs";
import { bow } from "./masonry.mjs";

const { PI, cos, sin } = Math;

/** The church's frame: `at` is its middle on the map, `turn` the direction of the nave in degrees, and `z` the ground above the sea. */
export function frame({ at, turn, z }) {
  const a = (turn * PI) / 180, p = ([u, v]) => [at[0] + cos(a) * u - sin(a) * v, at[1] + sin(a) * u + cos(a) * v];
  return { p, a, z, turn: (deg = 0) => a + (deg * PI) / 180 };
}
/** A stone lip that follows a pointed arch, `r` meters wide on each side of `u`. */
export const hood = (d, f, u, y1, r, rise, m, wide = 0.18, out = 0.15) => { for (let i = 0; i < 8; i++) { const [p, q] = [i, i + 1].map((j) => { const [x, y] = bow(r + 0.08, rise + 0.1, j / 8); return [u + x, y1 - rise + y]; }), up = ([x, y]) => [x + ((x - u) / r) * wide * 0.7, y + wide]; d.k.s.quad(m, f.at(...p, out), f.at(...q, out), f.at(...up(q), out), f.at(...up(p), out)); d.k.s.quad(m, f.at(...up(p), out), f.at(...up(q), out), f.at(...up(q), 0), f.at(...up(p), 0)); } };
/** A large window that stands on a wall instead of in it, so that it can reach up into a gable. */
export function great(d, f, u, { w, y, h, rise = w * 0.75, lights = 5, transom = 0, wheel = true }, z, s) {
  const o = { u0: u - w / 2, u1: u + w / 2, y0: z + y, y1: z + y + h, arch: true, rise };
  tracery(d, f, { lights, transom, m: s.trim, wheel })(o, 0.04); hood(d, f, u, o.y1, w / 2, rise, s.trim, 0.3, 0.32);
  for (const e of [-1, 1]) d.k.block(s.trim, f, u + e * (w / 2 + 0.16) - 0.16, u + e * (w / 2 + 0.16) + 0.16, o.y0, o.y1 - rise, 0, 0.3); d.k.block(s.trim, f, o.u0 - 0.35, o.u1 + 0.35, o.y0 - 0.3, o.y0, 0, 0.36);
}
/** A round window with spokes. */
export function rose(d, f, u, y, r, s, spokes = 10) {
  const { k } = d; k.slab(M.glass, f, Array.from({ length: 24 }, (_, i) => [u + r * cos((i / 24) * 2 * PI), y + r * sin((i / 24) * 2 * PI)]), 0, 0.05);
  k.hoop(s.trim, f, [u, y], [[r + 0.35, 0], [r + 0.3, 0.3], [r, 0.3], [r - 0.05, 0.05]], 28); k.hoop(s.trim, f, [u, y], [[r * 0.32, 0.05], [r * 0.32, 0.16], [r * 0.2, 0.16]], 14);
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 2 * PI, q = (t, e) => { const [x, h, n] = f.at(u + r * t * cos(a), y + r * t * sin(a), e); return [x, -n, h]; }; d.bar(s.trim, q(0.3, 0.1), q(0.98, 0.1), 0.13, 0.12); }
}

/** One box with its walls and roof. */
function part(d, g, o, s) {
  const { k } = d, t = { ...s, ...o.style }, z = g.z, [a, b] = o.u, [c, e] = o.v, [foot, eave] = o.h, ridge = o.ridge ?? eave, along = o.along ?? "u", skip = o.skip ?? "", y1 = z + eave, y0 = z + foot - (foot ? 0 : 1.5), top = o.top ?? "parapet", up = { parapet: 0.8, battlements: 0.55, eaves: 0, none: 0 }[top];
  const ring = [[a, c], [b, c], [b, e], [a, e]].map(g.p), walls = Object.fromEntries(around(ring).map((f, i) => ["senw"[i], f])), roofed = o.roof ?? "ridge", gables = roofed === "ridge" ? (along === "u" ? "ew" : "ns") : "";
  for (const [n, f] of Object.entries(walls)) {
    if (skip.includes(n)) continue;
    const isEnd = gables.includes(n), many = (along === "u") === "ns".includes(n) ? o.bays ?? 1 : 1, rows = [typeof o.win?.w === "number" ? (isEnd ? null : o.win) : o.win?.[n]].flat().filter(Boolean), holes = [];
    for (const r of rows) for (const u of r.at ?? bays(r.from ?? 0, f.long - (r.to ?? 0), r.n ?? many)) {
      const h = { u0: u - r.w / 2, u1: u + r.w / 2, y0: z + r.y, y1: z + r.y + r.h, deep: 0.42, arch: true, rise: r.rise ?? r.w * 0.8 };
      h.fill = tracery(d, f, { lights: r.lights ?? 3, transom: r.transom ?? 0, m: t.trim, wheel: r.wheel ?? true }); holes.push(h); k.block(t.trim, f, h.u0 - 0.2, h.u1 + 0.2, h.y0 - 0.25, h.y0, 0, 0.18);
      if (r.hood !== false) hood(d, f, u, h.y1, r.w / 2, h.rise, t.trim);
    }
    k.wall(t.wall, f, 0, f.long, y0, y1, 0, holes);
    for (const [y, tall, m] of t.stripes ?? []) if (z + y > y0 && z + y + tall < y1) d.courses(m, f, 0, f.long, z + y, z + y + tall, { pitch: 9, out: 0.03, joint: 0, holes });
    if (!foot) d.band(f, 0, f.long, z + 0.5, z + 0.7, 0.18, t.trim, [1, 1]);
    // A roof that leans on a taller wall leaves a wedge open at each end.
    if (roofed === "lean" && o.high !== n && ("ns".includes(o.high) !== "ns".includes(n))) { const right = { e: "n", n: "w", w: "s", s: "e" }[n] === o.high; k.slab(t.wall, f, right ? [[0, y1 - 0.05], [f.long, y1 - 0.05], [f.long, z + ridge]] : [[0, y1 - 0.05], [f.long, y1 - 0.05], [0, z + ridge]], -0.3, 0); }
    if (isEnd) {
      const m = f.long / 2, r = ridge - eave;
      k.slab(t.wall, f, [[0, y1], [f.long, y1], [m, y1 + r + 0.35]], -0.45, 0);
      for (const w of [0, f.long]) { const p = (u, h) => { const [x, y, n] = f.at(u, h, -0.2); return [x, -n, y]; }; d.bar(t.trim, p(w, y1 + 0.15), p(m, y1 + r + 0.5), 0.6, 0.22); }
      if (o.cross !== false) { const [x, y] = f.plan(m, -0.2); d.box(t.trim, x - 0.1, x + 0.1, y - 0.1, y + 0.1, y1 + r + 0.4, y1 + r + 1.7); k.block(t.trim, moved(f, -0.2), m - 0.45, m + 0.45, y1 + r + 1.05, y1 + r + 1.25, -0.1, 0.1); }
    } else {
      d.band(f, 0, f.long, y1 - 0.25, y1 - 0.02, 0.18, t.trim, [1, 1]);
      if (up && !(roofed === "lean" && o.high === n)) { if (top === "battlements") d.battlements(f, 0, f.long, y1 - 0.02, { h: 0.6, low: 0.55, w: 1, gap: 0.7, d0: -0.32, m: t.wall, cap: t.trim }); else { d.curb(t.wall, f, 0, f.long, y1 - 0.02, y1 + 0.7, -0.32, 0); d.curb(t.trim, f, 0, f.long, y1 + 0.7, y1 + 0.85, -0.38, 0.08); } }
    }
    const big = o.ends?.[n]; if (big) (big.r ? rose(d, f, f.long / 2, z + big.y, big.r, t, big.spokes) : great(d, f, big.at ?? f.long / 2, big, z, t));
    // Buttresses stand between the windows, and at both corners.
    if (o.buttress && !(o.plain ?? "").includes(n)) {
      const w = { buttress: o.buttress, wall: t.wall, trim: t.trim, pinnacle: o.pin }, r = rows[0], edge = [0.36, f.long - 0.36], count = r?.at ? 0 : r?.n ?? many, from = r?.from ?? 0, to = f.long - (r?.to ?? 0);
      for (const u of isEnd ? edge : r?.at ? [edge[0], ...r.at.slice(1).map((q, i) => (q + r.at[i]) / 2), edge[1]] : [edge[0], ...Array.from({ length: count - 1 }, (_, i) => mix(from, to, (i + 1) / count)), edge[1]]) if (!(o.bare ?? []).some(([q, x]) => q === n && Math.abs(x - u) < 1)) buttress(d, f, u, y0 + 1.5, z + (o.cap ?? eave - 0.6) + (o.pin ? up : 0), w);
    }
  }
  const q = (u, v, h) => [...g.p([u, v]), z + h], n = 0.3, lead = t.roof;
  if (roofed === "flat") d.roof(lead, q(a, c, eave + 0.05), q(b, c, eave + 0.05), q(b, e, eave + 0.05), q(a, e, eave + 0.05));
  if (roofed === "lean") { const at = (u, v) => ({ n: v === e, s: v === c, e: u === b, w: u === a })[o.high] ? ridge : eave; d.roof(lead, q(a, c, at(a, c)), q(b, c, at(b, c)), q(b, e, at(b, e)), q(a, e, at(a, e))); }
  if (roofed === "ridge") {
    if (along === "u") { const m = (c + e) / 2; for (const v of [c, e]) d.roof(lead, q(a + n, v, eave), q(b - n, v, eave), q(b - n, m, ridge), q(a + n, m, ridge)); d.bar(t.cap ?? lead, q(a + n, m, ridge), q(b - n, m, ridge), 0.3, 0.16); }
    else { const m = (a + b) / 2; for (const u of [a, b]) d.roof(lead, q(u, c + n, eave), q(u, e - n, eave), q(m, e - n, ridge), q(m, c + n, ridge)); d.bar(t.cap ?? lead, q(m, c + n, ridge), q(m, e - n, ridge), 0.3, 0.16); }
  }
  if (roofed === "hip") { const m = (c + e) / 2, h = (e - c) / 2; for (const v of [c, e]) d.roof(lead, q(a, v, eave), q(b, v, eave), q(b - h, m, ridge), q(a + h, m, ridge)); d.roof(lead, q(a, c, eave), q(a, e, eave), q(a + h, m, ridge)); d.roof(lead, q(b, c, eave), q(b, e, eave), q(b - h, m, ridge)); }
}
/** The rounded end of a church: `apse` is the middle of its straight side, `r` its radius, and `face` the way it looks, in degrees from u. */
function apse(d, g, o, s) {
  const { k } = d, t = { ...s, ...o.style }, n = o.sides ?? 5, z = g.z, eave = z + o.h[1], dir = ((o.face ?? 0) * PI) / 180, r = o.r / cos(PI / n / 2), pts = Array.from({ length: n + 1 }, (_, i) => { const a = dir - PI / 2 + (i / n) * PI, q = i === 0 || i === n ? o.r : r; return g.p([o.apse[0] + q * cos(a), o.apse[1] + q * sin(a)]); });
  for (let i = 0; i < n; i++) {
    const f = side(pts[i], pts[i + 1]), w = o.win, holes = [];
    if (w && w.w < f.long) { const h = { u0: f.long / 2 - w.w / 2, u1: f.long / 2 + w.w / 2, y0: z + w.y, y1: z + w.y + w.h, deep: 0.42, arch: true, rise: w.rise ?? w.w * 0.8 }; h.fill = tracery(d, f, { lights: w.lights ?? 2, m: t.trim, transom: w.transom ?? 0 }); holes.push(h); }
    k.wall(t.wall, f, 0, f.long, z + o.h[0] - (o.h[0] ? 0 : 1.5), eave, 0, holes); for (const [y, tall, m] of t.stripes ?? []) if (z + y + tall < eave) d.courses(m, f, 0, f.long, z + y, z + y + tall, { pitch: 9, out: 0.03, joint: 0, holes }); d.band(f, 0, f.long, eave - 0.25, eave, 0.2, t.trim, [0.3, 0.3]);
    if (o.top !== "eaves") { d.curb(t.wall, f, 0, f.long, eave, eave + 0.7, -0.32, 0); d.curb(t.trim, f, 0, f.long, eave + 0.7, eave + 0.85, -0.38, 0.08); }
    if (o.buttress && i) buttress(d, f, 0.1, z, eave + (o.pin ? 0.8 : -0.6), { buttress: o.buttress, wall: t.wall, trim: t.trim, pinnacle: o.pin });
    const m = [...g.p(o.apse), z + o.ridge]; d.roof(t.roof, [...pts[i], eave], [...pts[i + 1], eave], m);
  }
}

/** Draws all boxes of a church. `s` holds its wall, trim and roof. */
export function church(d, where, s, parts) {
  const g = frame(where); for (const o of parts) (o.apse ? apse : part)(d, g, o, s);
  return { ...g, /** A square tower in the church's frame, with heights above the ground. */ tower: (spot, { z0 = 0, z1, stages = [], lines = [], turn = 0, ...o }) => tower(d, { at: g.p(spot), turn: g.turn(turn), z0: g.z + z0 - (z0 ? 0 : 1.5), z1: g.z + z1, stages: stages.map((q) => ({ ...q, y: g.z + q.y })), lines: lines.map((y) => g.z + y), m: s.wall, trim: s.trim, ...o }) };
}
