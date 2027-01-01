import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";
import { plan, scope } from "../scripts/frames-bundle.mjs";

const cache = fileURLToPath(new URL("../../.cache", import.meta.url));
mkdirSync(cache, { recursive: true });
const made = mkdtempSync(join(cache, "frames-test-"));
after(() => rmSync(made, { recursive: true, force: true }));

function checkout(name, files) {
  const root = join(made, name);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), typeof content === "string" ? content : JSON.stringify(content));
  }
  return root;
}
test("counts the changed places and where the drawing code is seen, two in a job", () => {
  const names = ["a", "b", "c"], big = Array.from({ length: 40 }, (_, i) => `n${i}`), ids = [...[...names, ...big].map((n) => `us/${n}`), "fr/paris", "gb/london", "pl/warsaw"];
  const root = checkout("plan", Object.fromEntries(ids.map((id) => [`places/${id}/place.json`, "{}"])));
  const changed = names.map((n) => `places/us/${n}/scene.json`), count = (files) => plan(files, root).count;
  assert.deepEqual(count([...changed, "README.md", "places/us/gone/place.json", "places/$(x)/y/z", ""]), ["us/a us/b", "us/c"], "a new city times no other");
  assert.deepEqual(count(["packages/opencities/src/engine/view.ts"]), ["fr/paris gb/london"]);
  assert.deepEqual(count(["packages/opencities/src/engine/rails.ts", ...changed]), ["pl/warsaw us/a", "us/b us/c"]);
  assert.deepEqual(count(["site/scripts/prepare.mjs"]), ["fr/paris gb/london"], "prepared files are counted, not guessed");
  for (const file of ["site/scripts/frames.mjs", ".github/workflows/frames.yml"]) assert.deepEqual(count([file]), ["fr/paris gb/london"], "a change to the counting tries itself out");
  assert.deepEqual(count(["site/scripts/release.mjs", "docs/reviewing.md"]), []);
  const many = count(big.map((n) => `places/us/${n}/scene.json`)).flatMap((g) => g.split(" "));
  assert.equal(many.length, 8); assert.equal(new Set(many).size, 8);
});

test("only planned places reach the summary and pack, and neither input can repeat a count", () => {
  const script = fileURLToPath(new URL("../scripts/frames-bundle.mjs", import.meta.url));
  const row = (place) => ({ place, side: "b", visits: [{ shapes: 5e6, parts: { turn: { draws: 700, triangles: 1e6 } } }] });
  function answer(count, places) {
    const cwd = checkout("answer", { "counts/counts.json": { results: places.map(row) }, summary: "", output: "" });
    const env = { COUNT: JSON.stringify(count), GITHUB_STEP_SUMMARY: "summary", GITHUB_OUTPUT: "output" };
    const result = spawnSync(process.execPath, [script, "decide", "counts"], { cwd, env, input: "", encoding: "utf8" });
    return { ...result, summary: readFileSync(join(cwd, "summary"), "utf8"), output: readFileSync(join(cwd, "output"), "utf8") };
  }
  const paris = "fr/paris", good = answer([paris], [paris, "gb/london"]);
  assert.equal(good.status, 0, good.stderr);
  assert.match(good.summary, /\| fr\/paris \|/);
  assert.doesNotMatch(good.summary + good.output, /gb\/london/);
  assert.match(good.output, /time=.*fr\/paris/);
  for (const bad of [answer(["fr/../paris"], []), answer([paris], [paris, "gb/london\nextra"]),
    answer([paris, paris], [paris]), answer([paris], [paris, paris])]) {
    assert.notEqual(bad.status, 0);
    assert.equal(bad.summary + bad.output, "");
  }
});

test("an older prepare.mjs gets the same PREPARE_ONLY line as this one", () => {
  const now = readFileSync(new URL("../scripts/prepare.mjs", import.meta.url), "utf8");
  const before = now.split("\n").filter((line) => !line.includes("PREPARE_ONLY")).join("\n");
  const root = checkout("scope", { "site/scripts/prepare.mjs": before }), file = join(root, "site/scripts/prepare.mjs");
  scope(root);
  const made = readFileSync(file, "utf8"), line = /^.*if \(process\.env\.PREPARE_ONLY.*$/m;
  assert.equal(made.match(line)[0], now.match(line)[0]);
  scope(root);
  assert.equal(readFileSync(file, "utf8"), made);
  writeFileSync(file, "// something else");
  assert.throws(() => scope(root), /Can't tell/);
});
