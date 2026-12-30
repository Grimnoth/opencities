// Janardhana Temple in Varkala. The plans of the wall, the halls, the west gate and the open court are from OpenStreetMap. The rest was measured in openly licensed photos, listed in places/in/varkala/SOURCES.md, to about 1 m on the ground and 0.5 m in height.
// The shrine inside the court and the depth of the open pavilion are estimates. How the east gate looks isn't known, so there is only the opening that the map has.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { glb, mix, rect, round, shape } from "./tools.mjs";

const NAME = "janardanaswamy-temple", ORIGIN = [8.73202, 76.70999];
const GRANITE = "ashlar #7b7066", DARK = "ashlar #5b534c", FLOOR = "stone #a39a8d", CREAM = "paint #e3d9b4", WHITE = "paint #ebe7dc", RED = "paint #8e3a2c", CORAL = "paint #c0694c", BLUE = "paint #4b86ad", SKY = "paint #8fc0d8", OCHRE = "paint #d69a3a", NIGHT = "paint #2f3f5a", TIMBER = "paint #58402f", YELLOW = "paint #c98f2b", SHADOW = "paint #2b2521";
const PLINTH = "stone #8f4a38", TILE = "slate #a34f38", TILE_DARK = "slate #8a4231", COPPER = "copper #8a6244", GOLD = "gold #c29a45";
const { PI, cos, sin, hypot, max, min } = Math;
const s = shape();

// Everything below is in meters east and north of the origin. The tools want south, so the sign turns here once.
// `spun` turns a part around by 180 degrees about a spot, so that a part drawn to look east looks west.
let spun = null;
const spin = (e, n) => (spun ? [2 * spun[0] - e, 2 * spun[1] - n] : [e, n]);
const box = (m, e0, e1, n0, n1, y0, y1) => { const [e, n] = spin((e0 + e1) / 2, (n0 + n1) / 2); s.box(m, e, -n, e1 - e0, n1 - n0, y0, y1); };
const at = (e, n, y) => { const [a, b] = spin(e, n); return [a, y, -b]; };
/** A face seen from outside, whose corners run counterclockwise. */
const face = (m, ...p) => { for (let i = 1; i + 1 < p.length; i++) s.tri(m, p[0], p[i], p[i + 1]); };
const turned = (m, e, n, profile, sides = 24, options) => { const [a, b] = spin(e, n); return s.skin(m, profile.map(([r, y]) => round(r, y, sides, a, -b)), options); };

/** A hipped roof over a rectangle, with a thin edge, a timber underside and ridge tiles. `cut` ends it at a smaller rectangle instead of a ridge. */
function hip(e0, e1, n0, n1, eave, top, { m = TILE, cut } = {}) {
  const w = e1 - e0, d = n1 - n0, half = min(w, d) / 2, k = cut ?? half, lower = [[e0, n0], [e1, n0], [e1, n1], [e0, n1]], upper = [[e0 + k, n0 + k], [e1 - k, n0 + k], [e1 - k, n1 - k], [e0 + k, n1 - k]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, a = lower[i], b = lower[j], c = upper[j], f = upper[i];
    face(TIMBER, at(...a, eave - 0.16), at(...b, eave - 0.16), at(...b, eave), at(...a, eave));
    // Rows of clay tiles, each a little proud of the one above it.
    const rows = max(3, Math.round(hypot(k, top - eave) / 0.55));
    for (let r = 0; r < rows; r++) {
      const t0 = r / rows, t1 = (r + 1) / rows, p = (u, v, t) => u.map((x, q) => mix(x, v[q], t)), y0 = mix(eave, top, t0) + 0.05, y1 = mix(eave, top, t1);
      const q = [p(a, f, t0), p(b, c, t0), p(b, c, t1), p(a, f, t1)];
      face(TILE_DARK, at(...q[0], y0 - 0.06), at(...q[1], y0 - 0.06), at(...q[1], y0), at(...q[0], y0));
      face(r % 2 ? m : TILE_DARK, at(...q[0], y0), at(...q[1], y0), at(...q[2], y1), at(...q[3], y1));
    }
    if (hypot(f[0] - a[0], f[1] - a[1]) > 0.5) s.bar(TILE_DARK, at(...a, eave + 0.06), at(...f, top + 0.06), 0.22);
  }
  face(TIMBER, ...[...lower].reverse().map((q) => at(...q, eave - 0.16)));
  if (!cut) { const [a, , c] = upper; if (hypot(c[0] - a[0], c[1] - a[1]) > 0.2) s.bar(TILE_DARK, at(...a, top + 0.08), at(...c, top + 0.08), 0.26); }
}
const column = (e, n, y0, y1, w = 0.42, m = GRANITE) => { box(m, e - w * 0.75, e + w * 0.75, n - w * 0.75, n + w * 0.75, y0, y0 + 0.35); box(m, e - w / 2, e + w / 2, n - w / 2, n + w / 2, y0 + 0.35, y1 - 0.3); box(m, e - w * 0.8, e + w * 0.8, n - w * 0.8, n + w * 0.8, y1 - 0.3, y1); };

// The outer wall with its red coping. Photos show red and white stripes beside the west gate, and stone lamps in rows along the inner face of the east wall, north of the gate. Everywhere else it is plain.
function wall(points, { striped = false, lamps = false } = {}) {
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b] = [points[i], points[i + 1]], long = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(long / (striped ? 0.55 : 4)));
    for (let k = 0; k < n; k++) { const p = (t, y) => at(mix(a[0], b[0], t), mix(a[1], b[1], t), y); s.bar(striped && k % 2 ? RED : striped ? WHITE : CREAM, p(k / n, 1.15), p((k + 1) / n, 1.15), 0.5, 2.3); }
    const p = (t, y) => at(mix(a[0], b[0], t), mix(a[1], b[1], t), y);
    s.bar(RED, p(0, 2.38), p(1, 2.38), 0.78, 0.17); s.bar(RED, p(0, 2.52), p(1, 2.52), 0.46, 0.14);
    // The corners go around the court the same way, so the inner face is always on the right.
    if (!lamps) continue;
    const u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], inward = [u[1], -u[0]];
    for (let k = 0; k < Math.floor(long / 0.7); k++) { const t = (k + 0.5) * 0.7, e = a[0] + u[0] * t + inward[0] * 0.33, q = a[1] + u[1] * t + inward[1] * 0.33; turned(DARK, e, q, [[0.05, 0.75], [0.12, 0.95], [0.05, 1.1], [0.13, 1.35], [0.04, 1.6]], 5); }
  }
}
wall([[-41.6, -43.3], [-42.3, -20.5]]); wall([[-42.3, -20.5], [-42.4, -16]], { striped: true }); wall([[-42.7, -6.2], [-42.8, -1.7]], { striped: true }); wall([[-42.8, -1.7], [-43.4, 21.5], [-17.6, 22.2]]);
wall([[12.4, 23], [26.2, 23.4]]); wall([[30.2, 23.5], [37.1, 23.7]]); wall([[37.1, 23.7], [37.9, -4.5]], { lamps: true }); wall([[38.1, -11], [38.9, -41.1], [-41.6, -43.3]]);

// Stone paths where the map has them, and from the west gate to the door across from it.
box(FLOOR, 26.4, 29.4, -28, 23, 0, 0.07); box(FLOOR, -26, 29, 2.4, 5.2, 0, 0.08); box(FLOOR, -26, 29, -30, -27.2, 0, 0.08); box(FLOOR, -27, -24, -30, 5.2, 0, 0.09); box(FLOOR, -37.2, -22.6, -12.4, -9.4, 0, 0.1);

// The west gate: a small hall with a tiled roof in two tiers, and a gabled porch in front. A passage runs through it between two stone platforms. It is drawn looking east and then turned around.
{
  const e = -39.75, n = -11.05, w = 4.65, d = 2.5;
  spun = [e, n];
  box(FLOOR, e - d - 0.6, e + d + 0.9, n - 0.95, n + 0.95, 0, 0.12);
  for (const side of [-1, 1]) box(GRANITE, e - d - 0.6, e + d + 0.9, side < 0 ? n - w - 0.3 : n + 0.95, side < 0 ? n - 0.95 : n + w + 0.3, 0, 0.75);
  for (const side of [-1, 1]) box(WHITE, e - d + 0.5, e + d - 1, side < 0 ? n - w + 0.5 : n + 0.95, side < 0 ? n - 0.95 : n + w - 0.5, 0.75, 3.35);
  box(TIMBER, e - d + 0.5, e + d - 1, n - 0.95, n + 0.95, 3.15, 3.35);
  for (const x of [e - d + 0.1, e + d - 0.3]) for (const y of [-w + 0.3, -w / 2 - 0.2, w / 2 + 0.2, w - 0.3]) column(x, n + y, 0.75, 3.35, 0.3);
  hip(e - d - 1.1, e + d + 1.1, n - w - 1.1, n + w + 1.1, 3.35, 5.0, { cut: 2.1 });
  box(TIMBER, e - 1.4, e + 1.4, n - w + 1.1, n + w - 1.1, 4.8, 6.1);
  for (let k = 0; k <= 14; k++) for (const x of [e - 1.46, e + 1.46]) box(YELLOW, x - 0.03, x + 0.03, n - 3.5 + k * 0.5 - 0.05, n - 3.5 + k * 0.5 + 0.05, 5, 6);
  hip(e - 2.4, e + 2.4, n - w + 0.3, n + w - 0.3, 6.1, 7.8);
  // The porch's gable looks east, over the steps that climb to it.
  const x0 = e + 1.2, x1 = e + d + 2.1, y0 = 3.05, y1 = 5.75, h = 2.75;
  for (const side of [-1, 1]) {
    const low = n + side * h, up = [at(x0, n, y1), at(x1, n, y1)], down = [at(x0, low, y0), at(x1, low, y0)];
    face(TILE, ...(side < 0 ? [down[0], down[1], up[1], up[0]] : [down[1], down[0], up[0], up[1]]));
    face(TIMBER, ...(side < 0 ? [up[0], up[1], down[1], down[0]] : [up[1], up[0], down[0], down[1]]).map(([a, b, c]) => [a, b - 0.12, c]));
    s.bar(YELLOW, at(x1, low, y0 - 0.05), at(x1, n, y1 - 0.05), 0.12, 0.34);
    for (const x of [x1 - 0.7, x1 - 2.1]) column(x, n + side * 1.55, 0.75, 4.1, 0.34);
  }
  face(TIMBER, at(x1 - 0.5, n - 1.5, 4.2), at(x1 - 0.5, n + 1.5, 4.2), at(x1 - 0.5, n, 5.55));
  turned(GOLD, x1, n, [[0.06, 5.8], [0.13, 6], [0.02, 6.35]], 8);
  for (let k = 0; k < 3; k++) box(k % 2 ? "stone #9a4a3a" : "stone #a85443", e + d + 0.9, e + d + 1.3 + k * 0.4, n - 5.5, n + 5.5, -1, 0.1 - k * 0.17);
  spun = null;
}

// The north gate stands at the head of a long flight of steps: two posts and a painted arch.
for (const e of [26.2, 30.2]) { box(CREAM, e - 0.5, e + 0.5, 22.9, 24.1, 0, 3.3); box(CORAL, e - 0.65, e + 0.65, 22.75, 24.25, 3.3, 3.6); }
box(CORAL, 26.2, 30.2, 23, 24, 3.1, 3.55);
function niche(e, n, y, r, facing, back = NIGHT) {
  // A round arch on a wall that looks north or east, with a plain figure in it.
  const p = (u, v, out) => (facing === "north" ? at(e - u, n + out, y + v) : at(e + out, n + u, y + v)), parts = 12, bow = (q, k) => [-cos((k / parts) * PI) * q, sin((k / parts) * PI) * q + r * 0.45];
  for (let k = 0; k < parts; k++) {
    const [a, b, c, d] = [bow(r, k), bow(r, k + 1), bow(r * 0.76, k + 1), bow(r * 0.76, k)], m = k % 2 ? OCHRE : CORAL;
    face(m, p(...d, 0.3), p(...c, 0.3), p(...b, 0.3), p(...a, 0.3)); face(CORAL, p(...a, 0.3), p(...b, 0.3), p(...b, -0.3), p(...a, -0.3));
    face(back, p(0, r * 0.45, 0.08), p(...c, 0.08), p(...d, 0.08)); face(CORAL, p(0, r * 0.45, -0.3), p(...a, -0.3), p(...b, -0.3));
  }
  for (const side of [-1, 1]) s.bar(SKY, p(side * r * 0.88, 0, 0), p(side * r * 0.88, r * 0.45, 0), r * 0.24, 0.6);
  face(back, p(-r * 0.76, 0, 0.08), p(r * 0.76, 0, 0.08), p(r * 0.76, r * 0.45, 0.08), p(-r * 0.76, r * 0.45, 0.08));
  s.bar(OCHRE, p(0, 0, 0.2), p(0, r * 0.7, 0.2), r * 0.42, 0.2); s.bar(SKY, p(0, r * 0.7, 0.2), p(0, r * 1.02, 0.2), r * 0.24, 0.2);
}
niche(28.2, 23.5, 3.55, 1.55, "north");

// The red steps climb from the road to the north gate, between two sloping walls. A photo shows the steps, the walls and the gate, but not how high they climb: that is the drop of the map's own ground from the gate to the road, and about 60 steps are counted in the photo.
// `FLIGHT` is where people walk on it: its width, then its middle line from the gate down to the road, as [east, north, height].
const e0 = 26.3, e1 = 30.1, n0 = 28.6, n1 = 54, drop = 15, STEPS = 60, FLIGHT = { wide: e1 - e0, line: [[24, 0.02], [n0, 0], [n1, -drop], [n1 + 1.5, -drop - 2]].map(([n, y]) => [(e0 + e1) / 2, n, y]) };
{
  const down = (k) => [n0 + ((n1 - n0) * k) / STEPS, (-drop * k) / STEPS];
  box(PLINTH, e0, e1, 23, n0, -1.5, 0.02);
  for (let k = 0; k < STEPS; k++) {
    const [n, y] = down(k), [far, low] = down(k + 1), m = k % 2 ? "stone #9a4a3a" : "stone #a85443";
    face(m, at(e0, n, y), at(e0, n, low), at(e1, n, low), at(e1, n, y));
    face(m, at(e0, n, low), at(e0, far, low), at(e1, far, low), at(e1, n, low));
  }
  for (const [a, b] of [[e0 - 0.4, e0], [e1, e1 + 0.4]]) {
    const top = [at(a, n0, 0.95), at(b, n0, 0.95), at(b, n1, 0.95 - drop), at(a, n1, 0.95 - drop)], foot = [at(a, n0, -4), at(b, n0, -4), at(b, n1, -4 - drop), at(a, n1, -4 - drop)];
    face(CORAL, top[0], top[3], top[2], top[1]);
    face(CREAM, top[1], top[2], foot[2], foot[1]); face(CREAM, top[3], top[0], foot[0], foot[3]); face(CREAM, top[2], top[3], foot[3], foot[2]);
    box(CREAM, a, b, 24.1, n0, -2, 0.95); box(CREAM, a - 0.15, b + 0.15, n1 - 0.3, n1 + 0.4, -drop - 2, 1.6 - drop); box(CORAL, a - 0.25, b + 0.25, n1 - 0.4, n1 + 0.5, 1.6 - drop, 1.85 - drop);
  }
}

// The halls around the open court: granite walls, a cream band and a low tiled roof on both sides of a ridge.
const OUT = [-20.8, 7, -21, 0], IN = [-15.6, 1.9, -16.6, -4];
{
  const ringOf = (o, y) => [[o[0], o[2]], [o[1], o[2]], [o[1], o[3]], [o[0], o[3]]].map((q) => at(...q, y)), inset = (o, k) => [o[0] + k, o[1] - k, o[2] + k, o[3] - k];
  const band = (m, a, ya, b, yb) => { const p = ringOf(a, ya), q = ringOf(b, yb); p.forEach((v, i) => { const j = (i + 1) % 4; face(m, v, p[j], q[j], q[i]); }); };
  const back = (m, a, ya, b, yb) => { const p = ringOf(a, ya), q = ringOf(b, yb); p.forEach((v, i) => { const j = (i + 1) % 4; face(m, p[j], v, q[i], q[j]); }); };
  band(PLINTH, inset(OUT, -0.35), 0, inset(OUT, -0.35), 0.55); band(DARK, inset(OUT, -0.35), 0.55, OUT, 0.6); band(DARK, OUT, 0.6, OUT, 2.75); band(DARK, inset(OUT, -0.3), 2.75, inset(OUT, -0.3), 2.95); band(DARK, OUT, 2.75, inset(OUT, -0.3), 2.75); band(DARK, inset(OUT, -0.3), 2.95, OUT, 3); band(CREAM, OUT, 3, OUT, 3.6);
  back(GRANITE, IN, 0, IN, 3.2);
  // Shallow stone posts along the dark outer walls to the north and west, with a plain panel between each pair. No photo shows the south wall, so it is plain.
  for (let e = OUT[0] + 0.5; e < OUT[1] - 0.3; e += 1.15) if (Math.abs(e + 6.95) > 1.5) box(GRANITE, e - 0.11, e + 0.11, OUT[3], OUT[3] + 0.12, 0.6, 2.75);
  for (let n = OUT[2] + 0.6; n < OUT[3] - 0.3; n += 1.15) if (Math.abs(n + 10.85) > 1.7) box(GRANITE, OUT[0] - 0.12, OUT[0], n - 0.11, n + 0.11, 0.6, 2.75);
  const eave = inset(OUT, -0.55), lip = inset(IN, 0.6), ridge = [(OUT[0] + IN[0]) / 2, (OUT[1] + IN[1]) / 2, (OUT[2] + IN[2]) / 2, (OUT[3] + IN[3]) / 2], blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  band(TIMBER, OUT, 3.45, eave, 3.45); band(TIMBER, eave, 3.45, eave, 3.6);
  for (let r = 0; r < 6; r++) for (const [way, edge, low] of [[band, eave, 3.6], [back, lip, 3.2]]) { const a = blend(edge, ridge, r / 6), y = mix(low, 4.95, r / 6); way(TILE_DARK, a, y - 0.01, a, y + 0.05); }
  for (let r = 0; r < 6; r++) band(r % 2 ? TILE : TILE_DARK, blend(eave, ridge, r / 6), mix(3.6, 4.95, r / 6) + 0.05, blend(eave, ridge, (r + 1) / 6), mix(3.6, 4.95, (r + 1) / 6));
  for (let r = 0; r < 6; r++) back(r % 2 ? TILE : TILE_DARK, blend(lip, ridge, r / 6), mix(3.2, 4.95, r / 6) + 0.05, blend(lip, ridge, (r + 1) / 6), mix(3.2, 4.95, (r + 1) / 6));
  back(TIMBER, lip, 3.05, lip, 3.2); back(TIMBER, IN, 3.05, lip, 3.05);
  ringOf(ridge, 5).forEach((v, i, all) => s.bar(TILE_DARK, v, all[(i + 1) % 4], 0.26));
  face(FLOOR, at(IN[0], IN[2], 0.12), at(IN[1], IN[2], 0.12), at(IN[1], IN[3], 0.12), at(IN[0], IN[3], 0.12));
}

// The north door, in a small porch of its own.
box(PLINTH, -8.3, -5.6, 0, 1.7, 0, 0.45); box(SHADOW, -7.65, -6.25, 0.12, 0.2, 0.45, 2.4);
for (const e of [-8, -5.9]) column(e, 1.4, 0.45, 2.75, 0.3);
box(DARK, -8.6, -5.3, 0, 2, 2.75, 2.95); box(CREAM, -8.4, -5.5, -0.4, 1.7, 2.95, 3.6); hip(-8.7, -5.2, -2.2, 2, 3.6, 4.9); turned(GOLD, -6.95, 0.1, [[0.1, 4.9], [0.18, 5.1], [0.02, 5.6]], 8);

// The west door, across from the west gate, with a painted arch over its porch and a tall brass lamp in front.
{
  const n = -10.85;
  spun = [-21, n];
  box(PLINTH, -21, -19.4, n - 1.6, n + 1.6, 0, 0.45); box(SHADOW, -20.9, -20.84, n - 0.7, n + 0.7, 0.45, 2.4);
  for (const side of [-1, 1]) column(-19.7, n + side * 1.2, 0.45, 2.75, 0.3);
  box(DARK, -21, -19.1, n - 1.8, n + 1.8, 2.75, 3.05); box(CORAL, -20.1, -19.3, n - 1.35, n + 1.35, 3.05, 3.4);
  niche(-19.7, n, 3.4, 1.2, "east");
  spun = null;
  box(DARK, -27, -26, n - 0.5, n + 0.5, 0, 0.55); turned(GOLD, -26.5, n, [[0.32, 0.55], [0.3, 0.65], [0.08, 0.85]], 10);
  turned(GOLD, -26.5, n, Array.from({ length: 7 }, (_, k) => [[0.05, 0.85 + k * 0.2], [0.05, 0.95 + k * 0.2], [0.2 - k * 0.016, 0.97 + k * 0.2], [0.05, 1 + k * 0.2]]).flat(), 10);
}

// The round shrine under its copper cone, and the small square pavilion in front of it. No open photo shows them, so they are an estimate.
{
  const e = -9.6, n = -10.3;
  turned(DARK, e, n, [[4.1, 0], [4.1, 0.7], [3.9, 0.75]], 32); turned(GRANITE, e, n, [[3.6, 0.7], [3.6, 3.3]], 32);
  for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * 2 * PI; s.bar(CREAM, at(e + cos(a) * 3.64, n + sin(a) * 3.64, 0.8), at(e + cos(a) * 3.64, n + sin(a) * 3.64, 3.2), 0.24); }
  s.skin(TIMBER, [round(3.6, 3.15, 32, e, -n), round(4.75, 3.15, 32, e, -n)], { cap: false });
  turned(COPPER, e, n, [[4.75, 3.15], [4.75, 3.28], [3.6, 4.4], [2.4, 5.65], [1.2, 6.95], [0.22, 8.05]], 32);
  turned(GOLD, e, n, [[0.24, 8], [0.42, 8.25], [0.2, 8.5], [0.3, 8.7], [0.03, 9.3]], 12);
  box(GRANITE, -4, 0.2, -12.4, -8.2, 0, 0.7);
  for (const x of [-3.6, -0.2]) for (const y of [-12, -8.6]) column(x, y, 0.7, 2.9, 0.3);
  hip(-4.6, 0.8, -13, -7.6, 2.95, 5, { m: TILE }); turned(GOLD, -1.9, -10.3, [[0.1, 5], [0.24, 5.2], [0.03, 5.7]], 10);
}

// The front hall looks east. Painted niches stand on its flat roof, two smaller ones on each side of the tallest.
box(GRANITE, 7, 15.4, -15, -6.1, 0, 2.8); box(CORAL, 6.7, 15.9, -15.4, -5.7, 2.8, 3.1); box(CORAL, 15, 15.6, -15.1, -6, 3.1, 3.5);
box(SHADOW, 15.4, 15.46, -11.5, -9.7, 0.1, 2.3);
for (const y of [-11.8, -9.4]) { box(DARK, 15.4, 15.7, y - 0.2, y + 0.2, 0, 2.4); box(OCHRE, 15.7, 15.9, y - 0.16, y + 0.16, 0.4, 1.9); }
hip(6.8, 14.4, -14.6, -6.5, 3.5, 5.0);
niche(15.3, -10.55, 3.5, 1.35, "east"); for (const side of [-1, 1]) { niche(15.3, -10.55 + side * 2.15, 3.5, 0.78, "east"); niche(15.3, -10.55 + side * 3.75, 3.5, 0.72, "east"); }

// The gilded flagstaff in its low railing. The photo cuts it off at about 10 m, so it ends there.
box(GRANITE, 18.6, 21.2, -11.9, -9.3, 0, 0.5); turned(GOLD, 19.9, -10.6, [[0.85, 0.5], [0.85, 0.7], [0.6, 0.85], [0.42, 1.15], [0.24, 1.5]], 16);
turned(GOLD, 19.9, -10.6, Array.from({ length: 22 }, (_, k) => [[k % 3 === 1 ? 0.21 : 0.15, 1.5 + k * 0.4]]).flat(), 10);
for (const [a, b] of [[[18.7, -11.8], [21.1, -11.8]], [[21.1, -11.8], [21.1, -9.4]], [[21.1, -9.4], [18.7, -9.4]], [[18.7, -9.4], [18.7, -11.8]]]) { for (const y of [0.7, 1.4]) s.bar(GOLD, at(...a, y), at(...b, y), 0.05); for (let k = 0; k < 7; k++) { const q = a.map((v, i) => mix(v, b[i], k / 7)); s.bar(GOLD, at(...q, 0.5), at(...q, 1.45), 0.04); } }

// The open pavilion on tall stone posts, east of the flagstaff. The photo shows only its west side, so its depth is an estimate.
box(FLOOR, 22.4, 32.4, -15.4, -5.8, 0, 0.35);
for (const e of [23.1, 25.9, 28.9, 31.7]) for (const n of [-14.7, -12, -9.2, -6.5]) if (![25.9, 28.9].includes(e) || ![-12, -9.2].includes(n)) column(e, n, 0.35, 3.5);
hip(22, 32.8, -15.8, -5.4, 3.65, 5.7, { cut: 2.6 }); box(TIMBER, 24.8, 30, -13, -8.2, 5.4, 6); hip(24.1, 30.7, -13.7, -7.5, 6, 7.9);
for (const e of [24.1, 30.7]) turned(DARK, e, -10.6, [[0.08, 6.9], [0.05, 8]], 6);

// The small shrine north of the front hall, with its painted tower. Three photos place it to about 1 m. A lower hall under a painted vault joins its east side.
{
  const e = 15, n = 5.4;
  box(DARK, e + 2, 19.6, n - 2.15, n + 2.15, 0, 0.55); box("ashlar #8d7760", e + 2, 19.4, n - 1.9, n + 1.9, 0.55, 2.6); box(WHITE, e + 2, 20.1, n - 2.5, n + 2.5, 2.6, 2.95); box(SKY, e + 2, 19.7, n - 2.15, n + 2.15, 2.95, 3.25); box(WHITE, e + 2, 19, n - 1.3, n + 1.3, 3.25, 4.4);
  s.skin(BLUE, [e + 1.5, 19.2].map((x) => Array.from({ length: 13 }, (_, k) => at(x, n - cos((k / 12) * PI) * 1.3, 4.4 + sin((k / 12) * PI) * 1.3))), { cap: false });
  niche(19.2, n, 4, 1.5, "east", CORAL);
  box(DARK, e - 2.35, e + 2.35, n - 2.35, n + 2.35, 0, 0.55); box("ashlar #8d7760", e - 2.1, e + 2.1, n - 2.1, n + 2.1, 0.55, 2.6); box(WHITE, e - 2.7, e + 2.7, n - 2.7, n + 2.7, 2.6, 2.95); box(SKY, e - 2.35, e + 2.35, n - 2.35, n + 2.35, 2.95, 3.25);
  let y = 3.25;
  [[2.1, 1.3], [1.65, 1.05], [1.2, 0.95]].forEach(([r, h], tier) => {
    box(NIGHT, e - r - 0.06, e + r + 0.06, n - r - 0.06, n + r + 0.06, y, y + 0.14); box(tier === 1 ? BLUE : WHITE, e - r + 0.12, e + r - 0.12, n - r + 0.12, n + r - 0.12, y + 0.14, y + h - 0.24);
    const posts = 6 - tier;
    for (let k = 0; k <= posts; k++) { const u = mix(-r + 0.08, r - 0.08, k / posts); for (const [a, b] of [[u, -r], [u, r], [-r, u], [r, u]]) box(k % 2 ? OCHRE : CORAL, e + a - 0.1, e + a + 0.1, n + b - 0.1, n + b + 0.1, y + 0.14, y + h - 0.24); }
    box(CORAL, e - r - 0.12, e + r + 0.12, n - r - 0.12, n + r + 0.12, y + h - 0.24, y + h - 0.12); box(WHITE, e - r - 0.2, e + r + 0.2, n - r - 0.2, n + r + 0.2, y + h - 0.12, y + h);
    for (const a of [-1, 1]) for (const b of [-1, 1]) turned(CORAL, e + a * (r - 0.2), n + b * (r - 0.2), [[0.25, y + h], [0.26, y + h + 0.16], [0.03, y + h + 0.42]], 8);
    for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { turned(OCHRE, e + a * r, n + b * r, [[0.24, y + 0.16], [0.28, y + 0.4], [0.16, y + 0.62]], 7); turned(SKY, e + a * r, n + b * r, [[0.11, y + 0.62], [0.13, y + 0.74], [0.02, y + 0.92]], 6); }
    y += h;
  });
  turned(NIGHT, e, n, [[0.85, y], [0.85, y + 0.25]], 8); turned(CORAL, e, n, [[0.8, y + 0.25], [1.12, y + 0.55], [1.02, y + 0.95], [0.62, y + 1.3], [0.2, y + 1.5]], 8);
  for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) turned(OCHRE, e + a * 0.98, n + b * 0.98, [[0.3, y + 0.25], [0.36, y + 0.7], [0.05, y + 1.25]], 8);
  turned(GOLD, e, n, [[0.2, y + 1.48], [0.28, y + 1.68], [0.1, y + 1.9], [0.02, y + 2.35]], 10);
}

// The long hall in the north wall. One photo shows its roof, so its walls are plain.
box(CREAM, -17.2, 12.4, 14, 22.6, 0, 2.6); hip(-18, 13.2, 13.2, 23.4, 2.7, 5.7);

const [out, folder] = process.argv.slice(2);
if (!out) throw new Error("Say where the .glb file goes.");
mkdirSync(out, { recursive: true });
const file = glb(s);
writeFileSync(join(out, `${NAME}.glb`), file);
console.log(`${NAME}: ${file.length} bytes, ${[...s.sets.values()].reduce((n, p) => n + p.length / 9, 0)} triangles, origin [${ORIGIN.join(", ")}]`);

// With a place's folder as well, this puts what people walk on into `floors` in its scene.json: the steps to the north gate, the open pavilion, the porches at the two doors and the halls. The temple is open, so people walk through its shapes, and without this they sink into them. Run it after `npm run landmark`.
if (folder) {
  const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), scene = read("scene.json"), p = project(read("place.json").center), [x, y] = p.to({ lat: ORIGIN[0], lon: ORIGIN[1] }), foot = groundOf(scene.hills)(x / 2, -y / 2);
  // Positions are in half meters there. The site lets people walk 0.8 m past each side of the written width.
  const floor = (wide, line) => [Math.round((wide - 1.6) * 100) / 100, ...line.flatMap(([e, n, up]) => [Math.round(x + 2 * e), Math.round(y + 2 * n), Math.round((foot + up) * 20) / 10])];
  // A rectangle is a row of strips that overlap. Each one has round ends, half as long as it is wide.
  const paving = (e0, e1, n0, n1, up, wide = 3.6) => { const n = Math.ceil((n1 - n0 - wide) / 1.5); return Array.from({ length: n + 1 }, (_, k) => { const at = n0 + wide / 2 + (n ? ((n1 - n0 - wide) * k) / n : 0); return floor(wide, [[e0 + wide / 2, at, up], [e1 - wide / 2, at, up]]); }); };
  const floors = [floor(FLIGHT.wide, FLIGHT.line), ...paving(22.4, 32.4, -15.4, -5.8, 0.35),
    // The porches at the north and the west door. Their middle lies in the wall, so the round end is as deep as the porch.
    floor(3.6, [[-7, 0, 0.45], [-7, -1.5, 0.45]]), floor(3.6, [[-21, -11, 0.45], [-19.5, -11, 0.45]]),
    // The floor of the halls, which ends with the ledge at the foot of their walls.
    floor(3.6, [[-19.5, -19.5, 0.55], [5.5, -19.5, 0.55], [5.5, -1.5, 0.55], [-19.5, -1.5, 0.55], [-19.5, -19.5, 0.55]])];
  writeFileSync(join(folder, "scene.json"), JSON.stringify({ ...scene, floors }));
  console.log(`${floors.length} floors are in scene.json, first the steps: ${floors[0].join(", ")}`);
}
