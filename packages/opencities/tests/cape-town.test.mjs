import assert from "node:assert/strict";
import test from "node:test";
import { evenCliffs, falseLight, upslope } from "../src/builder/capetown.mjs";
import { raisesPeaks } from "../src/builder/records.mjs";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { withLook } from "../src/look.mjs";
import { lookOf } from "../src/engine/styles.ts";

test("the city stands on bare ground, and the mountain keeps the world's heights", () => {
  assert.equal(upslope(10), 0);
  assert.equal(upslope(60), 0);
  assert.equal(upslope(120), 1);
  assert.equal(upslope(1000), 1);
  assert.ok(upslope(80) < upslope(100));
});

test("only Cape Town raises its summits in a city, and only it and Diamond Head show the whole photo above a height", () => {
  assert.ok(raisesPeaks([-33.928, 18.42]));
  assert.ok(!raisesPeaks([48.8566, 2.3522]));
  assert.ok(!raisesPeaks([-22.95, -43.2]));
  const root = new URL("../../../places/", import.meta.url), folders = readdirSync(root, { withFileTypes: true }).filter((c) => c.isDirectory()).flatMap((c) => readdirSync(new URL(`${c.name}/`, root), { withFileTypes: true }).filter((p) => p.isDirectory()).map((p) => `${c.name}/${p.name}`));
  const raised = folders.filter((f) => { const folder = fileURLToPath(new URL(`${f}/`, root)); return existsSync(join(folder, "place.json")) && lookOf(withLook(folder, JSON.parse(readFileSync(join(folder, "place.json"), "utf8")))).open !== undefined; });
  assert.deepEqual(raised, ["us/honolulu", "za/cape-town"]);
});

test("false black and white on the cliffs take the color around them, and nothing else changes", async () => {
  const size = 200, box = [18.40, -33.97, 18.42, -33.95], ground = [90, 100, 70], data = Buffer.alloc(size * size * 3), at = (x, y) => (y * size + x) * 3, set = (x, y, v) => v.forEach((q, c) => { data[at(x, y) + c] = q; });
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) set(x, y, ground);
  for (let y = 100; y < 104; y++) for (let x = 100; x < 104; x++) set(x, y, x < 102 ? [0, 0, 0] : [255, 255, 250]);
  const out = await evenCliffs(data, size, box), dark = out[at(100, 101) + 1], pale = out[at(103, 101) + 1];
  assert.ok(dark > 65 && dark < 95, `${dark}`);
  assert.ok(pale > 100 && pale < 130, `${pale}`);
  assert.deepEqual([...out.subarray(at(20, 20), at(20, 20) + 3)], ground);
  assert.equal(falseLight(100), 0);
  // The same spots in the city stay as they are.
  assert.deepEqual(await evenCliffs(data, size, [18.41, -33.94, 18.43, -33.92]), data);
});
