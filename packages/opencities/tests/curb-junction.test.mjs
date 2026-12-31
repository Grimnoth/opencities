import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { streetsOf } from "../src/engine/explore/streets.ts";

test("rounded T junctions carry rain and paving attributes for every vertex", () => {
  const scene = new THREE.Scene();
  const streets = streetsOf(scene, [[10,-140,0,140,0],[8,0,0,0,120]], [], (x,z) => x*.01 + z*.02, {defines:{}, uniforms:{}});
  try {
    streets.paths({walk:[], plazas:[[-12,-12,12,-12,12,12,-12,12]], cycles:[], blue:[]});
    streets.follow(0,0,[]);
    for (const {geometry:g} of scene.children) {
      const count = g.attributes.position.count;
      for (const name of ["aLie","aWay","aAlong","aRoad"]) {
        assert.equal(g.attributes[name].count, count, name);
        assert(g.attributes[name].array.every(Number.isFinite));
      }
      assert(g.index.array.every(i => i < count));
    }
    const curb = scene.children[0].geometry.attributes.position;
    assert(Math.abs((curb.getY(1)-curb.getY(0))*.002-.16)<.003);
  } finally { streets.dispose(); }
});

test("feet follow the sidewalk and the asphalt as drawn, without lifting bridges or tunnels", () => {
  const scene = new THREE.Scene();
  const streets = streetsOf(scene, [[10, -140, 0, 140, 0]], [], () => 0, { defines: {}, uniforms: {} });
  try {
    streets.follow(0, 0, []);
    assert.ok(Math.abs(streets.floor(10, 0, 6) - 0.19) < 0.002);
    // Asphalt lies 3 cm over the ground, and would cover the soles.
    assert.ok(Math.abs(streets.floor(10, 0, 0) - 0.03) < 0.002);
    assert.equal(streets.floor(10, 4, 6), 4);
    assert.equal(streets.floor(10, -4, 6), -4);
    streets.follow(800, 800, []);
    assert.equal(streets.floor(10, 0, 6), 0);
  } finally { streets.dispose(); }
});

test("tree beds follow sloped paving and stay off grass, curbs and lowered crossings", () => {
  const ground = (x, z) => x * .01 + z * .02;
  const make = (roads, parks = []) => {
    const streets = streetsOf(new THREE.Scene(), roads, parks, ground, { defines: {}, uniforms: {} });
    streets.follow(0, 0, []);
    return streets;
  };
  const road = [10, -140, 0, 140, 0];
  const street = make([road]), park = make([road], [[-200,-100,200,-100,200,100,-200,100]]);
  const crossing = make([[10,-140,0,0,0,140,0], [8,0,-140,0,0,0,140]]);
  try {
    const bed = street.treeBed(20, 7, 1, 0, .8);
    assert.ok(bed);
    assert.ok(Math.abs(bed(.8, -.8) - ground(20.8, 6.2) - .19) < .01);
    assert.equal(park.treeBed(20, 7, 1, 0, .8), null);
    assert.equal(street.treeBed(20, 5.2, 1, 0, .8), null);
    assert.equal(crossing.treeBed(0, 7, 1, 0, .8), null);
  } finally { street.dispose(); park.dispose(); crossing.dispose(); }
});

test("wet footpaths and plazas retain across, clearance and width separately from along", () => {
  const scene = new THREE.Scene();
  const streets = streetsOf(scene, [], [], () => 0, { defines: {}, uniforms: {} });
  try {
    streets.paths({ walk:[[4,-40,0,40,0]], plazas:[[140,0,144,0,144,4,140,4]], cycles:[[3,-40,8,40,8]], blue:[[2,-40,16,40,16]] });
    streets.follow(0, 0, []);
    const { aRoad: r, aAlong: a } = scene.children[2].geometry.attributes;
    for (const [layer, half] of [[3, 1.5], [4, 1]]) {
      const bike = scene.children[layer].geometry.attributes.aRoad;
      assert.equal(bike.getX(0) / 512, -half);
      assert.equal(bike.getY(0) / 512, half);
    }
    assert.equal(r.itemSize, 3);
    assert.equal(r.getX(0)/512, -2);
    assert.equal(r.getY(0)/512, 2);
    assert.equal(r.getZ(0)/128, 99);
    assert.equal(a.getX(0), 0);
    assert.equal(r.getX(r.count-4)/512, 70);
    assert.equal(r.getY(r.count-4), 0);
    assert.equal(r.getZ(r.count-4), 0);
  } finally { streets.dispose(); }
});

test("a road that enters without a shared node crosses no raised sidewalk, whatever the angle", () => {
  // Paris roads 1471 and 377 meet at a dot of 0.192. The others are steeper, gentler and bent, and one pair enters side by side.
  const turned = (degrees, x = 0) => { const a = degrees * Math.PI / 180; return [x, 0, x + 120 * Math.cos(a), 120 * Math.sin(a)].map(Math.round); };
  const cases = [[turned(90)], [turned(79)], [turned(101)], [turned(45)], [turned(150)], [turned(25)], [[1, 0, 7, 9, 90, 60]], [turned(90), turned(80, 24)]];
  for (const lines of cases) {
    const main = [10, -200, 0, 200, 0], streets = streetsOf(new THREE.Scene(), [main, ...lines.map((l) => [8, ...l])], [], () => 0, { defines: {}, uniforms: {} });
    try {
      streets.follow(0, 0, []);
      const clear = (x, y, what) => assert.ok(streets.floor(x, 0, -y) < .04, `${what} at ${x}, ${y} for ${lines}`);
      for (const l of lines) for (let i = 0; i + 3 < l.length; i += 2) {
        const [x, y, X, Y] = l.slice(i, i + 4).map((n) => n / 2), long = Math.hypot(X - x, Y - y), dx = (X - x) / long, dy = (Y - y) / long;
        for (let s = 0; s < long; s++) for (const u of [-3.5, 0, 3.5]) if (i === 0 || s > 3) clear(x + dx * s - dy * u, y + dy * s + dx * u, "entering road");
      }
      for (let x = -60; x <= 60; x++) for (const y of [-4.5, 0, 4.5]) clear(x, y, "main road");
      assert.ok(streets.floor(0, 0, 8) > .15, "the far sidewalk stays");
      assert.ok(streets.floor(-80, 0, -8) > .15 && streets.floor(80, 0, 8) > .15, "the sidewalk goes on beyond");
    } finally { streets.dispose(); }
  }
});

test("a road that enters beside a corner is not covered by it, on either road", () => {
  const streets = streetsOf(new THREE.Scene(), [[10, -200, 0, 200, 0], [8, 0, 0, 0, 120], [6, 0, 26, 120, 26]], [], () => 0, { defines: {}, uniforms: {} });
  try {
    streets.follow(0, 0, []);
    // Its other edge lies on the main road's own sidewalk, which runs beside it.
    for (let x = 0; x <= 55; x++) for (const y of [13, 15.5]) assert.ok(streets.floor(x, 0, -y) < .04, `third road at ${x}, ${y}`);
    for (let y = 0; y <= 55; y++) for (const u of [-3.5, 0, 3.5]) assert.ok(streets.floor(u, 0, -y) < .04, `entering road at ${u}, ${y}`);
    for (let x = -60; x <= 60; x++) for (const y of [-4.5, 0, 4.5]) assert.ok(streets.floor(x, 0, -y) < .04, `main road at ${x}, ${y}`);
    assert.ok(streets.floor(-6, 0, -13) > .15, "the sidewalk across from the third road stays");
  } finally { streets.dispose(); }
});
