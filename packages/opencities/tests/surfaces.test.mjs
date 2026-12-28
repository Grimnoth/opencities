import assert from "node:assert/strict";
import test from "node:test";
import { RepeatWrapping, Texture, TextureLoader } from "three";
import { buildingSurfaces } from "../src/engine/surfaces.ts";

test("building surfaces stay procedural until a shared map arrives and release it on close", async (t) => {
  const surfaces = buildingSurfaces(), wake = t.mock.fn(), texture = new Texture();
  const dispose = t.mock.method(texture, "dispose");
  t.mock.method(TextureLoader.prototype, "loadAsync", async (url) => {
    assert.equal(url, "/places/surfaces.webp");
    return texture;
  });
  const loading = surfaces.load("/places", wake);
  assert.equal(surfaces.uniforms.uSurfacesReady.value, false);
  await loading;
  assert.equal(wake.mock.callCount(), 1);
  assert.equal(surfaces.uniforms.uSurfaces.value, texture);
  assert.equal(surfaces.uniforms.uSurfacesReady.value, true);
  assert.equal(texture.wrapS, RepeatWrapping);
  assert.equal(texture.wrapT, RepeatWrapping);
  surfaces.dispose();
  assert.equal(dispose.mock.callCount(), 1);
  assert.equal(surfaces.uniforms.uSurfaces.value, null);
});

test("a late surface cannot wake a closed city", async (t) => {
  const surfaces = buildingSurfaces(), texture = new Texture();
  const dispose = t.mock.method(texture, "dispose");
  t.mock.method(TextureLoader.prototype, "loadAsync", async () => texture);
  const loading = surfaces.load("/places", assert.fail);
  surfaces.dispose();
  await loading;
  assert.equal(dispose.mock.callCount(), 1);
  assert.equal(surfaces.uniforms.uSurfacesReady.value, false);
});

test("a missing texture leaves the original shader active", async (t) => {
  const surfaces = buildingSurfaces();
  t.mock.method(TextureLoader.prototype, "loadAsync", async () => { throw new Error("offline"); });
  const warning = t.mock.method(console, "warn", () => {});
  await surfaces.load("/places", assert.fail);
  assert.equal(warning.mock.callCount(), 1);
  assert.equal(surfaces.uniforms.uSurfacesReady.value, false);
});
