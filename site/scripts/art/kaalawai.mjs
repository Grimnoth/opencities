// Draws Kaalawai Place in Honolulu: the lane down to the shore, 27 houses, their walls, hedges, lawns and pools, and plants its trees.
//   node site/scripts/art/kaalawai.mjs places/us/honolulu
// Run it again after `npm run new`, `npm run measure` or another change of the ground.
// Everything in kaalawai.json is measured in the 2020 laser scan of the US Geological Survey (HI_NOAAMauiOahu_2_B20), about 25 points to a square meter: roofs, the lane, hedges, trees, and lawns and pools from how strongly they reflect. The ids are OpenStreetMap's.
// Colors, doors, windows and the kinds of plants are typical ones. No open photo of the lane was found.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { PALM, SPREADING, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { islandHouse, LOOK, topAt } from "./island-houses.mjs";
import { london, side } from "./london-kit.mjs";

const { PI, abs, cos, hypot, min, round, sin } = Math, D = JSON.parse(readFileSync(new URL("kaalawai.json", import.meta.url), "utf8")), folder = process.argv[2];
const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), center = json("place.json").center, hills = json("scene.json").hills, p = project(center), A = (D.turn * PI) / 180;
const spot = (u, v) => ({ lat: D.at[0] + (u * sin(A) + v * cos(A)) / 111320, lon: D.at[1] + (u * cos(A) - v * sin(A)) / (111320 * cos((D.at[0] * PI) / 180)) }), half = (u, v) => p.exact(spot(u, v));
const viewed = groundOf(hills), ground = (u, v) => { const [x, y] = half(u, v); return viewed(x / 2, -y / 2); }, zero = groundFrom(hills)(half(0, 0));
const LAWN = "lawn #6f8a49", SOIL = "dull #6a6049", PAVED = "concrete #b4ada0", ASPHALT = "dull #56575a", WATER = "paint #4f9fb0", GREEN = ["planting #5b7541", "planting #6a8147", "planting #506c40"];

/** How far the paving lies over the map's ground, in meters. */
const LIFT = 0.14;

/** A flat piece laid on the ground. Triangles are split until they follow it. */
function lay({ s }, m, ring, lift, step) {
  const list = ShapeUtils.triangulateShape(ring.map((q) => new Vector2(...q)), []).map((t) => t.map((i) => ring[i]));
  while (list.length) {
    const t = list.pop(), long = [0, 1, 2].map((i) => hypot(t[i][0] - t[(i + 1) % 3][0], t[i][1] - t[(i + 1) % 3][1])), i = long.indexOf(Math.max(...long));
    if (long[i] > step) { const [a, b, c] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]], h = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; list.push([a, h, c], [h, b, c]); continue; }
    const turn = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]);
    if (abs(turn) > 1e-5) s.tri(m, ...(turn > 0 ? t : [t[0], t[2], t[1]]).map(([u, v]) => [u, ground(u, v) + lift, -v]));
  }
}
const box = ([w, e, s, n]) => [[w, s], [e, s], [e, n], [w, n]];

/** Hedges and bushes, as one leafy surface over the squares where the scan saw plants. */
function hedges({ s }, simple) {
  const { west, north, rows } = D.hedge, high = (r, c) => { const v = rows[r]?.charCodeAt(c) - 48; return v > 0 ? min(3.4, v / 5) : 0; }, n = rows[0].length;
  // A corner is as high as the plants around it, and a little uneven.
  const roll = (r, c) => abs(sin(r * 127.1 + c * 311.7) * 43758.5453) % 1, corner = (r, c) => { const l = [high(r - 1, c - 1), high(r - 1, c), high(r, c - 1), high(r, c)].filter(Boolean), u = west + c + (roll(r, c) - 0.5) * 0.5, v = north - r + (roll(c, r) - 0.5) * 0.5; return [u, v, l.length ? (l.reduce((a, b) => a + b) / l.length) * ([1, 0.45, 0.6, 0.72, 1][l.length]) + (roll(r + 9, c) - 0.5) * 0.35 : 0]; };
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < n; c++) {
    if (!high(r, c)) continue;
    const m = simple ? GREEN[0] : GREEN[(((r >> 2) * 7 + (c >> 2) * 13) % 3)], q = [corner(r + 1, c), corner(r + 1, c + 1), corner(r, c + 1), corner(r, c)], at = ([u, v, h]) => [u, ground(u, v) + h, -v], mid = q.reduce((a, b) => a.map((v, i) => v + b[i] / 4), [0, 0, 0]);
    mid[2] += (roll(r, c + 5) - 0.3) * 0.4;
    if (simple) { s.quad(m, ...q.map(at)); } else q.forEach((a, i) => s.tri(m, at(a), at(q[(i + 1) % 4]), at(mid)));
    [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([dr, dc], i) => { if (high(r + dr, c + dc)) return; const a = q[i], b = q[(i + 1) % 4], low = ([u, v]) => [u, ground(u, v) - 0.1, -v]; s.quad(m, low(a), low(b), at(b), at(a)); });
  }
}

function draw(simple) {
  const d = london(), { k, s } = d, step = simple ? 12 : 5, lift = simple ? 0.3 : LIFT;
  // The pieces meet without overlapping, so none shows through another.
  lay(d, ASPHALT, D.lane, lift, step);
  for (const [m, list] of [[PAVED, D.paved], [SOIL, D.soil], [LAWN, D.lawn]]) for (const r of list) lay(d, m, r, lift, step);
  for (const [w, e, so, n] of D.pools) {
    const y = Math.max(...box([w, e, so, n]).map((q) => ground(...q))) + 0.1, ring = (o, h) => box([w - o, e + o, so - o, n + o]).map(([u, v]) => [u, h, -v]);
    s.skin("stone #c9c2b4", [ring(0.45, y - 1.2), ring(0.45, y)], { cap: false }); const a = ring(0.45, y), b = ring(0, y), c = ring(0, y - 0.1);
    a.forEach((q, i) => { const j = (i + 1) % 4; s.quad("stone #c9c2b4", q, a[j], b[j], b[i]); s.quad("stone #c9c2b4", b[i], b[j], c[j], c[i]); }); s.quad(WATER, ...c);
  }
  for (const [id, h] of Object.entries(D.houses)) {
    const [, w, e, so, n] = h.parts[0], c = [(w + e) / 2, (so + n) / 2], up = ground(...c) - h.ground, seed = Number(id.slice(-5)), at = c[0] < 0 ? 1 : -1;
    islandHouse(d, h, seed, { lift: up, simple, facing: at });
    if (simple) continue;
    for (const [house, a, b, y0, y1] of D.panels) if (house === id) for (let u = a; u + 1 < b; u += 1.08) for (let v = y0; v + 1.6 < y1; v += 1.72) { const q = ([x, y], o) => [x, topAt(h.parts, x, y) + up + o, -y], r = box([u, u + 1.02, v, v + 1.66]); s.quad("metal #20262f", ...r.map((x) => q(x, 0.14))); r.forEach((x, i) => { const z = r[(i + 1) % 4]; s.quad("metal #8d9092", q(x, 0.02), q(z, 0.02), q(z, 0.14), q(x, 0.14)); }); }
  }
  // Walls step down the slope, a few meters at a time.
  if (!simple) D.walls.forEach(([a, b, c, e, tall], i) => { const f = side([a, b], [c, e]), n = Math.max(1, round(f.long / 4)), m = i % 3 ? "stone #cbc2b0" : LOOK.rock; for (let j = 0; j < n; j++) { const u0 = (f.long * j) / n, u1 = (f.long * (j + 1)) / n, y = Math.max(ground(...f.plan(u0)), ground(...f.plan(u1))); d.curb(m, f, u0, u1, y - 1.2, y + tall, -0.12, 0.12); d.curb("stone #d9d2c3", f, u0, u1, y + tall, y + tall + 0.07, -0.17, 0.17); } });
  hedges(d, simple);
  d.lower(zero); d.turn(D.turn);
  return d.save();
}

const THICK = 0.3, within = ([x, y], ring) => ring.reduce((on, [a, c], i) => { const [e, f] = ring[(i + 1) % ring.length]; return c > y !== f > y && x < ((e - a) * (y - c)) / (f - c) + a ? !on : on; }, false);

/** Adds the garden walls to the light version, which is what people bump into. Making a shape lighter flattens anything this thin, so they go in afterward, and thick enough to stop someone who runs. */
function addWalls(model) {
  const last = [0, 0, 0], [e0, n0] = half(0, 0), put = ([u, y, w]) => { const [e, n] = half(u, w); [(e - e0) * 5, (y - zero) * 10, (n - n0) * 5].forEach((v, k) => { model.corners.push(round(v) - last[k]); last[k] = round(v); }); }, faces = ["#cbc2b0", "stone"];
  model.corners.forEach((d, i) => { last[i % 3] += d; });
  for (const [a, b, c, e, tall] of D.walls) for (let l = hypot(c - a, e - b), n = Math.max(1, round(l / 4)), j = 0; j < n; j++) {
    const at = (t) => [a + ((c - a) * t) / n, b + ((e - b) * t) / n], [p, q] = [at(j), at(j + 1)], x = (-(e - b) / l) * THICK, y = ((c - a) / l) * THICK, up = Math.max(ground(...p), ground(...q)) + tall, first = model.corners.length / 3;
    for (const h of [up - tall - 1.2, up]) for (const [u, w] of [[p[0] - x, p[1] - y], [q[0] - x, q[1] - y], [q[0] + x, q[1] + y], [p[0] + x, p[1] + y]]) put([u, h, w]);
    for (const [i, o, m, k] of [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) faces.push(...[i, o, m, i, m, k].map((v) => v + first));
  }
  model.faces.push(faces);
}

/** Where garden walls and hedges stand, so they stop people too. Each belongs to the nearest house. */
function barriers(houses) {
  const rings = D.walls.map(([a, b, c, e]) => { const l = hypot(c - a, e - b), x = (-(e - b) / l) * THICK, y = ((c - a) / l) * THICK; return [[a - x, b - y], [c - x, e - y], [c + x, e + y], [a + x, b + y]]; });
  // The squares of the hedges, joined into larger boxes.
  const { west, north, rows } = D.hedge, left = rows.map((r) => [...r].map((v) => v > "0"));
  left.forEach((row, r) => row.forEach((on, c) => {
    if (!row[c]) return;
    let e = c + 1, f = r + 1;
    while (row[e]) e++;
    while (left[f]?.slice(c, e).every(Boolean)) f++;
    for (let i = r; i < f; i++) left[i].fill(false, c, e);
    rings.push(box([west + c, west + e, north - f, north - r]));
  }));
  const middle = Object.entries(D.houses).map(([id, h]) => [id, h.parts.map(([, w, e, s, n]) => [w, e, s, n])]), away = ([x, y], [w, e, s, n]) => hypot(Math.max(w - x, 0, x - e), Math.max(s - y, 0, y - n));
  return rings.map((ring) => {
    const q = [0, 1].map((k) => (ring[0][k] + ring[2][k]) / 2), [building] = middle.map(([id, parts]) => [id, min(...parts.map((p) => away(q, p)))]).reduce((a, b) => (b[1] < a[1] ? b : a));
    return { building, outline: ring.map((c) => { const { lat, lon } = spot(...c); return [lat, lon].map((n) => round(n * 1e6) / 1e6); }) };
  }).filter((b) => houses.some((h) => h.building === b.building));
}

/** Strips that hold people up on the paving and the lawns. A strip is as narrow as they come, and reaches 1.8 m to both sides. They overlap, and the highest counts, so each lies as low as the ground beside it. */
function floors() {
  const WIDE = 1.8, low = (u, v) => min(ground(u - 1.35, v), ground(u, v), ground(u + 1.35, v)), on = (u, v) => [-WIDE, 0, WIDE].every((o) => within([u + o, v], D.edge) || within([u + o, v], D.lane)), out = [];
  for (let u = -39.65; u < 68; u += 0.9) {
    let strip = [];
    const end = () => { if (strip.length > 1) out.push([2, ...strip.flatMap(([a, v]) => [...half(a, v).map((n) => round(n * 10) / 10), round((low(a, v) + LIFT) * 200) / 100])]); strip = []; };
    for (let v = -106; v <= 79; v += 1) {
      if (!on(u, v)) { end(); continue; }
      const [a, b] = strip.slice(-2);
      // A spot goes when a straight line between its neighbors is as good.
      if (b && v - a[1] < 12 && abs(low(...b) - (low(...a) + (low(u, v) - low(...a)) * (b[1] - a[1]) / (v - a[1]))) < 0.01) strip.pop();
      strip.push([u, v]);
    }
    end();
  }
  return out;
}

/** Plants the trees of the scan. Any that an earlier run or the first map put on this block goes first. */
function plant() {
  const file = join(folder, "trees.bin"), b = readFileSync(file), all = Array.from({ length: b.length / 6 }, (_, i) => [0, 2, 4].map((o) => b.readInt16LE(i * 6 + o))), edge = D.edge.map((q) => half(...q));
  const kept = all.filter((t) => !within(t, edge)), own = D.trees.map(([u, v, tall, wide]) => [...half(u, v).map(round), withShape(round(tall * 10), wide < 2.7 || tall / wide > 3.2 ? PALM : wide > 4.5 ? SPREADING : 0)]), far = ([x, y]) => hypot(x, y);
  const out = [...kept, ...own].sort((q, r) => far(q) - far(r)), to = Buffer.alloc(out.length * 6);
  out.forEach((t, i) => t.forEach((v, j) => to.writeInt16LE(v, i * 6 + j * 2)));
  writeFileSync(file, to);
  console.log(`${own.length} trees planted, ${all.length - kept.length} taken out.`);
}

if (folder) {
  const dir = mkdtempSync(join(tmpdir(), "kaalawai-")), [full, plain] = ["full.glb", "plain.glb"].map((f) => join(dir, f)), [building, ...replaces] = Object.keys(D.houses);
  writeFileSync(full, draw(false)); writeFileSync(plain, draw(true));
  const model = await addLandmark(folder, full, {
    id: "kaalawai-place", name: "Kaalawai Place", building, replaces, houses: true, terrainFit: true, plain, at: D.at, by: "andyszy", source: "https://www.usgs.gov/3d-elevation-program", license: "ODbL-1.0", credit: "US Geological Survey 3DEP",
    notes: "Roofs, the lane, hedges, walls, lawns and pools are measured in the 2020 USGS laser scan, on OpenStreetMap's houses. Colors, doors, windows and the kinds of plants are typical ones, because no open photo of the lane was found.",
  }, console.log);
  rmSync(dir, { recursive: true });
  // An earlier run's walls and hedges are on the map by now. Each house's own outline comes first.
  model.houses = model.houses.filter((h, i, all) => all.findIndex((o) => o.building === h.building) === i);
  addWalls(model);
  model.houses.push(...barriers(model.houses));
  saveModel(folder, model);
  const scene = addToScene(json("scene.json"), model, center), block = D.edge.concat(D.lane).map((q) => half(...q)), [w, e, s, n] = [0, 1].flatMap((k) => [min(...block.map((q) => q[k])), Math.max(...block.map((q) => q[k]))]), ours = ([, x, y]) => x > w && x < e && y > s && y < n, strips = floors();
  writeFileSync(join(folder, "scene.json"), JSON.stringify({ ...scene, floors: [...(scene.floors ?? []).filter((f) => !ours(f)), ...strips] }));
  console.log(`${model.houses.length} outlines stop people, and ${strips.length} strips hold them up.`);
  plant();
}
