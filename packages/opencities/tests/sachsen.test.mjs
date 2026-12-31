import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { photoKey } from "../src/builder/ground.mjs";
import { readSachsen, tiffOf } from "../src/builder/sachsen.mjs";

test("a building of Saxony's survey keeps its whole outline, although every ring there has a name", () => {
  const ring = (z) => `<gml:exterior><gml:LinearRing gml:id="UUID_1_0_"><gml:posList srsDimension="3">383600 5642200 ${z} 383612 5642200 ${z} 383612 5642210 ${z} 383600 5642210 ${z} 383600 5642200 ${z}</gml:posList></gml:LinearRing></gml:exterior>`;
  const [q] = readSachsen(`<bldg:Building gml:id="a"><bldg:function>31001_9998</bldg:function><bldg:roofType>1000</bldg:roofType><bldg:measuredHeight uom="urn:adv:uom:m">9.5</bldg:measuredHeight><bldg:boundedBy><bldg:GroundSurface gml:id="g">${ring(391)}</bldg:GroundSurface></bldg:boundedBy><bldg:boundedBy><bldg:RoofSurface gml:id="r">${ring(400.5)}</bldg:RoofSurface></bldg:boundedBy></bldg:Building>`);
  assert.equal(q.m, 9.5);
  const [lon, lat] = q.ring[0], [east] = q.ring[1];
  // Its grid is one zone farther east, so the reader's longitude is 6 degrees too far west.
  assert.ok(Math.abs(lon + 6 - 13.344) < 0.001 && Math.abs(lat - 50.9197) < 0.001, `${lon} ${lat}`);
  assert.ok(Math.abs((east - lon) * 111320 * Math.cos((lat * Math.PI) / 180) - 12) < 0.1);
});

test("heights come back from a square as they went in", async () => {
  const up = Float32Array.from({ length: 16 }, (_, i) => 390.25 + i), { data, info } = await sharp(tiffOf(up, 4)).toColourspace("b-w").raw({ depth: "float" }).toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height, info.channels], [4, 4, 1]);
  assert.deepEqual([...new Float32Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length))], [...up]);
});

test("Freiberg has Saxony's photo, and the towns that others built keep theirs", () => {
  assert.equal(photoKey("de", [50.92, 13.34]), "sachsen");
  assert.equal(photoKey("de", [50.683, 8.303]), "hessen");
  assert.equal(photoKey("de", [48.14, 11.57]), "munich");
});
