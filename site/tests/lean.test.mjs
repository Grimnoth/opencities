import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { kindsLeft, need, SAMPLE } from "../scripts/lean.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url)), script = fileURLToPath(new URL("../scripts/lean.mjs", import.meta.url));

test("each check gets the places that it needs, and all of them when shared code or an odd name leaves doubt", () => {
  const city = ["places/th/nan/scene.json", "places/th/nan/place.json", "places/it/rome/buildings/w1.json", "site/src/app/page.tsx"];
  assert.deepEqual(need("places", city), ["it/rome", "th/nan"]);
  assert.deepEqual(need("places", ["docs/a.md"]), []);
  for (const shared of ["packages/opencities/src/check.mjs", "package-lock.json", "examples/links.json", ".github/workflows/check.yml", "site/scripts/check-neighbors.mjs", "site/scripts/lean.mjs"]) assert.equal(need("places", [...city, shared]), null, shared);
  assert.deepEqual(need("build", city), ["it/rome", "th/nan", ...SAMPLE.filter((id) => id !== "it/rome")]);
  for (const kind of ["places", "build"]) for (const odd of ["places/th/Nan/scene.json", "places/th/a\nB=1/scene.json", "places/x$(id)/y/scene.json"]) assert.equal(need(kind, [...city, odd]), null, odd);
});

test("a kind of file or setting that five places have is built, without anybody adding a place to the sample", () => {
  const place = (id, kinds, size = 1) => ({ id, kinds: ["place.json", ...kinds], size }), four = ["a", "b", "c", "d"].map((n, i) => place(`x/${n}`, ["paths.json"], 9 - i));
  assert.deepEqual(kindsLeft([place("us/a", []), ...four], ["us/a"]), [], "four places aren't a kind yet");
  const five = [place("us/a", []), ...four, place("x/e", ["paths.json"], 20)];
  assert.deepEqual(kindsLeft(five, ["us/a"]), ["x/d"], "the smallest one");
  assert.deepEqual(kindsLeft(five, ["us/a", "x/e"]), [], "the sample has it");
  const both = five.map((p) => (p.id === "x/b" ? { ...p, kinds: [...p.kinds, "tallGrass"] } : p)), more = ["e", "f", "g", "h"].map((n) => place(`y/${n}`, ["tallGrass"]));
  assert.deepEqual(kindsLeft([...both, ...more], ["us/a"]), ["x/b"], "one place for two kinds");
  for (const file of ["LESSONS.md", "layers.json"]) {
    assert.deepEqual(kindsLeft(five.map((p) => ({ ...p, kinds: p.kinds.map((k) => (k === "paths.json" ? file : k)) })), ["us/a"]), [], `the site doesn't read ${file}`);
  }
});

test("the sample is nearly complete by itself, so builds stay quick", () => {
  const folders = readdirSync(join(root, "places")).flatMap((c) => (c.startsWith(".") ? [] : readdirSync(join(root, "places", c)).map((n) => `${c}/${n}`))).filter((id) => existsSync(join(root, "places", id, "place.json")));
  const more = kindsLeft(folders.map((id) => ({ id, kinds: [...readdirSync(join(root, "places", id)), ...Object.keys(JSON.parse(readFileSync(join(root, "places", id, "place.json"), "utf8")))], size: 1 })), SAMPLE);
  // Only a word to the maintainers. A new city must never fail for it.
  if (more.length > 3) console.warn(`Pull requests build ${more.length} places besides SAMPLE in site/scripts/lean.mjs: ${more.join(", ")}. One place with several of these kinds in SAMPLE would be quicker`);
  for (const id of SAMPLE) assert.ok(folders.includes(id), id);
});

test("a checkout holds what changed, a little of the rest, and every map that overlaps", () => {
  const at = mkdtempSync(join(tmpdir(), "lean-")), git = (...a) => execFileSync("git", ["-c", "user.name=a", "-c", "user.email=a@example.com", ...a], { cwd: at, encoding: "utf8" }).trim();
  try {
    const put = (file, x) => { mkdirSync(dirname(join(at, file)), { recursive: true }); writeFileSync(join(at, file), JSON.stringify(x)); };
    for (const [id, lat] of [["us/a", 40], ["us/b", 40.02], ["us/c", 50]]) { put(`places/${id}/place.json`, { center: [lat, -75], reach: 2000 }); for (const f of ["scene.json", "facts.json", "border.json", "models/x.json", "buildings/w1.json"]) put(`places/${id}/${f}`, {}); }
    put("site/a.json", {}); git("init", "-q"); git("add", "-A"); git("commit", "-qm", "1");
    put("places/us/a/models/x.json", { changed: 1 }); git("commit", "-qam", "2");
    const env = join(at, ".git/env"), run = (...a) => { writeFileSync(env, ""); execFileSync("node", [script, ...a], { cwd: at, env: { ...process.env, GITHUB_ENV: env } }); return readFileSync(env, "utf8"); }, here = (f) => existsSync(join(at, f));
    assert.equal(run("places", "HEAD^1", "HEAD"), "NEIGHBORS_OF=us/a\n");
    for (const f of ["site/a.json", "places/us/a/models/x.json", "places/us/a/scene.json", "places/us/b/scene.json", "places/us/c/place.json", "places/us/c/border.json", "places/us/c/buildings/w1.json"]) assert.ok(here(f), f);
    for (const f of ["places/us/b/models/x.json", "places/us/b/facts.json", "places/us/c/scene.json"]) assert.ok(!here(f), f);
    assert.equal(run("these", "us/c"), "PREPARE_ONLY=us/c\n");
    assert.ok(here("places/us/c/scene.json") && !here("places/us/a/scene.json"));
    // Five places with a new kind of file: one of them is built with a change that has nothing to do with it.
    for (let i = 0; i < 5; i++) { put(`places/xx/p${i}/place.json`, { center: [i * 5, 20], reach: 2000 }); put(`places/xx/p${i}/new.json`, {}); }
    git("add", "--sparse", "places/xx"); git("commit", "-qm", "five");
    put("places/us/c/scene.json", { changed: 1 }); git("commit", "-qam", "c");
    const [, built] = /^PREPARE_ONLY=(.*)\n$/.exec(run("build", "HEAD^1", "HEAD"));
    assert.ok(built.split(" ").includes("us/c") && /xx\/p\d/.test(built), built);
    assert.ok(here(`places/${/xx\/p\d/.exec(built)[0]}/new.json`));
    put("package.json", {}); git("add", "package.json"); git("commit", "-qm", "3");
    assert.equal(run("places", "HEAD^1", "HEAD"), "");
    assert.ok(here("places/us/b/models/x.json"), "shared code brings everything back");
    assert.throws(() => execFileSync("node", [script, "these", "us/a;id"], { cwd: at, stdio: "ignore" }));
  } finally { rmSync(at, { recursive: true, force: true }); }
});

test("only pull requests and the fast lane get fewer places. Main, the slow lane and a release check them all", () => {
  const read = (f) => readFileSync(join(root, ".github/workflows", f), "utf8"), check = read("check.yml");
  for (const [step] of check.matchAll(/- name: Download the places.*\n.*\n.*lean\.mjs.*/g)) assert.match(step, /if: github\.event_name == 'pull_request'/);
  assert.equal(check.match(/lean\.mjs/g).length, 2);
  for (const line of check.match(/sparse-checkout: .*src.*/g)) assert.match(line, /github\.event_name == 'pull_request' && .* \|\| ''/);
  for (const f of ["auto-merge.yml", "slow-lane.yml", "full-check.yml", "probe.yml", "release.yml"]) assert.ok(!/lean\.mjs|PREPARE_ONLY|NEIGHBORS_OF/.test(read(f)), f);
  const train = read("train.yml"), calls = train.split("\n").filter((l) => /lean\.mjs|sparse-checkout set/.test(l));
  assert.equal(calls.length, 2); for (const l of calls) assert.match(l, /^ *if \[ "\$LANE" = fast \] && \[ "\$PART" != tests \]; then/);
  for (const lane of ["fast", "slow"]) { assert.match(read(`${lane}-lane.yml`), new RegExp(`\nconcurrency: ${lane}-lane\n`)); assert.match(read(`${lane}-lane.yml`), new RegExp(`\n {6}lane: ${lane}\n`)); }
});
