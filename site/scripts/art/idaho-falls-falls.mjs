// The Idaho Falls: the Snake River running over its long low dam in a thin sheet, onto a shelf of dark basalt with boulders, driftwood and willows.
// The crest has its line from OpenStreetMap. The water's level, the shelf and every drop are measured in the public 2023 laser scan (US Geological Survey 3DEP, ID_SouthernGaps_1_D23).
// The look of the water and the rocks follows the openly licensed photos that places/us/idaho-falls/SOURCES.md lists. Single boulders, logs and bushes are typical, not recorded.
//   node site/scripts/art/idaho-falls-falls.mjs OUT.glb   after idaho-falls-river.mjs
import { readFileSync } from "node:fs";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { EMPTY, readScan, scansFor } from "../../../packages/opencities/src/builder/scan.mjs";
import { AT, DAM, LEVEL } from "./idaho-falls-dam.mjs";
import { roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { PI, abs, cos, floor, hypot, max, min, sin } = Math, TAU = 2 * PI, R = 330, n = 2 * R;
if (!out) throw new Error("Say where to save it: node site/scripts/art/idaho-falls-falls.mjs OUT.glb");
const k = grounds("us/idaho-falls", AT), json = (f) => JSON.parse(readFileSync(new URL(`../../../places/us/idaho-falls/${f}`, import.meta.url), "utf8")), [EAST, NORTH] = k.center;
const river = json("scene.json").water.map((w) => { const r = []; for (let i = 0; i + 1 < w.length; i += 2) r.push([w[i] / 2 - EAST, w[i + 1] / 2 - NORTH]); return r; }), wet = (p) => river.some((r) => inside(p, r));
const scan = await readScan((await scansFor(AT, R))[0], AT, R, { depth: 12 }), raw = (x, y) => { let low = null; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = scan.ground[(R - 1 - floor(y) + b) * n + floor(x) + R + a]; if (v !== undefined && v !== EMPTY) { if (low === null) low = v / 10; if (!a && !b) return v / 10; } } return low; };
// Heights over the sea become heights over the model's own zero, from a spot in the calm water above the dam.
const UP = k.ground(110, 60) - LEVEL, L = LEVEL + UP;
const TOP = "metal #34525f", SHEER = ["dull #7b8b86", "dull #8a9994", "dull #6d7c76", "dull #9aa8a4"], WHITE = ["paint #eef3f4", "paint #e2eaec", "paint #f5f8f8", "paint #d3dee1"], ROCK = ["dull #6b655c", "dull #5e5952", "dull #787166", "dull #544f49", "dull #857c6d"], CONCRETE = "concrete #8f8b81", BRUSH = ["paint #7f8a4c", "paint #6d7c45", "paint #93934f", "paint #5f7142"];

const line = []; let walked = 0; for (let i = 0; i + 1 < DAM.length; i++) { const [a, b] = [DAM[i], DAM[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; line.push({ a, b, l, d, n: [d[1], -d[0]], from: walked }); walked += l; }
/** A spot on the crest and `o` meters downstream of it, meeting its neighbors at each bend. */
const P = (s, t, o, z) => { const at = [s.a[0] + s.d[0] * t, s.a[1] + s.d[1] * t], i = line.indexOf(s), e = (j, w) => (line[j] ? [(s.n[0] + line[j].n[0]) / 2, (s.n[1] + line[j].n[1]) / 2, w] : null), near = t < 3 ? e(i - 1, 1 - t / 3) : t > s.l - 3 ? e(i + 1, 1 - (s.l - t) / 3) : null, m = near ? [s.n[0] * (1 - near[2]) + near[0] * near[2], s.n[1] * (1 - near[2]) + near[1] * near[2]] : s.n, q = near ? 1 / max(0.6, hypot(...m)) ** 2 : 1; return [at[0] + m[0] * o * (near ? 1 + (q - 1) * near[2] : 1), at[1] + m[1] * o * (near ? 1 + (q - 1) * near[2] : 1), z]; };
/** How low the river bed lies just below the crest. */
const footAt = (s, t) => { let low = 1e9; for (const o of [3, 5, 7]) { const p = P(s, max(0, min(s.l, t)), o, 0); low = min(low, k.ground(p[0], p[1])); } return min(low, L - 1.1); };

// ---- The dam and the water that runs over it ----
for (const s of line) {
  const N = max(2, Math.round(s.l / 0.62)), dt = s.l / N, foot = []; for (let i = 0; i <= N; i++) foot.push((footAt(s, i * dt - 2) + footAt(s, i * dt) + footAt(s, i * dt + 2)) / 3);
  for (let i = 0; i < N; i++) {
    const [a, b] = [i * dt, (i + 1) * dt], f0 = foot[i], f1 = foot[i + 1], c = s.from + a, r = (j) => roll(c * 1.7 + j * 9.3), F = 0.05 * r(1), G = 0.05 * r(2);
    // Calm water comes up to the crest and bends over it.
    k.quad(TOP, P(s, a, -1.7, L + 0.04), P(s, a, -0.25, L + 0.08), P(s, b, -0.25, L + 0.08), P(s, b, -1.7, L + 0.04)); k.quad(TOP, P(s, a, -0.25, L + 0.09), P(s, a, 0.3, L - 0.02), P(s, b, 0.3, L - 0.02), P(s, b, -0.25, L + 0.09)); k.quad(SHEER[2], P(s, a, 0.3, L - 0.02), P(s, a, 0.6, L - 0.3), P(s, b, 0.6, L - 0.3), P(s, b, 0.3, L - 0.02));
    const drop0 = L - f0, drop1 = L - f1, t0 = 0.42 + 0.12 * r(3), z = (d, f, t) => L - 0.3 - (d - 0.3) * t, o = (t) => 0.6 + 0.75 * t;
    k.quad(SHEER[floor(r(4) * 4)], P(s, a, 0.6, L - 0.3), P(s, a, o(t0) + F, z(drop0, f0, t0)), P(s, b, o(t0) + G, z(drop1, f1, t0)), P(s, b, 0.6, L - 0.3));
    k.quad(WHITE[floor(r(5) * 4)], P(s, a, o(t0) + F, z(drop0, f0, t0)), P(s, a, 1.5 + F, f0 - 0.1), P(s, b, 1.5 + G, f1 - 0.1), P(s, b, o(t0) + G, z(drop1, f1, t0)));
    // Bright threads in front of the sheet.
    for (let j = 0; j < 2; j++) { const u = a + dt * (0.15 + 0.7 * r(6 + j)), w = 0.03 + 0.05 * r(8 + j), t1 = 0.04 + 0.3 * r(10 + j), t2 = 0.6 + 0.4 * r(12 + j), d = (drop0 + drop1) / 2, y = (t) => L - 0.3 - (d - 0.3) * t; k.quad(WHITE[j * 2], P(s, u - w, o(t1) + 0.05, y(t1)), P(s, u - w, o(t2) + 0.09, y(t2)), P(s, u + w, o(t2) + 0.09, y(t2)), P(s, u + w, o(t1) + 0.05, y(t1))); }
    // Foam where it lands: low heaps, and torn streaks that drift away.
    if (i % 2 === 0) { const q = P(s, a, 2.1 + 0.8 * r(14), 0), h = min(0.75, 0.22 + drop0 * 0.09) * (0.7 + 0.6 * r(15)), rad = 0.65 + 0.5 * r(16), g = f0 - 0.1, ringAt = (e, y) => [Array.from({ length: 7 }, (_, v) => { const an = (v / 7) * TAU, w = rad * e * (0.8 + 0.4 * roll(c + v * 3.1)); return [q[0] + w * cos(an), q[1] + w * sin(an)]; }), g + y]; k.skin(WHITE[floor(r(17) * 3)], [ringAt(1.2, 0), ringAt(1, h * 0.6), ringAt(0.55, h), ringAt(0.1, h * 1.1)]); }
    // One broad white apron with a ragged edge, and flecks that drift away from it.
    const G2 = (o, u, h) => { const p = P(s, u, o, 0); return [p[0], p[1], max(k.ground(p[0], p[1]), min(f0, f1) - 0.1) + h]; }, reach = (q) => 4.2 + 2.6 * roll(q * 2.31) * (0.5 + 0.5 * sin(q * 0.37)) + 1.4 * roll(q * 7.7), A = reach(s.from / dt + i), B = reach(s.from / dt + i + 1);
    k.quad(WHITE[floor(r(22) * 3)], G2(1.2, a, 0.24), G2(3, a, 0.2), G2(3, b, 0.2), G2(1.2, b, 0.24)); k.quad(WHITE[1 + 2 * floor(r(23) * 2)], G2(3, a, 0.2), G2(A, a, 0.13), G2(B, b, 0.13), G2(3, b, 0.2));
    if (i % 3 === 0) { const o0 = A + 0.8 + 5 * r(18), w = 0.25 + 0.6 * r(20), v = 0.18 + 0.3 * r(19); if (wet(P(s, a, o0 + 1, 0))) k.quad(["paint #c4d5da", "paint #a9c0c8"][i % 2], G2(o0, a - w, 0.12), G2(o0 + v, a - w * 0.2, 0.12), G2(o0 + v * 0.6, a + w, 0.12), G2(o0 - v, a + w * 0.3, 0.12)); }
  }
}
{ // The concrete pier in the northern arm, and the dam's end at the west bank.
  const s = line[0], put = (t0, t1, o0, o1, z1) => { const f = footAt(s, t0) - 0.5, r = [[t0, o0], [t1, o0], [t1, o1], [t0, o1]].map(([t, o]) => P(s, t, o, 0).slice(0, 2)), area = r.reduce((v, p, i) => { const q = r[(i + 1) % 4]; return v + p[0] * q[1] - q[0] * p[1]; }, 0); k.prism(CONCRETE, area < 0 ? r.reverse() : r, f, z1); };
  put(17.6, 18.8, -1.6, 3.6, L + 1.15); put(-2.5, 0.6, -2, 4, L + 0.8);
}

// ---- The basalt shelf below the falls ----
const side = ([x, y]) => { let best = 1e9, v = 1; for (const s of line) { const t = max(0, min(s.l, (x - s.a[0]) * s.d[0] + (y - s.a[1]) * s.d[1])), d = hypot(s.a[0] + s.d[0] * t - x, s.a[1] + s.d[1] * t - y); if (d < best) { best = d; v = (x - s.a[0]) * s.n[0] + (y - s.a[1]) * s.n[1] > 0 ? 1 : -1; } } return best * v; };
const STEP = 2, stone = new Map(), key = (i, j) => `${i},${j}`, heightAt = (i, j) => { const id = key(i, j); if (stone.has(id)) return stone.get(id); const x = i * STEP, y = j * STEP, d = side([x, y]); let h = null; if (d > 1.9 && d < 95 && y > -285 && wet([x, y])) { const v = raw(x, y); if (v !== null && v > 1427.35 && v < LEVEL - 0.2) h = max(v + UP, k.ground(x, y)) + 0.1 + 0.28 * (roll(i * 7.7 + j * 3.1) - 0.35); } stone.set(id, h); return h; }, tops = [];
for (let i = -90; i < 60; i++) for (let j = -145; j < 122; j++) {
  const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a * STEP, b * STEP, heightAt(a, b)]), have = c.filter((p) => p[2] !== null); if (have.length < 3) continue;
  const m = ROCK[floor(roll(i * 5.3 + j * 11.9) * 5)], m2 = ROCK[floor(roll(i * 8.1 + j * 2.7) * 5)]; if (have.length === 4) { k.tri(m, c[0], c[1], c[2]); k.tri(m2, c[0], c[2], c[3]); tops.push(c[0]); } else k.tri(m, ...have);
}
function boulder(x, y, z, r, seed) { const m = ROCK[floor(roll(seed) * 5)], ringAt = (e, h) => [Array.from({ length: 7 }, (_, v) => { const a = (v / 7) * TAU + seed, w = r * e * (0.72 + 0.55 * roll(seed * 3 + v * 7.7)); return [x + w * cos(a), y + w * sin(a) * 0.85]; }), z + h * r]; k.skin(m, [ringAt(0.95, -0.4), ringAt(1.05, 0.15), ringAt(0.85, 0.5 + 0.15 * roll(seed + 5)), ringAt(0.4, 0.72 + 0.2 * roll(seed + 9))]); }
tops.forEach(([x, y, z], i) => {
  const a = roll(i * 3.77), d = side([x, y]); if (a < 0.2) boulder(x + roll(i) * 1.5, y + roll(i * 2.2) * 1.5, z, 0.45 + 1.0 * roll(i * 5.1) ** 2 + (d < 9 && y > 60 ? 0.5 : 0), i);
  else if (a > 0.955 && d > 12) { const q = roll(i * 9.3); for (let j = 0; j < 4; j++) k.bush(x + (roll(i + j * 3) - 0.5) * 3, y + (roll(i * 2 + j * 5) - 0.5) * 3, 0.55 + 0.5 * q, 0.9 + 1.3 * roll(i + j), BRUSH[floor(roll(i * 4 + j) * 4)], { z: z - 0.05, sides: 7, rings: 3 }); }
  else if (a > 0.947 && d > 5) { const t = roll(i * 6.1) * PI, l = 2.5 + 4.5 * roll(i * 2.9), e = [cos(t) * l, sin(t) * l]; k.bar("dull #a39a8a", [x - e[0] / 2, y - e[1] / 2, z + 0.25], [x + e[0] / 2, y + e[1] / 2, z + 0.55], 0.32); k.bar("dull #958b7b", [x, y, z + 0.4], [x + e[1] * 0.25, y - e[0] * 0.25, z + 1.0], 0.12); }
});
// White water that finds its way down between the rocks.
tops.forEach(([x, y, z], i) => { if (roll(i * 7.13) > 0.09) return; let p = [x, y, z]; for (let j = 0; j < 4; j++) { const s = line.find((q) => y <= q.a[1] && y >= q.b[1]) ?? line[2], q = [p[0] + s.n[0] * 1.7 + (roll(i + j * 3.3) - 0.5) * 1.4, p[1] + s.n[1] * 1.7 + (roll(i * 2 + j) - 0.5) * 1.4], h = heightAt(Math.round(q[0] / STEP), Math.round(q[1] / STEP)); if (h === null) break; const w = [s.d[0] * 0.28, s.d[1] * 0.28], r = [q[0], q[1], h]; k.quad(WHITE[(i + j) % 4], [p[0] + w[0], p[1] + w[1], p[2] + 0.22], [p[0] - w[0], p[1] - w[1], p[2] + 0.22], [r[0] - w[0], r[1] - w[1], r[2] + 0.22], [r[0] + w[0], r[1] + w[1], r[2] + 0.22]); p = r; } });
k.save(out, { crease: 25 }); console.log(`The water stands ${L.toFixed(1)} m over the model's zero, and ${tops.length} squares of rock lie below it.`);
