import assert from "node:assert/strict";
import { test } from "node:test";
import { footpaths } from "../src/engine/explore/walks.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { advance, residents, withinRings } from "../src/engine/explore/walkers.ts";

const flat = () => 0, open = () => true;

test("both sidewalks stay clear of crossing streets, including motorways without walkers", () => {
  const roads = roadsOf([[6, -140, 0, 140, 0], [16, 0, -140, 0, 140]]);
  const routes = footpaths(roads, undefined, flat, open)(0, 0);
  for (const z of [-5, 5]) {
    const side = routes.filter((p) => p.z === z);
    assert.ok(side.some((p) => p.x < 0) && side.some((p) => p.x > 0));
  }
  for (const p of routes) {
    assert.equal(p.dx, 1);
    assert.ok(p.x > 8 + p.wide || p.x + p.long < -8 - p.wide);
  }
});

test("mapped footways are split around obstacles, asphalt and cycle tracks", () => {
  const roads = roadsOf([[9, -80, 0, 80, 0]]);
  const paths = { walk: [[4, 0, 140, 0, -140]], cycles: [[2, -60, -60, 60, -60]], blue: [], plazas: [] };
  const routes = footpaths(roads, paths, flat, (x, z, r) => Math.hypot(x, z + 30) > r + 2)(0, 0);
  const walk = routes.filter((p) => p.dz === 1);
  for (const z of [-50, -15, 15, 50]) assert.ok(walk.some((p) => p.z <= z && p.z + p.long >= z));
  for (const p of walk) {
    assert.equal(p.x, 0);
    for (const [z, half] of [[-30, 2], [0, 4.5], [30, 1]]) assert.ok(p.z > z + half || p.z + p.long < z - half);
  }
});

test("narrow clearances limit groups; steep slopes along or across a walk rule it out", () => {
  const roads = roadsOf([[9, 0, 0, 100, 0]]);
  for (const slope of [(x) => x, (_, z) => z]) assert.deepEqual(footpaths(roads, undefined, slope, open)(0, 0), []);
  const routes = footpaths(roads, undefined, flat, (_, z, radius) => z > 0 && radius <= 1)(0, 0);
  assert.ok(routes.length);
  assert.ok(routes.every((p) => p.z === 8 && p.wide < 0.5));
});

test("moving along a long street keeps nearby routes and their seeds fixed without tracing the whole street", () => {
  const roads = roadsOf([[6, -20000, 0, 20000, 0]]);
  const find = footpaths(roads, undefined, flat, (x) => { assert.ok(Math.abs(x) < 160); return true; });
  const close = (p) => Math.abs(p.x + p.long / 2) < 50;
  const routes = find(0, 0).filter(close);
  assert.ok(routes.length >= 4);
  assert.deepEqual(find(15, 0).filter(close), routes);
  assert.equal(new Set(routes.map((p) => p.seed)).size, routes.length);
  assert.ok(routes.every((p) => p.seed >= 0 && p.seed < 1));
});

test("a rural road has no invented sidewalks, but a mapped path still works", () => {
  const roads = roadsOf([[6, -100, 0, 100, 0]]);
  const paths = { walk: [[4, -100, 30, 100, 30]], cycles: [], blue: [], plazas: [] };
  const find = footpaths(roads, paths, flat, open, true);
  assert.deepEqual(find(0, 0, 1).map((p) => p.z), [-15]);
  assert.equal(find.offPath(0, -15, 1), false);
  assert.equal(find.offPath(0, -19, 1), true);
});

test("a park footway can follow its scene trail, but not a street or a cycle track", () => {
  const paths = { walk: [[2, -100, 0, 100, 0]], cycles: [[1.6, 0, -40, 0, 40]], blue: [], plazas: [] };
  const roads = roadsOf([[1.6, -100, 0, 100, 0], [5, 50, -40, 50, 40]]);
  const routes = footpaths(roads, paths, flat, open, true)(0, 0);
  assert.ok(routes.some((p) => p.x < 0) && routes.some((p) => p.x > 25));
  for (const p of routes) {
    assert.ok(p.x > 0.8 + p.wide || p.x + p.long < -0.8 - p.wide);
    assert.ok(p.x > 27.5 + p.wide || p.x + p.long < 22.5 - p.wide);
  }
  const street = roadsOf([[5, -100, 0, 100, 0]]);
  assert.deepEqual(footpaths(street, paths, flat, open, true)(0, 0), []);
  assert.ok(footpaths(street, paths, flat, open)(0, 0).every((p) => Math.abs(p.z) > 2.5));
});

test("plaza lanes leave shoulder room at concave edges, even where a notch misses the centerline", () => {
  for (const tip of [10, 22]) {
    const ring = [-80, 4, 80, 4, 80, 36, 12, 36, 12, tip, -12, tip, -12, 36, -80, 36];
    const paths = { walk: [], cycles: [], blue: [], plazas: [ring] };
    const find = footpaths(roadsOf([]), paths, flat, open, true);
    const routes = find(0, 0);
    assert.ok(routes.some((p) => p.x < 0) && routes.some((p) => p.x > 0));
    for (const p of routes) {
      assert.equal(p.z, -10);
      assert.ok(p.x >= -38.5 && p.x + p.long <= 38.5);
      assert.ok(p.x + p.long <= -7.5 || p.x >= 7.5);
    }
    assert.deepEqual(footpaths(roadsOf([]), { ...paths, plazas: [ring, ring] }, flat, open, true)(0, 0), routes);
  }
});

test("plaza-only walks split around traffic, mapped walks, obstacles and slopes", () => {
  const plazas = [[-16, -180, 16, -180, 16, 180, -16, 180]];
  const paths = { walk: [[2, -30, 80, 30, 80]], cycles: [[2, -30, 40, 30, 40]], blue: [[2, -30, -40, 30, -40]], plazas };
  const roads = roadsOf([[6, -30, 0, 30, 0]]);
  const find = footpaths(roads, paths, (_, z) => z > 60 ? z - 60 : 0, (_, z, r) => Math.abs(z - 40) > 2 + r, true);
  const routes = find(0, 0).filter((p) => p.dz);
  for (const z of [-70, -30, -10, 10, 30, 50]) assert.ok(routes.some((p) => p.z >= z && p.z - p.long <= z));
  for (const p of routes) {
    assert.ok(p.z <= 60 && p.z - p.long >= -88.5);
    for (const [z, half] of [[-40, 1], [-20, 1], [0, 3], [20, 1], [40, 2]]) {
      assert.ok(p.z < z - half - p.wide || p.z - p.long > z + half + p.wide);
    }
  }
  assert.equal(find(0, 0, 1).length, 1);
});

test("wide plazas keep several stable lanes and only trace nearby blocks", () => {
  const paths = { walk: [], cycles: [], blue: [], plazas: [[-20000, -40, 20000, -40, 20000, 40, -20000, 40]] };
  const find = footpaths(roadsOf([]), paths, flat, (x) => { assert.ok(Math.abs(x) < 170); return true; });
  const close = (p) => Math.abs(p.x + p.long / 2) < 50;
  const routes = find(0, 0).filter(close);
  assert.ok(new Set(routes.map((p) => p.z)).size > 1);
  assert.deepEqual(find(15, 0).filter(close), routes);
});

test("a limited route search looks down the street and switches sides when the camera turns", () => {
  const find = footpaths(roadsOf([[6, -640, 0, 640, 0]]), undefined, flat, open);
  for (const sign of [-1, 1]) {
    const routes = find(0, 0, 6, -sign * Math.PI / 2);
    assert.ok(routes.some((p) => (p.x + p.long / 2) * sign > 40));
    assert.ok(routes.some((p) => (p.x + p.long / 2) * sign < 0));
  }
});

test("long clear sidewalks have separate groups along their length, even after moving several blocks", () => {
  const find = footpaths(roadsOf([[6, -1600, 0, 1600, 0]]), undefined, flat, open);
  for (const x of [-512, 0, 320]) {
    const paths = find(x, 5, 8, -Math.PI / 2);
    const people = residents(paths, 14, 48, () => false, false);
    const ahead = people.filter((p) => p.path.z === 5 && p.path.x >= x && p.path.x < x + 32);
    assert.ok(new Set(ahead.map((p) => p.path.seed)).size >= 3);
    assert.ok(ahead.every((p) => p.path.x + p.along < x + 32));
  }
});

test("water and lawn boundaries use north in half meters, including negative rows and overlapping rings", () => {
  const inside = withinRings([[-10, -70, 10, -70, 10, 40, -10, 40], [0, -20, 30, -20, 30, 20, 0, 20]]);
  assert.ok(inside(-2, 34) && inside(3, 2) && inside(11, -3));
  assert.ok(!inside(-2, -21) && !inside(10, 18));
});

test("the crowd stays capped, sits off the path only in dry weather and turns before either end", () => {
  const paths = footpaths(roadsOf(Array.from({ length: 8 }, (_, i) => [6, -160, i * 36 - 120, 160, i * 36 - 120])), undefined, flat, open)(0, 0);
  const dry = residents(paths, 14, 16, open, false);
  assert.equal(dry.length, 16);
  assert.deepEqual(dry, residents(paths, 14, 16, open, false));
  assert.ok(dry.some((p) => Math.abs(p.side) > p.path.wide && !p.speed));
  const wet = residents(paths, 14, 8, open, true);
  assert.equal(wet.length, 8);
  assert.ok(wet.every((p) => Math.abs(p.side) <= p.path.wide));
  const walker = wet.find((p) => p.speed);
  const dir = walker.dir;
  let turned = false;
  for (let i = 0; i < 1000; i++) {
    advance(walker, 0.05, Infinity, Infinity);
    assert.ok(walker.along >= 0 && walker.along <= walker.path.long);
    if (walker.dir !== dir) turned = true;
  }
  assert.ok(turned);
});

test("a search can stop after each stretch and still finds the same walks", () => {
  const roads = roadsOf([[6, -400, 0, 400, 0], [6, 0, -400, 0, 400]]);
  let asked = 0, most = 0;
  const find = footpaths(roads, undefined, flat, () => { asked++; return true; }), search = find.search(0, 0, 32);
  for (let step = search.next(); ; step = search.next()) {
    most = Math.max(most, asked);
    asked = 0;
    if (step.done) { assert.deepEqual(step.value, find(0, 0, 32)); break; }
  }
  assert.ok(most > 0 && most <= 40, `${most} spots in one step`);
});

test("people keep to the middle of a narrow walk", () => {
  const routes = footpaths(roadsOf([[9, 0, 0, 100, 0]]), undefined, flat, (_, z, radius) => z > 0 && radius <= 1)(0, 0);
  for (const p of residents(routes, 14, 96, () => false, false)) assert.equal(Math.abs(p.side), 0);
});

test("two people on crossing walks turn back before they touch, and part again", () => {
  const walk = (x, z, dx, dz) => ({ path: { x, z, dx, dz, long: 20, wide: 0, seed: 0, verge: 2 }, way: "walk", rest: "standL", speed: 1.2, along: 0, side: 0, dir: 1, yaw: 0, distance: 0, pause: 0 });
  const people = [walk(-10, 0, 1, 0), walk(0, -10, 0, 1)];
  const at = ({ path, along }) => [path.x + path.dx * along, path.z + path.dz * along];
  let near = Infinity, turned = false;
  for (let i = 0; i < 1200; i++) {
    for (const p of people) advance(p, 1 / 60, 1000, 1000, people);
    const [[a, b], [c, d]] = people.map(at);
    near = Math.min(near, Math.hypot(a - c, b - d));
    turned ||= people.some((p) => p.dir < 0);
  }
  assert.ok(near > 0.4, `${near} m apart`);
  assert.ok(turned && people.every((p) => p.distance > 8));
});
