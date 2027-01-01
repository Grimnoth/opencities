import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { KINDS, LAMPED, PLACED, kindOf, placedOf } from "../src/engine/lamp-kinds.mjs";
import { LAMP_LOOKS, lampGeometry } from "../src/engine/explore/posts.ts";

test("a lamp is the kind its place and street say, and generic otherwise", () => {
  assert.equal(kindOf("es/barcelona", "Passeig de Lluís Companys"), "falques-lluis-companys");
  // Falqués also made the Passeig de Gràcia bench-lamps, a different design with its own kind.
  // The whole-name match is the central roadway only: the lateral service roads stay generic,
  // and so do other streets with Gràcia in the name.
  assert.equal(kindOf("es/barcelona", "Passeig de Gràcia"), "falques-passeig-de-gracia");
  assert.equal(kindOf("es/barcelona", "Passeig de Gràcia (lateral Besòs)"), "generic");
  assert.equal(kindOf("es/barcelona", "Passeig de Gràcia (lateral Llobregat)"), "generic");
  assert.equal(kindOf("es/barcelona", "Travessera de Gràcia"), "generic");
  assert.equal(kindOf("es/barcelona", "Carrer Gran de Gràcia"), "generic");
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

test("the Passeig de Gràcia lamp is a trencadís bench with two lanterns, seat away from the road", () => {
  const g = lampGeometry("falques-passeig-de-gracia");
  g.computeBoundingBox();
  const box = g.boundingBox, pos = g.attributes.position, col = g.attributes.aColor, lens = g.attributes.aLens;
  // Deeper than wide: the arm reaches over the roadway (+z) and the lower lantern over the
  // sidewalk (-z), while the bench runs along the street.
  assert.ok(box.max.z > 1.7 && box.min.z < -2, `z ${box.min.z}..${box.max.z}`);
  assert.ok(box.max.x - box.min.x > 2.4 && box.max.x - box.min.x < 3);
  // Two opal globes glow: one high over the roadway, one lower over the sidewalk.
  const globes = [];
  for (let i = 0; i < pos.count; i++) if (lens.getX(i) > 2.5) globes.push([pos.getY(i), pos.getZ(i)]);
  assert.ok(globes.some(([y, z]) => y > 4 && z > 1), "upper globe over the roadway");
  assert.ok(globes.some(([y, z]) => y > 2.6 && y < 3.6 && z < -1.7), "lower globe over the sidewalk");
  // Pale trencadís at bench height on the sidewalk side, near-black iron above it.
  let pale = 0, dark = 0;
  for (let i = 0; i < pos.count; i++) {
    const lum = col.getX(i) + col.getY(i) + col.getZ(i);
    if (pos.getY(i) < 1.2 && pos.getZ(i) < -0.3 && lum > 1.2) pale++;
    if (pos.getY(i) > 2 && lum < 0.6) dark++;
  }
  assert.ok(pale > 50 && dark > 50, `pale ${pale} dark ${dark}`);
  g.dispose();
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

test("placed lamps are mapped monuments, one entry per real lamp", () => {
  assert.deepEqual(placedOf("nowhere"), []);
  for (const [place, entries] of Object.entries(PLACED)) for (const entry of entries) {
    assert.match(place, /^[a-z]{2}\/[a-z0-9-]+$/);
    assert.ok(KINDS.includes(entry.kind) && entry.kind !== "generic", entry.kind);
    assert.match(entry.node, /^n\d+$/);
    assert.ok(entry.at[0] >= -90 && entry.at[0] <= 90 && entry.at[1] >= -180 && entry.at[1] <= 180);
    assert.ok(entry.facing >= 0 && entry.facing < 360);
    assert.match(entry.source, /^https:\/\//);
    assert.deepEqual(Object.keys(entry).sort(), ["at", "facing", "kind", "node", "source"]);
    // A placed kind is never a street kind, and a street kind is never placed.
    assert.ok(!(LAMPED[place] ?? []).some((street) => street.kind === entry.kind), entry.kind);
  }
  // Plaça Reial has exactly the pair Gaudí made, flanking the fountain.
  assert.equal(placedOf("es/barcelona").length, 2);
});

test("the Gaudí candelabrum has six lanterns and a shield, and placed lamps stand once", () => {
  const g = lampGeometry("gaudi-placa-reial");
  g.computeBoundingBox();
  assert.ok(g.boundingBox.max.y > 3.8 && g.boundingBox.max.y < 4.2);
  // Six dark glass lanterns glow after dark: lens parts in six clusters around the shaft.
  const pos = g.attributes.position, lens = g.attributes.aLens, clusters = new Set();
  for (let i = 0; i < pos.count; i++) if (lens.getX(i) > 2.5)
    clusters.add(Math.round(((Math.atan2(pos.getZ(i), pos.getX(i)) + Math.PI) / (Math.PI / 3))) % 6);
  assert.equal(clusters.size, 6);
  const scene = new THREE.Scene(), world = { ground: () => 0, floor: () => 0, push: () => false };
  let solid = [];
  const placed = [{ kind: "gaudi-placa-reial", x: -15, z: 0, turn: 0 }, { kind: "gaudi-placa-reial", x: 15, z: 0, turn: Math.PI }];
  const posts = postsOf(scene, roadsOf([[10, -400, 100, 400, 100]]), world, {}, [], () => {}, false, (list) => { solid = list; }, false, undefined, false, undefined, placed);
  posts.follow(0, 0, 0.016);
  const drawn = scene.children.filter((c) => c.isInstancedMesh && c.count > 0);
  assert.equal(drawn.length, 1);
  assert.equal(drawn[0].count, 2); // exactly the pair, never filled in
  assert.equal(solid.length, 2);
  assert.ok(solid.every((post) => post.r > 0.3 && post.tall > 3.8));
  assert.equal(posts.lit.length, 2);
  posts.follow(1000, 0, 0.016);
  assert.equal(scene.children.filter((c) => c.isInstancedMesh && c.count > 0).length, 0);
  posts.dispose();
});
