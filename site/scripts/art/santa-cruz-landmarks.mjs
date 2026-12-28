// Four smaller landmarks of Santa Cruz: the rock arch at Natural Bridges, the brick lighthouse on West Cliff Drive, the mission chapel and Holy Cross Church.
// Run with: node site/scripts/art/santa-cruz-landmarks.mjs, or with the names of some: arch lighthouse mission church.
// Heights and outlines are read from the USGS laser scan of 2020. Colors and small parts follow openly licensed photos, or are estimated where the notes say so.
import { readFileSync } from "node:fs";
import { drawing, frame, put, smooth } from "./santa-cruz-kit.mjs";

const { PI, cos, sin, hypot, abs, min, max, floor, round } = Math;

// ---- The arch -------------------------------------------------------------
/** The rock's top, in meters above the sea, for every square meter. */
const rock = JSON.parse(readFileSync(new URL("./santa-cruz-rock.json", import.meta.url), "utf8"));
const topAt = (e, n) => { const x = e - rock.west - 0.5, y = rock.north - n - 0.5, i = floor(x), j = floor(y), at = (c, r) => rock.rows[r]?.[c] ?? 0, [u, v] = [x - i, y - j]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
const noise = (x, y, z) => sin(x * 1.7 + 2.1 * sin(y * 0.9)) * cos(y * 1.3 + z * 0.8) * 0.5 + sin(x * 3.1 + y * 2.3 + z * 1.1) * 0.25;
/** The opening goes through from the beach side to the sea side. Its two ends are where the scan's beams reached the sand under the rock. */
const HOLE = { a: [-3480.6, -1466], b: [-3471.6, -1480.5], half: 2.6, top: 6 };
/** Above zero inside the rock. */
function solid(e, n, z) {
  // Smooth the scan a little, so single points don't stand up like needles.
  let t = 0; for (const [x, y] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) t += topAt(e + x, n + y) / 5;
  // Layers of mudstone stand out by turns, and the waves have cut a notch at the foot.
  const layer = 0.22 * sin(z * 4.1 + e * 0.12) + 0.3 * noise(e, n, z), body = min(t - z + 0.12 * noise(e * 2, n * 2, 0), (t - 4.2) * 0.75 + layer - 0.55 * (1 - smooth(0.2, 2.4, z)));
  const { a, b, half, top } = HOLE, l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = abs((e - a[0]) * u[1] - (n - a[1]) * u[0]), k = z < 2.2 ? v / (half + 0.3 * noise(z, e, n)) : hypot(v / half, (z - 2.2) / (top - 2.2));
  return min(body, (k - 1) * 2.2 + 0.25 * noise(n, e, z));
}
function arch(how) {
  const d = drawing(), s = { near: 0.62, phone: 1.05, far: 2.1 }[how], [e0, e1, n0, n1, z0, z1] = [-3493, -3457, -1497, -1455, -2.2, 12.6], [I, J, K] = [(e1 - e0) / s, (n1 - n0) / s, (z1 - z0) / s].map(Math.ceil);
  const field = new Float32Array((I + 1) * (J + 1) * (K + 1)), id = (i, j, k) => (i * (J + 1) + j) * (K + 1) + k, spot = (i, j, k) => [e0 + i * s, n0 + j * s, z0 + k * s];
  for (let i = 0; i <= I; i++) for (let j = 0; j <= J; j++) for (let k = 0; k <= K; k++) field[id(i, j, k)] = solid(...spot(i, j, k));
  const color = (c, slope) => { const [e, n, z] = c; if (z < 0.9) return "cliff #4d4537"; if (slope > 0.72 && z > 5.5) return noise(e, n, 1) > 0.05 ? "cliff #d9d2c2" : "cliff #b7a98c"; const w = sin(z * 2.3 + e * 0.15) + 0.6 * noise(e, n, z); return z < 2 ? "cliff #75654b" : w > 0.45 ? "cliff #bfa479" : w > -0.5 ? "cliff #a88d64" : "cliff #927953"; };
  const face = (a, b, c, inner) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...n); if (l < 1e-6) return; const m = a.map((v, i) => (v + b[i] + c[i]) / 3), out = n.reduce((t, v, i) => t + v * (m[i] - inner[i]), 0) > 0, mat = how === "far" ? "cliff #b09871" : color(m, abs(n[2]) / l); out ? d.tri(mat, a, b, c) : d.tri(mat, a, c, b); };
  const CORNER = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], SPLIT = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]];
  for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) {
    const v = CORNER.map(([x, y, z]) => field[id(i + x, j + y, k + z)]); if (v.every((x) => x > 0) || v.every((x) => x <= 0)) continue;
    const p = CORNER.map(([x, y, z]) => spot(i + x, j + y, k + z)), cut = (a, b) => { const t = max(0.04, min(0.96, v[a] / (v[a] - v[b]))); return p[a].map((q, c) => q + (p[b][c] - q) * t); };
    for (const t of SPLIT) { const inn = t.filter((c) => v[c] > 0), out = t.filter((c) => v[c] <= 0); if (!inn.length || !out.length) continue; const mid = [0, 1, 2].map((c) => inn.reduce((q, x) => q + p[x][c], 0) / inn.length); if (inn.length === 1) face(...out.map((o) => cut(inn[0], o)), mid); else if (out.length === 1) face(...inn.map((o) => cut(o, out[0])), mid); else { const [a, b, c, e] = [cut(inn[0], out[0]), cut(inn[0], out[1]), cut(inn[1], out[1]), cut(inn[1], out[0])]; face(a, b, c, mid); face(a, c, e, mid); } }
  }
  // Brown pelicans and cormorants rest on top.
  if (how !== "far") for (let i = 0; i < 34; i++) { const e = -3484 + ((i * 7.31) % 17), n = -1487 + ((i * 11.17) % 21), z = topAt(e, n); if (z < 7.5 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => abs(topAt(e + x, n + y) - z) > 1)) continue; const a = i * 1.9, f = [cos(a), sin(a)], at = (s, h) => [e + f[0] * s, n + f[1] * s, z - 0.05 + h], m = i % 3 ? "paint #6d6153" : "paint #26272a", big = i % 3 ? 1 : 0.75; d.pole(m, at(-0.34 * big, 0.28), at(0.18 * big, 0.5 * big), 0.05, 0.17 * big, 6); d.pole(i % 3 ? "paint #e9e2cf" : m, at(0.16 * big, 0.5 * big), at(0.24 * big, 0.92 * big), 0.06, 0.05, 5); d.pole(i % 3 ? "paint #b09a5a" : m, at(0.22 * big, 0.92 * big), at(0.52 * big, 0.72 * big), 0.045, 0.02, 4); }
  return d;
}

// ---- The lighthouse -------------------------------------------------------
function lighthouse(how) {
  const d = drawing(), near = how === "near", detail = how !== "far", G = 10.6, f = frame(-733, -1225, -51), BRICK = "brick #9a5342", WHITE = "paint #efece4", ROOF = "slate #4c4b4d", GREEN = "paint #20483c", PANE = "glass #38434b", LEAD = "metal #8f9698";
  const n = near ? 8 : 4, C = [2.7, 0.45];
  d.box(BRICK, f, 3.2, 11.8, -3.75, 3.75, G - 1, 13.9, { cap: false });
  d.box(WHITE, f, 3, 12, -4.05, 4.05, 13.8, 14.15, { base: true }); d.gable(ROOF, f, 2.9, 12.15, -4.2, 4.2, 14.15, 15.75, { wall: BRICK });
  if (detail) for (const v of [-4.15, 4.15]) d.rod(WHITE, [...f(12.12, v), 14.12], [...f(12.12, 0), 15.72], 0.12, 0.26);
  // The tower narrows as it goes up, to a white gallery with an old iron lantern.
  const ring = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([u, v]) => f(C[0] + u, C[1] + v)), wall = (m, a, za, b, zb) => { const [p, q] = [ring(a), ring(b)]; p.forEach((c, i) => { const j = (i + 1) % 4; d.quad(m, [...c, za], [...p[j], za], [...q[j], zb], [...q[i], zb]); }); };
  wall(BRICK, 2.4, G - 1, 1.72, 17.6); wall(WHITE, 1.78, 17.55, 2.3, 17.95); d.block(WHITE, ring(2.35), 17.95, 18.15, { base: false }); void n;
  const mid = f(...C), eight = near ? 8 : 8, at = (r, i, z) => { const a = ((i + 0.5) / 8) * 2 * PI; return [mid[0] + r * cos(a), mid[1] + r * sin(a), z]; };
  d.turned(WHITE, mid, [[1.42, 18.15], [1.42, 18.55], [1.3, 18.95], [1.42, 19.05]], eight, { turn: 22.5 }); d.turned(PANE, mid, [[1.2, 19.05], [1.2, 20.35]], eight, { turn: 22.5 }); d.turned(LEAD, mid, [[1.52, 20.32], [1.52, 20.45], [0.24, 21.5]], eight, { turn: 22.5 }); d.turned(WHITE, mid, [[0.02, 21.45], [0.26, 21.62], [0.26, 21.85], [0.03, 22.05]], near ? 12 : 6); d.rod(LEAD, [...mid, 22], [...mid, 22.4], 0.04);
  d.bulb("lamp #fff1cf", [...mid, 19.7], 0.42);
  if (detail) {
    for (let i = 0; i < 8; i++) d.rod(WHITE, at(1.24, i, 19), at(1.24, i, 20.4), 0.1);
    const r = ring(2.25); r.forEach((a, i) => { const b = r[(i + 1) % 4]; for (const z of [18.55, 19.05]) d.rod(WHITE, [...a, z], [...b, z], 0.05); for (const t of [0, 0.5]) { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; d.rod(WHITE, [...p, 18.1], [...p, 19.07], 0.06); } });
    // Windows with arched tops, green shutters on the side with the door.
    const win = (g, u, z, w, h, shutters) => { const p = (x, y, o = 0) => [...g(u + x, o), z + y]; d.quad(PANE, p(-w, 0, 0.03), p(w, 0, 0.03), p(w, h, 0.03), p(-w, h, 0.03)); if (near) { for (const x of [-w, 0, w]) d.bar(WHITE, p(x, 0, 0.05), p(x, h, 0.05), 0.07); for (const y of [0, h / 2, h]) d.bar(WHITE, p(-w, y, 0.05), p(w, y, 0.05), 0.07); d.bar(WHITE, p(-w - 0.1, -0.06, 0.09), p(w + 0.1, -0.06, 0.09), 0.14, 0.1); } if (shutters) for (const s of [-1, 1]) d.box(GREEN, g, u + s * (w + 0.24) - 0.17, u + s * (w + 0.24) + 0.17, 0.01, 0.07, z, z + h); };
    const land = frame(...f(11.8, 3.75), -51 + 0), side = (u, v, t) => frame(...f(u, v), -51 + t), NE = side(3.2, 3.75, 0), SW = side(11.8, -3.75, 180), SE = side(11.8, 3.75, -90); void land;
    for (const u of [1.7, 6.6]) win(NE, u, 11.5, 0.42, 1.5, true); for (const u of [2, 4.3, 6.6]) win(SW, u, 11.5, 0.42, 1.5, false); for (const u of [2.2, 5.3]) win(SE, u, 11.5, 0.42, 1.5, false);
    d.box(GREEN, NE, 3.75, 4.75, 0, 0.08, G + 0.35, 12.75); for (const u of [3.55, 4.95]) d.box(WHITE, NE, u - 0.12, u + 0.12, 0, 0.16, G + 0.35, 12.9); d.box(WHITE, NE, 3.35, 5.15, 0, 0.2, 12.85, 13.05, { base: true }); d.gable(WHITE, NE, 3.3, 5.2, -0.05, 0.22, 13.05, 13.1); d.tri(WHITE, [...NE(5.15, 0.18), 13.05], [...NE(3.35, 0.18), 13.05], [...NE(4.25, 0.18), 13.5]);
    { const g = SE, c = [...g(3.75, 0.05), 14.55], k = near ? 14 : 8; for (let i = 0; i < k; i++) { const [a, b] = [i, i + 1].map((j) => [...g(3.75 + 0.34 * cos((j / k) * 2 * PI), 0.05), 14.55 + 0.34 * sin((j / k) * 2 * PI)]); d.tri(PANE, c, b, a); if (near) d.rod(WHITE, a, b, 0.07); } }
    for (const [t, z] of [[90, 12], [90, 15.4], [180, 12], [180, 15.4]]) { const g = frame(...mid, -51 + t), v = 2.4 - ((z - G) / 7) * 0.62 - 0.02; d.box(PANE, g, -0.2, 0.2, v, v + 0.06, z, z + 0.85); if (near) d.box(WHITE, g, -0.28, 0.28, v - 0.02, v + 0.05, z - 0.1, z, { base: true }); }
    // The brick terrace by the door, with a ramp and rails, and the railing along the cliff.
    d.box(BRICK, NE, 0.4, 8.6, 0, 2.6, G - 0.5, G + 0.35, { top: "concrete #b9afa2" }); for (const v of [2.5]) for (let u = 0.5; u < 8.5; u += 1.6) { d.rod(GREEN, [...NE(u, v), G + 0.3], [...NE(u, v), G + 1.25], 0.06); if (u < 7) d.rod(GREEN, [...NE(u, v), G + 1.25], [...NE(u + 1.6, v), G + 1.25], 0.07); }
    const pole = f(-4.5, 6.5); d.pole(WHITE, [...pole, G - 0.4], [...pole, G + 9.6], 0.09, 0.05, 8);
  }
  return d;
}

// ---- The chapel of the old mission ----------------------------------------
const STUCCO = "paint #ece6d8", TILE = "slate #a9573c", WOOD = "paint #4c3527";
function mission(how) {
  const d = drawing(), near = how === "near", detail = how !== "far", G = 25.4, f = frame(-981.4, 1728.6, -8.9), PANE = "glass #3b3f42";
  // The nave, its lower wing and the porch behind, with roofs of red clay tiles.
  const roof = (u0, u1, v0, v1, e, r) => { d.box(STUCCO, f, u0, u1, v0, v1, G - 0.8, e, { cap: false }); d.gable(TILE, f, u0 - 0.35, u1 + 0.35, v0 - 0.5, v1 + 0.5, e, r, { wall: STUCCO }); if (near) { const c = (v0 + v1) / 2; d.rod("paint #8f4631", [...f(u0 - 0.35, c), r], [...f(u1 + 0.35, c), r], 0.26, 0.18); for (let u = u0 - 0.2; u < u1 + 0.3; u += 0.62) for (const [a, b] of [[v0 - 0.5, c], [v1 + 0.5, c]]) d.rod("paint #b8654a", [...f(u, a), e + 0.04], [...f(u, b), r + 0.03], 0.13, 0.07); } };
  roof(0, 21, 0.3, 6.6, 31, 33.3); roof(1.2, 5.2, -3.2, 0.6, 29.2, 30.4);
  // The tower: a square base, a belfry with four arches, and a small dome with a cross.
  const T = frame(-977.1, 1726.3, -8.9), sq = (m, h, z0, z1, o) => d.box(m, T, -h, h, -h, h, z0, z1, o);
  sq(STUCCO, 1.95, G - 0.8, 34.7); sq(STUCCO, 2.2, 34.7, 35.05, { base: true });
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) d.box(STUCCO, T, x * 1.12 - 0.42, x * 1.12 + 0.42, y * 1.12 - 0.42, y * 1.12 + 0.42, 35.05, 37, { cap: false });
  sq(STUCCO, 1.54, 36.75, 37.3, { base: true }); sq(STUCCO, 1.75, 37.3, 37.5, { base: true }); d.turned("paint #d9d1bf", T(0, 0), [[1.3, 37.5], [1.2, 38], [0.85, 38.5], [0.3, 38.85], [0, 38.9]], near ? 20 : 8);
  d.rod(WOOD, [...T(0, 0), 38.8], [...T(0, 0), 39.7], 0.08); d.rod(WOOD, [...T(-0.27, 0), 39.4], [...T(0.27, 0), 39.4], 0.08);
  if (detail) {
    d.turned("copper #6d7a5c", T(0, 0), [[0.5, 35.55], [0.42, 35.75], [0.3, 36.2], [0.02, 36.4]], near ? 14 : 8);
    for (const t of [0, 90, 180, 270]) { const g = frame(...T(0, 0), -8.9 + t), arc = (i, z = 0) => { const a = (i / 6) * PI; return [...g(0.7 * cos(a), -1.54), 36.05 + 0.7 * sin(a) + z]; }; for (let i = 0; i < 6; i++) { d.quad(STUCCO, arc(i + 1), arc(i), [...g(0.7 * cos((i / 6) * PI), -1.54), 36.8], [...g(0.7 * cos(((i + 1) / 6) * PI), -1.54), 36.8]); } for (const z of [30.4]) d.box(PANE, g, -0.25, 0.25, -1.99, -1.9, z, z + 1.1, { base: true }); }
    // The front looks west, with a heavy wooden door under an arch and a round window over it.
    const W = frame(...f(0, 3.45), 171.1 - 90 + 90 - 90 + 90), g = (u, z, o = 0) => [...f(-0.03 - o, 3.45 + u), z]; void W; const m = near ? 12 : 6;
    const disc = (mat, z, r, half, o) => { for (let i = 0; i < m; i++) { const [a, b] = [i, i + 1].map((k) => (half ? (k / m) * PI : (k / m) * 2 * PI)); d.tri(mat, g(0, z, o), g(r * cos(b), z + r * sin(b), o), g(r * cos(a), z + r * sin(a), o)); d.tri(mat, g(0, z, o), g(r * cos(a), z + r * sin(a), o), g(r * cos(b), z + r * sin(b), o)); } };
    d.sheet(WOOD, g(-0.95, G, 0.02), g(0.95, G, 0.02), g(0.95, 27.6, 0.02), g(-0.95, 27.6, 0.02)); disc(WOOD, 27.6, 0.95, true, 0.02); disc(PANE, 30.2, 0.5, false, 0.02);
    for (let u = 6.6; u < 20; u += 3.4) for (const [v, s] of [[0.3, -1], [6.6, 1]]) { d.box(PANE, f, u, u + 0.95, min(v, v + s * 0.04), max(v, v + s * 0.04), 27.6, 29.3); d.box(WOOD, f, u - 0.2, u + 1.15, min(v, v + s * 0.12), max(v, v + s * 0.12), 29.3, 29.52, { base: true }); if (near) for (const x of [0, 0.32, 0.63, 0.95]) d.box(WOOD, f, u + x - 0.03, u + x + 0.03, min(v, v + s * 0.08), max(v, v + s * 0.08), 27.6, 29.3); }
  }
  return d;
}

// ---- Holy Cross Church, where the first mission church stood --------------
function church(how) {
  const d = drawing(), near = how === "near", detail = how !== "far", G = 27.3, f = frame(-1015.9, 1796.4, 10), WHITE = "paint #eeeae0", TRIM = "paint #d5cfc2", ROOF = "slate #5b5d60", PANE = "glass #41454f";
  const N = 36.6, X = 9.5;
  d.box(WHITE, f, -X, X, 1.5, N, G - 1, 38.6, { cap: false }); d.gable(ROOF, f, 0, 0, 0, 0, 0, 0);
  { const g = frame(...f(0, 1.3), 100); d.gable(ROOF, g, -0.2, N - 1, -X - 0.5, X + 0.5, 38.4, 49, { wall: WHITE }); }
  for (const s of [-1, 1]) { d.box(WHITE, f, s * 8.9 - 0.9, s * 8.9 + 0.9, 0.8, 2.6, G - 1, 41.5); d.gable(TRIM, f, s * 8.9 - 1.05, s * 8.9 + 1.05, 0.65, 2.75, 41.5, 44, { hip: 1.04 }); }
  // The tower stands before the front, with four small pinnacles around a tall spire.
  const sq = (m, h, z0, z1, o) => d.box(m, f, -h, h, -h, h, z0, z1, o); sq(WHITE, 3.15, G - 1, 41); sq(TRIM, 3.35, 41, 41.35, { base: true }); sq(WHITE, 2.95, 41.35, 51.5); sq(TRIM, 3.35, 51.5, 52, { base: true });
  d.turned(ROOF, f(0, 0), [[3.05, 52], [2.65, 55], [0.1, 69.6]], 8, { turn: 32.5 }); d.rod("gold #c9a24a", [...f(0, 0), 69.4], [...f(0, 0), 72.6], 0.16); d.rod("gold #c9a24a", [...f(-0.75, 0), 71.6], [...f(0.75, 0), 71.6], 0.16);
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { d.box(WHITE, f, x * 2.75 - 0.4, x * 2.75 + 0.4, y * 2.75 - 0.4, y * 2.75 + 0.4, 52, 54); d.turned(TRIM, f(x * 2.75, y * 2.75), [[0.55, 54], [0, 56.6]], 4, { turn: 55 }); }
  if (!detail) return d;
  /** A pointed window. */
  const lancet = (g, u, v, z, w, h, m = PANE) => { const p = (x, y, o) => [...g(u + x, v + o), z + y], k = near ? 5 : 3, side = (s, i) => { const a = (i / k) * (PI / 3); return [s * (w - 2 * w * (1 - cos(a))), h - w * 1.75 + 2 * w * sin(a)]; }, ring = [[-w, 0], [w, 0], ...Array.from({ length: k + 1 }, (_, i) => side(1, i)), ...Array.from({ length: k }, (_, i) => side(-1, k - 1 - i))]; for (let i = 1; i + 1 < ring.length; i++) d.tri(m, p(...ring[0], -0.04), p(...ring[i], -0.04), p(...ring[i + 1], -0.04)); if (near) ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; d.bar(TRIM, p(...a, -0.06), p(...b, -0.06), 0.16, 0.14); }); };
  for (const t of [0, 90, 180, 270]) { const g = frame(...f(0, 0), 10 + t); lancet(g, 0, -2.95, 43.2, 0.95, 6.4, "paint #6b6a66"); if (t !== 180) lancet(g, 0, -3.15, 34.2, 0.8, 4.6); }
  lancet(frame(...f(0, 0), 10), 0, -3.15, G, 1.25, 4.4, "paint #6b4a33"); for (const s of [-1, 1]) lancet(f, s * 5.9, 1.5, 29.6, 0.75, 6);
  for (let v = 5; v < N - 2; v += 4.4) for (const [t, u] of [[-90, 0], [90, 0]]) { const g = frame(...f(t < 0 ? -X : X, v), 10 + t); lancet(g, u, 0, 30, 0.72, 6); if (near) d.box(WHITE, frame(...f(t < 0 ? -X : X, v + 2.2), 10 + t), -0.35, 0.35, -0.75, 0, G - 1, 36.5); }
  return d;
}

const script = "santa-cruz-landmarks", LIST = {
  arch: () => put("natural-bridges", { name: "Natural Bridges", building: "n13192086696", script, spot: [-3475, -1474], make: arch, replaces: [], open: true, notes: "The rock's outline and top are from the USGS laser scan of 2020. The opening runs between the two places where the scan's beams reached the sand under the rock. Its height and curve, the undercut foot, the layers, their colors and the birds are estimated." }),
  lighthouse: () => put("santa-cruz-lighthouse", { name: "Santa Cruz Surfing Museum", building: "w34302688", script, spot: [-729, -1229.5], make: lighthouse, replaces: [], notes: "Heights and outline from the USGS laser scan of 2020: the ground is at 10.6 m and the highest point at 22.4 m above the sea. Windows, door and gallery follow openly licensed photos from Wikimedia Commons (Santa Cruz Lighthouse and Surfing Museum (8321929497).jpg, and Mark Abbot Memorial Lighthouse - Santa Cruz, California - DSC07287.JPG)." }),
  mission: () => put("mission-santa-cruz", { name: "Mission Santa Cruz", building: "r7802037", script, spot: [-971, 1730], make: mission, replaces: [], notes: "Outline and heights from OpenStreetMap and the USGS laser scan of 2020. Doors, windows, the belfry's arches and the colors are estimated." }),
  church: () => put("holy-cross-church", { name: "Holy Cross Catholic Church", building: "w34322064", script, spot: [-1017, 1810], make: church, replaces: [], notes: "Outline from OpenStreetMap. Heights of the roof, tower and spire from the USGS laser scan of 2020. Windows, pinnacles and colors are estimated." }),
};
for (const k of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(LIST)) await LIST[k]();
