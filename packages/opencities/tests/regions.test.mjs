import assert from "node:assert/strict";
import { test } from "node:test";
import { createAreaWindow } from "../src/engine/area-window.ts";

const at = (x) => [0, x / 111320], map = (id, x, reach = 1200) => ({ id, center: at(x), reach });

test("roaming starts from the map that is already open, and never loads it again", async () => {
  const loads = [], released = [];
  const window = createAreaWindow({ areas: [map("a", 0), map("b", 2000)], first: { id: "a", value: "open" }, load: async (id) => { loads.push(id); return id; }, release: (v) => released.push(v), change() {} });
  window.update(at(0));
  await new Promise(setImmediate);
  assert.deepEqual(loads, []);
  window.update(at(600), at(1400));
  await new Promise(setImmediate);
  assert.deepEqual(loads, ["b"]);
  assert.equal(window.current().value, "open");
  window.update(at(1190));
  assert.equal(window.current().id, "b");
  assert.deepEqual(released, []);
});

test("a city that failed once is loaded again when someone chooses it again", async () => {
  let down = true;
  const loads = [], window = createAreaWindow({ areas: [map("a", 0), map("far", 90000)], first: { id: "a", value: "a" }, load: async (id) => { loads.push(id); if (down) throw new Error("offline"); return id; }, release() {}, change() {} });
  const go = async () => { window.retry(); window.update(at(90000)); await new Promise(setImmediate); };
  await go();
  assert.equal(window.status().failed, "far");
  // They stay where they are, and the connection comes back.
  window.update(at(0));
  down = false;
  await go();
  assert.equal(window.current().id, "far");
  assert.deepEqual(loads, ["far", "far"]);
});
