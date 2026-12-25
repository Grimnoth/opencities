import assert from "node:assert/strict";
import test from "node:test";
import { flatten } from "../../packages/opencities/src/engine/data.ts";
import { worldOf } from "../../packages/opencities/src/engine/explore/collide.ts";
import { joinRoads } from "../scripts/join-roads.mjs";
import { shareDecks } from "../scripts/shared-decks.mjs";

const origin = [39, -75];
const geo = (x, y) => [origin[0] + y / 111320, origin[1] + x / (111320 * Math.cos(origin[0] * Math.PI / 180))];
const map = (id, low = 0) => ({
  id, center: id === "a" ? geo(-30, 5) : geo(50, 40), reach: 350, scene: { hills: { low }, roads: [], decks: [] },
});
function line(m, width, points, kind = "decks") {
  const flat = flatten(m.center);
  m.scene[kind].push([width, ...points.flatMap(([x, y, h]) =>
    kind === "decks" ? [...flat(geo(x, y)), (h - m.scene.hills.low) * 2] : flat(geo(x, y)))]);
}
function heightAt(m, x, y, height = Infinity) {
  const [east, north] = flatten(m.center)(geo(x, y)), low = m.scene.hills.low;
  return worldOf([], () => 0, m.scene.decks).bridge(east / 2, height - low, -north / 2) + low;
}

test("a clipped, reversed deck uses a common sloped surface in both maps, including off center", () => {
  const a = map("a", 7), b = map("b", -2);
  line(a, 9, [[-150, 0, 20], [-75, 0, 21], [80, 0, 29], [150, 0, 30]]);
  line(b, 9, [[210, 0.6, 32], [50, 0.6, 26], [-55, 0.6, 24], [-115, 0.6, 23]]);
  const original = structuredClone([a.scene.decks[0], b.scene.decks[0]]);
  assert.equal(joinRoads(a, b).decks, 1);
  for (const x of [-70, -40, 0, 40, 72, 108]) for (const y of [-3, 0, 3]) {
    assert.ok(Math.abs(heightAt(a, x, y) - heightAt(b, x, y)) < 0.0001);
  }
  for (const [i, m] of [a, b].entries()) {
    assert.deepEqual(m.scene.decks[0].slice(1, 4), original[i].slice(1, 4));
    assert.deepEqual(m.scene.decks[0].slice(-3), original[i].slice(-3));
  }
});

test("ground roads align through the overlap and junctions keep their original points", () => {
  const a = map("a"), b = map("b");
  for (const [m, y] of [[a, 0], [b, 0.5]]) {
    line(m, 9, [[-90, y], [15, y], [90, y]], "roads");
    line(m, 4, [[15, y], [15, 35]], "roads");
  }
  const before = structuredClone([a.scene.roads, b.scene.roads]);
  assert.equal(joinRoads(a, b).roads, 1);
  for (const [i, m] of [a, b].entries()) {
    const road = m.scene.roads[0], junction = before[i][0].slice(3, 5);
    assert.deepEqual(road.slice(1, 3), before[i][0].slice(1, 3));
    assert.ok(road.some((x, j) => j % 2 === 1 && x === junction[0] && road[j + 1] === junction[1]));
    assert.deepEqual(m.scene.roads[1].slice(1, 3), junction);
  }
  const expected = flatten(b.center)(geo(-35, 0)), road = b.scene.roads[0];
  const next = road.findIndex((x, i) => i % 2 === 1 && x >= expected[0]);
  const t = (expected[0] - road[next - 2]) / (road[next] - road[next - 2]);
  assert.ok(Math.abs(road[next - 1] + t * (road[next + 1] - road[next - 1]) - expected[1]) < 0.01);
});

test("confidently separated decks match independently and ambiguous or unmatched lines stay put", () => {
  const a = map("a"), b = map("b");
  for (const [m, offset] of [[a, 0], [b, 2]]) {
    for (const level of [20, 31]) line(m, 9, [[-80, 0, level + offset], [80, 0, level + offset]]);
    line(m, 9, [[-80, 25, 20 + offset], [80, 25, 20 + offset]]);
    line(m, 1, [[-80, 0, 15 + offset], [80, 0, 15 + offset]]);
  }
  line(a, 9, [[-80, 25, 21], [80, 25, 21]]);
  line(a, 9, [[-80, 65, 20], [80, 65, 20]]);
  const before = structuredClone([a.scene.decks.slice(2), b.scene.decks.slice(2)]);
  assert.equal(joinRoads(a, b).decks, 2);
  assert.deepEqual([a.scene.decks.slice(2), b.scene.decks.slice(2)], before);
  for (const level of [22, 33]) assert.equal(heightAt(a, 0, 0, level), heightAt(b, 0, 0, level));
});

test("an adjustment that needs a steep approach is skipped on both maps", () => {
  const a = map("a"), b = map("b");
  line(a, 9, [[-10, 0, 20], [10, 0, 20]]);
  line(b, 9, [[-10, 0, 23], [10, 0, 23]]);
  const before = structuredClone([a.scene, b.scene]);
  const result = joinRoads(a, b);
  assert.equal(result.decks, 0);
  assert.match(result.warnings.join(" "), /steep/i);
  assert.deepEqual([a.scene, b.scene], before);
});

test("manual spans retain the original profiles for shareDecks", () => {
  const a = map("a"), b = map("b");
  line(a, 9, [[-80, 0, 20], [80, 0, 20]]);
  line(b, 9, [[-80, 0, 22], [80, 0, 22]]);
  const span = { places: ["a", "b"], from: [...geo(-20, 0), 21], to: [...geo(20, 0), 21] };
  const before = structuredClone([a.scene, b.scene]);
  assert.equal(joinRoads(a, b, [span]).decks, 0);
  assert.deepEqual([a.scene, b.scene], before);
  for (const m of [a, b]) {
    assert.ok(shareDecks(m.id, m.scene, flatten(m.center), [span]));
    assert.equal(heightAt(m, 0, 0), 21);
  }
});

test("a third map's coverage is left untouched", () => {
  const a = map("a"), b = map("b");
  a.others = [{ center: geo(0, 0), reach: 30 }];
  line(a, 9, [[-120, 0, 20], [120, 0, 20]]);
  line(b, 9, [[-120, 0, 22], [120, 0, 22]]);
  joinRoads(a, b);
  assert.equal(heightAt(a, 0, 0), 20);
  assert.equal(heightAt(b, 0, 0), 22);
});

test("a joining road keeps its own grade away from the handoff, even where both surveys overlap", () => {
  const a = map("a"), b = map("b");
  a.link = true;
  a.preferred = [geo(-200, -30), geo(-200, 30), geo(200, 30), geo(200, -30)];
  line(a, 9, [[-120, 0, 20], [120, 0, 20]]);
  line(b, 9, [[-120, 0, 22], [120, 0, 22]]);
  const before = structuredClone([a.scene.decks, b.scene.decks]);
  joinRoads(a, b);
  assert.deepEqual([a.scene.decks, b.scene.decks], before);
});

test("summing a reversed road in the opposite order cannot lose its endpoint", () => {
  const a = map("a"), b = map("b");
  a.center = b.center = [0, 0];
  a.scene.roads = [[8, -400, 0, 400, 0]];
  b.scene.roads = [[8, 200, 1, 1, 2, -65, 2, -169, 0]];
  assert.equal(joinRoads(a, b).roads, 1);
  assert.deepEqual(b.scene.roads[0].slice(0, 3), [8, 200, 1]);
  assert.deepEqual(b.scene.roads[0].slice(-2), [-169, 0]);
});

test("a flat map's elevation counts when matching a bridge with a hilly neighbor", () => {
  const a = map("a", 181), b = map("b", 161);
  line(a, 9, [[-150, 0, 191], [150, 0, 191]]);
  line(b, 9, [[-150, 0.5, 192], [150, 0.5, 192]]);
  a.elevation = 181;
  delete a.scene.hills;
  assert.equal(joinRoads(a, b).decks, 1);
});
