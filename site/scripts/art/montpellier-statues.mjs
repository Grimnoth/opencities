// Draws Montpellier's old statues, fountains and small monuments, which the city's 3D model leaves out, and puts them on the map.
//   node site/scripts/art/montpellier-statues.mjs [name ...]
// Positions come from OpenStreetMap. Heights come from IGN's laser scan where it shows them, and otherwise from photos.
// Only works whose makers died more than 70 years ago are here: France allows no commercial pictures of newer ones.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { masonry } from "./masonry.mjs";
import { cross, plus, shape, sub, unit } from "./tools.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../.."), PLACE = join(ROOT, "places/fr/montpellier"), OUT = join(ROOT, ".cache/bat3d/glb");
const { PI, cos, sin, max, hypot, atan2 } = Math;
const STONE = "ashlar #d8ccb0", PALE = "stone #ddd5c3", ROCK = "stone #a39c89", BRONZE = "copper #45453d", WATER = "glass #5b7476", IRON = "metal #2f3b45", GOLD = "gold #c9a24a", GREEN = "stone #5f7048";
const photo = (n) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(n.replaceAll(" ", "_"))}`;

// Bodies are drawn facing east in meters of a living one, as [forward, up, left], and then turned, scaled and set down.
const swap = ([f, h, l]) => [f, h, -l];
/** A rounded limb through some points, each [forward, up, left, radius]. */
function limb(s, m, points, n = 8) {
  const p = points.map((q) => swap(q)), r = points.map((q) => q[3]);
  s.skin(m, p.map((c, i) => {
    const d = unit(sub(p[Math.min(i + 1, p.length - 1)], p[max(i - 1, 0)])), a = unit(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), b = cross(d, a);
    return Array.from({ length: n }, (_, k) => plus(plus(c, a, r[i] * cos((k / n) * 2 * PI)), b, r[i] * sin((k / n) * 2 * PI)));
  }), { base: true });
}
/** A rounded lump. */
const lump = (s, m, at, [a, b, c], sides = 10, rows = 6) => {
  const [x, y, z] = swap(at);
  s.skin(m, Array.from({ length: rows + 1 }, (_, j) => { const t = -PI / 2 + (j / rows) * PI, r = max(cos(t), 0.02); return Array.from({ length: sides }, (_, i) => { const q = (i / sides) * 2 * PI; return [x + a * r * cos(q), y + b * sin(t), z - c * r * sin(q)]; }); }));
};
/** Puts a body on the monument: `turn` counterclockwise from east, `lean` how far it rears up. */
function set(s, draw, [e, n, y], turn = 0, scale = 1, lean = 0) {
  const t = shape(), a = (lean * PI) / 180;
  draw(t);
  for (const p of t.sets.values()) for (let i = 0; i < p.length; i += 3) [p[i], p[i + 1]] = [p[i] * cos(a) - p[i + 1] * sin(a), p[i] * sin(a) + p[i + 1] * cos(a)];
  t.turn(turn);
  for (const [m, p] of t.sets) for (let i = 0; i < p.length; i += 9) s.tri(m, ...[0, 3, 6].map((j) => [e + p[i + j] * scale, y + p[i + j + 1] * scale, p[i + j + 2] * scale - n]));
}

const horse = (m, { raised = 1, horn = false } = {}) => (s) => {
  limb(s, m, [[-1, 1.3, 0, 0.12], [-0.75, 1.32, 0, 0.36], [-0.2, 1.22, 0, 0.36], [0.35, 1.25, 0, 0.37], [0.7, 1.4, 0, 0.34], [0.92, 1.5, 0, 0.14]], 12);
  limb(s, m, [[0.6, 1.4, 0, 0.3], [0.88, 1.8, 0, 0.22], [1.05, 2.15, 0, 0.15], [1.02, 2.3, 0, 0.1]]);
  limb(s, m, [[1, 2.25, 0, 0.13], [1.2, 2.15, 0, 0.13], [1.45, 1.9, 0, 0.08], [1.52, 1.82, 0, 0.06]]);
  for (const l of [-0.07, 0.07]) limb(s, m, [[1, 2.32, l, 0.05], [1.02, 2.47, l, 0.01]], 5);
  for (const [f, h] of [[0.55, 1.75], [0.72, 1.98], [0.88, 2.2]]) lump(s, m, [f, h, 0], [0.15, 0.2, 0.09], 8, 4);
  if (horn) limb(s, m, [[1.12, 2.3, 0, 0.05], [1.42, 2.75, 0, 0.01]], 6);
  for (const [l, up] of [[0.2, false], [-0.2, raised > 0]]) limb(s, m, up || raised > 1 ? [[0.65, 1.2, l, 0.17], [1.02, 1.12, l, 0.09], [1.12, 1.02, l, 0.07], [1, 0.68, l, 0.055], [1.04, 0.6, l, 0.08]] : [[0.65, 1.2, l, 0.17], [0.66, 0.72, l, 0.09], [0.66, 0.6, l, 0.075], [0.65, 0.12, l, 0.055], [0.7, 0, l, 0.1]]);
  for (const [l, b] of [[0.2, -0.1], [-0.2, 0.08]]) limb(s, m, [[-0.72, 1.25, l, 0.22], [-0.68 + b, 0.85, l, 0.13], [-0.85 + b, 0.6, l, 0.075], [-0.8 + b, 0.12, l, 0.055], [-0.74 + b, 0, l, 0.1]]);
  limb(s, m, [[-0.98, 1.42, 0, 0.07], [-1.2, 1.25, 0, 0.12], [-1.28, 0.8, 0, 0.12], [-1.24, 0.35, 0, 0.03]]);
};
/** The king in Roman dress, on a horse with one foot raised, pointing with a staff. */
const king = (m) => (s) => {
  horse(m)(s);
  limb(s, m, [[-0.08, 1.5, 0, 0.26], [-0.1, 1.85, 0, 0.2], [-0.08, 2.15, 0, 0.26], [-0.06, 2.32, 0, 0.09]], 10);
  lump(s, m, [-0.03, 2.5, 0], [0.13, 0.17, 0.12]); lump(s, m, [-0.12, 2.5, 0], [0.14, 0.2, 0.17], 8, 5);
  for (const l of [-1, 1]) limb(s, m, [[0, 1.6, l * 0.22, 0.16], [0.32, 1.32, l * 0.4, 0.12], [0.22, 0.9, l * 0.42, 0.08], [0.2, 0.78, l * 0.42, 0.06], [0.42, 0.74, l * 0.42, 0.05]]);
  limb(s, m, [[-0.2, 2.2, 0, 0.2], [-0.42, 1.8, 0, 0.27], [-0.55, 1.4, 0.05, 0.3], [-0.6, 1.3, 0.05, 0.1]], 10);
  limb(s, m, [[-0.06, 2.18, -0.25, 0.11], [0.1, 2.4, -0.5, 0.08], [0.2, 2.75, -0.55, 0.055], [0.22, 2.83, -0.55, 0.05]]); limb(s, m, [[0.12, 2.75, -0.55, 0.03], [0.4, 3.18, -0.56, 0.03]], 5);
  limb(s, m, [[-0.06, 2.15, 0.25, 0.11], [0.05, 1.85, 0.4, 0.08], [0.4, 1.75, 0.2, 0.055]]);
};
/** Someone standing. `arms` lists [forward, up, left] for each hand. */
const person = (m, arms = [[0.2, 1, -0.35], [0.2, 1, 0.35]]) => (s) => {
  limb(s, m, [[0, 0.8, 0, 0.17], [0, 0.98, 0, 0.18], [0.02, 1.15, 0, 0.13], [0, 1.38, 0, 0.18], [0, 1.48, 0, 0.07], [0, 1.55, 0, 0.055]], 10);
  lump(s, m, [0.02, 1.68, 0], [0.11, 0.14, 0.1]); lump(s, m, [-0.07, 1.72, 0], [0.09, 0.1, 0.1], 8, 4);
  for (const l of [-1, 1]) limb(s, m, [[0, 0.9, l * 0.09, 0.11], [0.04, 0.5, l * 0.1, 0.075], [0, 0.08, l * 0.1, 0.045], [0.1, 0.03, l * 0.1, 0.045]]);
  arms.forEach(([f, h, l], i) => { const e = i ? 1 : -1; limb(s, m, [[0, 1.4, e * 0.17, 0.06], [f / 2 + 0.03, (1.35 + h) / 2, (e * 0.3 + l) / 2 + e * 0.05, 0.05], [f, h, l, 0.035]]); });
};
/** A walking lion with a child on its back. */
const lion = (m) => (s) => {
  limb(s, m, [[-0.95, 0.95, 0, 0.1], [-0.75, 0.95, 0, 0.29], [-0.2, 0.9, 0, 0.26], [0.35, 1, 0, 0.33], [0.65, 1.1, 0, 0.2]], 12);
  lump(s, m, [0.62, 1.25, 0], [0.42, 0.52, 0.42], 12, 7); lump(s, m, [0.95, 1.45, 0], [0.25, 0.25, 0.2]); lump(s, m, [1.14, 1.36, 0], [0.14, 0.12, 0.12], 8, 5);
  limb(s, m, [[0.45, 0.9, 0.2, 0.17], [0.5, 0.45, 0.22, 0.11], [0.48, 0.08, 0.22, 0.09], [0.66, 0.05, 0.22, 0.09]]); limb(s, m, [[0.5, 0.95, -0.2, 0.17], [0.9, 0.8, -0.22, 0.1], [1.02, 0.55, -0.22, 0.09], [1.16, 0.5, -0.22, 0.08]]); lump(s, m, [1.05, 0.22, -0.2], [0.3, 0.3, 0.25], 8, 4);
  for (const [l, b] of [[0.2, -0.12], [-0.2, 0.15]]) limb(s, m, [[-0.72, 0.9, l, 0.22], [-0.6 + b, 0.55, l, 0.13], [-0.82 + b, 0.3, l, 0.075], [-0.76 + b, 0.06, l, 0.07], [-0.6 + b, 0.05, l, 0.08]]);
  limb(s, m, [[-0.95, 1.05, 0, 0.05], [-1.3, 0.9, 0, 0.045], [-1.42, 0.5, 0, 0.045], [-1.2, 0.14, 0, 0.09]]);
  set(s, (t) => { person(m, [[0.35, 1.3, -0.3], [0.45, 1.5, 0.3]])(t); }, [-0.12, 0, 0.72], 0, 0.72);
  for (const l of [-1, 1]) limb(s, m, [[-0.2, 1.65, l * 0.08, 0.03], [-0.42, 1.85, l * 0.3, 0.09], [-0.5, 1.8, l * 0.42, 0.01]], 6);
};

const kx = (lat) => 111320 * cos((lat * PI) / 180);
/** Meters east and north of a spot. */
const from = ([a, b]) => ([lat, lon]) => [(lon - b) * kx(a), (lat - a) * 111320];
/** A rounded heap of rock: `shape` lists [radius, height]. The bumps are always the same. */
const heap = (s, m, steps, n = 14) => s.skin(m, steps.map(([r, y], j) => Array.from({ length: n }, (_, i) => { const q = (i / n) * 2 * PI, w = r * (1 + 0.16 * sin(i * 2.7 + j * 1.9) + 0.07 * cos(i * 5.1 - j)); return [w * cos(q), y, -w * sin(q)]; })));
/** An iron fence with gilded tips, from (u0) to (u1) on a side. */
const railing = (k, f, u0, u1, y0, y1, step, m = IRON) => { const n = Math.round((u1 - u0) / step); for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; k.s.bar(m, f.at(u, y0), f.at(u, y1), 0.035); k.s.bar(GOLD, f.at(u, y1), f.at(u, y1 + 0.16), 0.04); } for (const y of [y0 + 0.15, y1 - 0.25]) k.s.bar(m, f.at(u0, y), f.at(u1, y), 0.06, 0.05); };
/** A straight side through the origin that looks along `out`, counterclockwise from east. */
const face = (out) => { const a = (out * PI) / 180, o = [cos(a), sin(a)], t = [-o[1], o[0]]; return { at: (u, y, d = 0) => [t[0] * u + o[0] * d, y, -(t[1] * u + o[1] * d)] }; };

const DRAW = {
  louis: { name: "Statue équestre de Louis XIV", building: "n83286505", at: [43.61125, 3.87077], see: "Montpellier-Peyrou-Statue équestre de Louis XIV-2012 07 02.jpg", height: "The height and the size of the base were measured in IGN's laser scan.", draw(k) {
    const layer = (m, a, b, y0, y1) => k.s.box(m, 0, 0, a, b, y0, y1);
    layer(STONE, 8, 5.4, -0.6, 0.3); layer(STONE, 7.2, 4.6, 0.3, 0.6); layer(STONE, 6.4, 3.8, 0.6, 0.9);
    layer(PALE, 5.4, 2.9, 0.9, 1.9); layer(PALE, 5.1, 2.6, 1.9, 2.1); layer(PALE, 4.7, 2.2, 2.1, 5.2); layer(PALE, 5, 2.5, 5.2, 5.4); layer(PALE, 5.5, 3, 5.4, 5.7); layer(PALE, 5, 2.5, 5.7, 5.85);
    k.s.box(BRONZE, 0, 0, 4.2, 1.5, 5.85, 5.95);
    set(k.s, king(BRONZE), [-0.1, 0, 5.95], 0, 1.55);
    k.turn(-6);
  } },
  graces: { name: "Fontaine des Trois Grâces", building: "n4324886075", at: [43.608467, 3.8795], see: "Fontaine Trois Grâces - Montpellier (FR34) - 2021-07-12 - 1.jpg", height: "The laser scan leaves the fountain out, so its height of about 6 m is estimated from photos.", draw(k) {
    const eight = (r, y) => Array.from({ length: 8 }, (_, i) => { const q = ((i + 0.5) / 8) * 2 * PI; return [r * cos(q), y, -r * sin(q)]; });
    k.s.skin(STONE, [eight(4.8, -0.4), eight(4.8, 0.17), eight(4.45, 0.17), eight(4.45, 0.34), eight(4.1, 0.34), eight(4.1, 0.5), eight(3.8, 0.5), eight(3.8, 0.38)], { cap: false }); k.s.skin(WATER, [eight(3.85, 0.36), eight(3.84, 0.42)]);
    k.turned(PALE, 0, 0, [[2.3, 0.3], [2.35, 0.55], [2.1, 0.7], [2.1, 1.05], [2.4, 1.2], [2.4, 1.35], [2.15, 1.35], [2.15, 1.2]], 28); k.turned(WATER, 0, 0, [[2.2, 1.2], [2.18, 1.26]], 24);
    heap(k.s, ROCK, [[1.75, 1.1], [1.75, 1.6], [1.5, 2.3], [1.15, 3], [0.8, 3.5], [0.6, 3.7]]);
    for (const [q, h, r] of [[0.5, 2.2, 1.35], [2.4, 1.9, 1.5], [4.4, 2.5, 1.15]]) lump(k.s, GREEN, [r * cos(q), h, r * sin(q)], [0.5, 0.6, 0.5], 9, 5);
    for (const q of [80, 200, 320]) set(k.s, person(PALE, [[0.4, 1.1, -0.3], [0.5, 1.25, 0.2]]), [1.2 * cos((q * PI) / 180), 1.2 * sin((q * PI) / 180), 2], q, 0.65, 12);
    k.turned(PALE, 0, 0, [[0.72, 3.6], [0.72, 3.8], [0.6, 3.85], [0.6, 4.05]], 16);
    // Three women back to back, with their arms around each other.
    for (const q of [90, 210, 330]) set(k.s, person(PALE, [[-0.2, 1.75, -0.35], [-0.35, 1.3, 0.35]]), [0.28 * cos((q * PI) / 180), 0.28 * sin((q * PI) / 180), 4.05], q, 1.15);
  } },
  licornes: { name: "Fontaine des Licornes", building: "w435438119", at: [43.6120575, 3.8747864], see: "Montpellier-Fontaine des Licornes V-20120606.jpg", height: "Its height of about 5 m is estimated from photos.", draw(k) {
    k.s.box(STONE, 0, 0, 3.2, 3.2, -0.5, 0.35); k.s.box(PALE, 0, 0, 2.3, 2, 0.35, 0.6); k.s.box(PALE, 0, 0, 2, 1.7, 0.6, 2.2); k.s.box(PALE, 0, 0, 2.25, 1.95, 2.2, 2.45);
    heap(k.s, PALE, [[0.95, 2.4], [0.9, 2.7], [0.55, 3.15], [0.2, 3.3]], 10);
    set(k.s, horse(PALE, { raised: 2, horn: true }), [-0.25, -0.3, 2.65], 0, 0.8, 12); set(k.s, horse(PALE, { raised: 2, horn: true }), [0.1, 0.3, 2.75], 180, 0.85, 42);
    set(k.s, person(PALE, [[0.3, 1.5, -0.3], [0.4, 1.2, 0.3]]), [0.1, 0, 3.2], 200, 0.7);
  } },
  memorial: { name: "Monument aux morts", building: "w1582031497", at: [43.61025, 3.8828], see: "Monument aux morts de Montpellier.jpg", height: "Its plan is from OpenStreetMap, and its height of about 6 m from IGN's laser scan.", draw(k, at) {
    // The best circle through the outer edge on the map, and from where to where it runs.
    const to = from(at), edge = [[43.6103013, 3.8826932], [43.6103208, 3.8827217], [43.6103292, 3.8827479], [43.6103303, 3.8827972], [43.6103236, 3.8828287], [43.6103046, 3.8828588], [43.6102544, 3.8828942], [43.610236, 3.8828988], [43.610212, 3.8828958], [43.6101942, 3.8828842], [43.6101764, 3.8828657]].map(to);
    let c = [-4, -4], r = 8;
    for (let i = 0; i < 4000; i++) { const d = edge.map((p) => hypot(p[0] - c[0], p[1] - c[1])); r = d.reduce((a, b) => a + b) / d.length; for (const j of [0, 1]) c[j] += edge.reduce((t, p, q) => t + ((d[q] - r) * (p[j] - c[j])) / d[q], 0) / d.length; }
    const angle = (p) => atan2(p[1] - c[1], p[0] - c[0]), a1 = angle(edge[0]), a0 = angle(edge.at(-1)), N = 30, inner = r - 1.35;
    console.log("memorial: radius", r.toFixed(2), "from", ((a0 * 180) / PI).toFixed(0), "to", ((a1 * 180) / PI).toFixed(0), "degrees, off by", Math.max(...edge.map((p) => Math.abs(hypot(p[0] - c[0], p[1] - c[1]) - r))).toFixed(2), "m");
    const spot = (q, a, y) => [c[0] + q * cos(a), y, -(c[1] + q * sin(a))];
    /** A curved wall between two radii. */
    const band = (m, r0, r1, y0, y1, b0 = a0, b1 = a1, n = N) => { for (let i = 0; i < n; i++) { const a = b0 + ((b1 - b0) * i) / n, b = b0 + ((b1 - b0) * (i + 1)) / n; k.s.quad(m, spot(r1, a, y0), spot(r1, b, y0), spot(r1, b, y1), spot(r1, a, y1)); k.s.quad(m, spot(r0, b, y0), spot(r0, a, y0), spot(r0, a, y1), spot(r0, b, y1)); k.s.quad(m, spot(r1, a, y1), spot(r1, b, y1), spot(r0, b, y1), spot(r0, a, y1)); k.s.quad(m, spot(r0, a, y0), spot(r0, b, y0), spot(r1, b, y0), spot(r1, a, y0)); } for (const [e, w] of [[b0, 1], [b1, -1]]) { const q = [spot(r0, e, y0), spot(r1, e, y0), spot(r1, e, y1), spot(r0, e, y1)]; k.s.quad(m, ...(w > 0 ? q : q.reverse())); } };
    for (let i = 0; i < 4; i++) band(STONE, 0.05, inner + 0.6 - i * 0.55, i ? 0.17 * i : -0.6, 0.17 * (i + 1), a0 - 0.02, a1 + 0.02);
    band(STONE, inner, r, -0.6, 2.3); band(PALE, inner - 0.08, r + 0.08, 2.3, 2.48); band(PALE, inner + 0.1, r - 0.1, 4.75, 5.35); band(PALE, inner - 0.1, r + 0.1, 5.35, 5.6); band(PALE, inner + 0.15, r - 0.15, 5.6, 5.8);
    const pier = 1.15 / r, n = 11, mid = (inner + r) / 2;
    for (let i = 0; i < n; i++) { const a = a0 + pier + ((a1 - a0 - 2 * pier) * (i + 0.5)) / n, p = spot(mid, a, 0); k.turned(PALE, p[0], -p[2], [[0.27, 2.48], [0.27, 2.6], [0.2, 2.7], [0.17, 4.45], [0.26, 4.65], [0.26, 4.75]], 10); }
    for (const [b0, b1] of [[a0 - 0.02, a0 + pier], [a1 - pier, a1 + 0.02]]) { band(STONE, inner - 0.2, r + 0.2, 2.3, 5.6, b0, b1, 3); band(PALE, inner - 0.35, r + 0.35, 5.6, 5.85, b0, b1, 3); const p = spot(mid, (b0 + b1) / 2, 0); k.square(PALE, p[0], -p[2], [[0.6, 5.85], [0.45, 6.5], [0.25, 6.6]], ((b0 + b1) * 90) / PI); k.turned(PALE, p[0], -p[2], [[0.15, 6.6], [0.26, 6.85], [0.2, 7.1], [0.12, 7.2]], 10); }
  } },
  gates: { name: "Grille et lions du Peyrou", building: "w236825186", at: [43.6111712, 3.8718351], see: "Montpellier-Lions du Peyrou D-20120606.jpg", height: "The heights are estimated from photos.", draw(k, at) {
    // The fence runs between two stone bases, each with a lion that looks toward the gate.
    const to = from(at), a = to([43.6110366, 3.8718168]), b = to([43.6113084, 3.8718582]), up = (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI, f = face(up - 90), S = -hypot(...a), N = hypot(...b), GATE = 2.6;
    railing(k, f, S, -GATE, 0.1, 2.5, 0.16); railing(k, f, GATE, N, 0.1, 2.5, 0.16); railing(k, f, -GATE + 0.3, GATE - 0.3, 0.12, 2.6, 0.16);
    for (const u of [-GATE, GATE]) { k.block(IRON, f, u - 0.28, u + 0.28, -0.3, 3.1, -0.28, 0.28); k.block(GOLD, f, u - 0.14, u + 0.14, 0.7, 2.7, -0.3, 0.3); k.block(IRON, f, u - 0.36, u + 0.36, 3.1, 3.3, -0.36, 0.36); }
    k.block(IRON, f, -GATE - 0.3, GATE + 0.3, 3.3, 3.6, -0.12, 0.12); k.slab(GOLD, f, [[-1.1, 3.6], [1.1, 3.6], [0.7, 4.1], [0, 4.5], [-0.7, 4.1]], -0.05, 0.05);
    for (const [u, w] of [[S - 2.6, 1], [N + 2.6, -1]]) {
      k.block(STONE, f, u - 2.6, u + 2.6, -1, 1, -0.85, 0.85); k.block(PALE, f, u - 2.7, u + 2.7, 1, 1.12, -0.95, 0.95); k.block(STONE, f, u - 2.5, u + 2.5, 1.12, 2, -0.75, 0.75); k.block(PALE, f, u - 2.65, u + 2.65, 2, 2.18, -0.9, 0.9); k.block(PALE, f, u - 1.55, u + 1.55, 2.18, 2.6, -0.65, 0.65);
      const p = f.at(u, 2.6); set(k.s, lion(PALE), [p[0] - 0, -p[2], 2.6], w > 0 ? up : up + 180, 1.15);
    }
  } },
  portal: { name: "Portail du Jardin des plantes", building: "n1243598339", at: [43.6142626, 3.8733013], see: "Portail sud du Jardin des plantes de Montpellier.jpg", height: "The heights are estimated from photos.", draw(k) {
    const f = face(-29), P = 3.5, D = 1.15;
    for (const u of [-P, P]) { k.block(STONE, f, u - 0.52, u + 0.52, -0.6, 0.5, -0.52, 0.52); k.block(STONE, f, u - 0.44, u + 0.44, 0.5, 3.3, -0.44, 0.44); k.block(PALE, f, u - 0.5, u + 0.5, 3.05, 3.15, -0.5, 0.5); k.block(PALE, f, u - 0.6, u + 0.6, 3.3, 3.55, -0.6, 0.6); const p = f.at(u, 0); k.turned(IRON, p[0], -p[2], [[0.18, 3.55], [0.14, 3.7], [0.34, 3.95], [0.4, 4.05], [0.3, 4.08]], 12); }
    for (const [a, b] of [[-P + 0.44, -D - 0.15], [D + 0.15, P - 0.44]]) { k.block(STONE, f, a, b, -0.6, 0.65, -0.25, 0.25); k.block(PALE, f, a, b, 0.65, 0.75, -0.32, 0.32); railing(k, f, a + 0.08, b - 0.08, 0.75, 3, 0.14); }
    for (const u of [-D, D]) { k.block(IRON, f, u - 0.15, u + 0.15, -0.3, 3.1, -0.15, 0.15); k.hoop(GOLD, f, [u, 1.6], [[0.1, 0.17], [0, 0.18]], 10); }
    k.block(IRON, f, -D + 0.15, D - 0.15, 0.02, 0.7, -0.03, 0.03); railing(k, f, -D + 0.2, D - 0.2, 0.7, 2.6, 0.14);
    k.block(IRON, f, -D - 0.25, D + 0.25, 2.85, 3.15, -0.06, 0.06); k.block(IRON, f, -D - 0.3, D + 0.3, 3.3, 3.36, -0.18, 0.18); k.block(IRON, f, -D - 0.2, D + 0.2, 3.4, 3.75, -0.05, 0.05); k.block(IRON, f, -D - 0.3, D + 0.3, 3.75, 3.82, -0.12, 0.12);
    k.pane(GOLD, f, -D + 0.1, D - 0.1, 3.5, 3.66, 0.07); k.pane(GOLD, f, -D + 0.1, D - 0.1, 2.93, 3.07, 0.08); k.slab(GOLD, f, [[-0.4, 3.82], [0.4, 3.82], [0.15, 4.15], [0, 4.3], [-0.15, 4.15]], -0.04, 0.04);
  } },
  // By a designer who died in 1981, so only its plain volumes are here: a square base, a smooth shaft and a slab.
  colonne: { name: "Colonne Saint-Éloi", building: "n2919581001", at: [43.626655, 3.8664418], source: "https://www.pss-archi.eu/immeubles/FR-34172-4691.html", shape: "https://memonum-mediatheques.montpellier3m.fr/memonum/fr/content/2eau-couranteeaux", height: "Its height of 22.4 m is from PSS.", draw(k) {
    const WALL = "concrete #d6cfbf";
    k.s.box(WALL, 0, 0, 5, 5, -0.6, 0.3); k.s.box(WALL, 0, 0, 4.2, 4.2, 0.3, 4.1); k.s.box(WALL, 0, 0, 4.7, 4.7, 4.1, 4.5);
    k.turned(WALL, 0, 0, [[1.35, 4.5], [1.25, 21]], 28); k.s.box(WALL, 0, 0, 4, 4, 21, 21.6); k.s.box(WALL, 0, 0, 2.6, 2.6, 21.6, 22.4);
  } },
  loco: { name: "Locomotive n° 81 du train de Palavas", building: "n2305313100", at: [43.5894651, 3.8908702], see: "Train Palavas profil.jpg", height: "Its sizes are estimated from photos.", draw(k, at) {
    const { s } = k, BLACK = "metal #22252a", RED = "paint #a3222a", COACH = "paint #54702f", CREAM = "paint #c9c04a", ROOF = "metal #8b8a84", RUST = "metal #7a4a30", GLASS = "glass #6b4a35", WHEEL = "metal #3a3331";
    const box = (m, x0, x1, l0, l1, y0, y1) => s.box(m, (x0 + x1) / 2, -(l0 + l1) / 2, x1 - x0, l1 - l0, y0, y1), tube = (m, x0, x1, y, r0, r1 = r0, n = 16) => limb(s, m, [[x0, y, 0, r0], [x1, y, 0, r1]], n);
    /** A wheel on one side. */
    const wheel = (x, r) => { for (const l of [-0.75, 0.75]) limb(s, WHEEL, [[x, 0.45 + r, l - 0.07, r], [x, 0.45 + r, l + 0.07, r]], 14); };
    box("stone #8f8a80", -13.2, 13.2, -1.6, 1.6, -0.4, 0.2); for (let x = -13; x <= 13; x += 0.65) box("wood #5d4a3a", x - 0.12, x + 0.12, -1.25, 1.25, 0.2, 0.3); for (const l of [-0.75, 0.75]) box(RUST, -13.2, 13.2, l - 0.04, l + 0.04, 0.3, 0.45);
    // The engine: frame, side tanks, boiler, domes, chimney and cab. Its front is toward the media library.
    for (const x of [2.7, 4.2, 5.7]) wheel(x, 0.6); wheel(7.6, 0.4);
    box(BLACK, 0.4, 8.6, -0.55, 0.55, 0.85, 1.45); box(BLACK, 0.4, 8.6, -1.3, 1.3, 1.45, 1.55); for (const l of [-1, 1]) { box("metal #8a6f56", 3, 6.9, l * 1 - 0.05, l * 1 + 0.05, 0.95, 1.07); limb(s, BLACK, [[6.6, 1.05, l * 1.05, 0.3], [7.7, 1.05, l * 1.05, 0.3]], 12); }
    for (const l of [-1, 1]) { const [a, b] = l > 0 ? [0.75, 1.3] : [-1.3, -0.75]; box(BLACK, 1.9, 6.2, a, b, 1.55, 2.75); for (const y of [1.65, 2.62]) box(RED, 2, 6.1, l * 1.31 - 0.01, l * 1.31 + 0.01, y, y + 0.04); for (const x of [2, 6.06]) box(RED, x, x + 0.04, l * 1.31 - 0.01, l * 1.31 + 0.01, 1.65, 2.66); }
    tube(BLACK, 2, 7.5, 2.4, 0.66); tube(BLACK, 7.5, 8.3, 2.4, 0.76); tube(BLACK, 8.3, 8.42, 2.4, 0.7, 0.55); tube("metal #6d6d6d", 8.42, 8.5, 2.4, 0.09);
    k.turned(BLACK, 7.95, 0, [[0.36, 3.05], [0.24, 3.25], [0.24, 3.35], [0.33, 4.75], [0.38, 4.78], [0.38, 4.88]], 16); k.turned(BLACK, 5.3, 0, [[0.36, 2.9], [0.36, 3.75], [0.2, 3.92]], 16); k.turned(BLACK, 6.3, 0, [[0.34, 2.9], [0.34, 3.5], [0.3, 3.6]], 16); s.bar("metal #6d6d6d", [5.3, 3.9, 0], [5.3, 4.2, 0], 0.1);
    box(BLACK, 0.4, 2, -1.3, -1.25, 1.55, 2.6); box(BLACK, 0.4, 2, 1.25, 1.3, 1.55, 2.6); box(BLACK, 1.95, 2, -1.25, 1.25, 1.55, 3.4); box(BLACK, 0.4, 0.45, -1.25, 1.25, 1.55, 3.4); for (const l of [-1.27, 1.27]) for (const x of [0.45, 1.1, 1.92]) s.bar(BLACK, [x, 2.6, l], [x, 3.4, l], 0.09); s.skin(BLACK, [[[0.2, 3.4, 1.4], [2.2, 3.4, 1.4], [2.2, 3.4, -1.4], [0.2, 3.4, -1.4]], [[0.2, 3.62, 0.7], [2.2, 3.62, 0.7], [2.2, 3.62, -0.7], [0.2, 3.62, -0.7]]], { base: true });
    box(RED, 8.6, 8.72, -1.3, 1.3, 1.2, 1.55); for (const l of [-0.88, 0.88]) { limb(s, BLACK, [[8.7, 1.38, l, 0.1], [9.05, 1.38, l, 0.1], [9.05, 1.38, l, 0.22], [9.12, 1.38, l, 0.22]], 12); limb(s, GOLD, [[8.62, 1.82, l, 0.17], [8.85, 1.82, l, 0.2]], 12); }
    // The green coach behind it.
    const x0 = -9.3, x1 = -0.2;
    for (const x of [-7.6, -6, -3.2, -1.6]) wheel(x, 0.42); box("metal #4a4238", x0, x1, -1.1, 1.1, 1.05, 1.3); box(COACH, x0, x1, -1.35, 1.35, 1.3, 3.2);
    s.skin(ROOF, [[1.48, 3.2], [1.1, 3.5], [0.5, 3.62]].map(([w, y]) => [[x0 - 0.1, y, w], [x1 + 0.1, y, w], [x1 + 0.1, y, -w], [x0 - 0.1, y, -w]]), { base: true });
    for (const l of [-1.36, 1.36]) { for (const y of [1.4, 2.15]) box(CREAM, x0 + 0.15, x1 - 0.15, l - 0.01, l + 0.01, y, y + 0.05); for (let i = 0; i < 5; i++) for (const e of [0, 0.62]) box("wood #8b4a2a", x0 + 0.5 + i * 1.72 + e, x0 + 1.05 + i * 1.72 + e, l - 0.015, l + 0.015, 2.28, 2.98), box(GLASS, x0 + 0.56 + i * 1.72 + e, x0 + 0.99 + i * 1.72 + e, l - 0.025, l + 0.025, 2.34, 2.92); }
    const to = from(at), a = to([43.5893553, 3.8909343]), b = to([43.5895749, 3.890806]); k.turn((atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI);
  } },
};

mkdirSync(OUT, { recursive: true });
const wanted = process.argv.slice(2);
for (const [key, m] of Object.entries(DRAW).filter(([n]) => !wanted.length || wanted.includes(n))) {
  const k = masonry(), file = join(OUT, `${key}.glb`);
  m.draw(k, m.at);
  writeFileSync(file, k.save());
  if (process.env.DRAW_ONLY) continue;
  const kind = { n: "node", w: "way", r: "relation" }[m.building[0]];
  await addLandmark(PLACE, file, { building: m.building, name: m.name, by: "valentinplanes", at: m.at, source: `https://www.openstreetmap.org/${kind}/${m.building.slice(1)}`, credit: "OpenStreetMap contributors", license: "ODbL-1.0", notes: `${m.shape ? "Plain volumes on purpose, because the design may still be protected, after an archive drawing of 1935" : "Drawn by hand after photos"}, with its place from OpenStreetMap. ${m.height} Colors are estimated. ${m.shape ?? photo(m.see)}` }, console.log);
}
