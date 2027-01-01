import assert from "node:assert/strict";
import test from "node:test";
import alboraia from "../src/builder/cities/es-alboraia.mjs";

test("Alboraia keeps untagged sheds low and respects known heights and shaped roofs", () => {
  const projection = { from: () => ({ lon: -0.342, lat: 39.51 }) };
  const shed = { t: { building: "shed" }, n: 1, size: 100, ring: [[0, 0], [10, 0], [10, 10], [0, 10]], how: 0, height: 20 };
  const row = alboraia.typicalRoof(shed, projection);
  assert.equal(row[0] / 2, 4);
  assert.ok(row[7]);
  for (const how of [1, 2]) assert.equal(alboraia.typicalRoof({ ...shed, how }, projection), undefined);
  assert.equal(alboraia.typicalRoof({ ...shed, t: { ...shed.t, "roof:shape": "hipped" } }, projection), undefined);
});
