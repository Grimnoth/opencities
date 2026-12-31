import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const folder = mkdtempSync(join(tmpdir(), "auckland-")), before = process.env.OPENCITIES_CACHE, real = globalThis.fetch;
process.env.OPENCITIES_CACHE = folder;
const { AUCKLAND, AUCKLAND_PHOTO, aucklandDecks, aucklandFine, aucklandGround, aucklandTrees, corrected, gridFile, landed, heights, paintOf, pieceOf, settled, softened, undoubled, unseen } = await import("../src/builder/auckland.mjs");
const { PHOTOS, photosAt } = await import("../src/builder/ground.mjs"), { mostTreesIn, keepsHills } = await import("../src/builder/records.mjs");
if (before === undefined) delete process.env.OPENCITIES_CACHE; else process.env.OPENCITIES_CACHE = before;
after(() => { globalThis.fetch = real; rmSync(folder, { recursive: true }); });

/** A box about 400 m wide, with the grid that the readers use for it. */
const BOX = [-36.8318, 174.7447, -36.8282, 174.7492], center = [(BOX[0] + BOX[2]) / 2, (BOX[1] + BOX[3]) / 2], half = Math.ceil(((BOX[2] - BOX[0]) * 111320) / 2) + 40, n = half * 2, kx = 111320 * Math.cos((center[0] * Math.PI) / 180);
const spot = (x, y) => [center[0] + y / 111320, center[1] + x / kx];
/** Saves a grid as if it had been read before: `at` gives decimeters above the sea at meters east and north. */
const save = (layer, at, c = center, h = half) => writeFileSync(gridFile(layer, c, h), Buffer.from(Int16Array.from({ length: (2 * h) ** 2 }, (_, k) => at((k % (2 * h)) + 0.5 - h, h - Math.floor(k / (2 * h)) - 0.5)).buffer));
// A hill of 30 m in the west and the sea in the east, whose surface the scan has at -1.1 m. A road crosses at 46 m, and a tree of 9 m stands on the hill.
const land = (x) => (x < 0 ? 300 : -11), crown = (x, y) => { const r = Math.hypot(x + 100, y - 80); return r > 6 ? 0 : 90 - 8 * r - (Math.abs(Math.round(x * 7 + y * 13)) % 3) * 6 * Math.min(1, r); };
save("ground", land); save("top", (x, y) => (Math.abs(y) < 9 ? 460 : land(x) + crown(x, y)));

test("the city has a photo of its own, and other places keep theirs", () => {
  assert.equal(photosAt("nz", [-36.85, 174.772]), PHOTOS.auckland);
  assert.equal(PHOTOS.auckland.source, AUCKLAND_PHOTO);
  assert.equal(photosAt("nz", [-44.67, 167.92]), PHOTOS.nz);
  assert.notEqual(photosAt("au", [-37.8145, 144.9605]), PHOTOS.auckland);
});

test("its hills count, and only inside its own box", () => {
  assert.equal(keepsHills([-36.85, 174.772]), true);
  assert.equal(mostTreesIn([-36.85, 174.772]), 60000);
  assert.equal(mostTreesIn([-41.29, 174.78]), undefined);
  assert.ok(AUCKLAND[0] < -36.888 && AUCKLAND[2] > -36.812);
});

test("the sea is level at zero, and a hill keeps its height", async () => {
  const at = await aucklandGround(BOX);
  assert.equal(at(...spot(-60, 100)), 30);
  assert.equal(at(...spot(60, 100)), 0);
  assert.equal(at(...spot(5000, 0)), null);
});

test("a bridge 46 m above the sea keeps its measured height", async () => {
  const at = await aucklandDecks(BOX);
  assert.equal(at(...spot(60, 0), 20), 46);
  assert.equal(at(...spot(60, 60), 20), null);
  assert.equal(at.doubt, true);
});

test("a tree is found where its crown is, and the bridge isn't one", async () => {
  const trees = await aucklandTrees(BOX, { most: 100 });
  assert.equal(trees.length, 1);
  assert.ok(Math.hypot((trees[0].lat - center[0]) * 111320 - 80, (trees[0].lon - center[1]) * kx + 100) < 2);
  assert.ok(Math.abs(trees[0].tall - 9) < 1.5);
});

test("finer ground is read around one spot, in meters from it", async () => {
  save("ground", (x, y) => (x > 5 ? 1200 : y > 5 ? 900 : -11), [-36.8771, 174.7642], 24);
  const at = await aucklandFine([-36.8771, 174.7642], 20);
  assert.deepEqual([at(10, 0), at(-10, 10), at(-10, -10), at(40, 0)], [120, 90, 0, undefined]);
});

test("trees can be asked for without a box, and a place outside the scan is an error", async () => {
  const asked = new Set();
  globalThis.fetch = async (url) => { asked.add(String(url)); return new Response("", { status: 404 }); };
  await assert.rejects(aucklandTrees(), /nothing here/);
  assert.ok(asked.size > 1 && asked.size < 30, `${asked.size} files asked for`);
  await assert.rejects(heights("top", [-41.29, 174.78], 50), /nothing here/);
  globalThis.fetch = real;
});

test("a piece of a file that was cut off is asked for again and never kept", async () => {
  const answers = [Buffer.alloc(60), Buffer.alloc(100, 7)];
  globalThis.fetch = async () => new Response(answers.shift(), { status: 206 });
  const bytes = await pieceOf("https://example.org/heights.tiff")(0, 100);
  assert.deepEqual([bytes.length, bytes[0], answers.length], [100, 7, 0]);
  globalThis.fetch = real;
});

test("a roof gets the nearest paint, and shade doesn't turn a red roof gray", () => {
  assert.equal(paintOf([228, 228, 223]), "#e4e4df");
  assert.equal(paintOf([92, 97, 101]), "#5c6165");
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(paintOf([110, 52, 42]).slice(i, i + 2), 16));
  assert.ok(r > g + 40 && r > b + 40);
});

test("a height on the map that the scan shows to be wrong gives way", () => {
  const box = (x, y, w) => [[x, y], [x + w, y], [x + w, y + w], [x, y + w], [x, y]].map(([a, b]) => { const [lat, lon] = spot(a, b); return { lat, lon }; });
  const up = Int16Array.from({ length: n * n }, (_, k) => (k % n < half ? 80 : 1700)), grid = { up, n, half, center };
  const wrong = { tags: { height: "2" }, geometry: box(-60, 0, 12) }, right = { tags: { height: "7" }, geometry: box(-90, 0, 12) }, crown = { type: "way", id: 1, tags: { "building:part": "roof", height: "200", min_height: "180", "roof:height": "20" }, geometry: box(30, 0, 20) }, plain = { type: "way", id: 2, tags: { "building:part": "yes", height: "200" }, geometry: box(30, 0, 20) };
  corrected([wrong, right], [crown, plain], grid);
  assert.deepEqual([wrong.tags.height, right.tags.height, crown.tags.height, crown.tags.min_height, plain.tags.height], [undefined, "7", "170.0", "150", "170.0"]);
});

test("a crown comes down onto a tower that the scan found lower, and a roof high over a square stays", () => {
  const box = (x, y, w) => [[x, y], [x + w, y], [x + w, y + w], [x, y + w], [x, y]].map(([a, b]) => { const [lat, lon] = spot(a, b); return { lat, lon }; });
  const tower = { tags: { "building:part": "yes", height: "148.5" }, geometry: box(0, 0, 40) }, crown = { tags: { "building:part": "roof", height: "167", min_height: "153" }, geometry: box(5, 5, 30) }, canopy = { tags: { "building:part": "roof", height: "20", min_height: "18" }, geometry: box(60, 0, 20) };
  landed([tower, crown, canopy], center);
  assert.deepEqual([crown.tags.min_height, crown.tags.height, canopy.tags.min_height, tower.tags.height], ["148.5", "167", "18", "148.5"]);
});

test("the port and the Cenotaph grow no trees, and Quay Street beside it keeps its own", async () => {
  const { default: city } = await import("../src/builder/cities/nz-auckland.mjs");
  assert.equal(city.trees.neat, true, "the builder only looks at treeless spots when trees are neat");
  const bare = (lat, lon) => city.trees.treeless.some(([s, w, n, e]) => lat > s && lat < n && lon > w && lon < e);
  assert.deepEqual([bare(-36.8406, 174.7851), bare(-36.8416, 174.7749), bare(-36.85983, 174.77781), bare(-36.8439, 174.7694), bare(-36.8463, 174.7760)], [true, true, true, false, false]);
});

test("the satellite's green fields turn as soft as the council's photo, and gray stays gray", () => {
  const strong = ([r, g, b]) => g - (r + b) / 2, field = [90, 170, 70];
  assert.ok(Math.abs(strong(softened(field)) - strong(field) / 2) < 1e-9);
  assert.deepEqual(softened([123, 123, 123]), [123, 123, 123]);
  assert.ok(softened([240, 240, 240])[0] < 200 && softened([20, 20, 20])[0] > 50);
});

test("a building that the map has twice stands once, and a podium isn't as tall as its tower", () => {
  const make = (id, tags) => ({ type: "way", id, tags }), tower = make(154089911, { height: "130" }), podium = make(154089923, { "building:levels": "6" }), again = make(681023714, {}), church = make(343192738, {}), all = [tower, podium, again, church];
  assert.deepEqual(undoubled(all), [tower, church]);
  assert.deepEqual(all, [tower, podium, church]);
  assert.deepEqual([podium.tags, podium.middle], [{ height: "15.2" }, "rough"]);
});

/** A box in meters east and north of the center, as the map writes it, and a scan that has decimeters over the ground at a spot. */
const box = (x, y, w, h = w) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]].map(([a, b]) => { const [lat, lon] = spot(a, b); return { lat, lon }; });
const scanned = (at) => ({ up: Int16Array.from({ length: n * n }, (_, k) => at((k % n) + 0.5 - half, half - Math.floor(k / n) - 0.5)), n, half, center });
const inBox = (x, y, x0, y0, w, h = w) => x > x0 && x < x0 + w && y > y0 && y < y0 + h;

test("a strip of the tower next door doesn't lift a whole roof", () => {
  // Low roofs of 23 m, with a tower of 60 m from 38 m east on.
  const grid = scanned((x) => (x < 38 ? 230 : 600)), official = () => ({ eaves: 47, rise: 9, shape: 5 });
  const low = { type: "way", id: 7, tags: {}, official: official(), geometry: box(0, 0, 40, 20) }, tall = { type: "way", id: 8, tags: {}, official: { ...official(), eaves: 56 }, geometry: box(60, 0, 30, 20) };
  const other = { type: "way", id: 801, tags: { min_height: "46.0", height: "60.0" }, geometry: box(65, 5, 20, 10) };
  const kept = settled([low, tall], [other], [], grid);
  assert.deepEqual([low.tags.height, low.middle, low.official], ["23.0", "rough", undefined]);
  // The tower is right as it is.
  assert.deepEqual([tall.tags.height, tall.middle, kept], [undefined, undefined, [other]]);
});

test("a tower on a podium becomes a section, and the podium comes down", () => {
  const grid = scanned((x, y) => (inBox(x, y, 10, 10, 20) ? 700 : 110)), b = { type: "way", id: 3, tags: {}, official: { eaves: 62, rise: 9, shape: 5 }, geometry: box(0, 0, 44) };
  const [tower, ...more] = settled([b], [], [], grid);
  assert.deepEqual([b.tags.height, b.middle, more.length, tower.tags.height, tower.typical], ["11.0", "rough", 0, "70.0", true]);
  const xs = tower.geometry.map((q) => (q.lon - center[1]) * kx), ys = tower.geometry.map((q) => (q.lat - center[0]) * 111320);
  for (const [v, want] of [[Math.min(...xs), 10], [Math.max(...xs), 30], [Math.min(...ys), 10], [Math.max(...ys), 30]]) assert.ok(Math.abs(v - want) <= 2.5, `${v} is far from ${want}`);
});

test("where the map draws the tower itself, only the podium comes down", () => {
  const grid = scanned((x, y) => (inBox(x, y, 10, 10, 20) ? 700 : 110)), make = (w, tags) => [{ type: "way", id: 3, tags: {}, official: { eaves: 62, rise: 9, shape: 5 }, geometry: box(0, 0, 44) }, { type: "way", id: 4, tags: { "building:part": "yes", ...tags }, geometry: box(10, 10, w) }];
  const [b, tower] = make(20, { height: "70" });
  assert.deepEqual(settled([b], [], [tower], grid), []);
  assert.deepEqual([b.tags.height, tower.tags.height], ["11.0", "70"]);
  // A section without a height isn't drawn, so the tower is still missing.
  const [c, sign] = make(20, {});
  assert.deepEqual(settled([c], [], [sign], grid).map((s) => s.tags.height), ["70.0"]);
});

test("a podium under sections that cover most of it becomes one too", () => {
  const grid = scanned((x, y) => (inBox(x, y, 0, 0, 44, 26) ? 700 : 110)), b = { type: "way", id: 3, tags: {}, official: { eaves: 62, rise: 9, shape: 5 }, geometry: box(0, 0, 44) }, tower = { type: "way", id: 4, tags: { "building:part": "yes", height: "70" }, geometry: box(0, 0, 44, 26) };
  const [podium] = settled([b], [], [tower], grid);
  assert.deepEqual([podium.id, podium.tags.height, podium.geometry], [399, "11.0", b.geometry]);
});

test("a tall hall on a low building gets its ridge", () => {
  const grid = scanned((x, y) => (inBox(x, y, 6, 6, 40, 16) ? 210 - Math.abs(y - 14) * 10 : 50)), b = { type: "way", id: 3, tags: { height: "5" }, geometry: box(0, 0, 52, 28) };
  const [hall] = settled([b], [], [], grid), rise = parseFloat(hall.tags["roof:height"]);
  assert.equal(hall.tags["roof:shape"], "gabled");
  assert.ok(Math.abs(parseFloat(hall.tags.height) - 21) < 1.5 && rise > 5 && rise < 8, JSON.stringify(hall.tags));
});

test("a steep roof with many corners keeps the building's height", () => {
  // A church in the shape of a cross. On its outline the site lowers so steep a roof, so the gutter goes up.
  const cross = [[10, 0], [20, 0], [20, 14], [34, 14], [34, 24], [20, 24], [20, 44], [10, 44], [10, 24], [-4, 24], [-4, 14], [10, 14], [10, 0]].map(([a, b]) => { const [lat, lon] = spot(a, b); return { lat, lon }; });
  const grid = scanned((x, y) => 190 - Math.min(Math.abs(x - 15), Math.abs(y - 19)) * 15), b = { type: "way", id: 3, tags: { building: "church" }, official: { eaves: 7.5, rise: 15.9, shape: 5, church: true }, geometry: cross };
  assert.deepEqual(settled([b], [], [], grid), []);
  assert.ok(b.official.eaves > 10 && b.official.eaves < 18, `${b.official.eaves}`);
  assert.equal(b.middle, "rough");
});

test("open ground, a grandstand and a good drawing stay as they are", () => {
  const grid = scanned((x, y) => (inBox(x, y, 0, 0, 40, 10) ? 200 : 0)), open = { type: "way", id: 1, tags: { height: "12" }, geometry: box(0, 0, 40) }, stand = { type: "way", id: 2, tags: { building: "grandstand", height: "12" }, geometry: box(0, 0, 40, 12) }, good = { type: "way", id: 3, tags: { height: "19" }, geometry: box(2, 1, 30, 8) };
  assert.deepEqual(settled([open, stand, good], [], [], grid), []);
  assert.deepEqual([open, stand, good].map((b) => [b.tags.height, b.middle]), [["12", undefined], ["12", undefined], ["19", undefined]]);
});

test("a page gives no height that has no room for the floors", () => {
  const grid = scanned(() => 280), b = { type: "way", id: 3, tags: { "building:levels": "20" }, official: { eaves: 27, rise: 2, shape: 5 }, geometry: box(0, 0, 40) };
  settled([b], [], [], grid);
  assert.equal(b.middle, "rough");
});

test("a building finished after the scan keeps its floors, unless it already stood", () => {
  const grid = scanned((x) => (x < 0 ? 30 : 640)), make = (x, tags) => ({ type: "way", id: 1, tags: { "building:levels": "19", ...tags }, geometry: box(x, 0, 20) });
  assert.deepEqual([make(-40, { start_date: "2025-10" }), make(20, { start_date: "2025-10" }), make(-40, { start_date: "1990" }), make(-40, {})].map((b) => unseen(b, grid)), [true, false, false, false]);
  assert.equal(unseen({ ...make(-40, {}), id: 1595202534 }, grid), true);
});

test("the map's own sections get their measured height", () => {
  const grid = scanned((x) => (x < 0 ? 120 : 160 + (x % 10) * 10)), flat = { type: "way", id: 1, tags: { "building:part": "yes", height: "22" }, geometry: box(-40, 0, 20) }, steep = { type: "way", id: 2, tags: { "building:part": "yes", "building:levels": "3", "roof:shape": "gabled" }, geometry: box(20, 0, 20) }, near = { type: "way", id: 3, tags: { "building:part": "yes", height: "13" }, geometry: box(-40, 30, 20) };
  corrected([], [flat, steep, near], grid);
  assert.deepEqual([flat.tags.height, near.tags.height, steep.tags["building:levels"]], ["12.0", "13", undefined]);
  assert.ok(parseFloat(steep.tags.height) > 24);
});

test("yards are left off, and a deck that is part of the ground gets a low wall", () => {
  const make = (type, id, tags) => ({ type, id, tags }), yard = make("way", 489564821, { "building:levels": "9" }), deck = make("relation", 12738128, { building: "parking" }), house = make("way", 5, {}), all = [yard, deck, house];
  assert.deepEqual(undoubled(all), [house]);
  assert.deepEqual([all, deck.tags.height, deck.middle], [[deck, house], "1", "rough"]);
});
