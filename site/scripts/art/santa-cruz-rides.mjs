// The rides and halls of the Santa Cruz Beach Boardwalk besides Giant Dipper and the Casino: Undertow, the Looff Carousel, the Haunted Castle, Logger's Revenge, the Sky Glider and the rides and stands along the walk.
// Run with: node site/scripts/art/santa-cruz-rides.mjs [undertow carousel castle logger boardwalk]
// Tracks, roofs, towers and heights come from the USGS laser scan of 2020. Colors follow openly licensed photos on Wikimedia Commons, the newest from 2023. The Ferris wheel is newer than the scan, so its size is an estimate.
import { drawing, frame, ground, pave, put, tracks } from "./santa-cruz-kit.mjs";

const { PI, cos, sin, hypot, abs, min, max, floor } = Math, only = process.argv.slice(2);
const WHITE = "paint #eceae4", CREAM = "paint #e9dcb6", STEEL = "paint #9aa0a4", DARK = "paint #2c2a2e", PANE = "glass #39454e", LAMP = "lamp #ffe2a6", PAVE = "concrete #c3bcae", FLAT = "concrete #a9a49b", GREY = "slate #7d8084", WOOD = "paint #6f553c", IRON = "paint #3b4a46", AQUA = "paint #3fb0b3", RED = "paint #b32f2f", GOLD = "paint #dba63a", GREEN = "paint #2f8f6a", BLUE = "paint #2f6fa8", PURPLE = "paint #5b3f86", PINK = "paint #d2567a", ORANGE = "paint #d9642a";
/** The Boardwalk rises a little toward the river. */
const level = (e) => (e < 235 ? 4.85 : e < 312 ? 4.85 + ((e - 235) / 77) * 0.75 : 5.6 + min(1, (e - 312) / 100) * 0.3);
const lines = (list, closed) => list.map(([x, y, z], i) => { const n = list.length, a = list[closed ? (i + n - 1) % n : max(0, i - 1)], b = list[closed ? (i + 1) % n : min(n - 1, i + 1)], d = hypot(b[0] - a[0], b[1] - a[1]) || 1, f = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; return { x, y, z, f, slope: (b[2] - a[2]) / d, at: (side, up = 0) => [x - f[1] * side, y + f[0] * side, z + up] }; });
const kit = (how) => {
  const d = drawing(), near = how === "near", far = how === "far", k = { d, near, far, detail: !far };
  k.fence = (m, a, b, z0, z1, high = 1.05) => { const long = hypot(b[0] - a[0], b[1] - a[1]), at = (t, h) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z0 + (z1 - z0) * t + h], n = max(1, Math.round(long / 2)); if (far) return; for (const h of near ? [0.12, high] : [high]) d.rod(m, at(0, h), at(1, h), 0.06); for (let i = 0; i <= n; i++) d.rod(m, at(i / n, 0), at(i / n, high), 0.07); if (near) for (let i = 1; i < long / 0.25; i++) d.rod(m, at((i * 0.25) / long, 0.12), at((i * 0.25) / long, high), 0.025); };
  /** A cone or tent in stripes. */
  k.tent = (p, r, z0, z1, a, b, n = 16, fringe = 0.5) => { const c = far ? 8 : n; d.turned((i) => (i % 2 ? a : b), p, [[r, z0], [r * 0.45, z0 + (z1 - z0) * 0.45], [0, z1]], c); d.turned((i) => (i % 2 ? b : a), p, [[r + 0.03, z0 - fringe], [r + 0.03, z0]], c); d.turned("paint #8f8878", p, [[0, z0 - 0.02], [r, z0 - 0.02]], c); };
  /** A stand with a counter, a striped awning and a lit sign. The counter faces the walk, at +v. */
  k.stand = (p, w, deep, z, m, trim, roof, hut = true) => {
    const f = frame(...p, 8), h = z + 2.7; d.box(m, f, -w / 2, w / 2, -deep / 2, deep / 2, z - 0.4, h, { top: roof });
    if (hut) d.gable(roof, f, -w / 2 - 0.5, w / 2 + 0.5, -deep / 2 - 0.5, deep / 2 + 0.7, h, h + min(w, deep) * 0.42, { hip: min(w, deep) * 0.48 });
    if (far) return;
    d.box(trim, f, -w / 2 + 0.3, w / 2 - 0.3, -deep / 2 - 0.04, -deep / 2, z + 0.5, z + 1.9); d.box(WHITE, f, -w / 2 + 0.55, w / 2 - 0.55, -deep / 2 - 0.07, -deep / 2, z + 0.75, z + 1.65); d.box(DARK, f, -w / 2 + 0.4, w / 2 - 0.4, deep / 2 - 0.05, deep / 2 + 0.03, z + 1.05, z + 2.3); d.box(trim, f, -w / 2 + 0.2, w / 2 - 0.2, deep / 2, deep / 2 + 0.35, z + 0.9, z + 1.05, { base: true }); d.box(LAMP, f, -w / 2 + 0.5, w / 2 - 0.5, deep / 2 - 0.02, deep / 2 + 0.06, z + 2.36, z + 2.56);
    if (near) { const n = max(4, Math.round(w / 0.5)); for (let i = 0; i < n; i++) { const a = -w / 2 + (w * i) / n, b = -w / 2 + (w * (i + 1)) / n, q = (u, v, y) => [...f(u, v), y]; d.sheet(i % 2 ? trim : WHITE, q(b, deep / 2, h - 0.05), q(a, deep / 2, h - 0.05), q(a, deep / 2 + 1.1, h - 0.5), q(b, deep / 2 + 1.1, h - 0.5)); } }
  };
  /** Rows of bulbs between two points. */
  k.bulbs = (a, b, step = 0.6, m = LAMP, r = 0.08) => { if (far) return; const n = floor(hypot(...a.map((v, i) => v - b[i])) / (near ? step : step * 2)); for (let i = 0; i <= n; i++) d.bulb(m, a.map((v, j) => v + ((b[j] - v) * i) / max(1, n)), near ? r : r * 1.5); };
  return k;
};

// Undertow, the spinning coaster, on the roof beside the Casino, and Shockwave, a half pipe of track.
function undertow(how) {
  const { d, near, far, detail, fence } = kit(how), F = frame(16, 180.4, 6.6), DECK = 9.1, SKY = "paint #74c3cb", TRACK = "paint #dfa036", t = lines(tracks.undertow, true), n = t.length;
  d.box("paint #3f9fb0", F, 0, 53.4, 0, 31.8, 4, DECK - 0.05, { top: FLAT }); d.box("paint #4b8fa8", F, -14, 0, 0, 28.6, 4, DECK - 0.05, { top: FLAT });
  if (detail) for (let u = 1; u < 52; u += 5.2) { d.box(DARK, F, u, u + 4.2, -0.06, 0.02, 4.9, 7.6); d.box(["paint #d9642a", "paint #e4c04a", "paint #c23c5e"][floor(u / 5.2) % 3], F, u - 0.2, u + 4.4, -0.9, 0, 7.7, 8.6, { base: true }); d.box(LAMP, F, u + 0.3, u + 3.9, -0.94, -0.9, 7.95, 8.35); }
  for (const [a, b] of [[[0, 0], [53.4, 0]], [[53.4, 0], [53.4, 31.8]], [[53.4, 31.8], [0, 31.8]]]) fence(SKY, F(...a), F(...b), DECK, DECK);
  const step = far ? 4 : 1;
  for (let i = 0; i < n; i += step) {
    const p = t[i], q = t[(i + step) % n];
    if (far) { d.rod(TRACK, p.at(0), q.at(0), 1.1, 0.4); continue; }
    d.rod(TRACK, p.at(0, -0.45), q.at(0, -0.45), 0.34); for (const s of [-0.55, 0.55]) d.rod(TRACK, p.at(s), q.at(s), 0.13); d.rod(TRACK, p.at(-0.55, -0.05), p.at(0.55, -0.05), 0.1); if (near) d.rod(TRACK, p.at(0, -0.45), p.at(0.55, -0.05), 0.09), d.rod(TRACK, p.at(0, -0.45), p.at(-0.55, -0.05), 0.09);
  }
  const blocked = (x, y, z) => t.some((p) => p.z < z - 1 && hypot(p.x - x, p.y - y) < 1);
  for (let i = 0; i < n; i += far ? 10 : 5) {
    const p = t[i]; if (p.z < DECK + 1) continue;
    const s = [0, 1.4, -1.4, 2.2, -2.2].find((o) => !blocked(...p.at(o).slice(0, 2), p.z)); if (s === undefined) continue;
    const foot = p.at(s); d.pole(SKY, [foot[0], foot[1], DECK], [foot[0], foot[1], p.z - (s ? 0.9 : 0.5)], 0.17, 0.17, near ? 8 : 5, false); if (s) d.rod(SKY, [foot[0], foot[1], p.z - 0.95], p.at(0, -0.6), 0.22);
    if (detail && p.z > DECK + 5) { const o = p.at(s + 2.2); if (!blocked(o[0], o[1], p.z)) d.rod(SKY, [o[0], o[1], DECK], [foot[0], foot[1], p.z - 1.4], 0.2); }
  }
  // The station, the rock tower and four round cars.
  d.box("paint #4d9aa6", F, 7.6, 13.4, 13.6, 27, DECK, 11.4, { cap: false }); d.gable("paint #3c8b93", F, 7, 14, 13, 27.6, 13.2, 14.4, { hip: 2 }); for (const [u, v] of [[7.8, 13.8], [13.2, 13.8], [7.8, 26.8], [13.2, 26.8]]) d.pole(SKY, [...F(u, v), 11], [...F(u, v), 13.2], 0.14, 0.14, 6, false);
  { const c = F(39.6, 22.2), f = frame(...c, 6.6); let w = 3.4; for (const [z, y] of [[DECK, 10.6], [10.6, 12], [12, 13.2]]) { d.box(["rock #8c6b4e", "rock #7b5b41", "rock #96765a"][Math.round(z) % 3], f, -w, w, -w + 0.3, w, z, y); w -= 0.35; } }
  if (detail) for (const i of [12, 96, 190, 281]) { const p = t[i], c = p.at(0, 0.15); d.turned((k) => (k % 4 < 2 ? RED : GOLD), [c[0], c[1]], [[0.2, c[2]], [1.0, c[2] + 0.15], [1.1, c[2] + 0.9], [0.9, c[2] + 1], [0.5, c[2] + 0.6], [0, c[2] + 0.6]], near ? 16 : 8); }
  // Shockwave.
  const pipe = [[213.6, 23.4], [212, 20.2], [210, 17], [208, 14.7], [206, 13.2], [204, 11.9], [202, 11], [200, 10.4], [198, 10], [195, 9.8], [192, 10], [190, 10.4], [188, 10.9], [186, 11.7], [184, 12.9], [182, 14.4], [180, 16.2], [178, 18.7], [176.2, 22.2], [175.8, 23.4]], S = (y, o = 0) => [9 - (y - 195) * 0.115 + o, y];
  for (let i = 0; i + 1 < pipe.length; i++) for (const o of [-0.8, 0.8]) { const [a, b] = [pipe[i], pipe[i + 1]]; d.rod(ORANGE, [...S(a[0], o), a[1]], [...S(b[0], o), b[1]], far ? 0.6 : 0.3); if (detail) { d.rod(ORANGE, [...S(a[0], o), a[1] - 1.1], [...S(b[0], o), b[1] - 1.1], 0.2); d.rod("paint #c4502a", [...S(a[0], o), a[1]], [...S(b[0], o), b[1] - 1.1], 0.12); if (o > 0) d.rod("paint #c4502a", [...S(a[0], -0.8), a[1]], [...S(a[0], 0.8), a[1]], 0.16); } }
  for (const [y, z, to] of [[212, 19, 206.5], [209, 14.6, 206.5], [177.6, 18, 183], [180.4, 14.6, 183]]) for (const o of [-1, 1]) d.rod(BLUE, [...S(to, o * 1.6), DECK], [...S(y, o * 0.8), z], far ? 0.45 : 0.3);
  { const c = S(195); d.turned((k) => (k % 2 ? BLUE : GOLD), c, [[0.6, 10], [3.1, 10.5], [3.1, 10.9], [0.9, 11.2], [0.6, 12.6], [0, 13.2]], far ? 8 : 18); if (detail) for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, p = [c[0] + 2.6 * cos(a), c[1] + 2.6 * sin(a)]; d.box(RED, frame(...p, (a * 180) / PI), -0.18, 0.18, -0.25, 0.25, 10.9, 12.2); } }
  return d;
}

// The hall of the Looff Carousel of 1911, with its round roof, and the arcade beside it.
function carousel(how) {
  const { d, near, far, detail, bulbs } = kit(how), F = frame(87.2, 193.4, 8), Z = 4.85, O = [97, 209.3], YELLOW = "paint #edc84a";
  d.box(YELLOW, F, 0, 28.5, 0, 26, 4, 10.4, { cap: false }); d.box(CREAM, F, 28.5, 61, 4.6, 25.7, 4, 11.4, { top: FLAT }); d.box(CREAM, F, 28.5, 61, 4.6, 5.1, 11.4, 13.1);
  d.lid(FLAT, [F(0, 0), F(28.5, 0), F(28.5, 26), F(0, 26)], 10.35);
  // Bent ribs over a pale green dome.
  const curve = Array.from({ length: far ? 5 : 11 }, (_, i, n = far ? 4 : 10) => { const a = (i / n) * (PI / 2) * 0.93; return [10.6 * cos(a), 10.3 + 4.6 * sin(a)]; });
  d.turned("paint #b9cfa2", O, [...curve, [0, 14.95]], far ? 14 : near ? 48 : 24); d.turned(YELLOW, O, [[1.5, 14.8], [1.5, 16], [1.7, 16], [0, 17.3]], far ? 6 : 12);
  if (detail) for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; for (let j = 0; j + 1 < curve.length; j++) { const q = ([r, z]) => [O[0] + (r + 0.05) * cos(a), O[1] + (r + 0.05) * sin(a), z + 0.05]; d.rod(GOLD, q(curve[j]), q(curve[j + 1]), 0.2); } }
  // The front: orange waves over open doors, with the carousel inside.
  if (detail) {
    const wave = (f, long, z, tall) => { const n = near ? 60 : 24; for (let i = 0; i < n; i++) { const [a, b] = [i / n, (i + 1) / n], h = (t) => z + tall * (0.5 + 0.3 * sin(t * long * 0.62)), p = (t, y) => [...f(t * long, -0.06), y]; d.quad(ORANGE, p(a, z), p(b, z), p(b, h(b)), p(a, h(a))); d.quad(GREEN, p(a, z + tall * 0.02), p(b, z + tall * 0.02), p(b, h(b) - tall * 0.45), p(a, h(a) - tall * 0.45)); } };
    wave(F, 28.5, 8, 2.2); const G = (u, v) => F(28.5 + u, 4.6 + v); wave(G, 32.5, 8.4, 2.8);
    for (let u = 1.2; u < 27; u += 5.4) { d.box(DARK, F, u, u + 4.4, -0.05, 0.02, Z, 7.6); d.box(LAMP, F, u + 0.2, u + 4.2, -0.12, 0, 7.62, 7.9); }
    for (let u = 0.8; u < 31; u += 6.2) { d.box(DARK, G, u, u + 4.8, -0.05, 0.02, Z, 7.9); d.box(LAMP, G, u + 0.2, u + 4.6, -0.12, 0, 7.95, 8.25); }
    // Four red sails like shells stand on the roof.
    for (let i = 0; i < 4; i++) { const u = 8 + i * 5.6, p = (a, z) => [...G(a, -0.15), z]; const pts = [p(u, 10.4), p(u + 3.4, 10.4), p(u + 3.4, 13.6), p(u + 2.6, 14.8), p(u + 1.3, 14.4)]; for (let j = 1; j + 1 < pts.length; j++) { d.tri(RED, pts[0], pts[j], pts[j + 1]); d.tri(RED, pts[0], pts[j + 1], pts[j]); } d.bulb("paint #f1e6c8", p(u + 2.2, 12), 0.7); }
    bulbs([...F(0, -0.15), 10.35], [...F(28.5, -0.15), 10.35]); bulbs([...G(0, -0.15), 13], [...G(32.5, -0.15), 13]);
    if (near) d.sign("lamp #fff1cf", "CAROUSEL", (u, z) => [...F(14 + u, -0.22), 9.05 + z], 1.0, 0.12);
    // Canopy, horses and brass poles behind the doors.
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * PI, p = [O[0] + 6.6 * cos(a), O[1] + 6.6 * sin(a)], f = frame(...p, (a * 180) / PI + 90); d.rod(GOLD, [...p, Z + 0.4], [...p, Z + 4.2], 0.06); if (near) { d.box([WHITE, WOOD, "paint #3a3a3c"][i % 3], f, -0.6, 0.6, -0.17, 0.17, Z + 1.1, Z + 1.6, { base: true }); d.box([WHITE, WOOD, "paint #3a3a3c"][i % 3], f, 0.45, 0.95, -0.12, 0.12, Z + 1.5, Z + 2.2, { base: true }); } }
    d.turned(PAVE, O, [[7.6, Z], [7.6, Z + 0.35], [0, Z + 0.35]], 24); d.turned((i) => (i % 2 ? RED : GOLD), O, [[7.6, Z + 4.1], [7.8, Z + 4.9], [0, Z + 5.4]], 24);
  }
  for (let u = 3; u < 58 && detail; u += 5.5) { const v = u < 28.5 ? 26 : 25.7; d.box(PANE, F, u, u + 2.6, v - 0.02, v + 0.05, 7.6, 9.4); }
  return d;
}

// The Haunted Castle, a dark ride behind cream walls and pointed roofs.
function castle(how) {
  const { d, near, far, detail, bulbs } = kit(how), F = frame(155, 199.8, 7.5), Z = 4.85, STONE = "paint #e3d3a8", ROOF = "slate #6d5a4c", TRIM = "paint #c9a86a";
  d.box(STONE, F, 0, 29.6, 2, 25.8, 4, 13.6, { top: FLAT }); d.box(STONE, F, 29.6, 41.8, 2, 24, 4, 13, { top: FLAT }); d.box("paint #d8c79c", F, 3, 26, 17.6, 25.6, 13.6, 14.6, { cap: false }); d.gable("slate #8a7f72", F, 2.6, 26.4, 17.2, 26, 14.6, 17.6, { hip: 4 });
  // The big round tower with its tall cone, and a small one at the corner.
  const cone = (p, r, z, top, sides) => { d.turned(STONE, p, [[r, 4], [r, z]], sides); d.turned(ROOF, p, [[r + 0.55, z - 0.15], [r * 0.72, z + (top - z) * 0.3], [r * 0.3, z + (top - z) * 0.68], [0, top]], sides); if (detail) { d.turned(TRIM, p, [[r + 0.12, z - 1.2], [r + 0.3, z - 0.9], [r + 0.12, z - 0.6]], sides); d.rod(DARK, [...p, top - 0.1], [...p, top + 1.1], 0.06); } };
  cone([169, 206.4], 3.3, 14.6, 21, far ? 8 : near ? 28 : 16); cone([155.2, 203.2], 2, 12.4, 16, far ? 7 : near ? 20 : 12);
  if (detail) {
    for (const [p, r, z, m] of [[[169, 206.4], 3.3, 10.4, 7], [[155.2, 203.2], 2, 9.6, 5]]) for (let i = 0; i < m; i++) { const a = ((-150 + (i * 120) / (m - 1)) * PI) / 180, f = frame(p[0] + r * cos(a), p[1] + r * sin(a), (a * 180) / PI - 90), q = (u, y) => [...f(u, 0.07), y]; d.quad(DARK, q(0.32, z), q(-0.32, z), q(-0.32, z + 1.7), q(0.32, z + 1.7)); d.tri(DARK, q(0.32, z + 1.7), q(-0.32, z + 1.7), q(0, z + 2.3)); }
    // Battlements along the front, and a gate shaped like a pointed arch.
    for (let u = 0.3; u < 41; u += 1.5) d.box(STONE, F, u, u + 0.8, 1.9, 2.4, 13, u < 29.4 ? 14.3 : 13.8);
    const gate = (u, w, z0, z1, m, out) => { const n = near ? 10 : 5, arc = (s) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (PI / 3); return [u + s * (w / 2 - w * (1 - cos(a))), z1 + w * sin(a)]; }), pts = [[u - w / 2, z0], [u + w / 2, z0], ...arc(1), ...arc(-1).reverse()], p = ([x, y]) => [...F(x, 2 - out), y]; for (let i = 1; i + 1 < pts.length; i++) d.tri(m, p(pts[0]), p(pts[i]), p(pts[i + 1])); };
    gate(23.6, 7.4, Z, 7.6, TRIM, 0.12); gate(23.6, 6.2, Z, 7.6, "paint #7a4a32", 0.18); gate(23.6, 4.4, Z, 7.2, DARK, 0.24); for (const u of [33, 38]) { gate(u, 3.2, Z, 6.8, TRIM, 0.12); gate(u, 2.5, Z, 6.6, DARK, 0.18); } gate(8, 3, Z, 6.6, TRIM, 0.12); gate(8, 2.3, Z, 6.4, DARK, 0.18);
    for (const u of [4.8, 11.4, 19, 28.2, 35.5]) d.bulb("lamp #ffb85a", [...F(u, 1.6), 8.2], 0.22); if (near) d.sign("lamp #ff9a4d", "HAUNTED CASTLE", (u, z) => [...F(23.6 + u, 1.7), 14.5 + z], 1.0, 0.13); bulbs([...F(0, 1.8), 13], [...F(41.8, 1.8), 13], 0.8);
    if (near) for (let k = 0; k < 90; k++) { const u = (k * 7.31) % 41, z = 5.4 + ((k * 3.77) % 7.2); if (abs(u - 23.6) < 4.2 && z < 12) continue; d.box(k % 2 ? "paint #d6c595" : "paint #ecdfb9", F, u, u + 0.9, 1.96, 2.01, z, z + 0.4); }
  }
  // Steep gray roofs beside it.
  d.gable(GREY, F, 30.4, 40.6, 2.6, 10, 13, 15.8, { hip: 3 });
  return d;
}

// Logger's Revenge, the log flume over the river end of the Boardwalk: a wooden mill, two lifts and a long green trough in the air.
function logger(how) {
  const { d, near, far, detail } = kit(how), t = lines(tracks.flume, false), n = t.length, TROUGH = "paint #3f8f7a", POST = "paint #2f7f66", WATER = "paint #6fb3b8", step = far ? 3 : 1, foot = (x) => (x > 405 && x < 470 ? 2.8 : 5.8);
  for (let i = 0; i + step < n + step - 1 && i < n - 1; i += step) {
    const p = t[i], q = t[min(n - 1, i + step)], wide = 1.05;
    d.quad(WATER, p.at(-wide, -0.35), q.at(-wide, -0.35), q.at(wide, -0.35), p.at(wide, -0.35)); d.quad(TROUGH, p.at(wide, -0.75), q.at(wide, -0.75), q.at(-wide, -0.75), p.at(-wide, -0.75));
    for (const s of [-1, 1]) { d.rod(TROUGH, p.at(s * wide, -0.25), q.at(s * wide, -0.25), 0.12, 1); if (near) { d.rod(POST, p.at(s * 1.75, 0.75), q.at(s * 1.75, 0.75), 0.06); if (i % 2 === 0) d.rod(POST, p.at(s * 1.75, -0.7), p.at(s * 1.75, 0.75), 0.06); d.sheet(STEEL, p.at(s * 1.45 - 0.35, -0.68), q.at(s * 1.45 - 0.35, -0.68), q.at(s * 1.45 + 0.35, -0.68), p.at(s * 1.45 + 0.35, -0.68)); } }
  }
  const blocked = (x, y, z) => t.some((p) => p.z < z - 1.5 && hypot(p.x - x, p.y - y) < 1.8);
  for (let i = 3; i < n; i += far ? 8 : 4) {
    const p = t[i]; if (p.z < 9.4) continue;
    const g = foot(p.x), spots = [-1.15, 1.15].map((s) => p.at(s)); if (spots.some((s) => blocked(s[0], s[1], p.z))) { const one = [-2.2, 2.2].map((s) => p.at(s)).find((s) => !blocked(s[0], s[1], p.z)); if (one) { d.rod(POST, [one[0], one[1], g], [one[0], one[1], p.z - 0.6], 0.32); d.rod(POST, [one[0], one[1], p.z - 0.85], p.at(0, -0.85), 0.28); } continue; }
    for (const s of spots) d.rod(POST, [s[0], s[1], g], [s[0], s[1], p.z - 0.75], far ? 0.45 : 0.3); d.rod(POST, p.at(-1.3, -0.9), p.at(1.3, -0.9), 0.26);
    if (detail) for (let z = g + 4; z < p.z - 2; z += 4.2) { const [a, b] = spots; d.rod(POST, [a[0], a[1], z], [b[0], b[1], z], 0.14); d.rod(POST, [a[0], a[1], z - 3.8], [b[0], b[1], z], 0.1); d.rod(POST, [b[0], b[1], z - 3.8], [a[0], a[1], z], 0.1); }
  }
  // Boats cut from logs.
  if (detail) for (const i of [44, 60, 96, 131, 166, 201, 236]) { const p = t[i], f = [p.f[0], p.f[1]], a = (s, h) => { const [x, y, z] = p.at(0, h + p.slope * s); return [x + f[0] * s, y + f[1] * s, z]; }; d.pole("paint #7a5234", a(-1.9, 0.05), a(1.9, 0.05), 0.62, 0.62, near ? 12 : 7); if (near) for (const s of [-1.1, 0, 1.1]) d.rod(DARK, a(s, 0.62), a(s, 0.95), 0.5, 0.5); }
  // The mill, of dark boards under a steep roof, with a palisade of logs around the splash pool.
  const M = frame(383.4, 281, 68), BOARD = "paint #5d4a38"; d.box(BOARD, M, -15, 15, -5.3, 5.3, 5, 11.6, { cap: false }); d.gable("slate #4f5355", M, -15.8, 15.8, -6.2, 6.2, 11.6, 15.4, { wall: BOARD });
  if (near) for (let u = -14.8; u < 15; u += 0.5) for (const v of [-5.34, 5.3]) d.box("paint #4c3b2c", M, u, u + 0.06, v, v + 0.04, 5, 11.6);
  if (detail) { d.box("paint #7d6148", M, -9, -3, -5.5, -5.3, 8.2, 10.6); if (near) d.sign("lamp #ffd9a0", "LOGGER'S REVENGE", (u, z) => [...M(-1 + u, -5.6), 9 + z], 1.1, 0.13); }
  const pool = [...Array.from({ length: 14 }, (_, i) => { const a = ((160 + i * 18) * PI) / 180; return [385 + 8.4 * cos(a), 257.6 + 6.4 * sin(a)]; }), [396.4, 266], [400, 284], [396, 286]];
  if (detail) for (let k = 0; k + 1 < pool.length; k++) { const [a, b] = [pool[k], pool[k + 1]], m = Math.round(hypot(b[0] - a[0], b[1] - a[1]) / (near ? 0.55 : 1.4)); for (let j = 0; j < m; j++) { const p = [a[0] + ((b[0] - a[0]) * j) / m, a[1] + ((b[1] - a[1]) * j) / m]; d.pole(["paint #7a6048", "paint #6b533e", "paint #866b50"][j % 3], [...p, 5], [...p, 7 + ((j * 37) % 7) * 0.06], near ? 0.25 : 0.5, near ? 0.25 : 0.5, near ? 7 : 5); } }
  d.lid(WATER, pool, 6.35);
  return d;
}

// Everything else along the walk: the deck, stands, the Sky Glider, Double Shot, the Pirate Ship, Typhoon, Fireball and the rides at the river end.
/** The front edge of the walk over the sand, and how deep the walk is behind it. */
const FRONT = [[-24, 141.6], [-3.1, 143.5], [5, 148], [46.4, 173.1], [51.3, 174.4], [52.1, 177.3], [71.6, 180.5], [72.9, 176], [126, 183.6], [126, 188.2], [185.7, 194.2], [185.7, 191.9], [236, 198.3], [236, 203], [264, 207.2], [280, 209.4], [312, 214.4], [344, 218.9], [376, 223.2], [400, 226.9], [424, 230], [448, 233.4], [464, 236.4], [480, 239.6]];
const depth = (e) => (e < 5 ? 11 : e < 60 ? 7 : e < 236 ? 10 : 14);
/** The street side of the grounds, from the map's outline of the Boardwalk. */
const BACK = [[-24, 208], [1, 212], [19, 214], [75, 222], [108, 226], [126, 228], [142, 231], [178, 236], [193, 238], [227, 243], [243, 246], [277, 255], [315, 268], [343, 280], [395, 310], [445, 339], [462, 336], [480, 300]];
/** How far north a line from west to east lies. */
const northOf = (line, e) => { const i = max(1, min(line.length - 1, line.findIndex(([x]) => x >= e))), [a, b] = [line[i - 1], line[i]]; return a[1] + ((b[1] - a[1]) * (e - a[0])) / (b[0] - a[0]); };
/** The walk's own height, or a little above the map's ground where that is higher. */
const paved = (e, n) => max(level(e), ground(e, n) + 0.32);
function boardwalk(how) {
  const k = kit(how), { d, near, far, detail, fence, tent, stand, bulbs } = k;
  // The deck. Its wall stands over the sand.
  for (let i = 0; i + 1 < FRONT.length; i++) {
    const [a, b] = [FRONT[i], FRONT[i + 1]], [za, zb] = [level(a[0]), level(b[0])], dx = b[0] - a[0], long = hypot(dx, b[1] - a[1]); 
    d.quad("concrete #57504a", [...a, 1.6], [...b, 1.6], [...b, zb], [...a, za]);
    if (dx > 2.5) { const m = max(1, Math.ceil(dx / (far ? 24 : 3))), rows = far ? 1 : 3, at = (t, q) => { const e = a[0] + dx * t, n = a[1] + (b[1] - a[1]) * t, back = depth(a[0]) * q, p = [e - back * 0.13, n + back]; return [...p, q ? paved(...p) : level(e)]; }; for (let j = 0; j < m; j++) for (let r = 0; r < rows; r++) d.quad(PAVE, at(j / m, r / rows), at((j + 1) / m, r / rows), at((j + 1) / m, (r + 1) / rows), at(j / m, (r + 1) / rows)); }
    // East of the Fireball the railing has solid panels in aqua.
    if (a[0] > 236 && detail) { const n = Math.round(long / 2.6); for (let j = 0; j < n; j++) { const p = (t, z) => [a[0] + dx * t, a[1] + (b[1] - a[1]) * t, za + (zb - za) * t + z]; d.sheet(j % 2 ? "paint #45b3a4" : "paint #3a9f97", p((j + 0.03) / n, 0.1), p((j + 0.97) / n, 0.1), p((j + 0.97) / n, 1.05), p((j + 0.03) / n, 1.05)); } d.rod(IRON, [...a, za + 1.1], [...b, zb + 1.1], 0.09); } else fence(IRON, a, b, za, zb);
  }
  // The stands along the railing.
  const list = [[85.6, 184.6, 5.5, 4, AQUA], [95.6, 185.9, 6, 4.6, ORANGE], [112.6, 188.8, 6.6, 4.4, GREEN], [128.6, 190, 8, 4.8, RED], [139.4, 192, 3.8, 3, BLUE], [166.6, 195.2, 4.6, 3.8, PURPLE], [180.8, 197.2, 7.8, 5, GOLD], [192.2, 199.4, 3.8, 3, PINK], [204.2, 200.8, 4.6, 3.8, AQUA], [225, 203.8, 9.8, 5.4, ORANGE], [237, 204.2, 8.2, 4.6, GREEN], [254.4, 207.4, 7.4, 4.8, BLUE], [265.4, 209.2, 5.8, 3.8, RED], [274.2, 211.6, 5, 3.4, GOLD]];
  list.forEach(([e, n, w, deep, m], i) => stand([e, n], w, deep, level(e), [CREAM, WHITE, "paint #d8e4dd", "paint #f0d9a0"][i % 4], m, i % 3 ? GREY : m));
  for (const [e, n, w, m] of [[288, 214, 11.6, GREEN], [300, 215.6, 10, PINK]]) stand([e, n], w, 7, level(e), m, WHITE, GREY, true);
  for (const [e, n] of [[134, 182.4], [145.2, 186.2], [169, 188.3], [181.6, 189]]) { d.box("paint #59b7cf", frame(e, n, 8), -1.9, 1.9, -1.9, 1.9, 3.2, 4.9); d.gable(BLUE, frame(e, n, 8), -2.2, 2.2, -2.2, 2.2, 6.4, 7.4, { hip: 2.1 }); for (const [u, v] of [[-1.8, -1.8], [1.8, -1.8], [1.8, 1.8], [-1.8, 1.8]]) d.rod(WHITE, [...frame(e, n, 8)(u, v), 4.9], [...frame(e, n, 8)(u, v), 6.5], 0.1); }

  // The Sky Glider: chairs in five colors on two cables, from the station beside the Undertow to the Giant Dipper.
  const [A, B] = [[30, 177.4], [290.5, 212.6]], L = hypot(B[0] - A[0], B[1] - A[1]), G = frame(...A, (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / PI), towers = [50, 104.6, 158.6, 213.4], high = [[0, 11.6], [50, 20.6], [104.6, 21.4], [158.6, 21.4], [213.4, 18.4], [L, 11.4]];
  const cable = (u) => { const i = max(1, high.findIndex(([x]) => x >= u)), [a, b] = [high[i - 1], high[i]], t = (u - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t - 4 * 0.9 * t * (1 - t); };
  if (detail) for (const v of [-1.55, 1.55]) for (let u = 0; u < L - 1; u += 5) d.rod(DARK, [...G(u, v), cable(u)], [...G(min(L, u + 5), v), cable(min(L, u + 5))], 0.05);
  for (const u of towers) { const p = G(u, 0), z = level(p[0]), h = cable(u); d.pole(ORANGE, [...p, z], [...p, z + (h - z) * 0.55], 0.3, 0.27, near ? 12 : 6, false); d.pole(AQUA, [...p, z + (h - z) * 0.55], [...p, z + (h - z) * 0.66], 0.28, 0.27, near ? 12 : 6, false); d.pole(GOLD, [...p, z + (h - z) * 0.66], [...p, h + 0.3], 0.27, 0.24, near ? 12 : 6); d.rod(GOLD, [...G(u, -2), h + 0.1], [...G(u, 2), h + 0.1], 0.3, 0.35); if (detail) for (const v of [-1.55, 1.55]) d.rod(GOLD, [...G(u - 0.8, v), h + 0.12], [...G(u + 0.8, v), h + 0.12], 0.16, 0.24); }
  const seats = ["#2fa3ad", "#e2b13a", "#d9602f", "#b9357a", "#3f9f58"].map((c) => `paint ${c}`);
  for (let i = 0; i < 20; i++) for (const s of [-1, 1]) {
    const u = 6 + i * 12.8 + (s > 0 ? 4 : 0); if (u > L - 5) continue;
    const c = G(u, s * 1.55), h = cable(u), m = seats[(i * 2 + (s > 0 ? 3 : 0)) % 5], f = frame(...c, G.turn + (s > 0 ? 180 : 0)), y = h - 3.1;
    if (far) { d.box(m, f, -0.7, 0.7, -0.6, 0.6, y, y + 0.6, { base: true }); continue; }
    d.rod(STEEL, [...c, h], [...c, h - 0.75], 0.07); const hood = near ? 5 : 3; for (let j = 0; j < hood; j++) { const at = (t) => { const a = -0.75 + t * 1.5; return [a, h - 0.75 - 0.35 * (a / 0.75) ** 2]; }, [p, q] = [at(j / hood), at((j + 1) / hood)]; d.sheet(m, [...f(p[0], -0.72), p[1]], [...f(q[0], -0.72), q[1]], [...f(q[0], 0.72), q[1]], [...f(p[0], 0.72), p[1]]); }
    for (const v of [-0.66, 0.66]) d.rod(STEEL, [...f(-0.1, v), h - 0.75], [...f(-0.1, v), y + 0.35], 0.05); d.box(m, f, -0.4, 0.45, -0.68, 0.68, y, y + 0.35, { base: true }); d.box(m, f, -0.5, -0.36, -0.68, 0.68, y + 0.1, y + 0.95, { base: true }); if (near) d.rod(STEEL, [...f(0.5, -0.66), y + 0.75], [...f(0.5, 0.66), y + 0.75], 0.05);
  }
  { const f = frame(30, 177.4, 8); d.box("concrete #8f8c85", f, -9, 9, -4.6, 4.6, 7.6, 8.2, { base: true }); for (const [u, v] of [[-8, -3.6], [0, -3.6], [8, -3.6], [-8, 3.6], [0, 3.6], [8, 3.6]]) d.pole("concrete #a19d95", [...f(u, v), 4.6], [...f(u, v), 7.6], 0.4, 0.4, near ? 12 : 6, false); fence(STEEL, f(-9, -4.6), f(9, -4.6), 8.2, 8.2); fence(STEEL, f(9, -4.6), f(9, 4.6), 8.2, 8.2); for (const u of [-1.6, 1.6]) d.box(STEEL, f, u - 0.35, u + 0.35, -0.5, 0.5, 8.2, 11.8); d.turned(GOLD, f(0, 0), [[1.5, 11.6], [1.6, 11.75], [1.5, 11.9], [0, 12]], 16);
    const g = frame(290.5, 212.6, 8); for (const v of [-1.5, 1.5]) d.box(STEEL, g, -0.3, 0.3, v - 0.3, v + 0.3, 5, 11.6); d.turned(GOLD, g(0, 0), [[1.5, 11.3], [1.6, 11.45], [1.5, 11.6], [0, 11.7]], 16); }

  // Double Shot, the tallest thing here: a square tower of white and sky blue steel.
  { const P = [9.8, 156], f = frame(...P, 32), z0 = 4.85, top = 40.4, w = 1.15, rise = 2.2, BLUE2 = "paint #63bfe0"; for (const [u, v] of [[-w, -w], [w, -w], [w, w], [-w, w]]) { d.rod(WHITE, [...f(u, v), z0], [...f(u, v), top], far ? 0.45 : 0.3); d.rod("neon #7fdcff", [...f(u * 1.17, v * 1.17), 8], [...f(u * 1.17, v * 1.17), top - 0.7], far ? 0.3 : 0.1); }
    d.rod(BLUE2, [...P, z0], [...P, top], far ? 1.3 : 0.9); const c = [[-w, -w], [w, -w], [w, w], [-w, w]];
    if (detail) for (let z = z0, i = 0; z + rise < top; z += rise, i++) c.forEach((a, j) => { const b = c[(j + 1) % 4]; d.rod(WHITE, [...f(...a), z + rise], [...f(...b), z + rise], 0.14); d.rod(i % 2 ? WHITE : BLUE2, [...f(...(i % 2 ? a : b)), z], [...f(...(i % 2 ? b : a)), z + rise], 0.12); if (near) d.bulb("lamp #dff4ff", [...f(a[0] * 1.13, a[1] * 1.13), z + rise], 0.12); });
    d.s.skin(WHITE, [[1.3, top - 0.6], [2.1, 41], [2.1, 42.9]].map(([r, z]) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([u, v]) => { const [e, n] = f(u, v); return [e, z, -n]; }))); d.box(RED, f, -2.13, 2.13, -2.13, 2.13, 41.3, 41.9, { cap: false });
    d.box("paint #2f7fb0", f, -2.1, 2.1, -2.1, 2.1, 6.6, 7.6, { cap: false }); for (let i = 0; i < 12 && detail; i++) { const s = floor(i / 3), o = ((i % 3) - 1) * 1.1, g = frame(...P, 32 + s * 90); d.box(RED, g, o - 0.4, o + 0.4, -2.7, -2.1, 6.4, 7.9, { base: true }); }
    d.box("paint #57a9c9", f, -6, 6, -5, 5, 4.6, 5.3, { top: STEEL }); fence(AQUA, f(-6, -5), f(6, -5), 5.3, 5.3); fence(AQUA, f(-6, -5), f(-6, 5), 5.3, 5.3); stand([17.6, 161.6], 7, 5.4, 4.85, "paint #4aa3c4", WHITE, GREY); }

  // The Pirate Ship hangs between two white frames.
  { const f = frame(-8.4, 152.8, 10), T = 17.6, z = 4.85, p = (u, v, h) => [...f(u, v), h]; for (const v of [-3.4, 3.4]) { for (const u of [-11.8, 11.8]) d.rod(WHITE, p(u, v * 1.5, z), p(u * 0.06, v, T), far ? 0.6 : 0.5); d.rod(WHITE, p(-1.4, v, T + 0.2), p(1.4, v, T + 0.2), 0.7); if (detail) { d.rod(WHITE, p(-6.3, v * 1.27, 11), p(6.3, v * 1.27, 11), 0.26); bulbs(p(-11.8, v * 1.55, z + 0.4), p(-0.7, v * 1.05, T)); bulbs(p(11.8, v * 1.55, z + 0.4), p(0.7, v * 1.05, T)); } }
    d.rod(WHITE, p(0, -3.6, T), p(0, 3.6, T), 0.6);
    const hull = [[-6.4, 0.1, 9.6], [-5, 1.1, 8.4], [-2.5, 1.5, 7.5], [0, 1.6, 7.2], [2.5, 1.5, 7.5], [5, 1.1, 8.4], [6.6, 0.1, 9.8]], KEEL = "paint #6b2f22"; for (let i = 0; i + 1 < hull.length; i++) { const [a, b] = [hull[i], hull[i + 1]]; for (const s of [-1, 1]) { const q = [p(a[0], 0, a[2] - 0.9), p(b[0], 0, b[2] - 0.9), p(b[0], s * b[1], b[2] + 0.6), p(a[0], s * a[1], a[2] + 0.6)]; d.sheet(KEEL, ...(s < 0 ? q : [q[1], q[0], q[3], q[2]]), WOOD); if (detail) d.rod(GOLD, q[2], q[3], 0.16); } d.quad(WOOD, p(a[0], -a[1], a[2]), p(b[0], -b[1], b[2]), p(b[0], b[1], b[2]), p(a[0], a[1], a[2])); }
    for (const u of [-3.4, 3.4]) for (const v of [-1.4, 1.4]) d.rod(STEEL, p(u, v, 8.4), p(0, v, T), 0.22); if (detail) { d.rod(GOLD, p(6.4, 0, 9.8), p(7.6, 0, 11.6), 0.4); d.rod(GOLD, p(-6.3, 0, 9.6), p(-7, 0, 11.4), 0.4); } fence(WOOD, f(-13, -6.4), f(13, -6.4), z, z); }

  // Typhoon: two red arms and a purple sail with its name.
  { const f = frame(-10.2, 180.2, 8), p = (u, v, h) => [...f(u, v), h]; d.box("paint #51497a", f, -4.6, 4.6, -8, 8, 4.4, 5.6, { top: STEEL }); fence(PURPLE, f(-4.6, -8), f(4.6, -8), 5.6, 5.6); for (const v of [-3, 3]) { d.rod(RED, p(-3.4, v * 1.3, 5.4), p(0, v, 12.6), 0.7, 0.9); d.rod(RED, p(3.4, v * 1.3, 5.4), p(0, v, 12.6), 0.7, 0.9); d.rod(ORANGE, p(0, v, 8), p(0, v, 18.4), 0.8, 1); }
    const n = far ? 5 : 12, arc = (r, i) => { const a = ((205 - (i / n) * 230) * PI) / 180; return p(0, -r * cos(a), 17.4 + r * sin(a) * 0.95); }; for (let i = 0; i < n; i++) d.sheet(PURPLE, arc(2.4, i), arc(2.4, i + 1), arc(4.3, i + 1), arc(4.3, i)); if (near) d.sign("lamp #ffd447", "TYPHOON", (u, h) => p(-0.12, -u, 18.9 + h - (u * u) * 0.09), 1.1, 0.16), d.sign("lamp #ffd447", "TYPHOON", (u, h) => p(0.12, u, 18.9 + h - (u * u) * 0.09), 1.1, 0.16);
    d.box(DARK, f, -1.5, 1.5, -2.6, 2.6, 6.3, 7, { base: true }); if (detail) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) d.box(BLUE, f, s > 0 ? 0.3 : -1.2, s > 0 ? 1.2 : -0.3, -2.4 + i, -1.6 + i, 7, 8.2); }

  // The small lighthouse ride, on the corner by the carousel.
  { const p = [76.6, 201.6]; d.turned((i) => (i % 2 ? RED : WHITE), p, [[1.3, 4.85], [1, 9.4]], far ? 6 : 12); d.turned(DARK, p, [[1.5, 9.4], [1.5, 9.7], [0.8, 9.7]], 12); d.turned(LAMP, p, [[0.7, 9.7], [0.7, 10.9]], 10); d.turned(RED, p, [[1, 10.9], [0, 11.9]], 12); d.turned(BLUE, p, [[2.6, 5.6], [2.6, 6.4], [1.3, 6.4]], 12); }

  // Fireball: four white legs, a long arm and a star of seats.
  { const O = [242, 225.8], z = 5, T = 17.2, c = [...O, T]; d.box("concrete #6f6a66", frame(...O, 8), -9, 9, -7.6, 7.6, 4, 5.4, { top: "concrete #87817b" }); for (const [x, y] of [[-8.6, 4.6], [6, 6.4], [-5.6, -8], [9, -5.6]]) { const e = O[0] + x, n = O[1] + y, up = [O[0] + x * 0.07, O[1] + y * 0.2, T]; d.rod(WHITE, [e, n, z], up, far ? 0.7 : 0.55); bulbs([e, n - 0.35, z + 0.6], [up[0], up[1] - 0.35, T], 0.55, "lamp #ff8a4a", 0.1); }
    d.pole(WHITE, [O[0] - 0.3, O[1] - 2, T], [O[0] + 0.3, O[1] + 2, T], 0.95, 0.95, near ? 16 : 8); const w = [O[0] + 1.6, O[1] + 0.2, 8.4]; d.rod(ORANGE, c, w, 0.7); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, q = [w[0] + 3.6 * cos(a), w[1] + 3.6 * sin(a), w[2] - 0.5]; d.rod(i % 2 ? ORANGE : WHITE, w, q, 0.45); d.box(BLUE, frame(q[0], q[1], (a * 180) / PI), -0.4, 0.4, -1.1, 1.1, q[2] - 1, q[2] + 0.7, { base: true }); }
    const s = [O[0] - 0.4, O[1] - 2.3], g = frame(...s, 8); for (let i = 0; i < 10 && detail; i++) { const [a, b] = [i, i + 1].map((j) => { const t = (j / 10) * 2 * PI + 0.3, r = j % 2 ? 1.2 : 2.4; return [...g(r * cos(t), 0), T + r * sin(t)]; }); d.tri("neon #ff5a34", [...g(0, -0.25), T], a, b); d.tri(RED, [...g(0, 0.1), T], b, a); }
    for (const [a, b] of [[[-9, -7.6], [9, -7.6]], [[9, -7.6], [9, 7.6]], [[-9, 7.6], [-9, -7.6]]]) fence("paint #7a3f86", frame(...O, 8)(...a), frame(...O, 8)(...b), 5.4, 5.4); }
  // The pink hall between Fireball and the station of the Giant Dipper.
  { const f = frame(254.6, 219, 8.6); d.box(PINK, f, 0, 41.6, 0.4, 16, 4.4, 8.4, { top: GREY }); d.gable(GREY, f, 3, 37, 1, 13, 8.4, 9.6, { hip: 4 }); d.box("paint #c94f6f", f, 34.6, 41.6, 1, 15, 8.4, 10.8, { top: GREY }); if (detail) for (let u = 1; u < 40; u += 5) { d.box(DARK, f, u, u + 4, 0.33, 0.42, 5, 7.3); d.box(LAMP, f, u + 0.2, u + 3.8, 0.25, 0.35, 7.45, 7.8); d.box([RED, GOLD, AQUA][floor(u / 5) % 3], f, u - 0.2, u + 4.2, -0.8, 0.4, 7.85, 8.1, { base: true }); } }

  // A striped tent over a round ride, and Sea Swings.
  tent([314.6, 224.4], 8.9, 10.2, 12.4, "paint #52b7b0", "paint #ece4cc", 28); if (detail) for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, q = [314.6 + 8.4 * cos(a), 224.4 + 8.4 * sin(a)]; d.rod(WHITE, [...q, 5.5], [...q, 9.8], 0.16); d.box([RED, BLUE, GOLD][i % 3], frame(314.6 + 5.6 * cos(a), 224.4 + 5.6 * sin(a), (a * 180) / PI), -1, 1, -0.9, 0.9, 6, 7.2, { base: true }); }
  { const p = [333.2, 223.4]; d.turned(GOLD, p, [[1.6, 5.6], [1.2, 7], [1, 13]], far ? 6 : 14); d.turned((i) => [BLUE, WHITE, GOLD, WHITE][i % 4], p, [[5.4, 13.2], [2.4, 14.8], [0.8, 17.2], [0, 18.1]], far ? 8 : 24); d.turned((i) => [WHITE, BLUE][i % 2], p, [[1, 12.4], [5.5, 12.6], [5.5, 13.2]], far ? 8 : 24); if (detail) for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, r = i % 2 ? 5.1 : 3.9, q = [p[0] + r * cos(a), p[1] + r * sin(a)]; d.rod(STEEL, [...q, 12.6], [...q, 7.4], 0.04); d.box(i % 2 ? RED : BLUE, frame(...q, (a * 180) / PI), -0.22, 0.22, -0.25, 0.25, 7, 7.2, { base: true }); } bulbs([p[0] - 5.5, p[1], 13.3], [p[0] - 0.8, p[1], 17.2], 0.5); }
  // Funland, its neighbors and the kitchens behind.
  for (const [e, n, w, deep, h, m, r] of [[361, 230, 27, 13, 9.1, "paint #58b49c", FLAT], [339.4, 238.4, 8.6, 6.6, 9, "paint #e3b54c", GREY], [349, 250.6, 34, 5, 9.6, "paint #cf7f6e", GREY], [374.4, 243.6, 7, 6, 9.1, "paint #5e9fc2", GREY], [417.4, 236.6, 5.6, 14, 9.4, "paint #d9a441", GREY], [458.4, 250.6, 14.6, 16, 12.4, "paint #3d77a8", FLAT], [433, 257, 7, 7, 8.6, "paint #b85a8c", GREY], [417.6, 258, 9, 4.4, 9.3, "paint #5aa06f", GREY]]) { const f = frame(e, n, 8.5); d.box(m, f, -w / 2, w / 2, -deep / 2, deep / 2, 3, h, { top: r }); if (detail) { const o = max(2, Math.round(w / 4)); for (let i = 0; i < o; i++) { const u = -w / 2 + (w * (i + 0.15)) / o; d.box(DARK, f, u, u + (w / o) * 0.7, -deep / 2 - 0.05, -deep / 2, 5.9, 8); } d.box(WHITE, f, -w / 2 - 0.1, w / 2 + 0.1, -deep / 2 - 0.12, deep / 2 + 0.12, h - 0.4, h + 0.15, { cap: false }); bulbs([...f(-w / 2, -deep / 2 - 0.2), h - 0.5], [...f(w / 2, -deep / 2 - 0.2), h - 0.5], 0.7); } }
  if (near) d.sign("neon #ffcf40", "FUNLAND", (u, z) => { const f = frame(361, 230, 8.5); return [...f(u, -6.7), 9.2 + z]; }, 1.5, 0.2);

  // The summer bandstand on the sand: a stage under a canopy. Only its outline is on the map, and the rest is estimated.
  {
    const f = frame(46.5, 153.3, 17.5), Z = 3.3, [U, V] = [18.9, -21.7], STAGE = "paint #6a5442", STEEL = "paint #b9bcc0"; d.box("paint #2f6f8f", f, 0, U, V, 0, Z - 0.4, Z + 1.2, { top: STAGE });
    const legs = [0.6, U - 0.6].flatMap((u) => [V + 0.6, -0.6].map((v) => [u, v])); for (const [u, v] of legs) d.rod(STEEL, [...f(u, v), Z + 1.2], [...f(u, v), Z + 7.6], 0.36);
    d.gable("paint #ece6d9", f, -0.7, U + 0.7, V - 0.7, 0.7, Z + 7.4, Z + 9.6, { hip: 4 }); d.box("paint #c4453a", f, -0.75, U + 0.75, V - 0.75, 0.75, Z + 7.05, Z + 7.45, { cap: false });
    if (how !== "far") { for (const u of [1.8, U - 1.8]) d.box("paint #2a2b2e", f, u - 0.7, u + 0.7, -2, -0.9, Z + 1.2, Z + 3.6); for (let i = 0; i < 9; i++) d.bulb("lamp #ffe9bd", [...f(1 + (i * (U - 2)) / 8, -0.2), Z + 6.95], 0.12); }
  }
  // The Ferris wheel, white with colored cabins.
  { const c = [449.6, 239.6, 15.6], g = frame(c[0], c[1], 8), r = 9.2, at = (a, q, v) => [...g(q * cos(a), v), c[2] + q * sin(a)], n = 18; for (const v of [-0.9, 0.9]) { for (const u of [-5.2, 5.2]) d.rod(WHITE, [...g(u, v * 2.6), 5.9], [...g(0, v * 1.5), c[2]], 0.4); for (let i = 0; i < n; i++) { const [a, b] = [(i / n) * 2 * PI, ((i + 1) / n) * 2 * PI]; d.rod(WHITE, at(a, r, v), at(b, r, v), far ? 0.4 : 0.22); d.rod("neon #ff6a9a", at(a, r + 0.22, v), at(b, r + 0.22, v), far ? 0.4 : 0.2); if (i % 2) d.rod("lamp #ffd98a", at(a, 0.8, v * 1.2), at(a, r - 0.3, v * 1.2), far ? 0.34 : 0.15); if (detail) d.rod(WHITE, at(a, r * 0.6, v), at(b, r * 0.6, v), 0.12); if (detail || i % 3 === 0) d.rod(WHITE, at(a, 0.4, v), at(a, r, v), 0.12); if (detail) for (const q of near ? [2, 3.6, 5.2, 6.8, 8.4] : [4, 8]) d.bulb(i % 2 ? "lamp #ffd98a" : "neon #ff6a9a", at(a, q, v * 1.15), near ? 0.18 : 0.26); } }
    d.pole(GOLD, [...g(0, -1.6), c[2]], [...g(0, 1.6), c[2]], 0.6, 0.6, near ? 14 : 6); for (let i = 0; i < n; i++) { const p = at((i / n) * 2 * PI, r, 0), f = frame(p[0], p[1], 8); if (detail) d.rod(WHITE, at((i / n) * 2 * PI, r, -0.9), at((i / n) * 2 * PI, r, 0.9), 0.14); d.box(seats[i % 5], f, -0.6, 0.6, -0.7, 0.7, p[2] - 1.9, p[2] - 1, { base: true }); if (detail) { d.box(seats[i % 5], f, -0.75, 0.75, -0.75, 0.75, p[2] - 0.35, p[2] - 0.2, { base: true }); d.rod(STEEL, [...f(0, 0), p[2] - 1], [...f(0, 0), p[2]], 0.08); } } }
  // The ground among the halls and rides is paved as far as the street.
  { const wide = far ? 16 : 4; for (let e = -24; e < 474; e += wide) { const f = min(474, e + wide), at = (x, q) => { const [n0, n1] = [northOf(FRONT, x) + depth(x) - 4.5, northOf(BACK, x)], n = n0 + (n1 - n0) * q; return [x, n, ground(x, n) + 0.2]; }, m = max(1, Math.ceil((northOf(BACK, e) - northOf(FRONT, e)) / wide)); for (let r = 0; r < m; r++) d.quad(PAVE, at(e, r / m), at(f, r / m), at(f, (r + 1) / m), at(e, (r + 1) / m)); } }
  // Smaller rides at the river end: a drop tower, spinning arms, bumper cars, small coasters and round rides on the lower ground.
  { const p = [437.2, 275]; for (const [x, y] of [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]) d.rod(RED, [p[0] + x, p[1] + y, 2.8], [p[0] + x, p[1] + y, 13], 0.16); if (detail) for (let z = 4; z < 13; z += 1.2) d.rod(GOLD, [p[0] - 0.6, p[1] - 0.6, z], [p[0] + 0.6, p[1] - 0.6, z + 1.2], 0.08); d.box(GOLD, frame(...p, 8), -1.1, 1.1, -1.1, 1.1, 12.8, 13.4, { base: true }); d.box(BLUE, frame(...p, 8), -1.8, 1.8, -1.3, -0.6, 6, 7.4, { base: true }); }
  for (const [e, n, r, z, a, b] of [[395, 236.4, 4.6, 5.9, RED, GOLD], [438, 237.4, 3.6, 5.9, PURPLE, WHITE], [380, 231.6, 4.8, 5.8, BLUE, WHITE], [324, 232.6, 3, 5.6, GOLD, WHITE], [448, 309, 3.8, 5.8, GREEN, WHITE], [462.6, 264, 3.4, 5.9, BLUE, GOLD], [441, 297, 3, 2.8, RED, WHITE], [463, 274, 3.2, 5.9, AQUA, WHITE], [436, 307, 2.6, 5.8, PINK, GOLD]]) { const s = far ? 6 : 14; d.turned("concrete #8b857d", [e, n], [[r, z - 0.6], [r, z + 0.3], [0, z + 0.3]], s); d.pole(b, [e, n, z], [e, n, z + 2.9], 0.4, 0.3, 8, false); tent([e, n], r * 0.55, z + 2.9, z + 4.2, a, b, 12, 0.3); if (detail) for (let i = 0; i < 8; i++) { const t = (i / 8) * 2 * PI, q = [e + r * 0.78 * cos(t), n + r * 0.78 * sin(t)]; d.rod(b, [e, n, z + 1], [...q, z + 1.1], 0.14); d.box(i % 2 ? a : b, frame(...q, (t * 180) / PI), -0.45, 0.45, -0.75, 0.75, z + 0.6, z + 1.35, { base: true }); } }
  if (detail) { const lap = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 2 * PI; return [415 + 10.5 * cos(a) * 0.95 + 2 * sin(a), 307 + 6 * sin(a) + 3 * cos(a), 7.2 + 1.1 * sin(a * 2 + 0.7)]; }), T = lines(lap, true); T.forEach((p, i) => { const q = T[(i + 1) % 30]; for (const s of [-0.4, 0.4]) d.rod(GREEN, p.at(s), q.at(s), 0.1); d.rod(GREEN, p.at(-0.4), p.at(0.4), 0.08); if (i % 3 === 0) d.rod(GOLD, p.at(0), [p.x, p.y, 5.6], 0.14); }); }
  return d;
}

const every = {
  undertow: ["undertow", { name: "Undertow", building: "w34301004", spot: [36, 196], replaces: ["w566025504", "w1347128729"], open: false, make: undertow, notes: "The track's line and heights are read from the USGS laser scan of 2020. Its supports are estimated. Shockwave beside it follows the scan and photos of 2023." }],
  carousel: ["looff-carousel", { name: "Looff Carousel", building: "w34300914", spot: [112, 211], replaces: ["w34300846"], make: carousel, notes: "The hall's outline and roofs are read from the USGS laser scan of 2020, and its colors from photos of 2023. The horses inside are simplified." }],
  castle: ["haunted-castle", { name: "Haunted Castle", building: "w34300874", spot: [173, 212], replaces: ["w678061070"], make: castle, notes: "Walls, towers and roofs are read from the USGS laser scan of 2020. The windows and the gate are simplified from photos." }],
  logger: ["loggers-revenge", { name: "Logger's Revenge", building: "w123977924", spot: [420, 300], replaces: ["w123977933"], open: true, make: logger, notes: "The trough's line and heights are read from the USGS laser scan of 2020. Its posts and boats are estimated." }],
  boardwalk: ["santa-cruz-beach-boardwalk", { name: "Santa Cruz Beach Boardwalk", building: "r7063039", spot: [220, 205], open: true, hollow: true, make: boardwalk, replaces: ["w50680102", "w566026152", "w678061078", "w34301087", "w69856348", "w118718408", "w34301062", "w123977935", "w123977936", "w123977938", "w123977939", "w123977940", "w123977941", "w123977942", "w123977944", "w123977946", "w566026887", "w566026888", "w566050637", "w566050638", "w678059417", "w678059418", "w678059421", "w678059422", "w678061066", "w678061067", "w678061071", "w678061072", "w678061073", "w678061074", "w678061075", "w678061076", "w678061077", "w123977937"], notes: "Where the stands, towers and rides are and how high they reach is read from the USGS laser scan of 2020, and their colors from photos of 2009 to 2023. The Ferris wheel is newer than the scan, and its size is estimated. Small rides are simplified." }],
};
for (const [key, [id, o]] of Object.entries(every)) if (!only.length || only.includes(key)) await put(id, { ...o, script: "santa-cruz-rides" });
// The walk stands higher than the sand and the ground behind it, so people need a floor to walk on.
if (!only.length || only.includes("boardwalk")) {
  const walk = [2.8, 6, 9, 12].map((most) => FRONT.map(([e, n]) => { const back = min(most, depth(e) - 1.5), p = [e - back * 0.13, n + back]; return [...p, paved(...p)]; }));
  // The lower paving behind it, among the halls and rides.
  const behind = Array.from({ length: 24 }, (_, i) => { const strips = [[]]; for (let e = -22; e <= 472; e += 8) { const n = northOf(FRONT, e) + depth(e) + 1 + i * 4.6; if (n < northOf(BACK, e) - 1) strips.at(-1).push([e, n, ground(e, n) + 0.2]); else strips.push([]); } return strips; }).flat();
  pave("walk", [...walk, ...behind]);
}
