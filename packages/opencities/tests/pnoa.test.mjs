import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chooseRoof, localHeight, readValenciaTiles, roofHeight } from "../src/builder/cities/es-valencia.mjs";
import { readGrid } from "../src/builder/pnoa.mjs";

const ring = [[10, 20], [20, 20], [20, 30], [10, 30]];
const grid = (values) => ({ west: 10, north: 30, step: 2.5, rows: Array.from({ length: 4 }, (_, j) => values.slice(4 * j, 4 * j + 4)) });

test("IGN rows start in the north and must be complete", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "pnoa-")), path = join(dir, "roof.asc");
  t.after(() => rmSync(dir, { recursive: true }));
  const header = "ncols 4\nnrows 8\nxllcorner 10\nyllcorner 10\ncellsize 2.5\n";
  writeFileSync(path, header + "11 11 11 11\n".repeat(4) + "6 6 6 6\n".repeat(4));
  assert.equal(roofHeight(await readGrid(path), ring), 11);
  for (const data of ["<Exception/>", header + "0 0 0 0\n", header + "0 0 x 0\n"]) {
    writeFileSync(path, data);
    await assert.rejects(readGrid(path), /IGN grid/);
  }
});

test("roof heights ignore an isolated chimney and reject gaps, steps and narrow strips", () => {
  const flat = Array(16).fill(10.3);
  assert.equal(roofHeight(grid([...flat.slice(1), 32]), ring), 10.5);
  for (const h of [0, 18]) assert.equal(roofHeight(grid([...flat.slice(8), ...Array(8).fill(h)]), ring), null);
  assert.equal(roofHeight(grid(flat), [[11, 20], [14, 20], [14, 30], [11, 30]]), null);
});

test("the 2023 survey needs a local street and a consistent interior roof", () => {
  const empty = -32768;
  const read = (roof, ground) => localHeight((x, y) => [roof(x, y), ground(x, y)], ring);
  assert.equal(read(() => 442, () => 82), 36);
  assert.equal(read((x) => x === 10 ? 900 : 442, () => 82), 36);
  assert.equal(read(() => 442, () => empty), null);
  assert.equal(read((x) => x < 15 ? 442 : 310, () => 82), null);
  assert.equal(read((x) => x < 15 ? empty : 442, () => 82), null);
  assert.equal(read(() => 442, (x) => x < 15 ? 110 : 82), null);
  assert.equal(localHeight(() => undefined, ring), null);
});

test("prefer the newer flight and require agreement for large corrections", () => {
  assert.deepEqual(chooseRoof(8.5, 35, 36), { height: 36, survey: 2023 });
  assert.equal(chooseRoof(8.5, 31, 36), null);
  assert.equal(chooseRoof(8.5, null, 36), null);
  assert.deepEqual(chooseRoof(10, 11, null), { height: 11, survey: 2009 });
  assert.deepEqual(chooseRoof(10, 11, 12, "2018-03"), { height: 12, survey: 2023 });
  assert.equal(chooseRoof(10, 11, null, "2018"), null);
  assert.equal(chooseRoof(8.5, 35, 36, "2018"), null);
  assert.equal(chooseRoof(10, 11, 12, "2023"), null);
  assert.equal(chooseRoof(10, 11, 12, "unknown"), null);
});

test("the tile reader rejects an empty selection and a download error page", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "laz-"));
  t.after(() => rmSync(dir, { recursive: true }));
  await assert.rejects(readValenciaTiles(dir), /No 2023 Valencia/);
  for (const name of ["2022_VAL_726-4374_H30_NPC02", "2023_VAL_726-4374_H31_NPC02", "2023_VAL_726-4374_H30_NPC01", "2023_ALI_726-4374_H30_NPC02"]) {
    writeFileSync(join(dir, `PNOA_${name}.laz`), "unrelated");
  }
  await assert.rejects(readValenciaTiles(dir), /No 2023 Valencia/);
  writeFileSync(join(dir, "PNOA_2023_VAL_726-4374_H30_NPC02.laz"), "<html>Download failed</html>");
  await assert.rejects(readValenciaTiles(dir), /Expected a compressed LAS/);
});
