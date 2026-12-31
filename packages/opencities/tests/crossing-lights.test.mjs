import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Matrix4, Vector2 } from "three";
import { crossingLights } from "../src/engine/crossing-lights.ts";
import { flatten } from "../src/engine/data.ts";
import { KINDS } from "../src/engine/fleet-kinds.ts";
import { gatesOf } from "../src/engine/gates.ts";
import { buildRails } from "../src/engine/rails.ts";
import { moveCars } from "../src/engine/traffic.ts";

const clinton = [41.888005, -87.641375];
const street = { points: [new Vector2(0, -100), new Vector2(0, 100)] };
const track = (z = 0, y = 0.3) => ({ line: [{ x: -500, y, z }, { x: 500, y, z }], at: [0, 1000] });
const train = (index, start) => ({ index, start, way: { scale: 1 }, cars: [{ behind: 20, long: 40 }], time: { total: 104, at: (t) => 10 * t } });

test("no hardware on unverified streets, viaducts or tracks running along the road", () => {
  const nearParallel = { line: [{ x: -1, z: -100, y: 0 }, { x: 1, z: 100, y: 0 }], at: [0, 200] };
  for (const [center, line] of [[[41.887999, -87.644317], track()], [clinton, track(0, 7)], [clinton, nearParallel]]) {
    const { crossings } = gatesOf([street], [line], () => 0);
    const lights = crossingLights(crossings, center);
    lights.update(0);
    assert.equal(lights.group.children.length, 0);
    lights.dispose();
  }
});

test("lights warn before the arms descend, alternate, and keep cars waiting until fully raised on every seek", () => {
  const { crossings, gates: [[gate]] } = gatesOf([street], [track()], () => 0);
  const lights = crossingLights(crossings, clinton, { period: 150, running: [train(0, 0)] });
  const state = lights.group.children[0].geometry.attributes.aState;
  const pose = (clock) => {
    lights.update(clock);
    return { up: state.getY(0), light: state.getZ(0), shut: gate.crossing.shut };
  };
  const open = { up: 1, light: -1, shut: false };
  assert.deepEqual(pose(28), open);
  assert.deepEqual(pose(30), { up: 1, light: 0, shut: true });
  assert.equal(pose(30.5).light, 1);
  const lowering = pose(35);
  assert.ok(lowering.up > 0 && lowering.up < 1 && lowering.shut);
  assert.equal(pose(50).up, 0);
  const rising = pose(58);
  assert.ok(rising.up > 0 && rising.up < 1 && rising.shut);
  assert.deepEqual(pose(62), open);
  for (const t of [35, 35, -115, 185]) assert.deepEqual(pose(t), lowering);
  lights.dispose();
});

test("a second train holds both arms down through a timetable wrap", () => {
  const { crossings } = gatesOf([street], [track(-2), track(2)], () => 0);
  const lights = crossingLights(crossings, clinton, { period: 100, running: [train(0, 49), train(1, 72)] });
  const [mesh] = lights.group.children;
  assert.equal(mesh.count, 2);
  for (const t of [99, 0, 5, 8, 22]) {
    lights.update(t);
    assert.ok(crossings[0].shut);
    assert.equal(mesh.geometry.attributes.aState.getY(0), 0);
  }
  lights.update(34);
  assert.equal(crossings[0].shut, false);
  lights.dispose();
});

test("on a diagonal crossing both queues stop before the lowered arms, not on the tracks", () => {
  const diagonal = { line: [{ x: -50, z: -50, y: 0.3 }, { x: 50, z: 50, y: 0.3 }], at: [0, 141] };
  const { crossings, gates: [[north, south]] } = gatesOf([street], [diagonal], () => 0);
  const lights = crossingLights(crossings, clinton);
  const [mesh] = lights.group.children, seat = new Matrix4();
  mesh.getMatrixAt(0, seat);
  assert.ok(seat.elements[12] > 0 && 100 - north.at > seat.elements[14] + 3);
  mesh.getMatrixAt(1, seat);
  assert.ok(seat.elements[12] < 0 && south.at - 100 > -seat.elements[14] + 3);
  lights.dispose();
});

test("the map's 9 m boxes and street-level buses leave a gap to either lowered arm", () => {
  const { gates, crossings } = gatesOf([street], [track()], () => 0);
  const lights = crossingLights(crossings, clinton);
  crossings[0].shut = true;
  lights.update(0);
  const [mesh] = lights.group.children, seat = new Matrix4();
  for (const way of [1, -1]) for (const kind of [0, 2, 5]) {
    const car = { at: 100 - 80 * way, speed: 11 * way, now: 11, route: 0, total: 200, kind };
    for (let i = 0; i < 300; i++) moveCars([car], 0.05, null, [[car]], gates);
    mesh.getMatrixAt(way === 1 ? 0 : 1, seat);
    const arm = 100 - seat.elements[14] - way * 0.45;
    const gap = (arm - car.at) * way - Math.max(4.5, KINDS[kind].long);
    assert.equal(car.now, 0);
    assert.ok(gap >= 1 && gap < 5, `${gap} m for ${KINDS[kind].body}, direction ${way}`);
  }
  lights.dispose();
});

test("a gate at the start of a route holds returning traffic on the approach, not at the far end", () => {
  // Green Street has just 12 mm of route before the nominal stop, less than a bumper adjustment.
  const total = 291.57;
  for (const approach of [8.012, 6]) for (const way of [1, -1]) {
    const points = [new Vector2(0, -approach), new Vector2(0, total - approach)];
    if (way < 0) points.reverse();
    const { crossings, gates } = gatesOf([{ points }], [track()], () => 0);
    const lights = crossingLights(crossings, clinton);
    const seat = new Matrix4();
    lights.group.children[0].getMatrixAt(way > 0 ? 0 : 1, seat);
    for (const kind of [0, 5]) {
      const car = { at: way > 0 ? total - 40 : 40, speed: way * 11, now: 11, total, kind, route: 0 };
      const north = () => (way > 0 ? car.at : total - car.at) - approach;
      crossings[0].shut = true;
      for (let i = 0; i < 200; i++) moveCars([car], 0.05, null, [[car]], gates);
      const gap = -seat.elements[14] - 0.45 - north() - Math.max(4.5, KINDS[kind].long);
      assert.equal(car.now, 0);
      assert.ok(gap >= 1 && gap < 2, `waiting ${gap} m before the arm`);
      crossings[0].shut = false;
      for (let i = 0; i < 60; i++) {
        const was = north();
        moveCars([car], 0.05, null, [[car]], gates);
        assert.ok(north() > was && north() - was < 0.6);
      }
      assert.ok(north() > 0);
    }
    lights.dispose();
  }
});

test("Chicago's eight Milwaukee District crossings include roads without cars and follow the actual Metra timetable", async () => {
  const read = (name) => JSON.parse(readFileSync(new URL(`../../../places/us/chicago/${name}.json`, import.meta.url), "utf8"));
  const { center } = read("place"), { roads } = read("scene");
  const railway = await buildRails(read("rails"), () => 0, { uniforms: {}, defines: {} }, async () => {}, "us", undefined, { id: "us/chicago", center, roads });
  try {
    const [x, north] = flatten(center)(clinton).map((v) => v / 2);
    const [[gate]] = railway.cross([{ points: [new Vector2(x, north - 60), new Vector2(x, north + 60)] }]);
    const lights = railway.group.getObjectByName("Railroad crossings");
    assert.equal(lights.children.reduce((n, m) => n + m.count, 0), 16, "two approaches, no duplicates on a car route");
    railway.clock(45);
    assert.equal(gate.crossing.shut, false);
    railway.update(12, 0);
    assert.equal(gate.crossing.shut, false);
    railway.update(6, 2);
    assert.equal(gate.crossing.shut, true, "warning for westbound MD-W, before the train reaches the street");
    railway.clock(74);
    assert.equal(gate.crossing.shut, true);
    railway.clock(90);
    assert.equal(gate.crossing.shut, false);
  } finally {
    railway.dispose();
  }
});
