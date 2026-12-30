import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { CITIES, serviceStreetsIn, surfacePassages, typicalRoofIn } from "../src/builder/records.mjs";
import { namedStreets } from "../src/builder/ways.mjs";
import { project } from "../src/builder/geo.mjs";
import { levels } from "../src/builder/roads.mjs";

const at = (path) => new URL(path, import.meta.url), files = readdirSync(at("../src/builder/cities/")).filter((f) => f.endsWith(".mjs"));

test("each city's file is named after its place, and its box holds that place", async () => {
  assert.equal(files.length, CITIES.length);
  for (const f of files) {
    const { default: city } = await import(at(`../src/builder/cities/${f}`)), [, country, place] = /^([a-z]{2})-(.+)\.mjs$/.exec(f), [s, w, n, e] = city.box;
    const { center: [lat, lon] } = JSON.parse(readFileSync(at(`../../../places/${country}/${place}/place.json`), "utf8"));
    assert.ok(lat > s && lat < n && lon > w && lon < e, `${f}: its box doesn't hold ${place}`);
  }
});
test("no two cities' boxes overlap, so it never matters which is read first", () => {
  for (const [i, { box: [s, w, n, e] }] of CITIES.entries()) for (const { box: [a, b, c, d] } of CITIES.slice(i + 1)) assert.ok(s >= c || a >= n || w >= d || b >= e, `[${[s, w, n, e]}] overlaps [${[a, b, c, d]}]`);
});

test("Seoul estimates tiled roofs only for low houses in the lanes", () => {
  const center = [37.5745, 126.987], roof = typicalRoofIn(center);
  const house = { n: 42, size: 100, box: [-10, -10, 10, 10], ring: [[-10, -10], [10, -10], [10, 10], [-10, 10]], t: { building: "house" } };
  for (const at of [[37.5735, 126.9898], [37.582, 126.984]]) {
    const p = project(at);
    assert.ok(roof(house, p)[2]);
    assert.equal(roof({ ...house, t: { building: "house", "roof:shape": "flat" } }, p), undefined);
    assert.equal(roof({ ...house, how: 2, height: 14 }, p), undefined);
  }
  assert.equal(roof(house, project(center)), undefined);
});

test("Nakwon streets run at grade without opening unrelated tunnels", () => {
  const streets = [517318140, 1].map((id) => ({ id, tags: { highway: "primary", tunnel: "yes", layer: "-1" } }));
  surfacePassages([37.5745, 126.987], streets);
  assert.deepEqual(streets[0].tags, { highway: "primary" });
  assert.equal(streets[1].tags.tunnel, "yes");
});

test("a street that passes under a bridge keeps its own level", () => {
  // Rua Nova do Carvalho in Lisbon, under Rua do Alecrim. Its passage is 9 m long, and the map calls it a tunnel.
  const at = ([x, y]) => ({ lat: 38.709 + y / 111320, lon: -9.169 + x / 86870 }), way = (id, points, tags) => ({ id, nodes: points.map(String), tags: { highway: "residential", ...tags }, geometry: points.map(at) });
  const map = () => [way(1, [[-80, 0], [-4.5, 0]]), way(2, [[-4.5, 0], [4.5, 0]], { tunnel: "yes", layer: "-1" }), way(3, [[4.5, 0], [80, 0]]), way(4, [[0, -90], [0, -6]]), way(5, [[0, -6], [0, 6]], { bridge: "yes", layer: "1" }), way(6, [[0, 6], [0, 90]]), way(7, [[-80, 0], [-80, -90], [0, -90]])];
  const ways = map();
  surfacePassages([38.709, -9.169], ways);
  assert.deepEqual(ways[1].tags, { highway: "residential" });
  const r = levels(ways, { to: (q) => [(q.lon + 9.169) * 86870, (q.lat - 38.709) * 111320] }), high = (x, y) => Math.max(...r.V.map((v, i) => (Math.hypot(v.x - x, v.y - y) < 1.5 ? r.h[i] : 0)));
  assert.ok(r.V.every((v, i) => Math.abs(v.y) > 0.5 || Math.abs(v.x) < 1 || r.h[i] < 0.1), "the street below stays on the ground");
  assert.ok(high(0, 6) > 4, "and the bridge clears it");
  // A long tunnel, and one that nothing crosses, stay closed.
  const others = [way(8, [[-60, 0], [60, 0]], { tunnel: "yes" }), way(9, [[200, 0], [210, 0]], { tunnel: "yes" }), way(5, [[0, -6], [0, 6]], { bridge: "yes" })];
  surfacePassages([38.709, -9.169], others);
  assert.deepEqual(others.map((w) => w.tags.tunnel), ["yes", "yes", undefined]);
});

test("a city can draw a service road by its name", () => {
  const names = serviceStreetsIn([-39.8142, -73.2459]), geometry = [{ lat: 0, lon: 0 }, { lat: 0, lon: 0.001 }];
  const ways = ["Avenida Rector Eduardo Morales Miranda", "Another"].map((name) => ({ tags: { highway: "service", name }, geometry }));
  assert.deepEqual(namedStreets(ways, names).map((w) => w.tags), [{ highway: "unclassified", name: "Avenida Rector Eduardo Morales Miranda" }]);
  assert.equal(serviceStreetsIn([48.8566, 2.3522]), null);
});
