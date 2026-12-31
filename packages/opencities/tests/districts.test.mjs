import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { districtSign, projectedDistricts } from "../src/engine/explore/signs/districts.js";

// Both points are on the same street where it extends beyond the district.
for (const [id, name, style, name2, inside, outside] of [
  ["us/san-francisco", "Grant Avenue", "san-francisco-chinatown", "都板街", [37.795148, -122.406495], [37.798778, -122.407227]],
  ["us/new-york", "Canal Street", "new-york-chinatown", "堅尼街", [40.716831, -73.997766], [40.719401, -74.001881]],
  ["us/los-angeles", "West College Street", "los-angeles-chinatown", "大學街", [34.064026, -118.237482], [34.065304, -118.241167]],
  ["us/honolulu", "Maunakea Street", "honolulu-chinatown", "摩那基亞街", [21.311234, -157.864778], [21.314465, -157.859692]],
  ["ca/vancouver", "Main Street", "vancouver-chinatown", "緬街", [49.278585, -123.099776], [49.28229, -123.099611]],
  ["ca/vancouver", "Shanghai Alley", "vancouver-chinatown", "上海巷", [49.280618, -123.104942], [49.278585, -123.099776]],
  ["gb/london", "Gerrard Street", "london-chinatown", "爵祿街", [51.511772, -0.131138], [51.519279, -0.071768]],
  ["gb/london", "Brick Lane", "london-banglatown", "ব্রিক লেন", [51.519279, -0.071768], [51.524875, -0.071695]],
  ["ca/toronto", "Bloor Street West", "toronto-koreatown", "한국마을", [43.6645, -79.4158], [43.667, -79.403]],
]) {
  test(`${id}: ${name} only in the signed corridor`, () => {
    assert.deepEqual(districtSign(id, ...inside, name), { style, name2 });
    assert.equal(districtSign(id, ...outside, name), undefined);
  });
}

test("a signed corner does not confer its style on another street or place", () => {
  assert.equal(districtSign("us/los-angeles", 34.064026, -118.237482, "North Broadway"), undefined);
  assert.equal(districtSign("us/los-angeles", 34.064026, -118.237482, "East College Street"), undefined);
  assert.equal(districtSign("us/los-angeles", 34.1016, -118.305, "Hollywood Boulevard"), undefined);
  assert.equal(districtSign("us/other", 40.716831, -73.997766, "Canal Street"), undefined);
  assert.equal(districtSign("gb/london", 51.519279, -0.071768, "constructor"), undefined);
});

test("parks and historic districts have their own signs, and the streets outside keep the city's", () => {
  for (const [id, name, inside, outside, style, name2] of [
    ["us/san-francisco", "Arguello Boulevard", [37.7985, -122.4595], [37.785, -122.4591], "presidio"],
    ["us/seattle", "Lake Washington Boulevard South", [47.59, -122.287], [47.7, -122.287], "seattle-olmsted"],
    ["us/new-york", "Wall Street", [40.7065, -74.009], [40.7203, -74.0], "new-york-downtown"],
    ["us/new-york", "Broadway", [40.7075, -74.0113], [40.7203, -74.0], "new-york-downtown", "Canyon of Heroes"],
    ["us/portland", "Northeast Knott Street", [45.5414, -122.65], [45.5414, -122.67], "portland-historic", "Irvington"],
    ["us/portland", "Northwest 4th Avenue", [45.525, -122.6745], [45.53, -122.6745], "portland-chinatown", "西北第四街"],
  ]) {
    const own = name2 ? { style, name2 } : { style };
    assert.deepEqual(districtSign(id, ...inside, name), own, name);
    assert.equal(districtSign(id, ...outside, name), undefined, name);
    assert.deepEqual(projectedDistricts(id, ([lat, lon]) => [lon * 1000, -lat * 1000])({ x: inside[1] * 1000, z: -inside[0] * 1000 }, name), own, name);
  }
  assert.equal(districtSign("us/seattle", 47.59, -122.287, "Lakeside Avenue South"), undefined, "cross streets stay green");
  assert.equal(districtSign("us/new-york", 40.7065, -74.0032, "South Street"), undefined, "the Seaport keeps its brown signs");
});

test("the Presidio's edge follows its corners, not the streets of the city beside it", () => {
  const file = JSON.parse(readFileSync(new URL("../../../places/us/san-francisco/signs.json", import.meta.url), "utf8")), signed = new Set();
  for (const [lat, lon, a, , b] of file.corners) for (const [name] of [file.names[a], file.names[b]]) if (districtSign("us/san-francisco", lat, lon, name)?.style === "presidio") signed.add(name);
  for (const name of ["Lincoln Boulevard", "Montgomery Street", "Presidio Boulevard", "Moraga Avenue", "Funston Avenue"]) assert.ok(signed.has(name), name);
  for (const name of ["Lyon Street", "Lake Street", "Broadway", "Pacific Avenue", "Richardson Avenue", "Baker Street"]) assert.ok(!signed.has(name), name);
});
