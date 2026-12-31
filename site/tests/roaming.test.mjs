import assert from "node:assert/strict";
import { test } from "node:test";
import { closes, LAYERS, picked, wayTo } from "../src/lib/roaming.ts";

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

test("when what someone picked can't load, the menu goes back to what they still have", async () => {
  const latest = { current: 0 }, fails = async () => { throw new Error("offline"); };
  let way = "walk";
  assert.equal(await picked(latest, async () => {}, () => { way = "bike"; }), "idle");
  assert.equal(way, "walk");
  assert.equal(await picked(latest, fails, () => { way = "bike"; }), "failed");
  assert.equal(way, "bike");
  // They picked something else while it loaded, so the older one changes nothing, whether it loads or not.
  for (const end of [async () => {}, fails]) {
    let go;
    const slow = picked(latest, () => new Promise((done) => { go = done; }).then(end), () => { way = "coupe"; });
    assert.equal(await picked(latest, async () => {}, () => {}), "idle");
    go();
    assert.equal(await slow, null);
    assert.equal(way, "bike");
  }
});
