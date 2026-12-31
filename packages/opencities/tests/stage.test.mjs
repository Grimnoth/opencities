import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { Stage } from "../src/engine/stage.ts";

const mesh = () => new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
const seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
/** A chip that gets ready for one thing at a time, when the test says so. */
const chip = () => { const asked = []; return { asked, ready: (what) => new Promise((done, fail) => asked.push({ what, done, fail })) }; };
const soon = () => new Promise((r) => setTimeout(r, 0));

test("what is new on the stage shows once the graphics chip is ready for it", async () => {
  const { asked, ready } = chip(), stage = new Stage(ready), a = mesh(), b = mesh();
  stage.add(a);
  // Its picture often comes right after, and changes the program.
  a.material.map = new THREE.Texture();
  assert.equal(asked.length, 0);
  await soon();
  stage.add(b);
  await soon();
  assert.equal(asked.length, 2);
  assert.ok(asked[0].what.getObjectById(a.id) && !seen(a) && !seen(b));
  let settled = false;
  const all = stage.settled().then(() => { settled = true; });
  asked[0].done();
  await soon();
  assert.ok(seen(a) && !seen(b) && !settled);
  // It shows even if the chip failed, as it would without a stage.
  asked[1].fail(new Error("lost"));
  await all;
  assert.ok(seen(b));
});
test("a part that is hidden or empty is prepared as it will be drawn", async () => {
  const { asked, ready } = chip(), stage = new Stage(ready), a = mesh();
  a.visible = false;
  stage.add(a);
  assert.equal(a.geometry.attributes.position.count, 0);
  await soon();
  asked[0].done();
  await stage.settled();
  assert.equal(a.visible, false, "only its owner shows it");
});
test("a part that is gone again asks for nothing, and a slow chip isn't waited for forever", async () => {
  const { asked, ready } = chip(), stage = new Stage(ready), a = mesh(), b = mesh();
  stage.add(a);
  stage.remove(a);
  assert.equal(a.parent, null);
  await stage.settled();
  assert.equal(asked.length, 0);
  stage.add(b);
  await stage.settled(20);
  assert.ok(!seen(b));
  asked[0].done();
  await soon();
  assert.ok(seen(b));
});
test("one more piece of what is there already shows at once", async () => {
  const { asked, ready } = chip(), stage = new Stage(ready), a = mesh();
  stage.add(a);
  await soon();
  asked[0].done();
  await stage.settled();
  assert.equal(a.parent, stage, "nothing is left around it");
  const next = new THREE.Mesh(a.geometry.clone(), a.material), pale = new THREE.Mesh(new THREE.PlaneGeometry(), a.material);
  stage.add(next);
  assert.ok(seen(next));
  stage.add(pale);
  assert.ok(!seen(pale), "another kind of shape needs a program of its own");
  await soon();
  assert.equal(asked.length, 2);
  asked[1].done();
  await stage.settled();
  assert.deepEqual(stage.children, [a, next, pale]);
});
