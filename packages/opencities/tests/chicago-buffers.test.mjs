import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { chicagoBuffers } from "../src/engine/chicago-buffers.ts";

const place = JSON.parse(readFileSync(new URL("../../../places/us/chicago/place.json", import.meta.url)));
const rails = JSON.parse(readFileSync(new URL("../../../places/us/chicago/rails.json", import.meta.url)));
const center = place.center;
const first = [41.8829033, -87.6400556], other = [41.8751610, -87.6324552];
const position = (mesh, i) => {
  const matrix = new THREE.Matrix4();
  mesh.getMatrixAt(i, matrix);
  return new THREE.Vector3().setFromMatrixPosition(matrix);
};
const projected = ([lat, lon]) => new THREE.Vector3((lon - center[1]) * 111320 * Math.cos(center[0] * Math.PI / 180), 0, -(lat - center[0]) * 111320);
const trackAt = (at, y = 7) => [1, Math.round(at.x * 10), Math.round(-at.z * 10), y * 10, 0, 100, 0];
const small = (tracks) => ({ period: 120, cars: {}, trains: {}, tracks, platforms: [], routes: [], trips: [] });
const near = (a, b, by = 0.1) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);
const lineOf = (track) => {
  const out = []; let x = 0, z = 0, y = 0;
  for (let i = 1; i + 2 < track.length; i += 3) out.push({ x: (x += track[i]) / 10, z: -(z += track[i + 1]) / 10, y: (y += track[i + 2]) / 10 });
  return out;
};

test("Chicago buffers stand only at the 22 mapped Ogilvie and LaSalle track ends, at rail height", () => {
  const original = JSON.stringify(rails), { group, dispose } = chicagoBuffers(rails, center);
  assert.equal(group.children.length, 2);
  const [steel, pads] = group.children;
  assert.ok(steel.isInstancedMesh && pads.isInstancedMesh);
  assert.equal(steel.count, 22 * 5);
  assert.equal(pads.count, 22 * 2);
  assert.equal(steel.geometry, pads.geometry);
  const ends = rails.tracks.flatMap((track) => {
    const line = lineOf(track);
    return line.length < 2 ? [] : [[line[0], line[1]], [line.at(-1), line.at(-2)]];
  });
  for (const [i, source, height] of [[0, first, 7], [14, other, 3.8], [18, [41.8751627, -87.6321658], 3.8]]) {
    const where = projected(source);
    const [at, back] = ends.find(([p]) => Math.hypot(p.x - where.x, p.z - where.z) < 0.15);
    const beam = position(steel, i * 5), pad = position(pads, i * 2), outward = new THREE.Vector3(at.x - back.x, 0, at.z - back.z).normalize();
    near(beam.y, height + 1.06, 0.01);
    near(new THREE.Vector3(beam.x - at.x, 0, beam.z - at.z).dot(outward), 0.91);
    assert.ok(new THREE.Vector3(pad.x - at.x, 0, pad.z - at.z).dot(outward) > 0.5, "the contact faces stand beyond the track end, not inside the train");
  }
  assert.equal(JSON.stringify(rails), original, "train routes, trips and timings must not change");
  dispose();
});

test("a route end, clipped edge or track split does not create an unmapped buffer", () => {
  const fake = small([[1, 0, 0, 70, 0, 100, 0]]);
  fake.routes.push({ name: "Terminal", starts: true, ends: true, long: 10, line: [0, 0, 70, 0, 100, 0], stops: [], hidden: [] });
  const { group, dispose } = chicagoBuffers(fake, center);
  assert.equal(group.children.length, 0);
  const scene = new THREE.Group(); scene.add(group);
  dispose();
  assert.equal(group.parent, null);

  const p = projected(first), stub = trackAt(p);
  for (const tracks of [
    [stub, [1, stub[1], stub[2], stub[3], 100, 0, 0]],
    [stub, [1, stub[1] - 200, stub[2], stub[3], 400, 0, 0]],
  ]) {
    const result = chicagoBuffers(small(tracks), center);
    assert.equal(result.group.children.length, 0, "a branch or through line prevents a buffer");
    result.dispose();
  }
});

test("an isolated OSM stub is oriented outward, ignores a crossing at another level and disposes its resources", () => {
  const p = projected(first), stub = trackAt(p);
  const overpass = [1, stub[1] - 200, stub[2], 170, 400, 0, 0];
  const { group, dispose } = chicagoBuffers(small([stub, overpass]), center);
  const [steel, pads] = group.children, beam = position(steel, 0);
  assert.equal(steel.count, 5);
  assert.equal(pads.count, 2);
  near(beam.y, 8.06);
  assert.ok(beam.z > p.z + 0.8, "the first end faces away from the rest of the northbound stub");
  const disposed = [];
  for (const part of [steel.geometry, steel.material, pads.material]) part.addEventListener("dispose", () => disposed.push(part));
  const scene = new THREE.Group(); scene.add(group);
  dispose();
  assert.equal(group.parent, null);
  assert.equal(disposed.length, 3);
});

test("moved map data and a different place center cannot acquire Chicago's buffers", () => {
  const p = projected(first), stub = trackAt(p);
  for (const [tracks, at] of [
    [[[...stub.slice(0, 1), stub[1] + 12, ...stub.slice(2)]], center],
    [[stub], [center[0] + 0.01, center[1]]],
  ]) {
    const { group, dispose } = chicagoBuffers(small(tracks), at);
    assert.equal(group.children.length, 0);
    dispose();
  }
});
