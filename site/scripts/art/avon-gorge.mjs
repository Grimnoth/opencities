// St Vincent's Rocks, the limestone cliffs on the Clifton side of the Avon Gorge, on both sides of the Suspension Bridge, and the gallery that covers the road below them.
// The map's ground has a height every 13 m, which turns an 80 m cliff into a smooth slope. Here every meter of the Environment Agency's laser scan becomes a corner: bare rock where it is steep, grass where it isn't, and bushes where the first echo is above the ground.
// The map's own ground under the cliffs is lowered just enough to stay hidden, so run this again after npm run new, and before clifton-bridge.mjs.
// Run with: node site/scripts/art/avon-gorge.mjs places/gb/bristol
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EMPTY, heights } from "../../../packages/opencities/src/builder/england.mjs";
import { inside, METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { lightShape } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { cross, glb, mix, shape, sub, unit } from "./tools.mjs";

const { PI, cos, sin, floor, hypot, max, min, round, abs } = Math;
const [folder] = process.argv.slice(2), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), save = (f, v) => writeFileSync(join(folder, f), JSON.stringify(v));
const { center } = read("place.json"), HOME = [51.4562, -2.6275], KX = METERS * cos((center[0] * PI) / 180);
/** Meters east and north of HOME, from and to latitude and longitude, and to the half meters that the map counts in. */
const spot = ([x, y]) => [HOME[0] + y / METERS, HOME[1] + x / KX], toMap = ([x, y]) => [2 * (x + (HOME[1] - center[1]) * KX), 2 * (y + (HOME[0] - center[0]) * METERS)];

// The scan, a height for each meter around HOME.
const HALF = 420, [bare, first] = await Promise.all(["ground", "first"].map((l) => heights(l, HOME, HALF, 1)));
const cellOf = (x, y) => floor(HALF - y) * bare.n + floor(x + HALF), heightAt = (x, y) => { const v = bare.up[cellOf(x, y)]; return v === EMPTY ? null : v / 10; };
/** The bare ground between the scan's own spots. */
const ground = (x, y) => { const u = x - 0.5, v = y - 0.5, i = floor(u), j = floor(v), at = (a, b) => heightAt(a + 0.5, b + 0.5) ?? 0; return mix(mix(at(i, j), at(i + 1, j), u - i), mix(at(i, j + 1), at(i + 1, j + 1), u - i), v - j); };
/** Under the Suspension Bridge the first echo is its deck, not a tree. */
const DECK = [[51.454453, -2.629122], [51.455485, -2.626492]].map(([lat, lon]) => [(lon - HOME[1]) * KX, (lat - HOME[0]) * METERS]), byBridge = (x, y) => { const [[ax, ay], [bx, by]] = DECK; return abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / hypot(bx - ax, by - ay) < 9; };
/** How high the leaves are, smoothed over 3 m so a bush is a lump and not a needle. */
const leaves = (x, y) => { let sum = 0; if (byBridge(x, y)) return 0; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const k = cellOf(x + a, y + b); sum += bare.up[k] === EMPTY || first.up[k] === EMPTY ? 0 : min(70, max(0, first.up[k] - bare.up[k])); } return sum / 90; };

/** Smooth random numbers from 0 to 1, the same on every run. */
const roll = (i, j, k) => { const v = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - floor(v); };
const noise = (x, y, z) => { const [i, j, k] = [x, y, z].map(floor), [u, v, w] = [x - i, y - j, z - k].map((t) => t * t * (3 - 2 * t)), at = (a, b, c) => roll(i + a, j + b, k + c), flat = (c) => mix(mix(at(0, 0, c), at(1, 0, c), u), mix(at(0, 1, c), at(1, 1, c), u), v); return mix(flat(0), flat(1), w); };
const ROCK = ["#6d6a64", "#837f77", "#897d71", "#9a968d"], GRASS = ["#51703d", "#5c733c"], SCRUB = ["#3f5a35", "#4a663b"];

/** The covered road: 80 m of concrete roof with grass on it, on columns toward the river. Its corners run from the northwest one, clockwise. */
const GALLERY = { west: [[3.5, -59], [12, -95], [20, -122], [25.5, -138.5]], east: [[24, -56], [33, -85], [41, -112], [43.5, -137.5]], road: 8.1 };
/** The riverside road beside the cliffs, along its middle. */
const ROADS = [[[-128, 98], [-106, 72], [-74, 39], [-57, 27], [-53, 22], [-26, -9], [-17, -21], [-5, -39], [5, -56]], [[33, -137], [40, -180], [40, -246], [42, -266], [56, -336]]];
const PATCHES = [
  {
    edge: [[-128, 178], [-112, 130], [-99, 95], [-82, 71], [-64, 50], [-47, 30], [-30, 8], [-14, -11], [1, -33], [7, -44], [11.5, -54], [12, -57.5], [25, -55], [42, -62], [54, -76], [72, -74], [100, -53], [116, -41], [116, -26], [110, -5], [108, 10], [106, 24], [96, 34], [58, 35], [42, 36], [40, 48], [40, 62], [38, 74], [14, 98], [-6, 102], [-14, 112], [-14, 140], [-30, 150], [-60, 158], [-84, 176], [-104, 184]],
  },
  {
    gallery: true,
    edge: [...GALLERY.west, [43.5, -137.5], [45, -160], [46.5, -200], [47, -240], [51, -270], [57, -297], [80, -302], [108, -290], [114, -250], [116, -215], [120, -185], [122, -160], [118, -142], [106, -124], [90, -112], [86, -98], [80, -86], [64, -82], [48, -70], [38, -58], [24.5, -56]],
  },
];

/** The two cliffs become four models, each hung from a spot at its foot, because the site pulls down whatever is lower. The site walls off everything inside a model's widest outline, unless the model has a road. So the gallery is one of its own, with a road, and no other model reaches around it. */
const MODELS = {
  north: { id: "saint-vincents-rocks", building: "w104254010", at: [-58, 26] },
  middle: { id: "saint-vincents-rocks-middle", building: "w104254010", partly: true, at: [36, -90] },
  south: { id: "saint-vincents-rocks-south", building: "w104254009", at: [47, -250] },
  gallery: { id: "portway-gallery", building: "w104254009", partly: true, at: [23, -100], road: true },
};
/** Along a seam, a meter belongs to both models, so no light comes through. */
const modelAt = ([x, y], gallery) => (gallery ? (y > -112 ? "middle" : "south") : x > 24 && y < -55 ? "middle" : "north");

/** What covers a spot, seen from above: how steep it is, how high the bushes are, and how much of it is bare rock. */
const coverAt = (x, y) => { const steep = hypot(ground(x + 1, y) - ground(x - 1, y), ground(x, y + 1) - ground(x, y - 1)) / 2, green = max(0, leaves(x, y) - max(0, steep - 0.6) * 1.1); return { steep, green, stone: max(0, min(1, (steep - 0.75) / 0.5)) * (green > 1.6 ? 0.35 : 1) }; };
/** Limestone lies in beds that tilt toward the southeast. Harder ones stand out, and cracks run down between blocks. */
const bedAt = ([x, y, h]) => h * 0.62 + x * 0.16 - y * 0.2;
const colorAt = (mid, green, stone) => {
  const [x, y, h] = mid, patchy = noise(x * 0.11, y * 0.11, h * 0.08);
  if (green > 1.3 + 1.2 * patchy) return `grass ${SCRUB[round(noise(x * 0.16, y * 0.16, 9))]}`;
  if (stone > 0.45 + 0.3 * (patchy - 0.5)) return `cliff ${ROCK[max(0, min(3, floor((noise(bedAt(mid) * 0.5, x * 0.03, y * 0.03) * 0.55 + noise(x * 0.1, y * 0.1, h * 0.1) * 0.45 - 0.24) * 7.5)))]}`;
  return `grass ${GRASS[round(noise(x * 0.07, y * 0.07, 3))]}`;
};

/** The light version is made this many times too large and then shrunk, so it stays this much closer to the real ground. */
const FINER = 2;

/** How far a spot is from an outline, in meters. */
const apart = ([x, y], ring) => ring.reduce((least, [ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length], dx = bx - ax, dy = by - ay, t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return min(least, hypot(x - ax - t * dx, y - ay - t * dy)); }, Infinity);
const COVER = [...GALLERY.west, ...[...GALLERY.east].reverse()];
/** How far a spot is from the riverside road, and how high the road is there. */
const roadBy = ([x, y]) => { let best = { off: Infinity }; for (const l of ROADS) for (let i = 0; i + 1 < l.length; i++) { const [[ax, ay], [bx, by]] = [l[i], l[i + 1]], dx = bx - ax, dy = by - ay, t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), q = [ax + dx * t, ay + dy * t], off = hypot(x - q[0], y - q[1]); if (off < best.off) best = { off, up: ground(...q) }; } return best; };

/** The three spots of the map's grid that hold up its ground at a point, and how much each counts. The site draws two flat triangles for each square of the grid, so a smooth surface through all four would be meters off on a cliff. */
const cornersAt = ({ half, across }, [x, y]) => {
  const cell = (2 * half) / (across - 1), c = min(across - 1.001, max(0, (x / 2 + half) / cell)), r = min(across - 1.001, max(0, (half - y / 2) / cell)), i = floor(c), j = floor(r), u = c - i, v = r - j, k = j * across + i;
  return u + v <= 1 ? [[k, 1 - u - v], [k + 1, u], [k + across, v]] : [[k + across + 1, u + v - 1], [k + across, 1 - u], [k + 1, 1 - v]];
};

/** Lowers the map's ground under the cliffs until it is hidden, and only as far as needed. Ground near an outline stays, because people see it beyond. */
function sink(scene) {
  const { hills } = scene, { half, across, steps } = hills, up = new Float64Array(steps.length), cell = (2 * half) / (across - 1), [ox, oy] = toMap([0, 0]).map((v) => v / 2);
  steps.reduce((s, v, i) => { up[i] = (s + v) / 10; return s + v; }, 0);
  const seat = (k) => [(k % across) * cell - half - ox, half - floor(k / across) * cell - oy], free = new Map();
  // On gentle ground people walk onto the model, so the map's ground stays level for a whole step of its grid.
  const gentle = ([x, y]) => hypot(ground(x + 3, y) - ground(x - 3, y), ground(x, y + 3) - ground(x, y - 3)) / 6 < 0.4;
  const mayMove = (k) => { if (!free.has(k)) { const q = seat(k); free.set(k, PATCHES.some(({ edge }) => inside(q, edge) && apart(q, edge) > (gentle(q) ? 14 : 8)) || (inside(q, COVER) && apart(q, COVER) > 1)); } return free.get(k); };
  const low = hills.low ?? 0, spots = [], floors = new Map();
  /** Never lower than the lowest ground within a step of the map's own grid. */
  const least = (k) => { if (!floors.has(k)) { const [x, y] = seat(k); let m = Infinity; for (let a = -16; a <= 16; a += 4) for (let b = -16; b <= 16; b += 4) m = min(m, ground(x + a, y + b)); floors.set(k, m - 1 - low); } return floors.get(k); };
  const real = (k) => ground(...seat(k));
  // Beside the road, the slopes between two spots of the map's grid would tilt it. Every spot of the grid that a cliff hides, within one step of the road, comes down to the road's own height.
  for (let k = 0; k < up.length; k++) {
    const q = seat(k);
    if (abs(q[0]) > 200 || abs(q[1]) > 350) continue;
    const hidden = PATCHES.some(({ edge }) => inside(q, edge)), under = inside(q, COVER) ? 0 : apart(q, COVER), road = roadBy(q);
    if (under < 19 && hidden) up[k] = min(up[k], GALLERY.road - low);
    // Toward the river, the ground stays level until past the columns.
    else if (under < 14) up[k] = under < 6 ? GALLERY.road - low : max(up[k], GALLERY.road - low);
    if (road.off < 25 && hidden) up[k] = min(up[k], road.up - low);
    // The riverbank starts beyond the road's outer edge, not in its middle.
    else if (road.off < 13 && !hidden) up[k] = max(up[k], road.up - 0.4 - low);
  }
  for (const { edge } of PATCHES) for (let x = -130; x < 125; x += 2) for (let y = -302; y < 186; y += 2) if (inside([x, y], edge) && !inside([x, y], COVER) && apart([x, y], edge) > 3) spots.push([x, y, ground(x, y) - 0.4 - low]);
  for (let turn = 0; turn < 60; turn++) for (const [x, y, most] of spots) {
    const corners = cornersAt(hills, toMap([x, y])), over = corners.reduce((s, [q, w]) => s + up[q] * w, 0) - most;
    if (over <= 0) continue;
    // The spot farthest down the cliff goes first, so the ground under the rim stays where people walk onto it.
    let left = over;
    for (const [q, w] of corners.filter(([q, w]) => w > 0.02 && mayMove(q)).sort(([a], [b]) => real(a) - real(b))) { const by = min(left / w, max(0, up[q] - least(q))); up[q] -= by; left -= by * w; if (left < 0.01) break; }
  }
  let was = 0;
  return { ...scene, hills: { ...hills, steps: Array.from(up, (v) => { const now = round(v * 10), d = now - was; was = now; return d; }) } };
}

const drawn = Object.fromEntries(Object.entries(MODELS).map(([k, { at, road }]) => [k, { g: shape(), plain: shape(), normals: new Map(), at, base: 0, road }]));
function draw({ edge, gallery }, land) {
  const low = [edge.reduce((m, p) => min(m, p[0]), 1e9) - 2, edge.reduce((m, p) => min(m, p[1]), 1e9) - 2].map(floor), wide = 262, long = 495, grid = new Array(wide * long).fill(null);
  for (let j = 0; j < long; j++) for (let i = 0; i < wide; i++) {
    const x = low[0] + i, y = low[1] + j;
    if (!inside([x, y], edge)) continue;
    const covered = gallery && inside([x, y], COVER), d = apart([x, y], edge), { steep, green, stone } = coverAt(x, y), h = ground(x, y);
    // The outermost meters dive under the map's own ground, and nothing in between lets that ground through. The bridge brings its own ground from its east abutment on.
    const under = land([x, y]), flat = steep < 0.5, topWith = (bush) => {
      if (byBridge(x, y) && x > 58) return h - 3;
      const top = (covered ? max(h, GALLERY.road + 6) : h) + bush + (stone < 0.3 ? 0.12 : 0);
      return covered ? top : mix(min(under, h) - (flat ? 0.4 : 1.4), d > 2.5 ? max(top, under + 0.15) : top, min(1, d / (flat ? 4 : 2.5)));
    };
    // On the cliff top, where people walk, bushes are only a darker green. Otherwise people would sink into them. On the steep rock below they are tall.
    const up = max(0, min(1, (h - 68) / 6)), bush = covered ? 0 : min(mix(4.2, 0.25, up * max(0, min(1, (1.8 - steep) / 0.8))), min(steep > 0.6 ? 4.2 : 1.1, green * 0.8) * min(1, d / 6)), top = topWith(bush);
    grid[j * wide + i] = { p: [x, y, top], walked: [x, y, topWith(bush * (1 - up))], stone, green, covered };
  }
  const spotIn = ({ at, base }) => ([x, y, h]) => [x - at[0], h - base, -(y - at[1])], at3 = spotIn({ at: [0, 0], base: 0 });
  let into;
  const put = (mat, three, smooth) => { const { g, normals } = into; g.tri(mat, ...three.map((q) => spotIn(into)(q.p))); if (smooth) { if (!normals.has(mat)) normals.set(mat, []); normals.get(mat).push(...three.flatMap((q) => q.n)); } };
  for (let j = 0; j < long; j++) for (let i = 0; i < wide; i++) {
    const q = grid[j * wide + i];
    if (!q) continue;
    const near = (a, b) => grid[(j + b) * wide + i + a] ?? q, e = sub(at3(near(1, 0).p), at3(near(-1, 0).p)), n = sub(at3(near(0, 1).p), at3(near(0, -1).p));
    q.n = unit(cross(e, n));
  }
  const weathered = (q) => { const [x, y, h] = q.p, l = hypot(q.n[0], q.n[2]) || 1, bed = bedAt(q.p), out = q.stone * 1.9 * (noise(bed * 0.95, x * 0.06, y * 0.06) * 0.6 + noise(x * 0.31, y * 0.31, h * 0.16) * 0.4 - 0.42); return [x + (q.n[0] / l) * out, y - (q.n[2] / l) * out, h]; };
  const between = (a, b) => ({ p: a.p.map((v, k) => (v + b.p[k]) / 2), n: unit(a.n.map((v, k) => v + b.n[k])), stone: (a.stone + b.stone) / 2, green: (a.green + b.green) / 2 }), farApart = (a, b) => hypot(...sub(a.p, b.p));
  const paint = (t) => {
    // On a cliff, a meter of ground is several meters of rock. Long sides are halved, so ledges show there too.
    const sides = [0, 1, 2].map((k) => farApart(t[k], t[(k + 1) % 3])), k = sides.indexOf(max(...sides)), stony = (t[0].stone + t[1].stone + t[2].stone) / 3;
    if (sides[k] > 2.1) { const [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]], m = between(a, b); paint([a, m, c]); paint([m, b, c]); return; }
    const mid = [0, 1, 2].map((j) => (t[0].p[j] + t[1].p[j] + t[2].p[j]) / 3), mat = colorAt(mid, (t[0].green + t[1].green + t[2].green) / 3, stony);
    put(mat, t.map((q) => ({ p: weathered(q), n: q.n })), mat.startsWith("grass"));
  };
  for (let j = 0; j + 1 < long; j++) for (let i = 0; i + 1 < wide; i++) {
    const [a, b, c, d] = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => grid[(j + v) * wide + i + u]);
    // Cut along the shorter diagonal, so a ledge isn't sawn into teeth.
    const turn = a && b && c && d && abs(a.p[2] - c.p[2]) > abs(b.p[2] - d.p[2]);
    for (const t of turn ? [[a, b, d], [b, c, d]] : [[a, b, c], [a, c, d]]) if (t.every(Boolean)) { const [x, y] = [0, 1].map((k) => (t[0].p[k] + t[1].p[k] + t[2].p[k]) / 3); for (const k of new Set(t.every((q) => q.covered) ? ["gallery"] : [-1, 1].map((d) => modelAt([x + d, y + d], gallery)))) { into = drawn[k]; paint(t); if (k !== "gallery") into.plain.tri("grass #51703d", ...t.map((q) => spotIn(into)(q.walked).map((v) => v * FINER))); } }
  }
  if (gallery) {
    const { g, at, base } = drawn.gallery;
    const CONCRETE = "concrete #a7a297", DIM = "concrete #6d6a64", TAR = "concrete #55575a", flat = ([x, y], h) => spotIn(drawn.gallery)([x, y, h]), roof = ([x, y]) => ground(x, y) + 0.05, H = GALLERY.road, line = (l, n) => { const long = l.slice(1).map((q, i) => hypot(q[0] - l[i][0], q[1] - l[i][1])), all = long.reduce((s, v) => s + v, 0); return Array.from({ length: n + 1 }, (_, k) => { let s = (all * k) / n, i = 0; while (i < long.length - 1 && s > long[i]) s -= long[i++]; const t = min(1, s / long[i]); return [0, 1].map((j) => mix(l[i][j], l[i + 1][j], t)); }); };
    const n = 16, west = line(GALLERY.west, n), east = line(GALLERY.east, n), rim = west.map((q, i) => max(H + 6.4, min(H + 8.6, roof([mix(q[0], east[i][0], 0.35), mix(q[1], east[i][1], 0.35)]))));
    const face = (mat, a, b, l0, l1, h0, h1) => { g.quad(mat, flat(a, l0), flat(b, l1), flat(b, h1), flat(a, h0)); };
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [west[i], west[i + 1], east[i + 1], east[i]];
      g.quad(TAR, flat(a, H + 0.06), flat(b, H + 0.06), flat(c, H + 0.06), flat(d, H + 0.06));
      g.quad(DIM, flat(d, H + 5.4), flat(c, H + 5.4), flat(b, H + 5.4), flat(a, H + 5.4));
      face(DIM, d, c, H, H, H + 5.6, H + 5.6);
      face(CONCRETE, b, a, H + 5.2, H + 5.2, rim[i + 1] + 0.7, rim[i] + 0.7);
      // A strip of roof between the edge and the scan's own grass.
      const [e, f] = [[a, d], [b, c]].map(([p, q]) => [0, 1].map((j) => mix(p[j], q[j], 0.16)));
      g.quad(`grass ${GRASS[1]}`, flat(a, rim[i] + 0.3), flat(b, rim[i + 1] + 0.3), flat(f, max(H + 6, roof(f))), flat(e, max(H + 6, roof(e))));
    }
    for (const [a, d] of [[west[0], east[0]], [east[n], west[n]]]) { const r = max(roof(a), roof(d), H + 7) + 0.6; face(CONCRETE, a, d, H + 5.2, H + 5.2, r, r); }
    // The hill closes the north end, except where the road goes in.
    { const a = [0, 1].map((j) => mix(west[0][j], east[0][j], 0.45)); face(DIM, a, east[0], H - 0.5, H - 0.5, H + 5.6, H + 5.6); face(DIM, east[0], a, H - 0.5, H - 0.5, H + 5.6, H + 5.6); }
    for (let i = 0; i <= n; i++) for (const [q, w] of i % n ? [[west[i], 0.7]] : [[west[i], 1.2], [east[i], 1.6]]) g.box(CONCRETE, q[0] - at[0], -(q[1] - at[1]), w, w, H - 1 - base, H + 5.4 - base);
  }
}

const scene = sink(read("scene.json")), low = scene.hills.low ?? 0, levels = scene.hills.steps.map(((sum) => (v) => (sum += v) / 10)(0)), land = (q) => cornersAt(scene.hills, toMap(q)).reduce((s, [k, w]) => s + levels[k] * w, 0) + low;
save("scene.json", scene);
// The scan's trees on the gallery's roof would stand on the road below it.
const trees = readFileSync(join(folder, "trees.bin")), row = (i) => [trees.readInt16LE(i), trees.readInt16LE(i + 2)], [ex, ny] = toMap([0, 0]), kept = [];
for (let i = 0; i < trees.length; i += 6) { const [x, y] = row(i), q = [(x - ex) / 2, (y - ny) / 2]; if (abs(q[0]) > 60 || abs(q[1]) > 160 || !(inside(q, COVER) || apart(q, COVER) < 2)) kept.push(trees.subarray(i, i + 6)); }
writeFileSync(join(folder, "trees.bin"), Buffer.concat(kept));
// A model with a road stands 0.2 m below it, and the others on the ground at their own spot.
for (const m of Object.values(drawn)) m.base = m.road ? GALLERY.road - 0.2 : land(m.at);
for (const patch of PATCHES) draw(patch, land);
const dir = mkdtempSync(join(tmpdir(), "gorge-"));
try {
  for (const [k, { id, building, partly, at, road }] of Object.entries(MODELS)) {
    const file = join(dir, `${id}.glb`), { g, normals } = drawn[k];
    writeFileSync(file, glb({ sets: g.sets, normals }));
    const model = await addLandmark(folder, file, {
      id, name: "Saint Vincent's Rocks", building, partly, at: spot(at), by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, LIDAR Composite 1 m (2022), edited by OpenCities",
      ...(road && { road: { height: GALLERY.road - low, width: 12, ends: [spot([7, -60]), spot([33, -137])] } }),
      notes: `Drawn in code by site/scripts/art/avon-gorge.mjs. Every meter of the Environment Agency's laser scan is a corner, so ledges, gullies and bushes are where they really are. The beds in the rock and all colors are estimated from openly licensed photos.${road ? " So are the columns of this gallery over the road, whose roof is in the scan." : ""}`,
    }, console.log);
    if (road) continue;
    // People stand on the light version, even while the detailed one shows. Made from many colors, it had gaps between them, and people fell through or were thrown off the cliff. So it is made in one color, without gaps, and painted afterward. On top it has no bushes, because people can't climb them.
    writeFileSync(file, glb({ sets: drawn[k].plain.sets, normals: new Map() }));
    const { corners: large, faces } = await lightShape((await readGlb(readFileSync(file))).soup), sum = [0, 0, 0], whole = large.map((v, i) => round((sum[i % 3] += v) / FINER)), corners = whole.map((v, i) => v - (whole[i - 3] ?? 0)), points = [], colors = new Map();
    for (let i = 0; i < whole.length; i += 3) points.push([whole[i] / 10 + at[0], whole[i + 2] / 10 + at[1], whole[i + 1] / 10 + drawn[k].base]);
    for (const [, , ...f] of faces) for (let i = 0; i < f.length; i += 3) {
      const three = f.slice(i, i + 3), mid = [0, 1, 2].map((j) => three.reduce((v, q) => v + points[q][j], 0) / 3), { green, stone } = coverAt(mid[0], mid[1]), color = colorAt(mid, green, stone).split(" ")[1];
      if (!colors.has(color)) colors.set(color, []);
      colors.get(color).push(...three);
    }
    Object.assign(model, { corners, faces: [...colors].map(([color, list]) => [color, "plain", ...list]) });
    saveModel(folder, model);
    save("scene.json", addToScene(read("scene.json"), model, center));
  }
} finally { rmSync(dir, { recursive: true }); }
