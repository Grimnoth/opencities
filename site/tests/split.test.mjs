import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { lessonsIn } from "../scripts/split.mjs";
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
