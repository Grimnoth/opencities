import assert from "node:assert/strict";
import { test } from "node:test";
import { withCredit } from "../scripts/art/facades.mjs";

const credit = { name: "OpenCities contributors", license: "MIT", url: "https://example.org/tower.mjs", used: "Shape of a tower" };

test("a credit goes to the end of the sources, also when another list follows them", () => {
  const place = { id: "us/example", sources: [{ name: "OpenStreetMap contributors", license: "ODbL-1.0" }], mosaics: [{ name: "Stairs", colors: ["#123456"] }] }, text = `${JSON.stringify(place, null, 2)}\n`, out = withCredit(text, credit);
  assert.equal(out, `${JSON.stringify({ ...place, sources: [...place.sources, credit] }, null, 2)}\n`);
  assert.equal(withCredit(out, credit), out, "the second time nothing changes");
  assert.equal(withCredit(out, { ...credit, used: "New description" }), out, "a source is credited once by URL");
  const other = { ...credit, url: "https://example.org/other.mjs" };
  assert.deepEqual(JSON.parse(withCredit(out, other)).sources, [...place.sources, credit, other]);
  const last = `${JSON.stringify({ id: "a", sources: place.sources }, null, 2)}\n`;
  assert.deepEqual(JSON.parse(withCredit(last, credit)).sources, [...place.sources, credit]);
  assert.throws(() => withCredit("{}\n", credit), /no "sources"/);
});
