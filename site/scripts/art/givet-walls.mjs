// Stands the stone ramparts of Charlemont and Fort Condé in Givet where the ground drops, as four 3D models.
//   node site/scripts/art/givet-walls.mjs
// Their lines come from IGN's BD TOPO (givet-walls.json). Each is moved onto the steepest spot of the laser scan's bare ground, which also gives the height on both sides.
// The map's ground needs 2 m to climb, so every wall is thick enough to hide that slope. Where the ground hardly drops, nothing is drawn.
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lambert93 } from "../../../packages/opencities/src/builder/france.mjs";
import { METERS, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";
import { glb, shape } from "./tools.mjs";

const PLACE = join(import.meta.dirname, "../../../places/fr/givet"), json = (f) => JSON.parse(readFileSync(f, "utf8")), { hypot, min, max, round, sign } = Math;
const { lines, fences } = json(join(import.meta.dirname, "givet-walls.json")), place = json(join(PLACE, "place.json")), map = project(place.center);
const STONE = "ashlar #8f8c84", COPING = "stone #a8a49a", FACE = 1.5, BACK = 1.9, OVER = 0.7, LEAST = 2.5, MOST = 16, STEP = 6;

// The bare ground every half meter, in four squares.
const [X, Y] = lambert93(50.136, 4.811).map(round), HALF = 900, N = HALF * 2, tiles = await Promise.all([[0, 0], [1, 0], [0, 1], [1, 1]].map(async ([i, j]) => {
  const x = X + (i - 1) * HALF, y = Y + (j - 1) * HALF, b = await getBytes(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: "IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93", STYLES: "", CRS: "EPSG:2154", BBOX: [x, y, x + HALF, y + HALF].join(), WIDTH: N, HEIGHT: N, FORMAT: "image/x-bil;bits=32" })}`, { timeout: 90_000 });
  if (b.length !== N * N * 4) throw new Error("The heights came back in another form.");
  return b;
}));
const bare = ([x, y]) => { const i = x < X ? 0 : 1, j = y < Y ? 0 : 1, c = Math.floor((x - X - (i - 1) * HALF) * 2), r = N - 1 - Math.floor((y - Y - (j - 1) * HALF) * 2); return c < 0 || r < 0 || c >= N || r >= N ? NaN : tiles[j * 2 + i].readFloatLE((r * N + c) * 4); };

/** One wall: its corners on the steepest spot, each with the way down and the ground above and below. */
function wall(points) {
  let p = points.map(([lat, lon]) => lambert93(lat, lon)); p = p.filter((q, i) => !i || hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 0.3); if (p.length < 2) return [];
  const sides = p.slice(1).map((b, i) => {
    const a = p[i], l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [d[1], -d[0]], at = (t, s) => bare([a[0] + d[0] * t + n[0] * s, a[1] + d[1] * t + n[1] * s]), ts = Array.from({ length: max(2, round(l / 2)) }, (_, k, c = max(2, round(l / 2))) => ((k + 0.5) / c) * l);
    let best = [0, 0]; for (let s = -4; s <= 4; s += 0.5) { const fall = ts.reduce((t, k) => t + at(k, s - 1) - at(k, s + 1), 0) / ts.length, score = Math.abs(fall) - Math.abs(s) * 0.08; if (score > Math.abs(best[1])) best = [s, fall]; }
    return { l, d, n, shift: best[0], fall: best[1] };
  });
  // A wall falls to one side along its whole line, so the long clear stretches decide.
  const down = sign(sides.reduce((t, q) => t + q.l * q.fall, 0)) || 1, corners = p.map((q, i) => {
    const a = sides[max(0, i - 1)], b = sides[min(sides.length - 1, i)], m = [a.n[0] + b.n[0], a.n[1] + b.n[1]], l = hypot(...m) || 1, u = [m[0] / l, m[1] / l], long = 1 / max(0.5, u[0] * a.n[0] + u[1] * a.n[1]), s = ((a.shift + b.shift) / 2) * long;
    return { x: q[0] + u[0] * s, y: q[1] + u[1] * s, out: [u[0] * down * long, u[1] * down * long] };
  });
  const list = [];
  corners.forEach((c, i) => {
    const e = corners[i + 1]; if (!e) return list.push(c);
    const s = sides[i], n = max(1, round(hypot(e.x - c.x, e.y - c.y) / STEP)), own = [s.n[0] * down, s.n[1] * down];
    for (let k = 0; k < n; k++) list.push(k ? { x: c.x + ((e.x - c.x) * k) / n, y: c.y + ((e.y - c.y) * k) / n, out: own } : c);
  });
  for (const q of list) { const l = hypot(...q.out), at = (s) => bare([q.x + (q.out[0] / l) * s, q.y + (q.out[1] / l) * s]), high = [-1.5, -2, -2.5, -3.5].map(at).sort((a, b) => a - b); q.high = high[2]; q.low = min(...[2, 2.5, 3].map(at)); }
  const first = points[0], turn = local(first);
  return list.map((q, i) => ({ ...q, spot: earth(first, turn([q.x, q.y])), high: [list[max(0, i - 1)].high, q.high, list[min(list.length - 1, i + 1)].high].sort((a, b) => a - b)[1] }));
}
const STEPS = 1e-4;
/** The survey's grid turned into meters east and north of a spot. */
function local([lat, lon]) {
  const z = lambert93(lat, lon), n = lambert93(lat + STEPS, lon), a = Math.atan2(n[0] - z[0], n[1] - z[1]), c = Math.cos(a), s = Math.sin(a), k = hypot(n[0] - z[0], n[1] - z[1]) / (STEPS * METERS);
  return ([x, y]) => [((x - z[0]) * c - (y - z[1]) * s) / k, ((x - z[0]) * s + (y - z[1]) * c) / k];
}

const earth = ([lat, lon], [e, n]) => [lat + n / METERS, lon + e / (METERS * Math.cos((lat * Math.PI) / 180))], walls = lines.map(wall);

const scene = json(join(PLACE, "scene.json")), ground = groundFrom(scene.hills), NOTE = "The lines are from IGN's BD TOPO, moved onto the steepest spot of its laser scan, LiDAR HD, which also gives the heights of both sides. Both are under Licence Ouverte 2.0, which allows sharing this model under CC BY 4.0 with credit to IGN. Nothing is from OpenStreetMap. The parapet and the colors are estimated from photos. Where the ground hardly drops, a wall is left out.";
/** A spot in the scene's half meters. */
const spotOf = ([lat, lon]) => map.exact({ lat, lon });
const WEST = 4.8066, EAST = 4.8135, CONDE = 50.1378;
for (const part of [
  // The tour and its pin go to the bastion above the town. The other two have the map id of one of their walls, and count as the same landmark through `also` in place.json.
  { id: "charlemont-east", at: [50.1351, 4.8165], has: ([lat, lon]) => lat < CONDE && lon >= EAST },
  { id: "charlemont-middle", building: "w836944833", at: [50.135, 4.8098], has: ([lat, lon]) => lat < CONDE && lon >= WEST && lon < EAST },
  { id: "charlemont-west", building: "w236092972", at: [50.1348, 4.8044], has: ([lat, lon]) => lat < CONDE && lon < WEST },
  { id: "fort-conde", at: [50.1398, 4.8043], has: ([lat]) => lat >= CONDE, building: "r11502157", name: "Fort Condé" },
]) {
  const s = shape(), to = local(part.at), zero = ground(spotOf(part.at)) + scene.hills.low; let long = 0; const drops = [];
  walls.forEach((list) => {
    if (!list.length) return;
    const P = (q, out, h) => { const [e, u] = to([q.x + q.out[0] * out, q.y + q.out[1] * out]); return [e, h - zero, -u]; };
    // Seen from outside, the wall runs from left to right when the way down is on the right of its line.
    const ok = (q) => q.high - q.low >= LEAST && q.high > 125;
    for (let i = 0; i + 1 < list.length; i++) {
      let [a, b] = [list[i], list[i + 1]]; if (!ok(a) || !ok(b) || !part.has(a.spot)) continue;
      const cross = (b.x - a.x) * a.out[1] - (b.y - a.y) * a.out[0]; if (cross > 0) [a, b] = [b, a];
      const top = (q) => q.high + OVER, foot = (q) => max(q.low - 1, q.high - MOST), lean = 0.3, [t0, t1, f0, f1] = [top(a), top(b), foot(a), foot(b)];
      const face = (m, ...c) => s.quad(m, ...c);
      face(STONE, P(b, FACE + lean, f1), P(a, FACE + lean, f0), P(a, FACE, t0), P(b, FACE, t1));
      face(COPING, P(b, FACE, t1), P(a, FACE, t0), P(a, -BACK, t0), P(b, -BACK, t1));
      face(STONE, P(a, -BACK, t0 - OVER - 1.2), P(b, -BACK, t1 - OVER - 1.2), P(b, -BACK, t1), P(a, -BACK, t0));
      const ends = [[list[i - 1], list[i], 0], [list[i + 2], list[i + 1], 1]];
      for (const [beyond, q] of ends) if (!beyond || !ok(beyond)) { const c = [P(q, FACE + lean, foot(q)), P(q, -BACK, foot(q)), P(q, -BACK, top(q)), P(q, FACE, top(q))]; face(STONE, ...c); face(STONE, ...c.reverse()); }
      long += hypot(b.x - a.x, b.y - a.y); drops.push(a.high - a.low);
    }
  });
  drops.sort((a, b) => a - b); console.log(`${part.id}: ${round(long)} m of walls, usually ${drops[drops.length >> 1].toFixed(1)} m high, at most ${min(MOST, drops.at(-1)).toFixed(1)} m.`);
  const file = join(tmpdir(), `givet-${part.id}.glb`); writeFileSync(file, glb(s));
  if (process.argv.includes("--draft")) continue;
  const m = await addLandmark(PLACE, file, { id: part.id, name: part.name ?? "Fort de Charlemont", building: part.building ?? "r11502184", by: "HackTechDev", at: part.at, source: "https://geoservices.ign.fr/bdtopo", license: "CC-BY-4.0", credit: "IGN, BD TOPO", partly: true, hollow: true, land: true, terrainFit: true, notes: NOTE }, console.log);
  if (part.id === "charlemont-west") { const f = join(PLACE, "models", `${m.id}.json`); writeFileSync(f, readFileSync(f, "utf8").replace('  "corners"', `  "fences": ${JSON.stringify(fences)},\n  "corners"`)); }
}
