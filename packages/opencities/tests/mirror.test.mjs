import assert from "node:assert/strict";
import { test } from "node:test";
import { BoxGeometry, MeshBasicMaterial, Vector3 } from "three";
import { fromTheSky } from "../src/engine/mirror.ts";

test("the picture of the roofs keeps north up and tells every height", () => {
  const tower = new BoxGeometry(20, 300, 20).translate(500, 150, -800), { camera, square } = fromTheSky([tower], 2600, new MeshBasicMaterial());
  const roof = new Vector3(500, 300, -800).project(camera);
  // The way the windows look a spot up: x to the right, and north, which is -z, at the top.
  assert.ok(Math.abs(roof.x - 500 / 2600) < 1e-6 && Math.abs(roof.y - 800 / 2600) < 1e-6);
  const depth = roof.z * 0.5 + 0.5;
  assert.ok(Math.abs(square.w - depth * 2000 - 300) < 0.01, "its height comes back from the depth");
});
