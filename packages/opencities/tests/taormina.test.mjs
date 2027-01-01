import assert from "node:assert/strict";
import { test } from "node:test";
import { ledge, stays, uphill } from "../src/builder/cities/it-taormina.mjs";
import { footing } from "../src/engine/hills.ts";
import { inside } from "../src/builder/geo.mjs";

test("a road on a ledge climbs evenly from one end to the other, without gaps", () => {
  const line = [[37.8595, 15.2774], [37.8593, 15.2774], [37.8593, 15.2777]], floors = ledge({ up: [100, 110], wide: 6, line });
  assert.ok(floors.every((f, i) => !i || f.up > floors[i - 1].up) && floors[0].up < 100.5 && floors.at(-1).up > 109.5);
  for (let t = 0; t <= 1; t += 0.02) for (const [a, b] of [[line[0], line[1]], [line[1], line[2]]]) {
    const spot = [a[1] + (b[1] - a[1]) * t, a[0] + (b[0] - a[0]) * t];
    assert.ok(floors.some((f) => inside(spot, f.corners.map(([lat, lon]) => [lon, lat]))));
  }
});

test("a house that OpenStreetMap draws already isn't added a second time", () => {
  const house = (lat, lon, d = 0.00003) => ({ ring: [[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d]] });
  for (const [lat, lon] of [[37.81974, 15.254628], [37.819351, 15.253362], [37.848963, 15.286501]]) assert.equal(stays(house(lat, lon)), false);
  assert.equal(stays(house(37.820040, 15.254628)), true);
});

test("on a slope, the viewer draws a roof where the survey has it", () => {
  // The ground climbs 10 m from the south wall to the north wall, and the block's lowest foot is 6 m below this house.
  const ring = [[15.28, 37.85], [15.2801, 37.85], [15.2801, 37.8501], [15.28, 37.8501]], at = (lat) => 100 + (lat - 37.85) * 1e5, near = (a, b) => assert.ok(Math.abs(a - b) < 0.11, `${a} isn't ${b}`);
  // The viewer's own rule for where a building stands. The ring is in degrees here, and the ground takes north as minus y.
  const drawn = (q) => { const { foot, rise } = footing((x, y) => at(-y), ring.map(([lon, lat]) => ({ x: lon, y: lat }))); return foot + rise + uphill({ ring, ...q }, at).m; };
  near(drawn({ ground: 94, m: 20 }), 114);
  near(drawn({ ground: 100, m: 14 }), 114);
  near(drawn({ island: true, m: 9 }), 114);
  // A roof below the uphill corner is lifted 1 m above it.
  near(drawn({ ground: 100, m: 4 }), 111);
});
