import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkPlace } from "../../packages/opencities/src/check.mjs";
import { privateIn } from "../scripts/findings.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url)), examples = join(root, "examples");
// Claude's review doesn't read the files that a command made for these maps, so they are tested here, as `npm run check` does for places.
test("a second map of a city, in examples/<name>/map, passes the checks for places and holds no private data", () => {
  process.chdir(root); // The checks look for `places` from here.
  for (const name of readdirSync(examples)) {
    const map = join(examples, name, "map");
    if (!existsSync(join(map, "scene.json"))) continue;
    // It belongs to a city, so it isn't a place with a folder of its own, a maintainer and a tour.
    const city = /^place\.json: ("id" must match|"maintainers" must list|needs 5,000 people|"landmarks" must list the place's top five)/;
    assert.deepEqual(checkPlace(map).bad.filter((m) => !city.test(m)), [], name);
    for (const f of ["facts.json", "street.json", "about.json"]) if (existsSync(join(map, f))) assert.deepEqual(privateIn(JSON.parse(readFileSync(join(map, f), "utf8"))), [], `${name}/${f}`);
  }
});
