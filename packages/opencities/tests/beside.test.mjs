import assert from "node:assert/strict";
import { test } from "node:test";
import { apart, closest, drawerOf, fitting, ownerOf, refit, ROOM, sharesOf, standing, WIDER } from "../src/engine/beside.ts";

const west = { id: "west", center: [0, 0], reach: 3000, border: [[[-1, -1], [1, -1], [1, 0.02], [-1, 0.02]]] };
const east = { id: "east", center: [0, 0.04], reach: 3000, border: [[[-1, 0.02], [1, 0.02], [1, 1], [-1, 1]]] };
const own = (areas, lon, lat = 0) => areas[ownerOf(areas, [lat, lon])].id;

test("the real border decides which city draws a spot, whichever map is open", () => {
  for (const areas of [[west, east], [east, west]]) {
    assert.equal(own(areas, 0.019), "west");
    assert.equal(own(areas, 0.021), "east");
  }
});
test("a city whose map has ended leaves the spot to the map that covers it", () => {
  const far = { ...east, border: [[[-1, 0.03], [1, 0.03], [1, 1], [-1, 1]]] };
  assert.equal(own([west, far], 0.0285), "east");
});
test("without borders, the map that reaches further past a spot draws it", () => {
  const a = { ...west, border: undefined }, link = { ...east, border: undefined, link: true };
  assert.equal(own([a, link], 0.019), "west");
  assert.equal(own([a, link], 0.021), "east");
});
test("where nobody has a map, the open one goes on", () => { assert.equal(own([west, east], 0.02, 0.5), "west"); });
test("a joining road draws its preferred stretch inside a city's border, and the city keeps its name there", () => {
  const link = { id: "link", center: [0, 0.02], reach: 3000, link: true, preferred: [[-0.001, 0.005], [0.001, 0.005], [0.001, 0.08], [-0.001, 0.08]] };
  for (const areas of [[west, link, east], [link, east, west]]) {
    const drawn = (lon, lat = 0) => areas[drawerOf(areas, [lat, lon])].id;
    assert.equal(drawn(0.01), "link");
    assert.equal(own(areas, 0.01), "west");
    assert.equal(drawn(0.01, 0.002), "west", "beside the road");
    assert.equal(drawn(0.03), "link");
    assert.equal(drawn(0.06), "east", "past the end of the link's map");
  }
});

test("the closest neighbors in view are drawn, however many a place has", () => {
  const none = Array(6).fill(false);
  assert.deepEqual(closest([900, 100, null, 500, 300, 700], none), { wanted: [1, 4, 3], leave: [] });
  assert.deepEqual(closest(Array(6).fill(null), none), { wanted: [], leave: [] });
});

test("a neighbor stays until a closer one needs its place", () => {
  // Nothing new is in view, so nothing leaves.
  assert.deepEqual(closest([null, null, null, null], [true, true, true, false]).leave, []);
  // There is room for one more.
  assert.deepEqual(closest([null, null, null, 200], [true, true, false, false]), { wanted: [3], leave: [] });
  // The one that is out of view goes first, and then the farthest.
  assert.deepEqual(closest([600, null, 100, 200], [true, true, true, false]), { wanted: [2, 0, 3], leave: [1] });
  assert.deepEqual(closest([1500, 50, 100, 200], [true, true, true, false]), { wanted: [1, 2, 3], leave: [0] });
});

test("only as many neighbors are drawn as fit into the memory", () => {
  const none = [false, false, false], sizes = [94, 104, 56];
  // The closest one comes first, one that no longer fits is left out, and a smaller one behind it can still come.
  assert.deepEqual(closest([100, 200, 300], none, { sizes, room: 156 }), { wanted: [0, 2], leave: [] });
  assert.deepEqual(closest([200, 100, 300], none, { sizes, room: 156 }).wanted, [1]);
  // With room for all, or without sizes, nothing changes.
  assert.deepEqual(closest([100, 200, 300], none, { sizes, room: 254 }).wanted, [0, 1, 2]);
  assert.deepEqual(closest([100, 200, 300], none).wanted, [0, 1, 2]);
  // Memory never lets in more than three.
  assert.equal(closest([1, 2, 3, 4], Array(4).fill(false), { sizes: [1, 1, 1, 1], room: 250 }).wanted.length, 3);
});

test("a neighbor that is too large comes once the view is almost there", () => {
  assert.deepEqual(closest([100, 200], [false, false], { sizes: [90, 10], room: 40 }).wanted, [0]);
  assert.deepEqual(closest([100, 600], [false, true], { sizes: [90, 10], room: 40 }), { wanted: [0], leave: [1] });
  // From farther away it stays out, and a smaller one behind it can come.
  assert.deepEqual(closest([301, null], [false, false], { sizes: [90, 10], room: 40 }).wanted, []);
  assert.deepEqual(closest([301, 600], [false, false], { sizes: [90, 10], room: 40 }).wanted, [1]);
  // One that is here stays a little longer, so it never comes and goes at the same spot, and leaves after that.
  assert.deepEqual(closest([700], [true], { sizes: [90], room: 40 }), { wanted: [0], leave: [] });
  assert.deepEqual(closest([701], [true], { sizes: [90], room: 40 }), { wanted: [], leave: [0] });
  // One that fits comes from any distance.
  assert.deepEqual(closest([2000], [false], { sizes: [40], room: 40 }).wanted, [0]);
  // Where the view is in a neighbor, that one comes, even if the one that is here is close.
  assert.deepEqual(closest([-1, 0], [false, true], { sizes: [90, 10], room: 40 }), { wanted: [0], leave: [1] });
});

test("a neighbor out of view leaves only when its memory is needed", () => {
  const sizes = [94, 104, 40];
  assert.deepEqual(closest([null, 100, null], [true, false, false], { sizes, room: 156 }), { wanted: [1], leave: [0] });
  assert.deepEqual(closest([null, 100, null], [true, false, false], { sizes, room: 200 }), { wanted: [1], leave: [] });
  // The farthest goes first, and no more go than needed.
  assert.deepEqual(closest([null, 100, null], [true, false, true], { sizes: [60, 60, 60], room: 120 }), { wanted: [1], leave: [0] });
});

test("two neighbors that don't fit together never take turns at the border", () => {
  const sizes = [94, 104], room = 156;
  // Whichever is here stays while both are about as close.
  for (const away of [[0, 0], [300, 0], [0, 300], [390, 0]]) {
    assert.deepEqual(closest(away, [true, false], { sizes, room }), { wanted: [0], leave: [] });
  }
  assert.deepEqual(closest([500, 0], [true, false], { sizes, room }), { wanted: [1], leave: [0] });
  assert.deepEqual(closest([300, 0], [false, true], { sizes, room }), { wanted: [1], leave: [] });
});

test("the size of a map counts its ground too, and uses the limit every place has", async () => {
  const { MOST: LIMIT, sizeOf, weightOf } = await import("../src/weight.mjs"), { lookOf } = await import("../src/engine/styles.ts"), { withLook } = await import("../src/look.mjs");
  // Someone who walked in San Francisco added 21 MB on a computer.
  assert.ok(ROOM * 1e6 + 25e6 <= LIMIT);
  const folder = new URL("../../../places/us/camden/", import.meta.url), read = async (f) => JSON.parse(await (await import("node:fs/promises")).readFile(new URL(f, folder), "utf8"));
  const place = withLook((await import("node:url")).fileURLToPath(folder), await read("place.json")), { center } = place, scene = await read("scene.json"), look = lookOf(place);
  const all = await sizeOf(scene, center, look), standing = weightOf(scene, center, look) / 1e6;
  assert.ok(all > standing && all < standing + 30, `${all} MB with the ground, ${standing} without`);
  assert.ok((await sizeOf(scene, center, look, false, undefined, undefined, [await read("rails.json"), null])) > all, "tracks and trains count too");
  assert.equal("innerWidth" in globalThis, false, "leaves nothing behind");
});

test("two neighbors at almost the same distance don't take turns", () => {
  assert.deepEqual(closest([500, 100, 100, 400], [true, true, true, false]), { wanted: [1, 2, 0], leave: [] });
});

test("the check says when more maps are close to a spot than are drawn", async () => {
  const { crowd, DRAWN } = await import("../../../site/scripts/check-neighbors.mjs"), { MOST } = await import("../src/engine/beside.ts");
  assert.equal(DRAWN, MOST);
  const home = { center: [0, 0], reach: 3000 }, by = (id, x, y) => ({ id, center: [y / 111320, x / 111320], reach: 3000 });
  assert.deepEqual(crowd(home, [by("east", 5000, 0)]).near, ["east"]);
  // Far apart on two sides of a wide map, they are never close to the same spot.
  assert.equal(crowd({ center: [0, 0], reach: 9000 }, [by("east", 11000, 0), by("west", -11000, 0)]).near.length, 1);
  assert.equal(crowd(home, [by("n", 0, 5000), by("e", 5000, 0), by("ne", 5000, 5000), by("s", 0, -5000), by("w", -5000, 0)]).near.length, 5);
});

test("a border can cut scenery but never the traveler or a ride", async () => {
  const { Scene, Group, Mesh } = await import("three");
  const { besides, addTraveler } = await import("../src/engine/beside.ts");
  const layer = besides({ place: { ...west, beside: [east] } });
  const scene = new Scene(), car = new Group(), body = new Mesh(), road = new Mesh(), exhaust = new Mesh();
  const original = body.material.onBeforeCompile;
  car.add(body);
  scene.add(road);
  addTraveler(scene, car, exhaust);
  layer.teach(scene);
  assert.notEqual(road.material.onBeforeCompile, original);
  assert.equal(body.material.onBeforeCompile, original);
  assert.equal(exhaust.material.onBeforeCompile, original);
  assert.equal(car.parent, scene);
  layer.dispose();
});

test("roaming draws the same border samples and camera position from both maps", async () => {
  const { maskGrid, neighborX } = await import("../src/engine/beside.ts");
  const point = [43.01, -10.015], maps = [[43, -10], [43.02, -10.05]];
  const wide = (lat) => 111320 * Math.cos(lat * Math.PI / 180);
  const grids = maps.map(([lat, lon], i) => {
    const x = (point[1] - lon) * wide(lat), z = (lat - point[0]) * 111320;
    const [otherLat, otherLon] = maps[1 - i];
    const offset = (otherLon - lon) * wide(lat);
    const target = neighborX(x, offset, lat, otherLat);
    assert.ok(Math.abs(target - (point[1] - otherLon) * wide(otherLat)) < 1e-8);
    const { x0, z0, dx, dz, cols, rows } = maskGrid([lat, lon], [{ x: offset, z: 0, reach: i ? 5500 : 6400 }]);
    assert.ok(cols * rows <= 512 * 512);
    return [(x - x0) / dx, (z - z0) / dz];
  });
  for (const i of [0, 1]) {
    const offset = grids[0][i] - grids[1][i];
    assert.ok(Math.abs(offset - Math.round(offset)) < 1e-8);
  }
});

test("where a neighbor's map ends, people stand on their own ground, which they see there", async () => {
  const { blendAt, maskGrid } = await import("../src/engine/beside.ts");
  // The neighbor covers the south. Its map ends 500 m north of the middle of this one, with no border there.
  const here = { id: "here", center: [37.87, -122.27], reach: 4300 }, south = { id: "south", center: [37.80, -122.27], reach: 4000, border: [[[37.7, -122.4], [37.7, -122.1], [37.95, -122.1], [37.95, -122.4]]] };
  const z = (here.center[0] - south.center[0]) * 111320, wide = 111320 * Math.cos(here.center[0] * Math.PI / 180), grid = maskGrid(here.center, [{ x: 0, z, reach: south.reach }]);
  const owner = (square) => drawerOf([here, south], [here.center[0] - (grid.z0 + (Math.floor(square / grid.cols) + 0.5) * grid.dz) / 111320, here.center[1] + (grid.x0 + (square % grid.cols + 0.5) * grid.dx) / wide]);
  const share = (x, at) => blendAt(grid, x, at).reduce((sum, [square, part]) => sum + (owner(square) ? part : 0), 0), end = z - south.reach;
  assert.equal(share(0, end + 100), 1);
  for (const past of [100, 400, 3000]) assert.equal(share(0, end - past), 0, `${past} m past its end`);
  // The outermost squares are this map's own, so the picture is the same just inside and just outside of the mask.
  for (let i = 0; i < grid.cols; i++) for (const j of [0, grid.rows - 1]) assert.equal(owner(j * grid.cols + i), 0);
  for (let j = 0; j < grid.rows; j++) for (const i of [0, grid.cols - 1]) assert.equal(owner(j * grid.cols + i), 0);
});

test("very large overlaps stay within the texture budget, and invalid bounds cannot loop", async () => {
  const { maskGrid } = await import("../src/engine/beside.ts");
  const boxes = [{ x: 0, z: 0, reach: 90000 }];
  const grid = maskGrid([-36.4, 174], boxes);
  assert.ok(grid.cols * grid.rows <= 512 * 512);
  assert.ok(grid.x0 <= -90000 && grid.x0 + grid.cols * grid.dx >= 90000);
  assert.throws(() => maskGrid([0, 0], [{ x: 0, z: 0, reach: -1 }]), /bounds/);
});

test("a neighbor that fits only in part comes with its nearest squares", () => {
  const none = [false, false], sizes = [174, 59];
  // Without `least` the large one stays out, as a map that can't be divided would.
  assert.deepEqual(closest([900, 1200], none, { sizes, room: 137 }).wanted, [1]);
  assert.deepEqual(closest([900, 1200], none, { sizes, room: 137, least: 0.5 }).wanted, [0]);
  // Too little room for half of it.
  assert.deepEqual(closest([900, 1200], none, { sizes, room: 80, least: 0.5 }).wanted, [1]);
  // Each leaves room for the other, so both come. Where all fit whole, nobody gives anything up.
  const shares = sharesOf(sizes, 137);
  assert.ok(Math.abs(shares[0] - 91.33) < 0.01 && shares[1] === 59);
  assert.deepEqual(closest([900, 1200], none, { sizes: shares, room: 137, least: 0.5 }).wanted, [0, 1]);
  assert.deepEqual(sharesOf(sizes, 240), sizes);
  assert.deepEqual(sharesOf([174], 137), [137]);
  // San Francisco beside Daly City and Ocean Beach: a small neighbor costs the large one only what it needs.
  const three = sharesOf([176, 22], 137);
  assert.deepEqual(three, [115, 22]);
  assert.deepEqual(closest([900, 1200], none, { sizes: three, room: 137, least: 0.5 }).wanted, [0, 1]);
  assert.deepEqual(closest([1200, 900], none, { sizes: three, room: 137, least: 0.5 }).wanted, [1, 0]);
});

test("the squares that fit are the nearest ones, after the ground and the streets", () => {
  const all = [[300, 10], [100, 20], [200, 30], [400, 5]].map(([far, mb]) => ({ key: `${far}`, box: [0, 0, 0, 0], high: 0, mb, far })), far = (s) => s.far;
  const keys = (list) => list.map((s) => s.key);
  // The ground takes 15 of the 80 megabytes.
  const some = fitting(all, all, 80, 66, far);
  assert.deepEqual([keys(some.now), keys(some.later), some.used], [["100", "200"], ["300", "400"], 65]);
  // Squares that another map draws are never loaded, and take nothing.
  const own = fitting(all, all.slice(0, 2), 80, 80, far);
  assert.deepEqual([keys(own.now), keys(own.later), own.used], [["100", "300"], [], 45]);
  assert.equal(fitting(all, all, 80, Infinity, far).later.length, 0);
  // A map without these numbers comes whole.
  assert.equal(fitting(all.map(({ mb, ...s }) => s), all.map(({ mb, ...s }) => s), 0, 50, far).now.length, 4);
});

test("the blocks of a large neighbor change as someone moves along it, and never take more than their room", () => {
  // A row of twenty squares 400 m apart, 8 MB each, with 10 MB of ground.
  const all = Array.from({ length: 20 }, (_, i) => ({ key: `${i}`, box: [i * 800, 0, i * 800 + 800, 800], high: 9, mb: 8 })), far = (x) => ({ box }) => Math.abs((box[0] + box[2]) / 4 - x);
  let here = [], changes = 0;
  const move = (x) => { const { add, drop, used } = refit(all, all, here, 170, 60, far(x)); here = [...here.filter((s) => !drop.includes(s)), ...add]; changes += add.length + drop.length; assert.ok(used <= 60); assert.equal(used, 10 + here.length * 8); };
  move(0);
  assert.deepEqual(here.map((s) => +s.key), [0, 1, 2, 3, 4, 5]);
  for (let x = 0; x <= 8000; x += 150) { move(x); const at = all.find(({ box }) => box[0] / 2 <= x && box[2] / 2 > x); assert.ok(!at || here.includes(at), `the block at ${x} m is there`); }
  // Turning back and forth changes nothing.
  move(4000); changes = 0;
  for (const x of [4100, 3950, 4150, 4000]) move(x);
  assert.equal(changes, 0);
  // Where everything fits, everything is there.
  assert.equal(refit(all, all, [], 170, 170, far(0)).add.length, 20);
  // Tenths of a megabyte don't add up exactly, and the last square must not stay out for that.
  for (let n = 1; n < 60; n++) { const some = all.map((s, i) => ({ ...s, mb: ((i * 7 + n) % 23) / 10 })); assert.equal(refit(some, some, [], 66, 66, far(0)).add.length, 20); }
});

test("a tree on the border is left out or drawn whole, while the ground is cut along the line", async () => {
  const { leaveOut } = await import("../src/engine/beside.ts"), { treeVertex, treeFragment, treeShadowVertex } = await import("../src/engine/shaders.ts");
  for (const vertexShader of [treeVertex, `${treeVertex.split("void main()")[0]}${treeShadowVertex}`]) {
    const tree = { vertexShader, fragmentShader: treeFragment };
    leaveOut(tree);
    // The fragments know nothing about the border, so no tree can be cut.
    assert.equal(tree.fragmentShader, treeFragment);
    assert.match(tree.vertexShader, /if \(elsewhere\(aTree\.xy\)\)/);
    assert.equal(tree.vertexShader.match(/void\s+main\s*\(/g).length, 1);
  }
  const ground = { vertexShader: "void main() {}", fragmentShader: "void main() { gl_FragColor = vec4(1.0); }" };
  leaveOut(ground);
  assert.equal(ground.vertexShader, "void main() {}");
  assert.match(ground.fragmentShader, /void main\(\) \{ cutOut\(\);/);
});

test("people near a border stand on the ground they see, whichever map they are on", () => {
  // Across the border the other map's ground lies 2 m higher, and further on 2 m lower.
  for (const rise of [2, -2]) for (let share = 0; share <= 1; share += 0.01) {
    const here = standing(10, [[share, () => 10 + rise]]), there = standing(10 + rise, [[1 - share, () => 10]]);
    // The same from both maps, so nobody jumps when one hands over to the other.
    if (Math.abs(share - 0.47) > 0.006 && Math.abs(share - 0.53) > 0.006) assert.equal(here, there, `${share}`);
    if (share < 0.32) assert.equal(here, 10);
    else if (share > 0.48 && share < 0.52) assert.equal(here, Math.max(10, 10 + rise));
    else if (share > 0.54) assert.equal(here, 10 + rise);
  }
  // Where three maps meet and none has half of a spot, this one's ground is there.
  assert.equal(standing(10, [[0.3, () => 20], [0.3, () => 30]]), 10);
});

test("where two grounds don't meet, only the lower one goes on, so there is no hole and no street is buried", () => {
  const flat = () => 10, bank = (x) => (x > 100 ? 13 : 10);
  assert.equal(apart(flat, () => 10.2, 100, 0, [0, 40]), 0);
  assert.equal(apart(flat, bank, 60, 0, [0, 40]), 0);
  // Only one end of the side lies under the bank, or only the strip beyond it.
  assert.equal(apart(flat, bank, 90, 0, [40, 0]), -3);
  assert.equal(apart(bank, flat, 96, 0, [0, 40]), 3);
  // This map is lower. It goes on under the neighbor's bank, and people stand on the bank.
  assert.equal(standing(10, [[0.6, () => 13]], 1), 13);
  // The bank ends at the line, so on this side people stand on this map's street, which they see.
  assert.equal(standing(10, [[0.4, () => 13]], 1), 10);
  // The same from the other map, where the neighbor is the lower one.
  assert.equal(standing(13, [[0.4, () => 10]], -1), 13);
  assert.equal(standing(13, [[0.6, () => 10]], -1), 10);
  // Neither leaves a gap, at any spot.
  for (let share = 0; share <= 1; share += 0.01) for (const wide of [-1, 0, 1]) assert.ok(Number.isFinite(standing(NaN, [[share, () => 5]], wide)) || share <= 0.6751);
});
