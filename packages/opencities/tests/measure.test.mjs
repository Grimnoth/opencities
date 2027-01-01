import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { area, project } from "../src/builder/geo.mjs";
import { knownBridges, shapeBridge } from "../src/builder/bridges.mjs";
import { belowTrees, cells, factsAfter, fromScan, greenOf, isRoof, liftDecks, lookAgain, marksTrees, measure, roofsOf, stoodBefore, towersOf } from "../src/builder/measure.mjs";
import { unscanned } from "../src/builder/measure.mjs";
import { depthOf, EMPTY, fillScan, LOFTY, pickScans, readScan, withHigh } from "../src/builder/scan.mjs";
import { buildScene } from "../src/builder/scene.mjs";
import { color, rowOf } from "../src/builder/sections.mjs";

// A 40 by 40 meter block, in half meters, with a 20 by 20 meter tower in one corner.
const ring = [[0, 0], [80, 0], [80, 80], [0, 80]], points = [];
for (let x = 1; x < 80; x += 2) for (let y = 1; y < 80; y += 2) points.push([x, y, x < 40 && y < 40 ? 90 : 12]);

test("an outline covers its own square meters", () => {
  let count = 0;
  cells(ring, 100, 200, () => count++);
  assert.equal(count, 1600);
});

test("a tower on a wide base is found in the scan", () => {
  const read = fromScan(ring, points, 1600);
  assert.equal(read.low, 12);
  assert.equal(read.high, 90);
  const towers = towersOf(ring, points.filter((p) => p[2] >= read.line));
  assert.equal(towers.length, 1);
  assert.ok(Math.abs(Math.abs(area(towers[0])) - 400) < 60);
});

test("in a scan without labels, plants are what the photo shows as green, away from walls", () => {
  const n = 20, other = new Int16Array(n * n).fill(EMPTY), house = (k) => k % n >= 8 && k % n < 12 && k >= 8 * n && k < 12 * n;
  for (const [c, r] of [[5, 5], [9, 9], [12, 10], [15, 5]]) other[r * n + c] = 90;
  // Everything west of the middle is green, and so is the strip beside the house.
  const found = greenOf(other, house, n, n / 2, ([x]) => x < 8), at = (c, r) => found[r * n + c];
  assert.deepEqual([at(5, 5), at(9, 9), at(12, 10), at(15, 5)], [90, EMPTY, EMPTY, EMPTY]);
});

test("a tree over a roof isn't a tower", () => {
  assert.ok(isRoof(points.map((p) => [...p, true])));
  assert.ok(!isRoof(points.map((p, i) => [...p, i % 5 === 0])));
});

test("a building the scan barely saw keeps its old height", () => {
  assert.equal(fromScan(ring, points.slice(0, 100), 1600), null);
});

test("a building older than the scan, or a house, can't have been built since", () => {
  assert.equal(stoodBefore({ year: "1928-04-26" }, 2023), true);
  assert.equal(stoodBefore({ use: "house" }, 2023), true);
  // A tower that may be newer, or that says nothing about its age, keeps the height on the map.
  assert.equal(stoodBefore({ year: "2024", use: "apartments" }, 2023), false);
  assert.equal(stoodBefore({ year: "2023" }, 2023), false);
  assert.equal(stoodBefore({ use: "commercial" }, 2023), false);
  assert.equal(stoodBefore(undefined, 2023), false);
});

test("pure colors become daylight colors, and calm ones stay", () => {
  assert.equal(color("#97604e"), "#97604e");
  assert.notEqual(color("#ff0000"), "#ff0000");
  assert.equal(color("nonsense"), "");
});

test("a raised road takes the scan's height, and passes straight under what hides it", () => {
  const half = 100, n = 200, bridge = new Int16Array(n * n).fill(EMPTY);
  // The road climbs from 10 m to 20 m going east. The scan can't see its middle.
  for (let r = 90; r < 110; r++) for (let c = 0; c < n; c++) if (c < 85 || c > 115) bridge[r * n + c] = 100 + c / 2;
  const deck = [10];
  for (let x = -160; x <= 160; x += 40) deck.push(x, 0, 60);
  assert.equal(liftDecks({ n, half, bridge }, [deck], () => 0), 1);
  const ups = deck.slice(1).filter((_, i) => i % 3 === 2).map((v) => v / 2);
  ups.forEach((v, i) => assert.ok(Math.abs(v - (11 + i)) <= 1, `${v} at ${i}`));
});

test("cable-stayed bridges hang from their towers", () => {
  const b = { type: "stayed", deck: 15, width: 38, color: "#ffffff", stays: 10, backStays: "middle", towers: [{ at: [42.36949, -71.06409], top: 100, deck: 20 }, { at: [42.36795, -71.06234], top: 91, deck: 10 }], ends: [[42.3702, -71.0649], [42.3673, -71.0617]] };
  const { beams } = shapeBridge(b, [42.358, -71.078], () => 0);
  assert.ok(beams.every((m) => m.slice(1).every(Number.isFinite)));
  assert.equal(Math.max(...beams.flatMap((m) => [m[4], m[7]])), 200);
  // Each tower has 10 cables on one side in the middle, and 20 on the other.
  assert.equal(beams.filter((m) => m[1] === 0.16).length, 60);
});

test("a cable-stayed bridge can hang from one upright tower", () => {
  const b = { type: "stayed", deck: 50, width: 26, color: "#ffffff", stays: 10, backStays: "sides", crossbars: [45, 110], towers: [{ at: [49.208, -122.892], top: 167 }], ends: [[49.2094, -122.8962], [49.2071, -122.8894]] };
  const { beams } = shapeBridge(b, [49.2, -122.89], () => 50), legs = beams.filter((q) => q[2] === q[5] && q[3] === q[6] && q[7] === 334);
  assert.equal(legs.length, 2);
  assert.equal(beams.length, 2 + 2 + 2 * 2 * 10);
  // Its road is at a known height only near the bridge itself.
  const p = project([49.2, -122.89]), [known] = knownBridges([b], p), at = (lat, lon) => known.near(p.to({ lat, lon }).map((v) => v / 2));
  assert.ok(at(49.2085, -122.8935));
  assert.ok(!at(49.2, -122.89));
});

test("a scan that marks no roofs is told apart from one that does", async () => {
  const { sortedOut } = await import("../src/builder/measure.mjs");
  const EMPTY = -32768, ground = new Int16Array(7000).fill(100), none = new Int16Array(7000).fill(EMPTY), some = Int16Array.from(none, (v, k) => (k % 5 ? v : 300));
  assert.equal(sortedOut({ roof: none, ground }), false);
  // A few points marked by mistake don't make a scan a sorted one.
  none[0] = 300;
  assert.equal(sortedOut({ roof: none, ground }), false);
  assert.equal(sortedOut({ roof: some, ground }), true);
});

test("a city can name a stadium whose roof the map doesn't mention", async () => {
  const { roofedIn } = await import("../src/builder/records.mjs");
  assert.deepEqual(roofedIn([33.771, -84.387]), ["w536744534"]);
  assert.deepEqual(roofedIn([41.88, -87.63]), []);
});

test("an indoor arena isn't an open stadium", async () => {
  const { hasRoof } = await import("../src/builder/scene.mjs");
  for (const sport of ["basketball;hockey", "ice_hockey"]) assert.equal(hasRoof({ sport }), true);
  for (const name of ["Lee's Family Forum", "Example Arena"]) assert.equal(hasRoof({ name }), true);
  assert.equal(hasRoof({ sport: "american_football", "roof:shape": "gabled" }), true);
  assert.equal(hasRoof({ sport: "american_football", "roof:shape": "flat" }), false);
  for (const sport of [undefined, "baseball", "american_football;soccer", "field_hockey", "athletics;basketball"]) assert.equal(hasRoof({ sport }), false);
});

// A hilly map as `npm run new` leaves it, with its zero `low` meters above the sea: a river at 0, a bridge road at 20 m and a tower to 40 m. All in half meters.
const inland = (low) => ({
  hills: { half: 100, across: 3, low, steps: [0, 300, -300, 0, 300, -300, 0, 300, -300] },
  decks: [[10, ...[-160, -120, -80, -40, 0, 40, 80, 120, 160].flatMap((x) => [x, 0, 40])], [1, -160, 0, 80, 160, 0, 80]], posts: [[0, 0, 36.4, 1.57, 10]],
  beams: [["#ffffff", 1, 0, 0, -4, 0, 0, 80]], beyond: { half: 200, across: 2, ring: 1, steps: [10, 5, -5, 5] },
  buildings: [["w1", 60, 0, 0, 20, 0, 20, 20]], parts: [], stadiums: [[30, 0, 0, 9, 0, 9, 9]], falls: [["Example Falls", 50, 1, 0, 0, 5, 5]], peaks: [["Example Peak", 0, 0, 350, 1]],
});

test("everything a new map holds at its own height is counted from the sea before measuring", async () => {
  const { countFromSea } = await import("../src/builder/measure.mjs"), { groundFrom } = await import("../src/builder/bridges.mjs");
  const before = inland(214.8), scene = inland(214.8);
  assert.equal(countFromSea(scene), 214.8);
  for (const [i, d] of scene.decks.entries()) d.slice(1).forEach((v, k) => assert.equal(v, k % 3 === 2 ? before.decks[i][k + 1] + 429.6 : before.decks[i][k + 1]));
  assert.deepEqual(scene.posts, [[0, 0, 466, 1.57, 10]]);
  assert.deepEqual(scene.beams, [["#ffffff", 1, 0, 0, 425.6, 0, 0, 509.6]]);
  // The country past the edge rises as a whole and keeps its shape.
  const [old, now] = [before, scene].map((s) => groundFrom(s.beyond));
  for (const q of [[-400, 400], [0, 0], [300, -200]]) assert.ok(Math.abs(now(q) - old(q) - 214.8) < 0.01);
  for (const k of ["buildings", "parts", "stadiums", "falls", "peaks"]) assert.deepEqual(scene[k], before[k]);
});

test("a map whose zero is the sea already stays exactly as it was", async () => {
  const { countFromSea } = await import("../src/builder/measure.mjs");
  for (const low of [0, undefined]) { const scene = inland(low); assert.equal(countFromSea(scene), 0); assert.deepEqual(scene, inland(low)); }
});

test("an inland bridge keeps the height the scan saw, and doesn't fall to the river", async () => {
  const { countFromSea } = await import("../src/builder/measure.mjs");
  const half = 100, n = 200, bridge = new Int16Array(n * n).fill(EMPTY), scene = inland(214.8), river = () => 216;
  for (let r = 90; r < 110; r++) for (let c = 0; c < n; c++) bridge[r * n + c] = 2431;
  const heights = (d) => d.slice(1).filter((_, i) => i % 3 === 2).map((v) => v / 2);
  // Counted from the wrong zero, the road is under the ground, and is laid on the river.
  const wrong = structuredClone(scene.decks); liftDecks({ n, half, bridge }, wrong, river);
  assert.ok(heights(wrong[0]).every((v) => v < 217));
  countFromSea(scene); liftDecks({ n, half, bridge }, scene.decks, river);
  assert.ok(heights(scene.decks[0]).every((v) => Math.abs(v - 243.1) < 0.1));
});

test("a scan that calls towers noise gives their roofs back, without its birds", () => {
  const n = 20, other = new Int16Array(n * n).fill(EMPTY), high = new Int16Array(n * n).fill(EMPTY);
  other.fill(1300, 0, n);
  for (let r = 5; r < 10; r++) for (let c = 5; c < 10; c++) high[r * n + c] = 4100 + c;
  high[15 * n + 15] = 6000;
  withHigh(other, high, n);
  assert.equal(other[7 * n + 7], 4107);
  assert.equal(other[15 * n + 15], EMPTY);
  assert.equal(other[3], 1300);
  assert.equal(LOFTY.has("USGS_LPC_FL_Southwest_A_2018_LAS_2019"), true);
  assert.equal(LOFTY.has("USGS_LPC_FL_Southwest_B_2018_LAS_2019"), true);
});

const scanned = (name, west, east) => ({ properties: { name }, geometry: { type: "Polygon", coordinates: [[[west, 36], [east, 36], [east, 39], [west, 39]]] } });

test("a second scan is read only where the newest stops inside the map", () => {
  const north = scanned("CA_North_2023", -123, -122), south = scanned("CA_South_2021", -122.1, -121), old = scanned("CA_Old_2010", -124, -120), all = [old, south, north];
  assert.deepEqual(pickScans(all, [37.5, -122.5], 5000).map((s) => s.name), ["CA_North_2023"]);
  assert.deepEqual(pickScans(all, [37.5, -122.02], 5000).map((s) => s.name), ["CA_North_2023", "CA_South_2021"]);
  assert.deepEqual(pickScans([old], [37.5, -122.5], 5000).map((s) => s.name), ["CA_Old_2010"]);
  assert.deepEqual(pickScans([], [37.5, -122.5], 5000), []);
  // A hole in the newest scan is filled by another one.
  const square = (x, y, k) => [[x - k, y - k], [x + k, y - k], [x + k, y + k], [x - k, y + k], [x - k, y - k]], scan = (name, ...rings) => ({ properties: { name }, geometry: { type: "Polygon", coordinates: rings } });
  const holed = scan("CA_Holed_2023", square(-122.5, 37.5, 0.5), square(-122.47, 37.52, 0.015)), whole = scan("CA_Whole_2020", square(-122.5, 37.5, 0.5));
  assert.deepEqual(pickScans([holed, whole], [37.5, -122.5], 5000).map((s) => s.name), ["CA_Holed_2023", "CA_Whole_2020"]);
});

test("one scan fills only the squares another never saw", () => {
  const n = 64, blank = () => new Int16Array(n * n).fill(EMPTY), a = { n, ground: blank(), roof: blank() }, b = { n, ground: blank().fill(50), roof: blank().fill(90) };
  a.ground[0] = 10;
  assert.equal(fillScan(a, b), 3);
  assert.equal(a.ground[0], 10);
  assert.equal(a.ground[1], EMPTY);
  assert.equal(a.roof[40], 90);
  assert.equal(fillScan({ n, ground: blank(), roof: blank() }, { n, ground: blank(), roof: blank() }), 0);
});

test("a scan of half a state is read deeper than one of a city", () => {
  assert.equal(depthOf({ bounds: [0, 0, 0, 21110], span: 128 }), 10);
  assert.equal(depthOf({ bounds: [0, 0, 0, 416484], span: 128 }), 12);
  // One that only fills gaps is read just finely enough.
  assert.equal(depthOf({ bounds: [0, 0, 0, 21110], span: 128 }, true), 8);
  assert.equal(depthOf({ bounds: [0, 0, 0, 416484], span: 128 }, true), 12);
});

test("a building is only as sure to have stood as the oldest scan a map was read from", () => {
  assert.equal(stoodBefore({ year: "2019" }, 2023), true);
  assert.equal(stoodBefore({ year: "2019" }, 2023, 2017), false);
  assert.equal(stoodBefore({ year: "2010" }, 2023, 2017), true);
  assert.equal(stoodBefore({ use: "house" }, 2023, 2017), true);
});

test("a scan that fills an empty corner doesn't cost the whole map its measured trees", () => {
  const grid = (every) => Int16Array.from({ length: 7000 }, (_, k) => (every && k % every === 0 ? 50 : EMPTY)), none = grid(0), all = grid(1);
  // Hills without a single house, in a scan that marks plants.
  assert.equal(marksTrees({ ground: all, roof: none, plant: grid(7) }), true);
  // Open water, where a scan sees neither ground nor plants.
  assert.equal(marksTrees({ ground: none, roof: none, plant: none }), true);
  // A scan that marks only the ground.
  assert.equal(marksTrees({ ground: all, roof: none, plant: none }), false);
});

test("a scan that fills gaps keeps the few roofs it marks", () => {
  const roof = Int16Array.from([EMPTY, 80, EMPTY, EMPTY]), other = Int16Array.from([60, 95, EMPTY, 40]);
  assert.deepEqual([...roofsOf({ roof, other })], [60, 80, EMPTY, 40]);
  // A scan that marks none gives its highest points, as before.
  assert.deepEqual([...roofsOf({ roof: new Int16Array(4).fill(EMPTY), other })], [...other]);
});

test("trees stay where the scan holds nothing, such as past the city's border", () => {
  const n = 128, half = 64, empty = () => new Int16Array(n * n).fill(-32768), scan = { n, half, ground: empty(), plant: empty(), roof: empty() };
  // The scan covers the west only.
  for (let r = 0; r < n; r++) for (let c = 0; c < half; c++) scan.ground[r * n + c] = 50;
  const old = Buffer.from(new Int16Array([-60, 10, 80, 60, 10, 90, 100, -100, 70]).buffer);
  assert.deepEqual(unscanned(scan, old), [60, 10, 90, 100, -100, 70]);
});

test("a home under redwoods is as tall as its roof, not as its trees", () => {
  const point = (z, even) => [0, 0, z, false, even], many = (n, z, even) => Array.from({ length: n }, (_, i) => point(z + (even ? 0 : (i % 7) * 1.3), even));
  // The roof is 4 m above the ground at 20 m, and branches cover most of it.
  assert.equal(belowTrees([...many(14, 24, true), ...many(26, 50, false)], 90, 20, 55), 24);
  assert.equal(belowTrees([...many(12, 24, false), ...many(26, 50, false)], 90, 20, 55) < 30, true);
  assert.equal(belowTrees(many(40, 50, false), 90, 20, 54), null, "only trees");
  assert.equal(belowTrees(many(40, 38, true), 90, 20, 38), 38, "an even roof that is tall");
  assert.equal(belowTrees(many(40, 26, false), 90, 20, 28), 28, "a usual height stays");
});

function block(t, flat = false) {
  const folder = mkdtempSync(join(tmpdir(), "measure-")), n = 128, grid = (v) => new Int16Array(n * n).fill(v);
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const write = (name, value) => writeFileSync(join(folder, name), JSON.stringify(value));
  write("place.json", { id: "test/block", name: "Block", built: true, center: [0, 0], reach: 61, counts: {}, sources: [] });
  write("scene.json", { hills: flat ? null : { half: 64, across: 2, steps: [0, 0, 0, 0] }, land: [], roads: [], water: [], islands: [],
    buildings: [["guess", 64, ...ring.flat()], ["tower", 64, ...ring.map(([x, y]) => [x - 100, y]).flat()]] });
  write("facts.json", { guess: { name: "Guess" }, tower: { year: "2024", height: 32 } });
  const trees = Buffer.from([1, 0, 2, 0, 70, 0]);
  writeFileSync(join(folder, "trees.bin"), trees);
  const scan = { n, half: 64, ground: grid(0), roof: grid(80), plant: grid(EMPTY), other: grid(EMPTY) };
  const survey = { scansFor: async () => [{ year: 2018 }], readScan: async () => scan };
  return { folder, trees, survey, scan, write };
}

test("a scan with roofs but no plant labels keeps the old trees without a photo", async (t) => {
  const { folder, trees, survey } = block(t);
  const result = await measure(folder, () => {}, survey);
  result.save();
  assert.deepEqual(readFileSync(join(folder, "trees.bin")), trees);
});

test("a building where the scan sees open ground is listed, and one with a roof isn't", async (t) => {
  const { folder, survey, scan } = block(t);
  // The tower stands in the west half.
  for (let k = 0; k < scan.roof.length; k++) if (k % scan.n < 64) scan.roof[k] = EMPTY;
  assert.deepEqual((await measure(folder, () => {}, survey)).empty, ["tower"]);
});

test("only a recorded tower can keep its height above a lower scan", async (t) => {
  const { folder, survey } = block(t);
  const { scene, newer } = await measure(folder, () => {}, survey);
  assert.deepEqual(scene.buildings.map((b) => b[1] / 2), [8, 32]);
  assert.deepEqual(newer, [["tower", 32, 8]]);
});

test("a hut under the trees of a park isn't as tall as the trees, and one elsewhere keeps what the scan saw", async (t) => {
  const { folder, survey, scan, write } = block(t), scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
  // Rough branches from 14 to 25 m, and nothing below them.
  scan.roof.fill(EMPTY);
  for (let k = 0; k < scan.other.length; k++) scan.other[k] = 140 + Math.floor(Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 110);
  const small = ring.map(([x, y]) => [x / 4 + 10, y / 4 + 10]);
  scene.buildings = [["hut", 6, ...small.flat()], ["other", 6, ...small.map(([x, y]) => [x - 100, y]).flat()]];
  write("scene.json", { ...scene, green: [ring.flat()] });
  const [hut, other] = (await measure(folder, () => {}, survey)).scene.buildings.map((b) => b[1] / 2);
  assert.equal(hut, 3);
  assert.ok(other > 14);
});

test("a flat place stops before looking for scans", async (t) => {
  const { folder, survey } = block(t, true);
  const find = t.mock.method(survey, "scansFor");
  await assert.rejects(measure(folder, () => {}, survey), /is flat/);
  assert.equal(find.mock.callCount(), 0);
});

test("a plain scan waits for Retry-After with at most ten pieces in flight", { timeout: 15000 }, async (t) => {
  // Hold the other pieces until the first retries. A short reply stops before decoding.
  let start, first, waited, requests = 0;
  const server = createServer((req, res) => {
    if (++requests === 1) {
      first = req.headers.range;
      start = performance.now();
      res.writeHead(429, { "Retry-After": "2" }).end();
    } else if (req.headers.range === first) {
      waited = performance.now() - start;
      res.writeHead(206).end("short");
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { server.close(); server.closeAllConnections(); });
  const files = [{ url: `http://127.0.0.1:${server.address().port}/tile.laz`, size: 88_000_000 }];
  await assert.rejects(readScan({ name: `test-${Date.now()}-${Math.random()}`, files }, [0, 0], 2), /wrong part/);
  assert.equal(requests - 1, 10);
  assert.ok(waited >= 1950, `retried after ${waited} ms`);
});

for (const towers of [false, true]) test(`nearby towers never raise a guess above 28 m (towers=${towers})`, () => {
  const buildings = Array.from({ length: 21 }, (_, id) => ({
    type: "way", id: id + 1, tags: { building: "office", ...(id && { height: "50" }) },
    geometry: [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]].map(([x, y]) => ({ lon: (id * 2 + x) / 10000, lat: y / 10000 })),
  }));
  const { scene, facts } = buildScene({ center: [0, 0], reach: 1000, kind: "city", towers, map: { buildings, parts: [], ground: [] } });
  assert.ok(scene.buildings.find(([id]) => id === "w1")[1] / 2 <= 28);
  assert.equal(scene.buildings.filter(([, h]) => h === 100).length, 20);
  assert.equal(facts.w2, undefined);
});

test("an unnamed 50 m tower without a facts entry keeps its height above an older scan", async (t) => {
  const { folder, survey, write } = block(t);
  write("facts.json", { guess: { name: "Guess" } });
  const scene = JSON.parse(readFileSync(join(folder, "scene.json")));
  scene.buildings[1][1] = 100;
  write("scene.json", scene);
  const { newer } = await measure(folder, () => {}, survey);
  assert.deepEqual(newer, [["tower", 50, 8]]);
});

test("stored heights follow the scan, and a recorded highest point isn't lost", () => {
  const block = (id, top) => [id, top * 2, 0, 0, 20, 0, 20, 20], part = (id, top) => [top * 2, 0, 0, 0, 0, 0, "", "", 1, id, 0, 0, 20, 0, 20, 20];
  const buildings = [["floors", 16], ["none", 9], ["near", 97], ["spire", 45], ["unseen", 60], ["nameless", 12], ["lobby", 20], ["gone", 2.5]].map(([id, top]) => block(id, top));
  // The scan missed the last section of both: a thin one on the roof, and a tower that is newer.
  const parts = [part("lobby", 134.5), part("lobby", 137), part("newer", 12), part("newer", 90)], seen = new Set([...buildings.filter((b) => b[0] !== "unseen"), parts[0], parts[2]]);
  // 10.8 m is three floors. Nobody recorded it.
  const facts = { floors: { name: "Hall", height: 10.8 }, none: { name: "House" }, near: { height: 100 }, spire: { height: 58 }, unseen: { height: 10.8 }, lobby: { height: 19.3 }, gone: {}, newer: { height: 10.8 } };
  assert.equal(factsAfter(facts, { buildings, parts }, seen), 3);
  assert.deepEqual(facts, { floors: { name: "Hall", height: 16 }, none: { name: "House", height: 9 }, near: { height: 100 }, spire: { height: 58 }, unseen: { height: 10.8 }, lobby: { height: 134.5 }, gone: {}, newer: { height: 10.8 } });
  // From the scan's year, or far below its floors: it may have been a building site.
  const late = { floors: { year: "2021-05", height: 10.8 }, none: { year: "2020" }, near: { height: 173.4 } };
  assert.equal(factsAfter(late, { buildings, parts }, seen, 2021), 1);
  assert.deepEqual(late, { floors: { year: "2021-05", height: 10.8 }, none: { year: "2020", height: 9 }, near: { height: 173.4 } });
});

test("a low section that turns out to be a wall gets windows, and what is bare for a reason stays bare", () => {
  const at = (t, top, base) => [...rowOf(t, ring, top, base), 1, "w1", ...ring.flat()], glass = { "building:material": "glass" };
  const after = (p, top, others = []) => { const was = (p[0] - p[1]) / 2; p[0] = top * 2; lookAgain(p, was, [p, ...others]); return p[5]; };
  const wide = at(glass, 122, 16);
  // The floor between REN's shops and its tower in Seattle, which the scan made 80 m tall.
  assert.equal(after(at(glass, 9.83, 8.18), 92.5, [wide]), 1);
  assert.equal(after(at({}, 2.5), 14.5), 0);
  assert.equal(after(at(glass, 9.83, 8.18), 10, [wide]), 3, "still too low");
  assert.equal(after(at({ "building:material": "metal" }, 2.5), 14.5), 3, "metal");
  assert.equal(after(at({ historic: "monument" }, 2.5), 14.5), 3, "a monument");
  assert.equal(after(at({ "roof:shape": "pyramidal" }, 2.5), 14.5), 3, "a spire");
  assert.equal(after(at({}, 2.5), 14.5, [at({ building: "church" }, 20)]), 3, "a church's low section");
});

test("measuring writes the scan's heights into the facts, and gives a stretched section its windows", async (t) => {
  const { folder, survey, scan, write } = block(t), box = (x, y, w) => [x, y, x + w, y, x + w, y + w, x, y + w];
  const stand = (x, y, w, up) => cells([[x, y], [x + w, y], [x + w, y + w], [x, y + w]], 64, scan.n, (k) => { scan.roof[k] = up * 10; });
  const part = (top, base, look, f) => [top * 2, base * 2, 0, 0, 0, look, "", "", 1, "glass", ...f];
  // A tower with a thin floor between its shops and its glass, where the scan sees a wall of 60 m.
  stand(-100, -110, 90, 13); stand(-100, -110, 80, 60); stand(-90, -100, 56, 90);
  const scene = JSON.parse(readFileSync(join(folder, "scene.json")));
  write("scene.json", { ...scene, parts: [part(8, 0, 1, box(-100, -110, 90)), part(10, 8, 3, box(-100, -110, 80)), part(88, 10, 1, box(-90, -100, 56))] });
  write("facts.json", { guess: { name: "Guess", height: 10.8 }, tower: { year: "2024", height: 32 }, glass: { name: "Glass", height: 19.3 } });
  const { save, counts } = await measure(folder, () => {}, survey);
  save();
  assert.equal(counts.facts, 2);
  // The tower is newer than the scan, so its height stays.
  assert.deepEqual(JSON.parse(readFileSync(join(folder, "facts.json"))), { guess: { name: "Guess", height: 8 }, tower: { year: "2024", height: 32 }, glass: { name: "Glass", height: 90 } });
  assert.deepEqual(JSON.parse(readFileSync(join(folder, "scene.json"))).parts.map((p) => [p[0] / 2, p[5]]), [[13, 1], [60, 1], [90, 1]]);
});

for (const [year, height] of [["2011", 8], ["2015", 10.8]]) test(`where scans of 2018 and 2012 were read, a building from ${year} has ${height} m in the facts`, async (t) => {
  const { folder, survey, scan, write } = block(t), fill = structuredClone(scan);
  for (const grid of [scan.ground, scan.roof]) for (let r = 0; r < 32; r++) grid.fill(EMPTY, r * scan.n, r * scan.n + 32);
  survey.scansFor = async () => [{ year: 2018 }, { year: 2012 }];
  survey.readScan = async (from) => from.year === 2018 ? scan : fill;
  write("facts.json", { guess: { year, height: 10.8 } });
  (await measure(folder, () => {}, survey)).save();
  assert.equal(JSON.parse(readFileSync(join(folder, "facts.json"))).guess.height, height);
});

test("a home whose roof hides under trees keeps its stored height", async (t) => {
  const { folder, survey, scan, write } = block(t), home = (id, x) => [id, 22, x, 0, x + 40, 0, x + 40, 40, x, 40];
  const place = JSON.parse(readFileSync(join(folder, "place.json"))), scene = JSON.parse(readFileSync(join(folder, "scene.json")));
  // Santa Cruz, with a scan that marks no roofs. Leaves are all it sees of the first home, and branches rise from the roof of the second. The third stands free.
  write("place.json", { ...place, center: [37, -122] });
  write("scene.json", { ...scene, buildings: [home("leaves", -100), home("some", -20), home("free", 60)] });
  write("facts.json", { leaves: { height: 10.8 }, some: { height: 10.8 }, free: { height: 10.8 } });
  scan.roof.fill(EMPTY);
  scan.other.forEach((_, k) => { const c = k % scan.n, leaf = 300 + ((k * 37) % 11) * 12; scan.other[k] = c < 48 ? leaf : c < 88 && k % 5 > 1 ? leaf : 70; });
  const { save, scene: { buildings }, counts } = await measure(folder, () => {}, survey);
  save();
  assert.deepEqual([counts.kept, ...buildings.map((b) => b[1] / 2)], [1, 11, 7, 7]);
  assert.deepEqual(JSON.parse(readFileSync(join(folder, "facts.json"))), { leaves: { height: 10.8 }, some: { height: 10.8 }, free: { height: 7 } });
});

function canopyBlock(t, mixed, photo) {
  const { folder, survey, scan, write } = block(t);
  const place = JSON.parse(readFileSync(join(folder, "place.json")));
  write("place.json", { ...place, id: "us/test" });
  survey.canopyFor = async () => { if (!photo) throw new Error("offline"); return () => true; };
  const crown = (grid, x, height) => {
    for (let r = 95; r < 102; r++) grid.fill(height, r * scan.n + x + 1, r * scan.n + x + 8);
    grid[98 * scan.n + x + 4]++;
  };
  crown(scan.other, 60, 90);
  if (mixed) {
    const fill = structuredClone(scan);
    for (const grid of [scan.ground, scan.roof]) for (let r = 96; r < 128; r++) grid.fill(EMPTY, r * scan.n, r * scan.n + 32);
    crown(scan.plant, 88, 100);
    crown(fill.other, 20, 110);
    survey.scansFor = async () => [{ year: 2018 }, { year: 2017 }];
    survey.readScan = async ({ year }) => year === 2018 ? scan : fill;
  }
  return { folder, survey, scan };
}

for (const photo of [false, true]) test(`an unlabeled corner preserves primary tree labels and clear cells (photo=${photo})`, async (t) => {
  const { folder, survey, scan } = canopyBlock(t, true, photo);
  const { trees } = await measure(folder, () => {}, survey);
  assert.equal(scan.plant[98 * scan.n + 92], 101);
  assert.equal(scan.plant[98 * scan.n + 64], EMPTY);
  assert.equal(scan.plant[98 * scan.n + 24], photo ? 111 : EMPTY);
  assert.deepEqual(Array.from({ length: trees.length / 6 }, (_, i) => trees.readInt16LE(i * 6 + 4)), photo ? [101, 111] : [101]);
});

test("a roof-only scan uses unclassified points for photographed trees", async (t) => {
  const { folder, survey, scan } = canopyBlock(t, false, true);
  const { trees } = await measure(folder, () => {}, survey);
  assert.equal(scan.plant[98 * scan.n + 64], 91);
  assert.equal(trees.readInt16LE(4), 91);
});

test("a failed file closes a sibling worker's pending request", { timeout: 10000 }, async (t) => {
  let fail, pending;
  const closed = Promise.withResolvers();
  const server = createServer((req, res) => {
    if (req.url === "/fail") fail = res;
    else { pending = res; res.on("close", closed.resolve); }
    if (fail && pending) fail.writeHead(206).end("short");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { server.close(); server.closeAllConnections(); });
  const files = ["fail", "pending"].map((path) => ({ url: `http://127.0.0.1:${server.address().port}/${path}`, size: 100 }));
  await assert.rejects(readScan({ name: `test-${Date.now()}-${Math.random()}`, files }, [0, 0], 2), /wrong part/);
  await closed.promise;
});
