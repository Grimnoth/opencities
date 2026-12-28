// The Valley of Rocks near Lynton: Castle Rock and the ridge of crags east of it, which drop straight into the sea.
// The map's ground has a height every 37 m, which turns these cliffs into smooth slopes. Here every meter and a half of the Environment Agency's laser scan becomes a corner: bare rock where it is steep, and grass, bracken and heather where it isn't.
// The map's own ground under them is lowered just enough to stay hidden, so run this again after npm run new, and only once each time.
// Made after avon-gorge.mjs, which does the same for Bristol. Run with: node site/scripts/art/valley-of-rocks.mjs places/gb/exmoor-national-park
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { lightShape } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { apart, around, lowered, noise, scanned } from "./scan-ground.mjs";
import { cross, glb, mix, shape, sub, unit } from "./tools.mjs";

const { floor, hypot, max, min, round, abs } = Math;
const [folder, keep] = process.argv.slice(2), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), save = (f, v) => writeFileSync(join(folder, f), JSON.stringify(v));
/** Everything is in meters east and north of this spot, and above the sea. */
const HOME = [51.2325, -3.853], CELL = 1.5, FINER = 2, map = around(HOME, read("place.json").center), ground = await scanned(HOME, 700);
const ROCK = ["#5f5b55", "#77716a", "#8b857b", "#9c968a"], TURF = ["#5f6d42", "#666f45", "#59683f"], BRACKEN = ["#616b3d", "#6a6b43"], HEATHER = "#665f4c";

// Each patch counts its heights from a spot in the sea, because the light version people see from far away lays whatever is lower than that spot flat on the ground.
const NAME = "Valley of Rocks", PATCHES = [
  { id: "valley-of-rocks", building: "w366452697", at: [-320, 48], edge: [[-468, -152], [-470, -100], [-470, -30], [-400, 40], [-285, 100], [-200, 125], [-150, 160], [-150, 60], [-165, 10], [-200, -30], [-236, -70], [-275, -110], [-350, -162], [-425, -168]] },
  { id: "valley-of-rocks-ridge", building: "w1119186733", at: [150, 262], edge: [[-183, 62], [-186, 110], [-170, 190], [-120, 245], [-60, 275], [0, 295], [140, 312], [280, 330], [390, 350], [485, 360], [485, 200], [485, 60], [400, 78], [300, 95], [200, 105], [100, 78], [20, 40], [-80, 4], [-150, -10], [-181, 18]] },
];

/** How far a spot is inside the cliffs, where the two patches count as one, or less than 0 outside them. */
const within = (q) => PATCHES.reduce((most, { edge }) => (inside(q, edge) ? max(most, apart(q, edge)) : most), -1);

/** Where they overlap, the first patch draws the ground. Both count their corners on the same grid, so the seam has no gap. */
const owner = (q) => PATCHES.find(({ edge }) => inside(q, edge))?.id;

/** The map's ground is hidden under the cliffs. Ground near an outline stays, because people see it beyond, and none goes lower than the lowest ground within a step of the map's own grid. */
function sink(scene) {
  const spots = [];
  for (let x = -475; x < 490; x += 4) for (let y = -170; y < 365; y += 4) if (within([x, y]) > 5) spots.push([x, y, ground(x, y) - 0.5]);
  return lowered(scene, map.offset, spots, (q) => within(q) > 6, ([x, y]) => { let m = Infinity; for (let a = -40; a <= 40; a += 8) for (let b = -40; b <= 40; b += 8) m = min(m, ground(x + a, y + b)); return m - 2; });
}

const stoneAt = ([x, y]) => max(0, min(1, (hypot(ground(x + 1, y) - ground(x - 1, y), ground(x, y + 1) - ground(x, y - 1)) / 2 - 0.95) / 0.5));
/** Slate and sandstone lie in thin beds that tilt a little toward the south. Harder ones stand out, and cracks run down between blocks. */
const bedAt = ([x, y, h]) => h * 0.75 + y * 0.18 + x * 0.05;
/** What a spot is made of, and its color. */
function coverAt([x, y, h], stony) {
  const patchy = noise(x * 0.09, y * 0.09, h * 0.07), kind = noise(x * 0.028, y * 0.028, 5) * 0.7 + noise(x * 0.13, y * 0.13, 2) * 0.3;
  // Waves keep the lowest meters bare and dark.
  if (h < 5 + 3 * patchy) return `cliff ${ROCK[h < 2.5 ? 0 : 1]}`;
  if (stony > 0.42 + 0.35 * (patchy - 0.5)) return `cliff ${ROCK[max(0, min(3, floor((noise(bedAt([x, y, h]) * 0.45, x * 0.03, y * 0.03) * 0.5 + noise(x * 0.11, y * 0.11, h * 0.1) * 0.5 - 0.22) * 7)))]}`;
  return `grass ${kind > 0.62 ? BRACKEN[round(patchy)] : kind < 0.33 ? HEATHER : TURF[min(2, floor(noise(x * 0.06, y * 0.06, 3) * 3))]}`;
}

function draw({ id, edge, at }, land) {
  const g = shape(), plain = shape(), normals = new Map(), base = land(at), xs = edge.map((p) => p[0]), ys = edge.map((p) => p[1]), low = [min(...xs), min(...ys)].map((v) => (floor(v / CELL) - 2) * CELL), wide = floor((max(...xs) - low[0]) / CELL) + 4, long = floor((max(...ys) - low[1]) / CELL) + 4, grid = new Array(wide * long).fill(null);
  let shown = 0;
  for (let j = 1; j < long - 1; j++) for (let i = 1; i < wide - 1; i++) {
    const x = low[0] + i * CELL, y = low[1] + j * CELL;
    const d = within([x, y]);
    if (d < 0) continue;
    const h = ground(x, y), stone = stoneAt([x, y]), under = land([x, y]);
    // The outermost meters dive under the map's own ground, and nothing in between lets that ground through.
    let top = h < 0.4 ? h - 1.5 : h;
    if (d > 4 && h > 0.4 && under + 0.15 > top) { top = under + 0.15; shown++; }
    grid[j * wide + i] = { own: owner([x, y]), p: [x, y, mix(under - 1.4, top, min(1, d / 4))], stone };
  }
  console.log(`${shown} spots where the map's ground would still show`);
  const at3 = ([x, y, h]) => [x - at[0], h - base, -(y - at[1])], put = (mat, three, smooth) => { g.tri(mat, ...three.map((q) => at3(q.p))); if (smooth) { if (!normals.has(mat)) normals.set(mat, []); normals.get(mat).push(...three.flatMap((q) => q.n)); } };
  for (let j = 0; j < long; j++) for (let i = 0; i < wide; i++) {
    const q = grid[j * wide + i];
    if (!q) continue;
    const near = (a, b) => grid[(j + b) * wide + i + a] ?? q, e = sub(at3(near(1, 0).p), at3(near(-1, 0).p)), n = sub(at3(near(0, 1).p), at3(near(0, -1).p));
    q.n = hypot(...cross(e, n)) > 1e-6 ? unit(cross(e, n)) : [0, 1, 0];
  }
  const weathered = (q) => { const [x, y, h] = q.p, l = hypot(q.n[0], q.n[2]) || 1, bed = bedAt(q.p), out = q.stone * 2.2 * (noise(bed * 0.8, x * 0.05, y * 0.05) * 0.55 + noise(x * 0.3, y * 0.3, h * 0.14) * 0.45 - 0.42); return [x + (q.n[0] / l) * out, y - (q.n[2] / l) * out, h]; };
  const between = (a, b) => ({ p: a.p.map((v, k) => (v + b.p[k]) / 2), n: unit(a.n.map((v, k) => v + b.n[k])), stone: (a.stone + b.stone) / 2 }), farApart = (a, b) => hypot(...sub(a.p, b.p));
  const paint = (t) => {
    const sides = [0, 1, 2].map((k) => farApart(t[k], t[(k + 1) % 3])), k = sides.indexOf(max(...sides)), stony = (t[0].stone + t[1].stone + t[2].stone) / 3;
    if (sides[k] > 3.4) { const [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]], m = between(a, b); paint([a, m, c]); paint([m, b, c]); return; }
    const cover = coverAt([0, 1, 2].map((j) => (t[0].p[j] + t[1].p[j] + t[2].p[j]) / 3), stony);
    put(cover, t.map((q) => ({ p: weathered(q), n: q.n })), cover.startsWith("grass"));
  };
  for (let j = 0; j + 1 < long; j++) for (let i = 0; i + 1 < wide; i++) {
    const [a, b, c, d] = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => grid[(j + v) * wide + i + u]), turn = a && b && c && d && abs(a.p[2] - c.p[2]) > abs(b.p[2] - d.p[2]);
    // Cut along the shorter diagonal, so a ledge isn't sawn into teeth.
    for (const t of turn ? [[a, b, d], [b, c, d]] : [[a, b, c], [a, c, d]]) if (t.every(Boolean)) {
      const first = t.every((q) => q.own === PATCHES[0].id), mine = first === (id === PATCHES[0].id);
      if (mine) paint(t);
      // In the light version the second patch reaches a few meters under the first, because each is simplified on its own.
      if (mine || (first && t.every(({ p }) => inside(p, edge) && apart(p, PATCHES[0].edge) < 5))) plain.tri(`cliff ${ROCK[1]}`, ...t.map((q) => at3(q.p).map((v) => v * FINER)));
    }
  }
  return { sets: g.sets, normals, plain: plain.sets, base };
}

/** People stand on the light version, even while the detailed one shows. Simplified color by color, it got gaps that people fell through. So it is made in one color, without gaps, and painted afterward. It is simplified at `FINER` times its size, so it stays closer to the real ground. */
async function whole(file, { plain, base }, at) {
  writeFileSync(file, glb({ sets: plain, normals: new Map() }));
  const { corners: large, faces } = await lightShape((await readGlb(readFileSync(file))).soup), sum = [0, 0, 0], spots = large.map((v, i) => round((sum[i % 3] += v) / FINER)), corners = spots.map((v, i) => v - (spots[i - 3] ?? 0)), points = [], colors = new Map();
  for (let i = 0; i < spots.length; i += 3) points.push([spots[i] / 10 + at[0], spots[i + 2] / 10 + at[1], spots[i + 1] / 10 + base]);
  for (const [, , ...f] of faces) for (let i = 0; i < f.length; i += 3) {
    const three = f.slice(i, i + 3), mid = [0, 1, 2].map((j) => three.reduce((v, q) => v + points[q][j], 0) / 3), color = coverAt(mid, stoneAt(mid)).split(" ")[1];
    if (!colors.has(color)) colors.set(color, []);
    colors.get(color).push(...three);
  }
  return { corners, faces: [...colors].map(([color, list]) => [color, "plain", ...list]) };
}

const scene = sink(read("scene.json")), land = map.land(scene.hills);
save("scene.json", scene);
const dir = keep ?? mkdtempSync(join(tmpdir(), "rocks-"));
try {
  for (const patch of PATCHES) {
    const file = join(dir, `${patch.id}.glb`), drawn = draw(patch, land);
    writeFileSync(file, glb(drawn));
    const model = await addLandmark(folder, file, {
      id: patch.id, name: NAME, building: patch.building, at: map.spot(patch.at), by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, LIDAR Composite 1 m (2022), edited by OpenCities", land: true,
      notes: "Drawn in code by site/scripts/art/valley-of-rocks.mjs, from the Environment Agency's laser scan of the ground, so crags and gullies are where they really are. The beds in the rock, where the heather and bracken grow, and all colors are estimated.",
    }, console.log);
    Object.assign(model, await whole(join(dir, `${patch.id}-light.glb`), drawn, patch.at));
    saveModel(folder, model);
    save("scene.json", addToScene(read("scene.json"), model, read("place.json").center));
  }
} finally { if (!keep) rmSync(dir, { recursive: true }); }
