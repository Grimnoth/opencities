// Three more landmarks of Ogden: the stepped brick tower of the Ogden/Weber Municipal Building, Ogden High School in cream brick, and the round Dee Events Center with its low dome.
// The Municipal Building is measured in the public domain USGS 3DEP laser scan of 2018. The scan stops before the other two, so they stand on OpenStreetMap's outlines, and their heights are estimated from photos.
// Windows, crowns, doors and colors follow photos on Wikimedia Commons, listed in places/us/ogden/SOURCES.md. Sides that no photo shows repeat the ones that do.
//   node site/scripts/art/ogden-landmarks.mjs OUT.glb municipal|school|arena
import { ShapeUtils, Vector2 } from "three";
import { gon, kit } from "./temple-kit.mjs";
import { strokes } from "./deco-letters.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const SPOTS = { municipal: [41.21959, -111.97119], school: [41.21302, -111.9474], arena: [41.18236, -111.94501] }, [out, what] = process.argv.slice(2), { abs, cos, max, PI, round, sin } = Math, TAU = 2 * PI;
if (!SPOTS[what]) throw new Error("Say where to save it and which one: node site/scripts/art/ogden-landmarks.mjs OUT.glb municipal|school|arena");
const land = grounds("us/ogden", SPOTS[what]), k = kit(), bar0 = k.bar; k.bar = (m, a, b, w, h = w) => bar0(m, a, b, -w, h);
const level = (spots) => { const all = spots.map((p) => land.ground(...p)).sort((a, b) => a - b); return all[all.length >> 1]; };
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
function sheet(m, ring, z) { for (const t of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [])) { const [a, b, c] = t.map((i) => ring[i]), up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; k.tri(m, ...(up ? [a, b, c] : [a, c, b]).map((p) => [...p, z])); } }

/** A brick block with a coping of glazed stone and small crowns along it. `draw(w, face, middle)` puts windows on a side, and gives false for one that nobody sees. */
function mass({ brick, trim, roof, up, low }, ring, from, top, { draw = () => {}, crowns = 0, deck = 0.8, coping = 0.35 } = {}) {
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], n = [b[1] - a[1], a[0] - b[0]], f = abs(n[0]) > abs(n[1]) ? (n[0] > 0 ? "E" : "W") : n[1] > 0 ? "N" : "S", w = k.wall(brick, a, b, from === null ? low : up + from, up + top - coping); if (draw(w, f, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) === false) return; w.done();
    if (crowns && w.long > 2) { const c = max(1, round(w.long / crowns)); for (let j = 0; j <= c; j++) { const u = Math.min(w.long - 0.25, max(0.25, (w.long * j) / c)); w.block(brick, u - 0.2, u + 0.2, up + max(from ?? 0, top - 12), up + top - 0.5, 0.14); w.block(trim, u - 0.32, u + 0.32, up + top - 0.6, up + top + 0.15, 0.2, { back: -0.35 }); w.block(trim, u - 0.17, u + 0.17, up + top + 0.15, up + top + 0.45, 0.1, { back: -0.25 }); } } });
  const r = (v) => k.inset(ring, v); k.skin(trim, [[r(-0.05), up + top - coping], [r(-0.05), up + top], [r(0.4), up + top], [r(0.4), up + top - deck]], { cap: false }); sheet(roof, r(0.38), up + top - deck);
}
/** Rows of windows: `at` is a list of spots along the wall, `rows` of [sill, head] heights over the ground. */
const rows = (s, w, at, list, wide, o = {}) => { for (const u of at) for (const [z0, z1] of list) if (u - wide / 2 > 0.2 && u + wide / 2 < w.long - 0.2) w.window(u, s.up + z0, s.up + z1, wide, { deep: 0.25, glass: "lamp #3b474d", frame: "paint #d9d6cc", bars: 2, rows: 1, bar: 0.07, sill: 0.08, jamb: s.brick, ...o }); };
const spread = (long, n, edge = 0) => Array.from({ length: n }, (_, i) => edge + ((long - 2 * edge) * (i + 0.5)) / n);

if (what === "municipal") {
  const up = level([[16, 0], [0, 28], [-15, 0], [0, -28]]), s = { brick: "brick #a96f4b", trim: "stone #dfcba4", roof: "dull #a39f98", up, low: up - 3 }, floors = [19.4, 22.55, 25.7, 28.85, 32].map((z) => [z, z + 1.85]);
  mass(s, [[-11, -25.4], [12.6, -25.4], [12.6, 23.6], [-11, 23.6], [-11, 6.6], [-13.2, 6.6], [-13.2, -8.4], [-11, -8.4]], null, 13.8, { draw(w, f) { const n = max(1, round(w.long / 2.3)), at = spread(w.long, n, 0.8).filter((u) => f !== "E" || abs(u - 24.2) > 8.4); if (w.long > 3) { rows(s, w, at, [[9, 11.4], [4.6, 7.3]], 1.3); rows(s, w, at, [[1, 2.5]], 1.3, { rows: 0 }); w.course(s.trim, 0, w.long, [[0, up + 3.6], [0.12, up + 3.64], [0.12, up + 4], [0, up + 4.05]]); } } });
  mass(s, box(-8.3, -26.2, 10, 24.4), 13, 18.3, { draw: (w) => { for (let u = 1.5; u < w.long; u += 1.7) w.block(s.brick, u - 0.09, u + 0.09, up + 13.6, up + 17.7, 0.1); } });
  mass(s, box(-8.3, -17.6, 9.8, 15.8), 17, 35.5, { crowns: 1.9, draw(w, f) { if (f === "E" || f === "W") rows(s, w, [1.5, 3.4, 5.3, 7.2, w.long - 1.5, w.long - 3.4, w.long - 5.3, w.long - 7.2], floors, 1.05); else rows(s, w, spread(w.long, 7, 1), floors, 1.05); } });
  const T = [[-9.5, -7.4], [-8.7, -8.3], [9.9, -8.3], [10.7, -7.4], [10.7, 5.6], [9.9, 6.5], [-8.7, 6.5], [-9.5, 5.6]];
  mass(s, T, 13, 38.6, { draw(w) { if (w.long < 3) return; rows(s, w, w.long > 15 ? spread(w.long, 7, 1.6) : spread(w.long, 5, 2.2), [16.3, ...floors.map((q) => q[0]), 35.2].map((z) => [z, z + 1.9]), 1.1); } });
  mass(s, k.inset(T, 0.45), 38, 46.9, { crowns: 1.75, draw(w) { if (w.long < 3) return; const at = w.long > 15 ? spread(w.long, 7, 1.6) : spread(w.long, 5, 2); for (const u of at) for (const e of [-0.32, 0.32]) w.window(u + e, up + 39.6, up + 43.8, 0.42, { deep: 0.3, glass: "lamp #59605f", frame: s.trim, bars: 1, rows: 8, bar: 0.05 }); w.course(s.trim, 0, w.long, [[0, up + 44.5], [0.1, up + 44.55], [0.1, up + 44.8], [0, up + 44.85]]); } });
  k.box("metal #b9bcbc", 0.6, -1, 11, 6.4, up + 45.9, up + 47.6);
  { // The great door on the east side, up a flight of granite steps.
    const X = 14.3, w = k.wall(s.brick, [X, -7.4], [X, 5.6], s.low, up + 13.9), u = 6.5; w.window(u, up + 3.4, up + 12.2, 6.4, { deep: 1.1, steps: 4, glass: "lamp #38434a", frame: s.trim, jamb: s.trim, bars: 1, bar: 0.1 }); w.done(); for (let i = 0; i <= 9; i++) k.bar(i % 3 ? "metal #c6c9c6" : "metal #4a4f50", w.p(u - 2.45 + i * 0.545, up + 3.4, -1.02), w.p(u - 2.45 + i * 0.545, up + 12.1, -1.02), i % 3 ? 0.07 : 0.16, 0.08); for (let j = 0; j < 13; j++) k.bar("metal #c6c9c6", w.p(u - 2.45, up + 5.9 + j * 0.5, -1), w.p(u + 2.45, up + 5.9 + j * 0.5, -1), j % 4 ? 0.05 : 0.14, 0.06);
    w.block(s.trim, u - 3.9, u + 3.9, up + 12.3, up + 14.6, 0.12, { back: -1.6 }); w.block(s.trim, 0, w.long, up + 13.8, up + 14.1, 0.14, { back: -1.6 }); strokes(k, "metal #8d7750", "MUNICIPAL BUILDING", 0.48, (v, z) => w.p(u + v, up + 13.05 + z, 0.17), { deep: 0.03, gap: 0.22 }); for (const e of [-1, 1]) { w.block("metal #d9dcda", u + e * 4.9 - 0.14, u + e * 4.9 + 0.14, up + 6, up + 11, 0.24); w.block("lamp #f3ead2", u + e * 4.9 - 0.24, u + e * 4.9 + 0.24, up + 5.4, up + 6.6, 0.32); const a = [X, e < 0 ? -7.4 : 5.6], b = [12.4, a[1]]; k.wall(s.brick, ...(e < 0 ? [b, a] : [a, b]), s.low, up + 13.9).done(); } k.quad(s.roof, [12.4, -7.4, up + 13.9], [X, -7.4, up + 13.9], [X, 5.6, up + 13.9], [12.4, 5.6, up + 13.9]);
    const n = 15, lowest = land.ground(22, -1) + 0.1; for (let i = 0; i < n; i++) k.prism("stone #a9a9a6", box(X - 0.3, -4.6, X + 0.5 + (n - i) * 0.4, 2.8), s.low, lowest + ((up + 3.4 - lowest) * (i + 1)) / n); for (const y of [-5.5, 3.7]) k.prism("stone #b9b9b5", box(X - 0.3, y - 0.9, X + 3.4, y + 0.9), s.low, up + 3.5); for (const y of [-4.4, -0.9, 2.6]) k.bar("metal #3b4042", [X + 0.6, y, up + 4.3], [X + 6.2, y, lowest + 1], 0.07);
  }
}

if (what === "school") {
  const up = level([[-20, 40], [-14, 10], [-14, 60], [20, 0]]), s = { brick: "brick #dcc59b", trim: "stone #ecdcb8", roof: "dull #b7b2a6", up, low: up - 4 }, list = [[0.4, 1.9], [3.6, 6], [7.4, 9.8], [11.2, 13.4]];
  const wing = (w) => { if (w.long < 4) return; const n = max(1, round(w.long / 5.2)); for (const c of spread(w.long, n, 0.8)) rows(s, w, [c - 1.25, c + 1.25], list, 1.75, { bars: 2, rows: 3, bar: 0.055 }); };
  mass(s, [[-5.6, -74], [11, -74], [15.4, -56], [15.4, 52.4], [16, 75], [-6.6, 75], [-6.6, 51.6], [-5.6, 31], [-5.6, -20]], null, 14.8, { crowns: 2.6, draw: wing }); // the long main wing
  mass(s, box(15, -56.4, 51.8, -25.4), null, 13, { crowns: 3, draw: (w, f) => (f === "W" ? false : wing(w)) }); mass(s, box(15, 23.6, 41.8, 52.2), null, 13, { crowns: 3, draw: (w, f) => (f === "W" ? false : wing(w)) }); mass(s, box(-54, -60, -5, -19.4), null, 12.6, { crowns: 3, draw: (w, f) => (f === "E" ? false : wing(w)) }); mass(s, box(-45, -74.2, -5, -59.6), null, 9, { draw: (w, f) => (f === "N" || f === "E" ? false : undefined) });
  // The middle, with three tall windows in stepped brick, over the porch with three doors.
  mass(s, [[-8.4, 31.2], [6, 31.2], [6, 51.4], [-8.4, 51.4]], null, 19.4, { crowns: 1.9, draw(w, f) { if (f === "W") rows(s, w, [1.5, w.long - 1.5], [[2.6, 4.6], [7.6, 9.8], [12.6, 15.6]], 1.1, { rows: 3 }); } });
  mass(s, [[-10, 34], [2, 34], [2, 48.6], [-10, 48.6]], null, 23.2, { crowns: 1.45, draw(w, f) { if (f !== "W") return; for (const u of [3.9, 7.3, 10.7]) { w.window(u, up + 7.4, up + 17.6, 1.5, { arch: "pointed", deep: 0.7, steps: 3, glass: "lamp #3d4c52", frame: "metal #aab2b0", bars: 3, rows: 14, bar: 0.05, jamb: s.trim }); } for (const u of [2.2, 5.6, 9, 12.4]) { w.block(s.brick, u - 0.34, u + 0.34, up + 6.6, up + 22, 0.3); w.block(s.trim, u - 0.3, u + 0.3, up + 21.8, up + 23.7, 0.36, { back: -0.3 }); } } });
  mass(s, [[-12.6, 34.6], [-9.4, 34.6], [-9.4, 48], [-12.6, 48]], null, 6.9, { crowns: 2.2, draw(w, f) { if (f === "W") for (const u of [2.9, 6.7, 10.5]) w.window(u, up + 1.5, up + 4.6, 2, { arch: "pointed", deep: 0.9, steps: 3, glass: "glass #34423f", frame: "paint #e6dcc2", bars: 3, rows: 3, bar: 0.07, jamb: s.trim }); else if (f === "E") return false; } });
  const foot = land.ground(-19, 41.3) + 0.1; for (let i = 0; i < 9; i++) k.prism("stone #c9c1ae", box(-12.9 - (9 - i) * 0.42, 35.4, -12.4, 47.2), s.low, foot + ((up + 1.5 - foot) * (i + 1)) / 9); for (const y of [34.4, 48.2]) k.prism(s.trim, box(-16.4, y - 0.7, -12.4, y + 0.7), s.low, up + 1.9);
}

if (what === "arena") {
  const up = level([[50, 0], [0, 50], [-50, 0], [0, -50], [36, 36], [-36, 36]]), n = 72, c = (r, z) => [gon(0, 0, r, n), up + z], low = up - 6, COPPER = "metal #5a3a36", LIGHT = "metal #6b4a45", CON = "concrete #c3b8a4";
  k.skin(CON, [[gon(0, 0, 45.5, n), low], c(45.5, 2.4), c(44.6, 2.4)], { cap: false }); k.skin("lamp #6f8f8c", [c(43.6, 2.3), c(43.6, 6.4)], { cap: false }); for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; k.bar(CON, [44.4 * cos(a), 44.4 * sin(a), up + 2.2], [44.4 * cos(a), 44.4 * sin(a), up + 6.8], 0.8); }
  // The broad copper band leans out over the glass, with ribs all around.
  k.skin("metal #4a302d", [c(43.4, 6.3), c(50.2, 8)], { cap: false }); k.skin(COPPER, [c(50.2, 8), c(51, 8.6), c(51, 13.6), c(50.4, 14.6)], { cap: false }); k.skin(LIGHT, [c(50.4, 14.6), c(41.6, 17.8)], { cap: false });
  for (let i = 0; i < 180; i++) { const a = (i / 180) * TAU, p = (r, z) => [r * cos(a), r * sin(a), up + z]; k.bar("metal #4a302d", p(51.05, 8.5), p(51.05, 13.7), 0.32, 0.14); k.bar("metal #7a5751", p(50.4, 14.65), p(41.7, 17.85), 0.2, 0.12); }
  // The low dome, in diamonds of two grays.
  const R = 41.6, H = 8.4, S = (R * R + H * H) / (2 * H), z = (r) => 17.8 - (S - H) + Math.sqrt(S * S - r * r), rings = 9, m = 24; for (let j = 0; j < rings; j++) for (let i = 0; i < m; i++) { const r = (q) => R * (1 - q / rings), p = (q, t) => { const a = (t / m) * TAU, v = max(0, r(q)); return [v * cos(a), v * sin(a), up + z(v)]; }, o = j / 2; const [a, b, d, e] = [p(j, i + o), p(j, i + 1 + o), p(j + 1, i + 1.5 + o), p(j + 1, i + 0.5 + o)]; k.tri((i + j) % 2 ? "metal #8c8986" : "metal #9b9895", a, b, e); k.tri((i + j) % 2 ? "metal #a5a29e" : "metal #93908c", b, d, e); k.bar("metal #6f6865", a, e, 0.14, 0.08); k.bar("metal #6f6865", b, e, 0.14, 0.08); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.bar("metal #c7c2ba", [6 * cos(a), 6 * sin(a), up + 26], [6 * cos(a), 6 * sin(a), up + 27], 0.12); }
  // Two entrances, west and east, with white doors under a sloping roof.
  for (const s of [-1, 1]) { const w = k.wall("concrete #a5574d", ...(s < 0 ? [[-52.5, 11], [-52.5, -11]] : [[52.5, -11], [52.5, 11]]), low, up + 4.6); for (let i = 0; i < 9; i++) w.window(1.9 + i * 2.28, up + 0.1, up + 2.9, 2, { deep: 0.3, glass: "lamp #46514f", frame: "paint #eceae4", bars: 3, rows: 1, bar: 0.1 }); w.done(); for (const e of [-1, 1]) { const a = [52.5 * s, 11 * e], b = [44 * s, 11 * e]; k.wall(CON, ...(s * e > 0 ? [a, b] : [b, a]), low, up + 4.6).done(); } const q = [[52.9 * s, -11.3, up + 4.5], [52.9 * s, 11.3, up + 4.5], [44 * s, 11.3, up + 6.6], [44 * s, -11.3, up + 6.6]]; k.quad("metal #70352f", ...(s > 0 ? q : q.reverse())); }
}
k.save(out);
