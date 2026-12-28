import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { paintRoads, photoKey, PHOTOS, photosAt } from "../src/builder/ground.mjs";
import { readPaths, roofColor, tilesFor, toGrid } from "../src/builder/nrw.mjs";

test("Oelde has the state's aerial photo, and a town in Bavaria has none", () => {
  assert.equal(photoKey("de", [51.8256, 8.1443]), "nrw");
  assert.equal(photosAt("de", [51.8256, 8.1443]), PHOTOS.nrw);
  assert.equal(photosAt("de", [50.2, 10.08]), null);
  // The newest version of the service wants the latitude first.
  assert.match(decodeURIComponent(PHOTOS.nrw.at([8.1, 51.8, 8.2, 51.9], 512)), /BBOX=51\.8,8\.1,51\.9,8\.2&WIDTH=512/);
});

test("roads are painted into a photo where they are, and nothing else changes", async () => {
  const size = 100, photo = await sharp({ create: { width: size, height: size, channels: 3, background: "#00ff00" } }).png().toBuffer();
  // 50 m to each side, so a pixel is a meter. The road is 10 m wide and runs north, 20 m east of the photo's middle.
  const { data } = await sharp(await paintRoads(photo, [[10, 440, -200, 440, 200]], { half: 50, middle: [200, 0], color: "#000000", strength: 0.5 })).raw().toBuffer({ resolveWithObject: true });
  const green = (x, y) => data[(y * size + x) * 3 + 1];
  assert.ok(Math.abs(green(70, 50) - 128) < 4 && Math.abs(green(70, 5) - 128) < 4);
  for (const [x, y] of [[50, 50], [62, 50], [78, 50], [5, 95]]) assert.equal(green(x, y), 255);
  // A road that lies outside leaves the photo as it is.
  assert.equal(await paintRoads(photo, [[10, 4000, 0, 4000, 100]], { half: 50 }), photo);
});

test("a spot in Oelde lies where the state's grid has it, and back", () => {
  const [east, north] = toGrid([8.145, 51.825]);
  assert.ok(Math.abs(east - 441075.6) < 1 && Math.abs(north - 5741920.1) < 1);
});

test("paths come from the land register, without the grass beside them", () => {
  const land = (id, points, more = "") => `<wfs:member><Nutzung gml:id="${id}"><oid>${id}</oid><geometrie><gml:MultiSurface srsName="urn:ogc:def:crs:EPSG::25832"><gml:surfaceMember><gml:Polygon gml:id="p"><gml:exterior><gml:LinearRing><gml:posList>${points}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></gml:surfaceMember></gml:MultiSurface></geometrie><nutzart>Weg</nutzart>${more}</Nutzung></wfs:member>`;
  const found = readPaths(`<wfs:FeatureCollection>${land("A", "441017.528 5742046.074 441017.819 5742037.103 441018.215 5742024.875 441017.528 5742046.074")}${land("B", "441032 5741971 441048 5741972 441055 5741972 441032 5741971", "<bez>Begleitfläche Weg</bez>")}</wfs:FeatureCollection>`);
  assert.deepEqual([...found.keys()], ["A 0"]);
  const [[[lon, lat], ...rest]] = found.get("A 0");
  assert.equal(rest.length, 3);
  assert.ok(Math.abs(lon - 8.14414) < 1e-4 && Math.abs(lat - 51.82612) < 1e-4);
});

test("a path is painted as an area, and a road goes over it", async () => {
  const size = 100, photo = await sharp({ create: { width: size, height: size, channels: 3, background: "#000000" } }).png().toBuffer();
  const { data } = await sharp(await paintRoads(photo, [[10, 0, -200, 0, 200]], { half: 50, color: "#00ff00", strength: 1, paths: [[[-60, -20, 60, -20, 60, 20, -60, 20]]], pathColor: "#ff0000", pathStrength: 1 })).raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => [...data.subarray((y * size + x) * 3, (y * size + x) * 3 + 3)];
  assert.deepEqual([at(25, 50), at(50, 50), at(25, 30)], [[255, 0, 0], [0, 255, 0], [0, 0, 0]]);
});

test("a box finds the squares of the 3D model that it touches", () => {
  assert.deepEqual(tilesFor([51.8256, 8.1443, 51.8257, 8.1444]), [[441, 5741]]);
  assert.equal(tilesFor([51.7717, 8.0571, 51.8795, 8.2315]).length, 14 * 14);
});

test("a roof is clay when its sunny side is red, and gray when only the light is warm", () => {
  // Half of a roof lies in blue shade.
  const shade = Array.from({ length: 20 }, () => [48, 56, 70]), sunny = (rgb) => [...shade, ...Array.from({ length: 20 }, () => rgb)];
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), warm = (c) => { const [r, , b] = rgb(c); return r / b; };
  const clay = roofColor(sunny([200, 140, 115])), brown = roofColor(sunny([150, 142, 132]));
  assert.ok(warm(clay) > 1.6 && warm(brown) > 1.15 && warm(brown) < 1.5, `${clay} ${brown}`);
  assert.ok(warm(roofColor(sunny([160, 160, 158]))) < 1.05);
  assert.equal(roofColor([[230, 231, 228]]), "#bdbdb8");
  // Two gray roofs, one a little darker, don't come out the same.
  assert.notEqual(roofColor([[100, 100, 100]]), roofColor([[110, 110, 110]]));
});
