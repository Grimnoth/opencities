import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { sheer } from "../src/engine/sheer.ts";

const place = (id) => {
  const { steps, across, half } = JSON.parse(readFileSync(new URL(`../../../places/${id}/scene.json`, import.meta.url))).hills;
  const { center } = JSON.parse(readFileSync(new URL(`../../../places/${id}/place.json`, import.meta.url)));
  let up = 0;
  const all = sheer(steps.map((s) => (up += s) / 10), across, half);
  return (lat, lon) => {
    const x = (lon - center[1]) * 111320 * Math.cos((center[0] * Math.PI) / 180), z = -(lat - center[0]) * 110900;
    return all[Math.floor(((z + half) / (2 * half)) * 256) * 256 + Math.floor(((x + half) / (2 * half)) * 256)] / 255;
  };
};

test("a wall of rock by the sea is a sea cliff, and a beach with low houses is not", () => {
  // Land in the east half, 200 m or 10 m high, and water in the west half.
  for (const [high, cliff] of [[200, true], [10, false]]) {
    const across = 101, up = Array.from({ length: across * across }, (_, k) => (k % across >= 50 ? high : 0)), all = sheer(up, across, 1000);
    assert.equal(all[128 * 256 + 122] === 255, cliff);
    // Far out at sea there is never one.
    assert.equal(all[128 * 256 + 20], 0);
  }
});

test("Fira's shore is a sea cliff, and the beach below Diamond Head is not", () => {
  assert.equal(place("gr/santorini")(36.4185, 25.4285), 1);
  assert.ok(place("us/honolulu")(21.2545, -157.8045) < 0.9);
});
