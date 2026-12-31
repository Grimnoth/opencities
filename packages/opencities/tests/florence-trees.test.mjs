import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

// The made-up list must never end up among the real downloads.
const cache = process.env.OPENCITIES_CACHE = mkdtempSync(join(tmpdir(), "florence-"));
after(() => rmSync(cache, { recursive: true, force: true }));
const { treeSurveyIn } = await import("../src/builder/records.mjs"), { speciesShape } = await import("../src/builder/plants.mjs");

test("the city's list of trees is read without a box, as the builder asks for it", async (t) => {
  const tree = (lon, lat, SPECIE) => ({ geometry: { coordinates: [lon, lat] }, properties: { SPECIE } });
  // One in Florence, one without a species, and one in Pisa.
  t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ features: [tree(11.25, 43.77, "Cupressus sempervirens"), tree(11.26, 43.77, ""), tree(10.4, 43.72, "Tilia cordata")] })));
  assert.deepEqual(await treeSurveyIn([43.77, 11.25]).read(), [{ lat: 43.77, lon: 11.25, shape: speciesShape("Cupressus sempervirens") }]);
});
