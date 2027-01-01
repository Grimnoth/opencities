// Draws the homes and gardens that `neighborhood-scan.mjs` measured: houses with their own roofs, driveways, lawns, pools, garden walls, hedges and trees.
//   node --experimental-strip-types site/scripts/art/neighborhood.mjs places/us/honolulu kaalawai-streets
// Run it again after `npm run new`, `npm run measure` or another change of the ground. Everything is measured, except what a scan can't see: colors, doors, windows and the kinds of plants are typical ones for Hawaii.
import { execFile } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { ShapeUtils, Vector2 } from "three";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { PALM, SPREADING, shapeIn, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { islandHouse, LOOK } from "./island-houses.mjs";
import { london, side } from "./london-kit.mjs";

const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin } = Math, [folder, name] = process.argv.slice(2), D = JSON.parse(readFileSync(new URL(`${name}.json`, import.meta.url), "utf8"));
const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), center = json("place.json").center, hills = json("scene.json").hills, p = project(center);
const spot = (u, v) => ({ lat: D.at[0] + v / 111320, lon: D.at[1] + u / (111320 * cos((center[0] * PI) / 180)) }), half = (u, v) => p.exact(spot(u, v)), viewed = groundOf(hills), ground = (u, v) => { const [x, y] = half(u, v); return viewed(x / 2, -y / 2); };
const KIND = { 1: "dull #56575a", 2: "concrete #b4ada0", 3: "lawn #6f8a49", 4: "dull #5f6245" }, WATER = "paint #4f9fb0", GREEN = ["planting #5b7541", "planting #6a8147", "planting #506c40"];
/** How far the paving lies over the map's ground, in meters. It follows the ground's own triangles, so nothing shows through, and shoes don't sink. */
const LIFT = 0.05;
const [E0, N0] = half(0, 0).map((v) => v / 2), CELL = (2 * hills.half) / (hills.across - 1);

/** Cuts a flat shape along a line, and keeps the side where `f` is above zero. */
const cut = (ring, f) => ring.flatMap((a, i) => { const b = ring[(i + 1) % ring.length], x = f(a), y = f(b), out = x >= 0 ? [a] : []; if (x >= 0 !== y >= 0) { const t = x / (x - y); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return out; });
/** Lays a flat shape on the ground, cut along the triangles that the ground is drawn with. */
function lay(s, m, ring, holes, lift) {
  const points = [ring, ...holes].flat(), v = (l) => l.map((q) => new Vector2(...q));
  for (const t of ShapeUtils.triangulateShape(v(ring), holes.map(v))) {
    let tri = t.map((i) => points[i]); if ((tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) < (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0])) tri = [tri[0], tri[2], tri[1]];
    const at = ([x, y]) => [(x + E0 + hills.half) / CELL, (hills.half - y - N0) / CELL], us = tri.map((q) => at(q)[0]), vs = tri.map((q) => at(q)[1]);
    for (let i = floor(min(...us)); i <= max(...us); i++) for (let j = floor(min(...vs)); j <= max(...vs); j++) {
      const cell = [(q) => at(q)[0] - i, (q) => i + 1 - at(q)[0], (q) => at(q)[1] - j, (q) => j + 1 - at(q)[1]].reduce((r, f) => (r.length ? cut(r, f) : r), tri);
      if (cell.length > 2) for (const w of [1, -1]) { const q = cut(cell, (c) => { const [x, y] = at(c); return w * (1 - (x - i) - (y - j)); }); for (let k = 1; k + 1 < q.length; k++) if (abs((q[k][0] - q[0][0]) * (q[k + 1][1] - q[0][1]) - (q[k][1] - q[0][1]) * (q[k + 1][0] - q[0][0])) > 2e-3) s.tri(m, ...[q[0], q[k], q[k + 1]].map(([x, y]) => [x, ground(x, y) + lift, -y])); }
    }
  }
}
const size = (l) => abs(pairs(l).reduce((s, [x, y], i, r) => { const [a, b] = r[(i + 1) % r.length]; return s + (x * b - a * y) / 2; }, 0));
const pairs = (l) => Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2] / 10, l[i * 2 + 1] / 10]);

/** Hedges and bushes, as one leafy surface over the squares where the scan saw plants. */
function hedges(s, { west, north, rows }, simple) {
  const high = (r, c) => { const v = rows[r]?.charCodeAt(c) - 48; return v > (simple ? 5 : 0) ? min(3.4, v / 5) : 0; }, roll = (r, c) => abs(sin(r * 127.1 + c * 311.7) * 43758.5453) % 1;
  // A corner is as high as the plants around it, and a little uneven.
  const corner = (r, c) => { const l = [high(r - 1, c - 1), high(r - 1, c), high(r, c - 1), high(r, c)].filter(Boolean); return [west + c + (roll(r, c) - 0.5) * 0.5, north - r + (roll(c, r) - 0.5) * 0.5, l.length ? (l.reduce((a, b) => a + b) / l.length) * [1, 0.45, 0.6, 0.72, 1][l.length] + (roll(r + 9, c) - 0.5) * 0.35 : 0]; };
  rows.forEach((row, r) => { for (let c = 0; c < row.length; c++) {
    if (!high(r, c)) continue;
    const m = simple ? GREEN[0] : GREEN[((r >> 2) * 7 + (c >> 2) * 13) % 3], q = [corner(r + 1, c), corner(r + 1, c + 1), corner(r, c + 1), corner(r, c)], at = ([u, v, h]) => [u, ground(u, v) + h, -v], mid = q.reduce((a, b) => a.map((v, i) => v + b[i] / 4), [0, 0, 0]);
    mid[2] += (roll(r, c + 5) - 0.3) * 0.4;
    if (simple) s.quad(m, ...q.map(at)); else q.forEach((a, i) => s.tri(m, at(a), at(q[(i + 1) % 4]), at(mid)));
    [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([dr, dc], i) => { if (high(r + dr, c + dc)) return; const a = q[i], b = q[(i + 1) % 4], low = ([u, v]) => [u, ground(u, v) - 0.1, -v]; s.quad(m, low(a), low(b), at(b), at(a)); });
  } });
}

function draw(b, [cu, cv], simple) {
  const d = london(), { s } = d;
  for (const [kind, ring, ...holes] of b.ground) if (!simple || ((kind === 3 || kind === 4) && size(ring) > 60)) lay(s, KIND[kind], pairs(ring), holes.map(pairs), simple ? 0.25 : LIFT);
  for (const [x, y, wide, deep, turn] of b.pools) {
    const c = cos((turn * PI) / 180), t = sin((turn * PI) / 180), ring = (o) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const u = i * (wide + o), v = j * (deep + o); return [x + u * c - v * t, y + u * t + v * c]; }), top = max(...ring(0.4).map((q) => ground(...q))) + 0.12, up = (r, h) => r.map(([u, v]) => [u, h, -v]), A = up(ring(0.4), top), B = up(ring(0), top), C = up(ring(0), top - 0.08);
    s.skin("stone #c9c2b4", [up(ring(0.4), top - 1.2), A], { cap: false }); A.forEach((q, i) => { const j = (i + 1) % 4; s.quad("stone #c9c2b4", q, A[j], B[j], B[i]); s.quad("stone #c9c2b4", B[i], B[j], C[j], C[i]); }); s.quad(WATER, ...C);
  }
  for (const [id, h] of Object.entries(b.houses)) {
    const own = london(), a = (h.turn * PI) / 180, [c, t] = [cos(a), sin(a)]; islandHouse(own, h, Number(id.replace(/\D/g, "")) % 99991, { lift: ground(...h.at) - h.ground, simple, facing: 1 });
    for (const [m, list] of own.s.sets) { if (!s.sets.has(m)) s.sets.set(m, []); const to = s.sets.get(m); for (let i = 0; i < list.length; i += 3) { const u = list[i], v = -list[i + 2]; to.push(h.at[0] + u * c - v * t, list[i + 1], -(h.at[1] + u * t + v * c)); } }
  }
  // Walls step down the slope, a few meters at a time.
  if (!simple) b.walls.forEach(([x, y, u, v, tall], i) => { const f = side([x, y], [u, v]), n = max(1, round(f.long / 4)), m = i % 3 ? "stone #cbc2b0" : LOOK.rock; for (let j = 0; j < n; j++) { const u0 = (f.long * j) / n, u1 = (f.long * (j + 1)) / n, up = max(ground(...f.plan(u0)), ground(...f.plan(u1))); d.curb(m, f, u0, u1, up - 1.2, up + tall, -0.12, 0.12); d.curb("stone #d9d2c3", f, u0, u1, up + tall, up + tall + 0.07, -0.17, 0.17); } });
  if (b.hedge) hedges(s, b.hedge, simple);
  for (const l of s.sets.values()) for (let i = 0; i < l.length; i += 3) { l[i] -= cu; l[i + 2] += cv; }
  d.lower(groundFrom(hills)(half(cu, cv)));
  return d.save();
}

const THICK = 0.3, box = ([w, e, s, n]) => [[w, s], [e, s], [e, n], [w, n]];
const sidesOf = ([a, b, c, e]) => { const l = hypot(c - a, e - b), x = (-(e - b) / l) * THICK, y = ((c - a) / l) * THICK; return [[a - x, b - y], [c - x, e - y], [c + x, e + y], [a + x, b + y]]; };
/** Adds the garden walls to the light version, which is what people bump into. Making a shape lighter flattens anything this thin, so they go in afterward, and thick enough to stop someone who runs. */
function addWalls(model, walls, [cu, cv]) {
  if (!walls.length) return;
  const last = [0, 0, 0], zero = groundFrom(hills)(half(cu, cv)), put = ([u, h, v]) => [(u - cu) * 10, (h - zero) * 10, (v - cv) * 10].forEach((x, k) => { model.corners.push(round(x) - last[k]); last[k] = round(x); }), faces = ["#cbc2b0", "stone"];
  model.corners.forEach((d, i) => { last[i % 3] += d; });
  for (const [a, b, c, e, tall] of walls) for (let n = max(1, round(hypot(c - a, e - b) / 4)), j = 0; j < n; j++) {
    const at = (t) => [a + ((c - a) * t) / n, b + ((e - b) * t) / n], ring = sidesOf([...at(j), ...at(j + 1)]), up = max(ground(...at(j)), ground(...at(j + 1))) + tall, first = model.corners.length / 3;
    for (const h of [up - tall - 1.2, up]) for (const [u, v] of ring) put([u, h, v]);
    for (const [i, o, m, k] of [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) faces.push(...[i, o, m, i, m, k].map((v) => v + first));
  }
  model.faces.push(faces);
}
/** Where garden walls and hedges stand, so they stop people too. Each belongs to the nearest home. */
function barriers(b, houses) {
  const rings = b.walls.map(sidesOf);
  if (b.hedge) {
    // The squares of the hedges, joined into larger boxes. A plant that someone can step over stops nobody.
    const { west, north, rows } = b.hedge, left = rows.map((r) => [...r].map((v) => v.charCodeAt(0) > 51));
    left.forEach((row, r) => { for (let c = 0; c < row.length; c++) { if (!row[c]) continue; let e = c + 1, f = r + 1; while (row[e]) e++; while (left[f] && Array.from({ length: e - c }, (_, i) => left[f][c + i]).every(Boolean)) f++; for (let i = r; i < f; i++) left[i].fill(false, c, e); if ((e - c) * (f - r) > 1) rings.push(box([west + c, west + e, north - f, north - r])); } });
  }
  const homes = Object.entries(b.houses).filter(([id]) => houses.some((h) => h.building === id));
  return rings.map((ring) => {
    const [x, y] = [0, 1].map((k) => (ring[0][k] + ring[2][k]) / 2), [building] = homes.map(([id, h]) => [id, hypot(h.at[0] - x, h.at[1] - y)]).reduce((a, q) => (q[1] < a[1] ? q : a));
    return { building, outline: ring.map((c) => { const { lat, lon } = spot(...c); return [lat, lon].map((n) => round(n * 1e6) / 1e6); }) };
  });
}

/** Plants the trees of the scan. A tree that a survey named keeps its species, and the others that were guessed here go. */
function plant() {
  const file = join(folder, "trees.bin"), b = readFileSync(file), all = Array.from({ length: b.length / 6 }, (_, i) => [0, 2, 4].map((o) => b.readInt16LE(i * 6 + o))), cells = new Map(), key = (x, y) => `${floor(x / 16)},${floor(y / 16)}`, own = D.trees.map(([u, v, tall, wide]) => [...half(u, v).map(round), tall, wide]);
  for (const t of own) { const k = key(t[0], t[1]); cells.set(k, [...(cells.get(k) ?? []), t]); }
  const nearest = ([x, y], far) => { let best = null; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of cells.get(key(x + i * 16, y + j * 16)) ?? []) { const l = hypot(t[0] - x, t[1] - y); if (l < far) { far = l; best = t; } } return best; };
  const [cx, cy] = half(0, 0), named = new Map(), kept = all.filter((t) => { if (hypot(t[0] - cx, t[1] - cy) > D.reach * 2) return true; const mine = nearest(t, 14); if (!mine) return true; if (shapeIn(t[2])) named.set(mine, shapeIn(t[2])); return false; });
  const out = [...kept, ...own.map((t) => [t[0], t[1], withShape(round(min(28, t[2]) * 10), named.get(t) ?? (t[3] < 2.3 || t[2] / t[3] > 3.4 ? PALM : t[3] > 4.5 ? SPREADING : 0))])].sort((q, r) => hypot(q[0], q[1]) - hypot(r[0], r[1])), to = Buffer.alloc(out.length * 6);
  out.forEach((t, i) => t.forEach((v, j) => to.writeInt16LE(v, i * 6 + j * 2)));
  writeFileSync(file, to);
  console.log(`${own.length} trees planted, ${all.length - kept.length} taken out.`);
}

/** Draws one block, in a copy of the place's folder. */
async function make(i, dir) {
  const b = D.blocks[i], [full, plain] = ["full.glb", "plain.glb"].map((f) => join(dir, f)), homes = Object.entries(b.houses).sort(([a], [c]) => (a < c ? -1 : 1)), mid = [0, 1].map((k) => (min(...homes.map(([, h]) => h.at[k])) + max(...homes.map(([, h]) => h.at[k]))) / 2), id = `${name}-${i + 1}`, [building, ...replaces] = homes.map(([k]) => k), { lat, lon } = spot(...mid);
  writeFileSync(full, draw(b, mid, false)); writeFileSync(plain, draw(b, mid, true));
  const model = await addLandmark(dir, full, {
    id, name: `${D.name}, part ${i + 1}`, building, replaces, houses: true, terrainFit: true, plain, at: [lat, lon], by: D.by, source: "https://www.usgs.gov/3d-elevation-program", license: "ODbL-1.0", credit: "US Geological Survey 3DEP",
    notes: `Roofs, paving, lawns, pools, walls and hedges are measured by computer in the ${D.year} USGS laser scan, on OpenStreetMap's houses. Colors, doors, windows and the kinds of plants are typical ones.`,
  }, (t) => /triangles/.test(t) && console.log(`${id}: ${homes.length} homes. ${t}`));
  // An earlier run's walls and hedges are on the map by now. Each house's own outline comes first.
  model.houses = model.houses.filter((h, j, all) => all.findIndex((o) => o.building === h.building) === j);
  addWalls(model, b.walls, mid);
  model.houses.push(...barriers(b, model.houses));
  saveModel(dir, model);
}

if (process.argv[4]) await make(Number(process.argv[4]), folder);
else {
  // Several blocks at once, because making the versions for phones takes a while.
  const queue = D.blocks.map((_, i) => i), run = promisify(execFile), temp = mkdtempSync(join(tmpdir(), "homes-"));
  await Promise.all(Array.from({ length: availableParallelism() }, async () => {
    for (let i; (i = queue.shift()) !== undefined; ) {
      const dir = join(temp, `${i}`), id = `${name}-${i + 1}`;
      mkdirSync(dir); for (const f of ["place.json", "scene.json", "facts.json"]) copyFileSync(join(folder, f), join(dir, f));
      console.log((await run(process.execPath, ["--experimental-strip-types", "--no-warnings", process.argv[1], dir, name, `${i}`])).stdout.trim());
      for (const f of ["models", "near"]) { mkdirSync(join(folder, f), { recursive: true }); for (const g of readdirSync(join(dir, f))) if (g.startsWith(id)) copyFileSync(join(dir, f, g), join(folder, f, g)); }
      rmSync(dir, { recursive: true });
    }
  }));
  rmSync(temp, { recursive: true });
  let scene = json("scene.json"); for (const i of D.blocks.keys()) scene = addToScene(scene, json(`models/${name}-${i + 1}.json`), center);
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
  if (existsSync(join(folder, "trees.bin"))) plant();
}
