import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { kindOf, postboxesFrom } from "../src/builder/postboxes.mjs";
import { checkPostboxes } from "../src/check.mjs";
import { worldOf } from "../src/engine/explore/collide.ts";
import { bodyOf, LOOKS, postboxesOf, seatOf } from "../src/engine/explore/postboxes.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { thingsOf } from "../src/engine/explore/things.ts";
import { KINDS, POSTS } from "../src/engine/postbox-kinds.mjs";
import { solidsOf } from "../src/engine/pick.ts";

const flat = () => 0, box = (id, tags = {}, lat = 51.5, lon = -0.1) => ({ type: "node", id, lat, lon, tags: { amenity: "post_box", ...tags } });
const only = (tags, id = "gb/london") => postboxesFrom([box(1, tags)], id)[0]?.slice(3);

test("a postbox is what the map says it is", () => {
  assert.equal(kindOf({ "post_box:type": "pillar", "post_box:design": "type_c" }), "oval");
  assert.equal(kindOf({ "post_box:type": "pillar", "post_box:design": "type_b" }), "pillar");
  assert.equal(kindOf({ "post_box:type": "lamp" }), "lamp");
  assert.equal(kindOf({}), "usual");
  assert.deepEqual(only({ operator: "Royal Mail", "post_box:type": "wall" }), ["wall"]);
  assert.deepEqual(only({}), []);
});
test("a color is kept only when it isn't the usual one", () => {
  assert.deepEqual(only({ colour: "red" }), []);
  assert.deepEqual(only({ colour: "gold", operator: "Royal Mail" }), ["usual", "#c39a34"]);
  assert.deepEqual(only({ colour: "#005EB8", operator: "Royal Mail" }), ["usual", "#005eb8"]);
  assert.deepEqual(only({ operator: "Poste Vaticane" }, "it/rome"), ["usual", "#e6b422"]);
});
test("the yellow pillar of Correos is in, and its blue and green sack boxes stay out", () => {
  assert.deepEqual(only({ operator: "Correos", colour: "yellow" }, "es/barcelona"), []);
  assert.deepEqual(only({ operator: "Sociedad Estatal de Correos y Telégrafos", "post_box:type": "pillar" }, "es/granada"), ["pillar"]);
  for (const colour of ["blue", "green"]) assert.equal(only({ operator: "Correos", colour }, "es/barcelona"), undefined, colour);
});
test("other carriers, private boxes and boxes indoors stay out", () => {
  for (const tags of [{ operator: "UPS" }, { colour: "white" }, { access: "private" }, { indoor: "yes" }, { operator: "USPS-removed" }, { "post_box:type": "community" }, { name: "Amazon locker - example" }]) assert.equal(only(tags, "us/chicago"), undefined, JSON.stringify(tags));
  assert.deepEqual(only({ operator: "United States Postal Service" }, "us/chicago"), []);
  assert.deepEqual(postboxesFrom([box(1)], "br/recife"), []);
});
test("the check finds a file that something else wrote", () => {
  const about = { center: [51.5, -0.1], reach: 1000, id: "gb/london" }, file = { source: "OpenStreetMap contributors", read: "2026-12-27" };
  assert.deepEqual(checkPostboxes({ ...file, boxes: postboxesFrom([box(1), box(2, { "post_box:type": "lamp" })], "gb/london") }, about), []);
  assert.equal(checkPostboxes({ ...file, boxes: [["n1", 52, -0.1], ["n1", 51.5, -0.1, "round"]] }, about).length, 3);
  assert.equal(checkPostboxes({ boxes: [] }, about).length, 1);
});
test("every post has postboxes, which stand on the ground, are light, and are as large as they say", () => {
  assert.deepEqual(Object.keys(LOOKS).sort(), Object.keys(POSTS).sort());
  for (const [country, looks] of Object.entries(LOOKS)) for (const [kind, look] of Object.entries(looks)) {
    assert.ok(KINDS.includes(kind), `${country} ${kind}`);
    for (const [make, foot] of [[look.make, 0], ...(look.hang ? [[look.hang.make, look.hang.up]] : [])]) {
      const all = new THREE.Box3();
      let corners = 0;
      for (const [g, color] of make(POSTS[country].paint)) { assert.match(color, /^#[0-9a-f]{6}$/); g.computeBoundingBox(); all.union(g.boundingBox); corners += g.index?.count ?? g.attributes.position.count; }
      assert.ok(Math.abs(all.min.y - foot) < 0.03, `${country} ${kind} starts at ${all.min.y}`);
      assert.ok(all.max.y <= look.tall + 0.15 && all.max.x - all.min.x <= look.wide + 0.1, `${country} ${kind}`);
      assert.ok(corners / 3 < 700, `${country} ${kind} has ${corners / 3} triangles`);
    }
  }
});

// A street 10 meters wide from west to east, and a house 10 meters tall whose front is 9 meters south of its middle.
const street = roadsOf([[10, -200, 0, 200, 0]]), town = () => worldOf(solidsOf({ buildings: [["w1", 20, -20, -18, 20, -18, 20, -38, -20, -38]] }, flat), flat, []), { pillar, wall } = LOOKS.gb, { usual: yellow } = LOOKS.fr;
test("one in the road moves to the curb, and faces the sidewalk", () => {
  const s = seatOf(town(), street, 5, 4, pillar);
  assert.ok(s.z > 5.2 && s.z < 6.2 && Math.abs(s.x - 5) < 0.01, JSON.stringify(s));
  // Turned to the south, away from the street.
  assert.ok(Math.cos(s.turn) > 0.99);
});
test("one on free ground stays exactly where the map has it", () => {
  const s = seatOf(town(), street, 5, 7.5, pillar);
  assert.deepEqual([s.x, s.z], [5, 7.5]);
  assert.ok(Math.cos(s.turn) < -0.99);
});
test("one beside a wall hangs on it, and a pillar stands in front of it", () => {
  for (const z of [8.8, 9.6]) {
    const s = seatOf(town(), street, 5, z, yellow);
    assert.ok(s.hung && Math.abs(s.z - 9 + yellow.deep / 2) < 0.05 && Math.cos(s.turn) < -0.99, JSON.stringify(s));
    const p = seatOf(town(), street, 5, z, pillar);
    assert.ok(!p.hung && p.z < 9 - pillar.deep / 2, JSON.stringify(p));
  }
  assert.ok(seatOf(town(), street, 5, 12, wall).hung);
  assert.equal(seatOf(town(), street, 5, 7.5, wall).hung, true);
  assert.equal(seatOf(town(), street, 50, 9, wall).hung, false);
});
test("one deep inside a building stays out", () => assert.equal(seatOf(town(), street, 0, 14, pillar), null));
test("people bump into a postbox, and the ones out of reach aren't drawn", () => {
  const things = thingsOf(flat, street), scene = new THREE.Scene(), light = Object.fromEntries(["uSun", "uBeam", "uShade", "uHorizon", "uNight", "uStorm", "uFar"].map((k) => [k, { value: 0 }]));
  const mail = postboxesOf(scene, street, town(), light, "gb/london", { boxes: [["n1", 0, 5], ["n2", 0, 5, "usual", "#c39a34"], ["n3", 0, 900]] }, ([lat, lon]) => [lon, lat + 7.5], things.box);
  mail.follow(0, 0);
  assert.deepEqual(scene.children.map((m) => m.count), [1, 1]);
  assert.equal(things.push({ x: 5.1, y: 0, z: 7.5 }, 0.35, 1.8), true);
  assert.equal(things.push({ x: 7, y: 0, z: 7.5 }, 0.35, 1.8), false);
  mail.follow(900, 0);
  assert.deepEqual(scene.children.map((m) => m.count), [1, 0]);
  mail.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(things.push({ x: 5.1, y: 0, z: 7.5 }, 0.35, 1.8), false);
});
test("a wide postbox stops people at both ends, whichever way it faces", () => {
  const { oval } = LOOKS.gb;
  for (const turn of [0, Math.PI / 2, 2]) {
    const things = thingsOf(flat, street), end = oval.wide / 2 - 0.05, at = (along, out) => ({ x: 5 + Math.cos(turn) * along + Math.sin(turn) * out, y: 0, z: 7.5 - Math.sin(turn) * along + Math.cos(turn) * out });
    things.box(bodyOf({ x: 5, z: 7.5, turn, hung: false }, oval));
    for (const side of [-1, 1]) {
      assert.equal(things.push(at(side * end, 0), 0.01, 1.8), true);
      assert.equal(things.push(at(side * (oval.wide / 2 + 0.05), 0), 0.01, 1.8), false);
    }
    assert.equal(things.push(at(0, oval.deep / 2 + 0.05), 0.01, 1.8), false);
  }
  assert.equal(bodyOf({ x: 0, z: 0, turn: 0, hung: false }, pillar).length, 1);
});
