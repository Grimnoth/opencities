import assert from "node:assert/strict";
import { test } from "node:test";
import { photoKey } from "../src/builder/ground.mjs";
import { openShade } from "../src/builder/virginia.mjs";

test("Northern Virginia's blue shade turns plain, and sunny ground keeps its color", () => {
  const got = [...openShade(Buffer.from([20, 55, 75, 240, 238, 230, 190, 120, 50, 120, 150, 90]))], spot = (i) => got.slice(i * 3, i * 3 + 3);
  assert.ok(Math.max(...spot(0)) - Math.min(...spot(0)) < 20 && Math.min(...spot(0)) > 50, "shade is plain and lighter");
  assert.deepEqual(spot(1), [240, 238, 230], "a white roof");
  assert.deepEqual(spot(2), [190, 120, 50], "autumn leaves");
  assert.ok(spot(3)[1] > spot(3)[0] + 12, "a sunny lawn stays green");
});

test("only the three places across the Potomac use it", () => {
  for (const at of [[38.882, -77.105], [38.92, -77.21], [38.812, -77.083]]) assert.equal(photoKey("us", at), "virginia");
  for (const at of [[38.968, -77.095], [38.8895, -77.0353], [39.066, -77.135]]) assert.notEqual(photoKey("us", at), "virginia");
});
