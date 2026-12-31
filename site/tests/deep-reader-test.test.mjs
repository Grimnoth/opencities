import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { artifactOf, budgetOf, CASES, counts, FIRST, ONE, once, PARTS, readAll, TOTAL } from "../scripts/deep-reader-test.mjs";
import { personFor } from "../scripts/deep-reader.mjs";

test("it reads 20 fixed pull requests, half with a mistake, and the first one again", () => {
  assert.equal(CASES.length, 20);
  assert.equal(new Set(CASES.map((c) => c.number)).size, 20);
  assert.equal(CASES.filter((c) => c.mistake).length, 10);
  for (const c of CASES) assert.match(c.sha, /^[0-9a-f]{40}$/);
  assert.deepEqual(PARTS.first, [CASES[0]]);
  assert.deepEqual(PARTS.rest, [...CASES.slice(1), CASES[0]]);
});
test("it never spends more than $12, also when readings break off", async () => {
  assert.ok(FIRST + budgetOf("rest") <= TOTAL + 1e-9);
  for (const [cost, verdict] of [[ONE, "pass"], [0.3, "stop"], [0, null]]) {
    let real = 0;
    const { answers, spent } = await readAll(PARTS.rest, budgetOf("rest"), async () => { real += cost || ONE; return { verdict, cost, commands: 9, findings: [] }; });
    assert.equal(answers.length, 20);
    assert.ok(real <= budgetOf("rest") + 1e-9 && Math.abs(spent - real) < 1e-9, `${real}`);
  }
  const { answers } = await readAll(PARTS.first, ONE, async () => { throw new Error("secret"); });
  assert.doesNotMatch(JSON.stringify(answers), /secret/);
});
test("it stops when the first three hardly ran anything", async () => {
  const read = async (commands) => { let n = 0; const { answers } = await readAll(PARTS.rest, budgetOf("rest"), async () => ({ verdict: "pass", cost: 0.1, commands: commands[n++] ?? 9, findings: [] })); return [n, answers.length]; };
  assert.deepEqual(await read([1, 0, 2]), [3, 20]);
  assert.deepEqual(await read([1, 0, 3]), [20, 20]);
});
test("a part that has run can't run again, and only our own runs on main count", async () => {
  const run = (head_branch, head_repository_id) => async (path) => { assert.ok(path.includes(artifactOf("rest"))); return { artifacts: [{ workflow_run: { head_branch, head_repository_id, repository_id: 1 } }] }; };
  await assert.rejects(once("rest", run("main", 1)), /only once/);
  for (const other of [run("main", 2), run("x", 1), async () => ({ artifacts: [] })]) await once("rest", other);
});
test("its counts keep both kinds apart", () => {
  const c = counts([{ mistake: true, verdict: "stop" }, { mistake: true, verdict: null }, { mistake: false, verdict: "pass" }]);
  assert.deepEqual(c, { mistake: { stop: 1, unsure: 0, pass: 0, none: 1 }, sound: { stop: 0, unsure: 0, pass: 1, none: 0 } });
});
test("the workflow starts by hand on main, may write nothing, and keeps the key and GitHub's token apart", () => {
  const w = readFileSync(new URL("../../.github/workflows/deep-reader-test.yml", import.meta.url), "utf8"), on = w.split(/^on:$/m)[1].split(/^permissions:/m)[0];
  assert.deepEqual(on.match(/^ {2}\w+/gm), ["  workflow_dispatch"]);
  assert.doesNotMatch(w, /: write|pull_request:/);
  assert.match(w, /github\.ref == 'refs\/heads\/main' && github\.run_attempt == 1/);
  assert.deepEqual(w.match(/secrets\.\w+/g), ["secrets.ANTHROPIC_API_KEY"]);
  assert.doesNotMatch(w.split("- id: read")[1], /GH_TOKEN|github\.token/);
  assert.doesNotMatch(w.split("- id: read")[0], /ANTHROPIC_API_KEY/);
  assert.ok(w.includes("name: deep-reader-test-${{ inputs.part }}"));
  assert.equal(personFor(["site/scripts/deep-reader-test.mjs"]).length, 1);
});
