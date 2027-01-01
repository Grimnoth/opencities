import assert from "node:assert/strict";
import test from "node:test";
import { bringIn } from "../src/engine/squares.ts";

test("visible blocks finish before small details without holding the first draw", async () => {
  const spots = Array.from({ length: 6 }, (_, i) => ({ key: String(i), box: [0, 600 * i, 80, 600 * i + 80] }));
  const order = [];
  let drawn;
  const firstDraw = new Promise(resolve => { drawn = resolve; });
  const city = bringIn({
    spots, firstDraw, focusFirst: [0, 0], eye: () => ({ x: 0, z: 0, angle: 0, half: 1 }),
    load: async key => ({ key, s: true }),
    steps: spot => [() => order.push(spot.key)],
    small: rows => [() => order.push("detail " + rows.key)],
  });
  await city.opening;
  assert.deepEqual(order, ["0", "1", "2", "3"]);
  assert.equal(city.covered(), false);
  drawn();
  await city.whole;
  assert.equal(order.length, 12);
  assert.deepEqual(order.slice(0, 6), spots.map(s => s.key));
  assert.equal(city.covered(), true);
});

test("a still viewer gets a frame when coverage changes without more geometry", async () => {
  let frames = 0;
  const city = bringIn({
    spots: [], eye: () => ({ x: 0, z: 0, angle: 0, half: 1 }),
    firstDraw: Promise.resolve(), onCovered: () => { frames++; },
  });
  await city.whole;
  assert.equal(frames, 1);
});

test("closing before the first draw settles the stream without revealing it", async () => {
  const city = bringIn({
    spots: [], eye: () => ({ x: 0, z: 0, angle: 0, half: 1 }),
    firstDraw: new Promise(() => {}), onCovered: () => assert.fail("closed"),
  });
  await city.opening;
  city.stop();
  assert.deepEqual(await city.whole, []);
  assert.equal(city.busy(), false);
  assert.equal(city.covered(), false);
});

test("a square that is still on its way holds up only its own part of the opening", async () => {
  const spots = Array.from({ length: 7 }, (_, i) => ({ key: String(i), box: [0, 600 * i, 80, 600 * i + 80] })), order = [], here = {}, wait = () => new Promise((r) => setTimeout(r, 5));
  let drawn;
  const city = bringIn({
    spots, focusFirst: [0, 0], firstDraw: new Promise((r) => { drawn = r; }), eye: () => ({ x: 0, z: 0, angle: 0, half: 1 }),
    load: (key) => new Promise((done, fail) => { here[key] = (ok = true) => (ok ? done({ key }) : fail(new Error("gone"))); }),
    steps: (spot) => [() => order.push(spot.key)],
  });
  await wait();
  // A far one is here first, but the nearest four come before it.
  here[5](); here[2](); await wait();
  assert.deepEqual(order, ["2"]);
  here[0](); here[3](); here[1](false);
  await city.opening;
  assert.deepEqual(order, ["2", "0", "3"]);
  drawn(); await wait();
  assert.deepEqual(order.slice(3), ["5"]);
  here[4](); here[6]();
  assert.deepEqual((await city.whole).map((s) => s.key), ["1"]);
  assert.deepEqual(order, ["2", "0", "3", "5", "4", "6"]);
});

test("the first view isn't whole until what was built can be drawn", async () => {
  let handedOver, waits = 0;
  const ready = new Promise(resolve => { handedOver = resolve; });
  const city = bringIn({
    spots: [], eye: () => ({ x: 0, z: 0, angle: 0, half: 1 }),
    firstDraw: Promise.resolve(), settled: () => { waits++; return ready; },
  });
  await city.opening;
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.equal(city.covered(), false);
  handedOver();
  await city.whole;
  assert.equal(city.covered(), true);
  assert.equal(waits, 2, "and the whole map waits too");
});
