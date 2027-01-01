import assert from "node:assert/strict";
import test from "node:test";
import { awaited, caughtUp, drawing, handed, prepare, shown, taking } from "../src/engine/prepare.ts";

/** A graphics chip that is done after it was asked a number of times. */
const chip = (busy, { lost = false, fence = {} } = {}) => { const calls = []; return { calls, UNSIGNALED: 0, SIGNALED: 1, fenceSync: () => { calls.push("fence"); return fence; }, flush: () => calls.push("flush"), getSyncParameter: () => { calls.push("ask"); return busy-- > 0 ? 0 : 1; }, isContextLost: () => lost, deleteSync: () => calls.push("gone") }; };

test("a photo waits until the graphics chip has drawn what came before", async () => {
  const gl = chip(3);
  await caughtUp(gl);
  assert.deepEqual(gl.calls, ["fence", "flush", "ask", "ask", "ask", "ask", "gone"]);
});
test("a picture drawn meanwhile is waited for too", async () => {
  const gl = chip(2), done = caughtUp(gl);
  drawing(gl);
  await done;
  assert.equal(gl.calls.filter((c) => c === "fence").length, 2);
});
test("a chip that gets a new picture during every wait is waited for twice at most", async () => {
  const gl = chip(0), ask = gl.getSyncParameter, since = performance.now();
  gl.getSyncParameter = () => { drawing(gl); return ask(); };
  await caughtUp(gl);
  assert.equal(gl.calls.filter((c) => c === "fence").length, 2);
  assert.ok(performance.now() - since < 1000, "and not until the time is up");
  assert.equal(awaited(gl), false);
});
test("the map knows while something waits for the graphics chip", async () => {
  const gl = chip(2);
  assert.equal(awaited(gl), false);
  const both = [caughtUp(gl), caughtUp(gl)];
  assert.equal(awaited(gl), true);
  await Promise.all(both);
  assert.equal(awaited(gl), false);
});
test("it never waits forever, nor for a chip that is gone", async () => {
  const since = performance.now(), busy = chip(Infinity);
  await caughtUp(busy, 60);
  assert.ok(performance.now() - since < 1000);
  assert.equal(busy.calls.at(-1), "gone");
  const lost = chip(Infinity, { lost: true });
  await caughtUp(lost);
  assert.ok(!lost.calls.includes("ask"));
  await caughtUp(chip(0, { fence: null }));
});

test("street preparation lets the browser finish the frame before continuing", async (t) => {
  const { streetFrame } = await import("../src/engine/prepare.ts");
  let frame, continued = false;
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const done = streetFrame((draw) => { frame = draw; return 1; }, () => assert.fail("frame already ran")).then(() => { continued = true; });
  t.mock.timers.tick(1);
  await Promise.resolve();
  assert.equal(continued, false);
  frame(0);
  await Promise.resolve();
  assert.equal(continued, false);
  t.mock.timers.tick(1);
  await done;
  t.mock.timers.tick(1000);
  assert.equal(continued, true);
});

test("street preparation releases a frame that never arrives in a hidden tab", async (t) => {
  const { streetFrame } = await import("../src/engine/prepare.ts");
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const cancelled = [];
  const done = streetFrame(() => 42, (id) => cancelled.push(id));
  t.mock.timers.tick(100);
  await done;
  assert.deepEqual(cancelled, [42]);
});

test("a program is asked about only once the graphics chip has nothing left to draw", async () => {
  let left = 3, fences = 0;
  const gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, UNSIGNALED: 0, SIGNALED: 3, fenceSync: () => (fences++, {}), flush() {}, isContextLost: () => false, getSyncParameter: () => (left-- > 1 ? 0 : 3), deleteSync() {} };
  const asked = [], program = (name) => ({ name, isReady: () => name !== "late", getUniforms: () => asked.push([name, left <= 0]) });
  const renderer = { info: { programs: [program("a"), program("b"), program("late")] }, compileAsync: async () => {}, getContext: () => gl };
  await prepare(renderer, null, null, null, () => false);
  assert.deepEqual(asked, [["a", true], ["b", true]]);
  assert.equal(fences, 1, "quick answers need no second wait");
  await prepare(renderer, null, null, null, () => false);
  assert.equal(asked.length, 2, "and nobody asks twice");
  await prepare({ ...renderer, info: { programs: [program("c")] } }, null, null, null, () => true);
  assert.equal(asked.length, 2, "a closed map asks nothing");
});

test("the map knows while the graphics chip takes in a photo, without waiting for the answer", () => {
  const gl = chip(2);
  assert.equal(taking(gl), false, "nothing was handed over");
  handed(gl);
  assert.deepEqual([taking(gl), taking(gl), taking(gl)], [true, true, false]);
  assert.equal(gl.calls.at(-1), "gone");
  const lost = chip(9, { lost: true });
  handed(lost);
  assert.equal(taking(lost), false, "a chip that is gone holds nothing up");
  const none = chip(9, { fence: null });
  handed(none);
  assert.equal(taking(none), false);
});

test("a fence from before the graphics chip was lost and came back holds nothing up", async () => {
  const gl = { ...chip(9), getSyncParameter: () => null }, since = performance.now();
  handed(gl);
  assert.equal(taking(gl), false);
  await caughtUp(gl);
  assert.ok(performance.now() - since < 1000);
});

test("the next part waits for a picture, also when the map skips some", async () => {
  const gl = chip(0);
  let frames = 0, woken = 0;
  await shown(gl, () => { woken++; }, () => false, 5000, async () => { assert.ok(!gl.calls.includes("fence"), "nothing is asked before the picture"); if (++frames === 4) drawing(gl); });
  assert.equal(frames, 4);
  assert.equal(woken, 1);
  assert.ok(gl.calls.includes("fence"), "then it waits for the graphics chip");
});
test("it doesn't wait for a picture that never comes", async () => {
  const gl = chip(0), since = performance.now(), frame = () => new Promise((r) => setTimeout(r, 5));
  await shown(gl, () => {}, () => true, 5000, frame);
  assert.ok(!gl.calls.includes("fence"), "a map that rests is left alone");
  await shown(gl, () => {}, () => false, 40, frame);
  assert.ok(performance.now() - since < 1000);
});
