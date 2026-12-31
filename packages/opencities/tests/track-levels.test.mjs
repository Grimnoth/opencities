import assert from "node:assert/strict";
import test from "node:test";
import { level } from "../src/builder/track-levels.mjs";
import { packed, unpacked } from "../src/builder/trains.mjs";
import { FINE, buildRails } from "../src/engine/rails.ts";

const line = (...points) => packed(points.map(([x, y, up]) => ({ x, y, up })));
const upAt = (flat, x) => { const p = unpacked(flat); for (let i = 1; i < p.length; i++) if (p[i].x >= x) { const t = (x - p[i - 1].x) / (p[i].x - p[i - 1].x || 1); return p[i - 1].up + (p[i].up - p[i - 1].up) * t; } };
const place = (tracks, more = {}) => ({ tracks, platforms: [], ...more });
const flat = () => 0;

test("a track stays above a rise of the ground, with its trains", () => {
  const ground = (x) => Math.max(0, 1 - Math.abs(x - 100) / 20), way = line([0, 0, 0.4], [200, 0, 0.4]), out = level(place([[0, ...way]], { routes: [{ line: way }], masts: [1000, 0, 4, 0] }), ground);
  for (const x of [90, 100, 110]) for (const l of [out.tracks[0].slice(1), out.routes[0].line]) assert.ok(upAt(l, x) >= ground(x) + 0.2, `${x}`);
  assert.ok(Math.abs(upAt(out.tracks[0].slice(1), 5) - 0.4) < 0.1);
  assert.ok(out.masts[2] > 10);
});
test("tracks that share a bed lie level, and those apart, on bridges or in a deep cutting stay", () => {
  const out = level(place([[0, ...line([0, 0, 0.4], [200, 0, 0.4])], [0, ...line([0, 4.5, 1], [200, 4.5, 1])], [0, ...line([0, 20, 1], [200, 20, 1])], [2, ...line([0, 24, 1.6], [200, 24, 1.6])]]), flat);
  assert.equal(upAt(out.tracks[0].slice(1), 100), 1);
  assert.equal(upAt(out.tracks[1].slice(1), 100), 1);
  assert.equal(upAt(out.tracks[3].slice(1), 100), 1.6);
  const deep = [[0, ...line([0, 0, -6], [200, 0, -6])]];
  assert.deepEqual(level(place(deep), flat).tracks, deep);
});
test("two tracks beside each other share one bed without a gap or a bank between them", async () => {
  const widest = async (apart) => {
    const { group } = await buildRails({ period: 60, cars: {}, trains: {}, routes: [], trips: [], platforms: [], tracks: [[1, ...line([0, 0, 1], [100, 0, 1])], [1, ...line([0, apart, 1], [100, apart, 1])]] }, flat, { defines: {}, uniforms: {} }, async () => {}), banks = [];
    group.traverse((m) => { const g = m.geometry; if (g?.attributes.aAbout && g.index) for (const i of g.index.array) if (g.attributes.aAbout.getY(i) === FINE.what) banks.push(-g.attributes.position.getZ(i)); });
    return banks.filter((y) => y > 0.1 && y < apart - 0.1).length;
  };
  assert.equal(await widest(4.5), 0);
  assert.ok(await widest(12) > 0);
});
test("tracks don't climb a little more each time a command runs", () => {
  const rails = place([[0, ...line([0, 0, 0.4], [200, 0, 0.4])], [0, ...line([0, 4.5, 1], [200, 4.5, 1])], [0, ...line([0, 9, 1.6], [200, 9, 1.6])]]), once = level(rails, flat);
  assert.deepEqual(level(once, flat).tracks, once.tracks);
});
/** The corners that are drawn, each with its number: 20.x is a track of the first kind, with .2 for only its rails and .4 for only ties. */
const drawn = async (tracks, more = {}) => {
  const { group } = await buildRails({ period: 60, cars: {}, trains: {}, routes: [], trips: [], platforms: [], tracks, ...more }, flat, { defines: {}, uniforms: {} }, async () => {}), out = [];
  group.traverse((m) => { const g = m.geometry; if (g?.attributes.aAbout && g.index) for (const i of g.index.array) out.push({ what: g.attributes.aAbout.getY(i) / FINE.what, x: g.attributes.position.getX(i), y: g.attributes.position.getY(i), n: -g.attributes.position.getZ(i), over: m.renderOrder === 8 }); });
  return out;
};
test("a track that branches off shares the ties of the one it leaves, and gets its own once it is clear", async () => {
  const all = await drawn([[1, ...line([0, 0, 0], [100, 0, 0], [200, 0, 0])], [1, ...line([100, 0, 0], [200, 10, 0])]]), rails = all.filter((p) => p.what === 20.2), ties = all.filter((p) => p.what === 20.4), whole = all.filter((p) => p.what === 20 && p.over);
  assert.ok(rails.length && ties.length);
  assert.ok(Math.max(...rails.map((p) => p.x)) < 135);
  // The main track keeps its own ties, and the long ones start at their ends.
  assert.ok(whole.some((p) => p.x > 199 && Math.abs(p.n) < 1.5));
  assert.ok(Math.min(...ties.map((p) => p.n)) > 1);
  assert.equal(whole.filter((p) => p.x > 101 && p.x < 120 && p.n > 1.6).length, 0);
});
test("a wall closes the bank where a railway bridge begins, and only there", async () => {
  const walls = (all) => all.filter((p) => Math.abs(p.x - 100) < 0.2 && p.y < 0.5 && p.y > -1).length, bank = [1, ...line([0, 0, 6], [100, 0, 6])], over = line([100, 0, 6], [130, 0, 6]);
  assert.ok(walls(await drawn([bank, [3, ...over]])) > walls(await drawn([bank, [1, ...over]])));
});
