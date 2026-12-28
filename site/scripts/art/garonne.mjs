// The banks of the Garonne in Toulouse, from Pont Saint-Michel to the Bazacle: real ground every 2 m, and the walls, quays and promenades that stand on it.
//   BY=your-github-username node site/scripts/art/garonne.mjs FOLDER [--from OLD_SCENE]
// It reads IGN's bare ground (LiDAR HD, Licence Ouverte 2.0) across the bank every 3 m, finds each steep step in it, and draws that step as a wall. It changes `hills` in scene.json and saves one model for each stretch. Run it right after "npm run new", before toulouse-models.mjs, because models stand on this ground.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark, addToScene } from "../../../packages/opencities/src/builder/landmark.mjs";
import { finerOf } from "../../../packages/opencities/src/engine/fine.ts";
import { across as weirAt, bed, CREST, EDGE as SLAB, fromPixel, NORTH, SOUTH } from "./bazacle.mjs";
import { DOCKS, fromPixel as dockSpot, pit } from "./radoub.mjs";
import { scanned } from "./scanned.mjs";
import { glb, shape } from "./tools.mjs";

const { abs, cos, floor, hypot, max, min, PI, round, sqrt } = Math, option = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const folder = process.argv[2], BY = process.env.BY; if (!folder || !BY) { console.error("Name a folder for the models, and set BY to your GitHub username"); process.exit(1); }
const PLACE = new URL("../../../places/fr/toulouse", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(f, "utf8")), scene = read(`${PLACE}/scene.json`), { center } = read(`${PLACE}/place.json`);
if (option("--from")) scene.hills = read(option("--from")).hills;
if (scene.hills.fine) throw new Error("This ground is already finer. Add --from with a scene.json that still has the usual heights.");
const K = 111320, KX = K * cos((center[0] * PI) / 180), flat = ([a, b]) => [(b - center[1]) * KX, (a - center[0]) * K], earth = ([x, y]) => [+(center[0] + y / K).toFixed(7), +(center[1] + x / KX).toFixed(7)], middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const BOX = [43.5940, 1.4290, 43.6070, 1.4425], scan = await scanned(BOX), real = (p) => { const v = scan.groundAt(scan.local(...earth(p))); return v > 100 && v < 300 ? v : null; };
const within = ([a, b], m = 0.0004) => a > BOX[0] + m && a < BOX[2] - m && b > BOX[1] + m && b < BOX[3] - m;

// ---------------------------------------------------------------- the line of the banks
const area = (r) => abs(r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0)) / 2;
const river = scene.water.map((r) => Array.from({ length: r.length / 2 }, (_, i) => [r[2 * i] / 2, r[2 * i + 1] / 2])).sort((a, b) => area(b) - area(a))[0], STEP = 3;
const runs = []; { let run = null, left = 0; for (let i = 0; i < river.length; i++) { const a = river[i], b = river[(i + 1) % river.length], long = hypot(b[0] - a[0], b[1] - a[1]); if (!long) continue; const t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]; let u = left; for (; u < long; u += STEP) { const p = [a[0] + t[0] * u, a[1] + t[1] * u]; if (!within(earth(p))) { run = null; continue; } if (!run) runs.push((run = [])); run.push({ p }); } left = u - long; } }
for (const run of runs) for (const [i, s] of run.entries()) { const a = run[max(0, i - 3)].p, b = run[min(run.length - 1, i + 3)].p, l = hypot(b[0] - a[0], b[1] - a[1]) || 1; s.n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; if (inside([s.p[0] + s.n[0] * 4, s.p[1] + s.n[1] * 4], river)) s.n = s.n.map((v) => -v); s.at = (d) => [s.p[0] + s.n[0] * d, s.p[1] + s.n[1] * d]; }

// ---------------------------------------------------------------- the walls in each cross-section
const EVERY = 0.5, WEST = (run) => run.filter((s) => s.n[0] < 0).length > run.length / 2;
for (const run of runs) { const far = WEST(run) ? 118 : 46; for (const s of run) {
  const n = round((far + 4) / EVERY), h = Array.from({ length: n + 1 }, (_, i) => real(s.at(i * EVERY - 4))); s.h = h; s.walls = [];
  for (let i = 0; i + 3 < n; i++) { if (h[i] === null || h[i + 3] === null || h[i + 3] - h[i] < (i * EVERY - 4 < 2.5 ? 0.55 : 1.05)) continue; let j = i + 3; while (j < n && h[j + 1] !== null && h[j + 1] - h[j] > 0.2) j++; let f = i; while (f < j && h[f + 1] - h[f] < 0.2) f++; const low = middle(h.slice(max(0, f - 3), f + 1)), high = middle(h.slice(j, min(n, j + 4))); if (high - low > (f * EVERY - 4 < 3.5 ? 0.6 : 1.15) && j - f <= 9) s.walls.push({ d: f * EVERY - 4, e: j * EVERY - 4, low, high }); i = j; }
} }
// A wall goes on from one cross-section to the next. Short pieces are bushes, stairs or gaps in the scan.
const chains = [];
for (const [side, run] of runs.entries()) { let open = []; for (const [i, s] of run.entries()) { const next = []; for (const w of s.walls) { const c = open.find((c) => !c.taken && abs(c.at(-1).w.d - w.d) < 2.6 && abs(c.at(-1).w.high - w.high) < 1.6 && i - c.at(-1).i <= 2); if (c) { c.push({ i, s, w }); c.taken = true; next.push(c); } else { const c = [{ i, s, w }]; c.side = side; c.taken = true; chains.push(c); next.push(c); } } open = [...next, ...open.filter((c) => !c.taken && i - c.at(-1).i < 2)]; for (const c of open) c.taken = false; } }
const walls = chains.filter((c) => c.length >= 6).map((c) => { const even = (k, r) => c.map((_, i) => middle(c.slice(max(0, i - r), i + r + 1).map((q) => q.w[k]))), d = even("d", 2), low = even("low", 3), high = even("high", 3); return Object.assign(c.map(({ s, i: n }, i) => ({ s, n, d: d[i], low: low[i], high: high[i], face: s.at(d[i]) })), { side: c.side }); });
// Where a ramp or a stair runs along a wall, the scan sees a slope. The wall goes on behind it, so short gaps are closed.
for (const w of [...walls]) { const end = w.at(-1), next = walls.filter((v) => v.side === w.side && v[0].n > end.n && v[0].n - end.n <= 18 && abs(v[0].d - end.d) < 8 && abs(v[0].high - end.high) < 2.6 && end.high - end.low > 2).sort((a, b) => a[0].n - b[0].n)[0]; if (!next || next[0].n - end.n < 2) continue;
  const fill = [end]; for (let n = end.n + 1; n < next[0].n; n++) { const t = (n - end.n) / (next[0].n - end.n), s = runs[w.side][n], d = end.d + (next[0].d - end.d) * t, high = end.high + (next[0].high - end.high) * t, front = [1, 2, 3].map((e) => real(s.at(d - e))).filter((v) => v !== null); fill.push({ s, n, d, high, low: min(high - 0.7, front.length ? middle(front) : end.low), face: s.at(d) }); }
  walls.push(Object.assign([...fill, next[0]], { side: w.side })); }
// The walls on both sides of the ports of la Daurade and Saint-Pierre run inland, along lines that OpenStreetMap has.
// Short lines join them to the walls along the river.
const JOINS = [
  // The Daurade's corners, east then west.
  [[43.600904, 1.439095], [43.601, 1.439198], [43.60105, 1.439279], [43.60111, 1.439355], [43.60117, 1.43944], [43.60122, 1.43953], [43.6013, 1.43962]], [[43.601558, 1.43834], [43.60159, 1.43846], [43.60164, 1.438565], [43.601693, 1.438614]],
  // Saint-Pierre's corners, then the west side of the ramp to its bridge.
  // West of Pont Neuf, the road comes down beside the courtyard of the Hôtel-Dieu, behind a wall with a parapet.
  Object.assign([[43.599172, 1.43764], [43.5991065, 1.4372554], [43.599023, 1.4368026], [43.59901, 1.43672]], { rail: true }),
  [[43.602975, 1.435845], [43.60314, 1.435865]], [[43.603381, 1.434914], [43.60343, 1.435009], [43.603465, 1.43511]], [[43.603155, 1.435419], [43.60325, 1.435493], [43.60341, 1.435549]],
];
// Next to Pont Neuf, trees hide the wall from the scan, which shows a slope there. IGN's aerial photo shows the quay below running flat to the bridge, so the wall is drawn straight down to it.
const FORCED = [[[43.60017, 1.439914], [43.60001, 1.440065], [43.59985, 1.44022], [43.59972, 1.440345], [43.59966, 1.440372]], [[43.59947, 1.440405], [43.59954, 1.44039]]];
for (const id of ["w46652384", "w46652385", "w1151896592", "w1151896593", ...JOINS, ...FORCED]) { const line = Array.isArray(id) ? id.map(flat) : scan.ringOf(id).map((p) => flat(scan.earth(p))), out = []; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let u = 0; u < l; u += STEP) { const p = [a[0] + t[0] * u, a[1] + t[1] * u], level = (n, e) => middle([2, 2.75, 3.5].map((d) => real([p[0] + n[0] * d * e, p[1] + n[1] * d * e]) ?? 0)); let n = [t[1], -t[0]]; if (level(n, 1) < level(n, -1)) n = n.map((v) => -v); const s = { p, n, h: [] }; s.at = (d) => [p[0] + n[0] * d, p[1] + n[1] * d]; out.push({ s, d: 0, low: level(n, -1), high: level(n, 1), face: id.rail ? Object.assign(p, { rail: true }) : p }); } }
  if (FORCED.includes(id)) for (const q of out) Object.assign(q, { low: 133.6, high: 144.6, hidden: true });
  let piece = []; for (const q of [...out, null]) { if (q && q.high - q.low > 0.8 && (!piece.length || q.s.n[0] * piece.at(-1).s.n[0] + q.s.n[1] * piece.at(-1).s.n[1] > 0.5)) piece.push(q); else { if (piece.length > 1) walls.push(Object.assign(piece, { side: runs.findIndex((r) => WEST(r) === !!id.rail) })); piece = []; } } }
console.log(`${runs.length} banks of ${runs.map((r) => r.length * STEP).join(" and ")} m, ${walls.length} walls, ${round(walls.reduce((t, w) => t + w.length * STEP, 0))} m long, the tallest ${max(...walls.flatMap((w) => w.map((q) => q.high - q.low))).toFixed(1)} m`);

// ---------------------------------------------------------------- the ground
const DEEP = 5.4, { half, across, low } = scene.hills, cell = (2 * half) / (across - 1), N = 8, small = cell / N; let sum = 0; const up = scene.hills.steps.map((s) => (sum += s) / 10);
const grid = new Map(), key = (p) => `${floor(p[0] / 12)},${floor(p[1] / 12)}`; for (const w of walls) for (const q of w) { const k = key(q.face); (grid.get(k) ?? grid.set(k, []).get(k)).push(q); }
const close = (p) => { let best = null, far = 14; const [a, b] = [floor(p[0] / 12), floor(p[1] / 12)]; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of grid.get(`${a + i},${b + j}`) ?? []) { const d = hypot(p[0] - q.face[0], p[1] - q.face[1]); if (d < far) [far, best] = [d, q]; } return best; };
/** The real height, with each wall's slope moved in under the paving behind its face. */
const ground = (p) => { const v = real(p); if (v === null) return null; const q = close(p); if (!q) return v; const e = (p[0] - q.face[0]) * q.s.n[0] + (p[1] - q.face[1]) * q.s.n[1]; if (q.hidden) return e <= 2.1 ? min(v, q.low) : max(v, q.high - 0.05); if (hypot(p[0] - q.face[0], p[1] - q.face[1]) > 9) return v;
  // A ramp or a stair in front of the wall stays, up to the wall itself.
  if (e >= -3 && e <= 2.1) { const m = -3.2 - e, f = real([p[0] + q.s.n[0] * m, p[1] + q.s.n[1] * m]); if (f !== null && f > q.low + 0.6) return min(v, f, q.high - 0.3); } return e < -3 ? v : e <= 2.1 ? min(v, q.low) : e < DEEP + 1 ? max(v, q.high - 0.05) : v; };
// The dry docks on the Canal du Midi are dug too, though no wall is drawn there.
const yard = await scanned([43.5875, 1.4565, 43.5910, 1.4615]), old = groundFrom(scene.hills), before = ([x, y]) => old([x * 2, y * 2]) + low;
// Between Pont Neuf and the Bazacle weir the river lies flat. The scan's few points on the water leave small bumps by the quays, which showed as pale triangles.
const LEVEL = 132.5, REACH = [43.5990, 43.6032], calm = (p, v = ground(p)) => { const d = pit(yard, earth(p), before(p)); if (d !== null) return d; if (v !== null && inside(p, river)) { const b = bed(scan, earth(p), v); if (b !== null) return b; } if (v === null || v <= LEVEL || v > LEVEL + 1.4) return v; const [la] = earth(p); return la > REACH[0] && la < REACH[1] && inside(p, river) ? LEVEL : v; };
for (const k of up.keys()) { const v = calm([(k % across) * cell - half, half - floor(k / across) * cell], up[k] + low); if (v !== null) up[k] = round((v - low) * 10) / 10; }
const known = new Map(), at = (i, j) => { const k = j * across * N + i; let v = known.get(k); if (v === undefined) { v = calm([i * small - half, half - j * small]); known.set(k, v); } return v; };
const bank = runs.flat(), cells = new Set(); for (const s of bank) for (let d = -12; d <= (s.h.length - 1) * EVERY; d += 6) { const [x, y] = s.at(d); if (within(earth([x, y]), 0.0002)) cells.add(floor((half - y) / cell) * across + floor((x + half) / cell)); }
// The weir's step needs the small squares too.
for (let y = NORTH; y <= SOUTH; y += 12) for (let x = weirAt(CREST, y) - 60; x < weirAt(SLAB, y) + 40; x += 12) { const [a, b] = flat(fromPixel(scan, [x, y])); cells.add(floor((half - b) / cell) * across + floor((a + half) / cell)); }
for (const { ring } of DOCKS) { const [xs, ys] = [0, 1].map((i) => ring.map((q) => q[i])); for (let x = min(...xs) - 30; x < max(...xs) + 45; x += 15) for (let y = min(...ys) - 30; y < max(...ys) + 45; y += 15) { const [a, b] = flat(dockSpot(yard, [x, y])); cells.add(floor((half - b) / cell) * across + floor((a + half) / cell)); } }
const chosen = [...cells].sort((a, b) => a - b).filter((k) => { const c = k % across, r = floor(k / across), [a, b, d, e] = [up[k], up[k + 1], up[k + across], up[k + across + 1]]; let miss = 0, damp = false; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const t = at(c * N + i, r * N + j); if (t === null) return false; const u = i / N, v = j / N, f = u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v); miss += (t - low - f) ** 2; if (t === LEVEL && low + f > LEVEL + 0.15) damp = true; } return damp || sqrt(miss / (N + 1) ** 2) > 0.3; });
for (const k of chosen) for (const q of [k, k + 1, k + across, k + across + 1]) { const t = at((q % across) * N, floor(q / across) * N); if (t !== null) up[q] = round((t - low) * 10) / 10; }
{ let before = 0, square = 0; const squares = [], steps = []; for (const k of chosen) { squares.push(k - square); square = k; const c = k % across, r = floor(k / across); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = i || j ? round((at(c * N + i, r * N + j) - low) * 10) : round(up[k] * 10); steps.push(v - before); before = v; } } before = 0; scene.hills = { ...scene.hills, steps: up.map((v) => { const n = round(v * 10), s = n - before; before = n; return s; }), fine: { across: N, squares, steps } }; finerOf(scene.hills, up); console.log(`${chosen.length} finer squares, ${steps.length} heights`); }
{ const models = `${PLACE}/models/`; let list = []; try { list = readdirSync(models).filter((f) => f.endsWith(".json")); } catch {} writeFileSync(`${PLACE}/scene.json`, JSON.stringify(list.reduce((s, f) => addToScene(s, read(models + f), center), scene))); }
const lie = groundFrom(scene.hills), sea = ([x, y]) => lie([x * 2, y * 2]) + low;

// ---------------------------------------------------------------- the walls
const BRICK = "brick #8a5644", STONE = "ashlar #cdb993", CAP = "stone #c4b596", PAVE = "stone #aea493", EDGE = "ashlar #a99b82", STEPS = "stone #a0968a";
// Parapets leave the bridges' roads free.
const ROADS = [[[43.599595, 1.440430], [43.599094, 1.437736], 13], [[43.601265, 1.434133], [43.603145, 1.435490], 8.2]].map(([a, b, w]) => [flat(a), flat(b), w]);
const onRoad = (p) => !p.rail && ROADS.some(([a, b, w]) => { const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (p[0] - a[0]) * t[0] + (p[1] - a[1]) * t[1], d = abs((p[1] - a[1]) * t[0] - (p[0] - a[0]) * t[1]); return u > -30 && u < l + 30 && d < w; });
const PARTS = [
  { id: "quai-saint-pierre", name: "Quai Saint-Pierre", building: "w1151896593", has: (e, west) => !west && (e[0] >= 43.6036 || (e[0] >= 43.6012 && e[1] < 1.4345)) },
  { id: "quai-lucien-lombard", name: "Quai Lucien-Lombard", building: "w833971893", has: (e, west) => !west && e[0] >= 43.6012 && e[0] < 43.6036 && e[1] >= 1.4345, steps: [[43.6029, 43.60395, 134.2, 141.6], [43.6010, 43.6019, 134, 138.2]] },
  { id: "quai-de-la-daurade", name: "Quai de la Daurade", building: "w833971888", has: (e, west) => !west && e[0] < 43.6012 && e[0] >= 43.5994 },
  { id: "quai-de-tounis", name: "Quai de Tounis", building: "w46652620", has: (e, west) => !west && e[0] < 43.5994 },
  { id: "port-viguerie", name: "Port Viguerie", building: "w61489652", has: (e, west) => west && e[0] >= 43.5998 },
  { id: "cours-dillon", name: "Cours Dillon", building: "w1176144170", has: (e, west) => west && e[0] < 43.5998 && e[0] >= 43.59845 }, // Farther south, the Prairie des Filtres model has the dike.
];
for (const part of PARTS) {
  const own = []; for (const w of walls) { let piece = []; for (const q of w) { if (part.has(earth(q.face), WEST(runs[w.side]))) piece.push(q); else { if (piece.length > 1) own.push(piece); piece = []; } } if (piece.length > 1) own.push(piece); }
  if (!own.length) { console.log(`${part.name}: no walls`); continue; }
  const all = own.flat(), c = [0, 1].map((j) => all.reduce((s, q) => s + q.s.p[j], 0) / all.length), near = all.reduce((a, q) => (hypot(q.s.p[0] - c[0], q.s.p[1] - c[1]) < hypot(a.s.p[0] - c[0], a.s.p[1] - c[1]) ? q : a)), spot = near.s.at(-12), base = sea(spot), s = shape(), o = (p, z) => [p[0] - spot[0], z - base, spot[1] - p[1]];
  const quad = (m, a, b, c, d) => { s.quad(m, a, b, c, d); };
  for (const piece of own) for (let i = 0; i + 1 < piece.length; i++) {
    let a = piece[i], b = piece[i + 1]; const back = (q, e, z) => o([q.face[0] + q.s.n[0] * e, q.face[1] + q.s.n[1] * e], z);
    // Faces look toward the river, whichever way the bank runs.
    const turn = (b.face[0] - a.face[0]) * a.s.n[1] - (b.face[1] - a.face[1]) * a.s.n[0]; if (turn > 0) [a, b] = [b, a]; if (hypot(b.face[0] - a.face[0], b.face[1] - a.face[1]) > 9) continue;
    const tall = min(a.high - a.low, b.high - b.low) > 2.6, strip = (m, e, y0, y1) => quad(m, back(b, e, y0(b)), back(a, e, y0(a)), back(a, e, y1(a)), back(b, e, y1(b))), top = (m, e0, e1, y) => quad(m, back(b, e0, y(b)), back(a, e0, y(a)), back(a, e1, y(a)), back(b, e1, y(b)));
    const ledge = (m, e, y0, y1, deep) => { strip(m, e, y0, y1); top(m, e, e + deep, y1); quad(m, back(a, e, y0(a)), back(b, e, y0(b)), back(b, e + deep, y0(b)), back(a, e + deep, y0(a))); };
    if (tall) { strip(BRICK, 0, (q) => q.low - 1.2, (q) => q.high); ledge(STONE, -0.18, (q) => q.low - 1.2, (q) => q.low + 0.7, 0.3); ledge(CAP, -0.16, (q) => q.high - 0.5, (q) => q.high - 0.2, 0.3); } else { strip(EDGE, 0, (q) => q.low - 1.2, (q) => q.high); ledge(CAP, -0.08, (q) => q.high - 0.3, (q) => q.high + 0.08, 0.75); }
    if (!onRoad(a.face) && !onRoad(b.face)) quad(PAVE, back(b, 0, b.high + 0.06), back(a, 0, a.high + 0.06), back(a, DEEP, max(a.high, real(a.s.at(a.d + DEEP)) ?? 0) + 0.06), back(b, DEEP, max(b.high, real(b.s.at(b.d + DEEP)) ?? 0) + 0.06));
    if (tall && !onRoad(a.face) && !onRoad(b.face)) { strip(BRICK, 0, (q) => q.high, (q) => q.high + 0.9); quad(BRICK, back(a, 0.45, a.high), back(b, 0.45, b.high), back(b, 0.45, b.high + 0.9), back(a, 0.45, a.high + 0.9)); ledge(CAP, -0.08, (q) => q.high + 0.9, (q) => q.high + 1.08, 0.61); quad(CAP, back(a, 0.53, a.high + 0.9), back(b, 0.53, b.high + 0.9), back(b, 0.53, b.high + 1.08), back(a, 0.53, a.high + 1.08)); }
  }
  // Wide stone steps lead down to the ports. Each one starts where the ground reaches its height.
  for (const [i0, i1, from, to] of part.steps ?? []) { const run = runs.find((q) => !WEST(q)), RISE = 0.42, list = run.filter((q) => { const [a, b] = earth(q.p); return a >= i0 && a <= i1 && b > 1.4345 && !onRoad(q.p); }), n = floor((to - from) / RISE), edge = list.map((q) => Array.from({ length: n + 1 }, (_, k) => { const i = q.h.findIndex((v, j) => j > 8 && v !== null && v >= from + k * RISE); return i < 0 ? null : i * EVERY - 4; })), even = edge.map((_, i) => edge[i].map((_, k) => { const near = edge.slice(max(0, i - 2), i + 3).map((e) => e[k]).filter((v) => v !== null); return near.length > 2 ? middle(near) : null; }));
    for (let i = 0; i + 1 < list.length; i++) for (let k = 0; k < n; k++) { let [a, b] = [i, i + 1]; const turn = (list[b].p[0] - list[a].p[0]) * list[a].n[1] - (list[b].p[1] - list[a].p[1]) * list[a].n[0]; if (turn > 0) [a, b] = [b, a]; const [a0, a1, b0, b1] = [even[a][k], even[a][k + 1], even[b][k], even[b][k + 1]]; if ([a0, a1, b0, b1].includes(null) || abs(a0 - b0) > 2.5 || abs(a1 - b1) > 2.5 || max(a1 - a0, b1 - b0) > 2.6) continue; const z = from + k * RISE, P = (q, d, y) => o(list[q].at(d), y); quad(EDGE, P(b, b0, z - 0.5), P(a, a0, z - 0.5), P(a, a0, z + RISE + 0.03), P(b, b0, z + RISE + 0.03)); quad(STEPS, P(b, b0, z + RISE + 0.03), P(a, a0, z + RISE + 0.03), P(a, max(a1, a0 + 0.1), z + RISE + 0.03), P(b, max(b1, b0 + 0.1), z + RISE + 0.03)); } }
  const file = `${folder}/${part.id}.glb`; writeFileSync(file, glb(s));
  await addLandmark(PLACE, file, { ...part, has: undefined, steps: undefined, at: earth(spot), by: BY, credit: "IGN, LiDAR HD bare ground", source: "https://www.data.gouv.fr/datasets/mnt-lidar-hd", license: "CC-BY-4.0", open: true, notes: "Drawn in code by site/scripts/art/garonne.mjs. The line, foot and top of every wall are measured in IGN's laser scan of the bare ground, in a cross-section of the bank every 3 m. The brick, stone courses, parapet and colors are estimated from openly licensed photos on Wikimedia Commons." }, console.log);
}
