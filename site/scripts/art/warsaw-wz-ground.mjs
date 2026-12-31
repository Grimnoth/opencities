// The ground around Trasa W-Z in Warsaw: the road's way down to the tunnel under Castle Square, both portals cut open with upright walls, and the viaduct beside the Copper-Roof Palace.
// Run with: node site/scripts/art/warsaw-wz-ground.mjs, after vistula-ground.mjs, centrum.mjs and `npm run roads`, and before warsaw-wz.mjs. It can run again at any time.
// It changes `hills`, `roads` and `decks` in scene.json, and `pits` and `tunnels` in place.json. Heights are the survey office's (GUGiK) open 1 m ground of 2025.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { addToScene } from "../../../packages/opencities/src/builder/landmark.mjs";
import { polandGround, toGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { finerOf } from "../../../packages/opencities/src/engine/fine.ts";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { sunk } from "../../../packages/opencities/src/engine/pit.ts";
import { putPits } from "./map-kit.mjs";
import { BORES, CUTS, nearest, offRoad, ROAD, TUNNEL } from "./warsaw-wz-line.mjs";

const { max, min, abs, round, hypot, floor, ceil } = Math;
const folder = new URL("../../../places/pl/warsaw/", import.meta.url).pathname, scene = JSON.parse(readFileSync(`${folder}scene.json`, "utf8")), place = JSON.parse(readFileSync(`${folder}place.json`, "utf8"));
const CENTER = place.center, KY = 111320, KX = KY * Math.cos((CENTER[0] * Math.PI) / 180), { half, across, low } = scene.hills, cell = (2 * half) / (across - 1), N = scene.hills.fine.across, small = cell / N;

const spots = [];
for (let x = -340; x <= 600; x += 90) for (let y = 560; y <= 940; y += 90) spots.push([CENTER[1] + x / KX, CENTER[0] + y / KY]);
const survey = await polandGround(spots, 2025, console.log);
/** The survey's height at a spot, evened out over a few meters. */
function truth(p, wide = 1) {
  const v = scan(p, wide), onLand = p[0] < 9 || (p[0] > 206 && p[0] < 378) || p[0] > 440;
  if (!onLand || p[0] < -97 || p[0] > 530) return v;
  // The road is even, so its ground is too. Beside it, nothing stands out above the sidewalks.
  const { far, up } = offRoad(p);
  return far < 8.6 ? up : far < 24 ? min(v, up + 0.05 + max(0, far - 12) * 0.6) : v;
}
function scan([x, y], wide) {
  const [e, n] = toGrid([CENTER[1] + x / KX, CENTER[0] + y / KY]);
  let sum = 0, count = 0;
  for (let i = -wide; i <= wide; i++) for (let j = -wide; j <= wide; j++) { const v = survey(e + i, n + j); if (v !== null) { sum += v; count++; } }
  return sum / count;
}
const sides = (ring) => ring.map((a, i) => [a, ring[(i + 1) % ring.length]]);
/** The closest spot on an outline, and which side of it that is. */
const closest = (p, ring) => sides(ring).map(([a, b]) => ({ ...nearest(p, a, b), a, b })).reduce((s, q) => (q.far < s.far ? q : s));
const step = (p, a, b, ring, way, far) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], s = inside([p[0] + n[0] * 0.05, p[1] + n[1] * 0.05], ring) === (way < 0) ? 1 : -1; return [p[0] + n[0] * far * s, p[1] + n[1] * far * s]; };
/** The street above: beside a cut, the height just outside its wall. */
function above(p) {
  for (const { edge } of CUTS) { const c = closest(p, edge); if (inside(p, edge) || c.far < 1) return truth(step(c.p, c.a, c.b, edge, 1, 1.8)); }
  return truth(p);
}

// ---------------------------------------------------------------- finer ground
let sum = 0;
const up = scene.hills.steps.map((s) => (sum += s) / 10), column = (x) => round((x + half) / cell), row = (y) => round((half - y) / cell), corner = (k) => [(k % across) * cell - half, half - floor(k / across) * cell];
const fine = new Map();
{ let k = 0, at = 0; sum = 0; for (const s of scene.hills.fine.squares) { k += s; fine.set(k, scene.hills.fine.steps.slice(at, at + N * N).map((v) => (sum += v) / 10)); at += N * N; } }
/** Squares made anew from the survey: [west, east, south, north]. The corners on the outer rim of the first stay as they are in the east and south, where the houses of Krakowskie Przedmieście stand. */
const blocks = [[-255, 32, 639, 767], [191, 223, 671, 799], [383, 543, 735, 895]].map(([w, e, s, n]) => ({ c0: column(w), c1: column(e), r0: row(n), r1: row(s) }));
const mine = new Set();
for (const { c0, c1, r0, r1 } of blocks) for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) mine.add(r * across + c);
for (const k of mine) for (const q of [k, k + 1, k + across, k + across + 1]) { const [x] = corner(q); if (x > 20 && x < 40) continue; up[q] = round((above(corner(q)) - low) * 10) / 10; }
const node = (k, i, j) => { const [x, y] = corner(k); return [x + i * small, y - j * small]; }, high = (p) => round((above(p) - low) * 10) / 10;
for (const k of mine) fine.set(k, Array.from({ length: N * N }, (_, m) => (m ? high(node(k, m % N, floor(m / N))) : up[k])));
// Beside the cuts, ground that was fine already gets the height above the wall.
for (const [k, own] of fine) if (!mine.has(k)) for (let m = 0; m < N * N; m++) { const p = node(k, m % N, floor(m / N)); if (CUTS.some(({ edge }) => inside(p, edge) || closest(p, edge).far < 1) || (p[0] > 206 && p[0] < 378 && offRoad(p).far < 12.5)) { own[m] = high(p); if (!m) up[k] = own[0]; } }
// A square that was fine already keeps heights along its west and north sides that nobody saw while its neighbor there was coarse.
for (const [k, own] of fine) if (!mine.has(k)) for (let i = 1; i < N; i++) { if (mine.has(k - 1)) own[i * N] = high(node(k, 0, i)); if (mine.has(k - across)) own[i] = high(node(k, i, 0)); }
for (const [k, own] of fine) own[0] = up[k];
const squares = [], steps = []; let square = 0, before = 0;
for (const k of [...fine.keys()].sort((a, b) => a - b)) { squares.push(k - square); square = k; for (const v of fine.get(k)) { const d = round(v * 10); steps.push(d - before); before = d; } }
before = 0;
scene.hills = { ...scene.hills, steps: up.map((v) => { const n = round(v * 10), s = n - before; before = n; return s; }), fine: { across: N, squares, steps } };
finerOf(scene.hills, up);
const drawn = groundOf(scene.hills), top = (x, y) => drawn(x, -y) + low;

// ---------------------------------------------------------------- the floors of the cuts
/** The survey's height on the floor, read a little way from the walls. */
function bottom(p, ring) {
  const near = sides(ring).filter(([a, b]) => a[2] !== "open").map(([a, b]) => ({ ...nearest(p, a, b), a, b, room: a[2] === "wall" ? 3.4 : 1.5 })).filter((c) => c.far < c.room).sort((a, b) => a.far - b.far);
  if (!near.length) return truth(p);
  // The scan smears a wall over a few meters, so this is the middle one of several spots that are clear of every wall.
  const c = near[0], clear = (q) => inside(q, ring) && sides(ring).every(([a, b]) => a[2] !== "wall" || nearest(q, a, b).far > 3), found = [];
  for (const d of [c.room, c.room + 1, c.room + 2.5]) for (const s of [0, -2, 2, -4, 4]) { const l = hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]), t = [(c.b[0] - c.a[0]) / l, (c.b[1] - c.a[1]) / l], q = step([c.p[0] + t[0] * s, c.p[1] + t[1] * s], c.a, c.b, ring, -1, d); if (clear(q)) found.push(truth(q)); }
  found.sort((a, b) => a - b);
  return found.length ? found[floor(found.length / 2)] : truth(step(c.p, c.a, c.b, ring, -1, c.room));
}
/** Splits a side where straight lines between the corners would miss the heights. */
function split(a, b, f, miss) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, ceil(l)), at = (i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], h = Array.from({ length: n + 1 }, (_, i) => f(at(i))), keep = [];
  const cut = (i, j) => { let most = miss, k = -1; for (let m = i + 1; m < j; m++) { const d = abs(h[m] - h[i] - ((h[j] - h[i]) * (m - i)) / (j - i)); if (d > most) [most, k] = [d, m]; } if (k > 0) { cut(i, k); keep.push(k); cut(k, j); } };
  cut(0, n);
  return [0, ...keep].map((i) => [...at(i), h[i]]);
}
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Triangles over an outline, with more corners inside wherever they miss the ground by more than `miss` meters. */
function cover(ring, f, miss, most, seeds = []) {
  const points = ring.map((p) => [...p]), rim = new Set(ring.map((_, i) => [i, (i + 1) % ring.length].sort((a, b) => a - b).join()));
  let faces = ShapeUtils.triangulateShape(ring.map(([x, y]) => new Vector2(x, y)), []).map((t) => (cross(...t.map((i) => points[i])) < 0 ? [t[0], t[2], t[1]] : t));
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), tests = [];
  for (let x = min(...xs); x < max(...xs); x += 1.5) for (let y = min(...ys); y < max(...ys); y += 1.5) if (inside([x, y], ring) && closest([x, y], ring).far > 1.4) tests.push([x, y, f([x, y])]);
  const flip = () => {
    for (let round = 0; round < 60; round++) {
      const seen = new Map(); let moved = false;
      for (let i = 0; i < faces.length && !moved; i++) for (let e = 0; e < 3; e++) {
        const [a, b, c] = [faces[i][e], faces[i][(e + 1) % 3], faces[i][(e + 2) % 3]], key = [a, b].sort((p, q) => p - q).join();
        if (rim.has(key)) continue;
        const other = seen.get(key);
        if (!other) { seen.set(key, { i, c }); continue; }
        const d = other.c, [A, B, C, D] = [a, b, c, d].map((q) => points[q]), m = [A, B, C].map(([x, y]) => [x - D[0], y - D[1], (x - D[0]) ** 2 + (y - D[1]) ** 2]);
        const det = m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
        if (det > 1e-6 && cross(A, D, C) > 1e-6 && cross(D, B, C) > 1e-6) { faces[i] = [a, d, c]; faces[other.i] = [d, b, c]; moved = true; break; }
      }
      if (!moved) return;
    }
  };
  flip();
  for (let n = 0; n < most + seeds.length; n++) {
    let worst = miss, spot = null, home = -1;
    for (const p of n < seeds.length ? [[...seeds[n], NaN]] : tests) for (let i = 0; i < faces.length; i++) { const [a, b, c] = faces[i].map((q) => points[q]), u = cross(b, c, p), v = cross(c, a, p), w = cross(a, b, p); if (u < 0 || v < 0 || w < 0) continue; const d = abs((a[2] * u + b[2] * v + c[2] * w) / (u + v + w) - p[2]); if ((n < seeds.length || d > worst) && min(u, v, w) > 0.2) [worst, spot, home] = [d, p, i]; break; }
    if (!spot && n < seeds.length) continue;
    if (!spot) break;
    if (n < seeds.length) spot[2] = f(spot);
    const k = points.push(spot) - 1, [a, b, c] = faces[home];
    faces.splice(home, 1, [a, b, k], [b, c, k], [c, a, k]);
    flip();
  }
  return faces.filter((t) => abs(cross(...t.map((i) => points[i]))) > 0.02).map((t) => t.map((i) => points[i]));
}
/** Corners along both edges of the road, so no piece of floor lies across it at a slant. */
const KERBS = ROAD.slice(1).flatMap((b, i) => { const a = ROAD[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 9)), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return Array.from({ length: n }, (_, k) => [-12, -8.4, 8.4, 12].map((d) => [a[0] + (t[0] * l * k) / n - t[1] * d, a[1] + (t[1] * l * k) / n + t[0] * d])).flat(); });
const latlon = ([x, y, h]) => [round((CENTER[0] + y / KY) * 1e7) / 1e7, round((CENTER[1] + x / KX) * 1e7) / 1e7, ...(h === undefined ? [] : [round(h * 100) / 100])];
const flatPits = [], pits = CUTS.map(({ name, edge, regions, stairs = [] }) => {
  const floors = regions.flatMap((ring) => {
    // Along open ground, the floor meets the ground that is drawn, a hand below it, so no gap shows.
    const f = (p) => bottom(p, ring), rim = sides(ring).flatMap(([a, b]) => (a[2] === "open" ? split(a, b, ([x, y]) => top(x, y) - 0.01, 0.04) : split(a, b, f, 0.25)));
    return cover(rim, f, 0.3, 25, KERBS.filter((p) => inside(p, ring) && closest(p, ring).far > 1.6));
  });
  // The first piece stands in for the hairline gaps between the others. A crumb below them all keeps those from growing walls.
  const all = [...stairs, ...floors], deep = min(...all.flat().map((p) => p[2])) - 0.3, [x0, y0] = regions[0].reduce((t, p) => [t[0] + p[0] / regions[0].length, t[1] + p[1] / regions[0].length], [0, 0]);
  const floor = [[[x0, y0, deep], [x0 + 0.02, y0, deep], [x0, y0 + 0.02, deep]], ...all];
  flatPits.push({ edge: edge.map(([x, y]) => [x, -y]), floor: floor.map((r) => r.map(([x, y, h]) => [x, -y, h - low])) });
  console.log(`${name}: ${edge.length} corners, ${floor.length} pieces of floor`);
  return { name, edge: edge.map(latlon), floor: floor.map((r) => r.map(latlon)) };
});
putPits((name) => name.startsWith("W-Z Route"), pits);
{
  // The two rows of lamps that warsaw-wz.mjs hangs, 46 in each.
  const LAMPS = { every: 4.2, across: 0.3, up: 5, color: "#ffb765" };
  const tunnels = BORES.map(([a, b]) => ({ from: latlon(ROAD[a]), to: latlon(ROAD[b]), levels: [0], width: TUNNEL.width, approach: 1.5, bare: true, lamps: LAMPS }));
  const text = readFileSync(`${folder}place.json`, "utf8").replace(/ {2}"tunnels": \[\n[^]*?\n {2}\],\n/, "");
  writeFileSync(`${folder}place.json`, text.replace('  "pits": [', () => `  "tunnels": [\n${tunnels.map((t) => `    ${JSON.stringify(t)}`).join(",\n")}\n  ],\n  "pits": [`));
}

// ---------------------------------------------------------------- the road
// One raised road for traffic, from the slope in the west, through the tunnel and over the viaduct. On the ground it lies just under the street, whose photo shows the real lanes.
const WIDE = 19.4, under = sunk(drawn, flatPits), deck = [WIDE];
for (let i = 0; i < ROAD.length; i++) {
  const [x, y, h] = ROAD[i], parts = i + 1 < ROAD.length && (x < 0 || (x > 204 && x < 380)) ? ceil(hypot(ROAD[i + 1][0] - x, ROAD[i + 1][1] - y) / 12) : 1;
  for (let k = 0; k < parts; k++) {
    const t = k / parts, q = [0, 1, 2].map((j) => ROAD[i][j] + ((ROAD[i + 1]?.[j] ?? 0) - ROAD[i][j]) * t), open = q[0] < 11 || (q[0] > 205 && q[0] < 380), [a, b] = [ROAD[max(0, i - 1)], ROAD[min(ROAD.length - 1, i + 1)]], l = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    let up = q[2] - low - 0.06;
    if (open) for (const s of [-9, -6, -3, 0, 3, 6, 9]) up = min(up, under(q[0] + n[0] * s, -(q[1] + n[1] * s)) - 0.1);
    deck.push(round(q[0] * 2), round(q[1] * 2), round(up * 20) / 10);
  }
}
const starts = ([, x, y]) => x === deck[1] && y === deck[2], old = scene.decks.findIndex((d) => d[0] === WIDE && starts(d));
if (old >= 0) scene.decks[old] = deck; else { scene.decks.push(deck); scene.deckColors?.push(null); }
// The map's own roads along this line go, because the raised road and the models' paving take their place. Up close they would lie on top of that paving.
const has = (r, x, y) => { for (let i = 1; i < r.length; i += 2) if (r[i] === x * 2 && r[i + 1] === y * 2) return true; return false; };
scene.roads = scene.roads.filter((r) => !((has(r, 434, 811.5) && (has(r, 382.5, 779) || has(r, 517, 870))) || (has(r, 11.5, 724.5) && has(r, -97, 705.5)) || (has(r, 206.5, 748) && (has(r, 382.5, 779) || has(r, 205, 747.5) || has(r, 245.5, 765.5)))));
// The street to Mariensztat begins beside the road, not in the middle of it, where its lamps would stand on the tracks.
scene.roads = scene.roads.map((r) => (has(r, 206.5, 748) && has(r, 238.5, 739.5) ? [r[0], ...r.slice(r.findIndex((v, i) => i % 2 === 1 && v === 477 && r[i + 1] === 1479))] : r));
// Every model stands on the new ground.
writeFileSync(`${folder}scene.json`, JSON.stringify(readdirSync(`${folder}models`).filter((f) => f.endsWith(".json")).reduce((s, f) => addToScene(s, JSON.parse(readFileSync(`${folder}models/${f}`, "utf8")), CENTER), scene)));
console.log(`${mine.size} squares from the survey, ${fine.size} finer squares in all, ${JSON.parse(readFileSync(`${folder}place.json`, "utf8")).pits.reduce((n, p) => n + p.edge.length, 0)} corners around all cuts`);
