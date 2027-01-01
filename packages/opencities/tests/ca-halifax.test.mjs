// Halifax's own heights: its two suspension bridges, the paths beside the road, the seabed and the railway's cutting.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import city, { hung, roadSurvey } from "../src/builder/cities/ca-halifax.mjs";
import { project } from "../src/builder/geo.mjs";

const folder = new URL("../../../places/ca/halifax/", import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, folder), "utf8")), skip = !existsSync(folder) && "without its map";

test("the walkway of the Macdonald Bridge is as high as the road beside it", () => {
  const p = project([44.65, -63.585]), at = roadSurvey(p, 0), tower = [-154, 1232.5];
  assert.ok(Math.abs(at(631166195, ...tower) - 49) < 1);
  assert.equal(at(4947555, ...tower), undefined, "the road itself is read from the scan");
  assert.equal(at(631166195, 3000, 0), undefined, "nothing is known away from the bridge");
});

test("the seabed is the map's zero", () => assert.deepEqual(city.settle([-1, 0, 12]), [0, 0, 12]));

test("the bridges' towers stand as high as their files say", { skip }, () => {
  const tops = new Set(json("scene.json").beams.filter((b) => b[4] === -4).map((b) => b[7] / 2));
  for (const f of ["a-murray-mackay-bridge", "angus-l-macdonald-bridge"]) assert.ok(tops.has(json(`bridges/${f}.json`).towers[0].top), f);
  assert.ok(hung(44.66118, -63.586945) > 45);
});

test("the railway lies in its cutting, not across the rims", { skip }, () => {
  for (const [kind, x0, y0, z0, ...rest] of json("rails.json").tracks) {
    let [x, y, z] = [x0, y0, z0];
    for (let i = 0; i + 2 < rest.length; i += 3) {
      x += rest[i]; y += rest[i + 1]; z += rest[i + 2];
      if (kind === 1 && Math.hypot(x / 10 + 928, y / 10 + 1681) < 60) assert.ok(z / 10 < 22, `${z / 10} m`);
    }
  }
});
