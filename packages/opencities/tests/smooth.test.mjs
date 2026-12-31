import assert from "node:assert/strict";
import { test } from "node:test";
import { gradeGround, smoothDecks, smoothPlace } from "../src/builder/smooth.mjs";
import { clearGreenStreet } from "../src/engine/chicago-crossings.ts";
import { deckGeometry, groundOf } from "../src/engine/hills.ts";

// Heights every 20 m on a square of 400 m, from the northwest.
const across = 21, half = 200, hillsOf = (up) => { let last = 0; return { half, across, steps: Array.from({ length: across ** 2 }, (_, k) => { const v = Math.round(10 * up((k % across) * 20 - half, half - Math.floor(k / across) * 20)), s = v - last; last = v; return s; }) }; };
/** The sharpest bend along the points of a road, as the change of its grade. */
const bend = (points) => points.reduce((most, [x, z], i) => { const a = points[i - 1], b = points[i + 1]; return a && b ? Math.max(most, Math.abs((b[1] - z) / (b[0] - x) - (z - a[1]) / (x - a[0]))) : most; }, 0);
const deckLine = ([, ...d]) => Array.from({ length: d.length / 3 }, (_, i) => [d[i * 3] / 2, d[i * 3 + 2] / 2]);
const flat = () => 0;

test("a freeway doesn't go up and down with the slope beside it", () => {
  // Every other height beside the road was read on the bank, 2 m higher.
  const hills = hillsOf((x, y) => (Math.abs(y) < 25 && Math.round(x / 20) % 2 ? 2 : 0)), road = [16, -380, 0, 380, 0], line = (h) => { const g = groundOf(h); return Array.from({ length: 35 }, (_, i) => [i * 10 - 170, g(i * 10 - 170, 0)]); };
  const now = gradeGround(hills, [road], []);
  assert.ok(bend(line(hills)) > 0.15); assert.ok(bend(line(now)) < 0.03);
  assert.equal(gradeGround(hills, [[6, ...road.slice(1)]], []), null, "a city street follows its hill");
  assert.equal(gradeGround(hills, [road], [], () => true), null, "ground that is held stays");
});

test("a raised road loses its corners and keeps its ends", () => {
  const deck = [10, -200, 0, 12, -100, 0, 14, 0, 0, 11, 100, 0, 14, 200, 0, 12], [now] = smoothDecks([deck], [], flat);
  assert.ok(bend(deckLine(now)) < bend(deckLine(deck)) / 2);
  assert.deepEqual([now[0], now[1], now[2], now.at(-3), now.at(-2)], [10, -200, 0, 200, 0]);
  assert.deepEqual(smoothDecks([deck], [], flat, flat, () => true)[0], deck, "a road that is held stays");
});

test("a road over another keeps room for a truck", () => {
  const [over] = smoothDecks([[10, -200, 0, 0, -60, 0, 10.4, 60, 0, 10.4, 200, 0, 0]], [[14, 0, -200, 0, 200]], flat), high = deckLine(over);
  for (const [x, z] of high) if (Math.abs(x) <= 7) assert.ok(z >= 5 - 0.05, `${z} m at ${x}`);
  assert.equal(high[0][1], 0); assert.equal(high.at(-1)[1], 0);
});

test("one false height from a scan goes", () => {
  const [now] = smoothDecks([[10, -200, 0, 12, -20, 0, 12, 0, 0, 34, 20, 0, 12, 200, 0, 12]], [], flat);
  assert.ok(Math.max(...deckLine(now).map((p) => p[1])) < 7);
});

test("a tunnel's road keeps its heights", () => {
  const deck = [10, -200, 0, 12, -100, 0, 14, 0, 0, 11, 100, 0, 14, 200, 0, 12], scene = { roads: [], decks: [deck] }, at = (x) => [0, x / 111320];
  smoothPlace(scene, { center: [0, 0], tunnels: [{ from: at(-100), to: at(100) }] }, { groundOf });
  assert.deepEqual(scene.decks[0], deck);
});

test("Green Street stays flat across all three tracks before climbing onto the bank", () => {
  const center = [41.88639671, -87.61990991], road = [9, -4769, 111, -4775, 418];
  const bank = [7.5, -4774, 391, 0, -4775, 400, 0.6, -4778, 583, 11.5];
  const prepare = (banks, origin) => {
    const scene = { roads: [road], banks, decks: [bank] };
    smoothPlace(scene, { center: origin }, { groundOf });
    clearGreenStreet(scene, origin);
    return scene.decks[0];
  };
  const ramp = prepare([0], center);
  assert.deepEqual(ramp.slice(1, 4), [...road.slice(-2), 0]);
  assert.deepEqual(ramp.slice(-3, -1), bank.slice(-3, -1));
  assert.ok(ramp.at(-1) > 10, "the far end still meets the raised road");
  const shape = deckGeometry([ramp], "#444444", [], { banks: [0], ground: groundOf() });
  shape.computeBoundingBox();
  assert.equal(shape.boundingBox.min.y, 0, "the bank's sides must not show through the flat street");
  shape.dispose();
  assert.deepEqual(prepare([], center), prepare([0], [0, 0]), "leave bridges and unconfirmed crossings alone");
});
