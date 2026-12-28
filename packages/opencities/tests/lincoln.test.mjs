import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { paintListed } from "../src/builder/listed.mjs";

const CENTER = [52.2, 0.12], PAINTS = { brick: { walls: ["#c3b184"], roofs: ["#666a70"] } };
const house = (id, lat, lon, tags = {}) => ({ type: "way", id, tags: { building: "house", ...tags }, geometry: [[0, 0], [0, 2e-4], [1e-4, 2e-4], [1e-4, 0], [0, 0]].map(([a, b]) => ({ lat: lat + a, lon: lon + b })) });

test("a listed building gets the colors of its kind, and so do its parts", () => {
  const listed = house(1, 52.2, 0.12), far = house(2, 52.21, 0.12), sections = [{ id: 101, tags: {} }, { id: 202, tags: {} }];
  assert.equal(paintListed([listed, far], [[52.20005, 0.1201, "brick"]], CENTER, PAINTS, sections), 1);
  assert.equal(listed.tags["building:colour"], "#c3b184"); assert.equal(listed.tags["roof:colour"], "#666a70");
  assert.equal(far.tags["building:colour"], undefined); assert.equal(sections[0].tags["building:colour"], "#c3b184"); assert.deepEqual(sections[1].tags, {});
});

test("a color or material on the map stays, and an unknown kind is left alone", () => {
  const colored = house(1, 52.2, 0.12, { "building:colour": "#123456" }), roofed = house(2, 52.202, 0.12, { "roof:material": "thatch" }), other = house(3, 52.204, 0.12);
  assert.equal(paintListed([colored, roofed, other], [[52.20005, 0.1201, "brick"], [52.20205, 0.1201, "brick"], [52.20405, 0.1201, "stone"]], CENTER, PAINTS), 1);
  assert.equal(colored.tags["building:colour"], "#123456"); assert.equal(roofed.tags["roof:colour"], undefined); assert.equal(other.tags["building:colour"], undefined);
});

test("every old building in Lincoln's list has a spot on its map and a known kind", async () => {
  const { default: lincoln } = await import("../src/builder/cities/gb-lincoln.mjs"), [south, west, north, east] = lincoln.box;
  const { buildings } = JSON.parse(readFileSync(new URL("../src/builder/cities/gb-lincoln-listed.json", import.meta.url), "utf8"));
  assert.ok(buildings.length > 300);
  for (const [lat, lon, kind] of buildings) assert.ok(lat > south && lat < north && lon > west && lon < east && ["stone", "close", "high", "brick", "village"].includes(kind), `${lat}, ${lon}, ${kind}`);
});
