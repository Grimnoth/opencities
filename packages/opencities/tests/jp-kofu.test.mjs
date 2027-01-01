import assert from "node:assert/strict";
import { test } from "node:test";
import { mended, readModel, stepped, undrawn } from "../src/builder/cities/jp-kofu.mjs";

const list = (points) => `<gml:posList>${points.map((p) => p.join(" ")).join(" ")}</gml:posList>`;
/** A square of about 20 m on a side, `up` meters above the sea. PLATEAU writes latitude first. */
const square = (up, size = 0.0002) => list([[35.66, 138.57, up], [35.66, 138.57 + size, up], [35.66 + size, 138.57 + size, up], [35.66 + size, 138.57, up], [35.66, 138.57, up]]);
const building = (highest, usual, more = "") => `<bldg:measuredHeight uom="m">${highest}</bldg:measuredHeight><bldg:lod0RoofEdge>${square(0)}</bldg:lod0RoofEdge><bldg:lod1Solid>${square(270)}${square(270 + usual)}</bldg:lod1Solid>${more}`;

test("a mast doesn't count as the building's height", () => {
  assert.equal(readModel(building(90.3, 45)).m, 45);
  assert.equal(readModel(building(12.4, 10)).m, 12.4);
  assert.equal(readModel(building(1, 1)), null);
});

test("roofs that the city drew in detail keep their steps", () => {
  const steps = `<bldg:GroundSurface>${square(270)}</bldg:GroundSurface><bldg:RoofSurface>${square(300)}</bldg:RoofSurface><bldg:RoofSurface>${square(315, 0.0001)}</bldg:RoofSurface>`, found = readModel(building(46, 30, steps));
  assert.deepEqual(found.steps.map((r) => r.top), [30, 45]);
  assert.deepEqual(stepped([found]).map((p) => p.tags.height), ["30", "45"]);
  assert.deepEqual(stepped([{ m: 8, ring: found.ring }]), []);
});

test("only houses that the map lacks are added, and no sheds", () => {
  const ring = (lon, size) => [[lon, 35.66], [lon + size, 35.66], [lon + size, 35.66 + size], [lon, 35.66 + size]], house = { m: 7, ring: ring(138.57, 0.0001) }, shed = { m: 3, ring: ring(138.571, 0.00004) }, known = { m: 7, ring: ring(138.572, 0.0001) };
  assert.deepEqual(undrawn([house, shed, known], [known.ring]).map((q) => q.ring), [house.ring]);
});

test("the world's heights fill the gaps in the city's ground", () => {
  const up = mended((lat) => (lat > 35.61 ? 260 : null));
  assert.equal(up(35.65, 138.57, 300), 260);
  assert.equal(up(35.6, 138.57, 300), undefined);
  assert.equal(up(35.6, 138.57, 200), 245);
  const seam = up(35.6101, 138.57, 300);
  assert.ok(seam > 260 && seam < 300);
});
