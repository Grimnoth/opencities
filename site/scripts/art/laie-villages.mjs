// The island villages of the Polynesian Cultural Center: the thatched houses of Samoa, Aotearoa, Fiji, Tonga, Tahiti and Hawaiʻi around their lagoon, the moai of Rapa Nui, bridges and canoes.
// The place, size, turn and ridge of every house are measured in the public 2020 laser scan. Walks, bridges, lawns and the lagoon's shore come from OpenStreetMap. Roofs, walls, carvings and canoes follow openly licensed photos on Wikimedia Commons.
// Typical, not recorded: houses that stand under trees in the scan, which bridges are of stone, the planting and the carved patterns.
// The canoe house is newer than December 1990, so it is a plain roof on posts.
//   node site/scripts/art/laie-villages.mjs OUT.glb
import { readFileSync } from "node:fs";
import { strokes } from "./deco-letters.mjs";
import { BAMBOO, CREAM, DARK, DARKROOF, LAVA, OLD, parts, RED, THATCH, WOOD } from "./laie-parts.mjs";
import { inside, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

export const CENTER = ["us/laie", [21.6404, -157.9211]];
const [out] = process.argv.slice(2), { abs, cos, hypot, max, min, PI, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/laie-villages.mjs OUT.glb");
const map = JSON.parse(readFileSync(new URL("./laie-center.json", import.meta.url), "utf8")), k = grounds(...CENTER), p = parts(k), F = p.frame;
const NORTH = -72, wet = (q) => inside(q, map.lagoon) && !map.islands.some((r) => inside(q, r)), LAWN = "dull #5f8a3c", WALK = "stone #c9bda8", REED = ["dull #9a8866", "dull #a8966f", "dull #8b7a5a"], WOVEN = ["dull #7a4c36", "dull #6b4230", "dull #86563d"], CARVED = "paint #7e2a22", CURL = "paint #e6d9b8";

// ---- Lawns, walks and the shore ----

for (const r of map.grass) if (r[0][1] > NORTH && r[0][0] < 85 && !(r[0][0] > 30 && r[0][1] > 180)) k.area(LAWN, r, 0.05, { cell: 5 });
for (const r of [[[-110, 175], [-96, 172], [-96, 158], [-86, 153], [-100, 152], [-104, 158], [-103, 170]], [[-68, 112], [-55, 122], [-44, 121], [-42, 112], [-52, 100], [-72, 98]], [[-43, 328], [-32, 330], [-20, 322], [-20, 296], [-30, 288], [-36, 300]], [[-103, 262], [-90, 260], [-90, 240], [-112, 240], [-113, 262]], [[-64, 226], [-44, 238], [-34, 226], [-40, 208], [-58, 206], [-66, 212]], [[-2, 92], [-20, 92], [-19, 76], [-4, 72], [0, 82]], [[20, 172], [10, 162], [20, 152], [30, 160]]]) k.area(LAWN, r, 0.05, { cell: 5 });
for (const q of map.paths) if (q.every((e) => e[1] > NORTH)) { if (map.bridges.some((b) => b.ring.every((e, i) => q[i] && hypot(e[0] - q[i][0], e[1] - q[i][1]) < 0.3))) continue; k.walk(q, 3, { m: WALK, h: 0.08, joint: "stone #b3a893", every: 3 }); for (const [i, [x, y]] of k.spots(q, 13, 5).entries()) if (!wet([x + 2, y + 2])) k.bollard(x + 1.9, y + 1.4, { m: i % 2 ? WOOD : DARK }); }
const shore = (ring) => { let line = []; const end = () => { if (line.length > 1) p.rocks(line, { high: 0.55, wide: 0.95, size: 1.3 }); line = []; }; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], L = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 1.5); for (let j = 0; j < n; j++) { const q = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n], over = map.bridges.some(({ ring: r, wide }) => { const [s, e] = r, l = hypot(e[0] - s[0], e[1] - s[1]), t = ((q[0] - s[0]) * (e[0] - s[0]) + (q[1] - s[1]) * (e[1] - s[1])) / l; return t > -2 && t < l + 2 && abs((q[0] - s[0]) * (e[1] - s[1]) - (q[1] - s[1]) * (e[0] - s[0])) / l < wide / 2 + 0.4; }); if (q[1] < NORTH || over) end(); else line.push(q); } } end(); };
shore(map.lagoon); for (const r of map.islands) shore(r);
for (const [i, b] of map.bridges.entries()) if (b.ring[0][1] > NORTH) { const [a, c] = b.ring, l = hypot(c[0] - a[0], c[1] - a[1]), e = 2.2 / l, x = (t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; p.bridge(x(-e), x(1 + e), b.wide + 0.4, { stone: i % 3 === 1, rise: 1.2 }); }
/** Plants in a loose bed around a house. */
const garden = (f, L, W, seed, { gap = [] } = {}) => { for (let i = 0; i < (L + W) * 0.9; i++) { const t = roll(seed * 3 + i), side = Math.floor(roll(seed + i * 7) * 4), u = side % 2 ? (side === 1 ? 1 : -1) * (L / 2 + 1.1) : (t - 0.5) * L, v = side % 2 ? (t - 0.5) * W : (side ? 1 : -1) * (W / 2 + 1.1); if (gap.includes(side) && abs(side % 2 ? v : u) < 1.8) continue; const [x, y] = f(u + roll(i) * 0.6, v + roll(i * 2) * 0.6); if (wet([x, y])) continue; const q = roll(seed * 5 + i * 3); if (q < 0.4) p.leaves(x, y, { high: 0.9 + q, m: ["paint #4c7a35", "paint #7a2f3c", "paint #8aa03e"][i % 3] }); else k.bush(x, y, 0.5 + 0.3 * q, 0.6 + 0.5 * q, ["paint #456b34", "paint #5f8438", "paint #3b5f30"][i % 3], { sides: 7, rings: 3 }); } };
/** The name of an island on a wooden sign. */
const sign = (x, y, turn, word) => { const f = F(x, y, turn), L = word.length * 0.36 + 0.8; for (const u of [-L / 2, L / 2]) f.lathe(WOOD, u, 0, [[0.1, -0.3], [0.09, 3]], 7); f.box(DARK, 0, 0, L + 0.5, 0.12, 2.1, 2.75); f.box(WOOD, 0, 0, L + 0.7, 0.16, 2.95, 3.08); f.box("paint #9c4a2a", 0, 0, 1.3, 0.08, 0.8, 1.9); for (const s of [1, -1]) strokes(k, CREAM, word, 0.4, (u, z) => f(s * u, -0.08 * s, 2.23 + z), { gap: 0.2, thick: 0.17 }); };

// ---- Samoa ----

{ const f = F(36, 22.5, 165); p.wall([f(-14.6, -6.6), f(14.6, -6.6), f(14.6, 6.6), f(-14.6, 6.6)].map((q) => q.slice(0, 2)), f.z - 0.4, f.z + 0.45, { closed: true, m: LAVA }); k.flat("stone #b7a98f", [f(-14.6, -6.6), f(14.6, -6.6), f(14.6, 6.6), f(-14.6, 6.6)].map((q) => q.slice(0, 2)), f.z + 0.46); p.fale(f.at(0, 0, 0, 0.45), 29.5, 12.8, 3.5, 9.9, { swell: 0.75, posts: 2.1, postM: "dull #7a4a30" }); garden(f, 31, 14.5, 3); for (const u of [-9, -4, 4, 9]) f.box(WOOD, u, 0, 3, 0.5, 0.85, 0.95); }
{ const f = F(62, 31, 0); p.wall(p.gon(62, 31, 6.4, 20), f.z - 0.4, f.z + 0.4, { closed: true }); k.flat("stone #b7a98f", p.gon(62, 31, 6.4, 20), f.z + 0.41); p.fale(f.at(0, 0, 0, 0.4), 12.4, 12.3, 3.1, 8.5, { swell: 0.7, posts: 2, postM: "dull #7a4a30", n: 11 }); garden(f, 13, 13, 5); }
{ const f = F(61, 64, 118); p.fale(f.at(0, 0, 0, 0.3), 15.4, 9.2, 3.6, 10.2, { swell: 0.6, posts: 1.9 }); p.rocks([[-1, 0]].flatMap(() => [f(-7.5, -4.9), f(7.5, -4.9)].map((q) => q.slice(0, 2))), { high: 0.4 }); garden(f, 16, 10, 7); }
{ const f = F(14.6, 41, 33); p.fale(f.at(0, 0, 0, 0.2), 15.2, 8.7, 2.9, 7, { swell: 0.55, posts: 1.9 }); garden(f, 16, 9.5, 9); }
{ const f = F(78, 24, 80); p.hut(f, 11, 5.6, 2.6, { doors: [2], m: REED }); p.roof(f, 11, 5.6, 2.6, 6, { hip: 1.6 }); garden(f, 12, 7, 11, { gap: [2] }); }

// ---- Aotearoa ----

/** The front of a Māori house: a deep porch between carved boards of red. */
function carvedHouse(f, L, W, eave, ridge, { porch = 3.4, figure = true, back = OLD } = {}) {
  const w = W / 2, l = L / 2, slope = (ridge - eave) / w; p.roof(f, L, W, eave, ridge, { m: back, over: 0.8, ends: 0.1, course: 0.7, piece: 1.3 });
  p.reeds(f(-l + 0.2, -w + 0.3, 0), f(l - porch, -w + 0.3, 0), eave, { m: ["dull #40302a", "dull #4a3830", "dull #372924"], step: 0.6 }); p.reeds(f(l - porch, w - 0.3, 0), f(-l + 0.2, w - 0.3, 0), eave, { m: ["dull #40302a", "dull #4a3830", "dull #372924"], step: 0.6 });
  for (const [u, dir, m] of [[l - porch, 1, ["paint #e9dcbf", "paint #e4d5b4"]], [-l + 0.2, -1, ["paint #e9dcbf", "paint #dfcfab"]]]) { const n = 14, at = (i) => -w + 0.3 + ((W - 0.6) * i) / n, h = (v) => eave + (w - abs(v)) * slope - 0.1; for (let i = 0; i < n; i++) { const [a, b] = [at(i), at(i + 1)], q = [[u, a, 0], [u, b, 0], [u, b, h(b)], [u, a, h(a)]]; f.quad(m[i % 2], ...(dir > 0 ? q : q.reverse())); } }
  const u0 = l - porch + 0.04; f.quad("dull #241a16", [u0, -0.75, 0.15], [u0, 0.75, 0.15], [u0, 0.75, 2.3], [u0, -0.75, 2.3]); f.quad("glass #3b4a50", [u0, 1.9, 0.9], [u0, 3.5, 0.9], [u0, 3.5, 2.1], [u0, 1.9, 2.1]); f.box(CARVED, u0 + 0.08, 0, 0.2, 2.6, 2.3, 2.75); f.box(CARVED, u0 + 0.08, 2.7, 0.2, 2.2, 2.1, 2.5); for (const v of [-0.85, 0.85, 1.8, 3.6]) f.box(CARVED, u0 + 0.06, v, 0.14, 0.18, v > 1 ? 0.8 : 0, 2.3);
  f.box("stone #b9ad98", l - porch / 2, 0, porch, W - 0.4, -0.3, 0.16); for (const v of [-1, 1]) { f.box(CARVED, l - 0.1, v * (w * 0.55 + 0.6), 0.3, w * 0.9 - 1.2, 0.1, 0.75); f.box(CURL, l + 0.06, v * (w * 0.55 + 0.6), 0.03, w * 0.9 - 1.5, 0.3, 0.5); }
  // The boards along the gable, the posts that carry them, and curls of cream on both.
  for (const s of [-1, 1]) { const q = (t, o, h) => [l + 0.25 + o, s * (w + 0.75) * (1 - t), eave - 0.75 * slope + (w + 0.75) * slope * t + h], n = 16; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, v = [q(a, 0, -0.35), q(b, 0, -0.35), q(b, 0, 0.35), q(a, 0, 0.35)]; f.quad(CARVED, ...(s < 0 ? v : v.reverse())); f.bar(i % 2 ? CURL : "paint #5d1c17", q(a + 0.01, 0.03, 0.18), q(b - 0.015, 0.03, -0.16), 0.09, 0.03); } f.bar(CARVED, q(0, -0.12, 0.35), q(1, -0.12, 0.35), 0.35, 0.12); f.box(CARVED, l + 0.2, s * (w - 0.1), 0.32, 0.75, -0.2, eave + 0.1); for (let i = 0; i < 6; i++) f.box(i % 2 ? CURL : "paint #5d1c17", l + 0.38, s * (w - 0.1), 0.05, 0.4, 0.2 + i * 0.4, 0.42 + i * 0.4); }
  f.box(CARVED, l + 0.3, 0, 0.3, 0.7, ridge - 0.5, ridge + 0.75); f.box(CURL, l + 0.47, 0, 0.03, 0.35, ridge - 0.1, ridge + 0.1); for (let i = 1; i < 7; i++) { const v = -w + (W * i) / 7, h = eave + (w - abs(v)) * slope - 0.2; f.bar(i % 2 ? CREAM : CARVED, [l - porch, v, h], [l + 0.1, v, h], 0.12); } if (figure) f.box(CARVED, l + 0.3, 0, 0.26, 0.4, ridge + 0.7, ridge + 1.7);
}
carvedHouse(F(-1.2, 155, -50), 26.5, 15, 3.4, 8.2); carvedHouse(F(29, 147.4, 228.7), 14, 11, 2.9, 6.5, { porch: 2.4, figure: false });
{ const f = F(-25, 171, 46); p.hut(f, 15, 6.6, 2.7, { doors: [0], m: ["dull #4d3a30", "dull #57443a", "dull #433229"] }); p.roof(f, 16, 7.4, 2.7, 5.6, { m: OLD }); garden(f, 16, 7.5, 13, { gap: [0] }); }
// The long house of the war canoe, open on its sides.
{ const f = F(-33.5, 153, 103); p.posts(f, 16.5, 5.4, 2.8, { m: CARVED }); p.roof(f, 17, 6, 2.8, 5, { m: OLD }); const g = f.at(0, 0, 0, 0.35); p.hull(g, 14.5, 1.2, 0.8, { m: CARVED, trim: CURL }); g.box(CARVED, 7.4, 0, 0.18, 0.3, 0.7, 2.6); g.box(CURL, 7.52, 0, 0.05, 0.16, 1, 2.4); g.box(CARVED, -7.4, 0, 0.18, 0.26, 0.7, 3.4); }
{ const f = F(-8.4, 126.4, 171); p.hut(f, 11, 5.4, 2.6, { doors: [0], m: ["dull #6b4a38", "dull #7a5643"] }); p.roof(f, 12, 6.2, 2.6, 5, { m: OLD }); }
// Storehouses on legs, carved all over.
for (const [x, y, t, L, W, h] of [[6.6, 114.4, 131.4, 3.6, 2.6, 1.3], [11, 117, 140, 1.5, 1.2, 2.1], [2.4, 111, 125, 1.3, 1.3, 1.9]]) { const f = F(x, y, t - 90); for (const u of [-1, 1]) for (const v of [-1, 1]) f.lathe(CARVED, (u * L) / 2.6, (v * W) / 2.6, [[0.13, -0.3], [0.1, h]], 7); f.box(CARVED, 0, 0, L, W, h, h + 0.22); f.box("paint #8f342a", 0, 0, L * 0.84, W * 0.84, h + 0.22, h + 1.5); p.roof(f.at(0, 0, 0, h), L, W, 1.4, 1.4 + W * 0.42, { m: ["paint #8a3a2d", "paint #7a3026"], over: 0.3, ends: 0.3, ragged: 0, cap: false }); for (const s of [-1, 1]) for (const q of [-1, 1]) f.bar(CURL, [(s * L) / 2 + s * 0.32, q * W * 0.55, h + 1.3], [(s * L) / 2 + s * 0.32, 0, h + 1.5 + W * 0.44], 0.1, 0.16); for (let i = 0; i < 4; i++) f.box(CURL, L / 2 - 0.25 - i * 0.55, -W * 0.43, 0.25, 0.03, h + 0.5, h + 1.2); }
{ const f = F(36, 120.5, 0); p.posts(f, 5, 5, 2.6, { m: WOOD }); p.fale(f, 7, 6.9, 2.6, 4.6, { swell: 0.2, m: OLD }); } { const f = F(35.5, 165.5, 107); f.box("dull #57463a", 0, 0, 13, 5, -0.3, 2.9); p.roof(f, 13.4, 5.4, 2.9, 4, { m: DARKROOF, ragged: 0 }); }

// ---- Fiji ----

/** A Fijian house: walls of reeds under a grid of poles, on a bank of stones, with the ridge pole sticking out. */
const bure = (f, L, W, eave, ridge, hip, seed, base = 0.7) => { const r = (e) => [f(-L / 2 - e, -W / 2 - e), f(L / 2 + e, -W / 2 - e), f(L / 2 + e, W / 2 + e), f(-L / 2 - e, W / 2 + e)].map((q) => q.slice(0, 2)); p.wall(r(0.9), f.z - 0.4, f.z + base, { closed: true }); k.flat("stone #8b8174", r(0.9), f.z + base + 0.01); const g = f.at(0, 0, 0, base); p.hut(g, L, W, eave - base, { doors: [0, 2], m: ["dull #8d8372", "dull #7d7463", "dull #99907d"], lattice: 0.62, pole: "dull #55483b" }); p.roof(g, L, W, eave - base, ridge - base, { hip, over: 0.8, m: [...THATCH, "dull #7f7259"] }); g.bar(DARK, [-L / 2 + hip - 1.3, 0, ridge - base + 0.25], [L / 2 - hip + 1.3, 0, ridge - base + 0.25], 0.24); for (const s of [-1, 1]) f.box("stone #9c917f", 0, s * (W / 2 + 1.5), 1.8, 1, -0.2, base * 0.55); garden(f, L + 2.4, W + 2.4, seed, { gap: [0, 2] }); };
bure(F(-61.3, 220.3, 46.5), 12.4, 8, 3.2, 8.6, 3.6, 17); bure(F(-72.6, 208.6, 137.6), 14, 6.6, 3, 6.7, 1, 19); bure(F(-35.2, 215.2, 53), 12.8, 7.6, 3.2, 8.7, 3.4, 23);
// The spirit house: a steep tower of thatch on a high stone platform.
{ const f = F(-48.6, 212.6, 20), r = (e) => [f(-e, -e), f(e, -e), f(e, e), f(-e, e)].map((q) => q.slice(0, 2)); p.wall(r(4.6), f.z - 0.4, f.z + 0.95, { closed: true, thick: 0.9 }); k.flat("stone #7f7669", r(4.6), f.z + 0.96); p.wall(r(3.5), f.z + 0.9, f.z + 1.85, { closed: true, thick: 0.9 }); k.flat("stone #7f7669", r(3.5), f.z + 1.86); for (let i = 0; i < 6; i++) f.box("stone #857b6c", 0, -5.9 + i * 0.42, 1.6, 0.5, -0.2, 0.3 * (i + 1)); const g = f.at(0, 0, 0, 1.86); p.hut(g, 4.6, 4.6, 2.3, { doors: [0], m: ["dull #a08f70", "dull #917f61"], lattice: 0.5, pole: "dull #55483b" });
  const line = [[2.95, 2.1], [2.5, 4.2], [2.05, 6.4], [1.6, 8.6], [1.2, 10.7]]; for (let i = 0; i + 1 < line.length; i++) { const [[a, z0], [b, z1]] = [line[i], line[i + 1]], q = (s, z) => [[-s, -s * 0.94, z], [s, -s * 0.94, z], [s, s * 0.94, z], [-s, s * 0.94, z]], A = q(a, z0), B = q(b, z1); for (let j = 0; j < 4; j++) p.sheet(THATCH, g(...A[j]), g(...A[(j + 1) % 4]), g(...B[(j + 1) % 4]), g(...B[j]), { course: 0.45, piece: 0.7, under: i ? undefined : DARK }); } g.box(THATCH[1], 0, 0, 2.3, 2.1, 10.6, 10.9); g.bar(DARK, [-2.2, 0, 10.98], [2.2, 0, 10.98], 0.2); for (const u of [-2.2, 2.2]) g.lathe("paint #e9e4d6", u, 0, [[0.12, 10.86], [0.16, 10.98], [0.02, 11.12]], 7); garden(f, 10, 10, 29, { gap: [0] }); }

// ---- Tonga ----

{ const f = F(-100.7, 142.3, 157); p.fale(f, 24.4, 12, 3.3, 10.6, { swell: 0.28, m: OLD, posts: 2.6, wall: ["dull #8a6a4c", "dull #7a5c41", "dull #96755a"] }); garden(f, 26, 13.5, 31); } for (const [x, y, t] of [[-107, 179, 52], [-109, 163, 98]]) { const f = F(x, y, t); p.fale(f, 14.6, 8.2, 2.8, 7, { swell: 0.25, m: OLD, posts: 2.2, wall: ["dull #8a5a42", "dull #7a4d38"] }); p.rocks([f(-7.8, -5), f(7.8, -5)].map((q) => q.slice(0, 2)), { high: 0.6 }); garden(f, 15.5, 9.5, x); }
{ const f = F(-72.6, 144.6, 82); p.posts(f, 11, 7.2, 2.8); p.roof(f, 11.4, 7.8, 2.8, 6, { hip: 2.2, m: OLD }); for (let i = 0; i < 4; i++) f.box(WOOD, -4 + i * 2.6, 0, 0.45, 5, 0.42, 0.5); }
// The drum stage, with its two great drums, and benches for those who watch.
{ const f = F(-84, 121.5, 80); f.box("paint #4c7d4a", 0.5, 0, 9.5, 8.4, -0.3, 0.5); p.posts(f.at(0, 0, 0, 0.5), 6.6, 6.6, 3, { m: BAMBOO, every: 6.6 }); p.roof(f.at(0, 0, 0, 0.5), 7.6, 7.6, 3, 5.6, { hip: 3, m: THATCH }); for (const v of [-1.6, 1.4]) { f.lathe("paint #d9c9a4", 2, v, [[0.5, 1], [0.6, 1.4], [0.55, 1.95]], 12); f.lathe("paint #efe6cf", 2, v, [[0.55, 1.95], [0.02, 1.96]], 12); for (let i = 0; i < 6; i++) f.bar("paint #7c2a22", [2 + 0.61 * cos(i * 1.05), v + 0.61 * sin(i * 1.05), 1.05], [2 + 0.58 * cos(i * 1.05 + 0.5), v + 0.58 * sin(i * 1.05 + 0.5), 1.9], 0.06); f.box(RED, 2, v, 0.9, 0.9, 0.5, 1); } for (let r = 0; r < 4; r++) for (const v of [-2.6, 2.6]) { f.box(WOOD, 8 + r * 1.5, v, 0.5, 4.4, 0.4, 0.48); } }
{ const f = F(-75, 117, 40); p.posts(f, 10, 7, 2.7); p.roof(f, 10.4, 7.4, 2.7, 5.4, { hip: 2, m: OLD }); const g = F(-62.7, 116.2); g.lathe(WOOD, 0, 0, [[0.12, -0.3], [0.1, 2.6]], 7); p.fale(g, 4.2, 4.1, 2.4, 3.6, { swell: 0.1 }); }

// ---- Tahiti ----

{ const f = F(-129, 246.2, 99.5), L = 20, W = 14; p.hut(f, L, W, 3.1, { doors: [1, 0], m: WOVEN, lattice: 1.1, pole: "dull #3e2a20" }); p.roof(f, L, W, 3.1, 7.7, { m: OLD, over: 1.1, ends: 1.3, gable: WOVEN[1] }); for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) f.bar("dull #3e2a20", [s * (L / 2 + 0.06), i * 2.6, 3.1], [s * (L / 2 + 0.06), i * 1.2, 7.7 - abs(i) * 0.85], 0.12); garden(f, 22, 16, 37, { gap: [1, 0] }); }
{ const f = F(-122, 268, 52); p.fale(f, 11, 5, 2.4, 6, { swell: 0.35, wall: ["dull #9a7a4e", "dull #8a6b42"], posts: 0 }); garden(f, 12, 6, 41); } { const f = F(-107.5, 250, 8); p.posts(f, 11, 9, 2.7, { every: 3.6 }); f.box("dull #7a6448", 0, 0, 12, 10, 2.8, 2.92); for (let i = 0; i < 12; i++) f.box("dull #5f4a35", -5.6 + i, 0, 0.14, 10.6, 2.92, 3.08); }
sign(-96, 262, 180, "TAHITI");

// ---- Hawaiʻi ----

/** A Hawaiian house, thatched down to the ground. */
const hale = (f, L, W, eave, ridge, { round = false, seed = 1, stone = 0 } = {}) => { if (stone) { const r = [f(-L / 2, -W / 2), f(L / 2, -W / 2), f(L / 2, W / 2), f(-L / 2, W / 2)].map((q) => q.slice(0, 2)); p.wall(r, f.z - 0.4, f.z + stone, { closed: true, thick: 0.8 }); } if (round) { const n = 7, g = (i) => { const a = (i / n) * PI * 0.5; return [(W / 2) * cos(a) ** 0.7, eave * 0.2 + (ridge - eave * 0.2) * sin(a)]; }; for (let i = 0; i < n; i++) { const [a, z0] = i ? g(i) : [W / 2, 0], [b, z1] = g(i + 1); p.sheet(THATCH, f(-L / 2, -a, z0), f(L / 2, -a, z0), f(L / 2, -b, z1), f(-L / 2, -b, z1), { course: 9, piece: 0.9 }); p.sheet(THATCH, f(L / 2, a, z0), f(-L / 2, a, z0), f(-L / 2, b, z1), f(L / 2, b, z1), { course: 9, piece: 0.9 }); for (const s of [-1, 1]) { const v = [f((s * L) / 2, -a, z0), f((s * L) / 2, a, z0), f((s * L) / 2, b, z1), f((s * L) / 2, -b, z1)]; k.quad(THATCH[i % 4], ...(s > 0 ? v : v.reverse())); } } f.bar(THATCH[1], [-L / 2 - 0.1, 0, ridge], [L / 2 + 0.1, 0, ridge], 0.6, 0.3); } else { p.hut(f, L - 0.6, W - 0.6, eave, { doors: [], m: THATCH, step: 0.7 }); p.roof(f, L, W, eave, ridge, { over: 0.35, ends: 0.35, gable: THATCH[1] }); }
  for (const [u, v, w, d] of [[0, -W / 2 - 0.12, 1.2, 0.2]]) { f.box("dull #1d1713", u, v, w, d, 0, 1.75); f.box("dull #6b5136", u, v, w + 0.3, d + 0.06, 1.75, 1.9); } garden(f, L + 0.6, W + 0.6, seed, { gap: [0] }); };
hale(F(-13, 277, 60), 11.5, 6.2, 1.5, 7.5, { seed: 43, stone: 1.4 }); hale(F(-14.7, 305.3, -88), 9.6, 4.9, 1.6, 6, { round: true, seed: 47 }); hale(F(-14, 295.4, -88), 8.8, 4.8, 2.2, 5, { seed: 53 }); hale(F(-17, 241.4, 20), 7.6, 4.8, 2, 6, { seed: 59 });
{ const f = F(-88, 307, 127); p.posts(f, 7.6, 7, 2.2, { every: 3.8 }); p.roof(f, 8.4, 8, 2.2, 4.6, { hip: 3.6 }); } { const f = F(-34, 53, 92); p.posts(f, 14, 10.4, 2.9); p.roof(f, 14.6, 11.2, 2.9, 7.6, { hip: 2.6 }); for (let i = 0; i < 6; i++) for (const v of [-2.4, 2.4]) { f.box(WOOD, -5 + i * 1.7, v, 0.45, 3.8, 0.42, 0.5); f.box(WOOD, -5.2 + i * 1.7, v, 0.08, 3.8, 0.5, 0.9); } garden(f, 15, 12, 61, { gap: [0, 2] }); }
{ const f = F(-67, 84.6, 0); p.hut(f, 13, 8.4, 2.8, { doors: [0], m: WOVEN, lattice: 1 }); p.roof(f, 14, 9.6, 2.8, 6.2, { hip: 2, m: OLD }); garden(f, 15, 10.6, 67, { gap: [0] }); }
// The canoe house, with a voyaging canoe under its great roof.
{ const f = F(-24, 363.2, 16.3); p.posts(f, 25, 12, 3.4, { every: 8.4, r: 0.2 }); p.roof(f, 26.5, 14, 3.4, 12.2, { over: 0.3, ends: 0.3, m: [THATCH[0]], course: 99, piece: 999, ragged: 0, lift: 0, cap: false }); const g = f.at(0, 0, 0, 0.6); for (const v of [-1.7, 1.7]) p.hull(g, 17.5, 1.3, 1.2, { v, m: "paint #6b3a22", trim: "paint #d8b06a" }); g.box("dull #a87f52", 0, 0, 9.5, 4.8, 1.15, 1.3); g.box("dull #8a6640", -1.5, 0, 3.4, 2.4, 1.3, 2.5); for (const u of [2.8, -3.6]) g.lathe(WOOD, u, 0, [[0.12, 1.3], [0.08, 8]], 7); for (const u of [-6, 0, 6]) for (const v of [-1.7, 1.7]) f.box(WOOD, u, v, 0.4, 1.4, -0.2, 0.62); }
{ const f = F(-11.8, 349, 93); f.box("dull #6b5136", 0, 0, 12, 6.4, -0.3, 3.1); f.box(OLD[1], 0, 0, 13.4, 7.6, 3.1, 3.35); } { const f = F(-77, 332, 11); p.posts(f, 13, 8.4, 2.9); p.roof(f, 13.8, 9.4, 2.9, 5, { hip: 2.4 }); }
sign(-24, 291, 60, "HAWAII");

// ---- Rapa Nui ----

{ const f = F(-9.5, 97.5, 172); p.wall([f(-7.2, -1.3), f(7.2, -1.3), f(7.2, 1.3), f(-7.2, 1.3)].map((q) => q.slice(0, 2)), f.z - 0.4, f.z + 1.35, { closed: true, m: ["stone #45403c", "stone #524c47", "stone #3a3633"], thick: 0.9 }); k.flat("stone #4a4541", [f(-7.2, -1.3), f(7.2, -1.3), f(7.2, 1.3), f(-7.2, 1.3)].map((q) => q.slice(0, 2)), f.z + 1.34); p.wall([f(-8.6, 3), f(8.6, 3)].map((q) => q.slice(0, 2)), f.z - 0.3, f.z + 0.5, { m: ["stone #6a5f54", "stone #75695d"] }); for (let i = 0; i < 6; i++) p.moai(f.at(-5.7 + i * 2.28, 0, 90, 1.35), { high: 2.9 + 0.5 * roll(i * 3.7), hat: i !== 1 }); garden(f, 17, 5, 71); const g = F(-3.5, 80, 60); p.moai(g, { high: 2.4, hat: false }); }

// ---- On the water ----

for (const [i, [x, y, t, n]] of [[-15, 30, 88, 8], [-55, 172, 60, 7], [-77, 262, 95, 8], [-20, 118, 145, 6], [-8, -12, 100, 0], [-13, 4, 92, 0], [-61, 345, 80, 0], [-64.5, 351, 85, 6]].entries()) p.canoe(F(x, y, t, k.ground(x, y) - 0.05), { seed: i + 2 });
{ const f = F(-46, 160, 70, k.ground(-46, 160) - 0.05); p.canoe(f, { L: 12, deck: true }); }
void max; void min; k.save(out);
