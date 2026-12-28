// The front of the Polynesian Cultural Center: the great entrance roof and its circle, the gate, the Gateway hall, the Pacific Theater, the Hukilau Theater, the luau halls and the Hukilau Marketplace.
// Every roof is measured in the public 2020 laser scan: where it stands, how it turns, its eaves and its ridge. Materials, the gate and the sign follow openly licensed photos on Wikimedia Commons.
// Typical, not recorded: doors and windows.
// Buildings from December 1990 on, and those without a known year, are plain: walls and a roof at their measured height.
//   node site/scripts/art/laie-halls.mjs OUT.glb
import { readFileSync } from "node:fs";
import { strokes } from "./deco-letters.mjs";
import { BAMBOO, BROWN, CREAM, DARK, DARKROOF, OLD, parts, SHINGLE, TANROCK, THATCH, WOOD } from "./laie-parts.mjs";
import { gon, inside, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { abs, atan2, cos, hypot, max, min, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/laie-halls.mjs OUT.glb");
const map = JSON.parse(readFileSync(new URL("./laie-center.json", import.meta.url), "utf8")), k = grounds("us/laie", [21.6404, -157.9211]), p = parts(k), F = p.frame, NORTH = -72, wet = (q) => inside(q, map.lagoon) && !map.islands.some((r) => inside(q, r));
const LAWN = "dull #5f8a3c", WALK = "stone #c9bda8", WALLS = "paint #cdb891", TRIM = "paint #e6dcc6", GLASS = "glass #3d4a50", ROOFW = "dull #cfcbc0", TAN = "dull #b59b78";
/** A low hall with straight walls and a flat roof. */
const hall = (ring, high, { m = WALLS, roof = ROOFW, low = -0.6, z = k.ground(...ring[0]), glass = true, edge = 0.5 } = {}) => { k.prism(m, ring, z + low, z + high - edge, {}); const c = k.inset(ring, -0.45); k.skin(TRIM, [[c, z + high - edge], [c, z + high]], { base: true, cap: false }); k.area(roof, c, 0, { level: () => z + high, cell: 10 }); if (glass) ring.forEach((a, i) => p.panes(a, ring[(i + 1) % ring.length], z + 0.5, z + min(2.9, high - 1), { every: 3.4, wide: 2.3, glass: GLASS, frame: WOOD })); };
/** Straight walls under a sloping roof, with windows. */
const walls = (f, L, W, high, o = {}) => { const r = [f(-L / 2, -W / 2), f(L / 2, -W / 2), f(L / 2, W / 2), f(-L / 2, W / 2)].map((q) => q.slice(0, 2)); k.prism(o.m ?? WALLS, r, f.z - 0.6, f.z + high); r.forEach((a, i) => p.panes(a, r[(i + 1) % 4], f.z + (o.sill ?? 0.6), f.z + min(high - 0.4, 2.8), { every: 3.6, wide: 2.2, glass: GLASS, frame: WOOD })); };
const big = { course: 0.9, piece: 2.2, ragged: 0.02, lift: 0.06 }, PLAIN = { course: 99, piece: 999, ragged: 0, lift: 0, cap: false, over: 0.2, ends: 0.2 };
/** Plain walls under a plain roof. */
const block = (x, y, turn, L, W, eave, ridge, { hip = 0, m = SHINGLE[0], wall = WALLS } = {}) => { const f = F(x, y, turn); k.prism(wall, [f(-L / 2, -W / 2), f(L / 2, -W / 2), f(L / 2, W / 2), f(-L / 2, W / 2)].map((q) => q.slice(0, 2)), f.z - 0.6, f.z + eave); p.roof(f, L, W, eave, ridge, { m: [m], ...PLAIN, hip, gable: wall }); };

// ---- Walks, the plaza and the shore ----

for (const q of map.paths) if (q.every((e) => e[1] < NORTH + 6)) { if (map.bridges.some((b) => b.ring.every((e, i) => q[i] && hypot(e[0] - q[i][0], e[1] - q[i][1]) < 0.3))) continue; k.walk(q, 4, { m: WALK, h: 0.09, joint: "stone #b3a893", every: 3 }); }
k.area(WALK, [[37, -185], [56, -183], [62, -172], [57, -168], [46, -150], [44, -152], [36, -178]], 0.08, { cell: 5 }); k.area(WALK, [[80, -190], [90, -186], [97, -160], [99, -130], [88, -112], [84, -114], [86, -138], [80, -164], [76, -182]], 0.08, { cell: 5 }); k.area(WALK, [[-20, -183], [-33, -181], [-34, -195], [-12, -194], [-2, -192], [-6, -184]], 0.08, { cell: 5 });
{ let line = []; const ring = map.lagoon, end = () => { if (line.length > 1) p.rocks(line, { high: 0.55, wide: 0.95, size: 1.3, m: TANROCK }); line = []; }; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / 1.5); for (let j = 0; j < n; j++) { const q = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n], over = map.bridges.some(({ ring: [s, e], wide }) => { const l = hypot(e[0] - s[0], e[1] - s[1]), t = ((q[0] - s[0]) * (e[0] - s[0]) + (q[1] - s[1]) * (e[1] - s[1])) / l; return t > -2 && t < l + 2 && abs((q[0] - s[0]) * (e[1] - s[1]) - (q[1] - s[1]) * (e[0] - s[0])) / l < wide / 2 + 0.4; }); if (q[1] >= NORTH || over) end(); else line.push(q); } } end(); }
for (const b of map.bridges) if (b.ring[0][1] < NORTH) { const [a, c] = b.ring, l = hypot(c[0] - a[0], c[1] - a[1]), e = 2.5 / l, x = (t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; p.bridge(x(-e), x(1 + e), b.wide + 0.5, { stone: b.wide > 5, rise: b.wide > 5 ? 1.5 : 1.1 }); }

// ---- The entrance ----

// A roof as steep as a tent, 54 m long, over low wings on both sides.
{ const f = F(68.4, -146, 76.6), z = f.z; hall([f(-34, -4), f(34, -4), f(34, 7), f(-34, 7)].map((q) => q.slice(0, 2)), 3.7, { m: "stone #b39c7a", roof: TAN }); hall([f(-14, -14.5), f(23, -14.5), f(23, -4), f(-14, -4)].map((q) => q.slice(0, 2)), 4.6, { m: "stone #b39c7a", roof: TAN });
  const line = [[6.6, 3.5, 30.5], [4.6, 5.6, 29.2], [3, 8.6, 28.2], [1.7, 12, 27.4], [0.7, 15.6, 26.8]]; for (let i = 0; i + 1 < line.length; i++) { const [[a, z0, l0], [b, z1, l1]] = [line[i], line[i + 1]]; for (const s of [-1, 1]) { p.sheet(DARKROOF, f(s * -l0, -s * a, z0), f(s * l0, -s * a, z0), f(s * l1, -s * b, z1), f(s * -l1, -s * b, z1), { ...big, under: i ? undefined : DARK }); p.sheet(DARKROOF, f(s * l0, -s * a, z0), f(s * l0, s * a, z0), f(s * l1, s * b, z1), f(s * l1, -s * b, z1), { ...big }); } } f.box(DARKROOF[1], 0, 0, 54, 1.6, 15.5, 15.95); for (let u = -26; u <= 26; u += 2) f.box("dull #7d6a58", u, 0, 0.18, 1.8, 15.6, 16.15);
  // The porch in front: a gable of thatch on carved posts.
  { const g = f.at(4.5, -17, 90); p.posts(g, 8, 6.4, 3.2, { m: "dull #7d3f26", r: 0.32, every: 8 }); p.roof(g, 8.4, 7, 3.2, 5.8, { m: THATCH, over: 0.9, ends: 1 }); } for (let u = -30; u < 32; u += 4.4) for (const v of [-15.6, 8]) if (u > -13 && u < 22 ? true : v > 0) p.leaves(...f(u, v).slice(0, 2), { high: 1.6, n: 9 }); void z; }
// The circle where people arrive: a lawn in a ring of stone, with the center's name on a long white wall.
{ const c = [129.5, -160.5]; k.walk(gon(...c, 15.4, 40), 1.1, { m: "stone #a98d72", h: 0.16, every: 0, closed: true }); k.disc("dull #56893b", ...c, 0, 14.6, 0.14, 40); p.wall(Array.from({ length: 13 }, (_, i) => { const a = -0.95 + (i / 12) * 1.9; return [c[0] + 13.4 * cos(a), c[1] + 13.4 * sin(a)]; }), k.ground(...c) - 0.3, k.ground(...c) + 1.05, { thick: 0.7, m: TANROCK, cap: TANROCK[1] });
  const f = F(c[0] + 10.6, c[1], 90); f.box("paint #efeadf", 0, 0, 16.5, 0.5, 0.1, 1.9); f.box("paint #f6f3ea", 0, 0, 16.8, 0.7, 1.9, 2.05); strokes(k, "metal #6b4a2c", "POLYNESIAN CULTURAL CENTER", 0.75, (u, z) => f(u, -0.27, 0.65 + z), { gap: 0.26, thick: 0.14, deep: 0.04 }); for (let i = 0; i < 9; i++) f.lathe("paint #efeadf", 0, 0, [[0.9, 2], [0.7, 2.6], [0.02, 3]], 8); k.fountain(c[0] - 3, c[1], 3, { high: 2.4, jets: 14, rim: "stone #6a625a" }); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 5 + 4.4 * roll(i); const q = [c[0] - 3 + r * cos(a), c[1] + r * sin(a)]; if (hypot(q[0] - c[0], q[1] - c[1]) < 12.6 && q[0] < c[0] + 8.6) (i % 2 ? p.leaves(...q, { high: 1.1, m: i % 3 ? "paint #4c7a35" : "paint #7a2f3c" }) : k.bush(...q, 0.8, 0.9, "paint #6b8f3a")); } }
for (const [x, y] of [[124.1, -136.7], [129.4, -137.8], [133.8, -138.7], [138.8, -139.8], [144.1, -140.9], [148.9, -142.2], [111.2, -180.5], [116.4, -181.6], [120.9, -182.6], [125.8, -183.6], [131.1, -184.7], [136, -186.1]]) { k.post("paint #efeee9", x, y, [[0.16, -0.2], [0.14, 0.3], [0.07, 0.4], [0.05, 9]], 8); const g = k.ground(x, y), c = p.pick(["paint #b8322c", "paint #2f5f9a", "paint #d9a52d", "paint #3a7d4c", "paint #e9e6da", "paint #8a3f7a"], roll(x)); for (let i = 0; i < 4; i++) { const q = (t, h) => [x - 0.05 - t * 1.9, y - t * 0.4 + 0.12 * sin(t * 6), g + h - 0.12 * t]; k.quad(c, q(i / 4, 7.6), q((i + 1) / 4, 7.6), q((i + 1) / 4, 8.8), q(i / 4, 8.8)); k.quad(c, q((i + 1) / 4, 7.6), q(i / 4, 7.6), q(i / 4, 8.8), q((i + 1) / 4, 8.8)); } }
// The gate: the center's name between two plain posts.
{ const f = F(41, -186.5, 8); for (const s of [-1, 1]) f.box("dull #6d3420", s * 5.2, 0, 0.9, 0.9, -0.3, 6.3); for (let i = 0; i < 38; i++) f.box(p.pick(["dull #cbb27c", "dull #bfa56e", "dull #d6bf8c"], roll(i)), -4.4 + i * 0.238, 0, 0.21, 0.14, 4.1 + 0.12 * roll(i * 3), 5.9 + 0.14 * roll(i * 5)); for (const s of [-1, 1]) strokes(k, "paint #f7f3e6", "POLYNESIAN CULTURAL CENTER", 0.42, (u, z) => f(-s * u, s * 0.09, 4.75 + z), { gap: 0.22, thick: 0.17, deep: 0.04 }); }

// ---- The Gateway hall: a boat turned over, with round ends ----

{ const f = F(20.8, -141, 75.2), L = 46, W = 34.5; k.prism(WALLS, [f(-L / 2, -W / 2 + 1), f(L / 2, -W / 2 + 1), f(L / 2, W / 2 - 1), f(-L / 2, W / 2 - 1)].map((q) => q.slice(0, 2)), f.z - 0.6, f.z + 6.4); for (const s of [-1, 1]) p.panes(f(s * -L / 2, -s * (W / 2 - 1), 0), f(s * L / 2, -s * (W / 2 - 1), 0), f.z + 0.4, f.z + 3.6, { every: 4.6, wide: 3.4, bars: 3, glass: GLASS, frame: WOOD });
  p.roof(f, L, W, 6.2, 15.2, { m: BROWN, ...big, over: 1.2, ends: 0.8, gable: "dull #6b4f38" }); f.box(BROWN[1], 0, 0, L + 2, 1.2, 15.1, 15.6);
  for (const s of [-1, 1]) { const c = (s * L) / 2, R = s > 0 ? 9.5 : 16.4, top = 13.2, n = 12, q = (a, r, z) => f(c + s * r * cos(a), s * r * sin(a), z); k.prism(WALLS, Array.from({ length: n + 1 }, (_, i) => q(-PI / 2 + (i / n) * PI, R - 1, 0).slice(0, 2)), f.z - 0.6, f.z + 5.6); for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((j) => -PI / 2 + (j / n) * PI); let [r0, z0] = [R + 0.7, 5]; for (const [r1, z1] of [[R * 0.55, 9.6], [R * 0.2, 12.3], [0.1, top]]) { p.sheet(BROWN, q(a, r0, z0), q(b, r0, z0), q(b, r1, z1), q(a, r1, z1), { ...big, piece: 3 }); [r0, z0] = [r1, z1]; } } } }

// ---- The Pacific Theater: seats in a fan under a roof that climbs toward the stage ----

{ const z = k.ground(-16, -262), edge = [[-24, -221], [-9, -230], [1, -238], [7, -248], [10.5, -258], [10.5, -268], [7, -279], [-1, -290], [-10, -297], [-25, -299], [-41, -299.5]], back = [[-26, -235], [-31, -243], [-37, -250], [-40.5, -258], [-41, -266], [-40.5, -274], [-41, -284], [-41.5, -292], [-41.5, -299.5]], C = [-41, -262], hi = (x, y) => { const r = hypot(x - C[0], y - C[1]), a = atan2(y - C[1], x - C[0]), R = abs(a) > 1.35 ? 40 : 51.5; return 10 + 9.6 * max(0, min(1, 1 - r / R)) ** 0.85; };
  // The roof in rings, from the outer edge to the stage.
  const ring = (t) => edge.map(([x, y], i) => { const b = i < 1 ? [-26, -235] : i > 8 ? back[min(8, 6 + (i - 8))] : [-40 + 2 * cos(i), -240 - i * 5]; return [x + (b[0] - x) * t, y + (b[1] - y) * t]; }), N = 7; for (let j = 0; j < N; j++) { const a = ring(j / N), b = ring((j + 1) / N); for (let i = 0; i + 1 < a.length; i++) { const v = [a[i + 1], a[i], b[i], b[i + 1]].map(([x, y]) => [x, y, z + hi(x, y)]); p.sheet(["dull #8f7f69", "dull #877762", "dull #978771"], ...v, { ...big, course: 2.4, piece: 5, under: j ? undefined : DARK }); } }
  const high = edge.map(([x, y]) => [x, y, z + hi(x, y)]); for (let i = 0; i + 1 < high.length; i++) { const [a, b] = [high[i], high[i + 1]]; k.quad(WALLS, [b[0], b[1], z + 5], [a[0], a[1], z + 5], [a[0], a[1], a[2] - 0.1], [b[0], b[1], b[2] - 0.1]); k.bar(WOOD, [a[0], a[1], a[2] + 0.05], [b[0], b[1], b[2] + 0.05], 0.4); }
  { const s = [[-26, -235], ...back.slice(1)].map(([x, y]) => [x, y, z + hi(x, y)]); for (let i = 0; i + 1 < s.length; i++) { k.quad(DARK, [s[i][0], s[i][1], z + 6], [s[i + 1][0], s[i + 1][1], z + 6], s[i + 1], s[i]); k.quad(DARK, [s[i + 1][0], s[i + 1][1], z + 6], [s[i][0], s[i][1], z + 6], s[i], s[i + 1]); k.bar(WOOD, s[i], s[i + 1], 0.8); } }
  // The lower ring of walks around it.
  const low = [[-21, -214], [-6, -221], [7, -229], [14, -243], [18, -257], [17, -270], [13.5, -285], [2, -296], [-9, -305], [-26, -307], [-41.5, -308]]; for (let i = 0; i + 1 < low.length; i++) { p.sheet(BROWN, [...low[i + 1], z + 4.1], [...low[i], z + 4.1], [...edge[i], z + 6.2], [...edge[i + 1], z + 6.2], { ...big, piece: 3, under: DARK }); for (const t of [0, 0.5]) { const q = [low[i][0] + (low[i + 1][0] - low[i][0]) * t, low[i][1] + (low[i + 1][1] - low[i][1]) * t], c = [q[0] * 0.95 - 0.8, q[1] + (q[1] > -262 ? -0.9 : 0.9)]; k.lathe("dull #7d5a3e", ...c, [[0.24, z - 0.5], [0.2, z + 4.2]], 7); } const e = [edge[i + 1], edge[i]]; k.quad(WALLS, [...e[1], z - 0.5], [...e[0], z - 0.5], [...e[0], z + 5], [...e[1], z + 5]); }
  // The stage, with its mountain of rock and a pool before it.
  hall([[-70, -238], [-62, -229], [-52, -238], [-46, -233], [-41.5, -240], [-58, -254], [-62, -251]].reverse(), 6.1, { m: "stone #8a7f70", glass: false, roof: "dull #8d877b" }); for (let i = 0; i < 34; i++) { const a = roll(i * 3), b = roll(i * 7), x = -56 + 12 * a, y = -244 - 46 * b, r = 2.2 + 2.6 * roll(i * 5), h = 4 + 6.5 * roll(i * 11) * (1 - abs(b - 0.45)); k.skin(["stone #6b6258", "stone #5c544b", "stone #776d61"][i % 3], [[gon(x, y, r, 7, i * 20), z - 0.5], [gon(x + 0.3, y, r * 0.86, 7, i * 20 + 9), z + h * 0.55], [gon(x, y + 0.2, r * 0.42, 7, i * 20), z + h]]); if (i % 2) k.bush(x + 1, y, 1.4, 1.6, "paint #47692f", { z: z + h * 0.8, sides: 7, rings: 3 }); } }
{ const f = F(-65.5, -285, 96.8); hall([f(-23.5, -9.5), f(23.5, -9.5), f(23.5, 9.5), f(-23.5, 9.5)].map((q) => q.slice(0, 2)), 3.5, { glass: false }); for (const [u, v, L, t] of [[0, 5, 44, 0], [17.5, 0, 14, 90], [-17.5, 0, 14, 90]]) p.roof(f.at(u, v, t), L, 7, 3.6, 7.1, { m: [BROWN[0]], ...PLAIN, hip: 2 }); }

// ---- The Hukilau Theater: eight sides, and a roof that slants ----

{ const r = [[-70, -13], [-55, 3], [-49, 3], [-33, -16], [-32.5, -21], [-48, -37.5], [-54, -37], [-70, -19]].reverse(), z = k.ground(-52, -17), h = (x, y) => 13.4 + (-(x + 51.5) * 0.7 + (y + 17) * 0.72) * 0.135; k.skin("paint #c9b48c", [[r, z - 0.6], [r, z + 10.6]], { cap: false }); r.forEach((a, i) => { const b = r[(i + 1) % r.length]; k.quad("paint #c9b48c", [...a, z + 10.6], [...b, z + 10.6], [...b, z + h(...b)], [...a, z + h(...a)]); }); k.area("dull #a49a8a", r, 0, { level: (x, y) => z + h(x, y), cell: 10 }); }

// ---- The luau halls ----

{ const f = F(-68.6, 30.5, 111.6), L = 50, low = (u0, u1, v0, v1, high) => hall([f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)].map((q) => q.slice(0, 2)), high, { roof: TAN, glass: false }); block(-68.6, 30.5, 111.6, L, 9.6, 5.6, 11.6, { m: "dull #a08c66" }); low(-L / 2 + 1, L / 2 - 5, -13.4, -4.8, 4); low(-L / 2 + 2, L / 2 - 2, 4.8, 9, 3.4); }
// Hale Aloha: plain walls around the seats, under one slanting roof.
{ const z = k.ground(60, -20), v = [[41, -3, 7.8], [57, 9, 6.1], [75, -11, 5.9], [75, -29, 6], [68, -37, 5.4], [47, -48, 6.2], [36, -33, 8.2]], top = [36, -20, z + 9.2]; for (let i = 0; i + 1 < v.length; i++) { const [a, b] = [v[i], v[i + 1]].map((q) => [q[0], q[1], z + q[2]]); k.tri(BROWN[0], b, a, top); k.tri(BROWN[0], a, b, top); k.quad(WALLS, [b[0], b[1], z - 0.4], [a[0], a[1], z - 0.4], a, b); k.quad(WALLS, [a[0], a[1], z - 0.4], [b[0], b[1], z - 0.4], b, a); } }
block(74.5, -58, 62, 16, 6, 3, 5.4, { m: BROWN[0], hip: 2 }); block(84, -47.5, 16, 17, 6, 3, 5.4, { m: BROWN[0], hip: 2 });
// Three round houses joined in a row.
for (const [i, [x, y, r, h]] of [[42.6, -76.6, 6.4, 8.4], [53, -91.6, 6.2, 8.6], [71, -95.6, 6.6, 9.2]].entries()) { const z = k.ground(x, y); k.prism("dull #8d6b4a", gon(x, y, r - 0.3, 16), z - 0.5, z + 3.3); k.skin("dull #a08c66", [[gon(x, y, r, 16), z + 3.3], [gon(x, y, 0.05, 16), z + h]], { base: true }); if (i < 2) { const [a, b] = [[42.6, -76.6], [53, -91.6], [71, -95.6]].slice(i, i + 2); block((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI, hypot(b[0] - a[0], b[1] - a[1]) - 9, 4.6, 3, 5, { m: "dull #a08c66", wall: "dull #8d6b4a" }); } }

// ---- Kitchens and stores behind the trees ----

hall([[-44, -83], [-21, -88.5], [-16, -93], [-29, -150], [-41, -147.5], [-36, -122], [-51, -119]].reverse(), 7.9, { glass: false }); for (const [x, y, L, t] of [[-53, -126, 32, -9], [-64.5, -114, 18, 78]]) block(x, y, t, L, 10.6, 5.2, 11.4, { m: BROWN[0], hip: 4 }); hall([[-73, -140], [-61, -139], [-59, -209], [-75, -211]].reverse(), 3.4, { glass: false }); for (const [x, y, L, t] of [[-67, -175, 62, 86]]) p.roof(F(x, y, t), L, 6, 3.5, 5.6, { m: [BROWN[0]], ...PLAIN, hip: 2 }); block(-74, -90, 87, 19, 7.4, 3.6, 5.6, { m: BROWN[0], hip: 2 }); hall([[-16, -151], [-20, -168], [-8, -171], [-4, -154]].reverse(), 3.9, { glass: false });

// ---- The Hukilau Marketplace ----

for (const [x, y, t, L, W, eave, ridge, hip, wall] of [[58.5, -202, 160.6, 27.5, 18.2, 3.6, 7.8, 8.4, "paint #a9886a"], [55.6, -299, 27, 24, 22, 3.4, 6.8, 10.4, "paint #7f9a8a"], [24, -237.5, 111, 36, 15.5, 4.9, 7.9, 0, "paint #b79a72"], [61.5, -258.5, 92, 40, 31, 3.7, 8.6, 14, "paint #9c7a5c"], [2, -299, 40, 30, 13, 4.8, 8.4, 3, "paint #a98f73"], [15.5, -309, 130, 24, 14, 4.8, 8, 3, "paint #a98f73"]]) block(x, y, t, L, W, eave, ridge, { hip, wall });
hall([[-15, -309], [-26, -315], [-19, -326], [-8, -320]].reverse(), 4, { glass: false });

// ---- Canoes on the shore ----

for (const [i, [x, y, t]] of [[-27, -201, 70], [-33, -206, 80], [-37, -211, 85]].entries()) p.canoe(F(x, y, t, k.ground(x, y) - 0.05), { L: 12, deck: true, seed: i });
void CREAM; void LAWN; void TAU; k.save(out);
