import test from "node:test";
import assert from "node:assert/strict";
import { nearPit, pitWalls, sunk } from "../src/engine/pit.ts";
import { worldOf } from "../src/engine/explore/collide.ts";
import { checkPits } from "../src/check.mjs";

// A square 20 m wide and 4 m deep, with a ramp up to the street on its east side.
const street = (x) => 40 + x * 0.01;
const pits = [{ edge: [[0, 0], [30, 0], [30, 20], [0, 20]], floor: [[[0, 0, 36], [20, 0, 36], [20, 20, 36], [0, 20, 36]], [[20, 0, 36], [30, 0, 40.3], [30, 20, 40.3], [20, 20, 36]]] }];
const ground = sunk(street, pits), world = worldOf([], ground, [], undefined, [], pits);
const walk = (from, dx, dz, steps) => { const p = { ...from }; for (let i = 0; i < steps; i++) { p.x += dx; p.z += dz; world.push(p, 0.35, 1.8); p.y = world.floor(p.x, p.y, p.z); } return p; };

test("the ground is the floor inside a pit, and the street around it", () => {
  assert.equal(ground(10, 10), 36);
  assert.ok(Math.abs(ground(25, 10) - 38.15) < 1e-9);
  assert.equal(ground(-5, 10), street(-5));
});
test("several pits keep their own floors, with the street between them and around them all", () => {
  const box = (x, z, up) => ({ edge: [[x, z], [x + 10, z], [x + 10, z + 10], [x, z + 10]], floor: [[[x, z, up], [x + 10, z, up], [x + 10, z + 10, up], [x, z + 10, up]]] });
  // In no order, so that none of them alone reaches every side.
  const three = [box(0, 0, 30), box(-100, 40, 20), box(60, -80, 10)], under = sunk(street, three), near = nearPit(three);
  for (let x = -120.5; x < 90; x += 3) for (let z = -100.5; z < 70; z += 3) {
    const own = three.find(({ edge: [[a, b]] }) => x > a && x < a + 10 && z > b && z < b + 10), close = three.some(({ edge: [[a, b]] }) => x > a - 2 && x < a + 12 && z > b - 2 && z < b + 12);
    assert.equal(under(x, z), own ? own.floor[0][0][2] : street(x), `the height at ${x}, ${z}`);
    assert.equal(near(x, z), close, `near a pit at ${x}, ${z}`);
  }
  assert.equal(sunk(street, [])(5, 5), street(5));
  assert.equal(nearPit([])(5, 5), false);
});
test("a floor of many pieces has the height of the first piece at each spot", () => {
  const at = (x, z) => 30 + x * 0.1 + z * 0.05, corner = (x, z) => [x, z, at(x, z)], floor = [];
  for (let x = -30; x < 30; x += 3) for (let z = -30; z < 30; z += 3) floor.push([corner(x, z), corner(x + 3, z), corner(x + 3, z + 3)], [corner(x, z), corner(x + 3, z + 3), corner(x, z + 3)]);
  // The last piece covers everything, but each spot already has one.
  floor.push([[-30, -30, 99], [30, -30, 99], [30, 30, 99], [-30, 30, 99]]);
  const under = sunk(street, [{ edge: [[-30, -30], [30, -30], [30, 30], [-30, 30]], floor }]);
  for (let x = -29.5; x < 30; x += 1.7) for (let z = -29.3; z < 30; z += 1.9) assert.ok(Math.abs(under(x, z) - at(x, z)) < 1e-9, `at ${x}, ${z}`);
  assert.equal(under(31, 0), street(31));
});
test("pieces that share a side meet without a wall, however steep they are", () => {
  const steep = [{ edge: [[0, 0], [10.4, 0], [10.4, 10], [0, 10]], floor: [[[0, 0, 30], [10, 0, 30], [10, 10, 30], [0, 10, 30]], [[10, 0, 30], [10.4, 0, 37], [10.4, 10, 37], [10, 10, 30]]] }];
  const { position, normal } = pitWalls(steep, () => 37, (r) => r.slice(2).map((_, i) => [0, i + 1, i + 2]));
  for (let i = 0; i < position.length; i += 3) assert.ok(!(position[i] === 10 && Math.abs(normal[i]) === 1), "a wall between the two pieces");
});
test("someone in a pit stops at its wall, and leaves by the ramp", () => {
  const stopped = walk({ x: 10, y: 36, z: 10 }, -0.25, 0, 100);
  assert.equal(stopped.y, 36);
  assert.ok(stopped.x > 0.3 && stopped.x < 0.6, `stopped at ${stopped.x}`);
  const slid = walk({ x: 10, y: 36, z: 10 }, -0.2, -0.2, 200);
  assert.equal(slid.y, 36);
  const out = walk({ x: 10, y: 36, z: 10 }, 0.25, 0, 100);
  assert.ok(out.x > 34 && Math.abs(out.y - street(out.x)) < 1e-6);
});
test("the walls fill every gap between the floor and the street", () => {
  const { position, normal } = pitWalls(pits, street, ([, ...r]) => r.slice(1).map((_, i) => [0, i + 1, i + 2]));
  assert.equal(position.length, normal.length);
  const west = []; for (let i = 0; i < position.length; i += 3) if (normal[i] === 1) west.push(position.slice(i, i + 3));
  assert.ok(west.length >= 6 && west.every(([x]) => x === 0));
  assert.equal(Math.min(...west.map((p) => p[1])), 36);
  assert.ok(Math.abs(Math.max(...west.map((p) => p[1])) - 40) < 0.01);
});
test("every floor and wall faces the open side, whichever way its corners run", () => {
  for (const list of [pits, pits.map((p) => ({ ...p, floor: p.floor.map((ring) => ring.toReversed()) }))]) {
    const { position, normal } = pitWalls(list, street, (ring) => ring.slice(2).map((_, i) => [0, i + 1, i + 2])), at = (i) => position.slice(i, i + 3);
    for (let i = 0; i < position.length; i += 9) {
      const [a, b, c] = [at(i), at(i + 3), at(i + 6)], u = b.map((v, k) => v - a[k]), v = c.map((w, k) => w - a[k]), turn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      assert.ok(turn.reduce((sum, w, k) => sum + w * normal[i + k], 0) >= 0, `the triangle at ${a}`);
    }
  }
});
test("a pit needs a name, corners on the map and a floor with heights", () => {
  const at = { center: [52, 21], reach: 6000 }, good = { name: "Square", edge: [[52, 21], [52, 21.001], [52.001, 21]], floor: [[[52, 21, 90], [52, 21.001, 90], [52.001, 21, 90]]] };
  assert.deepEqual(checkPits([good], at), []);
  assert.equal(checkPits([{ ...good, name: "" }], at).length, 1);
  assert.equal(checkPits([{ ...good, edge: [[53, 21], [52, 21.001], [52.001, 21]] }], at).length, 1);
  assert.equal(checkPits([{ ...good, floor: [[[52, 21], [52, 21.001], [52.001, 21]]] }], at).length, 1);
  assert.equal(checkPits(Array.from({ length: 33 }, () => good), at).length, 1);
});
test("two pieces that share a side at the same heights have no wall between them", () => {
  // The side that they share runs into the wall in the south at a sharp angle, so a look beside its end would find the street.
  const sharp = [{ edge: [[0, 0], [60, 0], [60, 20], [0, 20]], floor: [[[0, 0, 36], [60, 0, 36], [60, 0.5, 36]], [[0, 0, 36], [60, 0.5, 36], [60, 20, 36], [0, 20, 36]]] }];
  const { position, normal } = pitWalls(sharp, street, (ring) => ring.slice(2).map((_, i) => [0, i + 1, i + 2]));
  for (let i = 0; i < position.length; i += 3) if (normal[i + 1] === 0) assert.ok([0, 60].includes(position[i]) || [0, 20].includes(position[i + 2]), `a wall inside at ${position.slice(i, i + 3)}`);
});
