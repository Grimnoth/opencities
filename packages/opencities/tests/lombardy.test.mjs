import assert from "node:assert/strict";
import { test } from "node:test";
import { layerIn, newerThan, partsOf, roofOn, slopesOf, volumesOf } from "../src/builder/lombardy.mjs";
import milan, { treesIn } from "../src/builder/cities/it-milan.mjs";

const M = 1 / 111320, box = (x0, y0, x1, y1) => [[x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0]].map(([x, y]) => [9.19 + (x * M) / Math.cos((45.46 * Math.PI) / 180), 45.46 + y * M]), hole = (...b) => box(...b).reverse(), open = (r) => r.slice(0, -1);
const volume = (own, top, kind, home, ...rings) => ({ attributes: { UN_VOL_AV: own, UN_VOL_QE: top, UN_VOL_EX: "01", UN_VOL_POR: kind, CEDIUV: home, COD_CONS: "1" }, geometry: { rings } });

test("a shape keeps its courtyards, and two outlines become two parts", () => {
  const a = box(0, 0, 20, 20), court = hole(5, 5, 15, 15), b = box(40, 0, 50, 10);
  const parts = partsOf([a, court, b]);
  assert.equal(parts.length, 2);
  assert.deepEqual(parts[0].holes, [open(court)]);
  assert.deepEqual(parts[1], { ring: open(b), holes: [] });
});

test("a volume over a passage is measured from the ground, and a cellar is left out", () => {
  const out = volumesOf([volume(20, 140, "01", "A", box(0, 0, 10, 10)), volume(14, 140, "03", "A", box(10, 0, 20, 10)), volume(4, 118, "08", "A", box(0, 0, 10, 10)), volume(null, 0, "01", "B", box(50, 0, 60, 10))]);
  assert.deepEqual(out.map((q) => q.m), [20, 20]);
  assert.equal(out[0].home, "1 A");
});

test("tiles go where the survey saw slopes, but not on wide halls", () => {
  const cover = (kind, ring) => ({ attributes: { ELE_CP_TY: kind }, geometry: { rings: [ring] } }), slopes = slopesOf([cover("01", box(0, 0, 20, 20)), cover("04", box(30, 0, 50, 20))]);
  const house = open(box(1, 1, 19, 19)), flat = open(box(31, 1, 49, 19)), far = open(box(300, 300, 320, 320)), hall = open(box(0, 0, 100, 100));
  assert.equal(slopes(house), 1);
  assert.equal(slopes(flat), 0);
  assert.equal(slopes(far), null);
  assert.deepEqual(roofOn({ building: "yes" }, house, 18, 1), { eaves: 18, roof: "tile", wall: null, year: null });
  assert.equal(roofOn({ building: "yes" }, far, 18, null).roof, "flat");
  assert.equal(roofOn({ building: "yes" }, hall, 9, 1).roof, "flat");
  assert.equal(roofOn({ building: "warehouse" }, house, 9, 1).roof, "flat");
  assert.deepEqual(roofOn({ building: "church" }, far, 15, null), { eaves: 15, roof: "tile", wall: null, year: null, church: true });
});

test("a full square is asked for in quarters, and nothing comes twice", async () => {
  let asked = 0;
  const out = await layerIn({ layer: "x", fields: "OBJECTID" }, [45.461, 9.191, 45.469, 9.199], async (url) => {
    asked++;
    const [w, s, e] = new URL(url).searchParams.get("geometry").split(",").map(Number), wide = e - w > 0.006;
    return Buffer.from(JSON.stringify({ exceededTransferLimit: wide, features: wide ? [] : [{ attributes: { OBJECTID: 1 } }, { attributes: { OBJECTID: `${w} ${s}` } }] }));
  });
  assert.equal(asked, 5);
  assert.equal(out.length, 5);
});

test("a building newer than the survey keeps its floors", () => {
  const doubt = newerThan(2020);
  assert.equal(doubt({ building: "yes", start_date: "2023" }, 12), true);
  assert.equal(doubt({ building: "palace", "building:levels": "3" }, 26), false);
});

test("Milan's list gives each tree its place, height and shape", () => {
  const csv = ["genere,specie,varieta,h_m,LONG_X_4326,LAT_Y_4326", 'Populus,nigra,"Italica, alta",22,9.19,45.46', "Tilia,cordata,,0,9.2,45.47", "Tilia,cordata,,12,9.9,45.47"].join("\n"), trees = treesIn(csv, [45.4, 9.1, 45.5, 9.3]);
  assert.deepEqual(trees.map((t) => [t.lat, t.lon, t.tall]), [[45.46, 9.19, 22], [45.47, 9.2, 9]]);
  assert.throws(() => treesIn("a,b\n1,2", [0, 0, 1, 1]), /Missing columns/);
  assert.ok(milan.box[0] < 45.4 && milan.box[3] > 9.27);
});
