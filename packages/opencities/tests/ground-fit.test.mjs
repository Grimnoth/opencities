import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { project } from "../src/builder/geo.mjs";
import { pairs } from "../src/engine/facades.ts";
import { footing, groundOf } from "../src/engine/hills.ts";
import { partGeometry } from "../src/engine/parts.ts";
import { lineOf } from "../src/engine/rails.ts";

const read = (place, file) => JSON.parse(readFileSync(new URL(`../../../places/${place}/${file}.json`, import.meta.url)));

test("the low west roof at Southover Grange clears the ground", () => {
  const scene = read("gb/lewes", "scene"), ground = groundOf(scene.hills);
  const grange = scene.parts.filter(row => row[9] === "w224754523"), west = grange.find(row => row[4] === 257 && row[10] === -723.8);
  assert.ok(west);
  const ring = pairs(west.slice(10)), shared = footing(ground, grange.flatMap(row => pairs(row.slice(10))));
  const height = west[0] / 2 + shared.foot + shared.rise;
  const { position, aWall } = partGeometry([west], () => 0, ground, undefined, false, grange.filter(row => row !== west)).attributes;
  let eave = Infinity, ridge = -Infinity;
  for (let i = 0; i < position.count; i++) {
    if (aWall.getY(i) >= 0) continue;
    eave = Math.min(eave, position.getY(i));
    ridge = Math.max(ridge, position.getY(i));
  }
  assert.ok(eave - Math.max(...ring.map(({ x, y }) => ground(x, -y))) > 2.5);
  assert.ok(Math.abs(ridge - height) < 0.15);
});

for (const place of ["us/stanford", "us/redwood-city"]) {
  test(`${place} shows the surveyed creek-side grade without burying Caltrain`, () => {
    const scene = read(place, "scene"), ground = groundOf(scene.hills), geo = project(read(place, "place").center);
    const at = (lat, lon) => geo.exact({ lat, lon }).map((v, i) => v / (i ? -2 : 2));
    for (const [lat, lon, survey] of [[37.44915, -122.17479, 10.87], [37.44882, -122.17395, 10.80],
      [37.45017, -122.17606, 11.55], [37.45056, -122.17682, 15.69]]) {
      assert.ok(Math.abs(ground(...at(lat, lon)) - survey) < 0.6, `${lat}, ${lon}`);
    }
    const first = at(37.4491, -122.17442), second = at(37.45042, -122.17643);
    let checked = 0;
    for (const track of read(place, "rails").tracks.filter(([kind]) => kind < 2)) {
      const points = lineOf(track, 1);
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z));
        for (let j = 0; j < n; j++) {
          const t = j / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
          if (Math.hypot(x - first[0], z - first[1]) > 115 && Math.hypot(x - second[0], z - second[1]) > 105) continue;
          assert.ok(ground(x, z) <= a.y + (b.y - a.y) * t + 0.1, `track at ${x}, ${z}`);
          checked++;
        }
      }
    }
    assert.ok(checked > 100);
  });
}
