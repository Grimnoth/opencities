import assert from "node:assert/strict";
import { test } from "node:test";
import { closes, LAYERS, wayTo } from "../src/lib/roaming.ts";

test("someone in avatar mode travels to the city they choose, and the map opens anew only without them", () => {
  const here = "us/boston";
  assert.equal(wayTo("jp/tokyo", { roaming: true, here, connected: true }), "travel");
  assert.equal(wayTo(here, { roaming: true, here, connected: true }), "stay");
  assert.equal(wayTo(here, { roaming: true, here, connected: false }), "stay");
  // The list of maps is still on its way, so the next city opens and they start there.
  assert.equal(wayTo("jp/tokyo", { roaming: true, here, connected: false }), "open");
  assert.equal(wayTo("jp/tokyo", { roaming: false, here, connected: true }), "open");
});

test("Escape closes one thing at a time and never ends avatar mode", () => {
  const open = Object.fromEntries(LAYERS.map((x) => [x, true])), closed = [];
  for (let x; (x = closes(open)); ) { closed.push(x); open[x] = false; }
  assert.deepEqual(closed, [...LAYERS]);
  assert.equal(closed.at(-1), "full");
  assert.equal(closes({}), null);
});
