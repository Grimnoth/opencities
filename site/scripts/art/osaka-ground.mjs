// The ground around Osaka Castle, fine enough for its moats. The map's usual grid has a height every 32 m, which turns a moat 20 m deep into a soft dip.
//   node site/scripts/art/osaka-ground.mjs
// It changes `hills` in the place's scene.json, takes trees off the walls, and puts the models there back on the new ground. "npm run new" takes the fine ground away, so run it again after that, before osaka.mjs.
// The stone walls themselves are a model, see osaka-walls.mjs. Behind the top of a wall the ground stays low for a few meters, so it can't stick out through the stones, and the model covers that strip.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { addToScene } from "../../../packages/opencities/src/builder/landmark.mjs";
import { finerOf } from "../../../packages/opencities/src/engine/fine.ts";
import { AT, CACHE, CATALOG, facesOf, KX, KY } from "./osaka-walls.mjs";

const { PI, abs, ceil, cos, floor, hypot, max, min, round } = Math, N = 16, STEP = 2, HALF = [640, 690];
export const PLACE = fileURLToPath(new URL("../../../places/jp/osaka/", import.meta.url));

/** PLATEAU's bare ground around the castle, as heights every 2 m from the southwest corner. */
async function survey() {
  const file = join(CACHE, "plateau-osaka-castle-ground.json"), wide = 2 * HALF[0] / STEP + 1, deep = 2 * HALF[1] / STEP + 1;
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const box = [AT[1] - HALF[0] / KX, AT[0] - HALF[1] / KY, AT[1] + HALF[0] / KX, AT[0] + HALF[1] / KY], { cities } = await (await fetch(`${CATALOG}r:${box}`)).json(), out = new Array(wide * deep).fill(null);
  const put = (n) => {
    const p = [0, 3, 6].map((i) => [((n[i + 1] - AT[1]) * KX + HALF[0]) / STEP, ((n[i] - AT[0]) * KY + HALF[1]) / STEP, n[i + 2]]), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), [a, b, c] = p, d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (abs(d) > 1e-9) for (let y = max(0, ceil(min(...ys))); y <= min(deep - 1, floor(max(...ys))); y++) for (let x = max(0, ceil(min(...xs))); x <= min(wide - 1, floor(max(...xs))); x++) {
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) out[y * wide + x] = round((a[2] * u + b[2] * v + c[2] * (1 - u - v)) * 100) / 100;
    }
  };
  for (const url of new Set(cities.flatMap((c) => (c.files.dem ?? []).map((f) => f.url)))) {
    // A file has over a million triangles, so it is read piece by piece.
    let rest = ""; const text = new TextDecoder("latin1"), tag = "<gml:posList>";
    for await (const piece of (await fetch(url)).body) {
      rest += text.decode(piece, { stream: true });
      for (let i = 0; ; ) { const a = rest.indexOf(tag, i), e = a < 0 ? -1 : rest.indexOf("<", a + tag.length); if (e < 0) { rest = rest.slice(a < 0 ? max(i, rest.length - tag.length) : a); break; } i = e; const from = a + tag.length; if (abs(parseFloat(rest.slice(from, from + 24)) - AT[0]) < HALF[1] / KY + 0.002) put(rest.slice(from, e).trim().split(/\s+/).map(Number)); }
    }
  }
  if (!out.some((v) => v !== null)) throw new Error("PLATEAU has no bare ground there any more.");
  mkdirSync(CACHE, { recursive: true }); writeFileSync(file, JSON.stringify({ wide, deep, heights: out }));
  return { wide, deep, heights: out };
}

/** What the ground and the walls both need: levels at a spot, in meters east and north of AT. */
export async function levels(scene, center) {
  const { wide, deep, heights } = await survey(), K = KY * cos((center[0] * PI) / 180), dx = (AT[1] - center[1]) * K, dy = (AT[0] - center[0]) * KY, k = K / KX;
  const bare = ([x, y]) => { const i = round((x + HALF[0]) / STEP), j = round((y + HALF[1]) / STEP); return i < 0 || j < 0 || i >= wide || j >= deep ? null : heights[j * wide + i]; };
  const box = (r) => { const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); return [min(...xs), min(...ys), max(...xs), max(...ys)]; }, has = (b, p, e = 0) => p[0] >= b[0] - e && p[0] <= b[2] + e && p[1] >= b[1] - e && p[1] <= b[3] + e;
  // The moats are water on the map. Each has a level of its own.
  const moats = scene.water.map((r) => Array.from({ length: r.length / 2 }, (_, i) => [(r[i * 2] / 2 - dx) / k, r[i * 2 + 1] / 2 - dy])).map((ring) => ({ ring, box: box(ring) })).filter(({ box: b }) => b[0] > -560 && b[2] < 480 && b[1] > -460 && b[3] < 480 && (b[2] - b[0] > 150 || b[3] - b[1] > 150)).map((m) => {
    // The survey leaves the water itself out, and what it has inside the outline is mostly banks. So the lowest spots are nearest to the water.
    const seen = []; for (let x = m.box[0]; x < m.box[2]; x += 6) for (let y = m.box[1]; y < m.box[3]; y += 6) if (inside([x, y], m.ring)) { const v = bare([x, y]); if (v !== null) seen.push(v); }
    return { ...m, level: seen.sort((a, b) => a - b)[floor(seen.length * 0.05)] };
  });
  const faces = (await facesOf()).map((f) => ({ ...f, box: box(f.ring), low: min(...f.ring.map((p) => p[2])), high: max(...f.ring.map((p) => p[2])) })), floors = faces.filter((f) => f.kind !== "Wall");
  /** The top of the masonry at a spot, or null outside it. Slopes, such as ramps, are read off their plane. */
  const floorAt = (p, kinds = ["OuterFloor"]) => { let best = null; for (const f of floors) if (kinds.includes(f.kind) && has(f.box, p) && inside(p, f.ring)) { const z = planeAt(f, p); if (best === null || z > best) best = z; } return best; };
  const water = (p) => moats.find((m) => has(m.box, p) && inside(p, m.ring));
  const near = ([x, y], [a, b], [c, d]) => { const t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return hypot(x - a - (c - a) * t, y - b - (d - b) * t); };
  /** The foot of a stone wall that stands or leans over a spot. */
  const foot = (p) => { let best = null; for (const f of faces) if (f.kind === "Wall" && f.high - f.low > 1.2 && has(f.box, p, 1)) { const r = f.ring; if (inside(p, r) || r.some((a, i) => near(p, a, r[(i + 1) % r.length]) < 1)) best = min(best ?? Infinity, f.low); } return best; };
  /** The lowest bare ground within 8 m. The stones of a wall go down below the water, and the ground doesn't. */
  const lowest = ([x, y]) => { let v = null; for (let i = -8; i <= 8; i += 2) for (let j = -8; j <= 8; j += 2) { const b = bare([x + i, y + j]); if (b !== null) v = min(v ?? b, b); } return v; };
  const level = (p) => { const w = water(p); if (w) return w.level; const top = floorAt(p); if (top !== null) return top; const b = bare(p), z = foot(p); return z === null ? b : max(z, lowest(p) ?? z); };
  return { bare, moats, water, floorAt, level, foot, dx, dy, k };
}
const planeAt = (f, [x, y]) => { if (f.high - f.low < 0.15) return f.high; f.plane ??= (() => { const r = f.ring, n = [0, 0, 0], c = [0, 1, 2].map((i) => r.reduce((s, p) => s + p[i], 0) / r.length); r.forEach((p, i) => { const q = r[(i + 1) % r.length], [a, b, d] = [0, 1, 2].map((j) => p[j] - c[j]), [e, g, h] = [0, 1, 2].map((j) => q[j] - c[j]); n[0] += b * h - d * g; n[1] += d * e - a * h; n[2] += a * g - b * e; }); return { n, c }; })(); const { n, c } = f.plane; return max(f.low, min(f.high, c[2] - (n[0] * (x - c[0]) + n[1] * (y - c[1])) / n[2])); };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = join(PLACE, "scene.json"), scene = JSON.parse(readFileSync(file, "utf8")), { center } = JSON.parse(readFileSync(join(PLACE, "place.json"), "utf8"));
  // The usual heights are kept, so this can run again.
  const kept = join(CACHE, "osaka-usual-hills.json");
  if (!scene.hills.fine) { mkdirSync(CACHE, { recursive: true }); writeFileSync(kept, JSON.stringify(scene.hills)); } else scene.hills = JSON.parse(readFileSync(kept, "utf8"));
  const { half, across, low, steps } = scene.hills, cell = (2 * half) / (across - 1), small = cell / N, { level, foot, water, dx, dy, k } = await levels(scene, center), local = ([x, y]) => [(x - dx) / k, y - dy];
  let sum = 0;
  const up = steps.map((s) => (sum += s) / 10 + low), seen = new Map();
  const raw = (i, j) => { const key = j * across * N + i; let v = seen.get(key); if (v === undefined) seen.set(key, (v = level(local([i * small - half, half - j * small])))); return v; };
  // Every corner takes the lowest level within reach of the small squares around it.
  const at = (i, j) => { let v = Infinity; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) v = min(v, raw(i + a, j + b) ?? Infinity); const mid = raw(i, j); return mid === null || v > mid - 1.2 ? mid : v; };
  // Finer squares go wherever a wall, a moat or a bank breaks the usual slope.
  const chosen = [];
  for (let r = 0; r + 1 < across; r++) for (let c = 0; c + 1 < across; c++) {
    const [x, y] = local([(c + 0.5) * cell - half, half - (r + 0.5) * cell]);
    if (x < -580 || x > 500 || y < -470 || y > 530) continue;
    let least = Infinity, most = -Infinity, all = true;
    for (let j = 0; j <= N; j += 2) for (let i = 0; i <= N; i += 2) { const v = raw(c * N + i, r * N + j); if (v === null) all = false; else { least = min(least, v); most = max(most, v); } }
    if (all && most - least > 1.6) chosen.push(r * across + c);
    else if (all) for (const q of [0, 1, across, across + 1]) { const n = r * across + c + q; up[n] = raw((n % across) * N, floor(n / across) * N) ?? up[n]; }
  }
  // A corner of a finer square can lie low behind a wall. The squares that share it become finer too, or it would pull their whole ground down.
  const taken = new Set(chosen);
  for (let i = 0; i < chosen.length; i++) for (const q of [0, 1, across, across + 1]) {
    const n = chosen[i] + q, own = raw((n % across) * N, floor(n / across) * N), v = at((n % across) * N, floor(n / across) * N);
    for (const m of [n, n - 1, n - across, n - across - 1]) if (!taken.has(m)) {
      const mid = raw((m % across + 0.5) * N, (floor(m / across) + 0.5) * N);
      if (mid !== null && (abs(v - own) > 0.8 || abs(v - mid) > 1.6)) { taken.add(m); chosen.push(m); }
    }
  }
  chosen.sort((a, b) => a - b);
  const whole = (v) => round((v - low) * 10);
  for (const n of chosen) for (const q of [n, n + 1, n + across, n + across + 1]) up[q] = at((q % across) * N, floor(q / across) * N) ?? up[q];
  let before = 0, square = 0;
  const squares = [], fine = [];
  for (const n of chosen) { squares.push(n - square); square = n; const c = n % across, r = floor(n / across); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = i || j ? whole(at(c * N + i, r * N + j)) : whole(up[n]); fine.push(v - before); before = v; } }
  before = 0;
  scene.hills = { half, across, low, steps: up.map((v) => { const n = whole(v), s = n - before; before = n; return s; }), fine: { across: N, squares, steps: fine } };
  // Gokuraku-bashi, the bridge over the north of the inner moat. The map raised only its first half, so it ran into the water.
  const [bank, gate] = [[78, 280.7], [54.5, 230.5]], spot = ([x, y]) => [x * k + dx, y + dy].map((v) => round(v * 2)), bridge = scene.decks.find((d) => hypot(d[1] - spot(bank)[0], d[2] - spot(bank)[1]) < 6);
  if (!bridge) throw new Error("The map has no Gokuraku-bashi any more.");
  bridge.splice(1, Infinity, ...[bank, bank.map((v, i) => (v + gate[i]) / 2), gate].flatMap((p, i) => { const [z0, z1] = [level(bank), level(gate)]; return [...spot(p), round((z0 + ((z1 - z0) * i) / 2 + 0.15 - low) * 20) / 10]; }));
  finerOf(scene.hills, up);
  // The photo shows crowns over the edges of the walls, and a tree planted there would grow out of the stones. Those trees go.
  const woods = join(PLACE, "trees.bin"), b = readFileSync(woods), trees = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), left = [], around = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]];
  for (let i = 0; i < trees.length; i += 3) {
    const [x, y] = local([trees[i] / 2, trees[i + 1] / 2]), near = x > -580 && x < 500 && y > -470 && y < 530;
    if (!near || !around.some(([a, c]) => foot([x + a, y + c]) !== null || water([x + a, y + c]))) left.push(trees[i], trees[i + 1], trees[i + 2]);
  }
  const less = (trees.length - left.length) / 3, about = join(PLACE, "place.json"), place = JSON.parse(readFileSync(about, "utf8"));
  if (less) { writeFileSync(woods, Buffer.from(Int16Array.from(left).buffer)); place.counts.trees -= less; place.counts.canopy -= less; writeFileSync(about, `${JSON.stringify(place, null, 2)}\n`); }
  const models = join(PLACE, "models");
  writeFileSync(file, JSON.stringify((existsSync(models) ? readdirSync(models) : []).filter((f) => f.endsWith(".json")).reduce((s, f) => addToScene(s, JSON.parse(readFileSync(join(models, f), "utf8")), center), scene)));
  console.log(`${chosen.length} finer squares, ${fine.length} heights, ${less} trees taken off the walls`);
}
