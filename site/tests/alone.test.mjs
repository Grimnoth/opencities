import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { failsAlone, placesOf } from "../scripts/alone.mjs";

const git = (cwd, ...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.org", "-c", "commit.gpgsign=false", ...a], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const write = (at, files) => { for (const [f, text] of Object.entries(files)) { mkdirSync(dirname(join(at, f)), { recursive: true }); writeFileSync(join(at, f), text); } };

test("places are checked alone, unless the pull request changes the check itself", () => {
  assert.deepEqual(placesOf(["places/us/one/scene.json", "places/us/one/facts.json", "packages/opencities/src/builder/cities/us-one.mjs", "docs/a.md"]), ["places/us/one"]);
  assert.deepEqual(placesOf(["places/us/one/scene.json", "packages/opencities/src/check.mjs"]), []);
  assert.deepEqual(placesOf(["places/us/one/scene.json", "package-lock.json"]), []);
  assert.deepEqual(placesOf(["site/src/a.ts"]), []);
  assert.deepEqual(placesOf(Array.from({ length: 13 }, (_, i) => `places/us/p${i}/place.json`)), []);
});

test("one that a newer rule on main stops is named, and only main's code runs", async () => {
  const at = mkdtempSync(join(tmpdir(), "alone-test-")), far = join(at, "far"), here = join(at, "here");
  try {
    mkdirSync(far); git(far, "init", "-q", "-b", "main");
    // This check wants "good" in every place, and says when a city's script came along.
    const check = `import { existsSync, readFileSync } from "node:fs";\nexport async function checkOne(f) { const own = existsSync("packages/opencities/src/builder/cities/us-bad.mjs"); return { said: [[null, "x"], ...(readFileSync(f + "/place.json", "utf8").includes("good") && !own ? [] : [["error", f + ": it isn't good" + own]])] }; }\n`;
    write(far, { "package.json": "{}", "packages/opencities/src/check.mjs": check, "places/us/old/place.json": "good" }); git(far, "add", "-A"); git(far, "commit", "-qm", "main");
    const base = git(far, "rev-parse", "HEAD");
    const pull = (n, files) => { git(far, "checkout", "-q", "--detach", base); write(far, files); git(far, "add", "-A"); git(far, "commit", "-qm", `${n}`); git(far, "update-ref", `refs/pull/${n}/head`, "HEAD"); return { number: n }; };
    const cars = [pull(1, { "places/us/bad/place.json": "worse", "packages/opencities/src/builder/cities/us-bad.mjs": "" }), pull(2, { "places/us/old/place.json": "good too" }), pull(3, { "docs/a.md": "text" })];
    git(far, "checkout", "-q", "main"); git(at, "clone", "-q", far, here);
    const said = [], found = await failsAlone(here, base, cars, (m) => said.push(m), async () => ({ ok: true }));
    assert.deepEqual([...found], [[1, "its places fail the check on the newest main: places/us/bad: it isn't goodfalse"]]);
    assert.deepEqual(said, []);
    assert.equal(git(here, "worktree", "list").split("\n").length, 1);
    // Without the packages nobody can tell, so nobody stays out for it.
    assert.equal((await failsAlone(here, base, cars, (m) => said.push(m), async () => ({ ok: false }))).size, 0);
    assert.match(said[0], /only the train itself checks them/);
    // When the time is over, nobody waits and nobody stays out for it.
    assert.equal((await failsAlone(here, base, cars, (m) => said.push(m), async () => ({ ok: true }), 0)).size, 0);
    assert.match(said.at(-1), /the time was over/);
  } finally { rmSync(at, { recursive: true, force: true }); }
});
