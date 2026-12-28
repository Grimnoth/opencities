import assert from "node:assert/strict";
import test from "node:test";
import { caughtUp } from "../src/engine/prepare.ts";

/** A graphics chip that is done after it was asked a number of times. */
const chip = (busy, { lost = false, fence = {} } = {}) => { const calls = []; return { calls, SIGNALED: 1, fenceSync: () => { calls.push("fence"); return fence; }, flush: () => calls.push("flush"), getSyncParameter: () => { calls.push("ask"); return busy-- > 0 ? 0 : 1; }, isContextLost: () => lost, deleteSync: () => calls.push("gone") }; };

test("a photo waits until the graphics chip has drawn what came before", async () => {
  const gl = chip(3);
  await caughtUp(gl);
  assert.deepEqual(gl.calls, ["fence", "flush", "ask", "ask", "ask", "ask", "gone"]);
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
