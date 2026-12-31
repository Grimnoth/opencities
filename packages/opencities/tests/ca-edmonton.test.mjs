import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY } from "../src/builder/scotland.mjs";
import { filesIn, meters, onGround, overruled, toCity } from "../src/builder/cities/ca-edmonton.mjs";

test("Edmonton's own grid is found from latitude and longitude", () => {
  // The corner of square 000_037, from the City's list of squares.
  const [e, n] = toCity(53.50591271347719, -113.71739340017018);
  assert.ok(Math.abs(e - 18749) < 0.01 && Math.abs(n - 5930368) < 0.01);
});

test("a file in a zip too big for the usual kind is found by its longer numbers", () => {
  const name = Buffer.from("BareEarth/be_000_037.tif"), b = Buffer.alloc(46 + name.length + 12);
  b.writeUInt32LE(0x02014b50, 0); b.writeUInt32LE(500, 20); b.writeUInt32LE(900, 24); b.writeUInt16LE(name.length, 28); b.writeUInt16LE(12, 30); b.writeUInt32LE(0xffffffff, 42);
  name.copy(b, 46); b.writeUInt16LE(1, 46 + name.length); b.writeUInt16LE(8, 48 + name.length); b.writeBigUInt64LE(26_726_898_161n, 50 + name.length);
  assert.deepEqual(filesIn(b).get("be_000_037.tif"), { full: 900, bytes: 500, start: 26_726_898_161 });
});

test("25 heights become the middle one, and a wire over them doesn't count", () => {
  const fine = 5, b = Buffer.alloc(8 + 100 + 20 + 2 + 7 * 12), at = 8 + 100 + 20;
  b.write("II", 0, "latin1"); b.writeUInt16LE(42, 2); b.writeUInt32LE(at, 4);
  for (let k = 0; k < 25; k++) b.writeFloatLE(k < 5 ? 690 : 668.04, 8 + k * 4);
  for (let y = 0; y < 5; y++) b.writeUInt32LE(8 + y * 20, 108 + y * 4);
  b.writeUInt16LE(6, at);
  [[256, fine], [257, fine], [258, 32], [259, 1], [278, 1], [273, 108]].forEach(([tag, v], i) => { const k = at + 2 + i * 12; b.writeUInt16LE(tag, k); b.writeUInt16LE(4, k + 2); b.writeUInt32LE(1, k + 4); b.writeUInt32LE(v, k + 8); });
  assert.deepEqual([...meters(b, fine)], [6680]);
});

test("the scan overrules a planned tower's height, and leaves a true one alone", () => {
  const center = [53.5, -113.5], half = 50, n = 100, up = new Int16Array(n * n).fill(150), M = 111320, kx = M * Math.cos((53.5 * Math.PI) / 180);
  const square = [[-10, -10], [10, -10], [10, 10], [-10, 10]].map(([x, y]) => ({ lat: center[0] + y / M, lon: center[1] + x / kx }));
  const plan = { id: 1, tags: { height: "142", "building:levels": "42" }, geometry: square }, part = { id: 2, tags: { height: "142", "building:part": "yes" }, geometry: square }, real = { id: 3, tags: { height: "16" }, geometry: square };
  assert.equal(overruled([plan, part, real], { up, n, half, center }).length, 2);
  assert.deepEqual([plan.tags, part.tags.height, real.tags.height], [{}, "15.0", "16"]);
});

test("a road that the map calls a bridge, but lies on solid ground, keeps the ground's height", () => {
  const n = 20, ground = { n, up: new Int16Array(n * n).fill(6300) }, top = { n, up: new Int16Array(n * n).fill(6301) };
  assert.equal(onGround(ground, top, 0, 0), 630);
  // A hole in the scan at the spot itself, with ground all around it.
  const hole = Int16Array.from(ground.up); hole[(n / 2) * n + n / 2] = EMPTY;
  assert.equal(onGround({ n, up: hole }, top, 0, 0), null);
  top.up.fill(6360);
  assert.equal(onGround(ground, top, 0, 0), null);
});
