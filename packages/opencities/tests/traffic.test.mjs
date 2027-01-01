import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { layOut, levels } from "../src/builder/roads.mjs";
import { clipLine } from "../src/builder/shapes.mjs";
import { signalsNear } from "../src/engine/explore/posts.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { KINDS } from "../src/engine/fleet-kinds.ts";
import { driveOf, copyTraffic, drivesLeft, fitBuses, joined, lanesOf, lightAt, moveCars, ROUND, stopsOf } from "../src/engine/traffic.ts";
import { checkDrives } from "../src/check.mjs";

const car = (at, speed, total = 400) => ({ points: [], lengths: [total], total, at, speed, now: Math.abs(speed), route: 0 });
test("pieces of a street become one, and side streets stay apart", () => {
  const all = joined([[9, 0, 0, 10, 0], [9, 20, 0, 10, 0], [9, 10, 0, 10, 30], [6, 20, 0, 30, 0]]);
  assert.equal(all.length, 3);
  assert.deepEqual([...all[0].slice(1)].filter((_, i) => i % 2 === 0).sort((a, b) => a - b), [0, 10, 20]);
});
test("no street is lost or used twice", () => {
  const roads = JSON.parse(readFileSync(new URL("../../../places/gb/london/scene.json", import.meta.url))).roads.filter((r) => r[0] >= 9), long = (list) => list.reduce((sum, [, ...l]) => { for (let i = 2; i < l.length; i += 2) sum += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); return sum; }, 0), all = joined(roads);
  assert.ok(Math.abs(long(all) - long(roads)) < 1); assert.ok(all.length < roads.length * 0.7, `${all.length} of ${roads.length}`);
});
test("one-way pieces join only in the direction of traffic", () => {
  // Written out of order, and the last one comes the other way.
  const all = joined([[9, 10, 0, 20, 0], [9, 0, 0, 10, 0], [9, 20, 0, 30, 0], [9, 40, 0, 30, 0]], true);
  assert.deepEqual(all, [[9, 0, 0, 10, 0, 20, 0, 30, 0], [9, 40, 0, 30, 0]]);
  // The four sides of a square are one round, starting anywhere, and the street that leaves it stays apart.
  const square = joined([[9, 0, 0, 0, 40], [9, 40, 40, 40, 0], [9, 0, 40, 40, 40], [9, 40, 0, 0, 0], [9, 40, 0, 90, 90]], true).map(([, ...l]) => l);
  assert.deepEqual(square.map((l) => l.length), [10, 4]);
  assert.deepEqual(square[0].slice(0, 2), square[0].slice(-2));
  // Both ways, a corner still ends a street.
  assert.equal(joined([[9, 0, 0, 0, 40], [9, 0, 40, 40, 40]]).length, 2);
});
test("the map's one-way tags decide which way a road's line runs", () => {
  const way = (id, y, tags) => ({ tags: { highway: "primary", ...tags }, nodes: [`${id}a`, `${id}b`], geometry: [{ lat: y, lon: 0 }, { lat: y, lon: 100 }] });
  const ways = [way(1, 0, {}), way(2, 100, { oneway: "yes" }), way(3, 200, { oneway: "-1" }), way(4, 300, { junction: "roundabout" }), way(5, 400, { highway: "motorway" }), way(6, 500, { highway: "motorway", oneway: "no" }), way(7, 600, { oneway: "reversible" }), way(8, 700, { highway: "residential", oneway: "yes" }), way(9, 800, { bridge: "yes", oneway: "-1", lanes: "3" })];
  const { roads, decks, oneWay } = layOut(levels(ways, { to: (q) => [q.lon, q.lat], wet: () => true }), { wet: () => true, h: 4200, clip: clipLine, simplify: (l) => l });
  const at = (y) => roads.findIndex((r) => r[2] === y * 2), forward = (y) => roads[at(y)][1] === 0;
  assert.deepEqual(oneWay.roads.filter((i) => roads[i][2] < 1600).sort((a, b) => a - b), [100, 200, 300, 400].map(at).sort((a, b) => a - b), "a small street has no traffic, so it isn't listed");
  assert.ok(forward(100) && !forward(200) && forward(300) && forward(400));
  assert.ok(decks.length === 1 && oneWay.decks[0] === 0 && decks[0][1] > decks[0].at(-3));
});
test("both lanes of a one-way street go the same way, and only follow their own", () => {
  const cars = [{ ...car(100, 14), lane: 1 }, { ...car(110, 9), lane: -1 }];
  assert.equal(lanesOf(cars).length, 2);
  assert.equal(copyTraffic([{ ...car(0, 14), lane: -1 }], [{ ...car(50, 14), lane: 1 }]), false);
});
test("one street waits while the other goes", () => { for (let t = 0; t < ROUND; t += 0.5) assert.ok(lightAt(t, true) === "red" || lightAt(t, false) === "red", `${t}`); });
test("cars stop at red, wait behind each other, and go at green", () => {
  const stops = stopsOf([{ at: 200, half: 6, first: true }], 400), cars = [car(100, 14), car(80, 15)], lanes = lanesOf(cars), rules = { stops: [stops], round: { value: 15 } };
  assert.deepEqual(stops.map((s) => s.at), [186, 214]);
  for (let i = 0; i < 12 * 60; i++) moveCars(cars, 1 / 60, rules, lanes);
  assert.ok(cars[0].at > 180 && cars[0].at <= 186 && cars[0].now < 0.3, `${cars[0].at} ${cars[0].now}`);
  assert.ok(cars[0].at - cars[1].at > 5 && cars[0].at - cars[1].at < 9, `${cars[0].at - cars[1].at}`);
  rules.round.value = 1;
  for (let i = 0; i < 5 * 60; i++) moveCars(cars, 1 / 60, rules, lanes);
  assert.ok(cars[0].at > 215 && cars[1].at > 205, `${cars[0].at} ${cars[1].at}`);
});
test("the other way stops on the other side, also when the computer is slow", () => {
  const cars = [car(300, -14)], rules = { stops: [stopsOf([{ at: 200, half: 6, first: true }], 400)], round: { value: 15 } };
  for (let i = 0; i < 12 * 20; i++) moveCars(cars, 1 / 20, rules, lanesOf(cars));
  assert.ok(cars[0].at >= 214 && cars[0].at < 220, `${cars[0].at}`);
});
test("a bus and a car stop bumper to bumper with the same room in either order", () => {
  const stops = stopsOf([{ at: 200, half: 6, first: true }], 400), rules = { stops: [stops], round: { value: 15 } };
  for (const way of [1, -1]) for (const first of [0, 5]) {
    const a = { ...car(200 - 100 * way, 14 * way), kind: first, brake: 0 }, b = { ...car(200 - 125 * way, 15 * way), kind: 5 - first, brake: 0 };
    const cars = [a, b], lanes = lanesOf(cars);
    for (let i = 0; i < 400; i++) moveCars(cars, 0.05, rules, lanes);
    const front = a.at + way * KINDS[a.kind].long, gap = (a.at - b.at) * way - KINDS[a.kind].long - KINDS[b.kind].long;
    assert.ok(Math.abs(front - (200 - 11.8 * way)) < 0.31, `${front}`);
    assert.ok(Math.abs(gap - 2) < 0.3, `${gap}`);
    assert.ok(a.brake > 0.99 && b.brake > 0.99);
    for (let i = 0; i < 100; i++) moveCars(cars, 0.05, { ...rules, stops: [] }, lanes);
    assert.ok(a.brake < 0.01 && b.brake < 0.01);
    const bus = first ? a : b;
    assert.ok(bus.now < Math.abs(bus.speed));
    for (let i = 0; i < 40; i++) moveCars(cars, 0.05, null, []);
    assert.equal(bus.now, Math.abs(bus.speed));
  }
});
test("a bus needs space in its own lane, including across the ends of a route", () => {
  for (const at of [4, 397]) {
    const bus = { ...car(0, 10), kind: 5, seed: 0.6 };
    fitBuses([bus, { ...car(at, 10), kind: 0 }], "us");
    assert.notEqual(bus.kind, 5);
  }
  const bus = { ...car(0, 10), kind: 5, seed: 0.6 };
  fitBuses([bus, { ...car(1, -10), kind: 0 }], "us");
  assert.equal(bus.kind, 5);
});
test("cars already overlapping when they come into view pull apart without passing or jumping", () => {
  for (const at of [10, 10.1]) {
    const cars = [{ ...car(10, 15), kind: 5 }, { ...car(at, 9), kind: 0 }], lanes = lanesOf(cars);
    for (let i = 0; i < 120; i++) {
      const was = cars[0].at;
      moveCars(cars, 0.05, { stops: [], round: { value: 0 } }, lanes);
      assert.ok(cars[0].at >= was && cars[0].at <= was + 0.751 && cars[0].at < cars[1].at);
    }
    assert.ok(cars[1].at - cars[0].at > 10);
  }
});
test("a short lane that fits two small cars may not fit a bus and a car", () => {
  for (const kind of [2, 5]) {
    const cars = [{ ...car(0, 9, 20), kind }, { ...car(5, 9, 20), kind: 2, now: 0 }];
    moveCars(cars, 0.05, { stops: [], round: { value: 0 } }, lanesOf(cars));
    assert.equal(cars[0].now < 9, kind === 2);
  }
});
test("crossings close together are one", () => assert.equal(stopsOf([{ at: 100, half: 5, first: true }, { at: 116, half: 5, first: true }], 400).length, 2));
test("London drives on the left, with its lights there too", () => {
  assert.ok(drivesLeft("gb/london") && !drivesLeft("us/boston") && !drivesLeft("ca/vancouver"));
  for (const id of ["id/jakarta", "fk/stanley", "mo/macau", "vi/charlotte-amalie"]) assert.ok(drivesLeft(id), id);
  for (const s of signalsNear(roadsOf([[12, -400, 0, 400, 0], [12, 0, -400, 0, 400]]), 0, 0, 100, true)) assert.ok(s.x * Math.cos(s.turn) - s.z * Math.sin(s.turn) < 0);
});

test("another view of the same roads picks up every car, including a stopped one and one going back", () => {
  const source = [{ ...car(175, 14), now: 0 }, { ...car(200, -10), now: 8 }];
  const cars = [car(5, 14), car(25, -10)];
  assert.ok(copyTraffic(cars, source));
  assert.deepEqual(cars, source);
  moveCars(cars, 0.1, null, []);
  assert.ok(cars[0].at > 175 && cars[1].at < 200);
  assert.equal(source[0].at, 175);
  assert.equal(source[1].at, 200);
});

test("a different set of roads never receives half the traffic", () => {
  const cars = [car(0, 14), { ...car(0, 12), points: [{ x: 0, y: 0 }, { x: 0, y: 400 }] }];
  const source = [car(20, 14), { ...car(40, 12), points: [{ x: 0, y: 0 }, { x: 400, y: 0 }] }];
  assert.equal(copyTraffic(cars, source.slice(0, 1)), false);
  assert.equal(copyTraffic(cars, source), false);
  assert.deepEqual(cars.map((c) => c.at), [0, 0]);
});

test("a handoff keeps the wheels and brake lights but never turns a car into a bus", () => {
  const old = { ...car(70, 10), kind: 5, rolled: 120, brake: 0.8 }, next = { ...car(12, 10), kind: 0 };
  assert.equal(copyTraffic([next], [old]), false);
  assert.equal(next.at, 12);
  next.kind = 5;
  assert.ok(copyTraffic([next], [old]));
  assert.deepEqual(next, old);
});

test("a drive follows bridges and the ground between them as one line, and keeps to the bridge where they overlap", () => {
  const decks = [[8.5, 0, 0, 20, 0, 200, 20], [8.5, 0, 560, 24, 0, 800, 30]], roads = [[8.5, 0, 180, 0, 600]], drive = [["decks", 0], ["roads", 0], ["decks", 1]];
  const { width, line } = driveOf(drive, roads, decks, () => 11), spots = Array.from({ length: line.length / 3 }, (_, i) => line.slice(i * 3, i * 3 + 3));
  assert.equal(width, 8.5);
  assert.deepEqual([spots[0], spots.at(-1)], [[0, 0, 10], [0, 400, 15]]);
  assert.ok(spots.every((s, i) => !i || s[1] > spots[i - 1][1]), "it never goes back");
  assert.ok(spots.every(([, y, up]) => (y <= 100 || y >= 280 ? up !== 11 : up === 11)));
  assert.ok(spots.every((s, i) => !i || i === 1 || i === spots.length - 1 || s[1] - spots[i - 1][1] < 12), "close enough together to follow the ground");
  assert.deepEqual(checkDrives({ roads, decks }), []);
  assert.deepEqual(checkDrives({ roads, decks, drives: [drive] }), []);
  for (const wrong of [[["decks", 0], ["decks", 1]], [["decks", 9]], [["toString", 0]], []]) assert.equal(checkDrives({ roads, decks, drives: [wrong] }).length, 1);
});

test("a one-way street can leave room for a bike lane without moving the junction", async () => {
  const { motorLanes, carLane, mapCarScale } = await import("../src/engine/traffic.ts");
  const roads = [[11, 0, 0, 0, 120], [11, 0, 120, 0, 240], [11, 0, 240, 100, 240]];
  const line = joined(roads, true), lane = { roads: [0, 1, 2], centers: [-2] };
  const one = { roads: lane.roads, decks: [], lanes: [lane] };
  const { byRoute, errors } = motorLanes(roads, one, line);
  assert.deepEqual(errors, []);
  assert.equal(byRoute.get(0), lane);
  for (const way of [-1, 1]) {
    const pos = carLane(lane, way, false);
    assert.deepEqual(pos, { lane: -1, offset: 2, marked: true });
    assert.equal(carLane(lane, way, true).lane, 1);
    assert.ok(Math.abs(mapCarScale({ ...pos, kind: 3 }) * 3.8 - 2) < 1e-8);
  }
  const two = { ...lane, centers: [-2, 1.25] };
  assert.equal(carLane(two, 1, false).offset, 1.25);
  assert.equal(carLane(two, -1, false).offset, 2);
  const middle = carLane({ ...lane, centers: [0] }, 1, false);
  assert.equal(middle.offset, 0);
  assert.ok(mapCarScale({ ...middle, kind: 1 }) > 0);
  assert.equal(mapCarScale({ offset: 1.6 }), 0.8);
  assert.equal(mapCarScale({ offset: 3 }), 1);
  assert.equal(motorLanes(roads, { ...one, lanes: [] }, line).byRoute.size, 0);
  const same = [1, -1].map((way) => ({ ...car(10, 10), ...carLane(lane, way, false) }));
  assert.equal(lanesOf(same).length, 1);
  assert.equal(copyTraffic(same, same.map((c) => ({ ...c, offset: 1 }))), false);
  const usual = [{ ...car(10, 10), offset: 2 }];
  assert.equal(copyTraffic(usual, [{ ...usual[0], at: 30, offset: 3 }]), true);
  assert.equal(usual[0].at, 30);
});

test("motor lanes must fit one complete joined, directed route", async () => {
  const { motorLanes } = await import("../src/engine/traffic.ts");
  const roads = [[11, 0, 0, 0, 120], [11, 0, 120, 0, 240], [11, 2, 2, 2, 500]];
  const good = { roads: [0, 1], centers: [-2, 1] };
  const errors = (lanes) => motorLanes(roads, { roads: [0, 1], decks: [], lanes }).errors;
  assert.deepEqual(errors([good]), []);
  for (const change of [{ roads: [0] }, { roads: [1, 0] }, { roads: [0, 2] }, { roads: [2] }, { roads: [5] }, { centers: [] }, { centers: [5] }, { centers: [-0.9, 1] }, { centers: [-2, 0, 2] }, { centers: null }, { centers: [NaN] }]) {
    assert.ok(errors([{ ...good, ...change }]).length);
  }
  for (const bad of [null, 1, false, 0, '', {}, [null], [good, good]]) assert.ok(errors(bad).length);
});

test("identical one-way streets cannot take each other's motor lanes", async () => {
  const { motorLanes } = await import("../src/engine/traffic.ts");
  const roads = [[11, 0, 0, 0, 500], [11, 0, 0, 0, 500]];
  const { errors, byRoute } = motorLanes(roads, { roads: [0, 1], decks: [], lanes: [{ roads: [1], centers: [-2] }] });
  assert.equal(byRoute.size, 0);
  assert.equal(errors.length, 1);
});

test("both queues follow a taper without switching sides or changing the route", async () => {
  const { motorLanes, carLane, laneShift } = await import("../src/engine/traffic.ts");
  const { placement, spotOf } = await import("../src/engine/lanes.ts");
  const roads = [[11, 0, 0, 0, 200, 0, 400]];
  const spec = { roads: [0], centers: [-1.5, 1.5], shifts: [0, -2, -2] };
  const errors = (shifts) => motorLanes(roads, { roads: [0], decks: [], lanes: [{ ...spec, shifts }] }).errors;
  assert.deepEqual(errors(spec.shifts), []);
  for (const bad of [false, [], [0, 1], [0, 5, 0], [0, null, 0]]) assert.ok(errors(bad).length);
  for (const left of [false, true]) {
    const cars = [-1, 1].map((way) => ({ ...car(150, 10, 200), points: [{ x: 0, y: 0 }, { x: 0, y: 100 }, { x: 0, y: 200 }], lengths: [100, 100], kind: 0, ...carLane(spec, way, left) }));
    assert.equal(lanesOf(cars).length, 2);
    const set = placement(cars, () => 0, left);
    cars.forEach((c, i) => {
      assert.equal(laneShift(c, 0, 0.5), -1);
      const p = spotOf(c);
      set(i, p, 0);
      assert.ok(Math.abs(p.x - (spec.centers[i] - 2)) < 1e-6);
      assert.equal(c.at, 150);
    });
    assert.equal(copyTraffic(cars, cars.map((c) => ({ ...c, shifts: [0, -1, -1] }))), false);
  }
});
