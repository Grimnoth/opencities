import assert from "node:assert/strict";
import { test } from "node:test";
import { area } from "../src/builder/geo.mjs";
import { shapeBridge } from "../src/builder/bridges.mjs";
import { cells, fromScan, greenOf, isRoof, liftDecks, marksTrees, roofsOf, stoodBefore, towersOf } from "../src/builder/measure.mjs";
import { unscanned } from "../src/builder/measure.mjs";
import { depthOf, EMPTY, fillScan, LOFTY, pickScans, withHigh } from "../src/builder/scan.mjs";
import { color } from "../src/builder/sections.mjs";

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
