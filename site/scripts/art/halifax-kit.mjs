// What the drawings of Halifax share: heights from the national laser scan, the walls of the two forts, and saving a model or putting it on the map.
// Outlines come from OpenStreetMap. Where a wall's height is concerned, the scan decides. Everything is in meters east and north of a spot, and heights are above the sea until the end.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { heights } from "../../../packages/opencities/src/builder/canada.mjs";
import { inside, METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";

const { cos, sin, hypot, min, max, ceil, PI } = Math;
/** OpenStreetMap lies this far east and north of the scan here, measured on the walls of the Citadel, Province House and St. Mary's. */
const MOVED = [0, 0.6];
export const SCAN = "https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b";
export const [folder] = process.argv.slice(2);
/** `GLB=/folder` only saves the models there and leaves the map alone. */
export const only = process.env.GLB;
if (!folder && !only) throw new Error("Say which place, such as places/ca/halifax, or set GLB=/folder to only save the models.");

export const spotOf = (at, [x, y]) => [at[0] + y / METERS, at[1] + x / (METERS * cos((at[0] * PI) / 180))].map((v) => Math.round(v * 1e7) / 1e7);
/** Heights above the sea around a spot, blended between the scan's square meters. */
export async function scan(layer, at, half) {
  const { up, n } = await heights(layer, at, half, MOVED), get = (c, r) => max(-10, up[min(n - 1, max(0, r)) * n + min(n - 1, max(0, c))]) / 10;
  return (x, y) => { const c = x + half - 0.5, r = half - y - 0.5, i = Math.floor(c), j = Math.floor(r), u = c - i, v = r - j; return (get(i, j) * (1 - u) + get(i + 1, j) * u) * (1 - v) + (get(i, j + 1) * (1 - u) + get(i + 1, j + 1) * u) * v; };
}
/** How high the map's own ground stands at a spot, or the scan's when only a file is saved. */
export async function groundAt(at) {
  if (only) return (await scan("ground", at, 20))(0, 0);
  const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = json("place.json"), kx = METERS * cos((center[0] * PI) / 180);
  return groundFrom(json("scene.json").hills)([(at[1] - center[1]) * kx * 2, (at[0] - center[0]) * METERS * 2]);
}

/** Saves a model, or puts it on the map. `k` comes from masonry(), with heights above the sea. */
export async function finish(k, at, { fences, ...o }) {
  k.lower(await groundAt(at));
  const id = o.name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (only) { writeFileSync(join(only, `${id}.glb`), k.save()); console.log(`${id}.glb`); return; }
  const dir = mkdtempSync(join(tmpdir(), "halifax-")), file = join(dir, "model.glb");
  writeFileSync(file, k.save());
  // Only the buildings that this map has can be stood in for.
  const scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")), known = new Set([...scene.buildings.map((b) => b[0]), ...(scene.parts ?? []).map((p) => p[9])]);
  for (const m of scene.models ?? []) known.add(m.id);
  try {
    await addLandmark(folder, file, { by: "gdilla", at, terrainFit: true, source: SCAN, license: "ODbL-1.0", credit: "Natural Resources Canada, High Resolution Digital Elevation Model Mosaic, and OpenStreetMap contributors, edited by OpenCities", ...o, replaces: (o.replaces ?? []).filter((v) => known.has(v)) }, console.log);
  } finally { rmSync(dir, { recursive: true }); }
  if (!fences) return;
  // Walls that the model draws, so the map's own don't stand beside them. `npm run fences` reads the list.
  const own = join(folder, "models", `${id}.json`);
  writeFileSync(own, readFileSync(own, "utf8").replace(/"corners":/, `"fences": ${JSON.stringify(fences).replaceAll(",", ", ")},\n  "corners":`));
}

// ————— The walls of the forts. Each line has the high side on its left and the low side, such as the ditch, on its right.
/** The Citadel's middle, and the middle of Fort Charlotte on Georges Island. */
export const CITADEL = [44.6475, -63.5802], CHARLOTTE = [44.641, -63.5597];
const RUBBLE = "stone #726b63", GRANITE = "ashlar #9b9891", COPE = "stone #a5977f", back = (p) => [...p].reverse();
/** `yard` is a narrow court where the scan sees the roof beside the wall and not the ground, so its foot is given. `out` moves a line toward its low side, where the scan sees the face. `drop` is how far the top of the stones lies under the turf 1.8 m behind them. */
export const WALLS = {
  citadel: [
    { name: "escarp", closed: true, out: 0.7, drop: 1.2, stone: RUBBLE, points: [[44.5, -142.5], [79.8, -89.2], [126.9, -48.8], [58.3, -9.8], [57.2, 2.4], [51.6, 60.4], [-18.1, 46.5], [-77.6, 100.4], [-107.2, 36.1], [-144.6, -1.7], [-90.9, -29.3], [-72, -20.1], [6.9, -76.8], [3.2, -98.1]] },
    { name: "counterscarp", closed: true, out: 0.7, drop: 0.1, stone: RUBBLE, points: back([[150.9, -48.1], [68.7, -3.3], [68, 3.4], [62.4, 61.5], [58.9, 66.7], [51.1, 68.9], [-14.5, 57], [-83.4, 121.2], [-101.8, 81.8], [-151, 85.2], [-156.8, 79], [-136.8, 25.1], [-163.2, -5.6], [-150.1, -16], [-96, -43.8], [-71.9, -56.2], [-74.7, -102.1], [-69.6, -107.6], [-64.8, -107], [-25.4, -91], [28.9, -150.1], [45.5, -163.5], [71.5, -127.9], [123.5, -137.9], [129.7, -131.5], [116.2, -76.8]]) },
    { name: "parade", closed: true, out: 0.7, drop: 0.3, stone: GRANITE, arches: 5.6, yard: { at: [-88.7, 8], far: 22, foot: 66.2 }, points: back([[47.7, -103.9], [97.2, -56.5], [97.2, -48.4], [45.4, -19.7], [43.9, 1.4], [39.2, 44.7], [-22, 31.2], [-69.8, 75.5], [-93.7, 23.9], [-104, 7], [-83.9, -8.4], [-73.5, 2], [-42.4, -21.7], [26.8, -74.4], [18.7, -84.8], [43.5, -104.6]]) },
    { name: "north ravelin", closed: true, out: 0.7, drop: 1, stone: RUBBLE, points: [[-131, 31.7], [-119.3, 43.6], [-105.4, 74.5], [-151.4, 77.5]] },
    { name: "west ravelin", closed: true, out: 0.7, drop: 1, stone: RUBBLE, points: [[-66.5, -100.4], [-29.8, -83.5], [-45, -69.4], [-63.2, -60.4]] },
    { name: "south ravelin", closed: true, out: 0.7, drop: 1, stone: RUBBLE, points: [[74.4, -122.7], [118.7, -131.3], [107.8, -84], [89, -99.7]] },
  ],
  charlotte: [
    { name: "escarp", out: 0.5, drop: 0.4, stone: RUBBLE, points: [[-5.5, -34.6], [20.1, -68.5], [53.4, -79.1], [90.8, -58], [102.1, -23.1], [90.7, 7.5], [60.3, 30.4], [7.9, 50.9]] },
    { name: "west wall", out: 0.5, drop: 0.4, stone: RUBBLE, points: [[-27.2, 6.6], [-6.6, -29.1]] },
    { name: "counterscarp", out: 0.5, drop: 0.1, stone: RUBBLE, points: [[112.3, -26.9], [108, -45.1], [102.8, -60.6], [95.4, -69.3], [79.1, -77.8], [56, -87.4], [22, -76.4]] },
  ],
};
/** Small buildings on the ramparts and ravelins, which the scan's top layer would turn into mounds: the middle, the direction of the ridge in degrees from east, how far the level ground reaches along and across it, and its height above the sea. */
const HUTS = [[[94, -104], -42, 7.8, 5.2, 69.5], [[-120.6, 57.1], -33, 7.6, 5.2, 69.3], [[99.8, -62.3], -45, 4.6, 3.8, 72.8], [[-6.3, -54.7], -36.5, 4, 2.6, 72.5]];
export const hutAt = (x, y) => HUTS.find(([at, turn, along, across]) => { const a = (turn * PI) / 180, p = x - at[0], q = y - at[1]; return Math.abs(p * cos(a) + q * sin(a)) < along && Math.abs(q * cos(a) - p * sin(a)) < across; })?.[4];
/** A line moved `d` meters toward its low side, or toward its high side when `d` is below zero. */
function shift(points, d, closed) {
  const n = points.length, dir = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  return points.map((p, i) => {
    const u = closed || i ? dir(points[(i + n - 1) % n], p) : dir(p, points[1]), v = closed || i < n - 1 ? dir(p, points[(i + 1) % n]) : u, k = max(0.35, 1 + u[0] * v[0] + u[1] * v[1]);
    return [p[0] + ((u[1] + v[1]) * d) / k, p[1] - ((u[0] + v[0]) * d) / k];
  });
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** A fort's walls with their heights read from the scan. */
export async function fort(name) {
  const at = { citadel: CITADEL, charlotte: CHARLOTTE }[name], seen = await scan("top", at, 260), cap = { citadel: 75.2, charlotte: 26.5 }[name], bare = await scan("ground", at, 260);
  // Masts and their wires aren't ground. Nothing else on the ramparts is as high as this.
  const top = (x, y) => min(cap, seen(x, y));
  const walls = WALLS[name].map((w) => {
    const face = shift(w.points, w.out, w.closed), n = face.length, count = w.closed ? n : n - 1, ring = (d) => shift(face, -d, w.closed), behind = ring(1.8);
    const edges = Array.from({ length: count }, (_, i) => {
      const a = face[i], b = face[(i + 1) % n], long = hypot(b[0] - a[0], b[1] - a[1]);
      const out = [(b[1] - a[1]) / long, -(b[0] - a[0]) / long];
      const read = (t) => {
        const p = mix(a, b, t), q = mix(behind[i], behind[(i + 1) % n], t), low = [2.8, 3.5, 4.2].map((d) => top(p[0] + out[0] * d, p[1] + out[1] * d)).sort((x, y) => x - y);
        const s = [-1.5, 0, 1.5].map((d) => top(q[0] + (-out[1]) * d, q[1] + out[0] * d)).sort((x, y) => x - y);
        const court = w.yard && [a, b].every((v) => hypot(v[0] - w.yard.at[0], v[1] - w.yard.at[1]) < w.yard.far);
        return { foot: court ? w.yard.foot : low[0], top: s[1] - w.drop };
      };
      // Neighboring readings are evened out, or a cannon or a bush would lift the stones.
      const parts = max(1, ceil(long / 4)), raw = Array.from({ length: parts + 1 }, (_, j) => read(j / parts)), even = raw.map((r, j) => { const l = raw[max(0, j - 1)], m = raw[min(parts, j + 1)]; return { foot: (l.foot + 2 * r.foot + m.foot) / 4, top: j && j < parts ? (l.top + 2 * r.top + m.top) / 4 : r.top }; });
      return { a, b, i, long, out, parts, at: (t) => { const j = min(parts - 1, Math.floor(t * parts)), u = t * parts - j; return { foot: even[j].foot * (1 - u) + even[j + 1].foot * u, top: even[j].top * (1 - u) + even[j + 1].top * u }; } };
    });
    return { ...w, face, edges, ring, count };
  });
  const LEAST = 0.9, stands = (r) => r.top - r.foot > LEAST;
  /** The ground for the map's finer grid. It stays low for `behind` meters under the top of each wall, so it can't stick out through the stones, and the model covers that strip. */
  const ground = (behind) => (x, y) => {
    let best;
    for (const w of walls) for (const e of w.edges) {
      const u = [e.b[0] - e.a[0], e.b[1] - e.a[1]], t = min(1, max(0, ((x - e.a[0]) * u[0] + (y - e.a[1]) * u[1]) / (e.long * e.long))), p = mix(e.a, e.b, t), d = hypot(x - p[0], y - p[1]);
      if (d < 3 + behind && (!best || d < best.d)) { const r = e.at(t); if (stands(r)) best = { d, foot: r.foot, low: (x - p[0]) * e.out[0] + (y - p[1]) * e.out[1] > 0 }; }
    }
    return best && (best.d < behind || (best.low && best.d < 2.8)) ? best.foot : undefined;
  };
  // On the parade and in the ditch, visitors, cars and carts aren't ground either, so there the lowest spot nearby counts.
  const floor = (x, y) => min(...[[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5], [1.8, 1.8], [-1.8, 1.8], [1.8, -1.8], [-1.8, -1.8]].map(([a, b]) => top(x + a, y + b)));
  const within = (w, p) => w.closed && inside(p, w.face), named = (end) => walls.filter((w) => w.name.endsWith(end));
  const flat = (p) => named("parade").some((w) => within(w, p)) || (walls.some((w) => w.name === "counterscarp" && within(w, p)) && ![...walls.filter((w) => w.name === "escarp"), ...named("ravelin")].some((w) => within(w, p)));
  const open = (x, y) => (flat([x, y]) ? floor(x, y) : top(x, y));
  return { at, walls, top, open, bare, ground, stands };
}
/** Draws the stones of a fort's walls, with a strip of turf behind them that reaches `wide` meters. `paths` names walls with a path of another material right behind the coping. */
export function drawWalls(k, { walls, top, stands }, wide, turf, paths = {}) {
  const { s } = k, p3 = ([x, y], z) => [x, z, -y], steps = [0, 0.7, 1.8, 3.2, 4.6, 6, 7.5, 9.5].filter((d, i, l) => i < 2 || l[i - 1] < wide);
  for (const w of walls) {
    const rings = steps.map((d) => w.ring(d)), n = w.face.length;
    for (const e of w.edges) for (let j = 0; j < e.parts; j++) {
      const t0 = j / e.parts, t1 = (j + 1) / e.parts, r0 = e.at(t0), r1 = e.at(t1);
      if (!stands(r0) && !stands(r1)) continue;
      const at = (q, t) => mix(rings[q][e.i], rings[q][(e.i + 1) % n], t), h = (q, t, r) => (q < 2 ? r.top : min(top(...at(q, t)) + 0.1, q < 4 && paths[w.name] ? r.top + 0.5 : 1e3));
      const lip = 0.12, o = (t) => { const p = at(0, t); return [p[0] + e.out[0] * lip, p[1] + e.out[1] * lip]; };
      s.quad(w.stone, p3(at(0, t0), r0.foot - 1.5), p3(at(0, t1), r1.foot - 1.5), p3(at(0, t1), r1.top - 0.3), p3(at(0, t0), r0.top - 0.3));
      // The coping stands out a little over the face.
      s.quad(COPE, p3(at(0, t0), r0.top - 0.3), p3(at(0, t1), r1.top - 0.3), p3(o(t1), r1.top - 0.3), p3(o(t0), r0.top - 0.3));
      s.quad(COPE, p3(o(t0), r0.top - 0.3), p3(o(t1), r1.top - 0.3), p3(o(t1), r1.top), p3(o(t0), r0.top));
      s.quad(COPE, p3(o(t0), r0.top), p3(o(t1), r1.top), p3(at(1, t1), r1.top), p3(at(1, t0), r0.top));
      for (let q = 1; q + 1 < steps.length; q++) s.quad((q < 3 && paths[w.name]) || turf, p3(at(q, t0), h(q, t0, r0)), p3(at(q, t1), h(q, t1, r1)), p3(at(q + 1, t1), h(q + 1, t1, r1)), p3(at(q + 1, t0), h(q + 1, t0, r0)));
    }
  }
}
/** Drawing along a building's own two directions: `f([u, v])` in meters from the spot, for a building turned `degrees` counterclockwise from east. */
export const turned = (degrees, [x, y] = [0, 0]) => { const a = (degrees * PI) / 180, c = cos(a), d = sin(a); return ([u, v]) => [x + u * c - v * d, y + u * d + v * c]; };
