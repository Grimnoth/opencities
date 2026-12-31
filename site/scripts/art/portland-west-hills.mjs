// Run from the repository root after Pittock Mansion and its grounds.
// The survey uses the record order in Portland's trees.bin. Keep it stable
// because the viewer uses the index to vary the crown and lower branches.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { CONE, SPREADING, USUAL, shapeIn, tallOf } from "../../../packages/opencities/src/engine/tree-shapes.mjs";

const file = name => new URL("../../../places/us/portland/" + name, import.meta.url);
const { move, resize, add } = JSON.parse(readFileSync(new URL("portland-west-hills.json", import.meta.url)));
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const before = "0cf3fae30de9099d4346bdf4b704e5edfd4e15e29def79f158a0295ad3e38042";
const after = "2dcdfe53765f9e6065a55c499b90785b497b58ed896ebd74ea4bb25747a3a18e";
const trees = readFileSync(file("trees.bin")), place = readFileSync(file("place.json"), "utf8");
assert.equal(trees.length % 6, 0);
assert.equal(JSON.parse(place).counts.trees, trees.length / 6);

const original = 67753, count = original + add.length;
const prefix = trees.subarray(0, original * 6), extra = trees.subarray(original * 6);
const changed = "Portland trees changed. Match the survey to the new file first.";
assert.equal(prefix.length, original * 6, changed);
const inHills = (x, y) => x >= -12600 && x < -5200 && y >= 320 && y < 11400;
const out = Buffer.alloc(count * 6);
trees.copy(out, 0, 0, original * 6);
const used = new Set();

// Positions are half metres east and north. Heights are packed with the shape.
function put(i, x, y, height) {
  assert.ok([i, x, y, height].every(Number.isInteger));
  assert.ok(i >= 0 && i < count && !used.has(i));
  assert.ok(inHills(x, y));
  assert.ok([USUAL, CONE, SPREADING].includes(shapeIn(height)));
  assert.ok(tallOf(height) >= 80 && tallOf(height) < 590);
  used.add(i);
  out.writeInt16LE(x, 6 * i);
  out.writeInt16LE(y, 6 * i + 2);
  out.writeInt16LE(height, 6 * i + 4);
}

// Only the small stand at Pittock moves existing centres. Across the ridge
// the survey supplies just the index and new packed height of each tree.
for (const [i, x, y, h] of move) {
  assert.ok(i < original && x >= -6460 && x < -5980 && y >= 820 && y < 1406);
  put(i, x, y, h);
}
for (const [i, h] of resize) {
  assert.ok(i >= 0 && i < original);
  put(i, trees.readInt16LE(6 * i), trees.readInt16LE(6 * i + 2), h);
}
for (const [j, [x, y, h]] of add.entries()) put(original + j, x, y, h);

// Another park may have appended trees since the survey. Keep their slots
// and only accept the exact original or the complete, already applied survey.
assert.equal(digest(out), after, changed);
const revised = out.subarray(0, prefix.length), additions = out.subarray(prefix.length);
const applied = prefix.equals(revised);
if (!applied) assert.equal(digest(prefix), before, changed);

let found = false;
for (let i = 0; i < extra.length; i += 6) {
  if (!inHills(extra.readInt16LE(i), extra.readInt16LE(i + 2))) continue;
  assert.ok(applied && !found && extra.subarray(i, i + additions.length).equals(additions), changed);
  found = true;
  i += additions.length - 6;
}
assert.equal(found, applied, changed);

if (!applied) {
  const result = Buffer.concat([revised, extra, additions]);
  const updated = place.replace(/"trees":\s*\d+\b/, '"trees": ' + result.length / 6);
  assert.equal(JSON.parse(updated).counts.trees, result.length / 6);
  writeFileSync(file("trees.bin"), result);
  writeFileSync(file("place.json"), updated);
}
console.log(move.length, "moved,", resize.length, "resized,", add.length, "added,", (trees.length / 6) + (applied ? 0 : add.length), "trees in Portland");
