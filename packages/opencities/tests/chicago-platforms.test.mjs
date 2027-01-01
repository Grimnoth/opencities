import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { platformSigns, POST } from "../src/engine/chicago-stations.ts";
import { footingOf } from "../src/engine/footing.ts";
import { chicagoPlatforms } from "../src/engine/chicago-platforms.ts";
import { buildRails } from "../src/engine/rails.ts";

const chicago = (file) => JSON.parse(readFileSync(new URL(`../../../places/us/chicago/${file}.json`, import.meta.url)));
const rails = chicago("rails"), { center } = chicago("place");

test("Chicago draws the sign sheet in order across turns and stops if the city closes", async (t) => {
  const labels = [], turns = [];
  const ctx = {
    save() {}, restore() {}, translate() {}, beginPath() {}, rect() {}, clip() {}, fillRect() {},
    measureText: () => ({ width: 100 }), fillText: (name) => labels.push(name),
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => { delete globalThis.document; });
  const expected = new Map(platformSigns(rails, center).map((s) => [[s.name, ...s.lines].join("|"), s.name]));
  const made = await chicagoPlatforms(rails, center, async () => { turns.push(labels.length); });
  t.after(() => made.dispose());
  assert.deepEqual(labels, [...expected.values()]);
  assert.ok(new Set(turns.filter((n) => n > 0 && n < labels.length)).size >= 2);

  labels.length = 0;
  let closed = false;
  const rest = async () => { if (labels.length) closed = true; };
  const result = await buildRails({ ...rails, tracks: [] }, () => 0, { defines: {}, uniforms: {} }, rest, "us", undefined,
    { id: "us/chicago", center, roads: [], closed: () => closed });
  assert.ok(labels.length > 0 && labels.length < expected.size);
  assert.equal(result, null);
});

test("Green Line platforms have one sign each, with only the services on their side of the Loop", () => {
  const signs = platformSigns(rails, center), at = (name) => signs.filter((s) => s.name === name);
  const green = signs.filter((s) => s.lines.includes("Green"));
  assert.deepEqual(green.map((s) => s.name).sort(), [
    "35th-Bronzeville-IIT", "Adams/Wabash", "Adams/Wabash", "Ashland", "Ashland", "Cermak-McCormick Place",
    "Clark/Lake", "Clark/Lake", "Clinton", "Clinton", "Damen", "Damen", "Morgan", "Morgan", "Roosevelt",
    "Washington/Wabash", "Washington/Wabash",
  ]);
  const inner = ["Green", "Orange", "Pink", "Purple"], outer = ["Green", "Brown"];
  for (const name of ["Washington/Wabash", "Adams/Wabash"]) {
    assert.deepEqual(at(name).sort((a, b) => a.x - b.x).map((s) => s.lines), [inner, outer]);
  }
  assert.deepEqual(at("Clark/Lake").sort((a, b) => a.z - b.z).map((s) => s.lines), [outer, inner]);
  assert.deepEqual(at("Roosevelt")[0].lines, ["Green", "Orange"]);
  assert.deepEqual(at("State/Lake"), []);
  assert.deepEqual(at("Damen").map((s) => s.lines.join()).sort(), ["Blue", "Blue", "Green", "Green", "Pink"]);
});

test("both supports meet the platform, including on Clinton's slope", () => {
  const platforms = footingOf({ tracks: [], platforms: rails.platforms });
  for (const s of platformSigns(rails, center)) {
    for (const [offset, base] of [[-POST, s.left], [POST, s.right]]) {
      const deck = platforms.ground(s.x + s.dx * offset, s.z + s.dz * offset);
      assert.ok(Math.abs(deck - base) < 0.001, s.name);
    }
  }
});

test("Morgan needs a visible CTA call beside the platform, not a passing or crossing train", () => {
  const platform = [-600, 30, 78, 1200, 0, 0, 0, 35, 0, -1200, 0, 0];
  const call = { name: "Green", line: [-900, 0, 70, 1800, 0, 0], long: 180, stops: [[145, 20]], hidden: [] };
  const find = (...routes) => platformSigns({ platforms: [platform], routes }, [41.8856, -87.65153]);
  const back = { ...call, name: "Pink", line: [900, 0, 70, -1800, 0, 0] };
  assert.deepEqual(find(call, back, call).map((s) => [s.name, ...s.lines]), [["Morgan", "Green", "Pink"]]);
  assert.deepEqual(find({ ...call, name: "UP-N" }, { ...call, stops: [] }, { ...call, hidden: [[100, 180]] },
    { ...call, line: [0, -900, 70, 0, 1800, 0] }, { ...call, line: [-900, 0, 0, 1800, 0, 0] }), []);
});
