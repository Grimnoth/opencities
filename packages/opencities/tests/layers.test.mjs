import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkLayers, dueLayers, fillLayers, LAYERS, layersOfNew, noteCommand } from "../src/builder/layers.mjs";

const quiet = () => {}, ids = (list) => list.map((l) => l.id);
/** A town in a folder of its own, and layers that only say that they ran. */
function town(place = {}) {
  const folder = mkdtempSync(join(tmpdir(), "layers-")), ran = [];
  writeFileSync(join(folder, "place.json"), JSON.stringify({ id: "us/town", kind: "city", center: [0, 0], ...place }));
  const run = (id, file, fail) => async () => { ran.push(id); if (fail?.()) throw new Error("the service is busy"); if (file) writeFileSync(join(folder, file), "{}"); };
  return { folder, ran, run, notes: () => JSON.parse(readFileSync(join(folder, "layers.json"), "utf8")), done: () => rmSync(folder, { recursive: true }) };
}

test("a layer that found nothing is noted, so nobody is asked about it again", async () => {
  const t = town(), layers = [{ id: "stairs", file: "stairs.json", run: t.run("stairs") }, { id: "solar", file: "solar.json", run: t.run("solar", "solar.json") }];
  writeFileSync(join(t.folder, "solar.json"), "{}");
  assert.deepEqual(ids(dueLayers(t.folder, layers)), ["stairs"], "solar's file says that it was made before there were notes");
  assert.equal(await fillLayers([t.folder], quiet, { list: true }, layers), true);
  assert.deepEqual([t.ran, existsSync(join(t.folder, "layers.json"))], [[], false], "a list changes nothing");
  assert.equal(await fillLayers([t.folder], quiet, {}, layers), true);
  assert.deepEqual([t.ran, t.notes(), ids(dueLayers(t.folder, layers))], [["stairs"], { stairs: 1 }, []]);
  layers[1].version = 2;
  assert.deepEqual(ids(dueLayers(t.folder, layers)), ["solar"], "a new version is due everywhere");
  t.done();
});

test("a new place gets every layer, and one that fails stays due and stops nothing", async () => {
  let busy = true;
  const t = town({ kind: "park" }), layers = [
    { id: "street", file: "street.json", run: t.run("street", "street.json", () => busy) }, { id: "signs", file: "signs.json", fits: (p) => p.kind === "city", run: t.run("signs") },
    { id: "stairs", file: "stairs.json", run: t.run("stairs") }, { id: "tree-shapes", unnoted: "made", inNew: true, trees: true, run: t.run("tree-shapes") }];
  writeFileSync(join(t.folder, "street.json"), "from the last time");
  assert.deepEqual(await layersOfNew(t.folder, quiet, {}, layers), ["street"]);
  assert.deepEqual([t.ran, t.notes()], [["street", "stairs"], { street: 0, stairs: 1, "tree-shapes": 1 }]);
  assert.deepEqual(ids(dueLayers(t.folder, layers)), ["street"], "although its old file is still there");
  busy = false;
  assert.equal(await fillLayers([t.folder], quiet, {}, layers), true);
  assert.deepEqual(dueLayers(t.folder, layers), []);
  t.done();
});

test("a layer that doesn't fit yet is due once it does", () => {
  let drawn = false;
  const t = town(), layers = [{ id: "postboxes", file: "postboxes.json", fits: () => drawn, run: quiet }];
  noteCommand(t.folder, "postboxes", layers);
  assert.deepEqual([dueLayers(t.folder, layers), existsSync(join(t.folder, "layers.json"))], [[], false]);
  drawn = true;
  assert.deepEqual(ids(dueLayers(t.folder, layers)), ["postboxes"]);
  noteCommand(t.folder, "postboxes", layers);
  assert.deepEqual(dueLayers(t.folder, layers), []);
  t.done();
});

test("trees that were made again get their famous ones and their woods again", async () => {
  const t = town({ woods: [] }), layers = [{ id: "pools", file: "pools.json", run: t.run("pools") }, ...["tree-shapes", "famous-trees", "woods"].map((id) => ({ id, unnoted: "made", trees: true, ...(id === "famous-trees" && { fits: (p) => p.famousTrees }), run: t.run(id) }))];
  await fillLayers([t.folder], quiet, {}, layers);
  assert.deepEqual(t.ran, ["pools"], "a place from before the notes keeps its trees");
  layers[1].version = 2;
  await fillLayers([t.folder], quiet, {}, layers);
  assert.deepEqual(t.ran, ["pools", "tree-shapes", "woods"]);
  t.done();
});

test("only layers that exist can be asked for or noted", async () => {
  await assert.rejects(() => fillLayers([], quiet, { only: "stairs,slides" }), /no layer called slides/);
  assert.deepEqual([checkLayers({ stairs: 1, solar: 0, "from-a-newer-main": 3 }), checkLayers({ stairs: 99 }).length, checkLayers([]).length], [[], 1, 1]);
});

test("every layer has its own command, and the check knows its file", () => {
  const command = readFileSync(new URL("../bin/opencities.mjs", import.meta.url), "utf8"), scripts = JSON.parse(readFileSync(new URL("../../../package.json", import.meta.url), "utf8")).scripts, check = readFileSync(new URL("../src/check.mjs", import.meta.url), "utf8");
  for (const { id, file, unnoted } of LAYERS) {
    assert.ok(command.includes(`command === "${id}"`) && scripts[id], `npm run ${id}`);
    assert.ok(file ? check.includes(file) || check.includes(file.replace(".", "\\.")) : unnoted, `${id}: a file, or what a place from before the notes has`);
  }
});
