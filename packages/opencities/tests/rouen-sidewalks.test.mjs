import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { streetNear } from "../src/engine/explore/street-near.ts";
import { mappedSidewalk, streetsOf } from "../src/engine/explore/streets.ts";
import { groundOf } from "../src/engine/hills.ts";
import { roadFactsOf } from "../src/engine/road-facts.ts";

const skin = { defines: {}, uniforms: {} };
const quays = new Set(JSON.parse(readFileSync(new URL("../../../places/fr/rouen/place.json", import.meta.url))).mappedSidewalks.quays);

test("walking arrivals prefer a mapped side nearby, and leave drivers in their lane", () => {
  const roads = [[10, -100, 0, 100, 0], [8, -100, 18, 100, 18]];
  const sidewalk = i => ({ left: i === 1, right: false });
  const near = (lines, lane) => streetNear(lines, [], 0, 0, lane, undefined, sidewalk);
  assert.ok(Math.abs(near(roads).z + 14.6) < 0.001);
  assert.ok(Math.abs(near(roads.slice(0, 1)).z - 6.6) < 0.001);
  assert.ok(Math.abs(near([roads[0], [8, -100, 100, 100, 100]]).z - 6.6) < 0.001);
  assert.equal(Math.abs(near(roads, { left: false, facing: 0 }).z), 2.5);
});

test("late sidewalk facts respect the direction of each road and leave unknown sides alone", () => {
  const roads = [[8, -100, 0, 100, 0], [8, 100, 80, -100, 80]];
  const streets = streetsOf(new THREE.Scene(), roads, [], () => 0, skin);
  try {
    streets.follow(0, 0, []);
    assert.ok(streets.floor(0, 0, -6) > 0.15);
    streets.sidewalks(() => ({ left: false }));
    streets.follow(0, 0, []);
    assert.equal(streets.floor(0, 0, -6), 0);
    assert.ok(streets.floor(0, 0, 6) > 0.15);
    assert.equal(streets.floor(0, 0, -34), 0);
    assert.ok(streets.floor(0, 0, -46) > 0.15);
    assert.equal(streets.treeBed(0, -6, 1, 0, 0.6), null);
  } finally { streets.dispose(); }
});

test("a T junction keeps its opening without rounding a corner onto a missing sidewalk", () => {
  const roads = [[10, -140, 0, 140, 0], [8, 0, 0, 0, 120]];
  const streets = streetsOf(new THREE.Scene(), roads, [], () => 0, skin);
  try {
    streets.sidewalks(i => i === 1 ? { left: false, right: true } : undefined);
    streets.follow(0, 0, []);
    assert.equal(streets.floor(-5, 0, -13), 0);
    assert.ok(streets.floor(5, 0, -13) > 0.15);
    assert.ok(streets.floor(-20, 0, -8) > 0.15);
    for (let y = 0; y <= 40; y++) assert.ok(streets.floor(0, 0, -y) < 0.04);
  } finally { streets.dispose(); }
});

test("a narrow strip follows the gap between the two quays", () => {
  const roads = [[10, -120, 0, 120, 0], [10, 120, 26, -120, 26]];
  const streets = streetsOf(new THREE.Scene(), roads, [], () => 0, skin);
  try {
    streets.sidewalks(i => i === 1 ? { left: false, right: false } : { left: true });
    streets.follow(0, 0, []);
    assert.ok(streets.floor(0, 0, -7.9) > 0.15);
    assert.ok(streets.floor(0, 0, -8.1) < 0.04);
    assert.ok(streets.floor(0, 0, 11) > 0.15);
  } finally { streets.dispose(); }
});

test("in Rouen the lower lanes stay clear of raised sidewalks", () => {
  const read = name => JSON.parse(readFileSync(new URL(`../../../places/fr/rouen/${name}.json`, import.meta.url)));
  const scene = read("scene"), facts = roadFactsOf(read("road-facts"), scene);
  const world = new THREE.Scene(), ground = groundOf(scene.hills);
  const streets = streetsOf(world, scene.roads, scene.green, ground, skin, false, scene.hills.pits);
  let samples = 0;
  try {
    streets.sidewalks(i => mappedSidewalk(scene.hills.fine ? quays : undefined, facts.road(i)));
    for (const [i, [, ...p]] of scene.roads.entries()) {
      const { name, sidewalk } = facts.road(i);
      if (name !== "Voie sur Berge Rive Droite" || sidewalk?.left !== false || sidewalk.right !== false) continue;
      // Check both sides every two metres or less, including through the bends.
      for (let j = 2; j < p.length; j += 2) {
        const dx = (p[j] - p[j - 2]) / 2, dz = (p[j - 1] - p[j + 1]) / 2;
        const length = Math.hypot(dx, dz), count = Math.ceil(length / 2);
        for (let k = 0; k < count; k++) {
          const t = (k + 0.5) / count, x = p[j - 2] / 2 + dx * t, z = -p[j - 1] / 2 + dz * t;
          streets.follow(x, z, []);
          for (const side of [-3, 0, 3]) {
            const a = x + side * dz / length, b = z - side * dx / length, h = ground(a, b);
            assert.ok(streets.floor(a, h, b) < h + 0.04, `street ${i} at ${a}, ${b}`);
          }
          samples++;
        }
      }
    }
    assert.ok(samples > 500, "check at least a kilometre of the lower road");
  } finally { streets.dispose(); }
});

test("on the old Rouen terrain a quay keeps its mapped sides without cutting a hole in the slope", () => {
  const road = { name: "Quai de Paris", sidewalk: { left: true, right: false } };
  assert.deepEqual(mappedSidewalk(undefined, road), road.sidewalk);
  assert.deepEqual(mappedSidewalk(quays, road), { ...road.sidewalk, quay: true });
});

test("an edge behind a retaining wall cannot pull asphalt up across the lower lane", () => {
  // The six-metre half-width puts the outer vertices on top of a five-metre wall.
  const ground = (x, z) => Math.abs(z) < 5 ? 1 : 6;
  for (const name of ["Voie sur Berge Rive Droite", "Rue ordinaire"]) {
    const world = new THREE.Scene();
    const streets = streetsOf(world, [[12, -120, 0, 120, 0]], [], ground, skin);
    try {
      streets.sidewalks(() => mappedSidewalk(quays, { name, sidewalk: { left: false, right: true } }));
      streets.follow(0, 0, []);
      world.updateMatrixWorld(true);
      const height = z => new THREE.Raycaster(new THREE.Vector3(0, 10, z), new THREE.Vector3(0, -1, 0))
        .intersectObjects(world.children, false)[0].point.y;
      assert.ok(Math.abs(height(0) - 1.03) < 0.002);
      // Only the side marked as having no sidewalk on a quay is levelled.
      if (name === "Voie sur Berge Rive Droite") assert.ok(height(-4.5) <= 1.23);
      else assert.ok(height(-4.5) > 3);
      assert.ok(height(4.5) > 3);
    } finally { streets.dispose(); }
  }
});

test("a quay sidewalk cannot descend the retaining wall onto the street below", () => {
  const ground = (x, z) => z < -9 ? 1 : 6;
  const world = new THREE.Scene();
  const streets = streetsOf(world, [[12, -120, 0, 120, 0]], [], ground, skin);
  try {
    streets.sidewalks(() => mappedSidewalk(quays, { name: "Quai de Paris", sidewalk: { left: true, right: true } }));
    streets.follow(0, 0, []);
    world.updateMatrixWorld(true);
    const hits = z => new THREE.Raycaster(new THREE.Vector3(0, 10, z), new THREE.Vector3(0, -1, 0))
      .intersectObjects(world.children, false);
    assert.equal(hits(-11).length, 0);
    assert.ok(hits(11).length > 0);
  } finally { streets.dispose(); }
});
