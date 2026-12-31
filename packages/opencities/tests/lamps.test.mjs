import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { KINDS, LAMPED, kindOf } from "../src/engine/lamp-kinds.mjs";
import { LAMP_LOOKS, lampGeometry } from "../src/engine/explore/posts.ts";

test("a lamp is the kind its place and street say, and generic otherwise", () => {
  assert.equal(kindOf("es/barcelona", "Passeig de Lluís Companys"), "falques-lluis-companys");
  // Falqués also made the Passeig de Gràcia bench-lamps, but they are a different design.
  assert.equal(kindOf("es/barcelona", "Passeig de Gràcia"), "generic");
  assert.equal(kindOf("es/barcelona", "Passeig de Lluís Companys (lateral)"), "generic");
  assert.equal(kindOf("es/barcelona", undefined), "generic");
  assert.equal(kindOf("es/barcelona", ""), "generic");
  assert.equal(kindOf("gb/london", "Passeig de Lluís Companys"), "generic");
  assert.equal(kindOf("nowhere", "Main Street"), "generic");
});

test("the registry records a look and a source, never a position or a count", () => {
  for (const [place, entries] of Object.entries(LAMPED)) for (const entry of entries) {
    assert.match(place, /^[a-z]{2}\/[a-z0-9-]+$/);
    assert.ok(KINDS.includes(entry.kind) && entry.kind !== "generic", entry.kind);
    assert.ok(entry.street instanceof RegExp);
    assert.match(entry.source, /^https:\/\//);
    assert.deepEqual(Object.keys(entry).sort(), ["kind", "source", "street"]);
  }
});

test("every kind has a look, stands on the ground, is light, and is as large as it says", () => {
  assert.deepEqual(Object.keys(LAMP_LOOKS).sort(), [...KINDS].sort());
  for (const [kind, look] of Object.entries(LAMP_LOOKS)) {
    const g = lampGeometry(kind);
    g.computeBoundingBox();
    const box = g.boundingBox, triangles = g.attributes.position.count / 3;
    // The generic pole is buried half a meter; a bench sits on the ground.
    assert.ok(box.min.y >= -0.55 && box.min.y < 0.03, `${kind} starts at ${box.min.y}`);
    assert.ok(box.max.y <= look.tall + 0.05 && box.max.y > look.tall - 0.6, `${kind} is ${box.max.y} tall, says ${look.tall}`);
    assert.ok(box.max.x - box.min.x <= look.wide + 0.05, `${kind} is ${box.max.x - box.min.x} wide, says ${look.wide}`);
    assert.ok(box.max.z - box.min.z <= look.deep + 0.05, `${kind} is ${box.max.z - box.min.z} deep, says ${look.deep}`);
    // A bench-lamp is instanced on one street only (~30 procedural spots), so it may
    // carry more detail than a postbox; the generic lamp stays at 96.
    assert.ok(triangles < 1200, `${kind} has ${triangles} triangles`);
    // Something on it glows after dark (aLens 3), or it is a post, not a lamp.
    assert.ok([...g.attributes.aLens.array].some((lens) => lens > 2.5), `${kind} has no lens`);
    g.dispose();
  }
  // An unknown kind falls back to the generic lamp instead of vanishing.
  const fallback = lampGeometry("no-such-kind"), generic = lampGeometry("generic");
  assert.equal(fallback.attributes.position.count, generic.attributes.position.count);
});

test("the Falqués lamp is a bench with a column, not the generic arm", () => {
  const falques = lampGeometry("falques-lluis-companys"), generic = lampGeometry("generic");
  falques.computeBoundingBox(); generic.computeBoundingBox();
  // The arms span across the promenade, so it is deeper than it is wide, and far
  // wider than the generic lamp. Two globe lanterns hang at the arm ends (lens parts
  // low and out at the sides), and the central mast carries no lantern.
  assert.ok(falques.boundingBox.max.z - falques.boundingBox.min.z > 5);
  assert.ok(falques.boundingBox.max.x - falques.boundingBox.min.x > 2);
  assert.ok(falques.boundingBox.max.x - falques.boundingBox.min.x > generic.boundingBox.max.x - generic.boundingBox.min.x);
  // Stone at bench height, iron above it: more than one color below a meter, iron near the top.
  const colors = new Set();
  const pos = falques.attributes.position, col = falques.attributes.aColor;
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.6) colors.add([col.getX(i), col.getY(i), col.getZ(i)].map((v) => v.toFixed(2)).join(","));
  assert.ok(colors.size >= 2, [...colors].join(" | "));
  assert.ok(new THREE.Box3().setFromBufferAttribute(pos).max.y > 5);
});

import { postsOf } from "../src/engine/explore/posts.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";

test("lamps instance by kind, by the street name order, and unknown kinds fall back", () => {
  // Two streets east-west. `net` lists them main-first, as the explorer does; names list them as
  // written. The wide street is road 0 by name and road 1 in the net, so mixing the orders up
  // would put the bench-lamp on the narrow street.
  const written = [[20, -400, 0, 400, 0], [10, -400, 100, 400, 100]];
  const scene = new THREE.Scene(), world = { ground: () => 0, floor: () => 0, push: () => false };
  let solid = [];
  const posts = postsOf(scene, roadsOf([written[1], written[0]]), world, {}, [[0, 8, 10, 20], [0, 8, -45, 10]], () => {}, false, (list) => { solid = list; }, false, undefined, false, roadsOf(written));
  const counts = () => scene.children.filter((c) => c.isInstancedMesh && c.count > 0).map((c) => {
    c.geometry.computeBoundingBox();
    const b = c.geometry.boundingBox;
    return [Math.round((b.max.x - b.min.x) * 10) / 10, c.count];
  }).sort();
  posts.lampKinds((road) => kindOf("es/barcelona", road === 0 ? "Passeig de Lluís Companys" : "Carrer de Mallorca"));
  posts.follow(0, 0, 0.016);
  // One bench-lamp (3 m wide) on the named street, one generic (0.4 m) on the other.
  assert.deepEqual(counts(), [[0.4, 1], [3, 1]]);
  // The bench is solid along its length, not just at its pole.
  assert.equal(solid.length, 6); // 4 pedestal corners + column, plus the generic pole
  assert.ok(solid.some((s) => s.r > 0.3 && s.tall < 1.2));
  posts.lampKinds(() => "no-such-kind");
  posts.follow(100, 0, 0.016);
  assert.deepEqual(counts(), [[0.4, 2]]);
  posts.dispose();
  assert.equal(scene.children.length, 0);
});
