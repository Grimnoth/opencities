import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { chicagoSignals } from "../src/engine/chicago-signals.ts";

const center = [41.8857561, -87.6334691]; // Westbound signal on Lake at Wells.
const line = (name, points) => ({ name, line: points, long: 260 });
const west = line("Green", [1300, 0, 70, -2600, 0, 0]);
const east = line("Green", [-2065, -41, 70, 2600, 0, 0]);
const north = line("Purple", [-372, -1648, 70, 0, 2600, 0]);
const lamps = (signals) => signals.group.children.find((mesh) => mesh.geometry.type === "CircleGeometry");
const aspects = (lights) => Array.from({ length: lights.count }, (_, i) => {
  const color = new THREE.Color();
  lights.getColorAt(i, color);
  return color.g > color.r ? "G" : "R";
}).join("");

test("the four Tower 18 signals face arriving trains on the elevated deck, not the Blue Line below", () => {
  const chicago = (file) => JSON.parse(readFileSync(new URL(`../../../places/us/chicago/${file}.json`, import.meta.url)));
  const data = chicago("rails"), origin = chicago("place").center, signals = chicagoSignals(data, origin);
  const lights = lamps(signals), m = new THREE.Matrix4();
  assert.equal(lights.count, 8);
  lights.getMatrixAt(0, m);
  assert.ok(m.elements[8] > 0.99 && m.elements[13] > 7, "the westbound upper light faces east above the rails");
  assert.ok(Math.abs(m.elements[14] - ((origin[0] - center[0]) * 111320 - 2)) < 0.3, "to the driver's right");
  const underground = chicagoSignals({ routes: data.routes.filter((r) => r.name === "Blue") }, origin);
  assert.equal(underground.group.children.length, 0);
  underground.dispose();
  signals.dispose();
});

test("only the approaching train clears a home; a turn uses the lower light and a rewind restores the aspect", () => {
  const reverse = line("Green", [-1300, 0, 70, 2600, 0, 0]);
  const turn = line("Brown", [1300, 0, 70, -1450, 0, 0, 0, 1150, 0]);
  const signals = chicagoSignals({ routes: [reverse, turn, west] }, center), lights = lamps(signals);
  const coming = [[-20, 190]], passed = [[15, 225]];
  signals.update([coming, [], []]);
  assert.equal(aspects(lights), "RR");
  signals.update([[], coming, []]);
  assert.equal(aspects(lights), "RG");
  signals.update([[], passed, coming]);
  assert.equal(aspects(lights), "RR", "the preceding train still occupies the switch");
  signals.update([[], [], coming]);
  assert.equal(aspects(lights), "GR");
  const version = lights.instanceColor.version;
  signals.update([[], [], coming]);
  assert.equal(lights.instanceColor.version, version, "no upload when the aspect stays the same");
  signals.update([[], [], passed]);
  assert.equal(aspects(lights), "RR");
  signals.update([[], coming, []]);
  assert.equal(aspects(lights), "RG");
  signals.dispose();
});

test("opposing Green Line trains can pass together, but not through an occupied crossing", () => {
  const signals = chicagoSignals({ routes: [north, east, west] }, center), lights = lamps(signals);
  const coming = [[-20, 190]];
  signals.update([[], coming, coming]);
  assert.equal(aspects(lights), "GRGRRR");
  signals.update([[[0, 210]], coming, coming]);
  assert.equal(aspects(lights), "RRRRGR", "the nearer northbound train has priority");
  signals.update([[[40, 250]], coming, coming]);
  assert.equal(aspects(lights), "RRRRRR");
  signals.update([[[190, 400]], coming, coming]);
  assert.equal(aspects(lights), "GRGRRR", "the tail cleared both diamonds");
  signals.dispose();
});
