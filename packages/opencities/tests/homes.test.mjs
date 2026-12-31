import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { solidsOf } from "../src/engine/pick.ts";
import { worldOf } from "../src/engine/explore/collide.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { homesOf, sharesAt, stripOf, takesHome } from "../src/engine/explore/homes.ts";
import { sidewalkWidth } from "../src/engine/explore/sidewalk-width.ts";
import { yardOf } from "../src/engine/explore/fences.ts";
import { postsOf } from "../src/engine/explore/posts.ts";
import { streetsOf } from "../src/engine/explore/streets.ts";
import { STYLES } from "../src/engine/styles.ts";
import { checkStyle } from "../src/look.mjs";

const palette = {"walls": ["#eee8da", "#e3d6bc", "#d9c3a0", "#f3efe6", "#cf9f7c", "#d6b36f", "#c4917f", "#d8c9b6", "#dcb6a4", "#b9c7c8", "#c9b8a4"], "roofs": ["#c9c4b8", "#b4aea2", "#dcd8ce", "#ebe8e0"], "ground": "#a8a196", "road": "#68676a", "green": "#5f8145", "wild": "#6b7f4a", "glass": 0.25};
/** A city of small houses, with a smaller town on the same map. */
const dressed = { about: "A test", ...palette, front: {"bay": 3.4, "inset": 0.3, "sill": 0.32, "frame": 0.1, "brick": 2.6}, "homes": {"bars": 0.8, "gates": 0.55, "porches": 0.2, "coping": ["#a9583f", "#f1ece1", "#c9b28c", "#8c8f8d"], "iron": ["#f0efea", "#2f3234", "#5b4032", "#2f3234"], "doors": ["#e9e7e0", "#4a3428", "#33373a", "#7a2f27", "#8b8f90"], "town": {"at": [10.05, 20.05], "reach": 1300, "bars": 0.75, "gates": 0.3, "porches": 0.6}}, "street": {"curb": "#d9a62e", "median": "#64834a", "twinLamps": true, "awnings": ["#e2b32c", "#2b66a8", "#b8322b", "#e07a2c", "#2f7f56", "#f1ede4", "#9c2f5f"]} };
const all = { bars: 1, gates: 1, porches: 1 }, none = { bars: 0, gates: 0, porches: 0 };
const styled = (shares) => ({ ...dressed, homes: { ...dressed.homes, town: undefined, ...shares } });
const ground = () => 0, road = roadsOf([[6, -200, -40, 200, -40]]);
/** Houses without a map id, as small ones from open outlines are. Coordinates are in half meters. */
function houses(rings, height = 4) {
  const rows = rings.map((ring) => [0, height * 2, ...ring]);
  return solidsOf({ buildings: rows, joinedFrom: 0 }, ground, true, { flat: rows.map((r, i) => [i + 1, ...r]), ordinary: () => true, houses: true });
}
const one = [0, 0, 24, 0, 24, 20, 0, 20];
function walk(walls, look, small = false, shops = null, roads = road) {
  const scene = new THREE.Scene(), homes = homesOf(scene, worldOf(walls, ground, []), roads, look, {}, small, null);
  for (let i = 0; i < 40; i++) homes?.follow(6, 14, walls, shops);
  const [boxes] = scene.children;
  return { scene, homes, boxes };
}
const bounds = (mesh) => Array.from({ length: mesh.count }, (_, i) => { const m = new THREE.Matrix4(); mesh.getMatrixAt(i, m); return new THREE.Box3(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5)).applyMatrix4(m); });

test("a place without homes gets nothing at all", () => {
  const { scene, homes } = walk(houses([one]), STYLES.city);
  assert.equal(homes, null);
  assert.equal(scene.children.length, 0);
});

test("a place without homes keeps no rows of its joined houses", () => {
  const rows = [[0, 8, ...one]], street = { flat: [[1, ...rows[0]]], ordinary: () => true };
  const [wall] = solidsOf({ buildings: rows, joinedFrom: 0 }, ground, true, street);
  assert.ok(!("house" in wall));
});

test("a place can have painted strips behind its signs without dressing its houses", () => {
  const walls = houses([[0, 0, 40, 0, 40, 20, 0, 20], [60, 0, 84, 0, 84, 20, 60, 20]], 6), sign = { shop: { id: "n1" }, wall: walls[0], x: 10, y: 4.1, z: 0, nx: 0, nz: 1, wide: 4 };
  const { boxes } = walk(walls, { ...dressed, homes: undefined }, false, { revision: () => 1, up: () => [sign] });
  assert.equal(boxes.count, 1);
});

test("only small ordinary houses are dressed, and joined blocks may be larger", () => {
  assert.equal(takesHome(houses([one])[0]), true);
  assert.equal(takesHome(houses([one], 12)[0]), false);
  assert.equal(takesHome(houses([[0, 0, 80, 0, 80, 60, 0, 60]])[0]), true);
  assert.equal(takesHome(houses([[0, 0, 200, 0, 200, 200, 0, 200]])[0]), false);
  const [named] = solidsOf({ buildings: [["w1", 8, ...one]] }, ground, true, { flat: [[1, "w1", 8, ...one]], ordinary: () => false });
  assert.equal(takesHome(named), false);
});

test("a house is the same each time, and its things follow the shares", () => {
  const full = walk(houses([one]), styled(all)), again = walk(houses([one]), styled(all)), bare = walk(houses([one]), styled(none));
  assert.deepEqual([...full.boxes.instanceMatrix.array], [...again.boxes.instanceMatrix.array]);
  assert.ok(bare.boxes.count > 0 && full.boxes.count > bare.boxes.count);
});

test("a porch stays off the sidewalk, and without room there is none", () => {
  // The street's edge is 17 m from this wall, and the drawn sidewalk ends 4 m from the edge.
  const far = bounds(walk(houses([one]), styled(all)).boxes);
  assert.ok(far.some((b) => b.max.z > 1.5));
  assert.ok(far.every((b) => b.max.z < 13));
  const close = roadsOf([[6, -200, -14, 200, -14]]);
  assert.ok(bounds(walk(houses([one]), styled(all), false, null, close).boxes).every((b) => b.max.z < 0.4));
});

test("on a slope, doors and gates stand on the street before them and keep their height", () => {
  // The street climbs along the front, so its far end is 2.4 m above the lowest corner of the house.
  const slope = (x) => 0.2 * x, rows = [[0, 12, ...one]], walls = solidsOf({ buildings: rows, joinedFrom: 0 }, slope, true, { flat: [[1, ...rows[0]]], ordinary: () => true, houses: true });
  const scene = new THREE.Scene(), homes = homesOf(scene, worldOf(walls, slope, []), road, styled({ ...none, gates: 1 }), {}, false, null);
  for (let i = 0; i < 40; i++) homes.follow(6, 14, walls);
  // The coping and the painted foot reach along the whole wall, and the iron is thinner.
  const openings = bounds(scene.children[0]).filter((b) => b.max.z > 0 && b.max.x - b.min.x > 0.8 && b.max.x - b.min.x < 6 && b.max.y - b.min.y > 0.5);
  assert.ok(openings.length > 1);
  for (const b of openings) assert.ok(b.max.y - slope((b.min.x + b.max.x) / 2) > 1.85, `ends ${b.max.y - slope((b.min.x + b.max.x) / 2)} m above the street`);
});

test("nothing is put on the wall between two houses", () => {
  const row = houses([one, [24, 0, 48, 0, 48, 20, 24, 20]]);
  // The shared wall runs at x = 12, from the front at z = 0 to the back at z = -10.
  assert.ok(bounds(walk(row, styled(all)).boxes).every((b) => !(b.min.x < 12.3 && b.max.x > 11.7 && b.max.z < -1 && b.max.y < 3.6 && b.max.x - b.min.x < 0.5)));
});

test("a building with a shop sign keeps its wall free, and gets the painted strip", () => {
  const walls = houses([[0, 0, 40, 0, 40, 20, 0, 20]], 6), sign = { shop: { id: "n1" }, wall: walls[0], x: 10, y: 4.1, z: 0, nx: 0, nz: 1, wide: 4 };
  const { boxes } = walk(walls, styled(all), false, { revision: () => 1, up: () => [sign] });
  assert.equal(boxes.count, 1);
  const [strip] = bounds(boxes);
  assert.ok(strip.min.x > 0 && strip.max.x < 20 && strip.max.x - strip.min.x > 4);
  assert.ok(strip.max.z < 0.14, "the strip stays behind the sign");
});

test("two signs on one wall share it without overlapping, and a strip ends with its wall", () => {
  const [wall] = houses([[0, 0, 40, 0, 40, 20, 0, 20]], 6), at = (x) => ({ wall, x, y: 4, z: 0, nx: 0, nz: 1, wide: 3 });
  const a = at(4), b = at(8), [, right] = stripOf(a, [a, b]), [left] = stripOf(b, [a, b]);
  assert.ok(4 + right <= 8 + left + 1e-9);
  const [from] = stripOf(at(2), []);
  assert.ok(2 + from >= -1e-9);
});

test("the batch never overflows on a phone", () => {
  const rings = Array.from({ length: 60 }, (_, i) => one.map((v, k) => (k % 2 ? v : v + (i - 30) * 26)));
  const { boxes } = walk(houses(rings), styled(all), true);
  assert.ok(boxes.count > 500 && boxes.count <= boxes.instanceMatrix.count);
});

test("a town on the same map has its own shares", () => {
  const homes = { ...dressed.homes };
  assert.equal(sharesAt(homes, [0, 0], 100, 100), homes.town);
  assert.equal(sharesAt(homes, [0, 0], homes.town.reach + 1, 0), homes);
  assert.equal(sharesAt(homes, null, 0, 0), homes);
});

const divided = [[9, -400, 0, 400, 0], [9, -400, 40, 400, 40]];
test("a median gets one twin lamp for both roadways, only where the style asks", () => {
  const roads = roadsOf(divided), world = worldOf([], ground, []);
  // The curbs that face each other are 4.5 m from each middle line, so the strip is 11 m wide.
  const spots = [[0, 8, -4.5, 9], [0, 8, -15.5, 9], [20, 8, 4.5, 9]], counts = (twins) => {
    const scene = new THREE.Scene(), out = [], posts = postsOf(scene, roads, world, {}, spots, (o) => out.push(o), false, () => {}, false, undefined, twins);
    posts.follow(0, 0, 0);
    return { counts: scene.children.map((m) => m.count), out: out.at(-1) };
  };
  assert.deepEqual(counts(false).counts, [3, 0, 0]);
  const both = counts(true);
  assert.deepEqual([both.counts[0], both.counts[3]], [1, 1]);
  assert.equal(both.out.size, 1);
});

test("only the strip between two roadways is marked as a median, and other places keep the shared program", () => {
  const draw = (style) => { const scene = new THREE.Scene(); streetsOf(scene, divided, [], ground, { defines: {}, uniforms: {} }, false, [], undefined, false, undefined, undefined, undefined, undefined, false, style).follow(0, -10, []); return scene.children[0]; };
  const plain = draw(undefined), own = draw({ curb: "#d9a62e", median: "#64834a" });
  assert.equal(plain.material.defines.LOCAL_STREET, undefined);
  assert.equal(own.material.defines.LOCAL_STREET, 1);
  const marks = (m) => { const p = m.geometry.getAttribute("position"), r = m.geometry.getAttribute("aRoad"), out = []; for (let i = 0; i < p.count; i++) if (r.getZ(i) / 128 < -1.5) out.push(p.getZ(i) * m.scale.z + m.position.z); return out; };
  assert.equal(marks(plain).length, 0);
  const z = marks(own);
  assert.ok(z.length > 0 && z.every((v) => v < 0.1 && v > -20.1));
});

test("a junction isn't mistaken for a median, however wide its streets are", () => {
  // A side street of 14 m ends on a main street of 14 m, with no second roadway beside either.
  const tee = [[14, -200, 0, 0, 0, 200, 0], [14, 0, 0, 0, 200]], scene = new THREE.Scene();
  streetsOf(scene, tee, [], ground, { defines: {}, uniforms: {} }, false, [], undefined, false, undefined, undefined, undefined, undefined, false, { curb: "#d9a62e", median: "#64834a" }).follow(0, 0, []);
  const mark = scene.children[0].geometry.getAttribute("aRoad"), values = Array.from({ length: mark.count }, (_, i) => mark.getZ(i) / 128);
  // The shader starts to paint grass below -1.1.
  assert.ok(values.length > 0 && Math.min(...values) >= -1.01, `lowest is ${Math.min(...values)}`);
  assert.ok(values.some((v) => v < 0), "the junction itself is part of the strip");
});

test("a porch leaves the whole sidewalk free on a small and on a main street", () => {
  for (const width of [6, 14]) for (let gap = 5; gap <= 13; gap += 0.5) {
    // The wall stands at z = 0, and the street's edge is `gap` meters in front of it.
    const y = -2 * (gap + width / 2), roads = roadsOf([[width, -200, y, 200, y]]);
    const out = Math.max(...bounds(walk(houses([one]), styled(all), false, null, roads).boxes).map((b) => b.max.z));
    assert.ok(out < 0.4 || out <= gap - sidewalkWidth(width), `${out} m out, with the street ${gap} m away`);
  }
});

test("a porch at a corner leaves the wider sidewalk of the side street free too", () => {
  // The front street is 7 m away and small. The side street is 14 m wide, 6.6 m from the house, and its sidewalk is 7 m.
  // Each house number has a porch of its own size and place, so many are tried.
  const corner = roadsOf([[6, -200, -20, 200, -20], [14, 51.2, -200, 51.2, 200]]), alone = roadsOf([[6, -200, -20, 200, -20]]);
  const reach = (n, roads) => { const row = [0, 8, ...one], walls = solidsOf({ buildings: [row], joinedFrom: 0 }, ground, true, { flat: [[n, ...row]], ordinary: () => true, houses: true }); return Math.max(...bounds(walk(walls, styled(all), false, null, roads).boxes).filter((b) => b.max.z > 1).map((b) => b.max.x)); };
  const numbers = Array.from({ length: 40 }, (_, i) => i + 1);
  assert.ok(numbers.every((n) => reach(n, corner) <= 25.6 - 7 - sidewalkWidth(14)));
  assert.ok(numbers.some((n) => reach(n, alone) > 25.6 - 7 - sidewalkWidth(14)), "without the side street there is room");
});

test("no porch stands where the map has a fence through it", () => {
  const porch = (recorded) => { const scene = new THREE.Scene(), walls = houses([one]), homes = homesOf(scene, worldOf(walls, ground, []), road, styled({ ...none, porches: 1 }), {}, false, null, recorded); for (let i = 0; i < 40; i++) homes.follow(6, 14, walls); return bounds(scene.children[0]).some((b) => b.max.z > 1); };
  const fence = (...line) => yardOf([{ lines: [line], wide: 0.2, box: [-60, -60, 60, 60] }]);
  assert.ok(porch() && porch(fence([-2, 4], [14, 4])) && porch(fence([-40, -40], [40, -40], [40, 40])));
  assert.ok(!porch(fence([-2, 1], [14, 1])), "one along the front");
  assert.ok(!porch(fence([6, 0], [6, 9])), "one that starts at the wall");
});

test("the checks name what is wrong with homes and streets", () => {
  assert.deepEqual(checkStyle({ ...dressed }), []);
  assert.match(checkStyle({ ...dressed, homes: { ...dressed.homes, bars: 2 } }).join(), /homes: "bars" must be a number from 0 to 1/);
  assert.match(checkStyle({ ...dressed, homes: { ...dressed.homes, town: { ...dressed.homes.town, at: [200, 0] } } }).join(), /homes, town: "at"/);
  assert.match(checkStyle({ ...dressed, homes: 1 }).join(), /"homes" must be an object/);
  assert.match(checkStyle({ ...dressed, street: { curb: "yellow", lamps: 1 } }).join(), /street: "curb" must be a color.*street: has "lamps"/);
});
