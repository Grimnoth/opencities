import { ontoDock } from "../src/engine/explore/collide.ts";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { Box3, Vector3 } from "three";
import { addPiers, piersFrom, ringsOf } from "../src/builder/piers.mjs";
import { buildScene } from "../src/builder/scene.mjs";
import { checkPiers } from "../src/check.mjs";
import { unpack } from "../src/engine/pier-kinds.mjs";
import { buildPiers, layPiers, pierFooting } from "../src/engine/piers.ts";

const place = { center: [21.28, -157.84], reach: 1000 }, KX = 111320 * Math.cos((21.28 * Math.PI) / 180);
const at = ([east, north]) => ({ lat: 21.28 + north / 111320, lon: -157.84 + east / KX });
const way = (id, tags, points) => ({ type: "way", id, tags, geometry: points.map(at) });
const pier = (id, points, tags = {}) => way(id, { man_made: "pier", ...tags }, points);
const box = (w, h) => [[0, 0], [w, 0], [w, h], [0, h], [0, 0]];
const kinds = (list) => piersFrom(list, place).piers.map((p) => [p[0], p[1], ...p.slice(3)]);

test("a pier drawn as one line is kept, with its width when the map has one", () => {
  assert.deepEqual(kinds([pier(1, [[0, 0], [40, 0]]), pier(2, [[0, 0], [40, 0]], { floating: "yes", width: "2.5" })]), [["w1", "pier"], ["w2", "float", 2.5]]);
});
test("a narrow outline gets a deck, and a broad one stays part of the ground", () => {
  assert.deepEqual(kinds([pier(1, box(60, 3)), pier(2, box(60, 3), { floating: "yes" }), pier(3, box(100, 40))]), [["w1", "deck"], ["w2", "raft"]]);
  // The outline of a dock around open water, which the map says is a line.
  assert.deepEqual(kinds([pier(4, box(30, 30), { area: "no" })]), [["w4", "pier"]]);
});
test("streets, tunnels, specks, models and what lies past the edge are left out", () => {
  assert.deepEqual(kinds([pier(1, [[0, 0], [40, 0]], { highway: "residential" }), pier(2, [[0, 0], [40, 0]], { tunnel: "yes" }), pier(3, [[0, 0], [1, 0]]), pier(4, [[3000, 0], [3040, 0]])]), []);
  assert.deepEqual(kinds([pier(1, [[0, 0], [40, 0]], { highway: "footway" }), pier(2, [[0, 0], [40, 0]], { highway: "pedestrian" })]).length, 2);
  assert.equal(piersFrom([pier(1, [[0, 0], [40, 0]])], place, new Set(["w1"])).piers.length, 0);
});
test("a marina's outline comes from one line or from several that meet", () => {
  const [a, b, c, d] = box(200, 100).map(at), e = { type: "relation", id: 9, tags: { leisure: "marina" }, members: [{ type: "way", role: "outer", geometry: [a, b, c] }, { type: "way", role: "outer", geometry: [a, d, c] }, { type: "way", role: "inner", geometry: [a, b, a] }] };
  assert.equal(ringsOf(e)[0].length, 4);
  const { marinas } = piersFrom([e, way(2, { leisure: "marina" }, box(50, 50))], place);
  assert.deepEqual(marinas.map(([id, l]) => [id, unpack(l).length]), [["r9", 4], ["w2", 4]]);
  assert.equal(ringsOf({ ...e, members: e.members.slice(0, 1) }).length, 0);
});
test("the ground keeps broad piers, also one that is a relation, and a street on a pier", () => {
  const scene = (ground) => buildScene({ ...place, map: { buildings: [], parts: [], roads: [], ground } }).scene, [a, b, c, d] = box(100, 40).map(at);
  assert.equal(scene([pier(1, box(100, 40))]).piers.length, 1);
  assert.equal(scene([{ type: "relation", id: 9, tags: { man_made: "pier" }, members: [{ type: "way", role: "outer", geometry: [a, b, c] }, { type: "way", role: "outer", geometry: [c, d, a] }] }]).piers.length, 1);
  // One around open water would cover it, so it is left out.
  assert.equal(scene([{ type: "relation", id: 9, tags: { man_made: "pier" }, members: [{ type: "way", role: "outer", geometry: [a, b, c, d, a] }, { type: "way", role: "inner", geometry: [[9, 9], [80, 9], [80, 30], [9, 9]].map(at) }] }]).piers.length, 0);
  const street = scene([pier(1, [[0, 0], [90, 0]], { highway: "residential" })]);
  assert.equal(street.piers.length, 0);
  assert.equal(street.roads.length + (street.decks?.length ?? 0), 1);
});
test("the file passes its own check, and a broken one doesn't", async () => {
  const folder = mkdtempSync(join(tmpdir(), "piers-")), file = join(folder, "piers.json");
  try {
    writeFileSync(join(folder, "place.json"), JSON.stringify({ ...place, name: "Here" }));
    await addPiers(folder, () => {}, { read: () => [pier(1, [[0, 0], [40, 0]]), way(2, { leisure: "marina" }, box(50, 50))] });
    const made = JSON.parse(readFileSync(file, "utf8"));
    assert.deepEqual(checkPiers(made, place), []);
    assert.equal(checkPiers({ ...made, piers: [["w1", "bridge", [1, 2]], ["w1", "pier", [0, 0, 1, 1]], ["w2", "pier", made.piers[0][2], 90]] }, place).length, 4);
    for (const more of [{ note: "Hello" }, { source: "OpenStreetMap contributors and me" }, { license: "ODbL, or not" }, { read: "2026-12-30 by me" }]) assert.equal(checkPiers({ ...made, ...more }, place).length, 1);
    assert.equal(checkPiers({ piers: [] }, place).length, 1);
    await addPiers(folder, () => {}, { read: () => [] });
    assert.equal(existsSync(file), false);
  } finally { rmSync(folder, { recursive: true }); }
});

const file = (list) => piersFrom(list, place), flat = () => 0, about = (a, b, by = 0.06) => assert.ok(Math.abs(a - b) <= by, `${a} is not about ${b}`);
test("a deck lies over the water, and stays above the ground where it comes ashore", () => {
  const shore = (x) => (x < 10 ? (10 - x) * 0.4 : 0), [pierhead, dock] = layPiers(file([pier(1, [[0, 0], [60, 0]]), pier(2, [[60, 0], [60, 20]], { floating: "yes" })]), place.center, shore);
  about(pierhead.points[0].y, 4.12);
  about(pierhead.points.at(-1).y, 1.4);
  assert.ok(pierhead.points.every((p) => p.y > shore(p.x)));
  assert.ok(dock.points.every((p) => p.y === 0.5));
  about(dock.half, 0.7);
});
test("people walk on a deck and not beside it", () => {
  const top = pierFooting(layPiers(file([pier(1, [[0, 0], [60, 0]]), pier(2, [[100, 0], [130, 0], [130, 4], [100, 4], [100, 0]])]), place.center, flat));
  about(top(30, 0), 1.4); about(top(30, 1.3), 1.4); about(top(115, -2), 1.4);
  for (const [x, z] of [[30, 2], [-3, 0], [115, 1], [115, -5], [500, 500]]) assert.equal(top(x, z), -Infinity);
});
test("someone who arrives beside a narrow dock stands on it, and nobody is moved off the shore", () => {
  const dock = pierFooting(layPiers(file([pier(1, [[0, 0], [60, 0]], { floating: "yes" })]), place.center, flat));
  const spot = ontoDock({ x: 30, z: 1.6 }, dock, flat);
  assert.ok(dock(spot.x, spot.z) > 0 && Math.hypot(spot.x - 30, spot.z - 1.6) < 2.5);
  assert.equal(ontoDock({ x: 30, z: 0.2 }, dock, flat), null);
  assert.equal(ontoDock({ x: 30, z: 6 }, dock, flat), null);
  assert.equal(ontoDock({ x: 30, z: 1.6 }, dock, (x, z) => (z > 1 ? 0.45 : 0)), null);
});
test("every pier is drawn, with its deck facing up", async () => {
  const made = await buildPiers(file([pier(1, [[0, 0], [60, 0], [60, 30]]), pier(2, [[60, 30], [60, 50]], { floating: "yes", width: "2.4" }), pier(3, [[100, 0], [130, 0], [130, 4], [100, 4], [100, 0]])]), place.center, flat, { defines: {}, uniforms: {} }, async () => {});
  const box = new Box3().setFromObject(made.group), shown = () => made.group.children.filter((m) => m.visible).length, all = shown();
  about(box.max.y, 2.2); about(box.max.x, 130, 0.2); about(box.min.z, -50, 0.2); assert.ok(box.min.y < -1);
  for (const { geometry: { attributes: { position, normal }, index } } of made.group.children) {
    assert.ok([...position.array].every(Number.isFinite) && Math.max(...index.array) < position.count);
    assert.ok([...Array(normal.count).keys()].some((i) => normal.getY(i) > 0.9));
  }
  made.follow(5000); assert.ok(shown() < all && shown() > 0);
  made.dispose();
});
test("posts are copies of one shape that faces outward and reaches from under the water to the deck", async () => {
  const made = await buildPiers(file([pier(1, [[0, 0], [60, 0]]), pier(2, [[-100, 0], [-160, 0]])]), place.center, flat, { defines: {}, uniforms: {} }, async () => {}), many = made.group.children.filter((m) => m.isInstancedMesh);
  assert.equal(many.length, 2); assert.equal(many[0].geometry, many[1].geometry); assert.ok(many[0].count > 20);
  const box = new Box3().setFromObject(many[0]); about(box.min.y, -2, 0.1); about(box.max.y, 1.2, 0.3);
  const { attributes: { position: p, normal: n }, index } = many[0].geometry, at = (i) => new Vector3().fromBufferAttribute(p, i);
  for (let i = 0; i < index.count; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => at(index.getX(i + k))), out = b.sub(a).cross(c.sub(a)); assert.ok(out.dot(new Vector3().fromBufferAttribute(n, index.getX(i))) > 0); }
  made.dispose();
});

test("docks that touch meet at one height, also where the map's water isn't level", () => {
  const uneven = (x, z) => Math.sin(x / 90) * 0.8 + Math.cos(z / 70) * 0.6;
  const [main, finger] = layPiers(piersFrom([way(1, { man_made: "pier" }, [[0, 0], [160, 0]]), way(2, { man_made: "pier" }, [[80, 0], [80, 14]])], place), place.center, uneven);
  const meets = main.points.reduce((a, p) => Math.hypot(p.x - finger.points[0].x, p.z - finger.points[0].z) < Math.hypot(a.x - finger.points[0].x, a.z - finger.points[0].z) ? p : a);
  assert.ok(Math.abs(meets.y - finger.points[0].y) < 0.1, `${meets.y} and ${finger.points[0].y}`);
});
