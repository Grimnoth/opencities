import assert from "node:assert/strict";
import { test } from "node:test";
import { toGrid } from "../src/builder/bavaria.mjs";
import { fromMercator } from "../src/builder/geo.mjs";
import { drawnWell, inPlanes, MUNICH, munichRoofs, planeOf, readHouses, squaresIn } from "../src/builder/munich.mjs";

const list = (ring) => `<gml:exterior><gml:LinearRing><gml:posList srsDimension="3">${[...ring, ring[0]].flat().join(" ")}</gml:posList></gml:LinearRing></gml:exterior>`;
const house = (id, { ground = 500, source = "1000", floor, roofs }) => `<bldg:Building gml:id="${id}"><gml:name>Haus</gml:name><gen:stringAttribute name="DatenquelleDachhoehe"> <gen:value>${source}</gen:value></gen:stringAttribute><gen:stringAttribute name="HoeheGrund"> <gen:value>${ground}</gen:value></gen:stringAttribute><bldg:boundedBy><bldg:GroundSurface gml:id="g">${list(floor)}</bldg:GroundSurface></bldg:boundedBy>${roofs.map((r) => `<bldg:boundedBy><bldg:RoofSurface gml:id="r"><gml:Polygon gml:id="p">${list(r)}</gml:Polygon></bldg:RoofSurface></bldg:boundedBy>`).join("")}</bldg:Building>`;
const floor = [[0, 0, 500], [10, 0, 500], [10, 20, 500], [0, 20, 500]];

test("a roof plane gives its slope and the way it faces", () => {
  // It is high in the west, so it faces east. It rises 3 m over 10 m.
  const p = planeOf([[0, 0, 8], [10, 0, 5], [10, 20, 5], [0, 20, 8]]);
  assert.deepEqual([p.size, p.lo, p.hi, p.tilt, p.faces], [200, 5, 8, 17, 90]);
  // The same corners the other way around are the same roof.
  assert.equal(planeOf([[0, 20, 8], [10, 20, 5], [10, 0, 5], [0, 0, 8]]).faces, 90);
  assert.equal(planeOf([[0, 0, 5], [10, 0, 5], [10, 20, 5], [0, 20, 5]]).tilt, 0);
});

test("a house keeps its roof planes above the ground, and a height that was only supposed is left out", () => {
  const roofs = [[[0, 0, 505], [5, 0, 509], [5, 20, 509], [0, 20, 505]], [[5, 0, 509], [10, 0, 505], [10, 20, 505], [5, 20, 509]]];
  const all = readHouses(house("a", { floor, roofs }) + house("b", { floor, roofs, source: "3000" }) + house("c", { floor, roofs: [floor] }));
  assert.equal(all.length, 1);
  assert.deepEqual([all[0].id, all[0].name, all[0].m, all[0].ring.length], ["a", "Haus", 9, 4]);
  assert.deepEqual(all[0].planes.map((p) => [p.lo, p.hi, p.faces]), [[5, 9, 270], [5, 9, 90]]);
});

test("churches and large buildings in steps are drawn plane by plane, and plain houses aren't", () => {
  const plane = (size, hi) => ({ size, hi }), pair = [plane(100, 12), plane(100, 12)];
  assert.equal(inPlanes(pair, 200, { close: true }), false);
  assert.equal(inPlanes(pair, 200, { church: true }), true);
  assert.equal(inPlanes([plane(500, 20), plane(400, 12)], 900), true);
  // A small house in steps counts only near what people come to see.
  assert.equal(inPlanes([plane(150, 20), plane(100, 12)], 250), false);
  assert.equal(inPlanes([plane(150, 20), plane(100, 12)], 250, { close: true }), true);
  // A tower counts, however small it is.
  assert.equal(inPlanes([plane(900, 15), plane(20, 40)], 920), true);
});

test("the squares of a box hold all of it", () => {
  const all = new Set(squaresIn(MUNICH).map(String));
  for (const lat of [MUNICH[0], MUNICH[2]]) for (const lon of [MUNICH[1], MUNICH[3]]) { const [e, n] = toGrid(lat, lon); assert.ok(all.has(`${Math.floor(e / 1000)},${Math.floor(n / 1000)}`)); }
});

test("one mapped turret doesn't hide the survey's roof of a whole palace", () => {
  assert.equal(drawnWell([{ size: 90 }], 20_000), false);
  assert.equal(drawnWell([{ size: 300 }, { size: 250 }], 1000), true);
  assert.equal(drawnWell([], 1000), false);
});

test("the houses of another city, on another grid, are drawn the same way", async () => {
  // A square of 20 m in Berlin, on UTM zone 33, whose middle is 15 degrees east.
  const ring = [[0, 0], [20, 0], [20, 20], [0, 20]].map(([x, y]) => [391_430 + x, 5_820_080 + y]), geometry = [...ring, ring[0]].map(([e, n]) => { const [lon, lat] = fromMercator(e - 500_000, n, 15, 0.9996); return { lat, lon }; });
  const buildings = [{ type: "way", id: 1, tags: { building: "yes" }, geometry }], houses = async () => [{ id: "a", m: 22, ring, planes: [{ ring, size: 400, lo: 22, hi: 22, tilt: 0, faces: 0 }] }];
  const found = await munichRoofs(buildings, [52.4, 13.3, 52.6, 13.5], { center: [52.514, 13.39], houses, zone: 15 });
  assert.equal(found.added, 1);
  assert.equal(buildings[0].tags.height, "22.0");
});
