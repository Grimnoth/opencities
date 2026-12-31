import assert from "node:assert/strict";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { checkOne, placeFolders } from "../src/check.mjs";
import { inOrder } from "../src/side-by-side.mjs";

// The check reads places/ from the folder it runs in, and npm runs these tests in packages/opencities.
process.chdir(join(import.meta.dirname, "../../.."));
const root = join(import.meta.dirname, "../../../places"), more = { base: null, files: [], touched: false };
// The smallest places, so this takes a moment.
const small = placeFolders(root).map((f) => join(root, f.replace(/^places\//, "").replace(`${root}/`, ""))).filter((f) => existsSync(join(f, "scene.json"))).map((f) => [f, readdirSync(f).reduce((n, x) => n + statSync(join(f, x)).size, 0)]).sort((a, b) => a[1] - b[1]).slice(0, 6).map(([f]) => f);
const answers = async (folders, many) => { const all = []; await inOrder(folders, more, checkOne, (a) => all.push(a), many); return all; };

test("places that are checked side by side get the same answers, in the same order", async () => {
  assert.equal(small.length, 6);
  const one = await answers(small, 1);
  assert.deepEqual(one.map(({ said }) => small.findIndex((f) => said[0][1].includes(f))), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(await answers(small, 3), one);
});
test("a check that breaks off says so, and never passes for a good one", async () => {
  await assert.rejects(answers([...small.slice(0, 5), null], 3));
});
