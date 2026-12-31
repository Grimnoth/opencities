import assert from "node:assert/strict";
import { test } from "node:test";
import { underBridges } from "../src/builder/cities/es-malaga.mjs";

const across = 41, half = 340, cell = 17, center = [36.7, -4.4], kx = 111320 * Math.cos((center[0] * Math.PI) / 180);
const spot = (x, y) => [center[1] + x / kx, center[0] + y / 111320];
/** A valley from north to south, 30 m deep and 200 m wide, that falls 2 m in 100 m, with a wall across it. */
const valley = (wall) => Array.from({ length: across * across }, (_, k) => { const x = (k % across) * cell - half, y = half - Math.floor(k / across) * cell; return wall && Math.abs(y) < 9 ? 50 : (Math.abs(x) < 100 ? 20 : 50) + y * 0.02; });

test("a bridge that was left in the ground is taken out of it, and nothing else changes", () => {
  const open = valley(false), got = underBridges(valley(true), across, half, center, [[spot(-100, 0), spot(0, 0), spot(100, 0)]]);
  got.forEach((v, k) => { const x = (k % across) * cell - half, y = half - Math.floor(k / across) * cell; if (Math.abs(x) < 95) assert.ok(Math.abs(v - open[k]) < 0.5, `${v} m, not ${open[k]} m, at ${x}, ${y}`); else if (Math.abs(x) > 115) assert.equal(v, valley(true)[k]); });
});

test("two bridges side by side don't take their ground from one another, and no ground is raised", () => {
  const up = valley(false).map((v, k) => (Math.abs(half - Math.floor(k / across) * cell) < 26 ? 50 : v)), lines = [17, -17].map((y) => [spot(-100, y), spot(100, y)]);
  const got = underBridges(up, across, half, center, [...lines]), mid = 20 * across + 20;
  for (const k of [mid - across, mid, mid + across]) assert.ok(Math.abs(got[k] - 20) < 2, `${got[k]} m`);
  got.forEach((v, k) => assert.ok(v <= up[k]));
});

test("a road that comes to its bridge on a bank keeps the bank, though the bridge beside it starts earlier", () => {
  const up = valley(false).map((v, k) => { const x = (k % across) * cell - half, y = half - Math.floor(k / across) * cell; return Math.abs(y) < 26 && (x < -20 || Math.abs(y - 17) < 9) ? 50 : v; });
  const got = underBridges(up, across, half, center, [[spot(-100, 17), spot(100, 17)], [spot(-20, -10), spot(100, -10)]]);
  for (const i of [17, 18]) assert.equal(got[20 * across + i], 50, `${got[20 * across + i]} m`);
  assert.ok(got[19 * across + 22] < 22);
});
