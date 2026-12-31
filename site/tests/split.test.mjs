import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { lessonsIn, split } from "../scripts/split.mjs";
import { blocksOf, cityFile, creditedIn, gained, importsOf, placeOf, readRecords, uses, writeRecords } from "../scripts/split-lists.mjs";

const OLD = `import { boxOf, inside } from "./geo.mjs";
import { DBGT, unmapped } from "./rio.mjs";

export const CITIES = [
  // Nan, in a valley.
  {
    box: [18, 100, 19, 101], houses: unmapped, inside: true,
    source: { ...DBGT, used: "boxOf" },
  },
  { box: [1, 103, 2, 104], bare: true },
];
const rest = 1;
`;
const PLACES = [{ id: "th/nan", name: "Nan", center: [18.5, 100.5] }, { id: "sg/singapore", name: "Singapore", center: [1.3, 103.8] }, { id: "pt/nazare", name: "Nazaré", center: [39.6, -9] }];

test("the old list comes apart and goes back together unchanged", () => {
  const read = readRecords(OLD);
  assert.equal(read.entries.length, 2);
  assert.equal(writeRecords(read), OLD);
  assert.equal(readRecords("export const CITIES = await all();\n"), null);
});
test("a city's file brings only the imports it uses", () => {
  const { head, entries } = readRecords(OLD);
  assert.equal(cityFile(entries[0], importsOf(head)), `import { DBGT, unmapped } from "../rio.mjs";

// Nan, in a valley.
export default {
  box: [18, 100, 19, 101], houses: unmapped, inside: true,
  source: { ...DBGT, used: "boxOf" },
};
`);
  assert.equal(cityFile(entries[1], importsOf(head)), "export default { box: [1, 103, 2, 104], bare: true };\n");
  assert.equal(uses("a.boxOf(1)", "boxOf"), false);
});
test("entries and credits find their place", () => {
  assert.deepEqual(readRecords(OLD).entries.map((e) => placeOf(e, PLACES)?.id), ["th/nan", "sg/singapore"]);
  assert.equal(placeOf("  { box: [50, 1, 51, 2] },", PLACES), null);
  assert.equal(creditedIn("- **Nazare:** photos", PLACES)?.id, "pt/nazare");
  assert.equal(creditedIn("- **France:** heights", PLACES), null);
  assert.equal(creditedIn("- **Lake District:** photos", [{ id: "gb/lake-district", name: "Lake District National Park" }])?.id, "gb/lake-district");
});
test("a changed credit is told from a new one", () => {
  const before = blocksOf(["- **Nan:** old", "  more", "- **France:** same"]), after = blocksOf(["- **Nan:** new", "- **France:** same", "- **Singapore:** first"]);
  assert.deepEqual(gained(before, after), [{ block: "- **Nan:** new", instead: "- **Nan:** old\n  more" }, { block: "- **Singapore:** first", instead: null }]);
});
test("only whole new bullets count as lessons", () => {
  const after = "## Heights\n- old\n  - new under it\n- new\n## Ground\nchanged\n";
  assert.deepEqual(lessonsIn("@@ -2,0 +3,2 @@\n+x\n@@ -9 +6 @@\n", after), [{ from: 2, size: 2, under: "Heights", text: "  - new under it\n- new" }]);
});
test("no list of cities is left for everyone to edit", () => assert.equal(readRecords(readFileSync(new URL("../../packages/opencities/src/builder/records.mjs", import.meta.url), "utf8")), null));

/** A branch from before the file for each city that credits Nan in the license. `id` is what its place.json says, and `link` makes its SOURCES.md a symbolic link to a file outside. */
function oldBranch(id, link) {
  const dir = mkdtempSync(join(tmpdir(), "split-")), repo = join(dir, "repo"), git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: repo, stdio: "pipe" });
  mkdirSync(join(repo, "places/th/nan"), { recursive: true });
  writeFileSync(join(repo, "DATA-LICENSE.md"), "# Data\n\n## Sources under other terms\n\n- **Old:** maps\n");
  writeFileSync(join(repo, "places/th/nan/place.json"), JSON.stringify({ id, name: "Nan" }));
  writeFileSync(join(dir, "outside.md"), "mine\n");
  if (link) symlinkSync(join(dir, "outside.md"), join(repo, "places/th/nan/SOURCES.md"));
  git("init", "-q", "-b", "main"); git("add", "-A"); git("commit", "-qm", "main");
  git("checkout", "-qb", "pr");
  writeFileSync(join(repo, "DATA-LICENSE.md"), "# Data\n\n## Sources under other terms\n\n- **Old:** maps\n- **Nan:** photos\n");
  git("commit", "-qam", "credit");
  return { dir, repo };
}
test("split writes nothing outside the folder, whatever the pull request names", async () => {
  for (const [id, link, why] of [["../../escape", false, /outside/], ["th/nan", true, /symbolic link/]]) {
    const { dir, repo } = oldBranch(id, link);
    try {
      await assert.rejects(split(repo, "main"), why);
      assert.equal(readFileSync(join(dir, "outside.md"), "utf8"), "mine\n");
      assert.ok(!existsSync(join(dir, "escape")));
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});
