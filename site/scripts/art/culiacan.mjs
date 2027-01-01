// Landmarks of Culiacán as 3D models: the bandstand and paving beside the cathedral, Paseo del Ángel, the clock of Parque Revolución, the stairs and terrace of La Lomita, the river park with its footbridges, the lily pond and the sports grounds.
// Outlines and paths are from OpenStreetMap (ODbL). Heights and details are estimated from openly licensed photos: by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0) and on Wikimedia Commons. Each model names its own.
// Stained glass, lettering, advertising and flags are left out. Keep them so.
// Run after npm run new, with: node site/scripts/art/culiacan.mjs [model id ...]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { cross, glb, round, shape as plainShape, sub } from "./tools.mjs";

const { PI, cos, sin, min, max, floor, hypot } = Math;
const folder = new URL("../../../places/mx/culiacan/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const place = read("place.json"), [LAT, LON] = place.center, KY = 111320, KX = KY * cos((LAT * PI) / 180);
let scene = read("scene.json");
const { hills } = scene, { half, across } = hills, cell = (2 * half) / (across - 1), up = new Float32Array(hills.steps.length), smooth = groundFrom(hills);
hills.steps.reduce((s, v, i) => { up[i] = (s + v) / 10; return s + v; }, 0);
/** Meters east and north of the map's center. */
const xy = ([lat, lon]) => [(lon - LON) * KX, (lat - LAT) * KY], photo = (n) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(n.replaceAll(" ", "_"))}`;

/** The ground as it is drawn: two flat triangles in each square. */
function ground(x, y) {
  const c = (x + half) / cell, r = (half - y) / cell, i = floor(c), j = floor(r), u = c - i, v = r - j, k = j * across + i, [a, b, d, e] = [up[k], up[k + 1], up[k + across], up[k + across + 1]];
  return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
}
const cut = (ring, f) => { const out = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = f(p), b = f(q); if (a >= 0) out.push(p); if (a >= 0 !== b >= 0) out.push(p.map((v, k) => v + ((q[k] - v) * a) / (a - b))); }); return out; };
/** Cuts a triangle along the ground's own triangles, so paving lies exactly on it. */
function cells(three) {
  const C = ([x]) => (x + half) / cell, R = ([, y]) => (half - y) / cell, c = three.map(C), r = three.map(R), out = [];
  for (let i = floor(min(...c)); i <= floor(max(...c)); i++) for (let j = floor(min(...r)); j <= floor(max(...r)); j++) {
    let ring = three;
    for (const f of [(p) => C(p) - i, (p) => i + 1 - C(p), (p) => R(p) - j, (p) => j + 1 - R(p)]) if (ring.length) ring = cut(ring, f);
    if (ring.length < 3) continue;
    const side = (p) => C(p) - i + R(p) - j - 1;
    for (const f of [side, (p) => -side(p)]) { const piece = cut(ring, f); if (piece.length > 2) out.push(piece); }
  }
  return out;
}
/** The shared shape, with bars whose sides point outward. The shared ones point inward, so they look dark up close. Level rings of points may run either way around. */
function shape() {
  const s = plainShape(), skin = s.skin;
  s.skin = (m, rings, o) => { const level = rings.every((r, i) => r.every((p) => Math.abs(p[1] - r[0][1]) < 1e-6) && (!i || r[0][1] >= rings[i - 1][0][1])), wide = rings.reduce((n, r) => n + r.reduce((k, [x, , z], i) => { const [a, , b] = r[(i + 1) % r.length]; return k + a * z - x * b; }, 0), 0); skin(m, level && wide < 0 ? rings.map((r) => [...r].reverse()) : rings, o); };
  s.bar = (...a) => { const one = plainShape(); one.bar(...a); for (const [m, p] of one.sets) for (let i = 0; i < p.length; i += 9) s.tri(m, p.slice(i, i + 3), p.slice(i + 6, i + 9), p.slice(i + 3, i + 6)); };
  return s;
}
function pave(s, ring, material, height) {
  for (const face of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [])) for (const part of cells(face.map((i) => ring[i]))) {
    const at = part.map(([x, y]) => [x, ground(x, y) + height, -y]);
    for (let i = 2; i < at.length; i++) { const t = cross(sub(at[i - 1], at[0]), sub(at[i], at[0]))[1]; if (Math.abs(t) > 1e-4) s.tri(material, at[0], t > 0 ? at[i - 1] : at[i], t > 0 ? at[i] : at[i - 1]); }
  }
}
const area = (r) => r.reduce((n, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return n + x * b - a * y; }, 0) / 2, ccw = (r) => (area(r) > 0 ? r : [...r].reverse());
/** Moves every side of a convex ring inward. */
function inset(ring, d) {
  let out = ccw(ring); const r = out;
  r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; out = cut(out, (v) => (v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1] - d); });
  return out;
}
const strip = ([a, b], [c, d], w) => { const l = hypot(c - a, d - b), nx = (-(d - b) / l) * w / 2, ny = ((c - a) / l) * w / 2; return [[a + nx, b + ny], [a - nx, b - ny], [c - nx, d - ny], [c + nx, d + ny]]; };
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), len = (a, b) => hypot(b[0] - a[0], b[1] - a[1]);
/** A raised bed: a stone curb around planted ground. */
function bed(s, ring, curb = "stone #b9ad97", green = "plain #5b8046") {
  const r = ccw(ring), inner = inset(r, 0.35);
  pave(s, inner, green, 0.3);
  r.forEach((p, i) => { const q = r[(i + 1) % r.length], n = max(1, Math.round(len(p, q) / 8)); for (let k = 0; k < n; k++) { const a = lerp(p, q, k / n), b = lerp(p, q, (k + 1) / n); s.bar(curb, [a[0], ground(...a) + 0.15, -a[1]], [b[0], ground(...b) + 0.15, -b[1]], 0.35, 0.42); } });
}
function bench(s, [x, y], [tx, ty], color = "paint #2c4a3e") {
  const l = hypot(tx, ty), t = [tx / l, ty / l], n = [-t[1], t[0]], g = ground(x, y), at = (a, b, h) => [x + t[0] * a + n[0] * b, g + h, -(y + t[1] * a + n[1] * b)];
  s.bar(color, at(-0.9, 0, 0.45), at(0.9, 0, 0.45), 0.45, 0.06); s.bar(color, at(-0.9, 0.25, 0.75), at(0.9, 0.25, 0.75), 0.05, 0.4);
  for (const a of [-0.8, 0.8]) s.bar(color, at(a, 0.05, 0), at(a, 0.05, 0.45), 0.08, 0.4);
}
const bollard = (s, [x, y]) => { const g = ground(x, y); s.skin("metal #2d3032", [round(0.11, g, 8, x, -y), round(0.11, g + 0.85, 8, x, -y), round(0.05, g + 0.95, 8, x, -y)]); };

// ---------------------------------------------------------------- the square north of the cathedral
const KIOSK = xy([24.8094079, -107.3943943]);
/** The bandstand, as a plain shape: a base with steps, eight posts and a low roof. It follows no photo, because we found none whose open license is certain. Keep it plain. */
function bandstand(s) {
  const [x, y] = KIOSK, g = ground(x, y), z = -y, STONE = "stone #cfc8ba", METAL = "metal #4a4f50", oct = (r, h) => round(r, g + h, 8, x, z);
  s.skin(STONE, [oct(5.2, -0.3), oct(5.2, 1.4)], { cap: true });
  for (const [a, , c] of oct(4.6, 0)) s.bar(METAL, [a, g + 1.4, c], [a, g + 5, c], 0.24);
  s.skin(METAL, [oct(5.7, 5), oct(5.7, 5.3)], { base: true, cap: false }); s.skin(METAL, [oct(5.7, 5.3), oct(0.1, 7.2)]);
  for (let k = 0; k < 7; k++) s.box(STONE, x + 5 + (7 - k) * 0.16, z, (7 - k) * 0.32 + 0.6, 2.8, g - 0.2, g + 0.2 * (k + 1));
}
const SQUARE = [[24.8090536, -107.3945102], [24.8095522, -107.3946094], [24.8096688, -107.3938982], [24.8091701, -107.393799]].map(xy), INNER = [[24.8091398, -107.3944237], [24.8094826, -107.3944923], [24.809569, -107.3939969], [24.8092247, -107.3939221]].map(xy);
const PASEO = [[24.8094041, -107.3917591], [24.8093317, -107.3917458], [24.8091983, -107.3925951], [24.8090396, -107.3936043], [24.8091328, -107.3936215], [24.8092801, -107.3926102]].map(xy);
function square() {
  const s = shape(), light = shape(), PAVING = "stone #c9c0ae", BAND = "stone #a99c86";
  pave(s, grow(SQUARE, 2.6), PAVING, 0.05);
  // Planted beds between the outer walk and the open middle. Their corners stay clear for the diagonal paths.
  SQUARE.forEach((p, i) => { const j = (i + 1) % 4, q = SQUARE[j], r = inset([p, q, INNER[j], INNER[i]], 1.5); if (r.length > 2 && Math.abs(area(r)) > 12) { bed(s, r); } });
  INNER.forEach((p, i) => { const q = INNER[(i + 1) % 4], n = floor(len(p, q) / 6); pave(s, strip(p, q, 0.45), BAND, 0.075); for (let k = 1; k < n; k++) { const c = lerp(p, q, k / n), m = lerp(INNER[0], INNER[2], 0.5), d = [m[0] - c[0], m[1] - c[1]], t = [q[0] - p[0], q[1] - p[1]], w = 0.9 / hypot(...d); if (len(c, KIOSK) > 8.5) bench(s, [c[0] + d[0] * w, c[1] + d[1] * w], [-t[0], -t[1]]); } });
  // The walk between the square and the cathedral, and the cathedral's forecourt.
  pave(s, strip(...[[24.8090855, -107.3936128], [24.8089407, -107.3946217]].map(xy), 7), BAND, 0.055);
  pave(s, [[24.8085659, -107.3944047], [24.8087879, -107.3944394], [24.8087779, -107.3945114], [24.8085559, -107.3944767]].map(xy), PAVING, 0.05);
  bandstand(s); bandstand(light);
  // Paseo del Ángel, the street for walking behind the cathedral.
  pave(s, PASEO, "stone #bfae98", 0.05);
  const mid = [lerp(PASEO[3], PASEO[4], 0.5), lerp(PASEO[2], PASEO[5], 0.5), lerp(PASEO[1], PASEO[0], 0.5)];
  for (let i = 0; i < 2; i++) { const [a, b] = [mid[i], mid[i + 1]], l = len(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]]; for (let k = 4; k < l; k += 8) { const c = [a[0] + d[0] * k, a[1] + d[1] * k]; pave(s, strip([c[0] - n[0] * 4.4, c[1] - n[1] * 4.4], [c[0] + n[0] * 4.4, c[1] + n[1] * 4.4], 0.6), "stone #8f7f6c", 0.075); } }
  for (const [a, b] of [[PASEO[3], PASEO[4]], [PASEO[1], PASEO[0]]]) for (let k = 0; k < 7; k++) bollard(s, lerp(a, b, (k + 0.5) / 7));
  return { s, light, at: KIOSK };
}
/** Moves every side of a convex ring outward. */
function grow(ring, d) {
  const r = ccw(ring), line = r.map((p, i) => { const q = r[(i + 1) % r.length], l = len(p, q), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; return [[p[0] + n[0] * d, p[1] + n[1] * d], [q[0] + n[0] * d, q[1] + n[1] * d]]; });
  return line.map(([a, b], i) => { const [c, e] = line[(i + r.length - 1) % r.length], D = (a[0] - b[0]) * (c[1] - e[1]) - (a[1] - b[1]) * (c[0] - e[0]), P = a[0] * b[1] - a[1] * b[0], Q = c[0] * e[1] - c[1] * e[0]; return [(P * (c[0] - e[0]) - (a[0] - b[0]) * Q) / D, (P * (c[1] - e[1]) - (a[1] - b[1]) * Q) / D]; });
}

// ---------------------------------------------------------------- the MIA theater and museum
/** A box in a building's own directions: u along `a` to `b`, v to the left of it. */
function frame(a, b) {
  const l = len(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]], p = (u, v, h) => [a[0] + d[0] * u + n[0] * v, h, -(a[1] + d[1] * u + n[1] * v)];
  return { l, p, box: (s, m, u0, v0, u1, v1, h0, h1) => s.skin(m, [h0, h1].map((h) => [p(u0, v0, h), p(u1, v0, h), p(u1, v1, h), p(u0, v1, h)]), { base: true }) };
}

// ---------------------------------------------------------------- Parque Revolución
function revolution() {
  const s = shape(), light = shape(), PARK = [[24.8030962, -107.3931652], [24.8030651, -107.3941592], [24.8022596, -107.3941011], [24.8024467, -107.3931738]].map(xy), CLOCK = xy([24.80253, -107.39367]), JETS = xy([24.8024932, -107.3938631]), SLAB = "stone #a5a4a3", hub = [24.8026443, -107.3937561];
  pave(s, PARK, "plain #5f8348", 0.035);
  // The mapped walks, and the open paved middle around the fountain and the clock.
  const walks = [[[24.8024154, -107.3930348], [24.8024664, -107.3932544], [24.8026232, -107.3934389], hub, [24.802807, -107.3938077], [24.8030202, -107.3938735]], [hub, [24.8026329, -107.3940768], [24.80229, -107.3940768]], [[24.8026232, -107.3934389], [24.8027025, -107.3933659], [24.8027673, -107.3930599]]];
  let level = 0.05; for (const w of walks) for (let i = 0; i + 1 < w.length; i++) { const [a, b] = [xy(w[i]), xy(w[i + 1])], ring = PARK.reduce((r, p, k) => { const c = ccw(PARK), q = c[(k + 1) % 4], o = c[k]; return r.length ? cut(r, (v) => -(q[1] - o[1]) * (v[0] - o[0]) + (q[0] - o[0]) * (v[1] - o[1])) : r; }, strip(a, b, 4.5)); if (ring.length > 2) pave(s, ring, SLAB, (level += 0.002)); }
  const disc = (r, [x, y], n = 28) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]);
  pave(s, disc(20, lerp(CLOCK, JETS, 0.5)), SLAB, 0.075); pave(s, disc(6.5, JETS), "stone #8b8d92", 0.09);
  bed(s, disc(3.2, CLOCK, 10), "stone #8a4f3d");
  for (let k = 0; k < 8; k++) { const [x, y] = disc(3.6, JETS, 8)[k], g = ground(x, y); s.skin("glass #dcecf2", [[0.05, 0.08], [0.09, 0.9], [0.02, 1.35]].map(([r, h]) => round(r, g + h, 5, x, -y))); }
  // Concrete chess tables with their stools.
  for (let k = 0; k < 6; k++) { const c = lerp(CLOCK, JETS, 0.5), a = PI * (0.62 + k * 0.1), x = c[0] + 16.5 * cos(a), y = c[1] + 16.5 * sin(a), g = ground(x, y); s.box("concrete #a39e95", x, -y, 0.5, 0.5, g, g + 0.72); s.box("concrete #bcb7ad", x, -y, 1.1, 1.1, g + 0.72, g + 0.82); for (const d of [-1, 1]) s.box("concrete #a39e95", x + d * 1.05, -y, 0.42, 0.42, g, g + 0.45); }
  const [x, y] = CLOCK, g = ground(x, y), z = -y;
  for (const t of [s, light]) {
    const STONE = "stone #d8c8a8", DARK = "stone #4b4c55", box = (m, w, a, b) => t.box(m, x, z, w, w, g + a, g + b);
    box(DARK, 2.1, -0.2, 1.9); box(STONE, 1.9, 1.9, 7.2); box(STONE, 2.3, 7.2, 7.5); box(STONE, 2.5, 7.5, 10.1); box(STONE, 2.7, 10.1, 10.35); box(DARK, 2.2, 10.35, 11.4);
    if (t !== s) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const on = (u, h, o) => [x + dx * o + dz * u, g + h, z + dz * o - dx * u], ring = Array.from({ length: 24 }, (_, i) => on(0.86 * cos((i / 24) * 2 * PI), 8.8 + 0.86 * sin((i / 24) * 2 * PI), 1.27));
      ring.forEach((p, i) => s.tri("lamp #f7f3e6", on(0, 8.8, 1.27), p, ring[(i + 1) % 24]));
      for (let i = 0; i < 12; i++) { const a = (i / 6) * PI; s.bar("metal #22262b", on(0.68 * cos(a), 8.8 + 0.68 * sin(a), 1.29), on(0.8 * cos(a), 8.8 + 0.8 * sin(a), 1.29), 0.05); }
      s.bar("metal #22262b", on(0, 8.8, 1.3), on(0.3, 9.15, 1.3), 0.07); s.bar("metal #22262b", on(0, 8.8, 1.3), on(-0.2, 9.42, 1.3), 0.05);
      s.quad(DARK, on(-0.45, 2.3, 0.97), on(0.45, 2.3, 0.97), on(0.45, 6.8, 0.97), on(-0.45, 6.8, 0.97));
    }
  }
  return { s, light, at: CLOCK };
}

/** A flat piece that faces away from a spot. Its back is left out, because two sides in one place darken each other up close. */
function away(t, m, from, ...q) {
  const n = cross(sub(q[1], q[0]), sub(q[2], q[0])), l = hypot(...n) > 1e-6 ? n : cross(sub(q[2], q[0]), sub(q[3], q[0])), c = [0, 1, 2].map((k) => q.reduce((a, p) => a + p[k], 0) / q.length - from[k]);
  t.quad(m, ...(l[0] * c[0] + l[1] * c[1] + l[2] * c[2] >= 0 ? q : [...q].reverse()));
}

// ---------------------------------------------------------------- La Lomita
// ---------------------------------------------------------------- the stadiums
/** A building's own directions from a spot: u is turned `deg` from the east, counterclockwise, and v is to its left. */
function turned(spot, deg) {
  const [x, y] = xy(spot), a = (deg * PI) / 180, c = cos(a), d = sin(a), flat = ([u, v]) => [x + u * c - v * d, y + u * d + v * c], g = ground(x, y);
  return { g, flat, p: ([u, v], h) => { const [e, n] = flat([u, v]); return [e, g + h, -n]; } };
}
/** One slope of seats between two lines of points, closed at the back, the front and the ends. Both lines run the same way, with the field on the left. */
function tier(t, f, m, front, back, h0, h1, { wall = "concrete #b9b3a8", foot = -0.5, aisles = 0 } = {}) {
  for (let i = 0; i + 1 < front.length; i++) {
    const [a, b, c, d] = [front[i], front[i + 1], back[i + 1], back[i]], mid = f.p(lerp(lerp(a, c, 0.5), lerp(b, d, 0.5), 0.5), (foot + h0) / 2), face = (k, ...q) => away(t, k, mid, ...q);
    face(m, f.p(b, h0), f.p(a, h0), f.p(d, h1), f.p(c, h1)); face(wall, f.p(d, foot), f.p(c, foot), f.p(c, h1), f.p(d, h1)); face(wall, f.p(b, foot), f.p(a, foot), f.p(a, h0), f.p(b, h0));
    if (i === 0) face(wall, f.p(a, foot), f.p(d, foot), f.p(d, h1), f.p(a, h0)); if (i + 2 === front.length) face(wall, f.p(b, foot), f.p(c, foot), f.p(c, h1), f.p(b, h0));
    const n = aisles && Math.round(len(a, b) / aisles); for (let k = 1; k < n; k++) t.bar("concrete #8d887e", f.p(lerp(a, b, k / n), h0 + 0.12), f.p(lerp(d, c, k / n), h1 + 0.12), 0.9, 0.12);
  }
}
const slab = (t, f, m, ring, h0, h1) => t.skin(m, [h0, h1].map((h) => ccw(ring).map((q) => f.p(q, h))), { base: true });
/** Rows of seats going back and up. `M` places a spot by meters along the stand, meters back and height. Openings in `gaps` lead inside. */
function bank(t, M, fine, { a0, a1, d0, d1, h0, h1, rows, seat, aisles = [], step = "concrete #8d887e", wall = "concrete #b9b3a8", foot = -0.5, gaps = [], open = false }) {
  const CON = "concrete #b3ada2", mid = M((a0 + a1) / 2, (d0 + d1) / 2, (foot + h0) / 2), out = (m, ...q) => away(t, m, mid, ...q), d = (k) => d0 + ((d1 - d0) * k) / rows, h = (k) => h0 + ((h1 - h0) * k) / rows, deep = (d1 - d0) / rows, rise = (h1 - h0) / rows;
  if (!open) out(wall, M(a0, d1, foot), M(a1, d1, foot), M(a1, d1, h1), M(a0, d1, h1));
  else for (const lift of [-0.5]) t.quad("concrete #a29c91", M(a0, d0, h0 + lift), M(a1, d0, h0 + lift), M(a1, d1, h1 + lift), M(a0, d1, h1 + lift)), t.quad("concrete #a29c91", M(a0, d1, h1 + lift), M(a1, d1, h1 + lift), M(a1, d0, h0 + lift), M(a0, d0, h0 + lift));
  for (const a of [a0, a1]) out(wall, M(a, d0, open ? h0 - 0.5 : foot), M(a, d1, open ? h1 - 0.5 : foot), M(a, d1, h1), M(a, d0, h0));
  out(wall, M(a0, d0, open ? h0 - 0.5 : foot), M(a1, d0, open ? h0 - 0.5 : foot), M(a1, d0, h0), M(a0, d0, h0));
  if (!fine) { out(seat, M(a0, d0, h0), M(a1, d0, h0), M(a1, d1, h1), M(a0, d1, h1)); return; }
  for (let k = 0; k < rows; k++) {
    // What is left of this row between the openings, and then between the aisles.
    const cuts = gaps.filter((g) => d(k) >= g.d0 - 0.01 && d(k) < g.d1 - 0.01).sort((p, q) => p.a - q.a), spans = []; let from = a0; for (const g of cuts) { spans.push([from, g.a - g.w / 2]); from = g.a + g.w / 2; } spans.push([from, a1]);
    for (const [p, q] of spans) {
      out(CON, M(p, d(k), h(k)), M(q, d(k), h(k)), M(q, d(k + 1), h(k)), M(p, d(k + 1), h(k))); out(CON, M(p, d(k), h(k) - rise), M(q, d(k), h(k) - rise), M(q, d(k), h(k)), M(p, d(k), h(k)));
      const stops = [p - 0.35, ...aisles.filter((a) => a > p + 0.6 && a < q - 0.6), q + 0.35];
      for (let i = 0; i + 1 < stops.length; i++) {
        const [u, v] = [stops[i] + 0.65, stops[i + 1] - 0.65], b = d(k) + deep * 0.42, e = d(k) + deep * 0.92, y = h(k); if (v - u < 0.5) continue;
        // Seats of half a meter, in groups that a gap sets apart up close.
        const n = max(1, Math.round((v - u) / 3)); for (let j = 0; j < n; j++) { const x0 = u + ((v - u) * j) / n + 0.03, x1 = u + ((v - u) * (j + 1)) / n - 0.03; out(seat, M(x0, b, y + 0.42), M(x1, b, y + 0.42), M(x1, e, y + 0.38), M(x0, e, y + 0.38)); away(t, seat, M(x0, e + 1, y + 0.6), M(x0, e, y + 0.36), M(x1, e, y + 0.36), M(x1, e + 0.05, y + 0.84), M(x0, e + 0.05, y + 0.84)); away(t, seat, M(x0, e - 1, y + 0.6), M(x1, e + 0.07, y + 0.3), M(x0, e + 0.07, y + 0.3), M(x0, e + 0.07, y + 0.84), M(x1, e + 0.07, y + 0.84)); out(seat, M(x0, b, y + 0.24), M(x1, b, y + 0.24), M(x1, b, y + 0.42), M(x0, b, y + 0.42)); }
      }
      for (const a of stops.slice(1, -1)) { const e = d(k) + deep / 2; out(step, M(a - 0.6, e, h(k) + rise / 2), M(a + 0.6, e, h(k) + rise / 2), M(a + 0.6, d(k + 1), h(k) + rise / 2), M(a - 0.6, d(k + 1), h(k) + rise / 2)); out("paint #d8c05a", M(a - 0.6, e, h(k)), M(a + 0.6, e, h(k)), M(a + 0.6, e, h(k) + rise / 2), M(a - 0.6, e, h(k) + rise / 2)); out(step, M(a - 0.6, d(k), h(k) + 0.01), M(a + 0.6, d(k), h(k) + 0.01), M(a + 0.6, e, h(k) + 0.01), M(a - 0.6, e, h(k) + 0.01)); }
    }
  }
  const at = (x) => h0 + ((h1 - h0) * (x - d0)) / (d1 - d0);
  for (const g of gaps) {
    const [l, r, y] = [g.a - g.w / 2, g.a + g.w / 2, at(g.d0) - rise], top = at(g.d1) + 0.95, W = g.wall ?? wall;
    out("concrete #9b958a", M(l, g.d0, y + 0.02), M(r, g.d0, y + 0.02), M(r, g.d1, y + 0.02), M(l, g.d1, y + 0.02));
    for (const [a, o] of [[l, -0.18], [r, 0.18]]) { const q = [[a, g.d0, y], [a, g.d1, y], [a, g.d1, top], [a, g.d0, at(g.d0) + 0.95]], e = q.map(([x, z, w]) => [x + o, z, w]); t.quad(W, ...q.map((p) => M(...p))); t.quad(W, ...[...q].reverse().map((p) => M(...p))); t.quad(W, ...e.map((p) => M(...p))); t.quad(W, ...[...e].reverse().map((p) => M(...p))); t.bar(W, M(a + o / 2, g.d0, at(g.d0) + 0.95), M(a + o / 2, g.d1, top), 0.2); }
    t.bar(W, M(l - 0.18, g.d1, top - 0.3), M(r + 0.18, g.d1, top - 0.3), 0.2, 0.7); for (const q of [[M(l, g.d1, y), M(r, g.d1, y), M(r, g.d1, top - 0.6), M(l, g.d1, top - 0.6)]]) { t.quad("dull #2b2926", ...q); t.quad("dull #2b2926", ...[...q].reverse()); }
  }
}
/** A railing between two points, with a bar on top, one in the middle and posts. */
const railing = (t, m, a, b, high = 1, gap = 2) => { const up = (p, h) => [p[0], p[1] + h, p[2]], n = max(1, Math.round(hypot(...sub(b, a)) / gap)); for (const h of [high, high / 2]) t.bar(m, up(a, h), up(b, h), 0.06); for (let k = 0; k <= n; k++) { const p = lerp(a, b, k / n); t.bar(m, p, up(p, high), 0.06); } };
/** A rack of floodlights that looks along `look`, a flat direction. They glow after dark. */
function floods(t, at, along, look, wide, rows, fine) {
  const side = (k, h, o = 0) => [at[0] + along[0] * k + look[0] * o, at[1] + h, at[2] + along[1] * k + look[1] * o];
  for (let r = 0; r < rows; r++) { const h = r * 0.8; t.bar("metal #8c9092", side(-wide / 2, h), side(wide / 2, h), 0.1); const n = Math.round(wide / 0.85); for (let k = 0; k < n; k++) { const x = -wide / 2 + ((k + 0.5) * wide) / n; if (fine) { t.bar("metal #6d7173", side(x, h + 0.02, 0.05), side(x, h - 0.12, 0.42), 0.6); t.bar("lamp #fff4d6", side(x, h - 0.12, 0.42), side(x, h - 0.14, 0.47), 0.54); } } if (!fine) t.bar("lamp #fff4d6", side(-wide / 2, h, 0.3), side(wide / 2, h, 0.3), 0.6); }
  for (const x of [-wide / 2, 0, wide / 2]) t.bar("metal #8c9092", side(x, -1.2), side(x, rows * 0.8), 0.12);
}

// ---------------------------------------------------------------- Puente Negro
/** The railway bridge: two arched iron trusses at its southeast end, plain girders on piers, and a third truss toward the northwest. */
function blackBridge() {
  const s = shape(), light = shape(), A = xy([24.8071745, -107.4079374]), B = xy([24.8103383, -107.4117167]), l = len(A, B), rails = read("rails.json"), pts = [];
  for (const [kind, ...n] of rails.tracks) { let p = [0, 0, 0]; for (let i = 0; i + 2 < n.length; i += 3) { p = p.map((v, k) => v + n[i + k]); pts.push([p[0] / 10, p[1] / 10, p[2] / 10, kind]); } }
  const near = pts.map(([x, y, h]) => { const t = ((x - A[0]) * (B[0] - A[0]) + (y - A[1]) * (B[1] - A[1])) / l, o = Math.abs((x - A[0]) * (B[1] - A[1]) - (y - A[1]) * (B[0] - A[0])) / l; return [t, h, o]; }).filter(([t, , o]) => o < 6 && t > -40 && t < l + 40).sort((a, b) => a[0] - b[0]);
  const deck = (t) => { if (!near.length) return ground(...lerp(A, B, t / l)) + 7; let i = near.findIndex((q) => q[0] >= t); if (i < 1) i = i < 0 ? near.length - 1 : 1; const [a, b] = [near[i - 1] ?? near[i], near[i]], k = b[0] === a[0] ? 0 : min(1, max(0, (t - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * k; };
  const d = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], at = (t, v, h) => [A[0] + d[0] * t - d[1] * v, deck(t) + h, -(A[1] + d[1] * t + d[0] * v)], IRON = "metal #35322f", IN = 3.1;
  console.log(`  Rails over the bridge: ${near.length} points, ${near.map((q) => q[1]).slice(0, 5).join(" ")} m`);
  for (const [t, fine] of [[s, true], [light, false]]) {
    for (const v of [-IN, IN]) for (let k = 20; k < l - 20; k += 20) t.bar(IRON, at(k, v, -0.75), at(min(k + 20, l - 20), v, -0.75), 0.35, 1.3);
    for (const start of [24, 80, l - 100]) {
      const n = 8, step = 56 / n, high = [0, 7.2, 9.4, 10.6, 11, 10.6, 9.4, 7.2, 0];
      for (const v of [-IN, IN]) for (let k = 0; k < n; k++) {
        const a = start + k * step, b = a + step, w = fine ? 0.45 : 0.7;
        t.bar(IRON, at(a, v, high[k]), at(b, v, high[k + 1]), w); if (k) t.bar(IRON, at(a, v, 0), at(a, v, high[k]), fine ? 0.3 : 0.5);
        if (k && k < n - 1) t.bar(IRON, k < n / 2 ? at(a, v, high[k]) : at(a, v, 0), k < n / 2 ? at(b, v, 0) : at(b, v, high[k + 1]), fine ? 0.24 : 0.4);
      }
      for (let k = 1; k < n; k++) { t.bar(IRON, at(start + k * step, -IN, high[k]), at(start + k * step, IN, high[k]), 0.3); if (fine && k < n - 1) { s.bar(IRON, at(start + k * step, -IN, high[k]), at(start + (k + 1) * step, IN, high[k + 1]), 0.16); s.bar(IRON, at(start + k * step, IN, high[k]), at(start + (k + 1) * step, -IN, high[k + 1]), 0.16); } }
    }
    for (const k of [24, 80, 136, l - 100, l - 44]) { const [x, h, z] = at(k, 0, -1.4), low = min(ground(x, -z), h - 1) - 4; t.skin("concrete #8d867b", [low, h].map((e) => { const q = (a, b) => [x + d[0] * a - d[1] * b, e, z - d[1] * a - d[0] * b]; return [q(-1.3, -3.7), q(1.3, -3.7), q(1.3, 3.7), q(-1.3, 3.7)]; })); }
  }
  return { s, light, at: lerp(A, B, 80 / l) };
}

// ---------------------------------------------------------------- the flagpole
/** The bare pole by the rivers. No flag, because the map shows no country's flag. */
function pole() {
  const s = shape(), light = shape(), [x, y] = xy([24.8121367, -107.4060083]), g = ground(x, y);
  for (const [t, n] of [[s, 16], [light, 8]]) { t.skin("concrete #c9c4ba", [round(4, g - 0.4, n, x, -y), round(4, g + 0.6, n, x, -y)]); t.skin("paint #e8e8e4", [[0.9, 0], [0.62, 38], [0.34, 74.2]].map(([r, h]) => round(r, g + h, n, x, -y))); t.skin("metal #c9b26a", [[0.5, 74.2], [0.5, 75]].map(([r, h]) => round(r, g + h, n, x, -y)), { base: true }); t.bar("metal #c9cdd1", [x, g + 75, -y], [x, g + 77, -y], 0.12); }
  return { s, light, at: [x, y] };
}

// ---------------------------------------------------------------- Iglesia del Carmen
/** A church under a pointed concrete arch that faces the street corner. */
function carmen() {
  const s = shape(), light = shape(), f = turned([24.8040008, -107.3919146], 141), PLUM = "paint #5c2347", RIM = "concrete #aaa6a3", INSIDE = "paint #e9e7e2", VAULT = "concrete #c8c4bc", HI = 20, HALF = 7.6;
  // The arch as [across, up] from one foot to the other: a tall parabola.
  const arch = (n, w, h) => Array.from({ length: n + 1 }, (_, i) => { const a = -1 + (2 * i) / n, x = Math.sign(a) * Math.abs(a) ** 0.82; return [x * w, h * (1 - Math.abs(x) ** 2.3)]; });
  for (const [t, n] of [[s, 28], [light, 10]]) {
    const o = arch(n, HALF, HI), i = arch(n, 4.5, 17), at = (u, [v, h]) => f.p([u, v], h - (h < 0.01 ? 0.4 : 0));
    for (let k = 0; k < n; k++) {
      const axis = (u) => f.p([u, 0], 2), out = (m, u, ...q) => away(t, m, axis(u), ...q), back = arch(n, HALF, 14.5);
      away(t, PLUM, axis(60), at(1.2, o[k]), at(1.2, o[k + 1]), at(2.4, i[k + 1]), at(2.4, i[k])); out(RIM, 1, at(0.6, o[k]), at(0.6, o[k + 1]), at(1.5, o[k + 1]), at(1.5, o[k])); away(t, RIM, axis(60), at(0.6, o[k]), at(0.6, o[k + 1]), at(1.2, i[k + 1].map((c, j) => c + (o[k + 1][j] - c) * 0.94)), at(1.2, i[k].map((c, j) => c + (o[k][j] - c) * 0.94)));
      { const q = [at(2.4, i[k]), at(2.4, i[k + 1]), at(4.6, i[k + 1]), at(4.6, i[k])], c = axis(3.5), far = q.reduce((a, p) => a.map((v, j) => v + p[j] / 4), [0, 0, 0]).map((v, j) => 2 * v - c[j]); away(t, INSIDE, far, ...q); }
      // The vault behind it gets a little lower toward the altar.
      out(VAULT, 17, at(1.5, o[k]), at(1.5, o[k + 1]), at(33, back[k + 1]), at(33, back[k])); away(t, VAULT, axis(0), at(33, back[k]), at(33, back[k + 1]), f.p([33, back[k + 1][0]], -0.4), f.p([33, back[k][0]], -0.4));
      away(t, "glass #55524c", axis(60), at(4.5, i[k]), at(4.5, i[k + 1]), f.p([4.5, i[k + 1][0]], -0.4), f.p([4.5, i[k][0]], -0.4));
    }
    if (t !== s) continue;
    for (let h = 5.5; h < 16.3; h += 0.8) { const w = 4.5 * (1 - h / 17) ** (1 / 2.3); s.bar(INSIDE, f.p([4.2, -w], h), f.p([4.2, w], h), 0.3, 0.22); }
    s.bar("metal #33302e", f.p([3.9, -4], 4.8), f.p([3.9, 4], 4.8), 0.4, 0.9); s.bar(INSIDE, f.p([3.8, 0], 9), f.p([3.8, 0], 14.4), 0.5); s.bar(INSIDE, f.p([3.8, -1.5], 12.4), f.p([3.8, 1.5], 12.4), 0.5);
  }
  return { s, light, at: xy([24.80409, -107.39201]) };
}

// Outlines from the map: the courts of Parque Constitución, then the slide, pools and fields of Parque 87.
const TENNIS = [
  [[24.8136134, -107.3837807], [24.813611, -107.3836764], [24.8133979, -107.3836825], [24.8134003, -107.3837868]],
  [[24.8132878, -107.383896], [24.8132867, -107.3837931], [24.8130722, -107.3837962], [24.8130733, -107.3838988]],
  [[24.8132861, -107.3837399], [24.8132849, -107.3836298], [24.8130705, -107.3836326], [24.8130717, -107.3837414]],
  [[24.8139539, -107.3838858], [24.8139528, -107.383783], [24.8137383, -107.3837861], [24.8137394, -107.3838886]],
  [[24.8139522, -107.3837297], [24.813951, -107.3836197], [24.8137366, -107.3836224], [24.8137377, -107.3837312]],
], BASKET = [
  [[24.8130919, -107.384824], [24.8128639, -107.3848185], [24.8128665, -107.3846886], [24.8130945, -107.384694]],
  [[24.8130956, -107.3846566], [24.8128677, -107.384651], [24.8128703, -107.3845211], [24.8130982, -107.3845266]],
  [[24.8133604, -107.38483], [24.8131324, -107.3848245], [24.813135, -107.3846946], [24.813363, -107.3847001]],
], SOCCER = [
  [[24.8153179, -107.3831823], [24.8152891, -107.3825934], [24.8144991, -107.3826405], [24.8145281, -107.3832294]],
  [[24.813243, -107.3832557], [24.8141218, -107.3831948], [24.8140855, -107.3825576], [24.8132066, -107.3826184]],
  [[24.8145262, -107.3825428], [24.8145102, -107.3822721], [24.8148813, -107.3822455], [24.8148973, -107.3825161]],
];
const DIAMOND = [[24.8157379, -107.3829877], [24.8159689, -107.3823602], [24.8159629, -107.3823032], [24.8159269, -107.3822747], [24.8153097, -107.3821161], [24.8152851, -107.3822525], [24.8152902, -107.3823646], [24.815301, -107.3824567], [24.8153304, -107.3825812], [24.8154001, -107.3827194], [24.8155009, -107.3828391], [24.8156193, -107.3829361]], FRONTON = [[24.8133081, -107.3844957], [24.8128701, -107.3844908], [24.8128729, -107.3841904], [24.8133109, -107.3841954]];
const PARKING = [[24.7984715, -107.4327357], [24.7982928, -107.4326615], [24.7982735, -107.4327016], [24.797457, -107.4323762], [24.7972579, -107.4323031], [24.7972033, -107.4322418], [24.7971862, -107.4321168], [24.7972954, -107.4318268], [24.7973692, -107.4317962], [24.797457, -107.4317962], [24.7987305, -107.4323113], [24.7986256, -107.4326096], [24.7985785, -107.4327275]];
const SLIDE = [[24.771643, -107.38663], [24.771771, -107.386778], [24.771774, -107.38678], [24.771781, -107.386782], [24.771788, -107.386788], [24.771791, -107.386792], [24.771794, -107.386797], [24.771796, -107.386806], [24.771795, -107.386816], [24.771794, -107.38682], [24.771792, -107.386825], [24.771786, -107.386833], [24.771778, -107.386838], [24.771769, -107.386839], [24.77176, -107.386838], [24.771752, -107.386833], [24.771746, -107.386826], [24.771742, -107.386817], [24.771741, -107.386808], [24.771743, -107.386798], [24.771748, -107.38679], [24.771755, -107.386783], [24.771763, -107.38678], [24.771771, -107.386778], [24.771783, -107.386777], [24.771803, -107.386774], [24.771811, -107.386772], [24.77182, -107.386772], [24.771829, -107.386775], [24.771836, -107.386781], [24.771841, -107.386789], [24.771843, -107.386798], [24.771843, -107.386809], [24.771842, -107.386813], [24.771838, -107.38682], [24.771833, -107.386825], [24.771825, -107.38683], [24.771817, -107.386832], [24.771808, -107.38683], [24.7718, -107.386826], [24.771794, -107.38682], [24.77179, -107.38681], [24.771789, -107.3868], [24.771791, -107.386792], [24.771795, -107.386784], [24.771802, -107.386778], [24.771811, -107.386776], [24.771825, -107.386779], [24.771832, -107.386784], [24.771836, -107.386791], [24.77184, -107.386802], [24.771842, -107.386813], [24.77185, -107.38683], [24.771859, -107.386846], [24.771867, -107.38685], [24.771874, -107.386855], [24.77188, -107.386864], [24.771882, -107.386873], [24.771881, -107.386883], [24.771878, -107.386893], [24.771872, -107.3869], [24.771864, -107.386905], [24.771855, -107.386907], [24.771846, -107.386905], [24.771838, -107.386901], [24.771832, -107.386893], [24.771828, -107.386884], [24.771828, -107.386875], [24.771829, -107.386865], [24.771834, -107.386857], [24.771841, -107.38685], [24.77185, -107.386847], [24.771859, -107.386846], [24.771877, -107.386852], [24.771907, -107.386874], [24.771928, -107.386902], [24.771935, -107.386926], [24.771938, -107.38695], [24.771941, -107.386981], [24.771951, -107.387017], [24.771967, -107.387044], [24.771987, -107.387071], [24.772001, -107.387086], [24.772031, -107.387106], [24.772045, -107.387115], [24.772059, -107.387124], [24.772066, -107.38713], [24.772071, -107.387139], [24.772074, -107.387148], [24.772073, -107.387158], [24.77207, -107.387167], [24.772064, -107.387175], [24.772056, -107.38718], [24.772047, -107.387182], [24.772038, -107.38718], [24.77203, -107.387175], [24.772024, -107.387168], [24.77202, -107.387159], [24.772019, -107.38715], [24.772021, -107.38714], [24.772026, -107.387132], [24.772033, -107.387125], [24.772045, -107.387115], [24.772067, -107.387093], [24.772081, -107.387075]];
const POOLS = [
  [[24.7721071, -107.3870975], [24.7721471, -107.387042], [24.7720818, -107.3869849], [24.7720418, -107.3870403], [24.7720809, -107.3870746]],
  [[24.7721471, -107.387042], [24.772198, -107.3870855], [24.7722254, -107.3870433], [24.7721097, -107.3869433], [24.7720818, -107.3869849]],
], FIELDS = [
  [[24.7739123, -107.3899589], [24.7734692, -107.3897581], [24.7732699, -107.3902391], [24.7734607, -107.3902998], [24.77366, -107.3902578], [24.7738116, -107.390134]],
  [[24.7731321, -107.3900523], [24.7731321, -107.3893682], [24.7725088, -107.3893495], [24.7725406, -107.3896122], [24.7726911, -107.3898655], [24.7728883, -107.390015]],
];
// ---------------------------------------------------------------- sports parks
/** A court or field on its outline from the map: its surface, lines and what stands on it. Colors are typical ones. */
function court(s, outline, kind) {
  const r = ccw(outline.map(xy)), n = r.length, side = r.map((p, i) => len(p, r[(i + 1) % n])), i = side.indexOf(max(...side)), a = r[i], b = r[(i + 1) % n], c = [r.reduce((t, p) => t + p[0], 0) / n, r.reduce((t, p) => t + p[1], 0) / n], d = [(b[0] - a[0]) / side[i], (b[1] - a[1]) / side[i]];
  const at = (u, v) => [c[0] + d[0] * u - d[1] * v, c[1] + d[1] * u + d[0] * v], up = (u, v, h) => { const [x, y] = at(u, v); return [x, ground(x, y) + h, -y]; }, W = "paint #f0efe9", POST = "metal #4a4d50";
  const lay = (ring, m, h) => pave(s, ccw(ring), m, h), line = (u0, v0, u1, v1, w = 0.1) => lay(strip(at(u0, v0), at(u1, v1), w), W, 0.1), frame = (u, v) => { line(-u, -v, u, -v); line(-u, v, u, v); line(-u, -v, -u, v); line(u, -v, u, v); }, ring = (r0, w) => { for (let k = 0; k < 24; k++) { const q = (j) => [r0 * cos((j * PI) / 12), r0 * sin((j * PI) / 12)]; line(...q(k), ...q(k + 1), w); } };
  const rect = (u0, v0, u1, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], U = side[i] / 2, V = Math.abs(area(r)) / side[i] / 2;
  if (kind === "tennis") {
    lay(r, "paint #a8503f", 0.05); const [u, v] = [min(11.9, U - 1), min(5.5, V - 0.5)], h = v * 0.75; lay(rect(-u, -v, u, v), "paint #3a7d58", 0.075); frame(u, v); line(-u, -h, u, -h); line(-u, h, u, h); line(-6.4, -h, -6.4, h); line(6.4, -h, 6.4, h); line(-6.4, 0, 6.4, 0);
    for (const e of [-1, 1]) s.bar(POST, up(0, e * (v + 0.6), 0), up(0, e * (v + 0.6), 1.07), 0.1); s.bar("paint #e9e9e4", up(0, -v - 0.6, 1), up(0, v + 0.6, 1), 0.07); for (const h1 of [0.3, 0.6]) s.bar("metal #3c4043", up(0, -v - 0.6, h1), up(0, v + 0.6, h1), 0.03);
  } else if (kind === "basketball") {
    lay(r, "paint #a9624a", 0.05); const [u, v] = [U - 0.8, V - 0.6]; frame(u, v); line(0, -v, 0, v); ring(1.8, 0.08);
    for (const e of [-1, 1]) { lay(rect(e * u, -2.4, e * (u - 5.8), 2.4), "paint #4f7396", 0.075); line(e * (u - 5.8), -2.4, e * (u - 5.8), 2.4); s.bar(POST, up(e * (u + 0.3), 0, 0), up(e * (u + 0.3), 0, 3.4), 0.16); s.bar(POST, up(e * (u + 0.3), 0, 3.3), up(e * (u - 1.1), 0, 3.3), 0.1); s.bar("paint #eceae4", up(e * (u - 1.2), -0.9, 3.4), up(e * (u - 1.2), 0.9, 3.4), 0.06, 1.05); }
  } else if (kind === "soccer") {
    lay(r, "plain #4f8a3c", 0.05); for (let k = 0; k < 10; k += 2) lay(rect(-U + (k * U) / 5, -V, -U + ((k + 1) * U) / 5, V), "plain #5a9645", 0.07); const [u, v] = [U - 1.5, V - 1.5], q = min(9.15, v / 3), box = min(16.5, u / 3); frame(u, v); line(0, -v, 0, v); ring(q, 0.1);
    for (const e of [-1, 1]) { line(e * (u - box), -v * 0.6, e * (u - box), v * 0.6); for (const w of [-1, 1]) { line(e * u, w * v * 0.6, e * (u - box), w * v * 0.6); s.bar(W, up(e * u, w * 3, 0), up(e * u, w * 3, 2.4), 0.12); } s.bar(W, up(e * u, -3, 2.4), up(e * u, 3, 2.4), 0.12); }
  } else if (kind === "baseball") {
    // Home is where the two long straight sides meet.
    const k = side.reduce((t, l, j) => { const q = l + side[(j + n - 1) % n]; return q > t[0] ? [q, j] : t; }, [0, 0])[1], h = r[k], to = [r[(k + 1) % n], r[(k + n - 1) % n]].map((p) => { const l = len(h, p); return [(p[0] - h[0]) / l, (p[1] - h[1]) / l]; }), size = min(27.4, min(side[k], side[(k + n - 1) % n]) * 0.42), g = (p, q) => [h[0] + to[0][0] * p + to[1][0] * q, h[1] + to[0][1] * p + to[1][1] * q];
    lay(r, "plain #6a9148", 0.05); lay([h, ...Array.from({ length: 9 }, (_, j) => { const t = (j * PI) / 16; return g(size * 1.5 * cos(t), size * 1.5 * sin(t)); })], "stone #b98a5c", 0.075); lay([g(3, 3), g(size - 2, 3), g(size - 2, size - 2), g(3, size - 2)], "plain #6a9148", 0.095);
    for (const e of [[0, 1], [1, 0]]) lay(strip(g(0, 0), g(e[0] * side[k] * 0.95, e[1] * side[(k + n - 1) % n] * 0.95), 0.12), W, 0.115);
  } else { lay(r, "concrete #9fa09a", 0.05); frame(U - 0.5, V - 0.5); }
  return c;
}
/** Water in a basin with a pale rim. */
function pool(s, outline) { const r = ccw(outline.map(xy)); r.forEach((p, i) => { const q = r[(i + 1) % r.length], up = ([x, y]) => [x, ground(x, y) + 0.12, -y]; s.bar("stone #ded9cd", up(p), up(q), 0.6, 0.3); }); pave(s, r, "paint #4aa6c4", 0.14); return r; }
function courts() {
  const s = shape();
  for (const r of TENNIS) court(s, r, "tennis"); for (const r of BASKET) court(s, r, "basketball"); for (const r of SOCCER) court(s, r, "soccer"); court(s, DIAMOND, "baseball"); court(s, FRONTON, "plain");
  // The pools lie under a high roof on posts: the satellites read 10 m there.
  const c = xy([24.813183, -107.385089]), g = ground(...c), z = -c[1];
  pool(s, [[-14, -9], [14, -9], [14, 9], [-14, 9]].map(([u, v]) => [LAT + (c[1] + v) / KY, LON + (c[0] + u) / KX]));
  for (const u of [-18, -9, 0, 9, 18]) { for (const v of [-15, 15]) s.bar("metal #8c9196", [c[0] + u, g - 0.3, z + v], [c[0] + u, g + 8.4, z + v], 0.35); s.bar("metal #8c9196", [c[0] + u, g + 8.5, z - 15], [c[0] + u, g + 10.2, z], 0.25); s.bar("metal #8c9196", [c[0] + u, g + 10.2, z], [c[0] + u, g + 8.5, z + 15], 0.25); }
  for (const e of [-1, 1]) { const q = [[c[0] - 19.2, g + 8.6, z + e * 16.3], [c[0] + 19.2, g + 8.6, z + e * 16.3], [c[0] + 19.2, g + 10.4, z], [c[0] - 19.2, g + 10.4, z]]; away(s, "metal #dcdfe0", [c[0], g, z], ...q); }
  return s;
}
/** The fairground at the north end of the park: a Ferris wheel, a high deck on scaffolding and red picnic tables. */
function fair() {
  const s = shape(), light = shape(), eye = xy([24.778093, -107.390964]), at = (x, y) => [eye[0] + x, eye[1] + y], [wx, wy] = at(-8, -48), [tx, ty] = at(26, -44), COLORS = ["#c9474a", "#3f69a8", "#d8b13c", "#4d8f5b"], STEEL = "metal #a9adb0";
  for (const [t, fine] of [[s, true], [light, false]]) {
    // The wheel stands about 14 m high and faces the photo.
    const g = ground(wx, wy), R = 5.8, C = g + 8, n = 10, p = (k, r, d) => [wx + r * cos((k * 2 * PI) / n), C + r * sin((k * 2 * PI) / n), -wy + d];
    for (const d of [-0.9, 0.9]) for (let k = 0; k < n; k++) { t.bar(`metal ${COLORS[k % 2]}`, p(k, R, d), p(k + 1, R, d), 0.14); t.bar(`metal ${COLORS[k % 2 ? 1 : 3]}`, p(0, 0, d), p(k, R, d), 0.12); }
    for (const d of [-1.6, 1.6]) for (const e of [-3.4, 3.4]) t.bar("metal #3f69a8", [wx + e, g - 0.2, -wy + d], [wx, C, -wy + d * 0.8], 0.24); t.bar(STEEL, [wx, C, -wy - 1.5], [wx, C, -wy + 1.5], 0.4);
    for (let k = 0; k < n; k++) { const [a, b] = p(k, R, 0), m = `paint ${COLORS[k % 4]}`; t.box(m, a, -wy, 1.1, 1.3, b - 1.5, b - 0.85); t.box("paint #ece9e2", a, -wy, 1.3, 1.5, b + 0.05, b + 0.2); if (fine) for (const e of [-0.5, 0.5]) s.bar(STEEL, [a + e, b - 0.9, -wy], [a + e, b + 0.1, -wy], 0.06); }
    t.box("paint #b8474e", wx, -wy, 7.6, 4, g - 0.2, g + 0.6);
    // The deck on its scaffolding, with a fence around the top.
    const h = ground(tx, ty), H = 15, X = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5], Z = [-4.5, -1.5, 1.5, 4.5];
    t.box("wood #6d5a48", tx, -ty, 15.6, 9.6, h + H, h + H + 0.3);
    for (const x of X) for (const z of Z) if (fine || (Math.abs(x) > 7 && Math.abs(z) > 4)) t.bar(STEEL, [tx + x, h - 0.2, -ty + z], [tx + x, h + H, -ty + z], fine ? 0.09 : 0.4);
    if (fine) { for (let y = 1.8; y < H; y += 1.9) { for (const z of Z) s.bar(STEEL, [tx - 7.5, h + y, -ty + z], [tx + 7.5, h + y, -ty + z], 0.06); for (const x of X) s.bar(STEEL, [tx + x, h + y, -ty - 4.5], [tx + x, h + y, -ty + 4.5], 0.06); }
      for (const z of [-4.5, 4.5]) for (let k = 0; k + 1 < X.length; k++) for (let y = 0; y + 3.8 < H; y += 3.8) s.bar(STEEL, [tx + X[k], h + y, -ty + z], [tx + X[k + 1], h + y + 3.8, -ty + z], 0.05); }
    for (const x of X) for (const z of [-4.7, 4.7]) t.bar("metal #5c6063", [tx + x, h + H, -ty + z], [tx + x, h + H + 2.6, -ty + z], 0.08); for (const y of [0.9, 1.75, 2.6]) { for (const z of [-4.7, 4.7]) t.bar("metal #5c6063", [tx - 7.7, h + H + y, -ty + z], [tx + 7.7, h + H + y, -ty + z], 0.05); for (const x of [-7.7, 7.7]) t.bar("metal #5c6063", [tx + x, h + H + y, -ty - 4.7], [tx + x, h + H + y, -ty + 4.7], 0.05); }
  }
  for (const [x, y] of [[8, -26], [13, -27], [18, -26], [-2, -28], [3, -30]]) { const [a, b] = at(x, y), g = ground(a, b), m = `paint ${x % 2 ? "#a83a3a" : "#3f7a52"}`; s.box(m, a, -b, 1.9, 0.8, g + 0.7, g + 0.78); s.box(m, a, -b, 0.3, 0.6, g - 0.1, g + 0.7); for (const e of [-0.8, 0.8]) { s.box(m, a, -b + e, 1.9, 0.3, g + 0.42, g + 0.48); s.box(m, a, -b + e, 0.2, 0.2, g - 0.1, g + 0.42); } }
  return { s, light, at: at(8, -44) };
}
/** The water slide, on the line that the map gives it, down to its pool. */
function slide() {
  const s = shape(), light = shape(), pts = SLIDE.map(xy), far = [0]; for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + len(pts[i - 1], pts[i])); const total = far.at(-1), g = ground(...pts.at(-1)), h = (i) => max(ground(...pts[i]), g) + 1 + 6.5 * (1 - far[i] / total);
  for (const [t, step] of [[s, 1], [light, 4]]) {
    for (let i = 0; i + step < pts.length; i += step) { const a = pts[i], b = pts[i + step], l = len(a, b) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], q = (p, e, y) => [p[0] + n[0] * e, y, -(p[1] + n[1] * e)]; t.bar("paint #3f8fc0", q(a, 0, h(i)), q(b, 0, h(i + step)), 1.2, 0.14); for (const e of [-0.65, 0.65]) t.bar("paint #57a6d2", q(a, e, h(i) + 0.3), q(b, e, h(i + step) + 0.3), 0.12, 0.65); }
    let next = 0; pts.forEach((p, i) => { if (far[i] < next) return; next = far[i] + 9; t.bar("metal #d9d9d4", [p[0], ground(...p) - 0.3, -p[1]], [p[0], h(i) - 0.05, -p[1]], 0.22); });
    const [x, y] = pts[0], b = ground(x, y), top = h(0); t.box("concrete #b9b3a8", x, -y, 3, 3, top - 0.2, top); for (const e of [-1.3, 1.3]) for (const f of [-1.3, 1.3]) t.bar("metal #8c9196", [x + e, b - 0.3, -y + f], [x + e, top + 1.1, -y + f], 0.16);
  }
  for (const r of POOLS) pool(s, r);
  return { s, light, at: xy([24.77198, -107.38687]) };
}
function diamonds() { const draw = () => { const s = shape(); for (const r of FIELDS) court(s, r, "baseball"); return s; }; return { s: draw(), light: draw(), at: xy([24.77322, -107.38985]) }; }
/** The parking lot in front of the bus station, with its bays. */
function parking() {
  const draw = () => {
    const s = shape(), r = ccw(PARKING.map(xy)), f = turned([24.797861, -107.432323], -69.8), lay = (q, m, h) => pave(s, ccw(q), m, h); lay(r, "concrete #77767a", 0.05);
    for (const v of [-9, 7, 23]) for (let u = -80; u <= 66; u += 2.7) lay(strip(f.flat([u, v - 4.6]), f.flat([u, v + 4.6]), 0.12), "paint #e6e4dc", 0.08);
    return s;
  };
  return { s: draw(), light: draw(), at: xy([24.797861, -107.432323]) };
}

// ---------------------------------------------------------------- the airport
// Lines from OpenStreetMap, read on December 28, 2026. u runs northeast along the terminal, v from the parking lot toward the runway.
const AIR = JSON.parse(readFileSync(new URL("culiacan-airport.json", import.meta.url), "utf8")), HALL = [24.766716, -107.469719];
/** Spots in the airport's own directions, with heights above the ground right there. */
function airport() {
  const f = turned(HALL, 56.8), [x0, y0] = xy(HALL), a = (56.8 * PI) / 180, uv = (p) => { const [x, y] = xy(p), e = x - x0, n = y - y0; return [e * cos(a) + n * sin(a), n * cos(a) - e * sin(a)]; };
  return { ...f, uv, on: (u, v, h) => { const [x, y] = f.flat([u, v]); return [x, ground(x, y) + h, -y]; } };
}
/** A box between two spots of the airport's own directions. */
const block = (t, m, P, u0, v0, u1, v1, h0, h1) => t.skin(m, [h0, h1].map((h) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => P(u, v, h))), { base: h0 > 0.2 });
const pipe = (t, m, P, u, v, r, h0, h1, n = 14, r1 = r) => t.skin(m, [[r, h0], [r1, h1]].map(([q, h]) => Array.from({ length: n }, (_, i) => P(u + q * cos((i / n) * 2 * PI), v + q * sin((i / n) * 2 * PI), h))), { base: h0 > 0.2 });
/** A low palm like the ones beside the terminal: a thick stem and a crown of stiff leaves. */
function palmTuft(s, P, u, v) { s.bar("dull #6b5640", P(u, v, 0), P(u, v, 0.9), 0.45); for (let k = 0; k < 16; k++) { const w = (k / 16) * 2 * PI + u, r = k % 2 ? 1.25 : 0.9, h = k % 2 ? 1.15 : 1.75; s.bar("plain #3f6e35", P(u, v, 0.9), P(u + r * 0.6 * cos(w), v + r * 0.6 * sin(w), h + 0.1), 0.2, 0.05); s.bar("plain #477a3b", P(u + r * 0.6 * cos(w), v + r * 0.6 * sin(w), h + 0.1), P(u + r * cos(w), v + r * sin(w), h - 0.35), 0.14, 0.04); } }
const NUMERALS = { 0: [0, 1, 2, 3, 4, 5], 2: [0, 1, 6, 4, 3] }, STROKES = [[[-1, 2], [1, 2]], [[1, 2], [1, 0]], [[1, 0], [1, -2]], [[1, -2], [-1, -2]], [[-1, -2], [-1, 0]], [[-1, 0], [-1, 2]], [[-1, 0], [1, 0]]];
/** A third of the runway, with the taxiways that lie nearest to it. A model may reach 500 m from its own spot, so one can't hold all of it. */
const runway = (part) => () => {
  const { uv, flat, on } = airport(), GREY = "concrete #5c5d60", W = "paint #ecebe4", Y = "paint #dfb63a", ways = AIR.taxiways.map((q) => q.map(uv)), ends = AIR.runway.map(uv).sort((a, b) => a[0] - b[0]), [S, N] = [ends[0], ends.at(-1)], v = (u) => lerp(S, N, (u - S[0]) / (N[0] - S[0]))[1], cutAt = [S[0], S[0] + 808, S[0] + 1616, N[0]], [u0, u1] = [cutAt[part], cutAt[part + 1]], wide = 45, THR = [S[0], S[0] + 2300], mine = (u) => u >= u0 && u < u1;
  const draw = (fine) => {
    const s = shape(), lay = (r, m, h) => pave(s, ccw(r.map(flat)), m, h), row = (a, b, o0, o1, m, h) => { const [p, q] = [max(a, u0), min(b, u1)]; if (q > p) lay([[p, v(p) + o0], [q, v(q) + o0], [q, v(q) + o1], [p, v(p) + o1]], m, h); };
    for (const e of [-1, 1]) row(u0, u1, e > 0 ? wide / 2 + 3 : -wide / 2 - 60, e > 0 ? wide / 2 + 60 : -wide / 2 - 3, "plain #7d8f55", 0.02); row(u0, u1, -wide / 2 - 3, wide / 2 + 3, "concrete #6a6a6b", 0.05); row(u0, u1, -wide / 2, wide / 2, GREY, 0.06);
    // Taxiways, each as wide as its place in the airport asks for. Lines into single stands stay narrow.
    const AP = AIR.apron.slice(0, -1).map(uv), inApron = ([a, b]) => { let c = false; AP.forEach(([x, y], i) => { const [z, w] = AP.at(i - 1); if (y > b !== w > b && a < ((z - x) * (b - y)) / (w - y) + x) c = !c; }); return c; };
    for (const q of ways) for (let i = 0; i + 1 < q.length; i++) { const [a, b] = [q[i], q[i + 1]], m = lerp(a, b, 0.5); if (!mine(m[0]) || inApron(m) || len(a, b) < 0.3) continue; const l = len(a, b), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = m[1] > 150 ? 21 : m[1] > 40 ? 15 : 9, over = w * 0.22; if (Math.abs(m[1] - v(m[0])) > wide / 2 + 2) lay(strip([a[0] - e[0] * over, a[1] - e[1] * over], [b[0] + e[0] * over, b[1] + e[1] * over], w), "concrete #68686a", 0.045); if (fine) lay(strip(a, b, 0.28), Y, 0.11); }
    // Edges, the dashes down the middle, and at each end the bars, the number and the marks where wheels touch.
    for (const e of [-1, 1]) row(THR[0] + 3, THR[1] - 3, e * (wide / 2 - 1.4) - 0.45, e * (wide / 2 - 1.4) + 0.45, W, 0.1);
    for (let u = THR[0] + 110; u + 30 < THR[1] - 100; u += 50) if (mine(u) && u + 30 <= u1) row(u, u + 30, -0.45, 0.45, W, 0.1);
    THR.forEach((t, end) => { const k = end ? -1 : 1, bar = (a, b, o, w) => { const [p, q] = [t + k * a, t + k * b].sort((x, y) => x - y); row(p, q, o - w / 2, o + w / 2, W, 0.1); };
      for (let i = 0; i < 6; i++) for (const e of [-1, 1]) bar(6, 36, e * (3 + i * 3.1), 1.7); for (const e of [-1, 1]) { bar(300, 345, e * 9, 6); for (const d of [150, 450]) for (let i = 0; i < 2; i++) bar(d, d + 22, e * (8 + i * 3.2), 1.8); }
      if (mine(t + k * 50)) [..."02", ..."20"].slice(end * 2, end * 2 + 2).forEach((c, i) => { for (const n of NUMERALS[c]) { const [p, q] = STROKES[n].map(([x, y]) => [t + k * (50 + y * 2.3), v(t) - k * ((i ? 3.4 : -3.4) + x * 1.7)]); lay(strip(p, q, 0.95), W, 0.105); } }); });
    // The last 124 m to the north lie before the threshold, so yellow arrows cross them.
    for (let u = THR[1] + 14; u < N[0] - 12; u += 28) if (mine(u)) for (const e of [-1, 1]) lay(strip([u, v(u)], [u + 15, v(u) + e * 15], 0.9), Y, 0.1);
    if (!fine) return s;
    for (const q of AIR.holds.map(uv)) if (mine(q[0]) && Math.abs(q[1] - v(q[0])) > 40) for (const [d, dash] of [[-0.9, 0], [-0.45, 0], [0, 1], [0.45, 1]]) for (let k = -10; k < 10; k += dash ? 2 : 20) lay(strip([q[0] + k, q[1] + d], [q[0] + k + (dash ? 1 : 20), q[1] + d], 0.16), Y, 0.115);
    // Low lights along both edges, the four boxes that show pilots their slope, and the windsocks.
    for (let u = Math.ceil(u0 / 60) * 60; u < u1; u += 60) for (const e of [-1, 1]) { s.bar("metal #c9c4a0", on(u, v(u) + e * (wide / 2 + 1.5), 0), on(u, v(u) + e * (wide / 2 + 1.5), 0.35), 0.12); s.bar("lamp #fff3d2", on(u, v(u) + e * (wide / 2 + 1.5), 0.35), on(u, v(u) + e * (wide / 2 + 1.5), 0.5), 0.2); }
    for (const q of AIR.papi.map(uv)) if (mine(q[0])) { s.bar("paint #d8672f", on(q[0] - 0.7, q[1], 0.75), on(q[0] + 0.7, q[1], 0.75), 1, 0.4); for (const e of [-0.5, 0.5]) s.bar("metal #8c9092", on(q[0] + e, q[1], 0), on(q[0] + e, q[1], 0.6), 0.08); }
    for (const q of AIR.windsocks.map(uv)) if (mine(q[0])) { s.bar(W, on(...q, 0), on(...q, 6), 0.12); for (let k = 0; k < 5; k++) s.bar(k % 2 ? W : "paint #dd6a2c", on(q[0] + 0.2 + k * 0.6, q[1], 5.8 - k * 0.07), on(q[0] + 0.8 + k * 0.6, q[1], 5.73 - k * 0.07), 0.75 - k * 0.09); }
    return s;
  };
  const m = [(u0 + u1) / 2, 268]; return { s: draw(true), light: draw(false), at: flat(m) };
};

// ---------------------------------------------------------------- the river park
const RAMP = [[24.814932, -107.38415], [24.814972, -107.384154], [24.81501, -107.384149], [24.815031, -107.384137], [24.815041, -107.384115], [24.815038, -107.384089], [24.815019, -107.384077], [24.814996, -107.384066], [24.81496, -107.384068], [24.814916, -107.384094], [24.814903, -107.384128], [24.814908, -107.384167], [24.814932, -107.384195], [24.814985, -107.384205], [24.815021, -107.384191], [24.815069, -107.384156], [24.815126, -107.384126], [24.81516, -107.384119], [24.815212, -107.384116], [24.815271, -107.384122], [24.815352, -107.38415], [24.815437, -107.3842], [24.815538, -107.384274], [24.815466, -107.384397], [24.815418, -107.384474], [24.815383, -107.384505], [24.815338, -107.38452], [24.815301, -107.38453], [24.815261, -107.384551], [24.815198, -107.384606], [24.815155, -107.384672], [24.815144, -107.384711], [24.815138, -107.384779], [24.815127, -107.384824]];
const ARCHES = [[24.814808, -107.385133], [24.815174, -107.385414], [24.815323, -107.385531], [24.815924, -107.385984]];
const POND = [[24.823001, -107.385371], [24.823056, -107.385459], [24.82325, -107.385336], [24.823392, -107.385192], [24.823332, -107.385092], [24.823128, -107.385232]];
const PLAZA = [[24.812785, -107.405889], [24.812828, -107.405949], [24.812616, -107.406147], [24.812417, -107.406323], [24.812341, -107.406414], [24.812308, -107.406422], [24.812258, -107.406419], [24.812218, -107.406414], [24.812188, -107.406394], [24.812123, -107.406349], [24.812044, -107.406372], [24.81196, -107.406331], [24.811898, -107.406293], [24.811857, -107.406231], [24.81183, -107.406157], [24.811824, -107.406078], [24.811834, -107.405998], [24.811816, -107.405936], [24.812137, -107.405261], [24.812206, -107.405307], [24.812211, -107.405423], [24.81224, -107.405514], [24.812566, -107.405844], [24.812656, -107.405892]];
/** A line of spots with distances, and points beside and above it. */
function route(points) {
  const q = points.map(xy), far = [0]; for (let i = 1; i < q.length; i++) far.push(far[i - 1] + len(q[i - 1], q[i])); const l = far.at(-1);
  const at = (t) => { let i = 1; while (i < q.length - 1 && far[i] < t) i++; const w = far[i] - far[i - 1] || 1, k = (t - far[i - 1]) / w; return { p: lerp(q[i - 1], q[i], k), d: [(q[i][0] - q[i - 1][0]) / w, (q[i][1] - q[i - 1][1]) / w] }; };
  return { l, at, spot: (t) => at(t).p, p: (t, v, h) => { const { p: [x, y], d } = at(t); return [x - d[1] * v, h, -(y + d[0] * v)]; } };
}
const WHITE = "paint #ecebe6";
/** A walkway in the air: its deck, edges and railing along a route, at the height `h(t)`. */
function walkway(t, r, h, half, step, fine) {
  for (let a = 0; a < r.l - 0.1; a += step) { const b = min(a + step, r.l); t.bar("concrete #a9a7a1", r.p(a, 0, h(a) - 0.2), r.p(b, 0, h(b) - 0.2), 2 * half, 0.35); for (const v of [-half, half]) { t.bar(WHITE, r.p(a, v, h(a)), r.p(b, v, h(b)), 0.25, 0.6); if (fine) { s1(t, r, a, b, v, h); } } }
}
const s1 = (t, r, a, b, v, h) => { for (const e of [0.7, 1.15]) t.bar(WHITE, r.p(a, v, h(a) + e), r.p(b, v, h(b) + e), 0.05); t.bar(WHITE, r.p(a, v, h(a)), r.p(a, v, h(a) + 1.15), 0.07); };
/** The white footbridge with steel arches that curl over the path, and the winding ramp that leads to it from Parque Constitución. */
function arches() {
  const s = shape(), light = shape(), r = route(ARCHES), l = r.l, gA = ground(...r.spot(0)), gB = ground(...r.spot(l)), h = (t) => gA + ((gB - gA) * t) / l + 0.3 + 4.2 * sin((PI * min(max(t, 0), l)) / l) ** 0.7, H = 2.6, P = [0.2, 0.53, 0.83].map((k) => k * l);
  const curve = (a, b, low0, low1, top) => (t) => { const k = (t - a) / (b - a); return h(t) + low0 + (low1 - low0) * k + (top - (low0 + low1) / 2) * 4 * k * (1 - k); };
  const spans = [[2, P[0] + 14, 0.8, -1, 3.6], [P[0] - 2, P[1] + 6, -2.4, -1, 5.4], [P[1] - 6, P[2] + 2, -1, -2.4, 5.4], [P[2] - 14, l - 2, -1, 0.8, 3.6]];
  for (const [t, fine] of [[s, true], [light, false]]) {
    walkway(t, r, h, H - 0.4, fine ? 3 : 9, fine);
    for (const [a, b, l0, l1, top] of spans) {
      const c = curve(a, b, l0, l1, top), n = fine ? 18 : 8;
      for (const v of [-H, H]) for (let k = 0; k < n; k++) { const x = a + ((b - a) * k) / n, y = a + ((b - a) * (k + 1)) / n; t.bar(WHITE, r.p(x, v, c(x)), r.p(y, v, c(y)), 0.5, 0.75); }
      for (let x = a + 3; x < b - 2; x += fine ? 3.4 : 10) if (c(x) > h(x) + 0.8) { for (const v of [-H, H]) t.bar(WHITE, r.p(x, v, h(x)), r.p(x + 0.8, v, c(x + 0.8)), 0.22); if (c(x) > h(x) + 3.2) t.bar(WHITE, r.p(x, -H, c(x)), r.p(x, H, c(x)), 0.3, 0.3); }
    }
    for (const x of P) { const g = ground(...r.spot(x)) - 3; t.skin("concrete #dcdad4", [[g, 1.5, 2.2], [h(x) - 2.6, 1.3, 2.1], [h(x) - 0.9, 2.4, 3]].map(([y, a, b]) => [r.p(x - a, -b, y), r.p(x + a, -b, y), r.p(x + a, b, y), r.p(x - a, b, y)]), { base: true }); }
    // The ramp climbs its loop, crosses the avenue and comes down along the river.
    const w = route(RAMP), up = (t) => { const k = t < 84 ? t / 84 : t < 116 ? 1 : max(0, 1 - (t - 116) / 74); return 5.8 * k * k * (3 - 2 * k); }, base = (t) => ground(...w.spot(t)), y = (t) => { let m = 0, n = 0; for (let e = -12; e <= 12; e += 6) { m += base(min(max(t + e, 0), w.l)); n++; } return m / n + 0.25 + up(t); };
    walkway(t, w, y, 1.9, fine ? 2.5 : 6, fine); for (let x = 14; x < w.l - 8; x += 13) if (up(x) > 1 && !(x > 86 && x < 114)) t.bar("concrete #c9c6bf", [w.spot(x)[0], base(x) - 0.5, -w.spot(x)[1]], [w.spot(x)[0], y(x) - 0.3, -w.spot(x)[1]], 0.8);
  }
  // Placed from the bank: over the river it would stand on the water, 5 m too high.
  return { s, light, at: r.spot(1) };
}
// The map's own path runs level across this one, at the height in `road` below.
const BIMODAL = [[24.8119761, -107.3986711], [24.8133991, -107.3988943]], DECK1 = Math.round(max(...[[24.8119761, -107.3986711], [24.8133991, -107.3988943]].map((q) => ground(...xy(q)))) * 10 + 5) / 10;
/** The Puente Bimodal: three pairs of leaning masts with cables. */
function bimodal(line = BIMODAL, DECK = DECK1, masts = [[0.09, 14], [0.52, 15.5], [0.89, 13]]) {
  const s = shape(), light = shape(), r = route(line), B = "paint #dfe4ea";
  for (const [t, fine] of [[s, true], [light, false]]) {
    t.bar("concrete #a9a7a1", r.p(0, 0, DECK - 0.55), r.p(r.l, 0, DECK - 0.55), 4.6, 0.5); for (const v of [-2.5, 2.5]) { t.bar(WHITE, r.p(0, v, DECK - 0.2), r.p(r.l, v, DECK - 0.2), 0.3, 0.7); if (fine) { for (const e of [0.5, 0.85, 1.2]) s.bar(B, r.p(0, v, DECK + e), r.p(r.l, v, DECK + e), 0.05); for (let x = 1; x < r.l; x += 2.5) s.bar(B, r.p(x, v, DECK), r.p(x, v, DECK + 1.2), 0.07); } }
    for (const [x, tall] of masts.map(([k, m]) => [k * r.l, m])) {
      const g = ground(...r.spot(x)) - 3; t.skin("concrete #d9d7d0", [[g, 1.3, 3.2], [DECK - 1, 2, 4.2]].map(([y, a, b]) => [r.p(x - a, -b, y), r.p(x + a, -b, y), r.p(x + a, b, y), r.p(x - a, b, y)]), { base: true });
      for (const v of [-1, 1]) for (const e of [-1, 1]) {
        const top = r.p(x + e * 1.9, v * 4.1, DECK + tall - (e > 0 ? 1.6 : 0)); t.bar(B, r.p(x + e * 0.7, v * 3.3, DECK - 1), top, fine ? 0.62 : 0.8);
        for (const k of fine ? [7, 13, 19, 25, 31] : [16, 30]) { const to = x + e * k; if (to > 0 && to < r.l) t.bar("metal #c9cdd1", r.p(x + e * (1.9 - k / 40), v * 4, DECK + tall - 1.8 - (31 - k) / 9), r.p(to, v * 2.6, DECK), fine ? 0.06 : 0.16); }
      }
    }
  }
  return { s, light, at: r.spot(1) };
}
/** The round square of the flagpole, where the two rivers meet: paving, lawns between the paths, and the fountains' pool toward the water. */
function meeting() {
  const draw = () => {
    const s = shape(), [x, y] = xy([24.8121367, -107.4060083]), edge = ccw(PLAZA.map(xy)), at = (deg, m) => [x + m * cos((deg * PI) / 180), y + m * sin((deg * PI) / 180)], wedge = (a, b, r0, r1) => { const n = max(2, Math.round((b - a) / 9)), k = (r) => Array.from({ length: n + 1 }, (_, i) => at(a + ((b - a) * i) / n, r)); return ccw([...k(r1), ...k(r0).reverse()]); };
    pave(s, edge, "stone #c9b7a4", 0.05); for (const [a, b] of [[142, 170], [276, 306]]) pave(s, wedge(a, b, 9, 26), "plain #5f8f45", 0.09);
    for (const [a, b, r0, r1] of [[52, 128, 9, 38]]) pave(s, wedge(a, b, r0, r1), "plain #5f8f45", 0.09); pave(s, wedge(-32, 34, 9, 38), "plain #5f8f45", 0.09);
    const water = wedge(176, 270, 10, 25); pave(s, water, "paint #4a9bb3", 0.12); water.forEach((p, i) => { const q = water[(i + 1) % water.length], up = ([a, b]) => [a, ground(a, b) + 0.2, -b]; s.bar("stone #a5604f", up(p), up(q), 0.5, 0.5); });
    pave(s, Array.from({ length: 24 }, (_, i) => at(i * 15, 7)), "stone #e2dacb", 0.1); for (let i = 0; i < 12; i++) pave(s, ccw([at(i * 30, 4), at(i * 30 + 15, 7), at(i * 30 - 15, 7)]), "stone #a5604f", 0.13);
    for (let i = 0; i < 9; i++) { const [a, b] = at(181 + i * 10.5, 18), g = ground(a, b); s.skin("glass #dff1f6", [round(0.16, g, 6, a, -b), round(0.08, g + 3.2, 6, a, -b)]); }
    return s;
  };
  return { s: draw(), light: draw(), at: xy([24.8121367, -107.4060083]) };
}
/** The lily pond of the botanical garden, in its stone rim. */
function lilies() {
  const draw = () => { const s = shape(), r = ccw(POND.map(xy)), c = [r.reduce((t, p) => t + p[0], 0) / r.length, r.reduce((t, p) => t + p[1], 0) / r.length]; pave(s, r.map((p) => lerp(c, p, 1.16)), "stone #b48f7c", 0.05); pave(s, r, "paint #3f6a63", 0.09);
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], up = ([x, y]) => [x, ground(x, y) + 0.2, -y]; s.bar("stone #9d8b7b", up(p), up(q), 0.45, 0.3); });
    for (let k = 0; k < 70; k++) { const i = k % r.length, m = lerp(r[i], r[(i + 1) % r.length], (k * 0.618) % 1), p = lerp(c, m, 0.25 + 0.65 * ((k * 0.381) % 1)); pave(s, Array.from({ length: 7 }, (_, j) => [p[0] + 0.5 * cos((j * 2 * PI) / 7), p[1] + 0.5 * sin((j * 2 * PI) / 7)]), k % 5 ? "plain #5c9147" : "plain #7fae57", 0.12); } return s; };
  return { s: draw(), light: draw(), at: POND.map(xy)[0] };
}
/** Running tracks, courts and pools of the sports grounds that have a name on the map. */
const GROUNDS = JSON.parse(readFileSync(new URL("./culiacan-courts.json", import.meta.url), "utf8"));
const grounds = ({ courts, tracks, pools }) => () => {
  const draw = () => { const s = shape();
    for (const line of tracks) { const r = ccw(line.map(xy)); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; pave(s, ccw(strip(p, q, 7.5)), "paint #a9553f", 0.09); for (const o of [-2.5, 0, 2.5]) { const l = len(p, q), n = [(-(q[1] - p[1]) / l) * o, ((q[0] - p[0]) / l) * o]; pave(s, ccw(strip([p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], 0.1)), "paint #f0efe9", 0.12); } }); }
    for (const [kind, line] of courts) court(s, line, kind); for (const line of pools) pool(s, line); return s; };
  const all = [...courts.map((c) => c[1]), ...tracks, ...pools].flat().map(xy); return { s: draw(), light: draw(), at: [0, 1].map((k) => (min(...all.map((p) => p[k])) + max(...all.map((p) => p[k]))) / 2) };
};

// ---------------------------------------------------------------- Aguaruto
/** Outlines and heights, as [latitude, longitude]: plots and streets from OpenStreetMap, roofs and tombs from Overture Maps, and the highway's medians from INEGI. */
const TOWN = JSON.parse(readFileSync(new URL("./culiacan-aguaruto.json", import.meta.url), "utf8"));
const midOf = (r) => [0, 1].map((k) => r.reduce((t, p) => t + p[k], 0) / r.length), grown = (r, m) => { const c = midOf(r); return r.map((p) => { const l = len(c, p); return lerp(c, p, (l + m) / l); }); };
/** Walls straight up from a ring, with a thin slab for a roof. */
function hut(t, ring, high, wall, roof, eave = 0.12) {
  const r = ccw(ring), g = Math.min(...r.map((p) => ground(...p))), top = Math.max(...r.map((p) => ground(...p))) + high, at = (q, h) => q.map(([x, y]) => [x, h, -y]);
  t.skin(wall, [at(r, g - 0.3), at(r, top)]); t.skin(roof, [at(grown(r, eave), top), at(grown(r, eave), top + 0.14)], { base: true });
}
/** The town's square: walks to the middle, beds with a curb, and the kiosk. The high roof beside it is the map's own plain block. */
function townSquare() {
  const draw = (fine) => {
    const s = shape(), edge = ccw(TOWN.plaza.map(xy)), c = midOf(ccw(TOWN.kiosk.map(xy))), roof = ccw(TOWN.roof.map(xy)), shade = midOf(roof), g = ground(...c), z = -c[1], n = edge.length, PATH = "stone #c4b49c", IRON = "metal #3b4a45", oct = (r, h) => round(r, g + h, 8, c[0], z);
    pave(s, edge, PATH, 0.05);
    // A bed in each quarter, except under the high roof.
    edge.forEach((p, i) => { const q = edge[(i + 1) % n], m = lerp(p, q, 0.5), before = lerp(edge[(i + n - 1) % n], p, 0.5); for (const tri of [[p, m, c]]) { const r = inset(ccw([lerp(tri[0], c, 0.04), tri[1], lerp(c, tri[1], 0.24), lerp(c, tri[0], 0.2)]), 1.7); if (r.length > 2 && Math.abs(area(r)) > 20 && len(midOf(r), shade) > 19) bed(s, r); } const r = inset(ccw([lerp(p, c, 0.04), lerp(c, p, 0.2), lerp(c, before, 0.24), before]), 1.7); if (r.length > 2 && Math.abs(area(r)) > 20 && len(midOf(r), shade) > 19) bed(s, r); });
    pave(s, Array.from({ length: 20 }, (_, i) => [c[0] + 7.5 * cos((i * PI) / 10), c[1] + 7.5 * sin((i * PI) / 10)]), "stone #b3a288", 0.08);
    // The kiosk: a base with steps, eight posts, a railing and a low roof.
    s.skin("stone #d9cdb6", [oct(3.7, -0.3), oct(3.6, 0.9)], { base: true }); for (let k = 0; k < 4; k++) s.box("stone #cbbfa8", c[0] + 3.5 + (4 - k) * 0.17, z, (4 - k) * 0.34, 1.7, g - 0.1, g + 0.22 * (k + 1));
    const post = oct(3.3, 0); post.forEach(([a, , b], i) => { s.bar("paint #e9e6dc", [a, g + 0.9, b], [a, g + 3.7, b], 0.18); const [d, , e] = post[(i + 1) % 8]; if (i && i !== 7) { for (const h of [1.1, 1.75]) s.bar(IRON, [a, g + h, b], [d, g + h, e], 0.06); if (fine) for (let k = 1; k < 9; k++) s.bar(IRON, [a + ((d - a) * k) / 9, g + 1.1, b + ((e - b) * k) / 9], [a + ((d - a) * k) / 9, g + 1.75, b + ((e - b) * k) / 9], 0.035); } });
    s.skin("paint #e9e6dc", [oct(3.95, 3.65), oct(3.95, 3.9)], { base: true, cap: false }); s.skin("metal #9c5342", [oct(4.05, 3.9), oct(0.5, 5.2), oct(0.1, 5.9)]);
    if (fine) for (let k = 0; k < 8; k++) { const t = (k * PI) / 4 + PI / 8; bench(s, [c[0] + 6.6 * cos(t), c[1] + 6.6 * sin(t)], [-sin(t), cos(t)]); }
    // Lamps and benches along the walks, turned toward the kiosk.
    for (const e of edge.flatMap((p, i) => [p, lerp(p, edge[(i + 1) % n], 0.5)])) { const l = len(c, e), d = [(e[0] - c[0]) / l, (e[1] - c[1]) / l], o = [-d[1], d[0]]; for (const at of [13, 23, 33]) { const p = [c[0] + d[0] * at + o[0] * 1.5, c[1] + d[1] * at + o[1] * 1.5], b = [c[0] + d[0] * (at + 4) - o[0] * 1.45, c[1] + d[1] * (at + 4) - o[1] * 1.45]; if (at > l - 4 || len(p, shade) < 17) continue; if (at !== 23) { const h = ground(...p); s.skin(IRON, [round(0.13, h, 6, p[0], -p[1]), round(0.06, h + 0.7, 6, p[0], -p[1]), round(0.05, h + 3.3, 6, p[0], -p[1])]); s.skin("lamp #ffe9bd", [round(0.1, h + 3.3, 6, p[0], -p[1]), round(0.2, h + 3.5, 6, p[0], -p[1]), round(0.05, h + 3.75, 6, p[0], -p[1])]); } if (fine && len(b, shade) > 17) bench(s, b, d); } }
    return s;
  };
  return { s: draw(true), light: draw(false), at: midOf(TOWN.plaza.map(xy)) };
}
/** Meters east and north of the town's middle, as the outlines below were read. */
const inTown = ([x, y]) => xy([24.7785 + y / 111320, -107.5072 + x / 101050]);
/** A front seen straight on: `a` meters to the right along it, `h` up, and `o` out toward the viewer. */
function front(from, to) {
  const [p, q] = [from, to].map(inTown), l = len(p, q), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], g = Math.max(ground(...p), ground(...q)), spot = (a, o) => [p[0] + u[0] * a + u[1] * o, p[1] + u[1] * a - u[0] * o];
  return { l, g, spot, at: (a, h, o = 0) => { const [x, y] = spot(a, o); return [x, g + h, -y]; } };
}
const rect = (a, b, h, k) => [[a, h], [b, h], [b, k], [a, k]], arch = (c, w, h, k, n = 8) => [[c - w / 2, h], [c + w / 2, h], ...Array.from({ length: n + 1 }, (_, i) => [c + (w / 2) * cos((i * PI) / n), k - w / 2 + (w / 2) * sin((i * PI) / n)])];
/** Panteón Aguaruto: each tomb and small chapel where the open outlines have it. */
function cemetery() {
  const WALLS = ["#efece4", "#e6e0d2", "#dfe6e6", "#ead9cf", "#d9d5cb", "#c9dbe0"], draw = () => {
    const s = shape(); pave(s, ccw(TOWN.cemetery.map(xy)), "stone #b8ab92", 0.04);
    TOWN.tombs.forEach(([high, line], i) => { const r = line.map(xy), size = Math.abs(area(r)), wall = WALLS[(i * 7) % WALLS.length]; if (r.length < 3) return; hut(s, r, high, `${i % 3 ? "paint" : "stone"} ${wall}`, i % 4 ? "stone #cfcabd" : "stone #a9705a"); if (high > 1.9 && size > 9) { const c = midOf(r), g = ground(...c) + high; s.bar("paint #f1efe8", [c[0], g, -c[1]], [c[0], g + 0.95, -c[1]], 0.09); s.bar("paint #f1efe8", [c[0] - 0.28, g + 0.65, -c[1]], [c[0] + 0.28, g + 0.65, -c[1]], 0.09); } });
    return s;
  };
  return { s: draw(), light: draw(), at: midOf(TOWN.cemetery.map(xy)) };
}
/** The Centro de Atención Múltiple: its buildings and its court. */
function schoolYard() {
  const draw = (fine) => {
    const s = shape(); pave(s, ccw(TOWN.school.map(xy)), "stone #b9ad97", 0.04);
    for (const [high, line] of TOWN.halls) {
      const r = ccw(line.map(xy)); if (high < 1.5) { if (Math.abs(area(r)) > 300) { pave(s, r, "concrete #9fa09a", 0.07); } continue; }
      const tall = max(3, min(high, 5)); hut(s, r, tall, "paint #e7dcc4", "concrete #cfcabf", 0.35);
      if (fine) r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = len(p, q), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], o = [d[1] * 0.06, -d[0] * 0.06], g = ground(...lerp(p, q, 0.5)); for (let k = 0; k < floor(l / 2.8); k++) { const u = (k + 0.5) * (l / floor(l / 2.8)), at = (e, h) => [p[0] + d[0] * (u + e) + o[0], g + h, -(p[1] + d[1] * (u + e) + o[1])]; s.quad("glass #51606a", at(-0.8, 1), at(0.8, 1), at(0.8, 2.2), at(-0.8, 2.2)); } });
    }
    return s;
  };
  return { s: draw(true), light: draw(false), at: midOf(TOWN.school.map(xy)) };
}
/** A planted median: grass inside a curb. */
function median(s, ring, curb = "concrete #d8d4c9", green = "plain #648a48") { const r = ccw(ring); pave(s, r, green, 0.2); r.forEach((p, i) => { const q = r[(i + 1) % r.length], n = max(1, Math.round(len(p, q) / 12)); for (let k = 0; k < n; k++) { const a = lerp(p, q, k / n), b = lerp(p, q, (k + 1) / n); if (len(a, b) > 0.05) s.bar(curb, [a[0], ground(...a) + 0.1, -a[1]], [b[0], ground(...b) + 0.1, -b[1]], 0.18, 0.34); } }); }
/** The strip between the two roadways of Avenida Adolfo López Mateos, open where streets cross. */
function avenue() {
  const draw = () => {
    const s = shape(), one = route(TOWN.lanes[0]), two = route([...TOWN.lanes[1]].reverse()), gaps = TOWN.crossings.map(xy), mid = (t) => lerp(one.spot(one.l * t), two.spot(two.l * t), 0.5), N = Math.round(one.l / 4); let run = [];
    const lay = () => { for (let i = 0; i + 1 < run.length; i++) pave(s, ccw(strip(run[i], run[i + 1], 1.5)), "plain #648a48", 0.2); if (run.length > 1) for (const v of [-0.8, 0.8]) for (let i = 0; i + 1 < run.length; i++) { const [a, b] = strip(run[i], run[i + 1], Math.abs(v) * 2), [, , e, f] = strip(run[i], run[i + 1], Math.abs(v) * 2), [p, q] = v > 0 ? [a, f] : [b, e]; s.bar("concrete #d8d4c9", [p[0], ground(...p) + 0.1, -p[1]], [q[0], ground(...q) + 0.1, -q[1]], 0.18, 0.34); } run = []; };
    for (let i = 2; i <= N - 2; i++) { const p = mid(i / N); if (len(one.spot((one.l * i) / N), p) < 2.2 || gaps.some((q) => len(p, q) < 9)) lay(); else run.push(p); } lay(); return s;
  };
  return { s: draw(), light: draw(), at: xy(TOWN.lanes[0][2]) };
}
/** The highway's medians. One model may reach 500 m, so the west and the east half are two. */
const highway = (side) => () => { const x0 = xy([24.7733, -107.5094])[0], mine = TOWN.medians.filter((m) => midOf(m.ring.map(xy))[0] > x0 === (side === "east")), draw = () => { const s = shape(); for (const { ring } of mine) { const r = ring.map(xy).filter((p, i, a) => len(p, a[(i + 1) % a.length]) > 0.3); if (r.length > 2) median(s, r); } return s; }; return { s: draw(), light: draw(), at: midOf([min, max].map((f) => [0, 1].map((k) => f(...mine.flatMap((m) => m.ring).map((q) => xy(q)[k]))))) }; };
function townDiamond() { const draw = () => { const s = shape(); court(s, TOWN.diamond, "baseball"); return s; }; return { s: draw(), light: draw(), at: midOf(TOWN.diamond.map(xy)) }; }

// ---------------------------------------------------------------- Parque Las Riberas: its paths, lamps and playgrounds
/** Paths, footbridges, benches and playgrounds along both rivers, from OpenStreetMap. */
const RIVER = JSON.parse(readFileSync(new URL("./culiacan-river.json", import.meta.url), "utf8"));
/** The park is over 3 km long, and one model may reach 500 m, so each stretch around a spot is its own. */
const STRETCH = { isla: [2080, 1330], sauces: [2480, 1520], centro: [3000, 1550], malecon: [3560, 1650], oriente: [4080, 1950], humaya: [1900, 1800], "humaya-medio": [2080, 2500], "humaya-norte": [2200, 3300] };
const stretchOf = (p) => Object.entries(STRETCH).reduce((a, [k, q]) => { const d = len(p, q); return d < a[1] ? [k, d] : a; }, ["", Infinity])[0];
/** Rounds the corners of a line. */
const eased = (line, times) => { for (let n = 0; n < times; n++) line = [line[0], ...line.slice(1).flatMap((q, i) => [lerp(line[i], q, 0.25), lerp(line[i], q, 0.75)]), line.at(-1)]; return line.filter((p, i, a) => !i || len(p, a[i - 1]) > 0.4); };
/** A line of spots in meters, with points at a distance along it and to its left. */
function track(q) {
  const far = [0]; for (let i = 1; i < q.length; i++) far.push(far[i - 1] + len(q[i - 1], q[i]));
  const side = q.map((p, i) => { const a = q[max(0, i - 1)], b = q[min(q.length - 1, i + 1)], l = len(a, b); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  return { l: far.at(-1), q, side, far, at: (t, o = 0) => { let i = 1; while (i < q.length - 1 && far[i] < t) i++; const k = min(1, max(0, (t - far[i - 1]) / (far[i] - far[i - 1] || 1))), p = lerp(q[i - 1], q[i], k), n = lerp(side[i - 1], side[i], k); return [p[0] + n[0] * o, p[1] + n[1] * o]; } };
}
const PATHS = { ride: { half: 2.5, top: "concrete #47474b", ease: 2 }, spur: { half: 1.5, top: "concrete #55555a", ease: 1 }, stone: { half: 1.75, top: "stone #b8a48e", ease: 1 }, walk: { half: 1.6, top: "concrete #8f8a82", ease: 1 } };
const up3 = ([x, y], h = 0) => [x, ground(x, y) + h, -y];
/** The park's lamp: a white post with one short arm. Every third one carries a litter bin, as the photos show. */
function parkLamp(s, p, q, bin) {
  const W = "paint #e9e9e6", l = len(p, q) || 1, e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], arm = (k, h) => { const b = up3(p); return [b[0] + e[0] * k, b[1] + h, b[2] - e[1] * k]; };
  s.bar(W, arm(0, 0), arm(0, 5.4), 0.13); s.bar(W, arm(0, 5.35), arm(0.75, 5.45), 0.08); s.bar(W, arm(0.7, 5.47), arm(1.3, 5.5), 0.26, 0.09); s.bar("lamp #fff3da", arm(0.75, 5.41), arm(1.25, 5.43), 0.2, 0.04);
  if (bin) s.bar("metal #7d8285", arm(-0.32, 0.75), arm(-0.32, 1.35), 0.42);
}
/** The climbing frame of the photos: a yellow and red tower with a pointed roof, a bridge, and two slides. */
function climbing(s, [x, y]) {
  const g = ground(x, y), P = (a, b, h) => [x + a, g + h, -(y + b)], Y = "paint #e8b21f", R = "paint #c5362c";
  for (const [a, h] of [[0, 1.5], [3.4, 1.2]]) { for (const [i, j] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) s.bar(R, P(a + i, j, 0), P(a + i, j, h + 1.9), 0.12); s.bar(Y, P(a - 0.75, 0, h), P(a + 0.75, 0, h), 1.5, 0.1); for (const b of [-0.72, 0.72]) s.bar(Y, P(a - 0.7, b, h + 0.45), P(a + 0.7, b, h + 0.45), 0.05, 0.7); s.skin(a ? R : Y, [[0.95, h + 1.9], [0.06, h + 2.8]].map(([r, k]) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([i, j]) => P(a + i, j, k))), { base: true }); }
  s.bar(R, P(0.7, 0, 1.45), P(2.7, 0, 1.2), 0.9, 0.08); for (const b of [-0.45, 0.45]) s.bar(Y, P(0.7, b, 2.1), P(2.7, b, 1.9), 0.06);
  for (const [a, b, h, c] of [[-0.7, 0, 1.5, Y], [4.1, 0, 1.2, R]]) { const k = a < 0 ? -1 : 1, to = P(a + k * 2.6, b, 0.25); s.bar(c, P(a, b, h), to, 0.6, 0.06); for (const o of [-0.3, 0.3]) s.bar(c, P(a, b + o, h + 0.14), P(a + k * 2.6, b + o, 0.39), 0.05, 0.22); }
}
/** The skate park: a painted slab with a bank, four steps, a rail and a quarter pipe under a barred fence. */
function skating(s, light, at, toward) {
  const l = len(at, toward), u = [(toward[0] - at[0]) / l, (toward[1] - at[1]) / l], n = [-u[1], u[0]], q = (a, b) => [at[0] + n[0] * a + u[0] * b, at[1] + n[1] * a + u[1] * b], g = max(...[[-12, -7], [12, -7], [12, 7], [-12, 7]].map((c) => ground(...q(...c)))), P = (a, b, h) => { const [x, y] = q(a, b); return [x, g + h, -y]; };
  const block = (t, m, a0, a1, b0, b1, h0, c0 = a0, c1 = a1, d0 = b0, d1 = b1) => t.skin(m, [[[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => P(a, b, 0.1)), [[c0, d0], [c1, d0], [c1, d1], [c0, d1]].map(([a, b]) => P(a, b, h0))].map((r) => (area(r.map((p) => [p[0], -p[2]])) > 0 ? r : [...r].reverse())), { base: true });
  for (const t of [s, light]) { t.skin("concrete #9d958c", [-0.5, 0.12].map((h) => { const r = [[-12, -7], [12, -7], [12, 7], [-12, 7]].map(([a, b]) => P(a, b, h)); return area(r.map((p) => [p[0], -p[2]])) > 0 ? r : [...r].reverse(); })); block(t, "paint #c98b86", -3, 3, -3, 3, 1.05, -1.8, 1.8, -1.2, 3); }
  const TONES = ["#c46d62", "#5f9db3", "#d8a23c", "#7a8f86", "#b7786f", "#4d7f9c", "#cfc2ae"];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) { const c = [-11 + i * 2, -6 + j * 2], r = 0.95 + ((i * 7 + j * 5) % 3) * 0.16, ring = Array.from({ length: 5 }, (_, k) => { const w = (k / 5) * 2 * PI + i + j * 2; return [min(11.9, max(-11.9, c[0] + r * 1.15 * cos(w))), min(6.9, max(-6.9, c[1] + r * 1.15 * sin(w)))]; }), up = ring.map(([a, b]) => P(a, b, 0.135 + ((i + j) % 2) * 0.004)); const face = area(up.map((p) => [p[0], -p[2]])) > 0 ? up : [...up].reverse(); for (let k = 2; k < face.length; k++) s.tri(`paint ${TONES[(i * 3 + j * 4) % TONES.length]}`, face[0], face[k - 1], face[k]); }
  for (let k = 0; k < 4; k++) { block(s, "paint #2f7a45", 3, 4.4, -1.2 + k * 0.5, 3, 0.28 + k * 0.25); block(s, "paint #b23a2c", 4.4, 5.8, -1.2 + k * 0.5, 3, 0.28 + k * 0.25); }
  s.bar("metal #3a3d40", P(1.2, -3, 0.75), P(1.2, 0.4, 1.8), 0.07); for (const [b, h] of [[-3, 0.1], [-1.2, 1.05], [0.4, 1.05]]) s.bar("metal #3a3d40", P(1.2, b, h), P(1.2, b, b < -2 ? 0.75 : b < 0 ? 1.3 : 1.8), 0.06);
  for (const t of [s, light]) block(t, "paint #a8656c", -4, 4, 4, 6.6, 2, -4, 4, 5.4, 6.6);
  s.bar("paint #3d86a6", P(-4, 6.5, 3.35), P(4, 6.5, 3.35), 0.08, 0.35); s.bar("paint #3d86a6", P(-4, 6.5, 2.1), P(4, 6.5, 2.1), 0.08, 0.14); for (let a = -4; a <= 4; a += 0.4) s.bar("paint #3d86a6", P(a, 6.5, 2), P(a, 6.5, 3.3), 0.05);
}
const riverside = (name) => () => {
  const s = shape(), light = shape(), mine = (p) => stretchOf(p) === name, rides = [];
  for (const { kind, line } of RIVER.paths) {
    const { half, top, ease } = PATHS[kind], r = track(eased(line.map(xy), ease)), n = r.q.length - 1, here = (t) => mine(r.at(t));
    const lay = (t, i, a, b, m, h) => { const e = (j, o) => [r.q[j][0] + r.side[j][0] * o, r.q[j][1] + r.side[j][1] * o]; pave(t, ccw([e(i, a), e(i + 1, a), e(i + 1, b), e(i, b)]), m, h); };
    if (kind === "ride") rides.push(r);
    for (let i = 0; i < n; i++) if (mine(lerp(r.q[i], r.q[i + 1], 0.5))) {
      for (const t of [s, light]) lay(t, i, -half, half, top, 0.08);
      if (kind === "ride") { for (const [a, b] of [[-0.17, -0.06], [0.06, 0.17], [-half, -half + 0.12], [half - 0.12, half]]) lay(s, i, a, b, "paint #dba02b", 0.11); lay(light, i, -0.3, 0.3, "paint #b98f3c", 0.11); }
      else if (kind === "stone") for (const e of [-1, 1]) lay(s, i, e * half - (e > 0 ? 0.22 : 0), e * half + (e > 0 ? 0 : 0.22), "stone #8f7561", 0.1);
    }
    if (kind === "ride") for (let t = 2; t < r.l - 3; t += 7) if (here(t)) for (const o of [-1.25, 1.25]) pave(s, ccw(strip(r.at(t, o), r.at(t + 2.2, o), 0.12)), "paint #e6e5df", 0.112);
    if (kind !== "spur") for (let t = 10, k = 0; t < r.l - 4; t += 32, k++) if (here(t)) { const e = k % 2 ? 1 : -1; parkLamp(s, r.at(t, e * (half + 0.9)), r.at(t), k % 3 === 0); }
  }
  /** The nearest spot of the cycle paths, so a bench looks at them. */
  const nearest = (p) => rides.flatMap((r) => r.q).reduce((a, q) => (len(q, p) < len(a, p) ? q : a));
  for (const b of RIVER.benches.map(xy)) if (mine(b)) { const q = nearest(b), l = len(b, q) || 1, d = [(q[0] - b[0]) / l, (q[1] - b[1]) / l], p = l < 4 ? [q[0] - d[0] * 4, q[1] - d[1] * 4] : b; bench(s, p, [d[1], -d[0]], "concrete #b9b2a6"); }
  const play = xy(RIVER.playground), skate = xy(RIVER.skatepark);
  if (mine(play)) { const q = nearest(play), l = len(play, q) || 1, p = [q[0] + ((play[0] - q[0]) / l) * max(l, 9), q[1] + ((play[1] - q[1]) / l) * max(l, 9)]; pave(s, Array.from({ length: 16 }, (_, i) => [p[0] + 1.6 + 6.5 * cos((i * PI) / 8), p[1] + 5 * sin((i * PI) / 8)]), "dull #c9ab7c", 0.07); climbing(s, p); }
  if (mine(skate)) skating(s, light, skate, [skate[0] + 30, skate[1] - 12]);
  // Footbridges to the island in the Tamazula.
  if (name === "isla") for (const [k, rise] of [["oraba", 3.4], ["orabaSouth", 2.6], ["stairs", 5]]) {
    const r = route(RIVER.bridges[k]), a = ground(...r.spot(0)), b = ground(...r.spot(r.l)), h = (t) => a + ((b - a) * t) / r.l + 0.3 + rise * min(1, min(t, r.l - t) / 16);
    for (const [t, fine] of [[s, true], [light, false]]) { walkway(t, r, h, 1.3, fine ? 3 : 9, fine); for (let x = 14; x < r.l - 8; x += 14) { const [p, q] = r.spot(x); t.bar("concrete #c9c6bf", [p, min(ground(p, q), a, b) - 3, -q], [p, h(x) - 0.3, -q], 0.8); } }
  }
  return { s, light, at: STRETCH[name] };
};
/** The footbridge over the Humaya, the sister of Puente Bimodal: the aerial photos show the same white masts, here in four pairs. */
const HUMAYA = RIVER.bridges.humaya, DECK2 = Math.round((max(...HUMAYA.map((q) => ground(...xy(q)))) + 0.6) * 10) / 10;

// ---------------------------------------------------------------- Las Quintas: its planted medians
/** Medians from INEGI, and outlines of the prison's blocks from Overture Maps. */
const DISTRICTS = JSON.parse(readFileSync(new URL("./culiacan-districts.json", import.meta.url), "utf8"));
/** The planted medians of Bulevar Xicoténcatl, in two models because one may reach 500 m. */
const xicotencatl = (north) => () => {
  const mine = DISTRICTS.medians.map((m) => m.map(xy)).filter((r) => { const [x, y] = midOf(r); return x > 4430 && x < 4720 && y > 740 && y < 2230 && y > 1470 === north; }).map((r) => r.filter((p, i, a) => len(p, a[(i + 1) % a.length]) > 0.6)).filter((r) => r.length > 2);
  const draw = () => { const s = shape(); for (const r of mine) median(s, r, "paint #d9a62e", "plain #6b8a4a"); return s; };
  return { s: draw(), light: draw(), at: midOf([min, max].map((f) => [0, 1].map((k) => f(...mine.flat().map((p) => p[k]))))) };
};

// ---------------------------------------------------------------- the prison at Aguaruto
/** Only what stands to see from outside: a plain wall and plain blocks. No page gives its plan, and none belongs here. */
function prison() {
  const s = shape(), light = shape(), { wall, blocks } = DISTRICTS.prison, r = ccw(wall.map(xy)), GREY = "concrete #c9c3b6", h = 5, tones = ["concrete #d3cdc0", "concrete #c4beb2", "paint #ddd6c6", "concrete #cbc2ae"];
  for (const [t, fine] of [[s, true], [light, false]]) {
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = len(p, q), n = Math.ceil(l / (fine ? 12 : 40)); for (let k = 0; k < n; k++) { const a = lerp(p, q, k / n), b = lerp(p, q, (k + 1) / n), ga = ground(...a), gb = ground(...b); t.bar(GREY, [a[0], ga + h / 2 - 0.3, -a[1]], [b[0], gb + h / 2 - 0.3, -b[1]], 0.3, h + 0.6); if (fine) { t.bar("concrete #b3ada0", [a[0], ga + h / 2 - 0.3, -a[1]], [a[0] + 0.01, ga + h / 2 - 0.3, -a[1]], 0.5, h + 0.5); t.bar("concrete #b3ada0", [a[0], ga + h + 0.05, -a[1]], [b[0], gb + h + 0.05, -b[1]], 0.46, 0.14); } } });
    blocks.forEach(([high, ...line], i) => { const ring = ccw(line.map(xy)), size = area(ring); if (!fine && size < 60) return; hut(t, ring, high, tones[i % tones.length], "concrete #b7b2a7", 0.2);
      if (!fine || size < 70) return; const g = max(...ring.map((p) => ground(...p))), floors = max(1, floor(high / 3)), mid = [midOf(ring)[0], g + 2, -midOf(ring)[1]];
      ring.forEach((p, j) => { const q = ring[(j + 1) % ring.length], l = len(p, q), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = floor((l - 1) / 3.2); for (let f = 0; f < floors; f++) for (let k = 0; k < n; k++) { const c = (l - (n - 1) * 3.2) / 2 + k * 3.2, P = (a, y) => [p[0] + u[0] * (c + a) + u[1] * 0.04, g + f * 3 + y, -(p[1] + u[1] * (c + a) - u[0] * 0.04)]; s.quad("glass #454d50", P(-0.5, 1.9), P(0.5, 1.9), P(0.5, 2.45), P(-0.5, 2.45)); } }); });
  }
  return { s, light, at: midOf([min, max].map((f) => [0, 1].map((k) => f(...r.map((p) => p[k]))))) };
}

// ---------------------------------------------------------------- car parks, underpasses and road bridges
const ZONES = JSON.parse(readFileSync(new URL("./culiacan-zones.json", import.meta.url), "utf8"));
const holds = ([x, y], r) => { let is = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, d] = r[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) is = !is; } return is; };
const besideLine = (p, line) => { let best = { far: Infinity }; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = len(a, b) || 1, t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l)), far = len(p, lerp(a, b, t)); if (far < best.far) best = { far, i, t }; } return best; };
const openRing = (r) => (len(r[0], r.at(-1)) < 0.01 ? r.slice(0, -1) : r);
/** A plain car, made up: its body, windows and dark sills. */
function car(s, [x, y], [ux, uy], color) {
  const g = ground(x, y), P = (u, v, h) => [x + ux * u - uy * v, g + h, -(y + uy * u + ux * v)];
  block(s, "dull #26282a", P, -2, -0.8, 2, 0.8, 0.08, 0.36); block(s, color, P, -2.2, -0.88, 2.2, 0.88, 0.34, 0.92);
  s.skin("glass #2c343a", [[-1.7, 1.25, 0.8, 0.92], [-1.25, 0.6, 0.68, 1.46]].map(([a, b, v, h]) => [P(a, -v, h), P(b, -v, h), P(b, v, h), P(a, v, h)])); block(s, color, P, -1.22, -0.66, 0.57, 0.66, 1.46, 1.5);
}
const PAINTS = ["paint #eceae4", "paint #eceae4", "paint #c9ccce", "paint #8e9396", "paint #35393d", "paint #a5342d", "paint #35557c"];
/** Bays on both sides of the aisles that the map has, with lamps and clipped trees between them. */
function carPark(zone, { bay = 2.6, lamps = 34, trees = 0, cars = 0.3, solid = [], blocked = [] } = {}) {
  const lot = openRing(zone.lot.map(xy)), walls = [...[zone.building, ...solid].map((r) => openRing(r.map(xy))), ...blocked], ways = zone.ways.map((w) => ({ ...w, line: w.line.map(xy) })), s = shape(), light = shape(), W = "paint #e8c24a", LINE = "paint #eceae2";
  const all = ways.map((w) => w.line), free = (p, own, room) => holds(p, lot) && !walls.some((r) => holds(p, r) || besideLine(p, [...r, r[0]]).far < 1) && all.every((l) => l === own || besideLine(p, l).far > room);
  pave(s, ccw(lot), "concrete #6f6f73", 0.05); pave(light, ccw(lot), "concrete #6f6f73", 0.05);
  const lit = [], green = [], taken = []; let count = 0;
  for (const { aisle, line } of ways) if (aisle) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = len(a, b); if (l < 6) continue;
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.floor((l - 2) / bay);
    for (const side of [-1, 1]) {
      const spot = (t, d) => [a[0] + u[0] * t - u[1] * d * side, a[1] + u[1] * t + u[0] * d * side], from = (l - n * bay) / 2; let run = null;
      const good = (t) => [3.4, 5.6, 8].every((d) => free(spot(t, d), line, 3)) && !taken.some((p) => len(p, spot(t, 5.6)) < 2.2);
      const mine = [];
      for (let k = 0; k <= n; k++) {
        const t = from + k * bay, ok = k < n && good(t + bay / 2);
        if (ok || run !== null) pave(s, strip(spot(t, 3.1), spot(t, 8.1), 0.12), LINE, 0.085);
        if (ok) { mine.push(spot(t + bay / 2, 5.6)); run ??= t; const r = ((Math.sin(++count * 12.9898) * 43758.5453) % 1 + 1) % 1; if (r < cars) car(s, spot(t + bay / 2, 5.7), [-u[1] * (r < cars / 2 ? 1 : -1), u[0] * (r < cars / 2 ? 1 : -1)], PAINTS[count % PAINTS.length]); }
        else if (run !== null) { for (const e of [run, t]) green.push({ p: spot(e + (e === run ? -0.9 : 0.9), 6), u }); for (let q = run + 6; q < t - 3; q += 8) lit.push({ p: spot(q, 8.2), n: [-u[1] * side, u[0] * side] }); run = null; }
      }
      taken.push(...mine);
    }
  }
  const set = [], far = (p, d) => set.every((q) => len(p, q) > d);
  for (const { p, n } of lit) if (free(p, null, 3) && far(p, lamps)) {
    set.push(p); const P = (k, h) => { const b = up3(p); return [b[0] + n[0] * k, b[1] + h, b[2] - n[1] * k]; };
    s.bar("concrete #cfcac0", P(0, 0), P(0, 0.7), 0.5); for (const t of [s, light]) t.bar("paint #e4e4e0", P(0, 0.5), P(0, 9), 0.18); for (const e of [-1, 1]) { s.bar("paint #e4e4e0", P(0, 8.9), P(e * 1.1, 9.05), 0.09); s.bar("lamp #fff0cf", P(e * 0.9, 9), P(e * 1.6, 9.05), 0.34, 0.1); }
  }
  const planted = [];
  if (trees) for (const { p, u } of green) if (free(p, null, 2.6) && planted.every((q) => len(p, q) > trees)) {
    planted.push(p); const n = [-u[1], u[0]], g = ground(...p), ring = (k, w) => [[-w, -k], [w, -k], [w, k], [-w, k]].map(([a, b]) => [p[0] + u[0] * a + n[0] * b, p[1] + u[1] * a + n[1] * b]);
    pave(s, ccw(ring(1.9, 0.75)), W, 0.12); pave(s, ccw(ring(1.7, 0.55)), "plain #58793d", 0.16); s.bar("dull #6b5640", up3(p), up3(p, 1.5), 0.16);
    for (const t of [s, light]) t.skin("dull #4f7a35", [[0.75, 1.35], [1.2, 1.7], [1.2, 2.2], [0.7, 2.6]].map(([r, h]) => round(r, g + h, 8, p[0], -p[1])), { base: true });
  }
  return { s, light, at: midOf([min, max].map((f) => [0, 1].map((k) => f(...lot.map((p) => p[k]))))) };
}
/** The Forum's car park, with the white parking deck and the white block between it and the brick store. */
function forumPark() {
  const o = carPark(ZONES.forum, { trees: 9, cars: 0.12, blocked: [DECKED] }), { s, light } = o, deck = ccw(DECKED), g = max(...deck.map((p) => ground(...p))), W = "concrete #e6e3dc", at = (r, h) => r.map(([x, y]) => [x, h, -y]), [cube, top] = [ccw([[2283, 1684], [2300, 1663], [2331, 1690], [2315, 1712]]), 15.5], [a, b, , d] = deck;
  for (const t of [s, light]) { for (const h of [3.1, 6.4]) { t.skin(W, [at(deck, g + h), at(deck, g + h + 1.3)], { cap: false }); lid(t, "concrete #a5a29b", deck, g + h + 0.45); } t.skin("paint #ebe7de", [at(cube, g - 0.5), at(cube, g + top)]); }
  // The underside of each floor, columns, and bays with a few cars on top.
  for (const h of [3.1, 6.4]) for (const f of ShapeUtils.triangulateShape(deck.map((p) => new Vector2(...p)), [])) { const q = f.map((i) => deck[i]), r = area(q) > 0 ? [...q].reverse() : q; s.tri(W, ...r.map(([x, y]) => [x, g + h, -y])); }
  const l = len(a, b), w = len(a, d), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [-u[1], u[0]], P = (i, j) => [a[0] + u[0] * i + v[0] * j, a[1] + u[1] * i + v[1] * j], inside = (p) => holds(p, deck) && besideLine(p, [...deck, deck[0]]).far > 1; let n = 0;
  for (let i = 1.5; i < l + 40; i += 8) for (let j = 1.5; j < w + 20; j += 8) if (inside(P(i, j))) s.bar(W, [P(i, j)[0], g - 0.2, -P(i, j)[1]], [P(i, j)[0], g + 6.4, -P(i, j)[1]], 0.45);
  for (let i = 4; i < l + 40; i += 2.6) for (const j of [6, 22, 38]) { const p = P(i, j - 2.5), q = P(i, j + 2.5); if (![p, q].every(inside)) continue; s.quad("paint #eceae2", ...strip(p, q, 0.12).map(([x, y]) => [x, g + 6.88, -y])); n++; }
  for (const q of [[2345, 1851], [2351, 1844], [2358, 1836], [2374, 1818], [2381, 1810], [2388, 1802], [2328, 1849], [2318, 1840.5], [2298, 1823.5], [2288, 1815], [2278, 1806.5], [2268, 1798]]) fanPalm(s, light, q, 8.5 + ((q[0] * 7) % 5) * 0.3);
  return { ...o, n };
}
/** A tall fan palm: a thin trunk and a round head of drooping leaves. */
function fanPalm(s, light, p, high) {
  const c = up3(p, high); for (const t of [s, light]) t.bar("dull #86735c", up3(p), c, 0.34); s.skin("dull #7d6a4e", [round(0.3, c[1] - 1.4, 6, c[0], c[2]), round(0.55, c[1] - 0.5, 6, c[0], c[2]), round(0.2, c[1], 6, c[0], c[2])]);
  for (let k = 0; k < 18; k++) { const w = (k / 18) * 2 * PI + (k % 2) * 0.1, r = k % 3 === 0 ? 1.1 : 1.9, up = k % 3 === 0 ? 1.4 : k % 3 === 1 ? 0.5 : -0.4, m = [c[0] + cos(w) * r * 0.55, c[1] + up * 0.8 + 0.25, c[2] + sin(w) * r * 0.55], e = [c[0] + cos(w) * r, c[1] + up - 0.45, c[2] + sin(w) * r], n = [-sin(w) * 0.42, 0, cos(w) * 0.42]; for (const f of [1, -1]) { const a = m.map((v, i) => v + n[i] * f), b = m.map((v, i) => v - n[i] * f); s.tri("dull #5f8146", c, a, b); s.tri("dull #56773f", a, e, b); } }
  light.skin("dull #5f8146", [round(1.2, c[1] - 0.5, 6, c[0], c[2]), round(1.5, c[1] + 0.4, 6, c[0], c[2]), round(0.5, c[1] + 1.4, 6, c[0], c[2])], { base: true });
}
const DECKED = [[2243, 1772], [2233, 1722], [2286, 1655], [2309, 1684], [2306, 1712], [2258, 1772]];
/** A flat cover over any outline. */
const lid = (t, m, ring, y) => { for (const f of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [])) { const q = f.map((i) => ring[i]), r = area(q) > 0 ? q : [...q].reverse(); t.tri(m, ...r.map(([a, b]) => [a, y, -b])); } };
/** Spots along a line with sides that meet at the bends. */
function stations(points) { return points.map((p, i) => { const a = points[max(0, i - 1)], b = points[min(points.length - 1, i + 1)], one = (q, r) => { const l = len(q, r) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; }, m = i ? one(a, p) : one(p, b), n = i < points.length - 1 ? one(p, b) : m, t = [m[0] + n[0], m[1] + n[1]], k = 2 / (t[0] ** 2 + t[1] ** 2); return { p, n: [t[0] * k, t[1] * k] }; }); }
const DEEP = 7.2, HEAD = 5.2, EASE = [0, 0.16, 0.38, 0.62, 0.84, 1];
/** The way under a crossing: a ramp down, the covered stretch as long as the map says, and a ramp up. */
function under(u) {
  const mid = u.tunnel.map(xy), ends = u.ramps.map(xy), half = u.half, covered = mid.slice(1).flatMap((q, i) => { const n = Math.ceil(len(mid[i], q) / 12); return Array.from({ length: n }, (_, k) => lerp(mid[i], q, (k + 1) / n)); }), tunnel = [mid[0], ...covered];
  const line = stations([...EASE.map((_, i) => lerp(ends[0], mid[0], i / 5)).slice(0, -1), ...tunnel, ...EASE.map((_, i) => lerp(mid.at(-1), ends[1], i / 5)).slice(1)]), side = (q, v) => [q.p[0] + q.n[0] * v, q.p[1] + q.n[1] * v];
  let least = Infinity; const first = 5, last = first + tunnel.length - 1; for (let i = first; i <= last; i++) for (let v = -half - 1; v <= half + 1; v += 1) least = min(least, ground(...side(line[i], v)));
  const floor = least - DEEP, street = (q) => min(...[-1, -0.5, 0, 0.5, 1].map((k) => ground(...side(q, k * half))));
  line.forEach((q, i) => { const k = i < first ? EASE[i] : i > last ? EASE[line.length - 1 - i] : 1; q.h = k === 1 ? floor : street(q) - 0.03 + (floor - street(i < first ? line[0] : line.at(-1)) + 0.03) * k; if (k === 0) q.h = street(q) - 0.03; });
  return { line, side, first, last, floor, half, mid };
}
const underpass = (id) => () => {
  const { line, side, first, last, floor, half, mid } = under(ZONES.underpasses[id]), s = shape(), light = shape(), WALL = "concrete #bdb8ad", TOP = "concrete #d2cec4", ROAD = "concrete #4c4c50", IN = "concrete #cbc7bd";
  const P = (q, v, h) => { const [x, y] = side(q, v); return [x, h, -y]; }, over = (q, v) => ground(...side(q, v));
  const top = (t, m, a, b, v0, v1, up) => t.quad(m, P(a, v0, a.h + up), P(b, v0, b.h + up), P(b, v1, b.h + up), P(a, v1, a.h + up)), flat = (t, m, a, b, v0, v1, up) => (v0 < v1 ? top(t, m, a, b, v0, v1, up) : top(t, m, a, b, v1, v0, up));
  /** A solid piece along the way, between two heights at each end. */
  const solid = (t, m, a, b, v0, v1, la, ha, lb, hb) => t.skin(m, [[la, lb], [ha, hb]].map(([x, y]) => [P(a, v0, x), P(b, v0, y), P(b, v1, y), P(a, v1, x)]));
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], covered = i >= first && i < last, l = len(a.p, b.p);
    for (const [t, fine] of [[s, true], [light, false]]) {
      flat(t, ROAD, a, b, -half + 0.2, half - 0.2, 0.04);
      for (const e of [-1, 1]) { const v = [half - 0.3, half].map((k) => k * e).sort((x, y) => x - y), tops = covered ? [floor + HEAD + 0.1, floor + HEAD + 0.1] : [a, b].map((q) => max(over(q, e * half), over(q, e * (half + 0.6))) + 0.9); solid(t, covered ? IN : WALL, a, b, ...v, a.h - 0.2, tops[0], b.h - 0.2, tops[1]);
        if (!fine) continue;
        if (!covered) { solid(s, TOP, a, b, e * half - 0.22 - (e > 0 ? 0.12 : 0), e * half + 0.22 + (e < 0 ? 0.12 : 0), tops[0], tops[0] + 0.12, tops[1], tops[1] + 0.12); railing(s, "metal #9aa0a2", P(a, e * half, tops[0] + 0.12), P(b, e * half, tops[1] + 0.12), 0.45, 2.5); }
        // Joints between the panels of the wall, a curb, and a line of paint along it.
        const n = max(1, Math.round(l / 4)); for (let k = 0; k < n; k++) { const m = lerp([...a.p, a.h, tops[0], ...a.n], [...b.p, b.h, tops[1], ...b.n], k / n), q = { p: m.slice(0, 2), n: m.slice(4) }; if (m[3] - m[2] > 1.2) s.bar("concrete #9b968b", P(q, e * (half - 0.3), m[2]), P(q, e * (half - 0.3), m[3] - 0.05), 0.07); }
        solid(s, TOP, a, b, ...[half - 0.75, half - 0.3].map((k) => k * e).sort((x, y) => x - y), a.h, a.h + 0.2, b.h, b.h + 0.2); flat(s, "paint #e6e2d4", a, b, e * (half - 0.95), e * (half - 1.07), 0.06);
        flat(s, "paint #e8c24a", a, b, e * 0.55, e * 0.67, 0.06);
        const lanes = max(1, Math.round(l / 9)); for (let k = 0; k < lanes; k++) { const w = (k + 0.25) / lanes, z = (k + 0.65) / lanes, mix = (f) => ({ p: lerp(a.p, b.p, f), n: a.n, h: a.h + (b.h - a.h) * f }); flat(s, "paint #e6e2d4", mix(w), mix(z), e * (half / 2 - 0.02), e * (half / 2 + 0.1), 0.06); }
      }
      if (covered) { const c = floor + HEAD; t.quad("concrete #b3aea3", P(a, half, c), P(b, half, c), P(b, -half, c), P(a, -half, c)); }
    }
    solid(s, TOP, a, b, -0.3, 0.3, a.h, a.h + 0.85, b.h, b.h + 0.85);
    if (covered) { const n = max(1, Math.round(l / 6)); for (let k = 0; k < n; k++) { const q = { p: lerp(a.p, b.p, (k + 0.5) / n), n: a.n }; s.bar(IN, P(q, 0, floor + 0.8), P(q, 0, floor + HEAD), 0.55); for (const e of [-1, 1]) s.bar("lamp #fff2d0", P({ ...q, p: lerp(a.p, b.p, (k + 0.3) / n) }, e * half * 0.72, floor + HEAD - 0.08), P({ ...q, p: lerp(a.p, b.p, (k + 0.7) / n) }, e * half * 0.72, floor + HEAD - 0.08), 0.24, 0.1); } solid(s, IN, a, b, -0.4, 0.4, floor + HEAD - 0.5, floor + HEAD, floor + HEAD - 0.5, floor + HEAD); }
  }
  // The head wall over each mouth, with a railing for whoever walks above.
  for (const [i, j] of [[first, first + 1], [last, last - 1]]) {
    const a = line[i], l = len(a.p, line[j].p), b = { p: lerp(a.p, line[j].p, 0.7 / l), n: a.n }, high = max(over(a, -half), over(a, 0), over(a, half)) + 0.9, [f, g] = i === first ? [a, b] : [b, a];
    for (const t of [s, light]) t.skin(WALL, [floor + HEAD, high].map((h) => [P(f, -half, h), P(g, -half, h), P(g, half, h), P(f, half, h)]), { base: true });
    s.skin("paint #e8c24a", [floor + HEAD + 0.05, floor + HEAD + 0.35].map((h) => { const o = i === first ? -0.03 : 0.03, e = { p: [a.p[0] + a.n[1] * o, a.p[1] - a.n[0] * o], n: a.n }, [x, y] = i === first ? [e, a] : [a, e]; return [P(x, -half + 0.3, h), P(y, -half + 0.3, h), P(y, half - 0.3, h), P(x, half - 0.3, h)]; })); railing(s, "metal #9aa0a2", P(a, -half, high), P(a, half, high), 0.45, 2.5);
  }
  return { s, light, at: midOf(mid) };
};
/** The cuts and ways through for place.json, in meters above the sea. */
function cuts() {
  const low = hills.low ?? 0, spot = ([x, y], h) => [LAT + y / KY, LON + x / KX].map((v) => Math.round(v * 1e7) / 1e7).concat(h === undefined ? [] : [Math.round((h + low) * 100) / 100]), pits = [], tunnels = [];
  for (const [id, u] of Object.entries(ZONES.underpasses)) {
    const { line, side, first, last, floor, half, mid } = under(u);
    [line.slice(0, first + 1), line.slice(last)].forEach((r, k) => { const L = (q) => spot(side(q, half)), R = (q) => spot(side(q, -half)); pits.push({ name: `${u.name}, ${k + 1}`, edge: [L(r[0]), L(r.at(-1)), R(r.at(-1)), R(r[0])], floor: r.slice(1).map((q, i) => [spot(side(r[i], half), r[i].h), spot(side(q, half), q.h), spot(side(q, -half), q.h), spot(side(r[i], -half), r[i].h)]) }); });
    for (let i = 1; i < mid.length; i++) tunnels.push({ from: spot(mid[i - 1], floor), to: spot(mid[i], floor), levels: [0], width: half * 2, approach: 1.5, bare: true });
  }
  const file = `${folder}place.json`, text = readFileSync(file, "utf8").replace(/ {2}"tunnels": \[\n[^]*?\n {2}\],\n/, "").replace(/ {2}"pits": \[\n[^]*?\n {2}\],\n/, ""), rows = (list) => list.map((r) => `    ${JSON.stringify(r)}`).join(",\n");
  writeFileSync(file, text.replace('  "sources": [', () => `  "tunnels": [\n${rows(tunnels)}\n  ],\n  "pits": [\n${rows(pits)}\n  ],\n  "sources": [`));
}
/** What a road bridge has under and beside the map's own deck: beams, wall piers, railings, lamps and painted edges. */
const roadBridge = (id) => () => {
  const s = shape(), light = shape(), pts = ZONES.bridges[id].ways.flat().map(xy), banks = new Set(scene.banks), CON = "concrete #b8b3a7", DARK = "concrete #9f9a8e", STEEL = "paint #dcdcd6";
  const decks = scene.decks.map((d, i) => ({ i, w: d[0], line: Array.from({ length: (d.length - 1) / 3 }, (_, k) => [d[1 + k * 3] / 2, d[2 + k * 3] / 2, d[3 + k * 3] / 2]) })), near = (d) => d.w >= 4 && d.line.filter((q) => pts.some((p) => len(p, q) < 3)).length, mine = decks.filter((d) => !banks.has(d.i) && (near(d) >= 2 || (near(d) && d.line.length === 2))), box = [min, max].map((f) => [0, 1].map((k) => f(...pts.map((p) => p[k])))), close = decks.filter((d) => d.line.some((q) => q[0] > box[0][0] - 60 && q[0] < box[1][0] + 60 && q[1] > box[0][1] - 60 && q[1] < box[1][1] + 60));
  const joined = (own, [x, y], z) => close.some((d) => { if (d.i === own) return false; const b = besideLine([x, y], d.line); return b.far < d.w / 2 + 0.8 && Math.abs(lerp(d.line[b.i - 1], d.line[b.i], b.t)[2] - z) < 1.3; });
  const set = [];
  for (const d of mine) {
    const half = d.w / 2 + 0.8, line = d.line.flatMap((q, i) => { if (!i) return [q]; const n = max(1, Math.ceil(len(d.line[i - 1], q) / 9)); return Array.from({ length: n }, (_, k) => lerp(d.line[i - 1], q, (k + 1) / n)); }), st = stations(line), P = (i, v, h) => [line[i][0] + st[i].n[0] * v, line[i][2] + h, -(line[i][1] + st[i].n[1] * v)]; let gone = d.i % 2 ? 0 : 18;
    for (let i = 0; i + 1 < line.length; i++) {
      const clear = min(...[i, i + 1].map((k) => line[k][2] - ground(line[k][0], line[k][1]))), l = len(line[i], line[i + 1]), mid = lerp(line[i], line[i + 1], 0.5); gone += l;
      if (clear > 3.6) { const n = max(2, Math.round(d.w / 2.8)); for (let k = 0; k < n; k++) { const v = -d.w / 2 + 0.7 + ((d.w - 1.4) * k) / (n - 1); s.bar(DARK, P(i, v, -1.85), P(i + 1, v, -1.85), 0.5, 1.1); } light.bar(DARK, P(i, 0, -1.7), P(i + 1, 0, -1.7), d.w - 1, 0.8); }
      for (const e of [-1, 1]) {
        s.quad("paint #e5dfc9", ...(e > 0 ? [d.w / 2 - 0.55, d.w / 2 - 0.42] : [-d.w / 2 + 0.42, -d.w / 2 + 0.55]).flatMap((v, k) => (k ? [P(i + 1, v, 0.05), P(i, v, 0.05)] : [P(i, v, 0.05), P(i + 1, v, 0.05)])));
        const q = [mid[0] + st[i].n[0] * e * half, mid[1] + st[i].n[1] * e * half]; if (clear < 1 || joined(d.i, q, mid[2]) || joined(d.i, [mid[0] + st[i].n[0] * e * (half + 1.5), mid[1] + st[i].n[1] * e * (half + 1.5)], mid[2])) continue;
        const v = e * (half - 0.15), a = P(i, v, 0.85), b = P(i + 1, v, 0.85), up = (p, h) => [p[0], p[1] + h, p[2]], n = max(1, Math.round(l / 3)); s.bar(STEEL, up(a, 0.4), up(b, 0.4), 0.09); s.bar(STEEL, up(a, 0.2), up(b, 0.2), 0.06); for (let k = 0; k < n; k++) { const p = lerp(a, b, k / n); s.bar(STEEL, p, up(p, 0.4), 0.08); }
        if (gone > 34 && !set.some((p) => len(p, q) < 18)) { gone = 0; set.push(q); const o = P(i, v, 0.85), t = [-st[i].n[0] * e, st[i].n[1] * e], R = (k, h) => [o[0] + t[0] * k, o[1] + h, o[2] + t[1] * k]; for (const m of [s, light]) m.bar(STEEL, R(0, 0), R(0, 8), 0.16); s.bar(STEEL, R(0, 7.95), R(1.9, 8.3), 0.09); s.bar("lamp #ffe9bd", R(1.7, 8.25), R(2.6, 8.35), 0.3, 0.1); }
      }
    }
    // Wall piers around the map's own posts.
    for (const [x, y, z, turn] of scene.posts) {
      const p = [x / 2, y / 2], b = besideLine(p, d.line), h = lerp(d.line[b.i - 1], d.line[b.i], b.t)[2]; if (b.far > 1.5 || Math.abs(h - z / 2) > 1) continue;
      const c = [cos(turn), sin(turn)], foot = ground(...p) - 1.6, w = d.w * 0.36, at = (u, v, k) => [p[0] + c[0] * u - c[1] * v, k, -(p[1] + c[1] * u + c[0] * v)], ring = (t, m, k) => [[-t, -m], [t, -m], [t, m], [0, m + t], [-t, m]].map(([u, v]) => at(u, v, k)), full = (t, m, k) => [[0, -m - t], [t, -m], [t, m], [0, m + t], [-t, m], [-t, -m]].map(([u, v]) => at(u, v, k)); void ring;
      if (h - foot < 4) continue; for (const t of [s, light]) { t.skin(CON, [full(0.75, w, foot), full(0.75, w, h - 3.1)]); t.skin(CON, [full(0.8, w, h - 3.5), full(1.05, d.w * 0.46, h - 3), full(1.05, d.w * 0.46, h - 2.4)], { base: true }); }
    }
  }
  return { s, light, at: midOf(box) };
};

// ---------------------------------------------------------------- Campuses, the botanical garden and the two palaces
const CAMPUS = JSON.parse(readFileSync(new URL("./culiacan-campus.json", import.meta.url), "utf8"));
/** Puts everything drawn on one shape onto another. */
const merge = (t, from) => { for (const [m, p] of from.sets) for (let i = 0; i < p.length; i += 9) t.tri(m, p.slice(i, i + 3), p.slice(i + 3, i + 6), p.slice(i + 6, i + 9)); };
/** A paved way along a line of the map, in pieces that follow the ground. */
function pathway(ts, line, half, m, h = 0.08, curb) {
  const r = track(line), n = r.q.length - 1, e = (j, o) => [r.q[j][0] + r.side[j][0] * o, r.q[j][1] + r.side[j][1] * o];
  for (let i = 0; i < n; i++) { for (const t of ts) pave(t, ccw([e(i, -half), e(i + 1, -half), e(i + 1, half), e(i, half)]), m, h); if (curb) for (const k of [-1, 1]) pave(ts[0], ccw([e(i, k * half), e(i + 1, k * half), e(i + 1, k * (half + 0.25)), e(i, k * (half + 0.25))]), curb, h + 0.06); }
  return r;
}
/** Bays for a car park whose aisles the map lacks: aisles 17 m apart along its longest side. */
function aisles(ring) {
  const r = ccw(ring), side = r.map((p, i) => len(p, r[(i + 1) % r.length])), i = side.indexOf(max(...side)), a = r[i], b = r[(i + 1) % r.length], u = [(b[0] - a[0]) / side[i], (b[1] - a[1]) / side[i]], n = [-u[1], u[0]], lines = [];
  for (let v = 9; v < 90; v += 17) { let run = null; for (let t = -90; t <= side[i] + 90; t += 3) { const p = [a[0] + u[0] * t + n[0] * v, a[1] + u[1] * t + n[1] * v], ok = holds(p, r); if (ok) run ??= [p, p], run[1] = p; if ((!ok || t > side[i] + 87) && run) { if (len(...run) > 9) lines.push(run); run = null; } } }
  return lines;
}
const back = ([x, y]) => [LAT + y / KY, LON + x / KX];
/** Paths, service roads and car parks of one campus. `keep` chooses by the middle of each. */
function layCampus(s, light, key, { keep = () => true, walk = "concrete #b7ada0", half = 1.5, cars = 0.4 } = {}) {
  const c = CAMPUS[key], halls = Object.values(c.buildings).map((b) => b.ring);
  // A long line is cut where it leaves the part to draw, since a model must stay within 500 m of its spot.
  const cut = (line) => { const q = line.map(xy), runs = []; let run = null; for (let i = 0; i + 1 < q.length; i++) if (keep(midOf([q[i], q[i + 1]]))) (run ??= (runs.push([q[i]]), runs.at(-1))).push(q[i + 1]); else run = null; return runs; };
  for (const q of c.service.flatMap(cut)) { if (!Object.values(c.parking).some((l) => holds(midOf(q), l.map(xy)))) pathway([s, light], q, 2.9, "concrete #6b6b6f", 0.06, "concrete #c9c4b9"); }
  for (const q of c.paths.flatMap(cut)) { const r = pathway([s, light], q, half, walk, 0.1); for (let t = 9, k = 0; t < r.l - 3; t += 34, k++) globe(s, light, r.at(t, (k % 2 ? 1 : -1) * (half + 0.8))); }
  for (const ring of Object.values(c.parking)) {
    const lot = ring.map(xy), m = midOf(lot); if (!keep(m)) continue; let ways = c.service.map((l) => l.map(xy)).filter((l) => l.some((p) => holds(p, lot))); if (!ways.length) ways = aisles(openRing(lot));
    const near = halls.filter((h) => len(midOf(h.map(xy)), m) < 160), o = carPark({ lot: ring, ways: ways.map((l) => ({ aisle: true, line: l.map(back) })), building: near[0] ?? halls[0] }, { cars, solid: near.slice(1) }); merge(s, o.s); merge(light, o.light);
  }
}
/** The campus lamp: a black post with one white globe. */
function globe(s, light, p) { const M = "metal #26282a", c = up3(p, 3.9); s.bar(M, up3(p), up3(p, 0.35), 0.3); s.bar(M, up3(p), up3(p, 3.7), 0.09); s.skin("lamp #fff4dc", [[0.1, -0.24], [0.24, -0.1], [0.24, 0.1], [0.1, 0.24]].map(([r, h]) => round(r, c[1] + h, 8, c[0], c[2])), { base: true }); void light; }
/** A clipped round tree on a bare trunk. */
function clipped(s, light, p, size = 1.7) { const g = ground(...p); s.bar("dull #6b5640", up3(p), up3(p, 1.7), 0.18); for (const t of [s, light]) t.skin("dull #4b7434", (t === s ? [[0.5, 1.3], [0.95, 1.6], [1, 2.3], [0.75, 2.9], [0.3, 3.2]] : [[0.9, 1.4], [0.9, 2.9]]).map(([r, h]) => round(r * size, g + h * (size / 1.7) + 0.2, t === s ? 9 : 5, p[0], -p[1])), { base: true }); }
/** Running lanes around an oval field: `L` is half of the straight part and `R` the field's half width. */
function oval(s, light, c, deg, L, R, wide, lanes) {
  const a = (deg * PI) / 180, at = (r, n) => Array.from({ length: 2 * n + 2 }, (_, i) => { const e = i <= n ? 1 : -1, w = ((i <= n ? i : i - n - 1) / n) * PI - PI / 2 + (e > 0 ? 0 : PI), u = e * L + r * cos(w), v = r * sin(w); return [c[0] + u * cos(a) - v * sin(a), c[1] + u * sin(a) + v * cos(a)]; });
  for (const [t, n] of [[s, 14], [light, 7]]) { const ring = (r0, r1, m, h) => { const p = at(r0, n), q = at(r1, n); p.forEach((_, i) => { const j = (i + 1) % p.length; pave(t, ccw([p[i], q[i], q[j], p[j]]), m, h); }); }; pave(t, ccw(at(R - 0.3, n)), "plain #5f8f3e", 0.05); ring(R, R + wide, "paint #b0503f", 0.09); if (t === s) for (let k = 0; k <= lanes; k++) ring(R + (wide * k) / lanes - 0.04, R + (wide * k) / lanes + 0.05, "paint #f0efe9", 0.12); }
}
/** Stepped seats along a line, rising away to its left, with a flat roof on posts if `roof` gives its height. */
function seating(ts, a, b, { rows = 7, seat = "paint #4a5563", wall = "paint #2f6fb0", first = 1, roof = 0, cover = "paint #dedbd2", both = false }) {
  const l = len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-u[1], u[0]], g = min(ground(...a), ground(...b)), P = (t, v, h) => [a[0] + u[0] * t + n[0] * v, g + h, -(a[1] + u[1] * t + n[1] * v)], deep = 0.82, up = 0.44, end = rows * deep;
  ts.forEach((t, i) => {
    const step = i ? 3 : 1, one = (m, v0, v1, h0, h1) => block(t, m, P, 0, v0, l, v1, h0, h1);
    for (let k = 0; k < rows; k += step) { one(k === 0 ? wall : "concrete #b5b0a6", k * deep, end, k ? first + (k - step) * up : -0.4, first + k * up); if (!i) block(t, seat, P, 0.2, k * deep + 0.3, l - 0.2, k * deep + 0.7, first + k * up, first + k * up + 0.12); }
    one(wall, end, end + 0.25, -0.4, first + rows * up + 0.9); if (both) for (let k = 0; k < rows; k += step) one("concrete #b5b0a6", end + 0.25, end + 0.25 + (rows - k) * deep, k ? first + (k - step) * up : -0.4, first + k * up);
    if (roof) { const [v0, v1] = both ? [-0.6, 2 * end + 0.8] : [-1, end + 1]; one(cover, v0, v1, roof, roof + 0.35); for (let x = 0.4; x <= l; x += (l - 0.8) / max(1, Math.round(l / (i ? 16 : 7)))) t.bar(wall, P(x, end + 0.1, 0), P(x, end + 0.1, roof), 0.45); }
  });
}
/** A tall blue mast with its floodlights toward a spot. */
function mast(s, light, p, to, high = 22, color = "paint #2f6fb0") { const l = len(p, to) || 1, d = [(to[0] - p[0]) / l, (to[1] - p[1]) / l], b = up3(p, high), at = (k, o, h) => [b[0] + d[0] * o - d[1] * k, b[1] + h, b[2] - d[1] * o - d[0] * k]; for (const t of [s, light]) t.bar(color, up3(p, -0.3), up3(p, high), 0.55); for (const h of [-0.6, 0.5]) { s.bar("metal #8a8f93", at(-1.9, 0.2, h), at(1.9, 0.2, h), 0.14); for (let k = 0; k < 4; k++) { const c = -1.5 + k; s.bar("metal #c9cccd", at(c, 0.25, h), at(c, 0.6, h - 0.12), 0.62, 0.62); s.bar("lamp #fff6e2", at(c, 0.6, h - 0.12), at(c, 0.66, h - 0.14), 0.5, 0.5); } } light.bar("metal #c9cccd", at(-1.9, 0.4, 0), at(1.9, 0.4, 0), 0.4, 1.6); }
/** A low wall or fence along a line, in pieces that follow the ground. */
const wallAlong = (ts, a, b, m, high, thick = 0.18) => { const n = max(1, Math.round(len(a, b) / 9)); for (let i = 0; i < n; i++) for (const t of ts) t.bar(m, up3(lerp(a, b, i / n), high / 2), up3(lerp(a, b, (i + 1) / n), high / 2), thick, high); };
const fieldsOf = (s, light, key) => { for (const { kind, ring } of Object.values(CAMPUS[key].fields)) if (["soccer", "baseball", "tennis"].includes(kind)) for (const t of [s, light]) court(t, openRing(ring), kind); };
const inUas = { north: ([, y]) => y > 2940, south: ([, y]) => y <= 2940 };

/** The sports grounds of Ciudad Universitaria: two ballparks with their stands, the red track, the pool with its white-roofed stand, blue walls and masts, and the orange gate. */
function uasSports() {
  const s = shape(), light = shape(), both = [s, light], BLUE = "paint #2f6fb0"; layCampus(s, light, "uas", { keep: inUas.south }); fieldsOf(s, light, "uas"); oval(s, light, [4343.5, 2833.5], 95, 40.5, 37.3, 9.8, 8);
  const F = Object.fromEntries(Object.entries(CAMPUS.uas.fields).map(([k, v]) => [k, openRing(v.ring.map(xy))]));
  // Blue walls around the outfields, and masts.
  const south = F.w617844941, north = F.w204082226; for (let i = 1; i < south.length - 1; i++) wallAlong(both, south[i], south[i + 1], BLUE, 2.2); for (let i = 0; i < north.length - 1; i++) if (i < 6) wallAlong(both, north[i], north[i + 1], BLUE, 2.2);
  for (const [p, q] of [[[4192, 2660], [4240, 2660]], [[4197, 2608], [4240, 2660]], [[4252, 2597], [4240, 2660]], [[4302, 2650], [4240, 2660]], [[4238, 2712], [4240, 2660]], [[4168, 2806], [4210, 2860]], [[4266, 2828], [4210, 2860]], [[4257, 2908], [4210, 2860]], [[4153, 2868], [4210, 2860]], [[4299, 2768], [4243, 2765]], [[4188, 2770], [4243, 2765]], [[4428, 2882], [4460, 2885]], [[4500, 2888], [4460, 2885]]]) mast(s, light, p, q);
  for (const [a, b] of [[[4190, 2674], [4189, 2695]], [[4189, 2695], [4201, 2708]], [[4201, 2708], [4224, 2709]]]) seating(both, a, b, { rows: 9, first: 1.4, roof: 9.2, cover: "paint #b9a27e" }); seating(both, [4227, 2708], [4252, 2708], { rows: 6 });
  for (const [a, b] of [[[4163, 2838], [4155, 2888]], [[4155, 2894], [4162, 2901]], [[4164, 2902], [4214, 2908]]]) seating(both, a, b, { rows: 5, roof: 5.6, wall: "paint #b9b6ac" });
  // The pool with its lanes, its pale deck, and the stand between it and the small turf field.
  const water = F.w262526482, c = midOf(water); for (const t of both) { pave(t, ccw(grown(water, 5)), "paint #8ccbd6", 0.06); pave(t, ccw(water), "paint #22a3cf", 0.15); } water.forEach((p, i) => { const q = water[(i + 1) % 4]; s.bar("paint #e8eef0", up3(p, 0.12), up3(q, 0.12), 0.45, 0.3); });
  { const [a, b, d, e] = [water[0], water[1], water[2], water[3]]; for (let k = 1; k < 10; k++) { const p = lerp(a, e, k / 10), q = lerp(b, d, k / 10); pave(s, ccw(strip(lerp(p, q, 0.03), lerp(p, q, 0.97), 0.22)), "paint #eaf4f6", 0.19); } void c; }
  seating(both, [4346, 2668], [4354, 2706], { rows: 7, seat: BLUE, first: 1.2, roof: 8.6, cover: "paint #f0efea", wall: BLUE }); const small = F.w285452457; small.forEach((p, i) => { const q = small[(i + 1) % 4]; wallAlong(both, p, q, "paint #eceae4", 1.1); for (let k = 0; k <= 8; k++) s.bar(BLUE, up3(lerp(p, q, k / 8)), up3(lerp(p, q, k / 8), 3.6), 0.09); for (const h of [2.4, 3.6]) s.bar(BLUE, up3(p, h), up3(q, h), 0.06); });
  // Rows of clipped trees along the avenue, and the orange gate over the way in.
  for (let y = 2584; y < 2690; y += 6.2) for (const o of [0, 6, 12]) { const p = [4170 + o - (y - 2584) * 0.08, y]; if (!holds(p, grown(F.w204082244, 3)) && !holds(p, [[4180, 2664], [4260, 2664], [4260, 2720], [4176, 2720]])) clipped(s, light, p); }
  { const g = ground(4159, 2566), P = (u, v, h) => [4159 + u, g + h, -(2566 + v)], O = "paint #c8542f"; for (const t of both) { for (const u of [-9.5, -7, 0, 7, 9.5]) for (const v of [-1.4, 1.4]) block(t, O, P, u - 0.55, v - 0.55, u + 0.55, v + 0.55, -0.4, u === 0 ? 6.4 : 7.4); block(t, O, P, -10.4, -1.9, 10.4, 1.9, 5.2, 6.3); } }
  return { s, light, at: [4310, 2650] };
}
const uasWalks = () => { const s = shape(), light = shape(); layCampus(s, light, "uas", { keep: inUas.north }); return { s, light, at: [4310, 3190] }; };

function uadeo() {
  const s = shape(), light = shape(); layCampus(s, light, "uadeo"); fieldsOf(s, light, "uadeo"); oval(s, light, [-764, 1296], 112.4, 46, 32, 10.4, 8);
  const d = openRing(CAMPUS.uadeo.fields.w660632353.ring.map(xy)); for (let i = 6; i < d.length - 1; i++) wallAlong([s, light], d[i], d[i + 1], "metal #7d8a80", 2);
  for (const q of [[-812, 1525], [-818, 1536], [-790, 1572], [-784, 1545], [-776, 1532], [-846, 1540], [-850, 1555]]) clipped(s, light, q, 2.3); for (const q of [[-845, 1572], [-838, 1566], [-805, 1560]]) palmTuft(s, (u, v, h) => up3([q[0] + u, q[1] + v], h), 0, 0);
  return { s, light, at: [-765, 1380] };
}
function tec() {
  const s = shape(), light = shape(); layCampus(s, light, "tec", { walk: "stone #c9b6a2", half: 2 }); fieldsOf(s, light, "tec");
  // The straight car park between the map's three aisles, and the paved walk to the student center.
  const lot = [[166, 205], [178, 184], [230, 72], [290, 92], [252, 170], [262, 190]], c = CAMPUS.tec, ways = c.service.map((l) => l.map(xy)).filter((l) => holds(midOf(l), lot)), o = carPark({ lot: lot.map(back), ways: ways.map((l) => ({ aisle: true, line: l.map(back) })), building: Object.values(c.buildings)[2].ring }, { cars: 0.45 }); merge(s, o.s); merge(light, o.light);
  for (const line of [[[212, 236], [204, 420], [193, 424]], [[204, 360], [300, 340], [382, 262]], [[300, 340], [330, 400]]]) { const r = pathway([s, light], line, 2.2, "stone #c9b6a2", 0.1, "concrete #d8d0c4"); for (let t = 8; t < r.l - 4; t += 26) { globe(s, light, r.at(t, 3)); if (t + 12 < r.l) bench(s, r.at(t + 10, -3.2), [r.at(t + 11, 0)[0] - r.at(t + 10, 0)[0], r.at(t + 11, 0)[1] - r.at(t + 10, 0)[1]], "concrete #b9b2a6"); } }
  for (const f of Object.values(c.fields)) if (f.kind === "baseball") { const r = openRing(f.ring.map(xy)), m = midOf(r); if (r.length > 8) for (const k of [2, Math.floor(r.length / 2)]) mast(s, light, r[k], m, 16, "metal #a8acae"); }
  return { s, light, at: [330, 290] };
}
function itc() {
  const s = shape(), light = shape(); layCampus(s, light, "itc"); fieldsOf(s, light, "itc");
  // Covered walks between the rows of halls, as straight as the halls stand.
  for (const line of [[[2704, -1112], [2694, -1262]], [[2694, -1190], [2790, -1207]], [[2790, -1207], [2826, -1213]], [[2760, -1160], [2822, -1170]], [[2694, -1262], [2782, -1278]]]) { const r = pathway([s, light], line, 1.6, "concrete #bdb5a8", 0.1); for (const e of [-1, 1]) for (let t = 1; t < r.l; t += 5) s.bar("metal #8f979b", up3(r.at(t, e * 1.4)), up3(r.at(t, e * 1.4), 2.6), 0.12); for (const t of [s, light]) for (let k = 0; k + 1 < r.l / 15; k++) { const a = r.at(k * 15), b = r.at(min(r.l, k * 15 + 15)); t.bar("paint #d9d5ca", up3(a, 2.72), up3(b, 2.72), 3.3, 0.16); } }
  return { s, light, at: [2740, -1290] };
}
function usePark() { const s = shape(), light = shape(); layCampus(s, light, "use", { walk: "stone #c9bfae", half: 2 }); return { s, light, at: [-2020, -1100] }; }

/** The botanical garden: dark paths, a round island with a tree, a red wooden gate between bamboo, and the car park. The garden's artworks are left out, also those that look like buildings: the grassy mound under a white disc and the yellow shades on the island. Keep them so. */
function garden() {
  const s = shape(), light = shape(), both = [s, light], c = CAMPUS.jardin, inside = (q) => midOf(q)[0] < 4090 && midOf(q)[0] > 3700;
  for (const line of c.paths) { const q = line.map(xy); if (!inside(q)) continue; const ring = len(q[0], q.at(-1)) < 1, r = pathway(both, q, ring ? 2.6 : 2.2, "concrete #57565a", 0.09, "concrete #a9a49a"); if (!ring) for (let t = 14, k = 0; t < r.l - 5; t += 38, k++) { parkLamp(s, r.at(t, (k % 2 ? 1 : -1) * 3), r.at(t)); if (k % 2 && t + 10 < r.l) bench(s, r.at(t + 8, 3.4), [r.at(t + 9)[0] - r.at(t + 8)[0], r.at(t + 9)[1] - r.at(t + 8)[1]], "concrete #b9b2a6"); } }
  for (const line of c.service) { const q = line.map(xy); if (midOf(q)[1] < 2820 && inside(q)) pathway(both, q, 2.8, "concrete #6b6b6f", 0.06); }
  for (const ring of Object.values(c.parking)) { const lot = ring.map(xy), ways = c.service.map((l) => l.map(xy)).filter((l) => l.some((p) => holds(p, lot))), o = carPark({ lot: ring, ways: ways.map((l) => ({ aisle: true, line: l.map(back) })), building: [[3700, 2900], [3701, 2900], [3701, 2901]].map(back) }, { cars: 0.35, trees: 12 }); merge(s, o.s); merge(light, o.light); }
  const circle = ([x, y], r, n = 28) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]);
  // The island inside the northern circle of the path: a strip of grass around pale ground, and a tree.
  { const C = [3908, 2731]; for (const t of both) { pave(t, circle(C, 7.2), "plain #679a42", 0.12); pave(t, circle(C, 6), "stone #d2c8b8", 0.15); }
    s.bar("dull #7a6651", up3([C[0] - 1, C[1] - 0.6]), up3([C[0] - 0.7, C[1] - 0.4], 3.4), 0.42); for (let k = 0; k < 9; k++) { const w = k * 0.7, p = [C[0] - 0.7 + 2.6 * cos(w), C[1] - 0.4 + 2.6 * sin(w)]; s.bar("dull #7a6651", up3([C[0] - 0.7, C[1] - 0.4], 2.6 + k * 0.1), up3(p, 5.4 + (k % 3) * 0.7), 0.14); } }
  // The gate of red timber on the southeastern path, and clumps of tall bamboo along it.
  { const r = track([[4040, 2680], [4027, 2669], [3998, 2663], [3973, 2661]]), p = r.at(26), q = r.at(27), u = [q[0] - p[0], q[1] - p[1]], v = [-u[1], u[0]], O = [p[0] + v[0] * 5.4, p[1] + v[1] * 5.4], K = (a, h, o = 0) => up3([O[0] + u[0] * a + v[0] * o, O[1] + u[1] * a + v[1] * o], h), M = "paint #a3352b"; for (const e of [-1, 1]) for (const t of both) t.bar(M, K(e * 2.7, 0), K(e * 2.1, 4.3), 0.3); for (const t of both) { t.bar(M, K(-3.1, 4.5), K(3.1, 4.5), 0.4, 0.34); t.bar(M, K(-2.4, 3.6), K(2.4, 3.6), 0.2, 0.26); } for (const e of [-1, 1]) for (let k = 0; k < 9; k++) s.bar("dull #7c6a4b", K(e * (3 + k * 0.5), 0, 0.8), K(e * (3 + k * 0.5), 2.1, 0.8), 0.42, 0.08);
    let n = 0; for (let t = 4; t < r.l; t += 5.2) for (const e of [-1, 1]) { const c0 = r.at(t, e * 6.6); if (e > 0 && Math.abs(t - 26) < 5) continue; for (let k = 0; k < 11; k++) { const w = k * 2.4 + n, b = [c0[0] + cos(w) * 0.8, c0[1] + sin(w) * 0.8], h = 9 + ((k * 7 + n) % 5), top = [c0[0] + cos(w) * (2.2 + (k % 3) * 0.5), c0[1] + sin(w) * (2.2 + (k % 3) * 0.5)]; s.bar(k % 2 ? "dull #64793a" : "dull #788a48", up3(b), up3(top, h), 0.12); for (let j = 0; j < 7; j++) { const m = lerp(up3(b), up3(top, h), 0.42 + j * 0.095), z = j * 2.1 + k, l = 1.1; for (const y of [0, 1]) { const a = [m[0] + cos(z) * l, m[1] - 0.35, m[2] + sin(z) * l], d = [m[0] + cos(z + 0.7) * l * 0.6, m[1] + 0.35, m[2] + sin(z + 0.7) * l * 0.6]; y ? s.tri("dull #4f7030", m, a, d) : s.tri("dull #4f7030", m, d, a); } } } light.skin("dull #587636", [round(0.9, ground(...c0), 5, c0[0], -c0[1]), round(2.2, ground(...c0) + 7, 5, c0[0], -c0[1]), round(2.6, ground(...c0) + 11, 5, c0[0], -c0[1])], { base: true }); n++; } }
  return { s, light, at: [3890, 2680] };
}

/** The grounds of the state palace: its lawns and walks as the map has them, wide steps to the door, and a square paved with dark plates. */
function palaceSquare() {
  const s = shape(), light = shape(), both = [s, light], f = turned([24.798029, -107.408436], 45.3), flat = (u, v) => f.flat([u, v]), box = (u0, v0, u1, v1) => ccw([flat(u0, v0), flat(u1, v0), flat(u1, v1), flat(u0, v1)]), M = 3.5, { gardens, walks, areas } = CAMPUS.palacio;
  for (const ring of gardens) { const r = ccw(openRing(ring.map(xy))); for (const t of both) pave(t, r, "plain #5c8a3f", 0.07); r.forEach((p, i) => { const q = r[(i + 1) % r.length], n = max(1, Math.round(len(p, q) / 9)); for (let k = 0; k < n; k++) s.bar("concrete #d4cfc4", up3(lerp(p, q, k / n), 0.1), up3(lerp(p, q, (k + 1) / n), 0.1), 0.25, 0.22); }); }
  for (const line of walks) { const q = line.map(xy); if (q.length > 1 && !holds(midOf(q), box(-50, -52, 90, 66))) pathway(both, q, 2, "concrete #bcb3a5", 0.09); }
  const square = ccw(openRing(areas[0].map(xy))); for (const t of both) pave(t, square, "concrete #cbc6bb", 0.11);
  for (let u = 91; u < 165; u += 4.1) for (let v = -40; v < 46; v += 5.2) { const r = box(u, v, u + 3.2, v + 4.4); if (r.every((p) => holds(p, square))) for (const t of both) pave(t, r, "concrete #6e6f73", 0.14); }
  // The walk between the steps and the square, with low walls, lamps and clipped trees beside it.
  for (const t of both) pave(t, box(79, M - 15.5, 90.5, M + 15.5), "stone #cdbfae", 0.12); for (let u = 80; u < 90; u += 3) pave(s, box(u, M - 15.5, u + 0.12, M + 15.5), "stone #a5937f", 0.14);
  for (const e of [-1, 1]) { wallAlong(both, flat(67, M + e * 16.2), flat(88, M + e * 16.2), "stone #d3c6b4", 1, 0.5); for (const u of [72, 86]) { const p = flat(u, M + e * 18.4); s.bar("paint #dfe3e0", up3(p), up3(p, 8), 0.16); s.bar("lamp #fff3da", up3(p, 7.9), up3(flat(u, M + e * 16.4), 8.1), 0.34, 0.12); } }
  for (const [u0, u1, v] of [[14, 76, 86], [14, 76, -72], [12, 78, -84], [94, 113, 60]]) for (let u = u0; u <= u1; u += 7) clipped(s, light, flat(u, v), 1.4);
  const pole = flat(128, M + 24); for (const t of both) t.bar("metal #d9dbdb", up3(pole), up3(pole, 24), 0.2);
  return { s, light, at: flat(105, M) };
}
/** The garden before the city hall: two round fountains among clipped hedges, a low white fence with round tops, a brick walk to the door and old street lamps. The north side is a paved walk under royal palms. */
function cityHallGarden() {
  const s = shape(), light = shape(), both = [s, light], f = turned([24.807015, -107.393839], 1.6), flat = (u, v) => f.flat([u, v]), box = (u0, v0, u1, v1) => ccw([flat(u0, v0), flat(u1, v0), flat(u1, v1), flat(u0, v1)]), M = -5, BRICK = "stone #b88d7c", W = "paint #f2f1ec", ring = (u, v, r, n = 24) => Array.from({ length: n }, (_, i) => flat(u + r * cos((i / n) * 2 * PI), v + r * sin((i / n) * 2 * PI)));
  for (const t of both) { pave(t, box(-49.5, -30, -29.6, 21), BRICK, 0.08); pave(t, box(-49.5, 21, 46, 41.5), BRICK, 0.08); }
  for (let u = -49; u < 46; u += 2.4) pave(s, box(u, u < -30 ? -30 : 21, u + 0.07, 41.5), "stone #96705f", 0.1); for (let v = 21; v < 41; v += 2.4) pave(s, box(-49.5, v, 46, v + 0.07), "stone #96705f", 0.1); for (let v = -29; v < 21; v += 2.4) pave(s, box(-49.5, v, -29.6, v + 0.07), "stone #96705f", 0.1);
  for (const [v0, v1] of [[-28, M - 3.4], [M + 3.4, 18.6]]) {
    const m = (v0 + v1) / 2, plotAt = [[-46.5, v0], [-33.4, v0], [-33.4, v1], [-46.5, v1]]; for (const t of both) { pave(t, ccw(plotAt.map((q) => flat(...q))), "plain #5f9a3d", 0.13); pave(t, ring(-40, m, 4.3), "stone #d9d2c6", 0.16); }
    // A basin of turquoise water with a small jet, inside a ring of hedge.
    for (const t of both) { const n = t === s ? 24 : 10, g = ground(...flat(-40, m)), at = (r, h) => ring(-40, m, r, n).map(([x, y]) => [x, g + h, -y]); t.skin("stone #e4e0d6", [at(3, 0), at(3, 0.75)], { cap: false }); t.skin("stone #e4e0d6", [at(3, 0.75), at(2.65, 0.76)], { cap: false }); lid(t, "paint #3bbdb4", ccw(ring(-40, m, 2.7, n)), g + 0.6); t.skin("dull #47702f", [at(4.3, 0.1), at(4.3, 0.85), at(3.7, 0.86)], { cap: false }); t.skin("stone #dcd7cb", [at(0.35, 0.5), at(0.25, 1.5), at(0.9, 1.75)]); }
    for (let k = 0; k < 10; k++) { const [a, b] = flat(-40, m), w = (k / 10) * 2 * PI, g = ground(a, b); s.bar("glass #cfe6ea", [a, g + 1.8, -b], [a + 0.5 * cos(w), g + 2.7, -(b + 0.5 * sin(w))], 0.05); s.bar("glass #cfe6ea", [a + 0.5 * cos(w), g + 2.7, -(b + 0.5 * sin(w))], [a + 1.2 * cos(w), g + 0.7, -(b + 1.2 * sin(w))], 0.05); }
    // The low fence: thin bars that bend over in pairs.
    plotAt.forEach((p, i) => { const q = plotAt[(i + 1) % 4], a = flat(...p), b = flat(...q), n = Math.round(len(a, b) / 0.42); for (const h of [0.25, 0.7]) s.bar(W, up3(a, h), up3(b, h), 0.05); wallAlong([light], a, b, W, 0.9, 0.05); for (let k = 0; k < n; k++) { const c = lerp(a, b, k / n), d = lerp(a, b, (k + 1) / n), e = lerp(c, d, 0.5); s.bar(W, up3(c, 0.1), up3(c, 0.85), 0.045); s.bar(W, up3(c, 0.85), up3(e, 1.02), 0.045); s.bar(W, up3(e, 1.02), up3(d, 0.85), 0.045); } });
    for (const [u, v] of [[-44.6, v0 + 2], [-35.4, v0 + 2], [-44.6, v1 - 2], [-35.4, v1 - 2]]) palmTuft(s, (x, y, h) => { const [a, b] = flat(u + x, v + y); return up3([a, b], h + 0.1); }, 0, 0);
    for (const v of [v0 + 1, v1 - 1]) { const p = flat(-47.6, v); s.bar("metal #e6e6e2", up3(p), up3(p, 3.4), 0.14); s.skin("lamp #fff1cf", [[0.12, 3.4], [0.26, 3.55], [0.3, 4.05], [0.08, 4.3]].map(([r, h]) => round(r, ground(...p) + h, 6, p[0], -p[1])), { base: true }); }
  }
  // Round planters under the palms of the north side, benches between them, and a bare flagpole at the corner.
  for (let u = -44; u < 44; u += 11) for (const v of [26, 36]) { const p = flat(u, v); for (const t of both) { const at = (r, h) => ring(u, v, r, t === s ? 14 : 7).map(([x, y]) => [x, ground(...p) + h, -y]); t.skin("stone #d9d2c6", [at(1.3, 0), at(1.3, 0.5)], { cap: false }); lid(t, "plain #55803a", ccw(ring(u, v, 1.3, t === s ? 14 : 7)), ground(...p) + 0.45); } if (v === 26) bench(s, flat(u + 5.5, v), [f.flat([1, 0])[0] - f.flat([0, 0])[0], f.flat([1, 0])[1] - f.flat([0, 0])[1]]); }
  const pole = flat(-47.4, 25); for (const t of both) t.bar("metal #d9dbdb", up3(pole), up3(pole, 21), 0.2);
  return { s, light, at: flat(-10, 8) };
}
/** A ring's straight sides: length, direction, the way outward, and places on it as (along, outward, height). */
const sidesOf = (r) => r.map((a, i) => { const b = r[(i + 1) % r.length], l = len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1], -u[0]]; return { a, b, l, u, n, flat: (t, o) => [a[0] + u[0] * t + n[0] * o, a[1] + u[1] * t + n[1] * o], P: (t, o, h) => [a[0] + u[0] * t + n[0] * o, h, -(a[1] + u[1] * t + n[1] * o)] }; });

// ---------------------------------------------------------------- Hotel San Luis, Galerías San Miguel and the front of the Tecnológico
const HOTEL = "paint #d9a565", HOTEL2 = "paint #cf9658", SMOKED = "glass #3b3230", FRAMES = "metal #8a6038";
/** A footbridge: a deck between two parapets on round posts, and ramps or stairs down at both ends. */
function overpass(line, high) {
  const s = shape(), light = shape(), both = [s, light], q = line, n = q.length, hs = q.map((p, i) => max(ground(...p) + (i === 0 || i === n - 1 ? 0.15 : 0), high[i])), C = "concrete #c3beb3", RED = "metal #5c7f95";
  for (let i = 0; i + 1 < n; i++) { const l = len(q[i], q[i + 1]), k = Math.max(1, Math.round(l / 6)), d = [(q[i + 1][0] - q[i][0]) / l, (q[i + 1][1] - q[i][1]) / l], m = [-d[1], d[0]], X = (t, o, h) => { const p = lerp(q[i], q[i + 1], t); return [p[0] + m[0] * o, hs[i] + (hs[i + 1] - hs[i]) * t + h, -(p[1] + m[1] * o)]; }; for (const t of both) { t.bar(C, X(0, 0, -0.2), X(1, 0, -0.2), 2.3, 0.4); for (const e of [-1.1, 1.1]) t.bar(RED, X(0, e, 1.1), X(1, e, 1.1), 0.08, 0.1); } for (let j = 0; j <= l / 1.5; j++) for (const e of [-1.1, 1.1]) s.bar(RED, X((j * 1.5) / l, e, 0), X((j * 1.5) / l, e, 1.1), 0.05); void k; }
  for (let i = 1; i + 1 < n; i++) if (hs[i] - ground(...q[i]) > 2) for (const t of both) t.bar(C, up3(q[i], -0.4), [q[i][0], hs[i] - 0.3, -q[i][1]], 0.7);
  return { s, light, at: midOf(q) };
}
/** The Tecnológico toward the avenue: its fence of bars between posts, gates, two car parks, trees in rows and lamps. */
function itcFront() {
  const s = shape(), light = shape(), both = [s, light], POST = "paint #e4e0d5", BAR = "metal #51707f", LOW = "paint #c9c3b5", c = Object.values(CAMPUS.itc.buildings), lots = [
    { lot: [[2618, -1364], [2671, -1374], [2673, -1412], [2614, -1401]], ways: [[[2624, -1370], [2664, -1379]], [[2622, -1382], [2670, -1393]], [[2621, -1399], [2666, -1410]]] },
    { lot: [[2888, -1158], [2905, -1152], [2957, -1306], [2938, -1311], [2925, -1262], [2902, -1204]], ways: [[[2896, -1157], [2899, -1169], [2909, -1194], [2918, -1217], [2931, -1247], [2938, -1266], [2941, -1275], [2944, -1292], [2948, -1310]]] }];
  for (const l of lots) { const o = carPark({ lot: l.lot.map(back), ways: l.ways.map((w) => ({ aisle: true, line: w.map(back) })), building: c[0].ring }, { cars: 0.6, trees: 12, solid: c.slice(1).map((b) => b.ring) }); merge(s, o.s); merge(light, o.light); }
  const edge = [[2586, -1082], [2709, -1075], [2871, -1062], [2890, -1084], [2894, -1134], [2963, -1328], [3000, -1428], [3031, -1522], [3016, -1550], [2928, -1559]], gates = [[2880, -1072], [2966, -1300], [2700, -1076]];
  for (let i = 0; i + 1 < edge.length; i++) { const [a, b] = [edge[i], edge[i + 1]], l = len(a, b), n = Math.round(l / 3); for (let k = 0; k < n; k++) { const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n); if (gates.some((v) => len(v, lerp(p, q, 0.5)) < 6)) continue; for (const t of both) t.bar(LOW, up3(p, 0.35), up3(q, 0.35), 0.25, 0.8); s.bar(POST, up3(p, -0.2), up3(p, 2.7), 0.3); light.bar(BAR, up3(p, 2.4), up3(q, 2.4), 0.06, 0.1); for (const h of [0.95, 2.4]) s.bar(BAR, up3(p, h), up3(q, h), 0.06); for (let j = 1; j < 10; j++) s.bar(BAR, up3(lerp(p, q, j / 10), 0.75), up3(lerp(p, q, j / 10), 2.5), 0.04); } }
  for (const [v, d] of [[gates[0], [0.65, -0.76]], [gates[1], [0.336, -0.942]]]) { const X = (a, o, h) => [v[0] + d[0] * a - d[1] * o, ground(...v) + h, -(v[1] + d[1] * a + d[0] * o)]; for (const t of both) { for (const a of [-6.5, 6.5]) block(t, POST, X, a - 0.7, -0.7, a + 0.7, 0.7, -0.5, 5.4); block(t, "paint #4d7288", X, -7.6, -1.1, 7.6, 1.1, 4.6, 5.8); block(t, POST, X, -1.3, 2, 1.3, 5.4, -0.4, 2.8); block(t, "paint #4d7288", X, -1.7, 1.6, 1.7, 5.8, 2.8, 3.1); } block(s, "glass #46545c", X, -1.35, 2.5, 1.35, 4.9, 1.1, 2.2); s.bar("paint #c0392f", X(-5.6, 0.6, 1), X(-1.6, 0.6, 1), 0.1); s.bar("paint #c0392f", X(5.6, 0.6, 1), X(1.6, 0.6, 1), 0.1); }
  for (let i = 4; i < 7; i++) { const [a, b] = [edge[i], edge[i + 1]], l = len(a, b), m = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; for (let t = 5; t < l; t += 15) { const p = lerp(a, b, t / l); if (!gates.some((v) => len(v, p) < 12)) clipped(s, light, [p[0] + m[0] * 3.2, p[1] + m[1] * 3.2], 1.9); } }
  return { s, light, at: [2850, -1310] };
}

// ---------------------------------------------------------------- The three river boulevards
const MALECON = JSON.parse(readFileSync(new URL("./culiacan-malecones.json", import.meta.url), "utf8"));
/** What each boulevard has beside its two roadways: how far the curbs are from their middles, the walk by the river, a cycleway, and its palms, benches and lamps. */
const WALKS = {
  viejo: { curb: 4, walk: [4.4, 7.4], top: "stone #c79a83", edge: "stone #a8a196", palms: 0, trees: 15, bench: 30, lamp: 34 },
  nuevo: { curb: 4, walk: [4.4, 7.2], top: "stone #cbb9a0", edge: "stone #a8a196", palms: 13, trees: 0, bench: 32, lamp: 36 },
  izquierdo: { curb: 4.6, walk: [9, 13], ride: [5.9, 8.3], top: "concrete #cfcac0", edge: "concrete #dedad1", palms: 0, trees: 0, bench: 40, lamp: 36 },
};
const BLOCKS = scene.buildings.map((b) => Array.from({ length: (b.length - 2) / 2 }, (_, i) => [b[2 + i * 2] / 2, b[3 + i * 2] / 2])), STREETS = scene.roads.map((r) => ({ w: Math.abs(r[0]) / 4, line: Array.from({ length: (r.length - 1) / 2 }, (_, i) => [r[1 + i * 2] / 2, r[2 + i * 2] / 2]) }));
/** One stretch of a river boulevard, from `from` to `to` meters along it. */
const malecon = (key, from, to) => () => {
  const s = shape(), light = shape(), W = WALKS[key], r = track(MALECON[key].river.map(xy)), inland = MALECON[key].inland.map(xy), mid = r.at((from + to) / 2), end = min(to, r.l - 1);
  const nearby = (q) => q.some((p) => len(p, mid) < (end - from) * 0.75 + 80), walls = BLOCKS.filter(nearby), own = [MALECON[key].river.map(xy), inland], streets = STREETS.filter((q) => nearby(q.line) && !own.some((o) => besideLine(q.line[floor(q.line.length / 2)], o).far < 2.5)), dug = Object.values(ZONES.underpasses).map((u) => [xy(u.ramps[0]), ...u.tunnel.map(xy), xy(u.ramps[1])]);
  const clear = (p, room = 0.4) => !walls.some((q) => holds(p, q)) && !streets.some((q) => besideLine(p, q.line).far < q.w + 1.2 + room) && !dug.some((q) => besideLine(p, q).far < 7.5) && besideLine(p, inland).far > 3.6;
  const lay = (ts, t0, t1, a, b, m, h) => { for (const t of ts) pave(t, ccw([r.at(t0, a), r.at(t1, a), r.at(t1, b), r.at(t0, b)]), m, h); }, both = [s, light], [w0, w1] = W.walk, STEP = 6;
  /** A lamp with an arm to each side given. */
  const lamp = (t, o, arms) => { const p = r.at(t, o), q = r.at(t, o + 1), n = [q[0] - p[0], q[1] - p[1]], P = (k, h) => { const b = up3(p); return [b[0] + n[0] * k, b[1] + h, b[2] - n[1] * k]; }; s.bar("concrete #c9c5bb", P(0, 0), P(0, 0.5), 0.45); for (const g of both) g.bar("metal #d5d8d8", P(0, 0.3), P(0, 8.8), 0.17); for (const e of arms) { s.bar("metal #d5d8d8", P(0, 8.6), P(e * 1.5, 9), 0.09); s.bar("lamp #fff1d2", P(e * 1.2, 8.97), P(e * 2, 9.03), 0.32, 0.1); } };
  for (let t = from; t < end - 1; t += STEP) {
    const t1 = min(end, t + STEP), c = (t + t1) / 2, ok = (a, b) => [t, c, t1].every((k) => [a, (a + b) / 2, b].every((o) => clear(r.at(k, o)))), sound = ok(w0, w1);
    if (sound) { lay(both, t, t1, w0, w1, W.top, 0.13); lay([s], t, t1, w0 - 0.25, w0, W.edge, 0.17); lay([s], t, t1, w1, w1 + 0.2, W.edge, 0.17); for (let k = 0; k < 2; k++) lay([s], t + k * 3, min(t1, t + k * 3 + 0.12), w0, w1, W.edge, 0.135); }
    if (W.ride && ok(...W.ride)) { const [a, b] = W.ride; lay(both, t, t1, a, b, "concrete #8d8f8c", 0.1); lay([s], t, t1, a - 0.2, a, W.edge, 0.16); lay([s], c - 1, c + 1, (a + b) / 2 - 0.06, (a + b) / 2 + 0.06, "paint #ecebe4", 0.12); if (Math.round(t / STEP) % 14 === 0) for (let k = 0; k < 5; k++) lay([s], t + k * 1.1, t + k * 1.1 + 0.6, a, b, "paint #4f8d62", 0.125); lay(both, t, t1, b, w0 - 0.25, "plain #6d8a4c", 0.07); lay(both, t, t1, W.curb, a - 0.2, "plain #6d8a4c", 0.07); }
    // The strip between the two roadways, where the map leaves room for one.
    const across = [t, t1].map((k) => { const p = r.at(k), far = besideLine(p, inland).far; return besideLine(r.at(k, -far), inland).far < far * 0.25 ? far - W.curb : 0; }), a = -W.curb;
    if (min(...across) - W.curb > 0.7 && max(...across) < 26 && [t, c, t1].every((k) => { const p = r.at(k, -(W.curb + min(...across)) / 2); return !streets.some((q) => besideLine(p, q.line).far < q.w + 1.4) && !dug.some((q) => besideLine(p, q).far < 7.5); })) {
      const ring = ccw([r.at(t, a), r.at(t1, a), r.at(t1, -across[1]), r.at(t, -across[0])]), wide = min(...across) - W.curb; for (const g of both) pave(g, ring, wide > 1.6 ? "plain #648a48" : "concrete #cbc6bb", 0.16);
      for (const [p, q] of [[r.at(t, a), r.at(t1, a)], [r.at(t, -across[0]), r.at(t1, -across[1])]]) s.bar("concrete #d8d4c9", up3(p, 0.1), up3(q, 0.1), 0.22, 0.24);
      if (W.palms && wide > 1.6 && floor(t / W.palms) !== floor(t1 / W.palms)) fanPalm(s, light, r.at(c, -(W.curb + (across[0] + across[1]) / 2) / 2), 7.5 + (floor(t / 6) * 7) % 5 * 0.5);
      if (floor(t / W.lamp) !== floor(t1 / W.lamp)) lamp(t1 - 1.5, -(W.curb + (across[0] + across[1]) / 2) / 2, [-1, 1]);
    } else if (sound && floor(t / W.lamp) !== floor(t1 / W.lamp)) lamp(c, w0 + 0.4, [-1]);
    if (sound && floor(t / W.bench) !== floor(t1 / W.bench)) { const p = r.at(c, w1 - 0.55), u = r.at(c + 1, w1 - 0.55); bench(s, p, [p[0] - u[0], p[1] - u[1]], "concrete #bdb6a9"); s.bar("metal #4a5a55", up3(r.at(c + 1.8, w1 - 0.5), 0.05), up3(r.at(c + 1.8, w1 - 0.5), 0.95), 0.42); }
    // Square openings in the walk, each with a small tree.
    if (sound && W.trees && floor(t / W.trees) !== floor(t1 / W.trees)) { lay([s], t + 0.9, t + 2.1, w0 + 0.2, w0 + 1.4, "dull #6f5b45", 0.14); clipped(s, light, r.at(t + 1.5, w0 + 0.8), 1.5); }
  }
  return { s, light, at: r.at((from + end) / 2) };
};

/** A low solid parapet along the edge of a roof, closed on every side. */
const parapet = (ts, r, h, m, high = 0.7) => { for (const q of sidesOf(ccw(r))) if (q.l > 0.8) for (const t of ts) t.bar(m, q.P(0, -0.2, h + high / 2), q.P(q.l, -0.2, h + high / 2), 0.4, high); };
/** A box of a mall: walls with a parapet, a flat or two-sided roof, and panels along its sides. */
function wing(s, light, [x0, x1, y0, y1], h, { wall = "paint #cbc5ba", ridge = 0, along = "x", roof = "concrete #cbc8c0", base = 0, g, rib = 5 }) {
  const P = (u, v, k) => [u, g + k, -v], w = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  for (const t of [s, light]) {
    t.skin(wall, [w.map(([u, v]) => P(u, v, base ? base : -1)), w.map(([u, v]) => P(u, v, h))], { cap: false, base: base > 0 });
    if (ridge) { const c = [(x0 + x1) / 2, (y0 + y1) / 2], from = P(...c, h - 6), e = 0.8, q = along === "x" ? [[P(x0 - e, c[1], h + ridge), P(x1 + e, c[1], h + ridge)], [P(x0 - e, y0 - e, h), P(x1 + e, y0 - e, h)], [P(x0 - e, y1 + e, h), P(x1 + e, y1 + e, h)]] : [[P(c[0], y0 - e, h + ridge), P(c[0], y1 + e, h + ridge)], [P(x0 - e, y0 - e, h), P(x0 - e, y1 + e, h)], [P(x1 + e, y0 - e, h), P(x1 + e, y1 + e, h)]]; for (const k of [1, 2]) away(t, roof, from, q[k][0], q[k][1], q[0][1], q[0][0]); for (const k of [0, 1]) away(t, "glass #5d7480", from, q[1][k], q[2][k], q[0][k], q[0][k]); } else { lid(t, roof, ccw(w), g + h); parapet([t], w, g + h, wall); }
  }
  if (rib) for (const [a, b] of w.map((p, i) => [p, w[(i + 1) % 4]])) { const n = Math.ceil(len(a, b) / rib), o = [(b[1] - a[1]) / len(a, b), -(b[0] - a[0]) / len(a, b)]; for (let k = 0; k <= n; k++) { const p = lerp(a, b, k / n); s.bar("metal #8c8a85", P(p[0] + o[0] * 0.06, p[1] + o[1] * 0.06, base), P(p[0] + o[0] * 0.06, p[1] + o[1] * 0.06, h), 0.16); } }
  if (!ridge) for (let u = x0 + 7; u < x1 - 5; u += 13) for (let v = y0 + 7; v < y1 - 5; v += 12) { if ((floor(u) * 3 + floor(v)) % 3) s.box("metal #a9aeb0", u, -v, 2.6, 1.9, g + h, g + h + 1.4); else s.box("paint #eef2f2", u, -v, 3.4, 1.4, g + h, g + h + 0.35); }
}

const S360 = (page) => `https://www.sinaloa360.com/${page}/ (Fotografía: Miguel Angel Victoria / Sinaloa 360, CC BY 4.0)`, FROM = "Outlines and paths are from OpenStreetMap.";
/** What the files of the best-known landmarks share with this one. Each has a file of its own: culiacan-catedral.mjs, culiacan-lomita.mjs, culiacan-constitucion.mjs and culiacan-aeropuerto.mjs. */
const KIT = { LAT, LON, KX, KY, xy, ground, scene, shape, plain: plainShape, pave, cut, area, ccw, inset, grow, strip, lerp, len, away, turned, frame, slab, tier, bank, railing, floods, block, pipe, bed, bench, bollard, up3: typeof up3 === "undefined" ? undefined : up3, wallAlong, clipped, fanPalm, palmTuft, car, carPark, holds, sidesOf, lid, cross, sub, round };
/** A model from one of those files, read only when it is drawn. */
const from = (file, name) => async () => (await import(`./culiacan-${file}.mjs`))[name](KIT);
const ALL = {
  "plazuela-obregon": { make: square, open: true, building: "w1480969314", name: "Quiosco de la Plazuela Obregón", notes: `${FROM} The bandstand is a plain shape with a guessed height, look and side for its steps, because no photo with a certain open license was found. The paving, planted beds and benches of the square and the paving of Paseo del Ángel are simplified, with estimated widths and colors.` },
  "parque-revolucion-culiacan": { make: revolution, open: true, building: "w183266131", name: "Parque Revolución", notes: `${FROM} The clock tower is drawn from ${photo("Torre reloj monumental del Parque Revolución.jpg")}. Its height of about 11 m and its place beside the mapped fountain are estimated. The chess tables are from ${photo("Mesas de ajedrez al aire libre.jpg")}, and their places are estimated.` },
  "catedral-de-culiacan": { make: from("catedral", "cathedral"), building: "w139261069", name: "Catedral de Nuestra Señora del Rosario", notes: `${FROM} The outline is from the map. The heights, windows, towers and dome were measured in photos at ${S360("catedral-de-culiacan")}: the front straight on, with its 25 m on the map as the scale, and an aerial view fitted to the outline. That gives about 52 m to the crosses, give or take 2 m. The north side is drawn like the south one. The statue on the gable, the inscription and the pictures in the stained glass are left out.` },
  "catedral-atrio": { make: from("catedral", "forecourt"), open: true, building: "w196801460", name: "Atrio de la Catedral de Culiacán", notes: `${FROM} The stairs, the fence and its gates, the lanterns, the red bed and the palms stand where photos at ${S360("catedral-de-culiacan")} show them, measured from one aerial view. The map's ground is higher along the avenue than it really is, so the number of steps you see changes from end to end. The north side of the fence is estimated.` },
  "la-lomita-terraza": { make: from("lomita", "terrace"), open: true, building: "w281789883", name: "Mirador de La Lomita", notes: `${FROM} Everything else is drawn from the photos at ${S360("la-lomita")} alone. The cross, 30.5 m high with arms 13 m wide, its place and the places of the trees and lamp posts were measured in them, to within a meter or two. The terrace is level, as in the photos, so its stone wall is as high as the map's smoother hill lets it be, and lower than the real one. Estimated: how thick the cross is from front to back, the bells, the size of the paving slabs, the planters and the railing.` },
  "aeropuerto-plataforma": { make: from("aeropuerto", "apron"), open: true, building: "w27033880", replaces: ["w669909600", "w669909601", "w669909602"], name: "Plataforma del Aeropuerto de Culiacán", notes: `Outline, stands and the tower's outline: OpenStreetMap. Photos: ${S360("aeropuerto-internacional-de-culiacan")}; https://commons.wikimedia.org/wiki/File:Hpim2153zd7.jpg and https://commons.wikimedia.org/wiki/File:Hpim2154kn4.jpg (CC BY-SA 3.0). Estimated from them: the tower (16.7 m to its roof), offices, masts, bridges, carts, lines and lawns. Made up: which stands are taken and where carts wait. Planes have no airline's colors.` },
  ...Object.fromEntries(["sur", "centro", "norte"].map((part, i) => [`aeropuerto-pista-${part}`, { make: runway(i), open: true, partly: true, building: "w27033852", name: "Pista del Aeropuerto de Culiacán", notes: `${FROM} Its 45 m of width and 2,300 m between the thresholds are from https://www.airport-technology.com/projects/federal-de-bachigualato-international-airport-culiacn-airport/. The map's line is 124 m longer, and which end those meters belong to is estimated. Markings, lights and the widths of the taxiways are typical ones.` }])),
  "aeropuerto-estacionamiento": { make: from("aeropuerto", "parking"), open: true, building: "w417053853", name: "Estacionamiento del Aeropuerto de Culiacán", notes: `Aisles, roads and crossings: OpenStreetMap. Photos: ${S360("aeropuerto-internacional-de-culiacan")}; https://commons.wikimedia.org/wiki/File:Aeropuerto_Culiacan.jpg (public domain). Lamps, mast, curbs, palms, hedges and trees follow them. Estimated: where those stand, the bays, sails, barriers, fence and plain cars.` },
  "puente-negro": { make: blackBridge, open: true, building: "w139144821", name: "Puente Negro", notes: `${FROM} The arched trusses, girders and piers are drawn from photos at ${S360("puente-negro-en-culiacan-sinaloa")}. The length of each truss (56 m), its height (11 m) and where the third one stands are estimated.` },
  "asta-monumental": { make: pole, open: true, building: "n1460579476", name: "Asta Monumental", notes: `Its place is from OpenStreetMap. The mast's 75 m, and 77 m with its lightning rod, are from the page below. Wikipedia gives 50 m for the whole program of such flagpoles, not for this one. Its thickness and base are estimated from photos at ${S360("asta-bandera-monumental")}. The flag is left out.` },
  "parque-constitucion": { make: from("constitucion", "park"), open: true, building: "w469328712", name: "Parque Constitución", notes: `${FROM} Courts, fields, track, pools, roofs, walks and car park are measured from its outlines. The tennis courts, frontón, pool roof, open-air theater, plaza and Salón de la Fama follow an aerial photo by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0), https://www.sinaloa360.com/parque-las-riberas-de-culiacan/. Estimated: heights, the look and colors of the southern courts and their roofs, gates, fence, lamps, benches, bins, small stands and planted beds.` },
  "zoologico-culiacan": { make: from("constitucion", "zoo"), open: true, building: "w197322396", name: "Zoológico de Culiacán", notes: `${FROM} The entrance hall's roof, the big aviary, the ribbed roof with skylights, the round basin, the cages, the orange roof and the walls follow an aerial photo by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0), https://www.sinaloa360.com/parque-las-riberas-de-culiacan/. The paths in the southwest are the map's. The way from the entrance to them, the yards for animals between them, their shelters and rocks, everything under the entrance roof, and heights are estimated. No animals, murals or lettering are drawn.` },
  "estadio-borrego": { make: from("constitucion", "baseball"), open: true, building: "w1482653553", name: "Estadio Gloria Guadalupe Borrego", notes: `${FROM} The field and the bent grandstand lie on their outlines there, and the grandstand's height of about 7 m is the one that the map had. No open photo was found, so its steps and roof, the infield, the nets, dugouts, fence and colors are typical ones.` },
  "parque-87-juegos": { make: fair, open: true, building: "w469330047", name: "Parque Culiacán 87", notes: `The Ferris wheel, the deck on scaffolding and the tables are drawn from ${photo("Parque 87.jpg")} (CC BY-SA 4.0), whose coordinates give the place. Heights and the exact spots are estimated.` },
  "parque-87-tobogan": { make: slide, open: true, building: "w1446639803", name: "Tobogán del Parque 87", notes: `${FROM} The slide's height of about 7.5 m and its colors are estimated.` },
  "parque-87-beisbol": { make: diamonds, open: true, building: "w1481441550", name: "Campos de béisbol del Parque 87", notes: `${FROM} Which corner is home is read from the shape of each field.` },
  "central-estacionamiento": { make: parking, open: true, building: "w287835765", name: "Estacionamiento de la Central de Autobuses", notes: `${FROM} The lines of the bays are typical ones.` },
  "puente-bimodal": { make: () => bimodal(), open: true, building: "w230787298", name: "Puente Bimodal", road: { height: DECK1, width: 4.6, ends: BIMODAL }, notes: `${FROM} The masts and cables are drawn from photos at ${S360("parque-las-riberas-de-culiacan")} and ${S360("torre-tres-rios")}. The masts' height of about 15 m over the deck is estimated from them.` },
  "puente-arcos-tamazula": { make: arches, open: true, building: "w475153307", name: "Puente peatonal del río Tamazula", notes: `${FROM} The arches and the winding ramp are drawn from photos at ${S360("parque-las-riberas-de-culiacan")} and ${photo("Culiacan bridge2019.jpg")} (CC BY-SA 4.0), whose coordinates give the bridge. Heights are estimated.` },
  ...Object.fromEntries(Object.keys(STRETCH).map((k) => [`riberas-${k}`, { make: riverside(k), open: true, partly: true, building: k === "isla" ? "w132768064" : "r12140667", name: k === "isla" ? "Isla de Orabá" : "Parque Las Riberas", notes: `${FROM} The lanes and lines of the cycle path, its lamps, bins, the climbing frame and the painted skate park are drawn from photos at ${S360("parque-las-riberas-de-culiacan")}. The widths of the paths, the distance between lamps, the size of the skate park and the heights of the footbridges are estimated. Walks that no photo shows have plain colors.` }])),
  "puente-humaya": { make: () => bimodal(HUMAYA, DECK2, [[0.09, 13], [0.36, 14.5], [0.64, 14.5], [0.91, 13]]), open: true, building: "w1067696347", name: "Puente peatonal del río Humaya", road: { height: DECK2, width: 4.6, ends: HUMAYA }, notes: `${FROM} The white masts and cables are drawn from aerial photos at ${S360("parque-las-riberas-de-culiacan")}, which show it beside its sister, Puente Bimodal. The number of masts, their height and the deck's are estimated.` },
  "quintas-camellones-sur": { make: xicotencatl(false), open: true, partly: true, building: "w139610113", name: "Bulevar Xicoténcatl", notes: `${FROM} The planted medians are from INEGI's Marco Geoestadístico (2025).` },
  "quintas-camellones-norte": { make: xicotencatl(true), open: true, partly: true, building: "w139632202", name: "Bulevar Xicoténcatl", notes: `${FROM} The planted medians are from INEGI's Marco Geoestadístico (2025).` },
  "aguaruto-penitenciaria": { make: prison, open: true, building: "w1100700995", name: "Centro Penitenciario de Aguaruto", notes: `OpenStreetMap has no outline of the prison yet, so this uses the number of the street beside it. Name and spot: INEGI's DENUE (2026). Blocks: Overture Maps, as high as Google Open Buildings 2.5D Temporal (2023) reads. Which blocks belong to it, the line of the wall and its 5 m are estimated, and colors and windows are typical ones. Watchtowers, gates and everything inside are left out on purpose.` },
  "forum-estacionamiento": { make: forumPark, open: true, building: "w139817196", name: "Estacionamiento de Forum Culiacán", notes: `${FROM} The aisles are the map's. The clipped trees in yellow curbs, the palms and the white lamps are drawn from photos at ${S360("forum-culiacan")}. The white parking deck beside the store is from an aerial photo at ${S360("parque-las-riberas-de-culiacan")}, and its outline is read from Google Open Buildings 2.5D Temporal (2023). Their places, the bays and the plain cars are estimated.` },
  "uas-deportes": { make: uasSports, open: true, building: "w291847753", name: "Ciudad Universitaria", notes: `${FROM} The ballparks and their stands, the track, the pool, the blue masts, the clipped trees and the orange gate follow aerial photos at ${S360("universidad-autonoma-de-sinaloa")}. The sizes of the stands, the exact spots of the masts and trees, the parking bays and the cars are estimated. Lettering is left out.` },
  "uas-andadores": { make: uasWalks, open: true, building: "w132768116", name: "Universidad Autónoma de Sinaloa", notes: `${FROM} The walks, service roads and car parks of Ciudad Universitaria are the map's. Their widths, the lamps, the bays and the plain cars are estimated.` },
  "uadeo-campus": { make: uadeo, open: true, building: "w131575198", name: "Universidad Autónoma de Occidente", notes: `${FROM} The walks, service roads, car park, track and ball field of the UAdeO are the map's. The bays, lamps, clipped trees and plain cars are estimated.` },
  "tec-monterrey-campus": { make: tec, open: true, building: "w584077531", name: "Tecnológico de Monterrey", notes: `${FROM} The sports fields, the aisles of the car park and one walk are the map's. The paved walks, black lamps with white globes and benches follow photos at ${S360("campus-sinaloa-del-tec-de-monterrey")}, and their places are estimated.` },
  "tecnologico-culiacan-campus": { make: itc, open: true, building: "w177421427", name: "Tecnológico de Culiacán", notes: `${FROM} The service roads and the ball field of the Tecnológico de Culiacán are the map's. No openly licensed photo was found, so the covered walks between the halls are estimated.` },
  "use-estacionamiento": { make: usePark, open: true, building: "w191518825", name: "Estacionamiento de la Unidad de Servicios Estatales", notes: `${FROM} The car park, its aisles and the walk to the door are the map's. The bays, the lamps and the plain cars are estimated.` },
  "jardin-botanico-senderos": { make: garden, open: true, building: "w293249494", name: "Jardín Botánico Culiacán", notes: `${FROM} The paths and the car park are the map's. The round island with its tree, the red gate and the bamboo follow photos at ${S360("jardin-botanico-culiacan")}. The spots of the gate and the bamboo are estimated. The garden's artworks are left out, also those that look like buildings.` },
  "palacio-gobierno-explanada": { make: palaceSquare, open: true, building: "w292128694", name: "Explanada del Palacio de Gobierno", notes: `${FROM} The lawns, the walks and the edge of the square are the map's. The dark plates, the low walls and the steps follow an aerial photo at ${S360("palacio-de-gobierno-de-sinaloa")}. The lamps, the clipped trees and the size of the plates are estimated. The flagpole stands bare.` },
  "ayuntamiento-jardin": { make: cityHallGarden, open: true, building: "w292374363", name: "Jardín del Ayuntamiento", notes: `The two fountains, the white fence, the brick walk, the lamps and the paved side under palms follow photos at ${S360("palacio-municipal-de-culiacan")}. Sizes and spacing are estimated. The advertising screen is left out, and the flagpole stands bare.` },
  "la-lomita-ladera": { make: from("lomita", "stairs"), open: true, building: "w190387319", name: "Escalinata de La Lomita", notes: `${FROM} Everything else is drawn from the photos at ${S360("la-lomita")} alone: flights with landings between blue-gray side walls, small lamps in them, the gate, eight wide steps at the street, lamp posts, low dry walls and the fence on its stone wall. The stairs have 115 steps in nine flights here. Their number, the landings and the slope are estimated, since they follow the map's smoother hill. So are the places of the trees.` },
  "puente-peatonal-galerias": { make: () => overpass([[3007.4, -1434.1], [3005.7, -1428.8], [3031.4, -1420.1], [3036, -1418.4]], [0, 63.6, 65.4, 70.8]), open: true, building: "w130718883", name: "Puente peatonal de Galerías", notes: `${FROM} Its height, posts and railings are estimated.` },
  "tecnologico-culiacan-frente": { make: itcFront, open: true, building: "w140045355", name: "Acceso del Tecnológico de Culiacán", notes: `${FROM} The edge of the campus and the service roads are the map's. No openly licensed photo was found, so the fence, the gates, the bays, the trees and the plain cars are estimated.` },
  ...Object.fromEntries(Object.entries(ZONES.underpasses).map(([k, u]) => [`paso-${k}`, { make: underpass(k), open: true, building: u.way, name: u.name, notes: `${FROM} The covered stretch is as long as the map's tunnel. The map gives no depth, so the 7.2 m, the ramps of 62 to 70 m, the walls, the railings and the lamps are estimated.` }])),
  ...Object.fromEntries(Object.entries(ZONES.bridges).map(([k, b]) => [`vial-${k}`, { make: roadBridge(k), open: true, building: b.way, name: b.name, notes: `${FROM} The road's height is the map's estimate. Beams, wall piers and railings follow aerial photos of the city's river bridges at ${S360("parque-las-riberas-de-culiacan")}. The piers' places, the lamps and all sizes are estimated.` }])),
  "explanada-asta": { make: meeting, open: true, building: "w1480977647", name: "Explanada del Asta Bandera", notes: `${FROM} The lawns, the pool and the paving are drawn from an aerial photo at ${S360("parque-las-riberas-de-culiacan")}. Lettering and the flag are left out.` },
  "jardin-botanico-estanque": { make: lilies, open: true, building: "w179930786", name: "Jardín Botánico Culiacán", notes: `${FROM} The lily pond is drawn from photos at ${S360("jardin-botanico-culiacan")}. The garden's artworks are left out.` },
  ...Object.fromEntries(Object.entries(GROUNDS).map(([id, g]) => [id, { make: grounds(g), open: true, building: g.building, name: g.name, notes: `${FROM} Colors and lines are typical ones.` }])),
  "aguaruto-plazuela": { make: townSquare, open: true, building: "w273009379", name: "Plazuela de Aguaruto", notes: `${FROM} The kiosk's spot and size are from Overture Maps. No open photo of it was found, so its shape, the walks, beds and lamps are typical ones.` },
  "aguaruto-panteon": { make: cemetery, open: true, building: "w294293568", name: "Panteón Aguaruto", notes: `${FROM} Each tomb stands where Overture Maps has an outline, as high as Google Open Buildings 2.5D Temporal (2023) reads, within 1.3 to 3.2 m. Their colors and crosses are typical ones. The name is from INEGI's business directory (DENUE, 2026).` },
  "aguaruto-cam-10": { make: schoolYard, open: true, building: "w294293590", name: "Centro de Atención Múltiple 10", notes: `${FROM} Roofs and heights are from Overture Maps and Google Open Buildings 2.5D Temporal (2023). Colors and windows are typical ones. The name is from INEGI's business directory (DENUE, 2026).` },
  "aguaruto-beisbol": { make: townDiamond, open: true, building: "w294293581", name: "Campo de béisbol de Aguaruto", notes: `${FROM} Which corner is home is read from the shape of the field.` },
  "aguaruto-lopez-mateos": { make: avenue, open: true, building: "w765951831", name: "Avenida Adolfo López Mateos", notes: `${FROM} The map has two roadways 6 to 9 m apart. The grass between them is estimated.` },
  "aguaruto-carretera": { make: highway("west"), open: true, building: "w776254366", name: "Carretera Culiacán - Altata", notes: `${FROM} The planted medians are from INEGI's Marco Geoestadístico (2025).` },
  "aguaruto-carretera-oriente": { make: highway("east"), open: true, building: "w129171259", name: "Carretera Culiacán - Altata", notes: `${FROM} The planted medians are from INEGI's Marco Geoestadístico (2025).` },
  "iglesia-del-carmen": { make: carmen, building: "w131846676", name: "Iglesia del Carmen", notes: `${FROM} The pointed arch, its colors and the screen behind it are drawn from photos at ${S360("parroquia-de-nuestra-senora-del-carmen")}. The height of about 20 m is estimated from its width, and the length of the vault is a guess. The picture over the door is left out.` },
};
/** The three river boulevards, in stretches that stay within reach of one model. */
const RIVERS = {
  viejo: { name: "Malecón Viejo", ids: ["w1357644302", "w130846668", "w286557476", "w130846667"], notes: "The two roadways are from OpenStreetMap. Photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0) at https://www.sinaloa360.com/rio-tamazula/ show the walk with trees and lamps along it. The paving, benches, lamps and the size of the trees are estimated." },
  nuevo: { name: "Malecón Nuevo", ids: ["w131258357", "w288319892", "w1065370907", "w1065370908", "w1065370909"], notes: "Boulevard Diego Valadés Ríos, whose two roadways are from OpenStreetMap. A photo on Wikimedia Commons calls it the Malecón Nuevo. The planted strip, palms, paving, benches and lamps are estimated." },
  izquierdo: { name: "Malecón Margen Izquierdo", ids: ["w1590607497", "w193020652", "w1592185211", "w1592185213"], notes: "The two roadways are from OpenStreetMap. The state government says its first 4.5 of 6 km opened on December 6, 2026, 32 m wide with a 4 m walk by the river, a cycleway, benches and LED lamps: https://sinaloa.gob.mx/con-el-malecon-margen-izquierdo-no-solo-buscamos-la-materializacion-sino-impulsar-obras-que-reconstruyan-el-tejido-social-gobernadora-graciela-dominguez/. Where each part lies within that width is estimated." },
};
for (const [key, r] of Object.entries(RIVERS)) { const l = track(MALECON[key].river.map(xy)).l, n = r.ids.length; r.ids.forEach((id, i) => { ALL[`malecon-${key}-${i + 1}`] = { make: malecon(key, (l * i) / n, (l * (i + 1)) / n), open: true, building: id, name: r.name, notes: r.notes }; }); }
for (const d of ["models", "near"]) mkdirSync(folder + d, { recursive: true });
/** Terraces and stairs that people can walk on, model by model. The map itself keeps them as one list. */
const PAVED = new URL("culiacan-floors.json", import.meta.url), FLOORS = existsSync(PAVED) ? JSON.parse(readFileSync(PAVED, "utf8")) : {};
const chosen = process.argv.slice(2), facts = read("facts.json");
for (const [id, o] of Object.entries(ALL)) {
  if (chosen.length && !chosen.includes(id)) continue;
  const { s, light, at: [x, y], floors, gates = o.gates?.() } = await o.make(), foot = Math.round(smooth([2 * x, 2 * y]) * 10) / 10;
  const soup = async (t) => { for (const p of t.sets.values()) for (let j = 0; j < p.length; j += 3) { p[j] -= x; p[j + 1] -= foot; p[j + 2] += y; } return readGlb(glb(t)); };
  const { soup: fine, ...pictures } = await soup(s), { full, small, faces, smallFaces } = await packNear(fine, pictures);
  const model = { id, building: o.building, name: o.name, by: "eduardoemb", at: [LAT + y / KY, LON + x / KX].map((v) => Math.round(v * 1e7) / 1e7), ...(!o.plain && { near: true }), ...(o.open && { open: true }), ...(o.partly && { partly: true }), ...(gates && { gates }), ...(o.road && { road: o.road }), replaces: o.replaces ?? [], source: `https://www.openstreetmap.org/${{ n: "node", w: "way", r: "relation" }[o.building[0]]}/${o.building.slice(1)}`, license: "ODbL-1.0", notes: o.notes, ...(await lightShape((await soup(light)).soup)) };
  saveModel(folder, model); if (!o.plain) { writeFileSync(`${folder}near/${id}.bin`, full); writeFileSync(`${folder}near/${id}-small.bin`, small); }
  scene = addToScene(scene, model, place.center); facts[o.building] = { ...facts[o.building], name: facts[o.building]?.name ?? o.name };
  if (floors) FLOORS[id] = floors.map(({ width, line }) => [width, ...line.flatMap(([a, b, h]) => [a, b, h].map((v) => Math.round(v * 200) / 100))]);
  console.log(`${o.name}: ${faces} triangles up close (${Math.round(full.length / 1024)} KB), ${smallFaces} on a phone (${Math.round(small.length / 1024)} KB)`);
}
writeFileSync(PAVED, `{\n${Object.entries(FLOORS).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
const raised = Object.values(FLOORS).flat(); if (raised.length) scene.floors = raised; else delete scene.floors;
writeFileSync(`${folder}scene.json`, JSON.stringify(scene));
cuts();
// The map gives the terminal no name of its own, so a rebuild drops it.
facts.w27033890 = { name: "Aeropuerto Internacional de Culiacán", use: "transportation", ...facts.w27033890 };
writeFileSync(`${folder}facts.json`, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
