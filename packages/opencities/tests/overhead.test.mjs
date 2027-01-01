import assert from "node:assert/strict";
import test from "node:test";
import { overheadOf } from "../src/engine/overhead.ts";
import { buildRails, standing } from "../src/engine/rails.ts";

// A road 12 m wide that runs north and passes 500 m east of the middle, `up` meters over the map's zero. Decks are in half meters.
const road = (up, width = 12) => [width, 1000, -200, up * 2, 1000, 200, up * 2];
const straight = (masts = []) => ({ period: 60, cars: {}, trains: {}, tracks: [[0, 0, 0, 0, 10000, 0, 0]], platforms: [], masts, routes: [], trips: [] });
const wiresOf = async (decks) => {
  const made = await buildRails(straight(), () => 0, { defines: {}, uniforms: {} }, async () => {}, "", undefined, { center: [0, 0], roads: [], decks }), at = made.group.children.find((c) => c.isLineSegments).geometry.attributes.position, out = [];
  // Pieces that touch are one wire.
  for (let i = 0; i < at.count; i += 2) if (out.at(-1)?.[1] === at.getX(i)) out.at(-1)[1] = at.getX(i + 1); else out.push([at.getX(i), at.getX(i + 1)]);
  return out;
};

test("a raised road is found over a track, but not the one that carries it", () => {
  const over = overheadOf([road(8), road(12)]);
  assert.equal(over(500, 0, 0), 8);
  assert.equal(over(500, 7, 0), 5);
  assert.equal(over(506.5, 0, 0), 8);
  assert.equal(over(520, 0, 0), Infinity);
  assert.equal(over(500, 12, 0), Infinity);
  assert.equal(overheadOf([road(8, 1)])(500, 0, 0), Infinity);
  assert.equal(overheadOf()(0, 0, 0), Infinity);
});

test("posts for the wires leave out a spot under a low road and keep the others in place", () => {
  const masts = [4000, 0, 0, 0, 1000, 0, 0, 0, 1000, 0, 0, 90];
  assert.deepEqual(standing(masts, overheadOf([road(7)])), [4000, 0, 0, 0, 2000, 0, 0, 90]);
  assert.deepEqual(standing(masts, overheadOf([road(12)])), masts);
  assert.deepEqual(standing(masts, overheadOf()), masts);
  // The track carries on beside the road, but the post is on the road's side of it.
  const beside = (turn) => standing([5000, 0, 0, turn], overheadOf([[12, 1016, -200, 14, 1016, 200, 14]]));
  assert.equal(beside(90).length, 0);
  assert.equal(beside(-90).length, 4);
});

test("a wire stops where the road over it is lower than the wire", async () => {
  assert.deepEqual(await wiresOf([road(12)]), [[0, 1000]]);
  assert.deepEqual(await wiresOf(undefined), [[0, 1000]]);
  const cut = await wiresOf([road(5)]);
  assert.equal(cut.length, 2);
  assert.ok(cut[0][1] <= 494 && cut[0][1] > 480 && cut[1][0] >= 506 && cut[1][0] < 520, JSON.stringify(cut));
});

test("the two wires at a paired tunnel have supports on the outside of the cutting", async () => {
  const tracks = [0, 40].flatMap((z) => [[0, 0, z, -50, 1000, 0, 0], [8, 1000, z, -50, 400, 0, 0]]);
  const made = await buildRails({ ...straight(), tracks }, () => 0, { defines: {}, uniforms: {} }, async () => {});
  try {
    const arms = [];
    for (const m of made.group.children) {
      const { position, aAbout } = m.geometry.attributes;
      if (!aAbout) continue;
      for (let i = 0; i < position.count; i++) {
        if (aAbout.getY(i) === 200 && Math.abs(position.getX(i) - 60) < 0.2 && position.getY(i) >= 0.69) arms.push(position.getZ(i));
      }
    }
    for (const z of [-6.3, -4, 0, 2.3]) assert.ok(arms.some((a) => Math.abs(a - z) < 0.2), `support at ${z}`);
    assert.ok(arms.every((a) => a > -0.2 || a < -3.8));
  } finally { made.dispose(); }
});
