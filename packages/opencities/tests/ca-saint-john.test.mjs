import assert from "node:assert/strict";
import { test } from "node:test";
import { canGrow, looked, plainTanks, withoutGone } from "../src/builder/cities/ca-saint-john.mjs";

const center = [45.274, -66.066], half = 200, n = 400, square = (lat, lon, size) => [[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]].map(([a, b]) => ({ lat: lat + a * size, lon: lon + b * size }));
/** A scan where everything stands `tall` decimeters above the ground. */
const scan = (tall) => ({ up: new Int16Array(n * n).fill(tall), n, half, center });

test("a building where the scan saw bare ground is left out, unless it was drawn after the scan", () => {
  const old = { id: 7, tags: { building: "yes" }, geometry: square(45.274, -66.066, 0.0003) }, fresh = { id: 1_500_000_000, tags: { building: "yes" }, geometry: square(45.2745, -66.066, 0.0003) };
  assert.equal(withoutGone([old, fresh], scan(2)), 1);
  assert.deepEqual([old, fresh].map((b) => b.tags.building), ["no", "yes"]);
  const standing = { id: 8, tags: { building: "yes" }, geometry: square(45.274, -66.066, 0.0003) };
  assert.equal(withoutGone([standing], scan(60)), 0);
});

test("a storage tank gets one height and steel walls, and a house keeps its own", () => {
  const tank = { id: 7, tags: { building: "yes", man_made: "storage_tank", "building:levels": "4" }, geometry: square(45.274, -66.066, 0.0003) }, house = { id: 8, tags: { building: "house" }, geometry: square(45.2745, -66.066, 0.0003) };
  assert.deepEqual([...plainTanks([tank, house], scan(125))], [7]);
  assert.deepEqual([tank.tags.height, tank.tags["building:material"], tank.tags["building:levels"]], ["12.5", "metal", undefined]);
  assert.deepEqual(house.tags, { building: "house" });
});

test("no trees grow on the container yard or the Harbour Bridge, but they do in King's Square", () => {
  assert.deepEqual([{ lat: 45.2635, lon: -66.067 }, { lat: 45.2692, lon: -66.0747 }, { lat: 45.2733, lon: -66.0565 }].map(canGrow), [false, false, true]);
});

test("a known tower gets its color, with its parts, and no other building does", () => {
  const tower = { type: "way", id: 7, tags: { building: "yes" } }, other = { type: "relation", id: 7, tags: { building: "yes" } }, part = { id: 701, tags: { "building:part": "yes" } };
  looked([tower, other], [part], { w7: ["#aca08e", "concrete"] });
  assert.deepEqual([tower, part, other].map((b) => b.tags["building:colour"]), ["#aca08e", "#aca08e", undefined]);
});
