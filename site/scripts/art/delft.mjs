// Draws Delft's landmarks: the Nieuwe Kerk, the Oude Kerk with its leaning tower, the City Hall, the Oostpoort and De Roos windmill.
//   node site/scripts/art/delft.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as nieuwe, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone. Run all of it again after "npm run new", which takes the models off the map.
// Plans and the heights of roofs are measured from the half-meter laser scan AHN4 (CC0). Windows, ornaments and colors are estimated from openly licensed photos, which LESSONS.md of the place lists.
// Each building has axes of its own: x along one side and y a quarter turn to the left of it, in meters from `at`. It is turned into place at the end.
import fs from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { bow, box, grow, lift, masonry as plainMasonry, sides } from "./masonry.mjs";

const folder = process.argv[2], only = process.argv[3];
if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const PLACE = new URL("../../../places/nl/delft", import.meta.url).pathname, { PI, cos, sin, max, min, abs, hypot, round: near } = Math;
const AHN = "https://www.ahn.nl/", CREDIT = "Actueel Hoogtebestand Nederland (AHN4), Rijkswaterstaat";

/** The shared tools, with bars whose faces point outward, as in bordeaux.mjs. The shared ones point inward and catch the light on the wrong side. */
function masonry() {
  const k = plainMasonry(), { s } = k, unit = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(b.map((v, i) => v - a[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  return k;
}

async function save(k, id, name, building, at, turn, notes, o = {}) {
  k.turn(turn);
  notes = `Drawn in code by site/scripts/art/delft.mjs. ${notes}`;
  if (notes.length > 600) throw new Error(`${id}: the notes have ${notes.length} characters`);
  const file = `${folder}/${id}.glb`;
  fs.writeFileSync(file, k.save());
  let n = 0, high = 0; for (const p of k.s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
  console.log(`${id}: ${near(n)} triangles, ${high.toFixed(1)} m tall`);
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, name, building, at, by: "trxphxle", credit: CREDIT, source: AHN, license: "CC0-1.0", ...o, notes }, console.log);
}

const GLASS = "glass #39424a", SASH = "paint #e4dfd2", IRON = "metal #33373a", GOLD = "gold #c9a14c";
const hole = (u, w, y0, y1, o) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.35, ...o });
/** Dark glass behind thin pale bars. */
const sash = (k, f, across = 2, down = 3, color = SASH, bar = 0.08) => (h, d) => {
  const w = h.u1 - h.u0, top = h.arch ? h.y1 - w / 2 : h.y1, line = (a, b, c, e) => k.pane(color, f, a, b, c, e, d + 0.04);
  k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1 - 0.02, d);
  for (let i = 1; i < across; i++) { const u = h.u0 + (w * i) / across; line(u - bar / 2, u + bar / 2, h.y0, h.arch ? top + w * 0.36 : top); }
  for (let j = 1; j <= down; j++) { const y = h.y0 + ((top - h.y0) * j) / down; if (j < down || h.arch) line(h.u0, h.u1, y - bar / 2, y + bar / 2); }
};
/** A flat band along a side, broken where openings are. */
function band(k, m, f, u0, u1, y0, y1, out, holes = []) {
  let u = u0;
  for (const h of holes.filter((q) => q.y0 < y1 && q.y1 > y0).sort((a, b) => a.u0 - b.u0)) { if (h.u0 - u > 0.05) k.block(m, f, u, h.u0, y0, y1, 0, out); u = max(u, h.u1); }
  if (u1 - u > 0.05) k.block(m, f, u, u1, y0, y1, 0, out);
}
/**
 * A wall with rows of windows. Each row is { y0, y1, w, n, arch, across, down, frame }, spread evenly over `n` bays, or { at: [u, ...] } for places of its own. `bands` lists [from, to, out] in meters.
 */
function facade(k, f, { y0, y1, wall, trim, u0 = -f.long / 2, u1 = f.long / 2, n = 1, rows = [], bands = [], corners = false }) {
  const holes = [];
  for (const r of rows) {
    const bays = r.n ?? n, w = (u1 - u0) / bays, spots = r.at ?? Array.from({ length: bays }, (_, i) => u0 + w * (i + 0.5));
    for (const u of spots) {
      const h = hole(u, r.w, r.y0, r.y1, { arch: r.arch, deep: r.deep ?? 0.35, fill: r.fill ? r.fill(f) : sash(k, f, r.across ?? 2, r.down ?? 3, r.bars ?? SASH) });
      if (h.u0 < u0 + 0.05 || h.u1 > u1 - 0.05) continue;
      holes.push(h);
      if (r.frame === false) continue;
      const e = r.frame ?? 0.28, top = r.arch ? r.y1 - r.w / 2 : r.y1;
      k.block(trim, f, h.u0 - e, h.u1 + e, r.y0 - 0.28, r.y0, 0, 0.16);
      if (r.arch) k.hoop(trim, f, [u, top], [[r.w / 2 + e, 0], [r.w / 2 + e, 0.1], [r.w / 2, 0.1], [r.w / 2, 0]], 12, 0, 0.5);
      else k.block(trim, f, h.u0 - e, h.u1 + e, r.y1, r.y1 + e * 1.2, 0, 0.12);
      if (r.quoins) for (let y = r.y0; y < top - 0.4; y += 1.3) for (const s of [-1, 1]) { const a = u + s * (r.w / 2), b = a + s * e * 1.3; k.block(trim, f, min(a, b), max(a, b), y, y + 0.5, 0, 0.08); }
    }
  }
  k.wall(wall, f, u0, u1, y0, y1, 0, holes);
  for (const [a, b, out = 0.1, m = trim] of bands) band(k, m, f, u0, u1, a, b, out, holes);
  if (corners) for (let y = y0; y < y1 - 0.6; y += 1.1) for (const u of [u0, u1 - 0.7]) k.block(trim, f, u, u + 0.7, y, y + 0.55, 0, 0.09);
}
/** A sloping roof over a plan, from [meters in, height] steps. */
const slope = (k, m, plan, steps, cap = m) => { k.s.skin(m, steps.map(([d, y]) => lift(grow(plan, -d), y)), { cap: false }); if (cap) k.lid(cap, grow(plan, -steps.at(-1)[0]), steps.at(-1)[1]); };
/** A roof with a straight ridge over a rectangle, along "x" or "y". `at` moves the ridge off the middle. `hip` lists how far each end slopes in, and without it the end is a wall. */
function ridge(k, m, wall, [x0, x1, y0, y1], low, top, along, { at, hip = [0, 0], low2 = low, over = 0 } = {}) {
  const P = along === "x" ? (a, b, y) => [a, y, -b] : (a, b, y) => [b, y, -a], [a0, a1, b0, b1] = along === "x" ? [x0, x1, y0, y1] : [y0, y1, x0, x1], c = at ?? (b0 + b1) / 2, [p, q] = [a0 + hip[0], a1 - hip[1]], up = (n, s) => (along === "x" ? s : [...s].reverse());
  const quad = (...s) => k.s.quad(m, ...up(0, s)), tri = (w, ...s) => k.s.tri(w, ...up(0, s));
  quad(P(a0, b0 - over, low), P(a1, b0 - over, low), P(q, c, top), P(p, c, top));
  quad(P(a1, b1 + over, low2), P(a0, b1 + over, low2), P(p, c, top), P(q, c, top));
  tri(hip[1] ? m : wall, P(a1, b0, low), P(a1, b1, low2), P(q, c, top)); tri(hip[0] ? m : wall, P(a0, b1, low2), P(a0, b0, low), P(p, c, top));
}
/** Iron points in a row around the top of a roof. */
function cresting(k, plan, y, tall = 0.9, pitch = 1.1) {
  for (const f of sides(plan)) { k.block(IRON, f, -f.long / 2, f.long / 2, y, y + 0.1, -0.05, 0.05); k.row(IRON, f, -f.long / 2, f.long / 2, pitch, 0.07, y, y + tall, -0.035, 0.035); k.block(IRON, f, -f.long / 2, f.long / 2, y + tall * 0.6, y + tall * 0.68, -0.04, 0.04); }
}
/** A small window with a pointed gable, standing out of a roof. d is how far its front stands behind the wall. */
function dormer(k, f, u, y, { w = 1.8, h = 2.2, d = -0.3, back = 3, wall, trim, roof, tip = 1.4 }) {
  const e = w / 2;
  k.block(wall, f, u - e, u + e, y, y + h, d - back, d);
  k.block(trim, f, u - e - 0.12, u + e + 0.12, y + h - 0.2, y + h, d - 0.3, d + 0.12);
  k.pane(GLASS, f, u - e * 0.62, u + e * 0.62, y + 0.3, y + h - 0.35, d + 0.03); k.pane(SASH, f, u - 0.05, u + 0.05, y + 0.3, y + h - 0.35, d + 0.06); k.pane(SASH, f, u - e * 0.62, u + e * 0.62, y + h * 0.58, y + h * 0.58 + 0.1, d + 0.06);
  k.slab(roof, f, [[u - e - 0.2, y + h], [u + e + 0.2, y + h], [u, y + h + tip]], d - back, d - 0.05); k.slab(trim, f, [[u - e, y + h], [u + e, y + h], [u, y + h + tip * 1.15]], d - 0.1, d + 0.08);
}
/** A brick gable with steps up both sides and a stone edge. */
function gable(k, f, u, w, y, h, { wall, trim, d0 = -0.6, d1 = 0.12, window = true, steps = 0, top = 1.6 }) {
  const e = w / 2, side = [];
  for (let i = 0; i <= steps; i++) { const a = e * (1 - i / (steps + 1)), b = y + (h * i) / (steps + 1); side.push([a, b], [a, b + (steps ? h / (steps + 1) : 0)]); }
  const right = steps ? side : [[e, y]], points = steps ? [...right.map(([a, b]) => [u + a, b]), ...[...right].reverse().map(([a, b]) => [u - a, b])] : [[u - e, y], [u + e, y], [u, y + h]];
  k.slab(wall, f, points, d0, d1);
  if (!steps) for (const s of [-1, 1]) k.slab(trim, f, s > 0 ? [[u + e + 0.25, y - 0.1], [u + e + 0.25, y + 0.45], [u, y + h + 0.6], [u, y + h - 0.1]] : [[u, y + h - 0.1], [u, y + h + 0.6], [u - e - 0.25, y + 0.45], [u - e - 0.25, y - 0.1]], d0 - 0.1, d1 + 0.18);
  else for (let i = 0; i <= steps; i++) { const a = e * (1 - i / (steps + 1)), b = y + (h * (i + 1)) / (steps + 1), c = i < steps ? e * (1 - (i + 1) / (steps + 1)) : 0; for (const s of [-1, 1]) k.block(trim, f, min(u + s * a, u + s * c) - 0.06, max(u + s * a, u + s * c) + 0.06, b, b + 0.22, d0 - 0.06, d1 + 0.1); }
  if (window) { k.pane(GLASS, f, u - w * 0.1, u + w * 0.1, y + h * 0.18, y + h * 0.5, d1 + 0.03); k.hoop(trim, f, [u, y + h * 0.5], [[w * 0.14, d1], [w * 0.14, d1 + 0.1], [w * 0.1, d1 + 0.1], [w * 0.1, d1]], 10, 0, 0.5); k.hoop(GLASS, f, [u, y + h * 0.5], [[w * 0.1, d1 + 0.03], [0.01, d1 + 0.03]], 10, 0, 0.5); }
  const [x, , z] = f.at(u, 0, (d0 + d1) / 2), n = y + h; k.turned(trim, x, -z, [[0.35, n - 0.2], [0.35, n + 0.4], [0.18, n + 0.6], [0.3, n + 1], [0.05, n + top]], 8);
}
/** A dial with hands, at ten past ten. */
function clock(k, f, u, y, r, d, face = "paint #20242a") {
  k.hoop(face, f, [u, y], [[r, d + 0.06], [0.01, d + 0.06]], 24); k.hoop(GOLD, f, [u, y], [[r * 1.12, d], [r * 1.12, d + 0.14], [r, d + 0.14], [r, d + 0.05]], 24); k.hoop(GOLD, f, [u, y], [[r * 0.72, d + 0.08], [r * 0.67, d + 0.08]], 24);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, p = (q) => f.at(u + cos(a) * r * q, y + sin(a) * r * q, d + 0.1); k.s.bar(GOLD, p(0.76), p(0.95), r * 0.06, 0.03); }
  for (const [a, l] of [[150, 0.55], [30, 0.85]]) k.s.bar(GOLD, f.at(u, y, d + 0.13), f.at(u + cos((a * PI) / 180) * r * l, y + sin((a * PI) / 180) * r * l, d + 0.13), r * 0.09, 0.04);
}
/** Walls without windows around a plan, and only some of its sides if `which` is given. */
const plain = (k, m, plan, y0, y1, which) => sides(plan).forEach((f, i) => { if (!which || which.includes(i)) k.pane(m, f, -f.long / 2, f.long / 2, y0, y1, 0); });
const ball = (k, m, x, n, y, r) => k.turned(m, x, n, [-0.95, -0.7, -0.3, 0.2, 0.6, 0.95].map((q) => [r * Math.sqrt(1 - q * q), y + q * r]), 12);
/** A standing figure, simple enough to read as one from the street. */
const figure = (k, m, x, n, y, t) => k.turned(m, x, n, [[t * 0.16, y], [t * 0.19, y + t * 0.1], [t * 0.13, y + t * 0.45], [t * 0.17, y + t * 0.72], [t * 0.06, y + t * 0.82], [t * 0.085, y + t * 0.9], [t * 0.02, y + t]], 8);
const NESW = { s: 0, e: 1, n: 2, w: 3 };

/** A Gothic wall. Each row is { y0, y1, w, at | n, lights, blind, louvre }, with a pointed arch and a pale edge. `blind` is the color of a niche without glass. */
function gothic(k, f, { y0, y1, wall, trim, u0 = -f.long / 2, u1 = f.long / 2, rows = [], bands = [], edge = 0.2 }) {
  const holes = [];
  for (const r of rows) {
    const n = r.n ?? 1, step = (u1 - u0) / n, spots = r.at ?? Array.from({ length: n }, (_, i) => u0 + step * (i + 0.5)), half = r.w / 2, rise = r.rise ?? r.w * 0.95, top = r.y1 - rise;
    for (const u of spots) {
      if (u - half < u0 + 0.05 || u + half > u1 - 0.05) continue;
      holes.push(hole(u, r.w, r.y0, r.y1, { arch: true, rise, deep: r.deep ?? 0.4, fill: (h, d) => {
        k.pane(r.blind ?? (r.louvre ? "metal #2b2a28" : GLASS), f, h.u0, h.u1, h.y0, h.y1 - 0.02, d);
        if (r.louvre) for (let y = h.y0 + 0.3; y < top + rise * 0.4; y += 1.15) k.block(r.louvre, f, h.u0, h.u1, y, y + 0.22, d, d + 0.32);
        for (let i = 1; i < (r.lights ?? 1); i++) { const v = h.u0 + (r.w * i) / r.lights, high = top + rise * (1 - abs(v - u) / half) * 0.8; k.block(trim, f, v - 0.07, v + 0.07, h.y0, high, d, d + 0.14); }
        if (r.lights > 1 && !r.louvre) k.block(trim, f, h.u0, h.u1, top - 0.08, top + 0.08, d, d + 0.12);
      } }));
      // The pale edge around the opening.
      const e = r.edge ?? edge; if (!e) continue;
      k.block(trim, f, u - half - e, u + half + e, r.y0 - 0.25, r.y0, 0, 0.14);
      for (const s of [-1, 1]) k.block(trim, f, min(u + s * half, u + s * (half + e)), max(u + s * half, u + s * (half + e)), r.y0, top, 0, 0.07);
      for (let i = 0; i < 8; i++) { const [a, b, c, g] = [bow(half, rise, i / 8), bow(half, rise, (i + 1) / 8), bow(half + e, rise + e * 1.4, (i + 1) / 8), bow(half + e, rise + e * 1.4, i / 8)].map(([p, q]) => f.at(u + p, top + q, 0.07)); k.s.quad(trim, a, b, c, g); }
    }
  }
  k.wall(wall, f, u0, u1, y0, y1, 0, holes);
  for (const [a, b, out = 0.1, m = trim] of bands) band(k, m, f, u0, u1, a, b, out, holes);
}
/** A shape pushed along a side. `points` lists [meters out, height] from the foot up, and `mats` a material for each step. */
function profile(k, mats, f, u0, u1, points, end = mats[0]) {
  points.slice(1).forEach((q, i) => { const p = points[i]; k.s.quad(mats[i] ?? mats.at(-1), f.at(u0, p[1], p[0]), f.at(u1, p[1], p[0]), f.at(u1, q[1], q[0]), f.at(u0, q[1], q[0])); });
  const flat = [...points, [min(...points.map((p) => p[0])), points[0][1]]].filter((p, i, all) => !i || hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 0.01), v = flat.map((p) => new Vector2(...p));
  for (const t of ShapeUtils.triangulateShape(v, [])) { const [a, b, c] = t.map((i) => flat[i]), [p, q, r] = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? [a, b, c] : [a, c, b], at = (u, [d, y]) => f.at(u, y, d); k.s.tri(end, at(u0, p), at(u0, q), at(u0, r)); k.s.tri(end, at(u1, p), at(u1, r), at(u1, q)); }
}
/** A buttress that gets thinner in steps. `steps` lists [meters out, up to this height]. */
function buttress(k, wall, trim, f, u, w, steps, foot = -0.3) {
  const points = [[steps[0][0], foot]], mats = [];
  steps.forEach(([d, y], i) => { const next = steps[i + 1]?.[0] ?? 0; points.push([d, y], [next, y + (d - next) * 1.1]); mats.push(wall, trim); });
  profile(k, mats, f, u - w / 2, u + w / 2, points, wall);
}
/** A roof against a higher wall: low along one side of a rectangle, high on the other. */
function lean(k, roof, wall, r, side, low, high) { const f = sides(box(...r))[side], deep = side % 2 ? r[1] - r[0] : r[3] - r[2], l = f.long / 2; profile(k, [wall, roof], f, -l, l, [[0, low - 0.5], [0.02, low], [-deep, high]], wall); k.block("lead #8d9294", f, -l, l, low - 0.15, low + 0.12, 0, 0.3); }
/** Eight sides, with a flat one toward each axis. `r` is how far a side stands from the middle. */
const eight = (x, y, r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * PI, q = r / cos(PI / 8); return [x + q * cos(a), y + q * sin(a)]; });
const spire = (k, m, x, y, steps) => k.s.skin(m, steps.map(([r, h]) => lift(eight(x, y, max(r, 0.02)), h)));
/** A small stone point with a knob. */
const pinnacle = (k, m, x, y, r, y0, y1) => { const h = y1 - y0; k.square(m, x, y, [[r, y0], [r, y0 + h * 0.35], [r * 1.35, y0 + h * 0.38], [r * 1.1, y0 + h * 0.43], [r * 0.25, y0 + h * 0.86], [r * 0.75, y0 + h * 0.9], [r * 0.1, y1]]); };
/** An iron cross with a gold cock on top. */
const cross = (k, x, y, y0, y1, w, gold = true) => { const { s } = k; s.bar(IRON, [x, y0, -y], [x, y1 - 0.5, -y], w * 0.12); for (const [a, b] of [[1, 0], [0, 1]]) s.bar(IRON, [x - a * w * 0.5, y0 + (y1 - y0) * 0.55, -y + b * w * 0.5], [x + a * w * 0.5, y0 + (y1 - y0) * 0.55, -y - b * w * 0.5], w * 0.1); if (gold) { ball(k, GOLD, x, y, y0 + 0.1, w * 0.22); s.bar(GOLD, [x - w * 0.35, y1 - 0.35, -y], [x + w * 0.35, y1 - 0.2, -y], w * 0.08, 0.5); } };
/** An open dial of gold numbers, as on the Nieuwe Kerk. */
const dial = (k, f, u, y, r, d, face = "paint #20242a") => clock(k, f, u, y, r, d, face);
/** Rings of one color between two outlines with as many corners. */
const loft = (k, m, a, y0, b, y1) => k.s.skin(m, [lift(a, y0), lift(b, y1)], { cap: false });

/** Where the middle of each tower, gate or mill stands, from the laser scan. */
const SPOT = { nieuwe: [52.012096, 4.360222], oude: [52.012519, 4.355441], stadhuis: [52.011451, 4.358397], oostpoort: [52.010827, 4.3686], roos: [52.013898, 4.351297] };

/** How wide the sails of De Roos are from tip to tip, as the mill itself gives it. */
const SAIL = 25.35, RED = () => "paint #a3242b";

const draw = {
  // x runs along the church from the Markt to the choir, from the middle of the tower.
  async nieuwe() {
    const k = masonry(), { s } = k, BRICK = "brick #a0694c", PALE = "brick #a98a63", TRIM = "stone #cdb88f", CREAM = "ashlar #c3b592", DARK = "ashlar #6b6254", BLACK = "stone #57503f", ROOF = "slate #666b72", LEAD = "lead #8d9294", NICHE = "brick #8a5a42", SOIL = -0.3, o = { wall: PALE, trim: TRIM };
    // The tower: 37 m of brick, with buttresses in pairs at the corners.
    const BASE = box(-6.2, 6.2, -6.2, 6.2), base = sides(BASE), GALLERY = 37.4;
    base.forEach((f, i) => {
      const front = i === NESW.w, back = i === NESW.e;
      gothic(k, f, { y0: SOIL, y1: GALLERY, wall: BRICK, trim: TRIM, rows: [{ y0: 20.4, y1: 31.4, w: 2, at: [-1.95, 1.95], blind: NICHE, deep: 0.6 }, ...(front ? [{ y0: 4.8, y1: 17, w: 6, rise: 4.6, at: [0], blind: NICHE, deep: 0.7, edge: 0.4 }] : [])], bands: back ? [] : [[18.6, 19, 0.2], [GALLERY - 0.4, GALLERY, 0.35, BLACK]] });
      if (!back) for (const u of [-1.95, 1.95]) k.pane("metal #2b2a28", f, u - 0.28, u + 0.28, 22.5, 28, -0.57);
      if (front) for (const [u, y] of [[-1.6, 9.8], [1.6, 9.8], [0, 6.6]]) { k.pane(GLASS, f, u - 0.42, u + 0.42, y, y + 2, -0.66); k.block(TRIM, f, u - 0.6, u + 0.6, y - 0.2, y, -0.7, -0.55); }
      // Two buttresses on each side, one at each end.
      for (const e of [-1, 1]) { const u = e * 5.35; buttress(k, BRICK, TRIM, f, u, 1.75, [[2.35, 12], [2.05, 23], [1.65, 34.6]]); for (let y = 0.4; y < 34; y += 1.5) for (const v of [u - 0.72, u + 0.72]) k.block(TRIM, f, v - 0.16, v + 0.16, y, y + 0.5, 0, y < 12 ? 2.39 : y < 23 ? 2.09 : 1.69); const [x, , z] = f.at(u, 0, 0.8); k.block(BLACK, f, u - 0.95, u + 0.95, 36.4, GALLERY + 0.1, -0.2, 1.75); pinnacle(k, BLACK, x, -z, 0.35, GALLERY, 41.4); }
      // The gallery that visitors climb to.
      k.block(BLACK, f, -6.2, 6.2, GALLERY, GALLERY + 0.25, -0.3, 0.1); k.row(BLACK, f, -6.2, 6.2, 0.62, 0.3, GALLERY + 0.25, GALLERY + 1.1, -0.2, 0); k.block(BLACK, f, -6.2, 6.2, GALLERY + 1.1, GALLERY + 1.35, -0.25, 0.05);
    });
    k.lid(LEAD, BASE, GALLERY + 0.05);
    // The porch between the front buttresses: three arches under a balustrade.
    { const f = base[NESW.w], p = sides(box(-8.1, -6.2, -4.5, 4.5))[NESW.w], arch = (u, w, y1) => hole(u, w, SOIL, y1, { arch: true, deep: 1.6, fill: (h, d) => k.pane("paint #4a3a2c", p, h.u0, h.u1, h.y0, h.y1, d) }); k.wall(TRIM, p, -4.5, 4.5, SOIL, 3.6, 0, [arch(-3, 1.7, 2.7), arch(0, 2.9, 3), arch(3, 1.7, 2.7)]); k.lid(TRIM, box(-8.1, -6.2, -4.5, 4.5), 3.6); k.row(TRIM, p, -4.5, 4.5, 0.5, 0.22, 3.6, 4.35, -0.2, 0); k.block(TRIM, p, -4.5, 4.5, 4.35, 4.55, -0.25, 0.05); void f; }
    // The first octagon, of pale stone, with a pier at each corner of the square.
    const ONE = eight(0, 0, 5.95); for (const [i, f] of sides(ONE).entries()) { const straight = i % 2 === 1; gothic(k, f, { y0: GALLERY, y1: 58.3, wall: CREAM, trim: TRIM, rows: [{ y0: 39.2, y1: 46, w: 0.95, at: [-0.62, 0.62], louvre: "lead #a9bac4", deep: 0.5, edge: 0.12 }, { y0: 47.2, y1: 55.4, w: 1.7, at: [0], blind: "ashlar #b3a684", lights: 2, deep: 0.3 }], bands: [[46.4, 46.8, 0.14], [57.9, 58.4, 0.3]] }); const l = f.long / 2; for (const u of [-l, l]) k.block(CREAM, f, u - 0.3, u + 0.3, GALLERY, 57.8, -0.1, 0.35); void straight; k.row(TRIM, f, -l, l, 0.45, 0.22, 58.4, 59.4, -0.25, -0.05); k.block(TRIM, f, -l, l, 59.4, 59.65, -0.3, 0); }
    k.lid(LEAD, ONE, 58.35);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = a * 5.35, y = b * 5.35, q = box(x - 1.15, x + 1.15, y - 1.15, y + 1.15); for (const f of sides(q)) { k.pane(CREAM, f, -1.15, 1.15, GALLERY, 51.6, 0); for (const y1 of [42.6, 47]) k.block(TRIM, f, -1.15, 1.15, y1, y1 + 0.3, 0, 0.12); for (const u of [-0.45, 0.45]) k.block(BLACK, f, u - 0.12, u + 0.12, 38.6, 50.8, 0, 0.02); k.block(TRIM, f, -1.25, 1.25, 51.3, 51.8, -0.1, 0.2); k.row(TRIM, f, -1.2, 1.2, 0.5, 0.2, 51.8, 52.8, -0.05, 0.15); } k.lid(LEAD, q, 51.7); for (const [px, py] of q) pinnacle(k, TRIM, px, py, 0.18, 51.6, 54.6); k.square(CREAM, x, y, [[0.8, 51.7], [0.75, 52.6], [0.12, 57.6], [0.06, 58.2]]); s.bar(IRON, [x, 58, -y], [x, 59.6, -y], 0.08); }
    // The second octagon, of darker stone, open around the bells.
    const TWO = eight(0, 0, 5.1), CROWN = 75; sides(TWO).forEach((f, i) => {
      const l = f.long / 2; k.wall(DARK, f, -l, l, 58.3, CROWN, 0, [hole(0, 2.3, 60.4, 73.4, { arch: true, rise: 2.3, deep: 0.9, fill: (h, d) => k.pane("metal #2b2a28", f, h.u0, h.u1, h.y0, h.y1, d) })]); for (const [y, r] of [[66.6, 0.62], [68.4, 0.55], [70, 0.48], [71.4, 0.4]]) { const [x, , z] = f.at(0, 0, -0.45); k.turned("copper #7d9a8c", x, -z, [[r, y], [r * 0.72, y + 0.3], [r * 0.6, y + 0.9], [r * 0.2, y + 1.1]], 10); }
      for (const u of [-l, l]) { k.block(DARK, f, u - 0.34, u + 0.34, 58.4, CROWN, -0.1, 0.55); } k.block(BLACK, f, -l, l, CROWN - 0.7, CROWN, 0, 0.55); k.row(BLACK, f, -l, l, 0.45, 0.2, CROWN, CROWN + 0.9, 0.1, 0.35); k.block(BLACK, f, -l, l, CROWN + 0.9, CROWN + 1.1, 0.05, 0.4);
      // Four dials, a pointed gable over each side, and a point at each corner.
      if (i % 2 === 1) dial(k, f, 0, 63.6, 2.05, 0.6); k.slab(BLACK, f, [[-l * 0.86, CROWN], [l * 0.86, CROWN], [0, CROWN + 6]], -0.5, -0.05); k.slab(DARK, f, [[-l * 0.5, CROWN + 0.9], [l * 0.5, CROWN + 0.9], [0, CROWN + 4.4]], -0.5, 0.02); { const [x, , z] = f.at(0, 0, -0.28); pinnacle(k, BLACK, x, -z, 0.16, CROWN + 5.6, CROWN + 8.4); } });
    for (const [x, y] of eight(0, 0, 5.35)) pinnacle(k, BLACK, x, y, 0.34, CROWN - 0.2, 80.6); k.lid(LEAD, TWO, CROWN);
    // The spire: slate with lead edges, and a crown of small gables halfway.
    const SP = [[4.05, CROWN], [3.2, 79.5], [2.55, 84.5], [2.05, 89]]; spire(k, ROOF, -0.25, 0.2, SP); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const p = (q) => { const [a, b] = eight(-0.25, 0.2, SP[q][0] + 0.03)[i]; return [a, SP[q][1], -b]; }; s.bar(LEAD, p(j), p(j + 1), 0.16); }
    const RING = eight(-0.25, 0.2, 2.15); for (const f of sides(RING)) { const l = f.long / 2; k.block(LEAD, f, -l, l, 88.4, 88.7, -0.2, 0.12); k.pane("paint #d9dbd8", f, -l, l, 88.7, 91, 0.02); for (const y of [89.1, 89.9]) for (const e of [-1, 1]) s.bar("paint #2c3033", f.at(e * l * 0.8, y, 0.05), f.at(0, y + 0.55, 0.05), 0.22, 0.04); k.block(LEAD, f, -l, l, 90.7, 91, -0.2, 0.3); k.slab(LEAD, f, [[-l, 91], [l, 91], [0, 93.4]], -1.2, 0.2); } for (const [x, y] of eight(-0.25, 0.2, 2.35)) k.turned(LEAD, x, y, [[0.16, 90], [0.14, 92.6], [0.03, 94.2]], 6);
    spire(k, ROOF, -0.25, 0.2, [[1.75, 91], [0.95, 96.5], [0.36, 101.4]]); k.turned(IRON, -0.25, 0.2, [[0.3, 101], [0.75, 101.5], [0.75, 102], [0.25, 102.4], [0.2, 103.2], [0.5, 103.5], [0.12, 104], [0.08, 105]], 10); cross(k, -0.25, 0.2, 104, 108.75, 2.2);
    // The nave: clerestory, roof and the aisles beside it.
    const nave = [6.2, 51, -6.2, 6.2], N = sides(box(...nave)); ridge(k, ROOF, PALE, nave, 22.2, 30.2, "x", { over: 0.3 }); for (const i of [0, 2]) gothic(k, N[i], { ...o, y0: 16.5, y1: 22.2, rows: [{ y0: 17.9, y1: 21.6, w: 1.7, n: 10, lights: 2 }], bands: [[21.8, 22.3, 0.3, LEAD]] });
    for (const [x0, y0, y1, i, eave] of [[-5.5, -14.5, -6.2, NESW.s, 11.4], [8.7, 6.2, 14.2, NESW.n, 11]]) {
      const r = [x0, 50.5, y0, y1], b = sides(box(...r)), f = b[i], n = near(f.long / 5); gothic(k, f, { ...o, y0: SOIL, y1: eave, rows: [{ y0: 3, y1: 9.6, w: 2.5, n, lights: 3 }], bands: [[2.2, 2.5, 0.12], [eave - 0.4, eave, 0.2]] }); lean(k, ROOF, PALE, r, i, eave, 17.7);
      for (let j = 0; j <= n; j++) buttress(k, PALE, TRIM, f, max(-f.long / 2 + 0.45, min(f.long / 2 - 0.45, -f.long / 2 + (f.long * j) / n)), 0.9, [[1.1, 5], [0.7, 9.2]]);
      // Its end toward the Markt.
      const w = b[NESW.w], out = i === NESW.s ? 1 : -1; k.slab(PALE, w, [[-w.long / 2, SOIL], [w.long / 2, SOIL], [w.long / 2, out > 0 ? eave : 17.7], [-w.long / 2, out > 0 ? 17.7 : eave]], -0.6, 0); gothic(k, w, { ...o, y0: SOIL, y1: eave - 0.4, rows: [{ y0: 3.2, y1: 10, w: 3.6, rise: 2.6, at: [out * 0.6], lights: 4 }] }); s.bar(TRIM, w.at(out * w.long / 2, eave + 0.3, -0.2), w.at(-out * w.long / 2, 18, -0.2), 0.5, 0.4);
    }
    // The transept.
    const cr = [50.5, 62.4, -15.5, 15.3], C = sides(box(...cr)); ridge(k, ROOF, PALE, cr, 21.8, 29.5, "y"); for (const i of [0, 2]) { const f = C[i]; gothic(k, f, { ...o, y0: SOIL, y1: 21.8, rows: [{ y0: i ? 9 : 5.5, y1: 19.6, w: 3.6, rise: 3.2, at: [0], lights: 4, deep: 0.7, edge: 0.3 }], bands: [[3.6, 4, 0.15], [21.3, 21.8, 0.2]] }); for (const e of [-1, 1]) { buttress(k, PALE, TRIM, f, e * 5.3, 1.3, [[1.9, 9], [1.2, 18]]); s.bar(TRIM, f.at(e * 6.1, 21.6, -0.2), f.at(0, 30.1, -0.2), 0.55, 0.45); } k.slab(PALE, f, [[-5.95, 21.8], [5.95, 21.8], [0, 29.9]], -0.5, 0.06); k.pane(NICHE, f, -0.5, 0.5, 23.5, 26.5, 0.09); const [x, , z] = f.at(0, 0, -0.2); pinnacle(k, TRIM, x, -z, 0.3, 29.4, 32); } for (const i of [1, 3]) for (const [u0, u1] of [[-15.4, -6.2], [6.2, 15.4]]) gothic(k, C[i], { ...o, y0: 11, y1: 21.8, u0, u1, bands: [[21.3, 21.8, 0.25, LEAD]] });
    { const r = [51.4, 61.5, 15.3, 18.3]; for (const f of sides(box(...r))) gothic(k, f, { ...o, y0: SOIL, y1: 13.6, rows: f.long > 6 ? [{ y0: 3, y1: 10, w: 1.6, n: 3, lights: 2 }] : [], bands: [[13.1, 13.6, 0.2]] }); lean(k, ROOF, PALE, r, NESW.n, 13.6, 16); }
    // The choir stands higher, and an ambulatory runs around it.
    const inner = [[62.4, -6.4], [71, -6.4], [81.2, -6.4], [84.9, -5.1], [87.4, -2], [87.4, 2], [84.9, 5.1], [81.2, 6.4], [71, 6.4], [62.4, 6.4]], outer = [[62.4, -14.9], [71, -15], [81.2, -15], [90.6, -11.9], [96, -4.4], [96, 4.4], [90.6, 11.7], [81.2, 14.7], [71, 14.8], [62.4, 14.8]], I = sides(inner), O = sides(outer), EAVE = 26.6;
    const top = [[62.4, -0.05], [71, -0.05], [80.6, -0.05], [80.7, -0.03], [80.8, -0.02], [80.8, 0.02], [80.7, 0.03], [80.6, 0.05], [71, 0.05], [62.4, 0.05]]; loft(k, ROOF, grow(inner, 0.35), EAVE, top, 35.6); s.tri(PALE, [62.3, EAVE, -6.6], [62.3, EAVE, 6.6], [62.3, 35.7, 0]); k.slab(PALE, sides(box(62.2, 62.6, -6.4, 6.4))[NESW.w], [[-6.4, 21], [6.4, 21], [6.4, EAVE], [0, 35.8], [-6.4, EAVE]], -0.3, 0.1);
    loft(k, ROOF, grow(outer, 0.3), 13.5, grow(inner, -0.1), 19.8);
    I.forEach((f, i) => { if (i === 9) return; const long = f.long > 6, n = long ? near(f.long / 3.6) : 1; gothic(k, f, { ...o, wall: "stone #b9a27a", y0: 19, y1: EAVE, rows: [{ y0: 20.6, y1: 25.6, w: long ? 2 : 1.9, n, lights: 3 }], bands: [[EAVE - 0.5, EAVE + 0.1, 0.35]] }); for (let j = 0; j <= n; j++) { const u = -f.long / 2 + (f.long * j) / n; k.block("stone #b9a27a", f, u - 0.3, u + 0.3, 19, EAVE - 0.5, 0, 0.35); } });
    O.forEach((f, i) => { if (i === 9) return; const n = max(2, near(f.long / 4.6)), blind = i === 3; gothic(k, f, { ...o, y0: SOIL, y1: 13.5, rows: blind ? [] : [{ y0: 3.4, y1: 11.4, w: 2.4, n, lights: 3 }], bands: [[2.4, 2.8, 0.14], [12.9, 13.5, 0.3]] }); if (!blind) for (let j = 0; j <= n; j++) buttress(k, PALE, TRIM, f, max(-f.long / 2 + 0.5, min(f.long / 2 - 0.5, -f.long / 2 + (f.long * j) / n)), 1, [[1.9, 6.5], [1.3, 11.6]]); });
    // The sacristies, with two pointed roofs, and a stair turret between them.
    for (const p of [[[93.2, -8.6], [99.8, -10.8], [102, -4.2], [95.6, -3.4]], [[89.6, -12.2], [95.8, -15.8], [99.8, -10.8], [93.2, -8.6]]]) { for (const f of sides(p)) gothic(k, f, { ...o, y0: SOIL, y1: 9.6, rows: [{ y0: 3, y1: 7.6, w: 1.5, at: [0], lights: 2 }], bands: [[9.2, 9.7, 0.2]] }); const c = [0, 1].map((j) => p.reduce((t, q) => t + q[j] / 4, 0)); s.skin(ROOF, [lift(grow(p, 0.25), 9.7), p.map(() => [c[0], 16.4, -c[1]])], { cap: false }); k.turned(LEAD, ...c, [[0.12, 16], [0.03, 17.6]], 6); }
    { const [x, y] = [90.6, -12.4]; spire(k, PALE, x, y, [[1.25, SOIL], [1.25, 14.5]]); spire(k, TRIM, x, y, [[1.4, 14.3], [1.4, 14.8]]); spire(k, ROOF, x, y, [[1.35, 14.8], [0.75, 17], [0.06, 21.5]]); s.bar(IRON, [x, 21.2, -y], [x, 23, -y], 0.08); }
    // The little house in the corner of the tower.
    { const p = eight(-7.8, -9, 2.45); for (const f of sides(p)) gothic(k, f, { ...o, y0: SOIL, y1: 4.8, rows: [{ y0: 1.6, y1: 4, w: 0.8, at: [0] }], bands: [[4.4, 4.9, 0.18]] }); s.skin(ROOF, [lift(grow(p, 0.2), 4.9), p.map(() => [-7.8, 9.2, 9])], { cap: false }); s.bar(IRON, [-7.8, 9, 9], [-7.8, 10.6, 9], 0.08); }
    return save(k, "nieuwe-kerk", "Nieuwe Kerk", "w227924236", SPOT.nieuwe, 31.9, "Its plan, roofs and the steps of its tower follow the laser scan AHN4. The scan misses the thin top, so the cross is drawn up to the 108.75 m that the church gives. Windows, stone details, dials and colors are estimated from openly licensed photos.");
  },
  // x runs along the church from the canal to the choir, from the foot of the tower.
  async oude() {
    const k = masonry(), { s } = k, BRICK = "brick #8f6f52", PALE = "brick #97775a", TRIM = "stone #b9a47e", ROOF = "slate #6a6e74", LEAD = "lead #8d9294", STONE = "stone #7d7260", NICHE = "brick #7f5a43", WHITE = "paint #ece8dc", RED = "paint #a8382c", SOIL = -0.3, o = { wall: PALE, trim: TRIM };
    // The tower stands straight here. It is leaned over below, before the rest is drawn.
    const X = 5.9, Y = 6.3, base = sides(box(-X, X, -Y, Y)), TOP = 46.2;
    base.forEach((f, i) => {
      const l = f.long / 2, west = i === NESW.w;
      gothic(k, f, { y0: SOIL, y1: TOP, wall: BRICK, trim: TRIM, edge: 0, rows: [{ y0: 36.2, y1: 43.8, w: 2, at: [-2.15, 2.15], louvre: "paint #8f8a80", deep: 0.7 }, { y0: 22.4, y1: 33.8, w: 2.7, at: [-2.15, 2.15], blind: NICHE, lights: 3, deep: 0.35 }, ...(west ? [{ y0: SOIL, y1: 14, w: 5.4, rise: 4.4, at: [0], blind: NICHE, deep: 0.8, edge: 0.35 }] : [{ y0: 12, y1: 20.4, w: 2.4, at: [-2.15, 2.15], blind: NICHE, deep: 0.3 }])], bands: [[21.4, 21.8, 0.18], [34.8, 35.2, 0.18], [TOP - 0.4, TOP, 0.2]] });
      if (west) { k.pane("paint #4a3a2c", f, -1.5, 1.5, SOIL, 4.2, -0.76); gothic(k, { ...f, at: (u, y, d = 0) => f.at(u, y, d - 0.72) }, { y0: 5, y1: 12.8, u0: -1.7, u1: 1.7, wall: NICHE, trim: TRIM, rows: [{ y0: 5.4, y1: 12.2, w: 2.8, at: [0], lights: 3, deep: 0.02 }] }); }
      k.block(BRICK, f, -0.5, 0.5, 21.8, 30.2, 0, 0.6); k.slab(STONE, f, [[-0.55, 30.2], [0.55, 30.2], [0, 32]], 0, 0.6);
      for (const e of [-1, 1]) buttress(k, BRICK, TRIM, f, e * (l - 0.95), 1.9, [[1.5, 9], [1.15, 21.5], [0.75, 34.8]]);
      // The dial, 5 m across, between two lions that hold the arms of the city.
      k.block(BRICK, f, -2.4, 2.4, TOP, 50.5, -1.6, -0.3); k.hoop(WHITE, f, [0, 50], [[2.65, 0], [2.65, 0.3], [2.2, 0.3], [2.2, 0.1]], 28); k.hoop(WHITE, f, [0, 50], [[0.01, -0.02], [2.65, -0.02]], 28); clock(k, f, 0, 50, 2.1, 0.22); for (let j = 0; j < 4; j++) { const a = (j * PI) / 2, [c, d] = [cos(a), sin(a)]; k.slab(WHITE, f, [[2.55 * c - 0.3 * d, 50 + 2.55 * d + 0.3 * c].map((v) => v), [2.55 * c + 0.3 * d, 50 + 2.55 * d - 0.3 * c], [3.25 * c, 50 + 3.25 * d]].reverse(), 0, 0.22); } k.turned(WHITE, f.at(0, 0, 0.1)[0], -f.at(0, 0, 0.1)[2], [[0.28, 52.5], [0.1, 54], [0.03, 55.2]], 6);
      k.block(WHITE, f, -0.55, 0.55, TOP, 47.5, -0.1, 0.25); for (const e of [-1, 1]) k.slab(RED, f, [[0.65, TOP], [2.4, TOP], [2.3, 46.9], [1.5, 47.1], [1.1, 47.8], [0.65, 47.6]].map(([a, b]) => [a * e, b]).sort(() => 0)[e > 0 ? "slice" : "reverse"](), -0.1, 0.2);
    });
    k.lid(LEAD, box(-X, X, -Y, Y), TOP);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = a * (X - 1.15), y = b * (Y - 1.15), high = a > 0 ? 62 : 60; for (const f of sides(eight(x, y, 1.55))) { const l = f.long / 2; k.pane(BRICK, f, -l, l, 35, 53, 0); k.pane("metal #2b2a28", f, -0.16, 0.16, 47.4, 48.6, 0.03); } spire(k, TRIM, x, y, [[1.6, 46.1], [1.68, 46.3], [1.6, 46.5]]); spire(k, STONE, x, y, [[1.68, 52.9], [1.62, 53.2], [0.12, high - 0.6]]); for (let j = 0; j < 8; j++) for (let q = 0; q < 5; q++) { const h = 54 + q * 1.35, r = 1.62 - (1.5 * (h - 53.2)) / (high - 53.8), c = eight(x, y, r)[j]; s.box(TRIM, c[0], -c[1], 0.22, 0.22, h, h + 0.4); } ball(k, STONE, x, y, high - 0.5, 0.22); s.bar(IRON, [x, high - 0.4, -y], [x, high + 1.7, -y], 0.09); s.bar(IRON, [x, high + 0.9, -y - 0.35], [x, high + 0.9, -y + 0.35], 0.08); }
    // The middle: eight sides of brick, a balcony, and the tall spire of stone with knobs along its edges.
    const MID = eight(0, 0, 3.7); for (const f of sides(MID)) { const l = f.long / 2; k.pane(BRICK, f, -l, l, TOP, 57, 0); k.row(TRIM, f, -l, l, 0.8, 0.3, 56, 57, 0, 0.55); k.block(STONE, f, -l - 0.25, l + 0.25, 57, 57.35, -0.4, 0.75); k.row(STONE, f, -l - 0.2, l + 0.2, 0.5, 0.2, 57.35, 58.3, 0.45, 0.65); k.block(STONE, f, -l - 0.25, l + 0.25, 58.3, 58.5, 0.4, 0.72); } k.lid(STONE, MID, 57.3);
    const TIP = [[2.75, 57.3], [2.5, 60.5], [1.75, 65], [0.95, 69.5], [0.3, 72.4]]; spire(k, STONE, 0, 0, TIP); for (const [i, f] of sides(eight(0, 0, 2.65)).entries()) { if (i % 2) { k.block(STONE, f, -0.55, 0.55, 57.3, 60.6, -0.5, 0.12); k.pane("metal #2b2a28", f, -0.3, 0.3, 58.2, 60, 0.15); k.slab(TRIM, f, [[-0.7, 60.6], [0.7, 60.6], [0, 62.4]], -0.9, 0.15); } } for (let j = 0; j < 8; j++) for (let h = 58.6; h < 72; h += 0.95) { let i = 1; while (i < TIP.length - 1 && TIP[i][1] < h) i++; const [[a, p], [b, q]] = [TIP[i - 1], TIP[i]], c = eight(0, 0, a + ((b - a) * (h - p)) / (q - p) + 0.08)[j]; s.box(TRIM, c[0], -c[1], 0.24, 0.24, h, h + 0.32); }
    k.turned(STONE, 0, 0, [[0.3, 72.2], [0.5, 72.5], [0.45, 72.8], [0.12, 73]], 10); cross(k, 0, 0, 72.9, 75, 1.3);
    // The lean. In the scan the middle of the spire stands 2.0 m west of the tower's foot at 52 m and 2.7 m at 74 m, or 1 m for every 27 m.
    for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 3) p[i] -= max(0, p[i + 1]) / 27;
    // The nave and the choir are as high as each other, under one long roof.
    const nave = [4.2, 68, -6.3, 6.3], N = sides(box(...nave)); ridge(k, ROOF, PALE, nave, 22.4, 31.8, "x", { over: 0.3 }); for (const i of [0, 2]) { const at = (x) => (i ? 36.1 - x : x - 36.1); gothic(k, N[i], { ...o, y0: 12, y1: 22.4, rows: [{ y0: 18.2, y1: 21.6, w: 1.8, lights: 2, at: Array.from({ length: 10 }, (_, j) => at(8.4 + j * 3.6)).concat([48.4, 52, 55.6].map(at)) }, ...(i ? [] : [{ y0: 11.8, y1: 21.4, w: 2.4, lights: 3, at: [at(60.4), at(65)] }])], bands: [[22, 22.5, 0.3, LEAD]] }); for (let x = 6.6; x < 58; x += 3.6) k.block(PALE, N[i], at(x) - 0.3, at(x) + 0.3, 12, 22, 0, 0.45); }
    { const inner = [[68, -6.3], [71.9, -5.3], [74.4, -2.3], [74.4, 2.3], [71.9, 5.3], [68, 6.3]], I = sides(inner); I.forEach((f, i) => { if (i === 5) return; gothic(k, f, { ...o, y0: SOIL, y1: 22.4, rows: [{ y0: 6.2, y1: 21, w: 2.3, at: [0], lights: 3 }], bands: [[4.4, 4.8, 0.15], [22, 22.5, 0.3, LEAD]] }); for (const e of [-1, 1]) buttress(k, PALE, TRIM, f, (e * (f.long - 0.9)) / 2, 0.9, [[1.5, 7], [1, 19]]); }); s.skin(ROOF, [lift(grow(inner, 0.3), 22.4), inner.map(() => [68, 31.8, 0])], { cap: false }); }
    // Low aisles with ridges of their own.
    const aisle = (r, eave, top, { at, sideRows, n, ends = [], hip = [0, 0] }) => { ridge(k, ROOF, PALE, r, eave, top, "x", { at, hip, over: 0.25 }); for (const [i, f] of sides(box(...r)).entries()) { if (i % 2 === 0) { gothic(k, f, { ...o, y0: SOIL, y1: eave, rows: sideRows.includes(i) ? [{ y0: 3.4, y1: eave - 1.4, w: 2.2, n, lights: 3 }] : [], bands: [[2.4, 2.8, 0.14], [eave - 0.4, eave, 0.2]] }); if (sideRows.includes(i)) for (let j = 0; j <= n; j++) buttress(k, PALE, TRIM, f, max(-f.long / 2 + 0.45, min(f.long / 2 - 0.45, -f.long / 2 + (f.long * j) / n)), 0.9, [[1.3, 5], [0.8, eave - 1.8]]); } else { const l = f.long / 2, m = at === undefined ? 0 : (i === 1 ? 1 : -1) * (at - (r[2] + r[3]) / 2); gothic(k, f, { ...o, y0: SOIL, y1: eave, rows: ends.includes(i) ? [{ y0: 2.4, y1: eave - 0.1, w: min(4.6, l), rise: 3, at: [m], lights: 5, deep: 0.5, edge: 0.3 }] : [] }); if (!hip[i === 1 ? 1 : 0]) { k.slab(PALE, f, [[-l, eave], [l, eave], [m, top + 0.4]], -0.4, 0.08); for (const e of [-1, 1]) s.bar(TRIM, f.at(e * l, eave + 0.2, -0.15), f.at(m, top + 0.6, -0.15), 0.5, 0.35); } } } };
    aisle([-5.5, 42, -16.4, -6.4], 11.6, 18.5, { at: -11.6, sideRows: [0], n: 9, ends: [3] }); aisle([42, 57.5, -13.6, -6.4], 11.6, 17, { sideRows: [0], n: 3 });
    { const r = [57.5, 66, -12.4, -6.4]; for (const f of sides(box(...r))) gothic(k, f, { ...o, y0: SOIL, y1: 8.6, rows: f.long > 7 ? [{ y0: 3, y1: 7.2, w: 1.8, n: 2, lights: 2 }] : [], bands: [[8.2, 8.6, 0.2]] }); lean(k, ROOF, PALE, r, 0, 8.6, 11.8); }
    aisle([-7, 35, 6.4, 20.8], 12, 21.5, { at: 13.8, sideRows: [2], n: 7, ends: [3] });
    // The big flat-roofed transept on the north side.
    { const r = [35, 49, 6.4, 33.5], f = sides(box(...r)); f.forEach((g, i) => { gothic(k, g, { ...o, y0: SOIL, y1: 26.6, rows: i === 2 ? [{ y0: 5, y1: 23.6, w: 6.4, rise: 5.2, at: [0], lights: 5, deep: 0.8, edge: 0.4 }] : i === 0 ? [] : [{ y0: i === 1 ? 9 : 9, y1: 23, w: 3.4, rise: 3.2, at: i === 1 ? [3.6, 9.4] : [-9.4, -3.6], lights: 4, deep: 0.6 }], bands: [[3.4, 3.8, 0.16], [25.6, 26, 0.2], [26.3, 27, 0.35, LEAD]] }); if (i) for (const e of [-1, 1]) buttress(k, PALE, TRIM, g, e * (g.long / 2 - 0.8), 1.5, [[2.1, 8], [1.5, 17], [0.9, 24.6]]); }); k.lid(LEAD, box(...r), 26.7); }
    // The choir of the north aisle and the chapel beside it.
    aisle([49, 67, 6.4, 17.8], 13, 21.4, { sideRows: [2], n: 4, hip: [0, 5] }); aisle([49, 59, 17.8, 26], 11, 19.5, { sideRows: [2], n: 2, ends: [1] });
    { const p = [[67, 7.4], [70.4, 9.4], [71.6, 12.1], [70.4, 14.8], [67, 16.8]], f = sides(p); f.forEach((g, i) => { if (i < 4) gothic(k, g, { ...o, y0: SOIL, y1: 13, rows: [{ y0: 3.4, y1: 11.4, w: 1.9, at: [0], lights: 2 }], bands: [[12.6, 13, 0.2]] }); }); s.skin(ROOF, [lift(grow(p, 0.25), 13), p.map(() => [64, 19.6, -12.1])], { cap: false }); }
    { const r = [25, 31, 20.8, 25.7]; for (const f of sides(box(...r))) gothic(k, f, { ...o, y0: SOIL, y1: 7.6, rows: [{ y0: 2.8, y1: 6.4, w: 1.6, at: [0], lights: 2 }], bands: [[7.2, 7.6, 0.2]] }); ridge(k, ROOF, PALE, r, 7.6, 11, "y", { over: 0.2 }); }
    // The chapel at the foot of the tower, by the canal.
    { const p = [[-4.6, -16.4], [-4.8, -23], [-2.9, -25.8], [1.2, -25.8], [3.3, -23], [3.3, -16.4]].reverse().reverse(), g = sides(p); g.forEach((f, i) => { if (i < 5) gothic(k, f, { ...o, y0: SOIL, y1: 5.6, rows: [{ y0: 1.9, y1: 4.6, w: 1.1, n: f.long > 5 ? 2 : 1 }], bands: [[5.2, 5.6, 0.2]] }); }); const top = [[-0.75, -16.4], [-0.75, -21], [-0.75, -21.6], [-0.7, -21.6], [-0.7, -21], [-0.7, -16.4]]; loft(k, ROOF, grow(p, 0.25), 5.6, top, 11); s.bar(IRON, [-0.7, 10.9, 21.4], [-0.7, 12.4, 21.4], 0.09); }
    // The gable over the south side, and the white turret on the ridge.
    { const f = sides(box(39, 45.6, -6.75, 0))[0], g = { ...f }; k.slab(PALE, g, [[-3.3, 17.5], [3.3, 17.5], [3.3, 22.6], [0, 29.2], [-3.3, 22.6]], -0.5, 0.15); gothic(k, { ...g, at: (u, y, d = 0) => g.at(u, y, d + 0.17) }, { y0: 22, y1: 25.6, u0: -1.2, u1: 1.2, wall: PALE, trim: TRIM, rows: [{ y0: 22.2, y1: 25.3, w: 1.3, at: [0], lights: 2, deep: 0.05 }] }); for (const e of [-1, 1]) s.bar(TRIM, g.at(e * 3.3, 22.7, -0.1), g.at(0, 29.5, -0.1), 0.45, 0.4); ridge(k, ROOF, PALE, [39, 45.6, -6.4, 0], 22.6, 28.8, "y"); }
    { const [x, y] = [42.3, 0]; spire(k, WHITE, x, y, [[1, 30.8], [1, 33.2], [1.25, 33.4], [1.25, 33.7]]); for (const [a, b] of eight(x, y, 0.8)) s.bar(WHITE, [a, 33.6, -b], [a, 37, -b], 0.2); spire(k, LEAD, x, y, [[1.15, 36.9], [1.15, 37.2], [0.95, 37.8], [0.4, 38.4], [0.3, 38.9], [0.5, 39.2], [0.1, 40.2]]); cross(k, x, y, 40, 42.4, 0.9); }
    return save(k, "oude-kerk", "Oude Kerk", "w239895200", SPOT.oude, 8.8, "Its plan, roofs and the lean of its tower follow the laser scan AHN4: the spire stands 2.7 m west of the tower's foot at 74 m. The lean is drawn even from the ground up, which is estimated, and so is the shape of the lower tower. The 75 m to the top is what the church gives. Windows, dials, arms and colors are estimated from openly licensed photos.");
  },
  // x points at the Markt and the Nieuwe Kerk. The old tower stands behind the middle of the front.
  async stadhuis() {
    const k = masonry(), { s } = k, STONE = "ashlar #6e6a60", TRIM = "stone #837d6f", PALE = "stone #d9d4c5", OLD = "ashlar #bdb08f", LOW = "brick #7d6e5b", ROOF = "slate #59606b", LEAD = "lead #8d9294", RED = "paint #a3242b", BLUE = "paint #2f4a6b", WHITE = "paint #efece2", SOIL = -0.3;
    const B = [-9.4, 16.2, -14.5, 11.5], b = sides(box(...B)), WALL = 11.6, glass = (f) => (h, d) => { k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1 - 0.02, d); const m = (h.u0 + h.u1) / 2, y = h.y0 + (h.y1 - h.y0) * 0.46; k.block(PALE, f, m - 0.09, m + 0.09, h.y0, h.y1, d, d + 0.16); k.block(PALE, f, h.u0, h.u1, y - 0.09, y + 0.09, d, d + 0.16); };
    b.forEach((f, i) => {
      const l = f.long / 2, front = i === NESW.e, n = i === NESW.w ? 0 : 7, step = f.long / 7, spots = Array.from({ length: n }, (_, j) => -l + step * (j + 0.5)).filter((u, j) => !(front && j === 3)), rows = i === NESW.w ? [] : [1.5, 7].map((y) => ({ y0: y, y1: y + 3.2, w: 1.75, at: spots, fill: glass, frame: 0.16 }));
      facade(k, f, { y0: SOIL, y1: WALL, wall: STONE, trim: PALE, rows, bands: [[0.7, 1, 0.16, TRIM], [5.5, 6, 0.3, TRIM], [WALL - 0.55, WALL, 0.5, TRIM]] });
      if (i === NESW.w) return;
      for (const u of spots) for (const y of [1.5, 7]) { for (const e of [-1, 1]) k.block(RED, f, min(u + e * 0.92, u + e * 1.42), max(u + e * 0.92, u + e * 1.42), y + 0.02, y + 1.42, 0.02, 0.12); k.hoop(front && abs(u) < step * 1.6 && y > 5 ? GOLD : PALE, f, [u, y + 3.35], [[0.85, 0.02], [0.8, 0.2], [0.01, 0.12]], 10, 0, 0.5); }
      for (let j = 0; j <= 7; j++) { const u = max(-l + 0.35, min(l - 0.35, -l + step * j)); for (const [y0, y1] of [[SOIL, 5.5], [6, WALL - 0.55]]) { k.block(TRIM, f, u - 0.34, u + 0.34, y0, y1, 0, 0.32); k.block(TRIM, f, u - 0.42, u + 0.42, y1 - 0.45, y1, 0, 0.42); k.block(TRIM, f, u - 0.42, u + 0.42, y0, y0 + 0.9, 0, 0.42); } k.block(TRIM, f, u - 0.42, u + 0.42, WALL, WALL + 1.2, -0.5, 0.3); if (!front || (j !== 3 && j !== 4)) { const [x, , z] = f.at(u, 0, -0.1); if (front && (j === 2 || j === 5)) k.square(PALE, x, -z, [[0.36, 12.8], [0.36, 13.2], [0.28, 13.3], [0.13, 17]]), ball(k, GOLD, x, -z, 17.2, 0.16); else ball(k, PALE, x, -z, 13.2, 0.36); } }
      for (let j = 0; j < 7; j++) if (!(front && j > 1 && j < 5)) k.row(TRIM, f, -l + step * j + 0.4, -l + step * (j + 1) - 0.4, 0.5, 0.2, WALL, WALL + 0.9, -0.25, 0); k.block(TRIM, f, -l, l, WALL + 0.9, WALL + 1.1, -0.35, 0.08);
    });
    // The roof runs around three sides of a court.
    const R = 17; k.lid(LEAD, box(-9.4, 16.2, -14.5, 11.5), WALL - 0.02);
    { const y0 = -14.1, y1 = 11.1, x0 = -9.2, x1 = 15.8, [a, c, d] = [12, 7.3, -9.7], P = (x, y, h) => [x, h, -y], L = 11.6, H = 11.7; s.quad(ROOF, P(x1, y0, L), P(x1, y1, L), P(a, c, R), P(a, d, R)); s.quad(ROOF, P(x0, y0, L), P(x1, y0, L), P(a, d, R), P(x0, d, R)); s.quad(ROOF, P(x1, y1, L), P(x0, y1, L), P(x0, c, R), P(a, c, R)); const ix = 7.9, iy0 = -5.4, iy1 = 3.4; s.quad(ROOF, P(ix, iy1, H), P(ix, iy0, H), P(a, d, R), P(a, c, R)); s.quad(ROOF, P(ix, iy0, H), P(x0, iy0, H), P(x0, d, R), P(a, d, R)); s.quad(ROOF, P(x0, iy1, H), P(ix, iy1, H), P(a, c, R), P(x0, c, R)); const w = b[NESW.w]; for (const [m, e0, e1] of [[c, 11.3, 3.4], [d, -5.4, -14.3]]) k.slab(LOW, w, [[-1.5 - e0, WALL], [-1.5 - e1, WALL], [-1.5 - m, R + 0.4]], -0.5, 0.05); s.bar(LEAD, P(a, d, R), P(a, c, R), 0.22); s.bar(LEAD, P(x0, c, R), P(a, c, R), 0.22); s.bar(LEAD, P(x0, d, R), P(a, d, R), 0.22); }
    for (const [x, y] of [[0, 7.3], [9.6, 7.3], [-0.3, -9.7], [9.6, -9.7]]) { k.square(STONE, x, y, [[0.75, 16], [0.75, 20.2], [0.95, 20.4], [0.95, 20.8]]); for (const e of [-1, 1]) s.bar(IRON, [x, 20.8, -y - e * 0.7], [x, 22, -y], 0.09); s.bar(IRON, [x, 21.8, -y], [x, 22.9, -y], 0.08); }
    // Dormers with blue and white shutters, in two rows.
    const small = (f, u, y, d) => { k.block(WHITE, f, u - 0.5, u + 0.5, y, y + 1.25, d - 1.6, d); for (const e of [-1, 1]) k.slab(BLUE, f, e > 0 ? [[u + 0.42, y + 0.1], [u + 0.42, y + 1.12], [u + 0.02, y + 0.6]] : [[u - 0.42, y + 1.12], [u - 0.42, y + 0.1], [u - 0.02, y + 0.6]], d, d + 0.03); k.slab(ROOF, f, [[u - 0.72, y + 1.25], [u + 0.72, y + 1.25], [u, y + 2.05]], d - 1.7, d + 0.12); s.bar(IRON, f.at(u, y + 2, d), f.at(u, y + 2.7, d), 0.07); };
    for (const u of [-10.6, -6.9, 6.9, 10.6]) small(b[NESW.e], u, 12.4, -1); for (const u of [-8.6, -5.2, 5.2, 8.6]) small(b[NESW.e], u, 14.1, -2.3); for (const i of [0, 2]) for (const u of [-6.6, -1.2, 4.2]) small(b[i], i ? -u : u, 12.7, -1.2);
    // The middle of the front: Justice in a niche, under the lion of Holland.
    { const f = b[NESW.e], w = 2.9; k.block(STONE, f, -w, w, WALL, 17.9, -2.4, 0.15); for (const u of [-2.6, -0.95, 0.95, 2.6]) { k.block(TRIM, f, u - 0.24, u + 0.24, WALL + 0.9, 16.9, 0.15, 0.42); k.block(TRIM, f, u - 0.32, u + 0.32, 16.5, 16.9, 0.15, 0.5); } k.block(TRIM, f, -w - 0.15, w + 0.15, WALL, WALL + 0.9, 0, 0.5); k.block(TRIM, f, -w - 0.2, w + 0.2, 16.9, 17.9, -0.6, 0.55); k.hoop("stone #a59c86", f, [0, 15.4], [[0.7, 0.17], [0.01, 0.17]], 12, 0, 0.5); for (const u of [-1.78, 1.78]) k.hoop(PALE, f, [u, 15.4], [[0.5, 0.17], [0.01, 0.2]], 10, 0, 0.5);
      const arc = Array.from({ length: 13 }, (_, i) => bow(w, 1.4, 1 - i / 12)).map(([a, c]) => [a, 17.9 + (1.4 * c) / max(1.4, 1.4)]); k.slab(TRIM, f, arc, -0.7, 0.45); const [x, , z] = f.at(0, 0, 0.5); k.square(PALE, x, -z, [[0.3, 12.6], [0.42, 13], [0.42, 13.1]]); figure(k, WHITE, x, -z, 13.1, 2.9); s.bar(GOLD, f.at(-0.55, 14.9, 0.6), f.at(-0.55, 16.4, 0.6), 0.09); s.bar(WHITE, f.at(-0.1, 15.1, 0.55), f.at(-0.55, 15, 0.6), 0.16); s.bar(WHITE, f.at(0.1, 15.1, 0.55), f.at(0.6, 14.6, 0.6), 0.16); for (const u of [0.45, 0.8]) k.hoop(GOLD, f, [u, 14], [[0.14, 0.62], [0.01, 0.62]], 8); s.bar(GOLD, f.at(0.45, 14.1, 0.62), f.at(0.8, 14.1, 0.62), 0.05);
      k.slab(WHITE, f, [[-1.15, 18.4], [1.15, 18.4], [1.3, 20.6], [0.8, 20.9], [-0.8, 20.9], [-1.3, 20.6]], -0.2, 0.5); k.slab(GOLD, f, [[-0.8, 19.1], [0, 18.6], [0.8, 19.1], [0.85, 20.6], [-0.85, 20.6]], 0.5, 0.58); k.slab(RED, f, [[-0.3, 19.1], [0.15, 19], [0.4, 19.5], [0.3, 20.1], [-0.05, 20.4], [-0.4, 20.1], [-0.15, 19.7]], 0.58, 0.63); k.slab(GOLD, f, [[-0.6, 20.9], [0.6, 20.9], [0.75, 21.5], [0, 21.8], [-0.75, 21.5]], -0.1, 0.45); for (const e of [-1, 1]) { const [bx, , bz] = f.at(e * 2.5, 0, 0); k.turned(PALE, bx, -bz, [[0.2, 18.2], [0.42, 18.8], [0.42, 19.1], [0.12, 19.5], [0.05, 19.9]], 10); }
      // The door, its steps, and the balcony door above it.
      k.block(TRIM, f, -1.35, 1.35, SOIL, 5.5, 0, 0.7); k.pane("paint #1f3242", f, -0.62, 0.62, 0.5, 2.9, 0.73); k.hoop("paint #1f3242", f, [0, 2.9], [[0.62, 0.73], [0.01, 0.73]], 12, 0, 0.5); for (const e of [-1, 1]) { const [cx, , cz] = f.at(e * 1.05, 0, 1.15); k.turned(PALE, cx, -cz, [[0.22, 0.4], [0.19, 0.7], [0.16, 3.5], [0.26, 3.8]], 10); } k.block(TRIM, f, -1.45, 1.45, 3.8, 4.3, 0, 1.45); k.hoop(TRIM, f, [0, 4.3], [[1.35, 0.7], [1.35, 1.4], [0.01, 1.4]], 14, 0, 0.5); [[1.9, 0.12], [1.6, 0.3], [1.35, 0.48]].forEach(([d, y]) => k.block(PALE, f, -1.5, 1.5, SOIL, y, 0, d)); k.block(TRIM, f, -1.2, 1.2, 6, 10.4, 0, 0.35); k.pane("paint #1f3242", f, -0.7, 0.7, 6.4, 9.4, 0.38); k.row(WHITE, f, -1.1, 1.1, 0.28, 0.14, 6, 7.1, 0.5, 0.65); k.block(WHITE, f, -1.15, 1.15, 7.1, 7.25, 0.42, 0.7); k.slab(RED, f, [[-0.4, 10.4], [0.4, 10.4], [0.45, 11.3], [-0.45, 11.3]], 0.35, 0.6); k.block(GOLD, f, -0.45, 0.45, 11.3, 11.6, 0.35, 0.62); }
    // The old tower.
    const T = box(-8.9, 1.7, -6.1, 3.1), U = box(-7.7, 1.1, -5.5, 3), t = sides(T), u = sides(U); for (const f of t) { gothic(k, f, { y0: 8, y1: 24.2, wall: LOW, trim: TRIM, edge: 0.12, rows: [{ y0: 14.8, y1: 17.2, w: 1.1, at: [0], deep: 0.4 }], bands: [[20.2, 20.5, 0.12], [23.8, 24.2, 0.25, OLD]] }); for (const v of [-2.8, 0, 2.8]) { k.pane(PALE, f, v - 0.45, v + 0.45, 21.4, 22.6, 0.02); k.pane(GLASS, f, v - 0.33, v + 0.33, 21.5, 22.5, 0.04); } } loft(k, LEAD, grow(T, 0.45), 24.2, grow(U, -0.05), 25.3); k.ledge(OLD, T, [[0, 23.9], [0.45, 24.2]]);
    for (const [i, f] of u.entries()) { gothic(k, f, { y0: 24.6, y1: 33.4, wall: OLD, trim: PALE, rows: [{ y0: 25.8, y1: 32, w: 2.2, at: [-0.5], louvre: BLUE, lights: 2, deep: 0.5 }, { y0: 26.4, y1: 31, w: 1.1, at: [2.5], louvre: BLUE, deep: 0.4 }], bands: [[33, 33.5, 0.3, LEAD]] }); void i; }
    const c = [-3.3, -1.25]; loft(k, ROOF, grow(U, 0.35), 33.4, box(c[0] - 0.12, c[0] + 0.12, c[1] - 0.12, c[1] + 0.12), 41); for (const f of u) { k.block(ROOF, f, -1.3, 1.3, 33.4, 36.1, -1.6, -0.1); k.block(OLD, f, -1.35, 1.35, 33.4, 36.1, -0.12, 0.12); k.slab(ROOF, f, [[-1.45, 36.1], [1.45, 36.1], [0, 38]], -2.6, -0.1); k.slab(PALE, f, [[-1.45, 36.1], [1.45, 36.1], [0, 38.2]], -0.12, 0.2); k.block("paint #20242a", f, -1.2, 1.2, 33.6, 36, 0.12, 0.18); clock(k, f, 0, 34.8, 1, 0.2); const [x, , z] = f.at(0, 0, 0); ball(k, PALE, x, -z, 38.4, 0.2); } for (const [x, y] of U) k.square(PALE, x, y, [[0.22, 33.4], [0.2, 35.6], [0.08, 37]]);
    ball(k, GOLD, ...c, 41.1, 0.32); s.bar(IRON, [c[0], 41.2, -c[1]], [c[0], 43.4, -c[1]], 0.1); s.bar(GOLD, [c[0] - 0.1, 43, -c[1]], [c[0] + 0.8, 43, -c[1]], 0.07, 0.4);
    // The low part behind it, with a round stair.
    { const r = [-12.5, -9.4, -14.3, 11.6], f = sides(box(...r)); for (const i of [0, 2]) facade(k, f[i], { y0: SOIL, y1: 3.4, wall: LOW, trim: TRIM }); facade(k, f[3], { y0: SOIL, y1: 3.4, wall: LOW, trim: PALE, rows: [{ y0: 1, y1: 2.6, w: 1, n: 6 }] }); lean(k, ROOF, LOW, r, NESW.w, 3.4, 6); const q = box(-12, -8.8, -0.6, 4.4); for (const g of sides(q)) k.pane(LOW, g, -g.long / 2, g.long / 2, SOIL, 17, 0); slope(k, ROOF, grow(q, 0.25), [[0, 17], [1.7, 20]]); }
    return save(k, "city-hall", "City Hall", "w209351406", SPOT.stadhuis, 29.8, "Its plan, roofs and the steps of its old tower follow the laser scan AHN4, up to 43.4 m at the vane. The front, with Justice, the lion and the shutters, and all windows, dials and colors are estimated from openly licensed photos. The back is simplified.");
  },
  // y points at the town, and x along the wall to the house over the water.
  async oostpoort() {
    const k = masonry(), { s } = k, BRICK = "brick #96664c", PALE = "stone #c9b48f", ROOF = "slate #5d5f64", TILE = "tile #b8583a", WHITE = "paint #ece8dc", DARK = "metal #2b2a28", SOIL = -1.6;
    const ring = (x, y, r, n = 16) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * PI; return [x + r * cos(a), y + r * sin(a)]; });
    for (const [x, y, r] of [[-5, -1.95, 1.9], [2.4, -2.05, 1.95]]) {
      s.skin(BRICK, [lift(ring(x, y, r + 0.12), SOIL), lift(ring(x, y, r + 0.05), 4), lift(ring(x, y, r), 11.5)], { cap: false }); k.turned(PALE, x, y, [[r, 11.3], [r + 0.16, 11.5], [r + 0.16, 11.7], [r, 11.75]], 16);
      const O = eight(x, y, r + 0.08); sides(O).forEach((f, i) => { const l = f.long / 2; gothic(k, f, { y0: 11.6, y1: 13.7, wall: BRICK, trim: PALE, edge: 0, rows: [{ y0: 12, y1: 13.4, w: 1.1, rise: 0.56, at: [0], blind: "brick #82573f", deep: 0.14 }] }); if (i % 2) { k.block(WHITE, f, -0.32, 0.32, 12.1, 13, -0.14, 0.02); k.pane(GLASS, f, -0.23, 0.23, 12.2, 12.9, 0.04); } for (const u of [-l, l]) k.block(PALE, f, u - 0.1, u + 0.1, 11.7, 13.6, 0, 0.06); });
      for (const [a, h] of [[-1.3, 6.8], [-2.3, 3.2], [-0.4, 9.2]]) { const f = { at: (u, q, d) => [x + (r + 0.05 + d) * cos(a) - u * sin(a), q, -(y + (r + 0.05 + d) * sin(a) + u * cos(a))] }; k.block(DARK, f, -0.12, 0.12, h, h + 0.7, -0.3, 0.02); }
      spire(k, ROOF, x, y, [[r + 0.42, 13.6], [r + 0.05, 14.3], [1.35, 16], [0.85, 18.6], [0.4, 21.2], [0.07, 23]]); s.bar(IRON, [x, 22.8, -y], [x, 24.8, -y], 0.08); ball(k, GOLD, x, y, 23.4, 0.2); s.bar(GOLD, [x - 0.1, 24.5, -y], [x + 0.5, 24.5, -y], 0.05, 0.28);
    }
    s.skin(BRICK, [lift(ring(2.4, 0.6, 1.1, 12), SOIL), lift(ring(2.4, 0.6, 1.1, 12), 11.6)], { cap: false }); s.skin(ROOF, [lift(ring(2.4, 0.6, 1.3, 12), 11.6), lift(ring(2.4, 0.6, 0.5, 12), 13), lift(ring(2.4, 0.6, 0.05, 12), 13.9)]);
    // The gate between the towers, open from side to side.
    const M = box(-4.1, 1.5, -2.8, 0.9), m = sides(M), G = -1.4 + 1.3; for (const i of [0, 2]) { const f = m[i], c = i ? -(G - 0) + 0 : G; k.wall(BRICK, f, -2.8, 2.8, SOIL, 9.1, 0, [hole(c, 2.3, SOIL, 4.5, { arch: true, open: true, deep: 1.85, rise: 1.15 })]); k.hoop(PALE, f, [c, 3.35], [[1.42, 0], [1.42, 0.08], [1.15, 0.08], [1.15, 0]], 12, 0, 0.5); k.block(PALE, f, -2.8, 2.8, 5.2, 5.4, 0, 0.08); }
    for (const i of [1, 3]) k.pane(BRICK, m[i], -1.85, 1.85, SOIL, 9.1, 0); ridge(k, ROOF, BRICK, [-4.1, 1.5, -2.8, 0.9], 9.1, 11.2, "x", { over: 0.2 });
    { const f = m[0]; k.block(WHITE, f, G - 0.5, G + 0.5, 6.9, 8.1, -0.1, 0.05); for (const a of [-1, 1]) for (const c of [0, 1]) k.pane(GLASS, f, G + (a < 0 ? -0.42 : 0.05), G + (a < 0 ? -0.05 : 0.42), 7 + c * 0.55, 7.45 + c * 0.55, 0.07); k.block(PALE, f, G - 0.38, G + 0.38, 5.4, 6.6, 0, 0.06); const [x, , z] = f.at(G, 0, 0.16); figure(k, WHITE, x, -z, 5.45, 1); const g = m[2]; k.block(WHITE, g, -G - 0.45, -G + 0.45, 6.6, 7.9, -0.1, 0.05); k.pane(GLASS, g, -G - 0.35, -G + 0.35, 6.7, 7.8, 0.07); }
    // The low wall toward the town.
    { const p = box(-5.8, -3.6, -0.2, 4.8); for (const f of sides(p)) k.pane(BRICK, f, -f.long / 2, f.long / 2, SOIL, 2.8, 0); k.lid(PALE, p, 2.8); }
    // The house on the wall, and the one over the water.
    const H = [1.4, 3.35, 0.9, 18.2], h = sides(box(...H)); facade(k, h[1], { y0: SOIL, y1: 4.8, wall: BRICK, trim: PALE, rows: [{ y0: 2.4, y1: 3.4, w: 0.6, n: 4, down: 2, frame: 0.1 }] }); facade(k, h[3], { y0: SOIL, y1: 4.8, wall: BRICK, trim: PALE, rows: [{ y0: 1.3, y1: 2.8, w: 1, n: 5, down: 2, frame: 0.1 }] }); ridge(k, TILE, BRICK, H, 4.8, 6.3, "y", { over: 0.15 }); k.pane(BRICK, h[0], -h[0].long / 2, h[0].long / 2, SOIL, 4.8, 0); k.pane(BRICK, h[2], -h[2].long / 2, h[2].long / 2, SOIL, 4.8, 0); k.slab(BRICK, h[2], [[-1.15, 4.6], [1.15, 4.6], [1.15, 5.3], [0.35, 6.5], [0.35, 7.3], [-0.35, 7.3], [-0.35, 6.5], [-1.15, 5.3]], -0.4, 0.05); for (const y of [7.2, 12.6]) k.square(BRICK, 2.4, y, [[0.32, 5.6], [0.32, 7.4], [0.38, 7.45], [0.38, 7.6]]);
    { const W = [[3.3, 16], [9.7, 15.3], [10, 18.1], [2.8, 18.8]], w = sides(W); for (const i of [0, 2]) { const f = w[i], l = f.long / 2, c = i ? 0.1 : -0.1; k.wall(BRICK, f, -l, l, SOIL, 4, 0, [hole(c, 3.6, SOIL, 1.5, { arch: true, open: true, rise: 1.6, deep: 1.4 })]); k.hoop(PALE, f, [c, -0.1], [[2.1, 0], [2.1, 0.08], [1.8, 0.08], [1.8, 0]], 14, 0, 0.5); for (const e of [-1, 1]) { k.block(WHITE, f, c + e * 1.7 - 0.6, c + e * 1.7 + 0.6, 2.15, 3.25, -0.1, 0.04); for (const a of [-1, 1]) k.pane(GLASS, f, c + e * 1.7 + (a < 0 ? -0.5 : 0.06), c + e * 1.7 + (a < 0 ? -0.06 : 0.5), 2.25, 3.15, 0.06); } } for (const i of [1, 3]) { const f = w[i], l = f.long / 2; k.pane(BRICK, f, -l, l, SOIL, 4, 0); k.slab(BRICK, f, [[-l, 4], [l, 4], [l, 4.4], [0.3, 5.9], [0.3, 6.5], [-0.3, 6.5], [-0.3, 5.9], [-l, 4.4]], -0.35, 0.02); } const [a, b, c, d] = grow(W, 0.12), mid = (p, q, y) => [(p[0] + q[0]) / 2, y, -(p[1] + q[1]) / 2], up = (p, y) => [p[0], y, -p[1]], e = mid(d, a, 5.6), g = mid(b, c, 5.6); s.quad(TILE, up(a, 4), up(b, 4), g, e); s.quad(TILE, up(c, 4), up(d, 4), e, g); k.square(BRICK, 6.6, 17, [[0.3, 5.1], [0.3, 6.8], [0.36, 6.9], [0.36, 7]]); }
    const a = (73 * PI) / 180, [lat, lon] = SPOT.oostpoort, end = (x, y) => [lat + (x * sin(a) + y * cos(a)) / 111270, lon + (x * cos(a) - y * sin(a)) / (111320 * cos((lat * PI) / 180))].map((v) => near(v * 1e6) / 1e6);
    return save(k, "oostpoort", "Oostpoort", "w130410494", SPOT.oostpoort, 73, "Its plan and the heights of its towers and roofs follow the laser scan AHN4, up to 24.8 m at the vanes. The arches, windows, statue and colors are estimated from openly licensed photos.", { gates: [{ width: 2.3, height: 3.6, ends: [end(-1.4, -3.9), end(-1.4, 2)] }] });
  },
  // Map axes, from the middle of the scan. The body of the mill stands 5.2 m north of it.
  async roos() {
    const k = masonry(), { s } = k, WALL = "brick #7e6a55", LOW = "brick #8a5a45", TILE = "tile #6b6259", CREAM = "paint #e6d3a3", GREEN = "paint #2c4a3a", WHITE = "paint #ece8dc", DARK = "paint #38332c", THATCH = "slate #57524a", SOIL = -0.3, X = 0.2, Y = 5.2, deg = PI / 180, STAGE = 12;
    const many = (r, n = 16, x = X, y = Y) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * PI; return [x + r * cos(a), y + r * sin(a)]; }), P = ([x, y], h) => [x, h, -y];
    s.skin(LOW, [lift(many(4.4, 24), SOIL), lift(many(3.75, 24), STAGE)], { cap: false }); s.skin(WALL, [lift(many(3.75, 24), STAGE), lift(many(3.3, 24), 16), lift(many(2.85, 24), 20), lift(many(2.65, 24), 22.4)]);
    // The stage, on struts that lean out from the wall.
    { const out = many(7.6), inner = many(3.6); out.forEach((p, i) => { const q = out[(i + 1) % 16], c = inner[(i + 1) % 16], d = inner[i]; s.quad("paint #8b7d63", P(p, STAGE), P(q, STAGE), P(c, STAGE), P(d, STAGE)); s.quad(DARK, P(p, STAGE - 0.3), P(d, STAGE - 0.3), P(c, STAGE - 0.3), P(q, STAGE - 0.3)); s.bar(DARK, P(many(4)[i], 7.6), P(many(7.2)[i], STAGE - 0.3), 0.2); s.bar(DARK, P(inner[i], STAGE - 0.4), P(p, STAGE - 0.4), 0.2); }); for (const f of sides(out)) { const l = f.long / 2; k.block(CREAM, f, -l, l, STAGE - 0.35, STAGE + 0.05, -0.12, 0.05); for (const y of [0.45, 0.95]) k.block(CREAM, f, -l, l, STAGE + y, STAGE + y + 0.12, -0.12, -0.02); k.row(CREAM, f, -l, l, 1.5, 0.12, STAGE, STAGE + 1.07, -0.14, 0); } }
    const spot = (a, y, r) => ({ at: (u, q, d) => [X + (r + d) * cos(a) - u * sin(a), q, -(Y + (r + d) * sin(a) + u * cos(a))] }); for (const [a, y, r] of [[190, 14.6, 3.45], [215, 18, 3.05], [20, 15, 3.4], [100, 17.6, 3.1], [300, 14.4, 3.47], [280, 19.4, 2.9]]) { const f = spot(a * deg, y, r); k.block(WHITE, f, -0.42, 0.42, y, y + 1.2, -0.4, 0.1); k.pane(GLASS, f, -0.3, 0.3, y + 0.12, y + 1.08, 0.12); } for (const a of [180, 270, 0]) { const f = spot(a * deg, STAGE, 3.7); k.block(GREEN, f, -0.6, 0.6, STAGE, STAGE + 2.1, -0.5, 0.02); }
    // The cap turns with the wind. Here it faces as it did in the scan, a little south of west.
    const HEAD = 191.5 * deg, c = cos(HEAD), d = sin(HEAD), Q = (a, b, y) => [X + a * c - b * d, y, -(Y + a * d + b * c)];
    k.turned(DARK, X, Y, [[2.6, 22.2], [2.95, 22.3], [2.95, 22.7], [2.7, 22.8]], 24); const cap = (a) => { const t = (a + 2.9) / 6; return { half: 2.9 - 1.1 * abs(t - 0.45) ** 2 * 4, top: 25.2 + 1.7 * sin(PI * min(1, t * 0.95)) + t * 0.5 }; }, ribs = Array.from({ length: 9 }, (_, i) => { const a = -2.9 + (i * 6) / 8, { half, top } = cap(a); return Array.from({ length: 9 }, (_, j) => { const q = (j / 8) * PI; return Q(a, half * cos(q), 22.6 + (top - 22.6) * max(0, sin(q)) ** 0.8); }); });
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) s.quad(THATCH, ribs[i][j], ribs[i][j + 1], ribs[i + 1][j + 1], ribs[i + 1][j]); for (const [r, front] of [[ribs[8], true], [ribs[0], false]]) for (let j = 0; j < 7; j++) s.tri(front ? GREEN : THATCH, ...(front ? [r[0], r[j + 1], r[j + 2]] : [r[0], r[j + 2], r[j + 1]]).map((p) => p)); s.bar(WHITE, Q(3.15, -1.9, 22.9), Q(3.15, 1.9, 22.9), 0.4);
    // The sails, on a shaft that tips up a little.
    const HUB = 24.9, FRONT = 4.1, R = SAIL / 2; s.bar("metal #2e3230", Q(1.5, 0, HUB - 0.3), Q(FRONT + 0.6, 0, HUB + 0.05), 0.62); s.bar(RED(), Q(FRONT + 0.55, 0, HUB), Q(FRONT + 0.75, 0, HUB), 0.3);
    for (let i = 0; i < 4; i++) { const a = (i * 90 + 45) * deg, e = [cos(a), sin(a)], n = [sin(a), -cos(a)], at = (r, q, dx = 0) => Q(FRONT + dx + (i % 2) * 0.3, e[0] * r + n[0] * q, HUB + e[1] * r + n[1] * q); s.bar(CREAM, at(0, 0), at(R, 0), 0.36, 0.3); s.bar(GREEN, at(2.2, -0.24, 0.05), at(R - 0.1, -0.24, 0.05), 0.12, 0.32); for (const q of [0.7, 1.25, 1.8]) s.bar("paint #a79c88", at(2.4, q, 0.1), at(R - 0.05, q, 0.03), 0.07); for (let r = 2.4; r < R; r += 0.45) s.bar("paint #a79c88", at(r, 0.1, 0.05), at(r, 1.84, 0.1), 0.06); }
    // The tail that turns the cap, down to the stage.
    s.bar(CREAM, Q(-0.4, -5, 23), Q(-0.4, 5, 23), 0.34); s.bar(CREAM, Q(-2.4, 0, 24), Q(-6.6, 0, STAGE + 0.6), 0.32); for (const e of [-1, 1]) { s.bar(CREAM, Q(-0.4, e * 4.8, 23), Q(-6.4, e * 0.3, STAGE + 1.2), 0.24); s.bar(CREAM, Q(-1.8, e * 2.4, 22.9), Q(-6.5, e * 0.2, STAGE + 1.8), 0.2); }
    // The brick house around its foot, with a wing to each side.
    const house = [[-3.7, -3], [1.1, -5.7], [3.7, 1.2], [5.8, 4.7], [3.3, 8.8], [-1.3, 8.8], [-7.7, 4.9], [-7.5, 2.7], [-6.5, -0.7]], EAVE = 5.7, sash2 = (f) => ({ y0: 0.9, y1: 2.6, w: 1.1, n: max(1, near(f.long / 2.6)), down: 2, frame: 0.14 }); for (const f of sides(house)) facade(k, f, { y0: SOIL, y1: EAVE, wall: LOW, trim: WHITE, rows: f.long > 2 ? [sash2(f), { ...sash2(f), y0: 3.7, y1: 5.1 }] : [], bands: [[EAVE - 0.2, EAVE, 0.25, WHITE]] });
    s.skin(TILE, [lift(grow(house, 0.25), EAVE), house.map(([x, y]) => { const l = hypot(x - X, y - Y), q = [X + ((x - X) * 4) / l, Y + ((y - Y) * 4) / l]; return P(q, min(9, EAVE + 0.2 + max(0.3, l - 4) * 0.75)); })], { cap: false });
    for (const [plan, top] of [[[[-8.1, 4.8], [-1.3, 8.8], [-4.1, 13.6], [-10.9, 9.6]], 8.7], [[[5.2, -12.6], [9.8, -10], [3.7, 1.2], [-0.9, -2.1]], 8.2]]) { const f = sides(plan), long = f[0].long > f[1].long ? 0 : 1, [a, b, e, g] = long ? [plan[1], plan[2], plan[3], plan[0]] : plan, mid = (p, q, y) => P([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], y), m0 = mid(g, a, top), m1 = mid(b, e, top); for (const h of f) facade(k, h, { y0: SOIL, y1: 4.9, wall: LOW, trim: WHITE, rows: [{ ...sash2(h), y1: 2.8 }], bands: [[4.7, 4.9, 0.2, WHITE]] }); s.quad(TILE, P(a, 4.9), P(b, 4.9), m1, m0); s.quad(TILE, P(e, 4.9), P(g, 4.9), m0, m1); s.tri(LOW, P(b, 4.9), P(e, 4.9), m1); s.tri(LOW, P(g, 4.9), P(a, 4.9), m0); }
    return save(k, "de-roos", "Molen de Roos", "w148452864", SPOT.roos, 0, "The body, the stage, the cap and the roofs of the house follow the laser scan AHN4. The sails face as they did in the scan, though the real ones turn with the wind. Their length, the struts, windows and colors are estimated from the scan and openly licensed photos.");
  },
};

fs.mkdirSync(folder, { recursive: true });
for (const [name, make] of Object.entries(draw)) if (!only || only === name) await make();
