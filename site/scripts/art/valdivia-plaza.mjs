// The Plaza de la República in Valdivia, in code: its paving, planters, benches, lamps, bins, fountains and busts, and the bandstand in the middle.
// node site/scripts/art/valdivia-plaza.mjs places/cl/valdivia
// Everything stands where OpenStreetMap maps it (valdivia-plaza.json). Shapes and colors come from openly licensed photos, listed in places/cl/valdivia/SOURCES.md, and sizes are estimated from them.
// The paving follows the map's ground, so run this again when that changes. The trees are the map's own, and only the lindens without a height get one here.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear, sheetOf, soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { surfaceOf } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { checkModel, lowestOf, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { mix, shape } from "./tools.mjs";

const folder = process.argv[2]?.replace(/\/$/, ""), SOURCE = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/valdivia-plaza.mjs";
if (!folder) throw new Error("Usage: node site/scripts/art/valdivia-plaza.mjs places/cl/valdivia");
const { PI, cos, sin, hypot, atan2, floor, ceil, min, max, abs, round } = Math, rad = (d) => (d * PI) / 180;
const json = (f) => JSON.parse(readFileSync(`${folder}/${f}`, "utf8")), D = JSON.parse(readFileSync(new URL("valdivia-plaza.json", import.meta.url), "utf8"));
const place = json("place.json"), { hills, roads } = json("scene.json"), p = project(place.center);
/** A spot on the map in meters east and north of its center. */
const spot = ([lat, lon]) => p.to({ lat, lon }).map((v) => v / 2);
let seed = 7;
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// The ground as the viewer draws it: two triangles in every cell.
const { half, across } = hills, up = new Float32Array(hills.steps.length), cell = (2 * half) / (across - 1), smooth = groundFrom(hills);
hills.steps.reduce((s, v, i) => { up[i] = (s + v) / 10; return s + v; }, 0);
function ground(x, y) {
  const c = (x + half) / cell, r = (half - y) / cell, i = floor(c), j = floor(r), u = c - i, v = r - j, k = j * across + i, [a, b, d, e] = [up[k], up[k + 1], up[k + across], up[k + across + 1]];
  return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
}

// ---------------------------------------------------------------- flat shapes
/** The part of a flat shape where `f` is above zero. */
const cut = (ring, f) => { const out = []; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], s = f(a), t = f(b); if (s >= 0) out.push(a); if (s >= 0 !== t >= 0) out.push(a.map((v, k) => v + ((b[k] - v) * s) / (s - t))); }); return out; };
const area = (r) => r.reduce((n, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return n + x * b - a * y; }, 0) / 2;
const left = (r) => (area(r) < 0 ? r.toReversed() : r);
const within = ([x, y], r) => r.reduce((is, [a, b], i) => { const [c, d] = r[(i + 1) % r.length]; return b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b) ? !is : is; }, false);
/** The nearest point on an outline: how far, and the direction out of it. */
function edge([x, y], ring) {
  let best = { far: Infinity };
  ring.forEach(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length], l = hypot(c - a, d - b), t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / (l * l || 1))), q = [a + (c - a) * t, b + (d - b) * t], far = hypot(x - q[0], y - q[1]); if (far < best.far) best = { far, at: q, out: [(d - b) / l, -(c - a) / l] }; });
  return best;
}
/** A ring moved inward, for the top of a low wall. */
const inset = (ring, by) => ring.map((q, i) => { const a = ring.at(i - 1), b = ring[(i + 1) % ring.length], n = [[a, q], [q, b]].map(([s, t]) => { const l = hypot(t[0] - s[0], t[1] - s[1]); return [-(t[1] - s[1]) / l, (t[0] - s[0]) / l]; }), m = [n[0][0] + n[1][0], n[0][1] + n[1][1]], k = by / max(0.35, 1 + n[0][0] * n[1][0] + n[0][1] * n[1][1]); return [q[0] + m[0] * k, q[1] + m[1] * k]; });
const triangles = (ring, holes = []) => { const all = [ring, ...holes].flat(); return ShapeUtils.triangulateShape(ring.map((q) => new Vector2(...q)), holes.map((h) => h.map((q) => new Vector2(...q)))).map((t) => left(t.map((i) => all[i]))); };
/** Cuts a flat shape along a grid. `to` gives a point in cells of the grid. */
function squares(pieces, to) {
  return pieces.flatMap((piece) => { const q = piece.map(to), [i0, j0] = [0, 1].map((k) => floor(min(...q.map((v) => v[k])) + 1e-6)), [i1, j1] = [0, 1].map((k) => floor(max(...q.map((v) => v[k])) - 1e-6)), out = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { let r = piece; for (const f of [(v) => to(v)[0] - i, (v) => i + 1 - to(v)[0], (v) => to(v)[1] - j, (v) => j + 1 - to(v)[1]]) if (r.length) r = cut(r, f); if (r.length > 2) out.push(r); }
    return out; });
}
/** Pieces that lie on the ground's own triangles, so they bend where it does. */
const onGround = (pieces) => squares(pieces, ([x, y]) => [(x + half) / cell, (half - y) / cell]).flatMap((r) => { const u = ([x, y]) => { const c = (x + half) / cell, d = (half - y) / cell; return c - floor(c + 1e-9) + d - floor(d + 1e-9); }, mid = r.reduce((s, q) => [s[0] + q[0] / r.length, s[1] + q[1] / r.length], [0, 0]), i = floor((mid[0] + half) / cell), j = floor((half - mid[1]) / cell), f = ([x, y]) => 1 - ((x + half) / cell - i) - ((half - y) / cell - j); void u; return [cut(r, f), cut(r, (q) => -f(q))].filter((k) => k.length > 2 && area(k) > 1e-5); });

// ---------------------------------------------------------------- drawing
/** A model on its own spot. Everything is drawn in meters from the map's center, as east, up from the spot's ground, and south. */
function model(at, rise = () => 0) {
  const [hx, hy] = spot(at), foot = round(10 * smooth([hx * 2, hy * 2])) / 10, s = shape(), pictured = [], soft = [], low = (x, y) => ground(x, y) - foot + rise(x, y);
  // Where the paving rises, it is cut fine enough to follow.
  const fine = (r) => { const on = r.some(([x, y]) => rise(x, y) > 0) || rise(...r.reduce((n, q) => [n[0] + q[0] / r.length, n[1] + q[1] / r.length], [0, 0])) > 0; return on ? squares([r], (q) => q) : [r]; };
  const m = {
    at, s, low,
    /** Lays a flat shape over the ground. With `uv` it shows a picture. */
    lay(name, pieces, lift, uv) { for (const r of onGround(uv ? squares(pieces, (q) => uv(q).map((v) => v / 8)) : pieces).flatMap(fine)) for (let i = 1; i + 1 < r.length; i++) { const t = [r[0], r[i], r[i + 1]]; if (area(t) < 1e-5) continue; const q = t.map(([x, y]) => [x, low(x, y) + lift, -y]); if (uv) pictured.push({ picture: name, q, uv: t.map(uv) }); else s.tri(name, ...q); } },
    /** A line of paving, `wide` meters across. */
    strip(name, a, b, wide, lift) { const l = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * wide / 2, ((b[0] - a[0]) / l) * wide / 2]; m.lay(name, [left([[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]])], lift); },
    /** Something turned on a lathe, given as [radius, height] steps. */
    turned(name, [x, y], steps, n = 8, base = low(x, y), turn = 0) { s.skin(name, steps.map(([r, u]) => Array.from({ length: n }, (_, i) => { const a = ((i + turn) / n) * 2 * PI; return [x + r * cos(a), base + u, -(y + r * sin(a))]; }))); },
    /** A leafy lump, lit softly. */
    lump(name, [x, y], r, h, base) {
      const n = 9, rows = 4, k = Array.from({ length: rows * n + 1 }, () => 0.8 + chance() * 0.35), pt = (j, i) => { const a = (i / n) * 2 * PI + j * 0.35, b = (j / rows) * (PI / 2), w = k[j === rows ? 0 : j * n + (i % n)]; return { p: [x + r * w * cos(b) * cos(a), base + h * w * sin(b), -(y + r * w * cos(b) * sin(a))], n: [cos(b) * cos(a), sin(b) + 0.15, -cos(b) * sin(a)] }; };
      for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [pt(j, i), pt(j, i + 1), pt(j + 1, i + 1), pt(j + 1, i)]; soft.push([name, a, b, c]); if (j + 1 < rows) soft.push([name, a, c, d]); }
    },
    soup() {
      const out = soup(), push = (three, normals, uv, color, kind, picture = 0, flat = 0) => { three.forEach((q, i) => { out.position.push(q[0] - hx, q[1], q[2] + hy); out.normal.push(...normals[i]); out.uv.push(...(uv ? uv[i] : [0, 0])); out.color.push(color); }); out.kind.push(kind); out.under.push(kind < 10 ? kind : 1); out.picture.push(picture); out.flat.push(flat); };
      const own = ([a, b, c]) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...n); return l > 1e-9 ? n.map((v) => v / l) : null; }, read = (name) => { const [what, hex] = name.split(" "); return [parseInt(hex.slice(1), 16), surfaceOf({ name: what })]; };
      for (const [name, list] of s.sets) { const look = read(name); for (let i = 0; i < list.length; i += 9) { const t = [0, 3, 6].map((j) => list.slice(i + j, i + j + 3)), n = own(t); if (n) push(t, [n, n, n], null, ...look); } }
      for (const { picture, q, uv } of pictured) { const n = own(q), b = [0, 1].map((j) => floor(min(...uv.map((e) => e[j])) + 1e-3)); if (n) push(q, [n, n, n], uv.map((e) => e.map((v, j) => max(0, v - b[j]))), 0xffffff, 11, picture.index, picture.mean); }
      for (const [name, ...t] of soft) push(t.map((v) => v.p), t.map((v) => { const l = hypot(...v.n); return v.n.map((c) => c / l); }), null, ...read(name));
      return out;
    },
  };
  return m;
}

// ---------------------------------------------------------------- the plaza
const PALE = "stone #b9b1a2", RED = "stone #5e4743", WALL = "stone #a39a8a", CREAM = "paint #d8c9a8", SOIL = "plant #5c4a3a", GRASS = "plant #64793f", IRON = "metal #262a2b", POLE = "metal #4a5157", SLAT = "paint #a8432f", GREEN = "paint #1f6b48", GRANITE = "stone #98968f", PATINA = "paint #97a98f";
const LEAVES = ["plant #3f5c31", "plant #4b6a35", "plant #567541", "plant #3a5a3c", "plant #6d8447"], BLOOMS = ["plant #dd7f22", "plant #e3a22a", "plant #cf5a24"];
const outline = left(D.outline.map(spot)), lawns = D.lawns.map((r) => left(r.map(spot))), beds = D.beds.map((r) => left(r.map(spot))), raised = [...lawns, ...beds], trees = D.trees.map(([a, b, genus]) => [...spot([a, b]), genus]);
// The plaza's long side leans 11 degrees east of north, and so do the slabs.
const LEAN = rad(11), long = [sin(LEAN), cos(LEAN)], wide = [cos(LEAN), -sin(LEAN)], CORE = spot([-39.814188, -73.24583]);

/** Four by four meters of slabs, each half a meter deep and up to a meter long, in slightly different shades. */
async function slabs() {
  const size = 512, one = size / 8, tones = ["#b9b1a1", "#b2a999", "#c0b8a8", "#aba292", "#b6ad9f", "#bdb4a2"], parts = [];
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8;) { const n = i < 7 && chance() < 0.45 ? 2 : 1; parts.push(`<rect x="${i * one + 1}" y="${j * one + 1}" width="${n * one - 2}" height="${one - 2}" fill="${tones[floor(chance() * tones.length)]}"/>`); i += n; }
  const data = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%" fill="#8b8376"/>${parts.join("")}</svg>`)).png().toBuffer();
  return { data, w: size, h: size, index: 0, mean: 0xb5ac9d };
}

function planter(m, ring, { high, face, top, inner, fill }) {
  const inside = inset(ring, inner), lift = ([x, y], u) => [x, m.low(x, y) + u, -y];
  ring.forEach((a, i) => { const j = (i + 1) % ring.length, b = ring[j], [c, d] = [inside[i], inside[j]]; m.s.quad(face, lift(a, -0.3), lift(b, -0.3), lift(b, high), lift(a, high)); m.s.quad(top, lift(a, high), lift(b, high), lift(d, high), lift(c, high)); m.s.quad(face, lift(c, high), lift(d, high), lift(d, high - 0.15), lift(c, high - 0.15)); });
  m.lay(fill, triangles(inside), high - 0.1);
}

/** A bench with iron ends and red slats, 1.9 m long. `[ox, oy]` is the way it looks. */
function bench(m, [x, y], [ox, oy]) {
  const base = m.low(x, y) + 0.03, q = (l, f, u) => [x - oy * l + ox * f, base + u, -(y + ox * l + oy * f)], { s } = m;
  for (const f of [0.18, 0.06, -0.06, -0.18]) s.bar(SLAT, q(-0.95, f, 0.44), q(0.95, f, 0.44), 0.095, 0.035);
  for (const [f, u] of [[-0.27, 0.56], [-0.31, 0.68], [-0.35, 0.8]]) s.bar(SLAT, q(-0.95, f, u), q(0.95, f, u), 0.035, 0.095);
  for (const l of [-0.8, 0.8]) for (const [a, b] of [[[0.24, 0], [0.18, 0.41]], [[-0.36, 0], [-0.22, 0.41]], [[-0.24, 0.41], [0.26, 0.41]], [[-0.24, 0.41], [-0.38, 0.88]], [[-0.3, 0.66], [0.22, 0.66]], [[0.22, 0.66], [0.2, 0.41]]]) s.bar(IRON, q(l, ...a), q(l, ...b), 0.045);
}

function lamp(m, at) {
  m.turned(POLE, at, [[0.16, -0.1], [0.16, 0.1], [0.07, 0.14], [0.06, 1.2], [0.05, 4.1], [0.09, 4.14]]);
  m.turned("lamp #f4e3bd", at, [[0.09, 4.14], [0.27, 4.46]]); m.turned(POLE, at, [[0.3, 4.46], [0.3, 4.5], [0.06, 4.58]]);
}

function bust(m, at, look) {
  const [x, y] = at, base = m.low(x, y), turn = atan2(look[1], look[0]), square = (steps, name) => m.turned(name, at, steps.map(([r, u]) => [r * Math.SQRT2, u]), 4, base, (turn / (2 * PI)) * 4 + 0.5);
  square([[0.42, -0.1], [0.42, 0.28], [0.36, 0.34], [0.36, 0.6], [0.33, 0.64], [0.29, 2.5], [0.24, 2.58]], GRANITE);
  // Only a head and shoulders, not a portrait.
  const part = (steps) => m.s.skin(PATINA, steps.map(([u, w, d, f = 0]) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * PI, l = w * cos(a), k = d * sin(a) + f; return [x + look[0] * k + look[1] * l, base + u, -(y + look[1] * k - look[0] * l)]; })));
  part([[2.56, 0.14, 0.12], [2.66, 0.2, 0.15], [2.86, 0.33, 0.19], [2.98, 0.3, 0.17], [3.05, 0.13, 0.11], [3.12, 0.09, 0.09]]);
  part([[3.08, 0.07, 0.08, 0.01], [3.16, 0.1, 0.12, 0.02], [3.28, 0.115, 0.14, 0.015], [3.38, 0.095, 0.115], [3.44, 0.03, 0.04]]);
}

/** People who roam see a sidewalk along every street, 19 cm above the map's ground, and it reaches into the plaza. The paving rises over it there, and slopes back down. */
const nearby = roads.filter(([w]) => w >= 5).flatMap(([w, ...q]) => { const out = []; for (let i = 0; i + 3 < q.length; i += 2) { const [a, b, c, d] = q.slice(i, i + 4).map((v) => v / 2); if (min(hypot(a - CORE[0], b - CORE[1]), hypot(c - CORE[0], d - CORE[1])) < 250) out.push([a, b, c, d, w / 2 + (w >= 9 ? 7 : 4)]); } return out; });
function over(x, y) {
  let up = 0;
  for (const [a, b, c, d, reach] of nearby) { const l = hypot(c - a, d - b) || 1, t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / (l * l))), far = hypot(x - a - (c - a) * t, y - b - (d - b) * t) - reach; up = max(up, min(1, (3 - far) / 2)); }
  return 0.17 * up;
}
async function plaza() {
  const m = model([-39.81419, -73.24589], over), pave = await slabs(), [hx, hy] = CORE, uv = ([x, y]) => [((x - hx) * wide[0] + (y - hy) * wide[1]) / 4, ((x - hx) * long[0] + (y - hy) * long[1]) / 4];
  m.lay(pave, triangles(outline, raised.filter((r) => r.every((q) => within(q, outline) && edge(q, outline).far > 0.05)).map((r) => r.toReversed())), 0.05, uv);
  // Red pavers: along the curb, around the bandstand, from it to the busts and out to the paths, and a square around each bust.
  const rim = inset(outline, 0.45); outline.forEach((a, i) => { const j = (i + 1) % outline.length; m.lay(RED, [left([a, outline[j], rim[j], rim[i]])], 0.07); });
  outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length], n = ceil(hypot(b[0] - a[0], b[1] - a[1])), at = (k, u) => { const [x, y] = a.map((v, j) => mix(v, b[j], k / n)); return [x, m.low(x, y) - (u ? 0 : 0.35) + 0.07, -y]; }; for (let k = 0; k < n; k++) m.s.quad(PALE, at(k, 0), at(k + 1, 0), at(k + 1, 1), at(k, 1)); });
  const N = 48, on = (r, i) => [CORE[0] + r * cos((i / N) * 2 * PI), CORE[1] + r * sin((i / N) * 2 * PI)];
  for (let i = 0; i < N; i++) m.lay(RED, [left([on(7.3, i), on(7.9, i), on(7.9, i + 1), on(7.3, i + 1)])], 0.07);
  const busts = D.busts.map(spot), toward = (a, b, d) => { const l = hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + ((b[0] - a[0]) / l) * d, a[1] + ((b[1] - a[1]) / l) * d]; };
  for (const b of busts) {
    const side = Math.sign((b[0] - CORE[0]) * long[0] + (b[1] - CORE[1]) * long[1]), far = 1.35, d = [0, 1, 2, 3].map((k) => [b[0] + long[0] * far * cos((k * PI) / 2) + wide[0] * far * sin((k * PI) / 2), b[1] + long[1] * far * cos((k * PI) / 2) + wide[1] * far * sin((k * PI) / 2)]);
    d.forEach((a, k) => m.strip(RED, a, d[(k + 1) % 4], 0.55, 0.07));
    const start = d[side > 0 ? 2 : 0], end = toward(CORE, start, 7.9); m.strip(RED, start, end, 0.6, 0.072);
    bust(m, b, [-side * long[0], -side * long[1]]);
  }
  for (const a of [[-39.814242, -73.246119], [-39.814113, -73.246086], [-39.814203, -73.245675]].map(spot)) m.strip(RED, toward(CORE, a, 7.9), a, 0.6, 0.074);

  for (const r of lawns) planter(m, r, { high: 0.45, face: WALL, top: "stone #b0a797", inner: 0.32, fill: GRASS });
  for (const r of beds) planter(m, r, { high: 0.55, face: CREAM, top: "paint #e2d6b9", inner: 0.28, fill: SOIL });
  // Shrubs fill the planters. Where each one stands is a guess, and the small native trees among them are the map's own.
  const fill = (ring, high, each, plant) => { const [xs, ys] = [0, 1].map((k) => ring.map((q) => q[k])), [x0, x1, y0, y1] = [min(...xs), max(...xs), min(...ys), max(...ys)]; for (let k = round(((x1 - x0) * (y1 - y0)) / each); k > 0; k--) { const q = [mix(x0, x1, chance()), mix(y0, y1, chance())]; if (within(q, ring)) plant(q, edge(q, ring).far, m.low(...q) + high - 0.12); } };
  for (const r of lawns) {
    fill(r, 0.45, 1.5, (q, far, base) => { const size = 0.4 + chance() * 0.5; if (far < size * 0.9 + 0.25 || trees.some(([x, y]) => hypot(x - q[0], y - q[1]) < 0.55)) return; m.lump(LEAVES[floor(chance() * LEAVES.length)], q, size, size * (0.75 + chance() * 0.5), base); });
    // Clumps of long leaves.
    fill(r, 0.45, 5, (q, far, base) => { if (far < 0.8) return; for (let k = 0; k < 14; k++) { const a = chance() * 2 * PI, l = 0.35 + chance() * 0.3, h = 0.45 + chance() * 0.35, w = 0.02, n = [-sin(a) * w, cos(a) * w], v = (r, u, k) => [q[0] + cos(a) * r + n[0] * k, base + u, -(q[1] + sin(a) * r + n[1] * k)]; for (const f of [1, -1]) { m.s.quad("plant #6f8a4a", v(0, 0, -f), v(0, 0, f), v(l * 0.5, h, f), v(l * 0.5, h, -f)); m.s.tri("plant #6f8a4a", v(l * 0.5, h, -f), v(l * 0.5, h, f), v(l, h * 0.7, 0)); } } });
  }
  for (const r of beds) { fill(r, 0.55, 0.16, (q, far, base) => { if (far < 0.35) return; m.lump(chance() < 0.4 ? LEAVES[1] : BLOOMS[floor(chance() * 3)], q, 0.13 + chance() * 0.08, 0.2 + chance() * 0.08, base); }); fill(r, 0.55, 9, (q, far, base) => { if (far > 0.7) m.lump("plant #4f7a35", q, 0.75, 0.6, base); }); }

  // A linden that stands in the paving has a square of bare soil around it.
  for (const [x, y] of trees) if (within([x, y], outline) && !raised.some((r) => within([x, y], r) || edge([x, y], r).far < 0.9)) {
    const c = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => [x + wide[0] * a + long[0] * b, y + wide[1] * a + long[1] * b]), [o, i] = [c(0.95), c(0.82)];
    o.forEach((a, k) => m.lay("stone #7f776a", [left([a, o[(k + 1) % 4], i[(k + 1) % 4], i[k]])], 0.09)); m.lay(SOIL, [i], 0.08);
  }

  // The benches stand with their backs to the planters, and look at the paths. Where the map says which way one looks, it does.
  const angles = [];
  for (const [a, b, says] of D.benches) {
    const q = spot([a, b]), ring = raised.reduce((r, n) => (edge(q, n).far < edge(q, r).far ? n : r)), e = edge(q, ring), look = says === undefined ? e.out : [sin(rad(says)), cos(rad(says))];
    if (says !== undefined) angles.push(round((Math.acos(max(-1, min(1, look[0] * e.out[0] + look[1] * e.out[1]))) * 180) / PI));
    const off = within(q, ring) ? -e.far : e.far, by = off < 0.5 && e.far < 3 ? 0.5 - off : 0;
    bench(m, [q[0] + e.out[0] * by, q[1] + e.out[1] * by], look);
  }
  console.log(`Benches that say which way they look differ from the planters' edge by ${angles.join(", ")} degrees.`);

  const clear = (at, room) => { const q = spot(at); for (const r of raised) { const e = edge(q, r), off = within(q, r) ? -e.far : e.far; if (off < room) return [q[0] + e.out[0] * (room - off), q[1] + e.out[1] * (room - off)]; } return q; };
  for (const at of D.lamps) lamp(m, clear(at, 0.2));
  for (const at of D.bins.filter((b) => within(spot(b), outline))) { const q = clear(at, 0.35), box = (name, h, u0, u1) => m.turned(name, q, [[h * Math.SQRT2, u0], [h * Math.SQRT2, u1]], 4, undefined, 0.5 + (LEAN / (2 * PI)) * -4); box(GREEN, 0.2, 0.25, 0.85); for (const i of [-1, 1]) for (const j of [-1, 1]) m.turned(GREEN, [q[0] + i * 0.25, q[1] + j * 0.25], [[0.03, 0], [0.03, 1.15]], 4); box(GREEN, 0.3, 1.1, 1.16); }
  // The drinking fountains are short fluted columns.
  for (const at of D.taps) m.turned(IRON, clear(at, 0.3), [[0.2, 0], [0.2, 0.12], [0.13, 0.18], [0.12, 0.8], [0.19, 0.88], [0.19, 0.95], [0.12, 0.93]], 12);
  // No open photo shows the two small fountains, so each is a plain low basin.
  for (const at of D.fountains) { const q = spot(at); m.turned(WALL, q, [[1.5, -0.1], [1.5, 0.45], [1.25, 0.45], [1.25, 0.3], [0.2, 0.3], [0.2, 0.3]], 24); m.turned("glass #4d7078", q, [[1.25, 0.34], [1.24, 0.35]], 24); m.turned(WALL, q, [[0.22, 0.3], [0.14, 0.5], [0.14, 0.8], [0.4, 0.95], [0.4, 1], [0.05, 0.97]], 16); }

  // From far away: the paving, the planters and nothing small.
  const light = model(m.at); light.lay(PALE, triangles(outline, []), 0.05);
  for (const [list, high, face, top] of [[lawns, 0.45, WALL, GRASS], [beds, 0.55, CREAM, "plant #8a7436"]]) for (const r of list) { r.forEach((a, i) => { const b = r[(i + 1) % r.length], q = ([x, y], u) => [x, light.low(x, y) + u, -y]; light.s.quad(face, q(a, 0), q(b, 0), q(b, high), q(a, high)); }); light.lay(top, triangles(r), high); }
  return { m, light, pictures: [pave] };
}

// ---------------------------------------------------------------- the bandstand
/** Eight sides on a stone base, iron columns in pairs with brackets, a lace edge, and a blue-green roof of scales with an onion and a spire. */
function glorieta() {
  const m = model([-39.814188, -73.24583]), { s } = m, [x, y] = CORE, base = m.low(x, y), roof = "slate #22809a", rib = "paint #1b6d85", iron = "paint #ebeae4", stone = "stone #a7a294", deck = 1;
  // The sides follow the plaza, and the steps are on the west one, toward the cathedral.
  const WEST = PI - LEAN, spotAt = (i, r, u) => { const a = WEST + ((i - 0.5) / 8) * 2 * PI; return [x + r * cos(a), base + u, -(y + r * sin(a))]; }, ring = (r, u) => Array.from({ length: 8 }, (_, i) => spotAt(i, r, u)), on = (i, r, t, u) => { const a = spotAt(i, r, u), b = spotAt(i + 1, r, u); return a.map((v, k) => mix(v, b[k], t)); };
  s.skin(stone, [ring(4.75, -0.6), ring(4.75, deck - 0.12)], { cap: false }); s.skin("stone #b5b0a3", [ring(4.75, deck - 0.12), ring(4.85, deck - 0.12), ring(4.85, deck)]);
  // The ceiling of boards, the white edge and its lace.
  s.skin("wood #8c6f57", [ring(5.1, 4.32).toReversed(), ring(0.3, 5).toReversed()], { cap: false });
  s.skin(iron, [ring(5.1, 4.12), ring(5.22, 4.12), ring(5.22, 4.42), ring(4.95, 4.45)], { cap: false });
  for (let i = 0; i < 8; i++) for (let k = 0; k < 20; k++) { const t = (k + 0.5) / 20, w = 0.45 / 20, q = [on(i, 5.2, t - w, 4.13), on(i, 5.2, t + w, 4.13), on(i, 5.2, t, 3.98)]; s.tri(iron, q[0], q[2], q[1]); s.tri(iron, q[0], q[1], q[2]); }
  const steps = [[4.95, 4.45], [4.45, 4.72], [3.9, 5.1], [3.35, 5.55], [2.75, 5.98], [2.15, 6.28], [1.9, 6.36], [1.9, 6.44], [2.12, 6.62], [2.2, 6.86], [2.08, 7.14], [1.72, 7.4], [1.2, 7.62], [0.78, 7.95], [0.5, 8.4], [0.3, 9], [0.03, 10.2]];
  s.skin(roof, steps.map(([r, u]) => ring(r, u)));
  for (let i = 0; i < 8; i++) for (let k = 0; k + 2 < steps.length; k++) s.bar(rib, spotAt(i, steps[k][0] + 0.02, steps[k][1] + 0.02), spotAt(i, steps[k + 1][0] + 0.02, steps[k + 1][1] + 0.02), 0.07);
  for (let i = 0; i < 8; i++) {
    const open = i === 0, R = 4.5;
    for (const t of [0, 0.1, 0.9]) s.bar(iron, on(i, R, t, deck), on(i, R, t, 4.25), t ? 0.075 : 0.13);
    s.bar(iron, on(i, R, 0, 3.6), on(i, R, 1, 3.6), 0.05); s.bar(iron, on(i, R, 0, 4.1), on(i, R, 1, 4.1), 0.06, 0.12);
    // Curved brackets under the edge, along the sides and out to the corners.
    const arc = (at) => { for (let k = 0; k < 6; k++) s.bar(iron, at(k / 6), at((k + 1) / 6), 0.045); };
    arc((t) => on(i, R, 0.1 + 0.26 * (1 - cos((t * PI) / 2)), 3.35 + 0.72 * sin((t * PI) / 2))); arc((t) => on(i, R, 0.9 - 0.26 * (1 - cos((t * PI) / 2)), 3.35 + 0.72 * sin((t * PI) / 2))); arc((t) => spotAt(i, R + 0.62 * (1 - cos((t * PI) / 2)), 3.3 + 0.8 * sin((t * PI) / 2)));
    // Crossed iron between the paired columns.
    for (const [a, b] of [[0, 0.1], [0.9, 1]]) for (let k = 0; k < 4; k++) { const u = deck + 0.1 + k * 0.26; s.bar(iron, on(i, R, a, u), on(i, R, b, u + 0.26), 0.025); s.bar(iron, on(i, R, b, u), on(i, R, a, u + 0.26), 0.025); }
    if (open) continue;
    for (const u of [deck + 0.1, deck + 0.92]) s.bar(iron, on(i, R, 0.1, u), on(i, R, 0.9, u), 0.055);
    for (let k = 1; k < 22; k++) s.bar(iron, on(i, R, 0.1 + (0.8 * k) / 22, deck + 0.1), on(i, R, 0.1 + (0.8 * k) / 22, deck + 0.92), 0.028);
  }
  // Four wide steps with cut corners.
  const reach = 4.75 * cos(PI / 8), f = [cos(WEST), sin(WEST)], side = [-f[1], f[0]], P = (o, r, u) => [x + f[0] * o + side[0] * r, base + u, -(y + f[1] * o + side[1] * r)];
  for (let k = 0; k < 4; k++) { const d = 0.36 * (k + 1), w = 1.55, high = deck - 0.2 * (k + 1), q = (u) => [P(reach - 0.3, -w - d - 0.3, u), P(reach + d, -w, u), P(reach + d, w, u), P(reach - 0.3, w + d + 0.3, u)]; s.skin(stone, [q(-0.4), q(high)]); }
  return { m, light: m, pictures: [] };
}

// ---------------------------------------------------------------- on the map
const ALL = [
  { make: plaza, id: "plaza-de-la-republica", name: "Plaza de la República", building: "w103403002", terrainFit: true, notes: "The outline, the planters, and the places of the benches, lamps, bins, fountains and busts are OpenStreetMap's, read on December 28, 2026. Their shapes, sizes and colors are estimated from openly licensed photos. The spots of the shrubs, the course of the red pavers and the look of the two small fountains are guesses. The busts are a plain head and shoulders, not portraits." },
  { make: glorieta, id: "glorieta-de-la-plaza-de-la-republica", name: "Glorieta de la Plaza de la República", building: "w463192319", notes: "The outline is OpenStreetMap's. Its 6 m seems to leave out the onion and the spire, which are drawn to 10.2 m, estimated from openly licensed photos. The steps face the cathedral, judging by the shops behind it in the photos." },
];
for (const { make, ...o } of ALL) {
  const { m, light, pictures } = await make(), s = m.soup(), { corners, faces } = await lightShape(light.soup());
  const made = { id: o.id, name: o.name, building: o.building, by: "luisns", at: m.at, source: SOURCE, license: "MIT", near: true, replaces: [], open: true, notes: o.notes, ...(o.terrainFit && { terrainFit: true }), corners, faces };
  const scene = json("scene.json"), outlines = outlinesOf(scene); if (!outlines.has(o.building)) outlines.set(o.building, []);
  const bad = checkModel(made, `${o.id}.json`, { center: place.center, reach: scene.reach, outlines, low: lowestOf(scene.hills) }); if (bad.length) throw new Error(bad.join("\n"));
  const { full, small, faces: count, smallFaces } = await packNear(s, await sheetOf(pictures));
  mkdirSync(`${folder}/near`, { recursive: true }); writeFileSync(`${folder}/near/${o.id}.bin`, full); writeFileSync(`${folder}/near/${o.id}-small.bin`, small);
  saveModel(folder, made); writeFileSync(`${folder}/scene.json`, JSON.stringify(addToScene(scene, made, place.center)));
  console.log(`${o.name}: ${s.kind.length} triangles drawn, ${count} kept in ${ceil(full.length / 1024)} KB, on a phone ${smallFaces} in ${ceil(small.length / 1024)} KB, from far away ${faces.reduce((n, f) => n + (f.length - 2) / 3, 0)}.`);
}

// ---------------------------------------------------------------- the lindens
// Most lindens on OpenStreetMap have the width of their crown but no height, and the map drew grown trees 6 m high. The ten measured ones are about as high as wide up to 7 m, and 12 to 13 m high when wider.
const TILIA = D.trees.filter(([, , kind]) => kind === "Tilia"), file = readFileSync(`${folder}/trees.bin`), list = new Int16Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
let grown = 0;
for (const [lat, lon, , high, wide] of TILIA) {
  if (high || !wide) continue;
  const [x, y] = p.to({ lat, lon }).map(round);
  for (let i = 0; i < list.length; i += 3) if (abs(list[i] - x) < 2 && abs(list[i + 1] - y) < 2) { list[i + 2] = floor(list[i + 2] / 1000) * 1000 + (wide > 7 ? 120 : wide * 10); grown++; break; }
}
writeFileSync(`${folder}/trees.bin`, Buffer.from(list.buffer));
console.log(`${grown} lindens got a height from the width of their crown.`);
