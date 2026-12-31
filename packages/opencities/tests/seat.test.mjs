// Tracks that run over a contributed bridge.
import assert from "node:assert/strict";
import test from "node:test";
import { project } from "../src/builder/geo.mjs";
import { seatOn } from "../src/builder/seat.mjs";

// A bridge of 1,000 m from west to east, with a road along it that rises from 30 m at both ends to 40 m in the middle.
const place = { center: [40, -75], reach: 3000 }, p = project(place.center), at = (x, y = 0) => { const q = p.from([x * 2, y * 2]); return [q.lat, q.lon]; };
const spec = { deck: 40, width: 20, towers: [], ends: [at(-500), at(500)] }, scene = { decks: [[12, -1000, 0, 60, 0, 0, 80, 1000, 0, 60]] };
const flat = (list) => { let x = 0, y = 0, up = 0; return Array.from({ length: list.length / 3 }, (_, i) => [(x += list[i * 3]) / 10, (y += list[i * 3 + 1]) / 10, (up += list[i * 3 + 2]) / 10]); };
const line = (...spots) => { let last = [0, 0, 0]; return spots.flatMap((q) => { const now = q.map((v) => Math.round(v * 10)), step = now.map((v, i) => v - last[i]); last = now; return step; }); };
const heightAt = (tracks, x) => { for (const t of tracks) { const l = flat(t.slice(1)); for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]]; if (a[1] === 12 && b[1] === 12 && Math.min(a[0], b[0]) <= x && x <= Math.max(a[0], b[0])) return [t[0], a[2] + ((b[2] - a[2]) * (x - a[0])) / (b[0] - a[0])]; } } return null; };
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.2, `${m}: ${a}, not ${b}`);

// One track runs beside the road from bank to bank, and dips over the water. Another passes under the bridge, and one more beside only its first part.
const rails = {
  tracks: [[1, ...line([-1600, 12, 6], [-1400, 12, 6])], [3, ...line([-1400, 12, 6], [-500, 12, 28], [0, 12, 8], [500, 12, 28], [1400, 12, 6])], [1, ...line([1400, 12, 6], [1600, 12, 6])], [2, ...line([100, -400, 9], [100, 400, 9])], [2, ...line([-600, -12, 7], [-300, -12, 7])]],
  masts: [...line([0, 14, 8]), 90, ...line([100, -86, 1]), 0],
  routes: [{ name: "A", line: line([-1600, 12, 6], [-1400, 12, 6], [-500, 12, 28], [0, 12, 8], [500, 12, 28], [1400, 12, 6]) }, { name: "B", line: line([100, -400, 9], [100, 400, 9]) }],
};

test("tracks beside the road of a bridge lie level with it, without posts", () => {
  const up = seatOn(rails, spec, place, scene);
  for (const [x, z] of [[-490, 30.4], [-250, 35.35], [0, 40.35], [250, 35.35]]) { const [kind, high] = heightAt(up.tracks, x); assert.equal(kind, 5, "no posts stand under it"); near(high, z, `at ${x} m`); }
  assert.equal(heightAt(up.tracks, 800)[0], 3, "beyond the bridge the posts stay");
  near(heightAt(up.tracks, 1390)[1], heightAt(rails.tracks, 1390)[1], "and the old height comes back");
  for (const i of [3, 4]) assert.ok(up.tracks.some((t) => String(t) === String(rails.tracks[i])), "a track across the bridge, or beside only a part of it, stays");
  assert.deepEqual(up.masts.slice(0, 4), [0, 140, 404, 90], "the post of the wires moves along");
  assert.equal(up.masts[2] + up.masts[6], 90, "and one farther away doesn't");
  const way = flat(up.routes[0].line);
  for (const [x, , z] of way) near(z, heightAt(up.tracks, x)[1], "the trains follow the track");
  assert.equal(up.routes[1], rails.routes[1]);
  const listed = seatOn({ ...rails, of: [0, 1, 2, 3, 4] }, spec, place, scene);
  assert.deepEqual(listed.of.filter((v) => v !== 1), [0, 2, 3, 4], "what a list says about each track stays with it");
  assert.equal(listed.of.length, listed.tracks.length);
  assert.equal(seatOn(up, spec, place, scene), up, "the second time there is nothing to do");
});

test("a bridge can say how its tracks lie", () => {
  near(heightAt(seatOn(rails, { ...spec, rails: "below" }, place, scene).tracks, 0)[1], 34.4, "under the road");
  near(heightAt(seatOn(rails, { ...spec, rails: 25 }, place, scene).tracks, 0)[1], 25, "a height over the water");
});

test("tracks that the map has on a lower deck stay there, and lose their posts", () => {
  const low = { tracks: [[3, ...line([-500, 12, 24.4], [0, 12, 34.4], [500, 12, 24.4])]] }, up = seatOn(low, spec, place, scene);
  assert.equal(heightAt(up.tracks, 0)[0], 5);
  near(heightAt(up.tracks, 0)[1], 34.4, "at the same height");
});

test("a place without tracks on the bridge keeps its file as it is", () => {
  const other = { tracks: rails.tracks.slice(3) };
  assert.equal(seatOn(other, spec, place, scene), other);
});

test("tracks far over their old height come down beyond the bridge without a drop", () => {
  const low = { tracks: [[1, ...line([-1700, 12, 6], [-1620, 12, 6])], [2, ...line([-1620, 12, 6], [-1000, 12, 20], [-500, 12, 6], [500, 12, 6], [1620, 12, 6])], [1, ...line([1620, 12, 6], [1700, 12, 6])]] };
  const up = seatOn(low, { ...spec, rails: 45 }, place, scene);
  near(heightAt(up.tracks, 0)[1], 45, "on the bridge");
  for (let x = -1690; x < 1690; x += 10) { const fall = Math.abs(heightAt(up.tracks, x + 10)[1] - heightAt(up.tracks, x)[1]) / 10; assert.ok(fall < 0.06, `${(fall * 100).toFixed(1)}% at ${x} m`); }
  near(heightAt(up.tracks, -1000)[1], 30, "a track that rises toward them is met sooner");
});
