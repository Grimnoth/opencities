// Calpe's bus station on the Avinguda de la Generalitat Valenciana: four long flat roofs over the platforms, the ticket office, and the ramp that comes down from the Avinguda de la Diputació.
//   node --no-warnings --experimental-strip-types site/scripts/art/calpe-buses.mjs
// Run it again after `npm run new` or a change of the ground.
// The roofs, curbs, office and ramp stand where the official aerial photo shows them (PNOA, Instituto Geográfico Nacional, CC BY 4.0, scne.es), and the length of their shadows gives the roofs' height.
// The steel posts on their pale feet, the white office and wall, and the wooden ramp follow two photos of the station. The lamps' places, the benches and the buses are estimates.
// The station is recent, so its roofs are plain flat ones on purpose, without the design of the real ones.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { rect } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const AT = [38.6468, 0.0445], ID = "w665788386", folder = new URL("../../../places/es/calpe", import.meta.url).pathname;
const { PI, cos, hypot, max, min, round, sin } = Math, k = grounds("es/calpe", AT), mix = (a, b, t) => a + (b - a) * t;
const SLAT = "wood #7d5538", DECK = "wood #64402a", ROOF = "paint #ecebe6", PAVE = "stone #e2dccf", CURB = "stone #eeeae0", STEEL = "metal #8f979b", DARKSTEEL = "metal #5d6366", FOOT = "concrete #c4c4be", RAIL = "metal #b9c0c3", WALL = "paint #f1f0eb", GLASS = "glass #3c4a52", DOOR = "paint #7a5236", WHITE = "paint #f1f2f0", DARK = "dull #1f2224", LAMP = "lamp #f6f1e4", GRASS = "paint #76824f";

/** A box on any four corners, counterclockwise from above, each with its own top. */
function box(m, ring, tops, deep, under = m) {
  const t = ring.map((p, i) => [...p, tops[i]]), b = ring.map((p, i) => [...p, typeof deep === "function" ? deep(p) : tops[i] - deep]);
  k.quad(m, ...t); k.quad(under, ...[...b].reverse()); ring.forEach((_, i) => { const n = (i + 1) % 4; k.quad(m, b[i], b[n], t[n], t[i]); });
}

// ---- Platforms. ----
const paved = (ring) => { k.area(PAVE, ring, 0.15, { cell: 5 }); k.curb([...ring, ring[0]], { m: CURB, h: 0.17, thick: 0.22 }); };
// The west platform has a tooth for each bus to pull up to.
paved([[-22.6, 31.5], [-22, 20], [-16.8, -19], [-10, -20.5], [-6.6, -18.8], [-7.2, -13.8], [-9, -7.8], [-13.3, -7.7], [-12, 4.2], [-15.3, 4.6], [-14, 16.4], [-17, 17.1], [-16.6, 22.4], [-17.3, 33]]);
paved([[22.4, 34], [22.4, -7], [20.4, -9], [19, -14.8], [28, -15], [28, 34]]);
// The one in the middle, with a round end where the buses turn.
paved([[7.5, 34], [6.2, 37], [2.5, 38.6], [-1, 37.2], [-2.7, 34], [-1.2, 12], [-0.8, -5.8], [-2.4, -9], [-2.2, -12.8], [-0.6, -15.8], [1.4, -17.4], [4, -18.3], [7.6, -18.4], [10.8, -17], [13.2, -14.6], [14.3, -11.8], [13.6, -7.3], [12.1, -4.8], [10.2, -2.9]]);

paved([[28, 37], [34, 37], [36.4, 33], [34, 28], [28, 27]]);

// ---- Roofs. ----
const HIGH = 4.2;
/** A long roof between two ends: one plain flat slab between two rows of posts. */
function roof(a, b, wide) {
  const L = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]], za = k.ground(...a) + HIGH, zb = k.ground(...b) + HIGH, P = (u, v) => [a[0] + d[0] * u + n[0] * v, a[1] + d[1] * u + n[1] * v], z = (u) => mix(za, zb, u / L), parts = round(L / 5.07), step = L / parts, turn = (Math.atan2(d[1], d[0]) * 180) / PI, side = wide / 2;
  box(ROOF, [P(0, side), P(0, -side), P(L, -side), P(L, side)], [z(0), z(0), z(L), z(L)], 0.22);
  for (let i = 0; i <= parts; i++) {
    const u = min(L - 0.4, max(0.4, i * step));
    for (const v of [-1, 1]) { const p = P(u, v * (side + 0.05)), g = k.ground(...p); k.prism(FOOT, rect(...p, 0.3, 0.2, turn), g - 0.3, g + 0.95); k.prism(FOOT, rect(...p, 0.46, 0.24, turn), g - 0.3, g + 0.5); k.bar(STEEL, [...p, g + 0.5], [...p, z(u) - 0.02], 0.17); }
  }
  // Benches: a wooden seat on a white block.
  for (let i = 1; i < parts; i += 2) { const c = P((i + 0.5) * step, 0), g = k.ground(...c) + 0.15; k.prism(WALL, rect(...c, 1.5, 0.34, turn), g - 0.1, g + 0.38); k.prism(SLAT, rect(...c, 2, 0.48, turn), g + 0.38, g + 0.46, { base: true }); }
}
roof([-11.4, -18], [-19.4, 32], 3.9);
roof([24.4, -14.8], [24.7, 35], 4.1);
roof([1.0, -5.4], [-1.0, 33.4], 2.9);
roof([8.2, -5.4], [5.8, 33.4], 3.6);

// ---- The ticket office, in two halves with the ramp between them. ----
for (const [x0, x1, front] of [[0.2, 3.9, 1], [7.4, 10.8, -1]]) {
  const y0 = -12.8, y1 = -5.8, ring = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], g = max(...ring.map((p) => k.ground(...p))), top = g + 3.2;
  k.prism(WALL, ring, g - 0.8, top); k.prism(ROOF, [[x0 - 0.25, y0 - 0.25], [x1 + 0.25, y0 - 0.25], [x1 + 0.25, y1 + 0.25], [x0 - 0.25, y1 + 0.25]], top, top + 0.22, { base: true });
  // A door and a counter window toward the buses.
  const x = front > 0 ? x0 - 0.03 : x1 + 0.03, pane = (m, a, b, lo, hi) => { const q = [[x, b, g + lo], [x, a, g + lo], [x, a, g + hi], [x, b, g + hi]]; k.quad(m, ...(front > 0 ? q : q.reverse())); };
  pane(DOOR, y0 + 0.8, y0 + 1.8, 0.15, 2.3); pane(GLASS, y0 + 2.7, y0 + 5.9, 1, 2.3);
}

// ---- The ramp from the avenue, for people on foot only and dark brown: a bridge over the place where the buses turn, then a slope between the two roofs. ----
const RAMP = [[6.9, -34], [6.7, -28.5], [6.2, -18.2], [5, -5], [2.4, 26.4]], WIDE = 1.9, length = [0]; RAMP.forEach((p, i) => i && length.push(length[i - 1] + hypot(p[0] - RAMP[i - 1][0], p[1] - RAMP[i - 1][1])));
const head = k.ground(...RAMP[0]) + 0.1, foot = k.ground(...RAMP.at(-1)) + 0.17, LEVEL = length[2], long = length.at(-1);
const height = (s) => (s < LEVEL ? head : mix(head, foot, (s - LEVEL) / (long - LEVEL))), on = (s) => { let i = 1; while (i < RAMP.length - 1 && s > length[i]) i++; const [a, b] = [RAMP[i - 1], RAMP[i]], t = (s - length[i - 1]) / (length[i] - length[i - 1]); return a.map((v, j) => mix(v, b[j], t)); };
const across = (s) => { const a = on(max(0, s - 1)), b = on(min(long, s + 1)), l = hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, edge = (s, v) => { const p = on(s), n = across(s); return [p[0] + n[0] * v, p[1] + n[1] * v]; };
const N = Math.ceil(long / 2), floor = [];
for (let i = 0; i < N; i++) {
  const [a, b] = [(i / N) * long, ((i + 1) / N) * long], [za, zb] = [height(a), height(b)], solid = min(za, zb) - k.ground(...on(b)) < 1.1;
  box(DECK, [edge(a, WIDE / 2), edge(a, -WIDE / 2), edge(b, -WIDE / 2), edge(b, WIDE / 2)], [za, za, zb, zb], solid ? (p) => k.ground(...p) - 0.3 : 0.06, DECK);
  for (const v of [-1, 1]) if (!solid) { const w = v * (WIDE / 2 - 0.04); k.bar(DARKSTEEL, [...edge(a, w), za - 0.2], [...edge(b, w), zb - 0.2], 0.08, 0.28); }
  for (const v of [-1, 1]) { const w = v * (WIDE / 2 - 0.05), p = (s, h) => [...edge(s, w), height(s) + h]; for (const h of [0.25, 0.5, 0.75]) k.bar(RAIL, p(a, h), p(b, h), 0.035); k.bar(RAIL, p(a, 1.02), p(b, 1.02), 0.07); k.bar(RAIL, p(a, 0), p(a, 1.02), 0.06); }
  if (!solid && i % 4 === 2) for (const v of [-0.7, 0.7]) { const p = edge(a, v); k.bar(STEEL, [...p, k.ground(...p) - 0.3], [...p, za - 0.2], 0.18); }
}
for (let s = 0; s <= long; s += 2) floor.push([on(s), height(s)]);

// Two ribbed bins where the ramp comes down.
for (const v of [-1.6, 1.6]) { const p = edge(long - 1, v), g = k.ground(...p) + 0.15; k.post(STEEL, ...p, [[0.27, 0], [0.27, 1]], 14); for (let i = 1; i < 5; i++) k.post(FOOT, ...p, [[0.29, 0.15 + i * 0.17], [0.29, 0.19 + i * 0.17]], 14); void g; }

// ---- The white wall that holds up the avenue, the planting behind it, and the steel stairs down to the platforms. ----
const top = head - 0.35, line = [[-16, -29.4], [6.8, -28.6], [29.2, -27.4]];
for (const [p, q] of [[line[0], [5.8, -28.64]], [[7.8, -28.55], line[2]], [[5.8, -28.64], [7.8, -28.55]]]) k.hold([p, q], top, { m: WALL, cap: WALL, joint: WALL, thick: 0.3, deep: 0.5 });
k.area(GRASS, [[-16, -36.5], [29.2, -35], ...[...line].reverse()], 0, { cell: 5, level: (x, y) => max(top - 0.12, k.ground(x, y) - 0.2) });
for (const x of [-12.2, 24.6]) { const y = x < 0 ? -29.2 : -27.7, to = [x, y + 7.2]; k.stairs([x, y], to, 1.8, { m: STEEL, from: top, to: k.ground(...to) + 0.17, rail: RAIL }); }

// ---- Round lamps and the white pots with yuccas. ----
for (const [x, y] of [[-14.2, -19.4], [21, -11.5], [29.6, 14], [29.8, -8], [30.2, 35], [2.4, 36.4]]) { k.post(STEEL, x, y, [[0.09, -0.2], [0.05, 4.3]], 8); k.post(LAMP, x, y, [[0.12, 4.3], [0.26, 4.42], [0.3, 4.6], [0.24, 4.8]], 12); k.post(FOOT, x, y, [[0.31, 4.62], [0.22, 4.84], [0.03, 4.9]], 12); }
for (const [x, y] of [[31.5, 33], [29.5, 29]]) { k.post(WALL, x, y, [[0.45, 0], [0.62, 1], [0.7, 1.02], [0.72, 1.25], [0.6, 1.25], [0.55, 1.15]], 18); const g = k.ground(x, y) + 1.15; k.bar("dull #6a5140", [x, y, g - 0.1], [x, y, g + 0.5], 0.14); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.75 * sin(0.35 + (i / 26) * 1.2), h = 0.4 + 1.0 * cos(0.35 + (i / 26) * 1.2), q = [x + r * cos(a), y + r * sin(a), g + 0.3 + h], s = [-sin(a) * 0.05, cos(a) * 0.05], o = [x, y, g + 0.4]; for (const f of [1, -1]) k.tri("paint #4f6b3a", [o[0] - s[0] * f, o[1] - s[1] * f, o[2]], [o[0] + s[0] * f, o[1] + s[1] * f, o[2]], q); } }

// ---- Buses at the platforms. ----
/** A coach whose front looks along `turn`, in degrees counterclockwise from east. */
function bus(x, y, turn, stripe) {
  const a = (turn * PI) / 180, L = 5.6, W = 1.27, at = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)], g = [L, -L].map((u) => k.ground(...at(u, 0)) + 0.1), z = (u, h) => mix(g[1], g[0], (u + L) / (2 * L)) + h, p = (u, v, h) => [...at(u, v), z(u, h)];
  const layer = (m, h0, h1, l0, l1, w0, w1) => { const r = (l, w, h) => [p(-l, -w, h), p(l, -w, h), p(l, w, h), p(-l, w, h)], b = r(l0, w0, h0), t = r(l1, w1, h1); b.forEach((_, i) => { const n = (i + 1) % 4; k.quad(m, b[i], b[n], t[n], t[i]); }); return [b, t]; };
  const [under] = layer(WHITE, 0.32, 0.75, L, L, W, W); k.quad(DARK, ...[...under].reverse()); layer(stripe, 0.75, 1.0, L, L, W, W); layer(WHITE, 1.0, 1.45, L, L, W, W); layer(GLASS, 1.45, 2.6, L, L - 0.12, W, W - 0.05); const [, t] = layer(WHITE, 2.6, 3.15, L - 0.12, L - 0.25, W - 0.05, W - 0.15); k.quad(WHITE, ...t);
  k.prism(WHITE, [[-3, -0.7], [-0.6, -0.7], [-0.6, 0.7], [-3, 0.7]].map(([u, v]) => at(u, v)), z(-1.8, 3.1), z(-1.8, 3.38));
  for (const u of [L - 2.6, -L + 3]) for (const f of [-1, 1]) for (const [m, r, o] of [[DARK, 0.5, 0.02], ["metal #a9adb0", 0.26, 0.035]]) { const q = (i) => p(u + r * cos((i / 12) * 2 * PI), f * (W + o), 0.5 + r * sin((i / 12) * 2 * PI)), c = p(u, f * (W + o), 0.5); for (let i = 0; i < 12; i++) { const s = [c, q(i), q(i + 1)]; k.tri(m, ...(f < 0 ? s : s.reverse())); } }
  for (const f of [-1, 1]) { const q = (l, h) => p(l, f * 0.95 - 0.18, h), w = (l, h) => p(l, f * 0.95 + 0.18, h); k.quad("paint #f3f1e6", q(L + 0.02, 0.6), w(L + 0.02, 0.6), w(L + 0.02, 0.8), q(L + 0.02, 0.8)); k.quad("paint #a8262a", w(-L - 0.02, 0.8), q(-L - 0.02, 0.8), q(-L - 0.02, 1.1), w(-L - 0.02, 1.1)); }
}
bus(-15.1, 23, -95, "paint #2f62a8"); bus(-10.4, -1.4, -97, "paint #c9453a"); bus(20.7, 10, 91, "paint #2f62a8");

const dir = mkdtempSync(join(tmpdir(), "calpe-buses-")), file = join(dir, "station.glb");
try {
  k.save(file);
  await addLandmark(folder, file, { id: "calpe-bus-station", building: ID, name: "Estación de Autobuses de Calpe", by: "journeysbyjoke", at: AT, open: true, credit: "OpenStreetMap contributors", license: "ODbL-1.0", source: "https://www.openstreetmap.org/copyright", notes: "Drawn in code by site/scripts/art/calpe-buses.mjs. The roofs, curbs, ticket office and ramp stand where Spain's official aerial photo (PNOA, CC BY 4.0, scne.es) shows them, and the roofs' height comes from their shadows. The steel posts, white office and wooden ramp follow photos. The roofs are plain flat ones on purpose, because the station is recent. The doors, stairs, lamps, benches and buses are estimates." }, console.log);
} finally { rmSync(dir, { recursive: true }); }
// People can walk up the ramp. Floors that others made elsewhere stay.
const path = join(folder, "scene.json"), scene = JSON.parse(readFileSync(path, "utf8")), zero = k.ground(0, 0), [E, S] = k.center, base = (await import("../../../packages/opencities/src/engine/hills.ts")).groundOf(scene.hills)(E, -S);
const mine = [round((WIDE - 0.2) * 20) / 10, ...floor.flatMap(([p, h]) => [(E + p[0]) * 2, (S + p[1]) * 2, (base + h - zero) * 2].map((n) => round(n * 10) / 10))], near = (f) => hypot(f[1] - mine[1], f[2] - mine[2]) < 60;
writeFileSync(path, JSON.stringify({ ...scene, floors: [...(scene.floors ?? []).filter((f) => !near(f)), mine] }));
console.log(`The ramp drops ${(head - foot).toFixed(1)} m over ${(long - LEVEL).toFixed(0)} m, and passes ${(head - k.ground(6.4, -22)).toFixed(1)} m over the turning buses.`);
