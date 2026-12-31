// The sea cliffs of Varkala: a red laterite band above green slopes, with fallen boulders at the foot.
// The map's own ground has a height every 10 m, which turns these cliffs into soft green banks. Here every meter becomes a corner. Where each cliff runs is from OpenStreetMap, and how high it is from GEDTM30 through the map's own ground. The slopes, ledges, colors and boulders are estimated from openly licensed photos, listed in places/in/varkala/SOURCES.md.
// The map's own ground is lowered just enough to stay hidden behind them, and trees on the faces and close to the edge move inland, so run it once after npm run new, without the models that it made before: node site/scripts/art/varkala-cliffs.mjs places/in/varkala
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inside, METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { apart, drawRock, landOf, noise, sink } from "./crags.mjs";
import { glb, mix } from "./tools.mjs";

const [folder] = process.argv.slice(2), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json");
let scene = read("scene.json");
const forest = readFileSync(join(folder, "trees.bin")), trees = new Int16Array(forest.buffer.slice(forest.byteOffset, forest.byteOffset + forest.length)), stands = [];
const { abs, cos, sin, hypot, max, min, PI, round, floor } = Math, unit = (v) => max(0, min(1, v));
const LATERITE = ["#60392d", "#714537", "#805243", "#8f6650", "#9d7d61"], GRASS = ["#41682f", "#4a7034", "#3b602c"], SCRUB = ["#33562a", "#426430"], FOOT = "#3d632d", SOIL = "#8f6e50";

// Each line runs along the middle of the cliff, with the sea on its right. Two models can't share a map id. North Cliff is two lines on the map that meet at `cut`, so each has its own. The southern half of South Cliff has the id of the beach under it.
const CLIFFS = [
  { id: "varkala-cliff-north", seed: 11, halves: 2, cut: [8.7395, 76.69959], building: "w104721492", also: "w104721494", alsoId: "varkala-cliff", name: "Varkala Cliff", line: [[8.74249, 76.69883], [8.74221, 76.69882], [8.74177, 76.69899], [8.74124, 76.69924], [8.74077, 76.69952], [8.74039, 76.69961], [8.73972, 76.69966], [8.73961, 76.69965], [8.7395, 76.69959], [8.73883, 76.69966], [8.7382, 76.70003], [8.73808, 76.70041], [8.73797, 76.70119], [8.73788, 76.70134], [8.7378, 76.70159], [8.73772, 76.70172], [8.7376, 76.7018], [8.73742, 76.70234], [8.73729, 76.70245], [8.737, 76.70282], [8.73687, 76.70288], [8.73656, 76.70312], [8.73639, 76.7033], [8.73608, 76.70384], [8.73545, 76.70428], [8.73477, 76.70467], [8.73429, 76.70523], [8.73411, 76.70525]] },
  { id: "varkala-south-cliff", seed: 51, halves: 2, building: "w104725336", also: "r5641402", name: "South Cliff", line: [[8.73248, 76.70647], [8.73237, 76.70667], [8.73218, 76.70671], [8.73138, 76.7071], [8.7312, 76.70726], [8.73085, 76.70745], [8.73078, 76.70756], [8.7305, 76.70779], [8.73034, 76.708], [8.73014, 76.70818], [8.72995, 76.70822], [8.72984, 76.7084], [8.72981, 76.70869], [8.72974, 76.70881], [8.72957, 76.70885], [8.72941, 76.70879], [8.7293, 76.70881], [8.72903, 76.70907], [8.72888, 76.70912], [8.72866, 76.70927], [8.72834, 76.7096], [8.72827, 76.70978], [8.7281, 76.70982], [8.728, 76.71001], [8.72782, 76.71008], [8.72724, 76.71059], [8.72643, 76.7114], [8.72584, 76.71172], [8.72572, 76.71189], [8.72512, 76.71235], [8.72501, 76.71251], [8.72486, 76.71256], [8.72462, 76.71278], [8.7245, 76.71296], [8.7243, 76.7131], [8.72349, 76.71387], [8.72319, 76.7142], [8.72276, 76.71476], [8.72224, 76.7151], [8.72195, 76.71521]] },
];
/** How far each patch reaches toward the sea, in meters. Where the water is nearer, the patch ends just before it, because nothing hides its edge over the sea. */
const SEA = 20;
/** The map's ground may be lowered this far inland. The patch reaches on to where that ends, somewhere between these two, or a bank would stand along its edge. */
const INLAND = 21, REST = [18, 34];

/** Where the light comes from at each hour, as in engine/light.ts: east, up and south. */
const SUNRISE = [0.8, 0.42, 0.28], DAY = [[-0.12, 0.92, 0.42], [-0.62, 0.6, 0.5], [-0.84, 0.4, 0.24], [-0.5, 0.7, 0.5]];
/** How far a tree's shadow hangs in the air at worst, in meters. The map lays it on a flat sheet through the tree's foot, tilted by the slope of its ground (`land`) over 8 m to each side. Near an edge that sheet leaves the ground that people see (`seen`). */
function hang([x, y], tall, land, seen, suns) {
  const foot = land([x, y]), u = (land([x + 8, y]) - land([x - 8, y])) / 16, v = (land([x, y + 8]) - land([x, y - 8])) / 16;
  let most = 0;
  for (const [e, up, south] of suns) for (const [a, b, q] of [[0, 0, 1], [0, 0, 0.65], [0.33, 0, 0.65], [-0.33, 0, 0.65], [0, 0.33, 0.65], [0, -0.33, 0.65], [0, 0, 0.35]]) {
    const far = ((q - u * a - v * b) * tall) / max(0.3, 1 - (u * e - v * south) / up), dx = a * tall - (e / up) * far, dy = b * tall + (south / up) * far;
    most = max(most, foot + u * dx + v * dy + 0.5 - seen([x + dx, y + dy]));
  }
  return most;
}

/** Draws one cliff, in one piece or in two that meet in the middle. */
function draw({ line, id, seed, halves = 1, cut, alsoId = `${id}-2` }) {
  const home = line[line.length >> 1], KX = METERS * cos((home[0] * PI) / 180), to = ([lat, lon]) => [(lon - home[1]) * KX, (lat - home[0]) * METERS], from = ([x, y]) => [home[0] + y / METERS, home[1] + x / KX];
  let land = landOf(scene, center, { home });
  const points = line.map(to);
  // A spot every 2 m along the line, evened out, so the cliff bends instead of folding.
  let path = [];
  for (let i = 0; i + 1 < points.length; i++) { const [a, b] = [points[i], points[i + 1]], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 0; k < n; k++) path.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); }
  path.push(points.at(-1));
  const mean = (list) => list.reduce((s, v) => s + v, 0) / list.length;
  const even = (list, reach) => list.map((v, i) => { const r = min(reach, i, list.length - 1 - i), near = list.slice(i - r, i + r + 1); return Array.isArray(v) ? v.map((_, k) => mean(near.map((q) => q[k]))) : mean(near); });
  path = even(path, 5);
  // Out to the right of the line is the sea.
  const out = even(path.map((_, i) => { const a = path[max(0, i - 6)], b = path[min(path.length - 1, i + 6)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; }), 8);
  const beside = (i, d) => path[i].map((v, k) => v + out[i][k] * d);
  // How far it is to the water, never more than it really is: the least within 10 m, evened out over the same 10 m.
  const dry = scene.land.map((ring) => { const r = []; for (let i = 0; i < ring.length; i += 2) r.push([ring[i] / 2 - (home[1] - center[1]) * METERS * cos((center[0] * PI) / 180), ring[i + 1] / 2 - (home[0] - center[0]) * METERS]); return r; });
  const water = path.map((_, i) => { let d = 0; while (d < SEA + 3 && dry.some((ring) => inside(beside(i, d), ring))) d += 0.5; return d - 2.5; }), sea = even(water.map((_, i) => min(...water.slice(max(0, i - 5), i + 6))), 5).map((d) => max(3, min(SEA, d)));
  const last = path.length - 1, taper = (i) => { const t = 1 - unit(min(i, last - i) / 16); return Math.sqrt(1 - t * t); };
  // The ends of a patch are round, so they don't cut straight across a slope.
  const seaward = (i) => mix(1, sea[i] < SEA ? sea[i] - 1.5 : SEA, taper(i));
  const foot = even(path.map((_, i) => min(sea[i] < SEA ? 0.3 : Infinity, land(beside(i, sea[i] - 6)), land(beside(i, sea[i])))), 6), before = land;
  /** The nearest spot of the line, and how far out to sea from it. */
  const known = new Map(), nearest = (x, y) => {
    const key = `${x},${y}`;
    if (!known.has(key)) { let least = Infinity, at = 0; path.forEach(([a, b], i) => { const d = (x - a) ** 2 + (y - b) ** 2; if (d < least) { least = d; at = i; } }); known.set(key, [at, (x - path[at][0]) * out[at][0] + (y - path[at][1]) * out[at][1]]); }
    return known.get(key);
  };
  /** Where the rim runs, which wanders a few meters, and the share of the height at which the green slope ends and the bare rock begins. */
  const reach = path.map(() => -Infinity), kx = METERS * cos((center[0] * PI) / 180), east = (home[1] - center[1]) * kx, north = (home[0] - center[0]) * METERS;
  // A building at the rim stands on the clifftop, so the rim runs on the sea side of it. Of a large one, only the part within 30 m counts. The mapped paths along the rim stay on top too, and the path drawn below then lies on them.
  const walks = scene.roads.flatMap(([, ...line]) => Array.from({ length: (line.length >> 1) - 1 }, (_, k) => [line.slice(2 * k, 2 * k + 4), 3.85]));
  for (const [ring, room] of [...scene.buildings.map((b) => [b.slice(2), 2.4]), ...(scene.parts ?? []).map((p) => [p.slice(10), 2.4]), ...walks]) {
    const n = ring.length >> 1, corner = (k) => [ring[2 * (k % n)] / 2 - east, ring[2 * (k % n) + 1] / 2 - north], corners = Array.from({ length: n * 5 }, (_, k) => { const p = corner(floor(k / 5)), q = corner(floor(k / 5) + 1); return p.map((v, j) => mix(v, q[j], (k % 5) / 5)); });
    if (hypot(...corners[0]) > 1500) continue;
    const seats = corners.map(([x, y]) => { let least = 900, at = -1; path.forEach(([a, b], i) => { const d = (x - a) ** 2 + (y - b) ** 2; if (d < least) { least = d; at = i; } }); return at < 0 ? null : [at, (x - path[at][0]) * out[at][0] + (y - path[at][1]) * out[at][1]]; }).filter(Boolean);
    if (!seats.length || mean(seats.map(([, d]) => d)) > 9) continue;
    const far = max(...seats.map(([, d]) => d)), [a, b] = [min(...seats.map(([i]) => i)), max(...seats.map(([i]) => i))];
    for (let i = max(0, a - 3); i <= min(path.length - 1, b + 3); i++) reach[i] = max(reach[i], far + room);
  }
  // It bends around a building over 12 m, because a sudden step leaves dark ribs on the rock. It stays on the sea side all the same: each spot first takes the most of the 6 on each side.
  const wanted = path.map((_, i) => min(11.5, sea[i] - 7, max(reach[i], -3.5 + (noise(i / 9, seed + 2) - 0.5) * 7))), rims = even(wanted.map((v, i) => max(v, ...reach.slice(max(0, i - 6), i + 7).map((far) => min(far, 11.5, sea[i] - 7)))), 6), top = even(path.map((_, i) => max(land(beside(i, rims[i] - 5)), land(beside(i, rims[i] - 9)))), 4), rimAt = (i) => rims[i], breakAt = (i) => 0.2 + 0.65 * unit((noise(i / 19, seed) * 0.7 + noise(i / 6, seed + 5) * 0.3 - 0.22) * 1.7), FACE = 2.6;
  const ground = (x, y) => {
    const [i, d] = nearest(x, y), low = foot[i], tall = top[i] - low, rim = rimAt(i), share = breakAt(i), slope = min(4 + 10 * share, sea[i] - 3 - rim - FACE), below = d - rim - FACE;
    const cliff = d < rim ? mix(top[i], before([x, y]), unit((rim - d - 5.5) / 6)) : below < 0 ? mix(top[i], low + tall * share, (d - rim) / FACE) : below < slope ? low + tall * share * (1 - below / slope) ** 1.15 : low;
    // The last meters of a line sink back into the map's own ground.
    const end = unit(min(i, path.length - 1 - i) / 16);
    return mix(before([x, y]), cliff, end * end * (3 - 2 * end));
  };
  const bushes = (x, y) => { const [i, d] = nearest(x, y), past = d - rimAt(i); return past > 3 && past < 15 ? 3.4 * noise(x * 0.16, y * 0.16, 4) + 1.5 : past < -1 ? (past < -6 ? 0.6 : 1.1) * noise(x * 0.2, y * 0.2, 7) : 0; };
  // Low plants at the foot, and the path that people walk along the rim.
  const paved = ([x, y]) => { const [i, d] = nearest(x, y), past = d - rimAt(i); return past > 4 && ground(x, y) < foot[i] + 0.9 ? `grass ${FOOT}` : past < -2.5 && past > -5.2 ? `stone ${SOIL}` : null; };
  const outline = [...path.map((_, i) => beside(i, -INLAND)), ...path.map((_, i) => beside(i, SEA)).reverse()];
  const heights = ({ steps }) => { let up = 0; return steps.map((v) => (up += v)); }, dryLand = heights(scene.hills);
  // Behind the rim the patch lies on the map's ground, so nothing needs to go down there.
  scene = sink(scene, center, { home, ground }, [{ edge: outline, under: ([x, y]) => { const [i, d] = nearest(x, y); return d < rims[i] - 11 ? -0.5 : 0.4; } }]);
  // It may lower a spot by a meter more than needed. At the water that would be below the sea, so it stops at 0.
  let was = 0;
  scene = { ...scene, hills: { ...scene.hills, steps: heights(scene.hills).map((v, k) => { const now = max(v, min(dryLand[k], 0)), step = now - was; was = now; return step; }) } };
  land = landOf(scene, center, { home });
  const sunk = (i, d) => before(beside(i, d)) - land(beside(i, d)) > 0.12, rest = path.map((_, i) => { let d = REST[1]; while (d > REST[0] && !sunk(i, 2.5 - d)) d--; return d; });
  const ends = even(rest.map((_, i) => max(...rest.slice(max(0, i - 6), i + 7))), 6), inland = (i) => -mix(1, ends[i], taper(i));
  // The map stands a tree on its own ground, so one on the lowered ground is half inside the rock, and near the edge its shadow hangs in the sky. It moves inland to the nearest spot with room for it, or is left out. Where the trees stand is a guess by the map anyway.
  const seen = (q) => { const [i, d] = nearest(...q); return d > 3 - ends[i] && d < seaward(i) - 2.5 && hypot(path[i][0] - q[0], path[i][1] - q[1]) < 45 ? max(land(q), ground(...q)) : land(q); };
  const firm = (q) => abs(before(q) - land(q)) < 0.6 && hypot(land([q[0] + 4, q[1]]) - land([q[0] - 4, q[1]]), land([q[0], q[1] + 4]) - land([q[0], q[1] - 4])) / 8 < 0.45;
  const roofs = [...scene.buildings.map((b) => b.slice(2)), ...(scene.parts ?? []).map((p) => p.slice(10))].map((r) => Array.from({ length: r.length >> 1 }, (_, k) => [r[2 * k] / 2 - east, r[2 * k + 1] / 2 - north])).filter((r) => hypot(...r[0]) < 1500);
  const streets = walks.map(([l]) => [[l[0] / 2 - east, l[1] / 2 - north], [l[2] / 2 - east, l[3] / 2 - north]]).filter(([a]) => hypot(...a) < 1500), clear = (q) => !roofs.some((r) => hypot(r[0][0] - q[0], r[0][1] - q[1]) < 90 && (inside(q, r) || apart(q, r) < 1.5)) && !streets.some((l) => apart(q, l, false) < 2.5);
  for (let k = 0; k < trees.length; k += 3) {
    const q = [trees[k] / 2 - east, trees[k + 1] / 2 - north];
    if (hypot(...q) > 1000) continue;
    const [i, d] = nearest(...q);
    const tall = (trees[k + 2] % 1000) / 10, calm = (q, suns) => firm(q) && hang(q, tall, land, seen, suns) < 2;
    if (hypot(path[i][0] - q[0], path[i][1] - q[1]) > 45 || calm(q, DAY)) continue;
    let to = min(d, rims[i] - 7);
    while (to > -60 && !(clear(beside(i, to)) && calm(beside(i, to), [SUNRISE, ...DAY]))) to--;
    if (to > -60) beside(i, to).forEach((v, j) => { trees[k + j] = round(2 * (v + [east, north][j])); });
    stands.push([k, to > -60]);
  }
  const roll = (k) => { const v = sin(k * 91.7 + seed * 13.1) * 43758.5453; return v - floor(v); }, split = cut && to(cut), middle = split ? path.reduce((best, q, i) => (hypot(q[0] - split[0], q[1] - split[1]) < hypot(path[best][0] - split[0], path[best][1] - split[1]) ? i : best), 0) : last >> 1;
  console.log(`${id}: ${last * 2} m long, ${round(min(...top))} to ${round(max(...top))} m high`);
  return Array.from({ length: halves }, (_, half) => {
    // The two halves overlap by a few meters. Only the outline that meets the map's own ground dives under it.
    const [a, b] = halves === 1 ? [0, last] : half ? [middle - 2, last] : [0, middle + 2], spots = Array.from({ length: b - a + 1 }, (_, k) => (half ? b - k : a + k)), high = spots.map((i) => beside(i, inland(i))), low = spots.map((i) => beside(i, seaward(i)));
    // The map puts a model on the ground at its own spot, so that lies on the beach.
    const edge = [...high, ...low.toReversed()], rim = halves === 1 ? undefined : [...high.toReversed(), ...low], at = beside((a + b) >> 1, sea[(a + b) >> 1]), base = land(at);
    const drawn = drawRock({ ground, bushes }, land, { edge, rim, at, base, rock: LATERITE, grass: GRASS, scrub: SCRUB, paved, rough: 2.1, columns: 0.15 });
    // The patch dives under the map's ground at its edge. Its grass there takes the light of the slope around it, or the dive shows as a dark line behind the path.
    for (const [m, n] of drawn.normals) {
      const p = drawn.g.sets.get(m);
      for (let k = 0; k < p.length; k += 3) {
        const x = p[k] + at[0], y = at[1] - p[k + 2], [i, d] = nearest(x, y);
        if (d > 5 - ends[i] && i > 8 && i < last - 8) continue;
        const slope = [(before([x + 2, y]) - before([x - 2, y])) / 4, (before([x, y + 2]) - before([x, y - 2])) / 4], l = hypot(slope[0], 1, slope[1]);
        [n[k], n[k + 1], n[k + 2]] = [-slope[0] / l, 1 / l, slope[1] / l];
      }
    }
    // Boulders that fell from the rim lie along the foot.
    for (let i = 14, n = 0; i < last - 14; i += 2 + floor(roll(n) * 7), n++) {
      if (i < a || i > b || (half && i <= middle + 2) || noise(i / 14, seed + 8) < 0.42) continue;
      const r = 0.5 + 1.5 * roll(n + 0.3) ** 2, [x, y] = beside(i, min(sea[i] - 2, rims[i] + 11 + 3 * roll(n + 0.6))), h = ground(x, y) + r * 0.15, turn = roll(n + 0.8) * 6;
      drawn.g.skin(`cliff ${LATERITE[n % 2]}`, [[0.75, -0.6], [1, 0], [0.8, 0.5], [0.35, 0.82]].map(([w, u], j) => Array.from({ length: 7 }, (_, k) => { const t = turn + (k / 7) * 2 * PI, wide = r * w * (0.8 + 0.45 * roll(n * 7 + k + j * 0.37)); return drawn.at3([x + cos(t) * wide, y + sin(t) * wide * 0.8, h + u * r * 0.85]); })));
    }
    return { file: glb({ sets: drawn.g.sets, normals: drawn.normals }), at: from(at), id: half ? alsoId : id };
  });
}

const dir = mkdtempSync(join(tmpdir(), "cliffs-"));
try {
  const drawn = CLIFFS.flatMap(({ name, building, also, ...cliff }) => draw(cliff).map((piece, half) => ({ name, building: half ? also : building, ...piece })));
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
  const gone = new Set(stands.filter(([, kept]) => !kept).map(([k]) => k)), all = landOf(scene, center, { home: center }), near = stands.length;
  // Elsewhere a few trees stand beside a sudden drop, as at the edge of the temple's level court. Their shadows would hang there too.
  for (let k = 0; k < trees.length; k += 3) {
    const q = [trees[k] / 2, trees[k + 1] / 2];
    if (max(abs(q[0]), abs(q[1])) > scene.hills.half / 2 - 60 || CLIFFS.some(({ line }) => apart(q, line.map(([lat, lon]) => [(lon - center[1]) * METERS * cos((center[0] * PI) / 180), (lat - center[0]) * METERS]), false) < 100)) continue;
    if (hang(q, (trees[k + 2] % 1000) / 10, all, all, DAY.slice(0, 2)) > 3) { gone.add(k); stands.push([k, false]); }
  }
  writeFileSync(join(folder, "trees.bin"), Buffer.from(trees.filter((_, k) => !gone.has(k - (k % 3))).buffer));
  writeFileSync(join(folder, "place.json"), readFileSync(join(folder, "place.json"), "utf8").replace(/("trees": )\d+/, `$1${trees.length / 3 - gone.size}`));
  console.log(`${stands.filter(([, kept]) => kept).length} trees moved away from the cliffs, ${gone.size} left out, of which ${stands.length - near} elsewhere`);
  for (const { file, id, name, building, at } of drawn) {
    const path = join(dir, `${id}.glb`);
    writeFileSync(path, file);
    if (process.env.KEEP) writeFileSync(join(process.env.KEEP, `${id}.glb`), file);
    await addLandmark(folder, path, {
      id, name, building, at, by: "rajivjc", source: `https://www.openstreetmap.org/${building[0] === "w" ? "way" : "relation"}/${building.slice(1)}`, license: "ODbL-1.0", credit: "OpenStreetMap contributors; OpenGeoHub, GEDTM30 v1.2 (CC BY 4.0)", land: true,
      notes: "Drawn in code by site/scripts/art/varkala-cliffs.mjs. The line of the cliff is from OpenStreetMap and its height from GEDTM30, an estimate from satellites. The ledges, plants, boulders and colors are estimated from openly licensed photos.",
    }, console.log);
  }
} finally { rmSync(dir, { recursive: true }); }
