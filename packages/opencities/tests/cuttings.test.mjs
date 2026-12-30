import assert from "node:assert/strict";
import test from "node:test";
import { treesBeside } from "../src/builder/cuttings.mjs";
import { dug, packed, unpacked } from "../src/builder/trains.mjs";
import { cuttings } from "../src/engine/cuttings.ts";
import { footingOf } from "../src/engine/footing.ts";
import { Corners } from "../src/engine/rails.ts";

const place = { center: [41, -87], reach: 1000 }, scene = { roads: [], decks: [] }, METERS = 111_320, flat = () => 0;
const spot = (x, y) => ({ lat: 41 + y / METERS, lon: -87 + x / (METERS * Math.cos((41 * Math.PI) / 180)) });
const way = (id, y, from, to, tags = {}) => ({ type: "way", id, tags: { railway: "subway", ...tags }, nodes: [id * 10, id * 10 + 1], geometry: [spot(from, y), spot(to, y)] });
/** A track that comes out of a tunnel at x = 0, and another one beside it. */
const map = (...ways) => [ways, [], [], [], []];
const track = (y, from, to) => [1, ...packed([{ x: from, y, up: 0.3 }, { x: to, y, up: 0.3 }])];
const rails = (...tracks) => ({ made: "npm run trains", tracks, platforms: [], routes: [], trips: [], systems: [{ kind: "subway" }], of: tracks.map(() => 0) });
const upAt = (tracks, x, y) => { for (const t of tracks) { const l = unpacked(t.slice(1)); for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1].x < l[i].x ? [l[i - 1], l[i]] : [l[i], l[i - 1]]; if (Math.abs(a.y - y) < 0.5 && a.x <= x && b.x >= x && t[0] < 8) return a.up + (b.up - a.up) * ((x - a.x) / (b.x - a.x || 1)); } } };
const mapped = map(way(1, 0, -400, 0, { tunnel: "yes", layer: "-1" }), { ...way(2, 0, 0, 600), nodes: [11, 21] });

test("tracks go down into their tunnel, and are level again farther away", () => {
  const out = dug(rails(track(0, 0, 600)), mapped, place, scene);
  assert.ok(upAt(out.tracks, 1, 0) < -4.5, "deep enough for a train at the mouth");
  assert.ok(Math.abs(upAt(out.tracks, 500, 0) - 0.3) < 0.1);
  assert.ok(out.tracks.some((t) => t[0] >= 8), "a few meters of the tunnel are drawn");
});
test("a bridge that ends at a tunnel comes down to its mouth without a step", () => {
  const over = { ...way(2, 0, 0, 600, { bridge: "yes", layer: "1" }), nodes: [11, 21] }, bridge = [3, ...packed([{ x: 0, y: 0, up: 7 }, { x: 600, y: 0, up: 7 }])];
  const { tracks } = dug(rails(bridge), map(way(1, 0, -400, 0, { tunnel: "yes", layer: "-1" }), over), place, scene), [deck, lead] = [tracks.find((t) => t[0] === 3), tracks.find((t) => t[0] >= 8)].map((t) => unpacked(t.slice(1)));
  const at = (l) => l.reduce((p, q) => (Math.abs(p.x) < Math.abs(q.x) ? p : q)).up;
  assert.ok(Math.abs(at(deck) - at(lead)) < 0.15, `${at(deck)} ${at(lead)}`);
  for (let i = 1; i < deck.length; i++) assert.ok(Math.abs(deck[i].up - deck[i - 1].up) / Math.abs(deck[i].x - deck[i - 1].x) < 0.07);
  assert.ok(Math.abs(deck.at(-1).up - 7) < 0.1, "far away it stays up");
});
test("trees on the tracks and in a cutting go, and those beside it stay", () => {
  const out = dug(rails(track(0, 0, 600)), mapped, place, scene), trees = Buffer.from(new Int16Array([20, 0, 100, 1000, 0, 100, 20, 20, 100]).buffer), left = new Int16Array(new Uint8Array(treesBeside(trees, out, flat)).buffer);
  assert.deepEqual([...left], [20, 20, 100]);
});
test("people walk on the floor of a cutting, and past a wall on the ground", () => {
  const feet = footingOf(dug(rails(track(0, 0, 600)), mapped, place, scene), flat);
  assert.ok(feet.cut(10, 0).deep > 3);
  assert.equal(feet.cut(10, 8), null);
});
test("the openings in the ground face up, so from a cutting people see the sky", () => {
  const p = (x) => ({ x, y: -5, z: 0 }), dig = cuttings(() => 0, () => ({ quad() {} })), edge = { wide: 2.3, up: 0, shared: false };
  dig.add({ line: [p(0), p(20), p(40)], edges: [0, 1, 2].map(() => [edge, edge]), sides: [0, 1, 2].map(() => [0, 1]), dark: [] });
  assert.ok(dig.lids.length > 0);
  for (let i = 0; i < dig.lids.length; i += 9) { const [ax, , az, bx, , bz, cx, , cz] = dig.lids.slice(i, i + 9); assert.ok((bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0); }
});
test("corners keep their numbers while their lists grow", () => {
  const c = new Corners(); assert.ok(c.empty);
  for (let i = 0; i < 20_000; i++) { const q = (x) => ({ x: i + x, y: 1, z: 2 }); c.quad(q(0), q(1), q(2), q(3), [0, 1, 0], [i, 0, 0, 0], [0, 0, 0, 0], 5, i === 19_999 ? [1, 2, 3, 4] : undefined); }
  const g = c.done(), at = g.attributes; assert.equal(at.position.count, 80_000); assert.equal(g.index.count, 120_000);
  assert.equal(at.position.getX(79_999), 20_002); assert.equal(at.aAbout.getX(79_996), 19_999); assert.equal(at.normal.getY(40_000), 1);
  assert.deepEqual([0, 79_996, 79_999].map((i) => at.aRise.getX(i)), [0, 1, 4]); assert.deepEqual([...g.index.array.slice(-6)], [79_996, 79_997, 79_998, 79_996, 79_998, 79_999]);
});
