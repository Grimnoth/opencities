import assert from "node:assert/strict";
import test from "node:test";
import { finerOf } from "../src/engine/fine.ts";
import { buildHills, groundOf } from "../src/engine/hills.ts";
import { terrainGrid } from "../src/engine/terrain.ts";

// Three by three corners, 10 m apart, with the northwest square cut into 2 by 2.
const flat = [0, 0, 0, 0, 0, 0, 0, 0, 0], hills = { half: 10, across: 3, low: 0, steps: flat, fine: { across: 2, squares: [0], steps: [0, 0, 0, 50] } };

test("a finer square has heights of its own", () => {
  const ground = groundOf(hills);
  assert.equal(ground(-5, -5), 5, "its middle");
  assert.equal(ground(-7.5, -5), 2.5, "halfway up");
  assert.equal(ground(5, 5), 0, "an ordinary square");
});

test("pit walls meet the uncut fine ground without decoding its heights again", t => {
  const edge = [[-5, -5], [-4, -5], [-4, -4], [-5, -4]];
  let reads = 0;
  const fine = { ...hills.fine, get steps() { reads++; return hills.fine.steps; } };
  const grid = { ...hills, fine, pits: [{ edge, floor: [edge.map(([x, z]) => [x, z, -2])] }] };
  assert.equal(groundOf(grid)(-4.5, -4.5), -2);
  const decoded = reads, terrain = buildHills(grid, [], {});
  t.after(() => {
    terrain.dispose();
    terrain.mesh.geometry.dispose();
    terrain.material.dispose();
  });
  assert.equal(reads, decoded);
  const wall = terrain.mesh.children[0].geometry;
  wall.computeBoundingBox();
  assert.ok(wall.boundingBox.max.y > 4.9, "the wall reaches just below the 5 m peak");
});

test("a finer square leaves no gap beside an ordinary one", () => {
  const ground = groundOf({ ...hills, steps: [0, 0, 0, 0, 40, -40, 0, 0, 0] });
  for (const z of [-9, -6, -3, -1]) assert.ok(Math.abs(ground(-0.001, z) - ground(0.001, z)) < 0.01, `at ${z}`);
  for (const x of [-9, -6, -3, -1]) assert.ok(Math.abs(ground(x, -0.001) - ground(x, 0.001)) < 0.01, `at ${x}`);
});

test("a bank inside finer squares doesn't darken the flat water one square away", () => {
  // The west corner is 40 m up. Between the two finer squares, the ground is flat again after a quarter of the way.
  const bank = { half: 10, across: 3, low: 0, fine: { across: 4, squares: [0, 3], steps: [...Array(16).fill(0), 400, -400, ...Array(14).fill(0)] } }, up = Float32Array.from([0, 0, 0, 40, 0, 0, 0, 0, 0]);
  const light = (finer) => terrainGrid(finer ? bank : { ...bank, fine: undefined }, up, finer ? finerOf(bank, up) : undefined).exact({ x0: 0, z0: 0, x1: 2, z1: 2 }).getAttribute("normal").getY(4);
  assert.equal(light(true), 1);
  assert.ok(light(false) < 0.5, "ordinary squares do lean, 10 m apart");
});

test("level sea takes few triangles and leaves no gap beside the land", () => {
  const across = 50, up = new Float32Array(across * across);
  for (let j = 0; j < across; j++) for (let i = 38; i < across; i++) up[j * across + i] = (i - 37) * 2 + (j % 3);
  const g = terrainGrid({ half: 49, across, low: 0, steps: [] }, up).exact({ x0: 0, z0: 0, x1: across - 1, z1: across - 1 }), p = g.attributes.position.array, order = g.index.array, sides = new Map();
  assert.ok(order.length / 3 < 49 * 49 * 2 * 0.6, `${order.length / 3} triangles`);
  assert.ok(Math.max(...order) === p.length / 3 - 1 && new Set(order).size === p.length / 3, "every corner is used");
  let area = 0;
  for (let k = 0; k < order.length; k += 3) {
    const [a, b, c] = order.subarray(k, k + 3), turn = (p[b * 3 + 2] - p[a * 3 + 2]) * (p[c * 3] - p[a * 3]) - (p[b * 3] - p[a * 3]) * (p[c * 3 + 2] - p[a * 3 + 2]);
    assert.ok(turn > 0, "every triangle faces up");
    area += turn / 2;
    for (const [m, n] of [[a, b], [b, c], [c, a]]) sides.set(`${m},${n}`, true);
  }
  assert.ok(Math.abs(area - 98 * 98) < 0.1, "the whole map is covered once");
  assert.ok(p.length / 3 < across * across * 0.7, `${p.length / 3} corners`);
  const edge = (c) => Math.abs(p[c * 3]) === 49 || Math.abs(p[c * 3 + 2]) === 49;
  for (const side of sides.keys()) { const [a, b] = side.split(",").map(Number); if (!sides.has(`${b},${a}`)) assert.ok(edge(a) && edge(b), `nothing meets the side ${side}`); }
});
