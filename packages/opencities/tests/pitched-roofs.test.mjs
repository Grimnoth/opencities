import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkPlace } from "../src/check.mjs";
import { CONTRIBUTED } from "../src/engine/data.ts";
import { partGeometry, ROOF } from "../src/engine/parts.ts";

// 10 m from west to east and 14 m from south to north, 10 m high with a ridge along the middle and gutters at 6 m.
const ring = [0, 0, 20, 0, 20, 28, 0, 28], house = (roof, group = 1, turn = 0) => [20, 0, roof, 8, turn, 4, "", "#8a4836", group, "w1", ...ring];
/** Every corner, as where it is, what its wall or roof says, and what it belongs to. */
const corners = (parts) => { const g = partGeometry(parts, () => 0, () => 0), [p, w, b] = ["position", "aWall", "aBuild"].map((k) => g.attributes[k].array); return Array.from({ length: p.length / 3 }, (_, i) => ({ x: p[i * 3], up: p[i * 3 + 1], y: -p[i * 3 + 2], u: w[i * 2], v: w[i * 2 + 1], facade: b[i * 4 + 2], tall: b[i * 4 + 3] })); };
const least = (list, k) => Math.min(...list.map((c) => c[k])), most = (list, k) => Math.max(...list.map((c) => c[k]));

test("a generated roof below its section base warns once without failing the place", (t) => {
  const at = mkdtempSync(join(tmpdir(), "roof-fit-")), folder = join(at, "us/hanover"), file = join(folder, "scene.json");
  const from = process.cwd();
  t.after(() => { process.chdir(from); rmSync(at, { recursive: true, force: true }); });
  process.chdir(fileURLToPath(new URL("../../..", import.meta.url)));
  cpSync("places/us/hanover", folder, { recursive: true });
  const scene = JSON.parse(readFileSync(file, "utf8")), before = checkPlace(folder);
  const section = (top, base, roof, rise) => [top, base, roof, rise, ...house(roof).slice(4)];
  scene.parts = [section(20, 12, ROOF.gable, 8), section(20, 0, 0, 200), section(20, 14, ROOF.gable, 8), section(18.2, 0, ROOF.slope, 23)];
  writeFileSync(file, JSON.stringify(scene));
  const { bad, over } = checkPlace(folder);
  assert.deepEqual(bad, before.bad);
  assert.equal(over.length, before.over.length + 1);
  assert.match(over.at(-1), /2 roof sections.*w1.*parts\[3\].*2\.4 m/);
});

test("a pitched roof reaches past the walls, and a contributor's own shape doesn't", () => {
  for (const roof of [1, 3]) {
    const roofs = corners([house(roof)]).filter((c) => c.v < 0);
    assert.ok(least(roofs, "x") < -0.3 && most(roofs, "x") > 10.3 && least(roofs, "x") > -0.6, `roof ${roof}: ${least(roofs, "x")}`);
    assert.ok(least(roofs, "up") < 5.9 && least(roofs, "up") > 5.2);
    const own = corners([house(roof, CONTRIBUTED + 5)]).filter((c) => c.v < 0);
    assert.deepEqual([least(own, "x"), most(own, "x"), least(own, "up")], [0, 10, 6]);
  }
});

test("a slope doesn't reach past its ridge, or into the rest of its house", () => {
  // Two slopes of one house, each its own section, meet at a ridge at x = 5.
  const west = [20, 0, 4, 8, 270, 4, "", "", 1, "w1", 0, 0, 10, 0, 10, 28, 0, 28], east = [20, 0, 4, 8, 90, 4, "", "", 1, "w1", 10, 0, 20, 0, 20, 28, 10, 28], alone = corners([west]).filter((c) => c.v < 0);
  assert.equal(most(alone, "x"), 5);
  assert.ok(most(alone, "up") > 9.9 && most(alone, "up") <= 10);
  assert.ok(most(corners([west, east]).filter((c) => c.v < 0), "up") <= 10);
});

test("a roof says how far each corner is below its ridge and above its gutter, and a flat one says nothing", () => {
  const roofs = corners([house(3)]).filter((c) => c.v < 0), [low, high] = [least(roofs, "up"), most(roofs, "up")];
  assert.ok(high - low > 4);
  for (const c of roofs) assert.ok(Math.abs(c.u - (high - c.up)) < 1e-4 && Math.abs(-1 - c.v - (c.up - low)) < 1e-4);
  assert.ok(corners([[12, 0, 0, 0, 0, 4, "", "", 1, "w1", ...ring]]).filter((c) => c.v < 0).every((c) => c.u === 0 && c.v === -1));
});

test("floors end at the gutter, and a gable has its own small windows", () => {
  const walls = corners([house(3)]).filter((c) => c.v >= 0), panes = walls.filter((c) => c.facade === 1);
  assert.ok(walls.filter((c) => c.facade !== 1).every((c) => c.tall === 6));
  // One on each side of the ridge, at both ends of the house, all of them under the roof.
  assert.equal(panes.length, 16);
  for (const c of panes) assert.ok(c.up > 6 && c.up < 10 - (Math.abs(c.x - 5) * 4) / 5 && (c.y < 0 || c.y > 14));
  // A blank wall stays blank.
  assert.equal(corners([[20, 0, 3, 8, 0, 3, "", "", 1, "w1", ...ring]]).filter((c) => c.facade === 1).length, 0);
});
