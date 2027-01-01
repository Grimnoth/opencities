import assert from "node:assert/strict";
import test from "node:test";
import { sunkPlatforms, treesBeside } from "../src/builder/cuttings.mjs";
import { dug, packed, unpacked } from "../src/builder/trains.mjs";
import { cuttings, openGround } from "../src/engine/cuttings.ts";
import { footingOf } from "../src/engine/footing.ts";
import { worldOf } from "../src/engine/explore/collide.ts";
import { carShape, Corners } from "../src/engine/rails.ts";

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
test("the far edge follows the same stretch of track as the near edge", () => {
  const data = rails(track(0, 0, 600));
  data.platforms = [packed([[10, 8], [10, 3], [40, 3], [40, 6]].map(([x, y]) => ({ x, y, up: 1 })))];
  const [a, b, , d] = unpacked(dug(data, mapped, place, scene).platforms[0]);
  assert.ok(Math.abs(b.up - a.up) < 0.2 && a.up < d.up && d.up < 0);
});

test("both corners past a tunnel mouth follow the lead", () => {
  const data = rails(track(0, 0, 600));
  data.platforms = [packed([[-25, 2], [-25, 6], [25, 6], [25, 2]].map(([x, y]) => ({ x, y, up: 1.1 })))];
  const [a, b, c, d] = unpacked(dug(data, mapped, place, scene).platforms[0]);
  assert.ok(a.up < -4 && b.up === a.up && c.up === d.up && c.up < 0);
});

test("an upper platform stays on its viaduct above a lowered track", () => {
  const data = rails(track(0, 0, 600), [3, ...packed([{ x: 0, y: 6, up: 8 }, { x: 600, y: 6, up: 8 }])]);
  data.platforms = [packed([[5, 1], [5, 4], [45, 4], [45, 1]].map(([x, y]) => ({ x, y, up: 8.8 })))];
  assert.deepEqual(dug(data, mapped, place, scene).platforms, data.platforms);
});

test("a cutting behind a platform does not pull its back edge off the boarding track", () => {
  const data = rails(track(0, 0, 100), track(10, 0, 100));
  data.platforms = [packed([[10, 1.7], [10, 6], [80, 6], [80, 1.7]].map(([x, y]) => ({ x, y, up: 1.1 })))];
  const lowered = [1, ...packed([{ x: 0, y: 10, up: -6 }, { x: 100, y: 10, up: -6 }])];
  assert.deepEqual(sunkPlatforms(data, [data.tracks[0], lowered]), data.platforms);
});

test("a ramp tip above the platform stays at street height", () => {
  const data = rails(track(0, 0, 600));
  data.platforms = [packed([[-5, 4, 4], [10, 2, 1], [45, 2, 1], [45, 6, 1], [10, 6, 1]].map(([x, y, up]) => ({ x, y, up })))];
  const [tip, near, , , far] = unpacked(dug(data, mapped, place, scene).platforms[0]);
  assert.equal(tip.up, 4);
  assert.ok(near.up < 0 && far.up < 0);
});

test("a wide sunken platform opens the ground and supports walking to its outer edge", () => {
  const data = rails([1, 0, 0, -60, 400, 0, 0], [9, 400, 0, -60, 400, 0, 0]);
  data.platforms = [packed([[0, 2], [0, 8], [40, 8], [40, 2]].map(([x, y]) => ({ x, y, up: -5.2 })))];
  const f = footingOf(data, flat), dig = cuttings(flat, () => new Corners());
  const { ring, faces } = f.platform(0);
  assert.ok(f.below(0));
  for (const [a, b, c] of faces) dig.platform(ring[a], ring[b], ring[c], f.covered);
  assert.equal(dig.lids.length, 18);
  for (const x of [0, 20, 40]) {
    assert.equal(f.cut(x, -8).y, -5.2);
    assert.equal(f.ground(x, -8), -5.2);
    assert.equal(f.cut(x, -8.1), null);
  }
});

test("a lowered platform closes the exposed earth at the back but not the boarding edge", () => {
  const walls = [], dig = cuttings(flat, () => ({ quad: (...points) => walls.push(points) }));
  const edge = { wide: 1.5, up: 0, shared: false };
  const line = [0, 10].map((x) => ({ x, y: -6, z: 0 }));
  dig.add({ line, edges: line.map(() => [edge, edge]), sides: [[0, 1], [0, 1]], dark: [], gravel: 0 });
  const f = footingOf(rails([1, 0, 0, -60, 100, 0, 0]), flat);
  for (const z of [2, 8]) dig.platformWall({ x: 0, y: -5, z }, { x: 10, y: -5, z }, [0, 0, z === 2 ? -1 : 1], f);
  assert.ok(walls.length);
  assert.ok(walls.every(([a, b, c, d]) => a.z === 8 && a.y === -5 && b.y === -5 && c.y === 0 && d.y === 0));
});

test("a wide underground platform supports walkers without opening the street", () => {
  const data = rails([9, 0, 0, -80, 400, 0, 0]);
  data.platforms = [packed([[0, 2], [0, 25], [40, 25], [40, 2]].map(([x, y]) => ({ x, y, up: -7.2 })))];
  const f = footingOf(data, flat), dig = cuttings(flat, () => new Corners());
  const { ring, faces } = f.platform(0);
  for (const [a, b, c] of faces) dig.platform(ring[a], ring[b], ring[c], f.covered);
  assert.equal(dig.lids.length, 0);
  f.clearCache();
  const world = worldOf([], flat, [], undefined, [], [], undefined, () => f);
  for (const z of [-2, -5, -8, -25]) {
    assert.equal(f.cut(20, z).roofed, true);
    assert.equal(world.floor(20, 0, z), 0);
    assert.ok(Math.abs(world.floor(20, -7.2, z) + 7.2) < 1e-6);
  }
});

test("a street above a shallow covered platform holds a walker on the surface", () => {
  const data = rails([9, 0, 0, -28, 400, 0, 0]);
  data.platforms = [packed([[0, 2], [0, 8], [40, 8], [40, 2]].map(([x, y]) => ({ x, y, up: -2 })))];
  const f = footingOf(data, flat), world = worldOf([], flat, [], undefined, [], [], undefined, () => f);
  assert.equal(world.floor(20, 0, -7), 0);
  assert.equal(world.floor(20, -2, -7), -2);
});

test("a tunnel at one end does not cover the far end beside an open track", () => {
  const data = rails([9, 0, 0, -80, 200, 0, 0], [1, 800, 300, -80, 400, 0, 0]);
  data.platforms = [packed([[0, 2], [0, 8], [100, 8], [100, 2]].map(([x, y]) => ({ x, y, up: -7.2 })))];
  const f = footingOf(data, flat);
  assert.equal(f.cut(10, -7).roofed, true);
  assert.equal(f.cut(100, -7).roofed, false);
  assert.equal(f.covered(100, -7.2, -7), false);
});

test("an underground platform stays covered beyond the drawn tunnel lead", () => {
  const data = rails([9, 0, 0, -80, 200, 0, 0]);
  data.platforms = [packed([[0, 2], [0, 8], [100, 8], [100, 2]].map(([x, y]) => ({ x, y, up: -7.2 })))];
  const f = footingOf(data, flat), dig = cuttings(flat, () => new Corners());
  const { ring, faces } = f.platform(0);
  for (const [a, b, c] of faces) dig.platform(ring[a], ring[b], ring[c], f.covered);
  assert.equal(f.cut(100, -7).roofed, true);
  assert.equal(dig.lids.length, 0);
});

test("a street across the middle of a platform stays closed only over the tunnel", () => {
  const data = rails([1, 0, 0, -80, 160, 0, 0], [9, 160, 0, -80, 80, 0, 0], [1, 240, 0, -80, 160, 0, 0]);
  data.platforms = [packed([[0, 2], [0, 8], [40, 8], [40, 2]].map(([x, y]) => ({ x, y, up: -7.2 })))];
  const f = footingOf(data, flat), dig = cuttings(flat, () => new Corners());
  const { ring, faces } = f.platform(0);
  for (const [a, b, c] of faces) dig.platform(ring[a], ring[b], ring[c], f.covered);
  const xs = dig.lids.filter((_, i) => i % 3 === 0);
  assert.ok(xs.includes(0) && xs.includes(40));
  for (let i = 0; i < xs.length; i += 3) {
    const triangle = xs.slice(i, i + 3);
    assert.ok(Math.max(...triangle) <= 16 || Math.min(...triangle) >= 24);
  }
  for (const x of [8, 20, 32]) assert.equal(f.cut(x, -8).roofed, x === 20);
});

test("a bridge that ends at a tunnel comes down to its mouth without a step", () => {
  const over = { ...way(2, 0, 0, 600, { bridge: "yes", layer: "1" }), nodes: [11, 21] }, bridge = [3, ...packed([{ x: 0, y: 0, up: 7 }, { x: 600, y: 0, up: 7 }])];
  const { tracks } = dug(rails(bridge), map(way(1, 0, -400, 0, { tunnel: "yes", layer: "-1" }), over), place, scene), [deck, lead] = [tracks.find((t) => t[0] === 3), tracks.find((t) => t[0] >= 8)].map((t) => unpacked(t.slice(1)));
  const at = (l) => l.reduce((p, q) => (Math.abs(p.x) < Math.abs(q.x) ? p : q)).up;
  assert.ok(Math.abs(at(deck) - at(lead)) < 0.15, `${at(deck)} ${at(lead)}`);
  for (let i = 1; i < deck.length; i++) assert.ok(Math.abs(deck[i].up - deck[i - 1].up) / Math.abs(deck[i].x - deck[i - 1].x) < 0.07);
  assert.ok(Math.abs(deck.at(-1).up - 7) < 0.1, "far away it stays up");
});
test("a street that the map has at the height of the tracks keeps them up, also right before a tunnel", () => {
  const street = { ...scene, roads: [[10, 120, -400, 120, 400]] }, line = [{ ...way(1, 0, -400, 0, { tunnel: "yes", layer: "-1" }) }, { type: "way", id: 2, tags: { railway: "subway" }, nodes: [11, 7, 21], geometry: [spot(0, 0), spot(60, 0), spot(600, 0)] }];
  const lay = (crossings) => dug(rails(track(0, 0, 600)), [line, [], [], [], [], crossings], place, street).tracks;
  assert.equal(upAt(lay([]), 60, 0), undefined, "without a crossing on the map, the street goes over them");
  const tracks = lay([{ type: "node", id: 7, tags: { railway: "level_crossing" }, ...spot(60, 0) }]);
  for (const x of [50, 60, 70, 300]) assert.ok(Math.abs(upAt(tracks, x, 0)) < 0.35, `at ${x} m they lie at ${upAt(tracks, x, 0)}`);
  assert.ok(upAt(tracks, 2, 0) < -2, "and they go down from there");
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
test("both stencil passes share an opening and release its CPU copy after upload", async () => {
  const dig = cuttings(flat, () => new Corners()), edge = { wide: 2.3, up: 0, shared: false };
  const line = Array.from({ length: 101 }, (_, x) => ({ x, y: -5, z: 0 }));
  dig.add({ line, edges: line.map(() => [edge, edge]), sides: line.map(() => [0, 1]), dark: [], gravel: 20 });
  await dig.finish(async () => {});
  const [found, gone] = openGround(dig.lids, false), position = found.geometry.attributes.position;
  assert.equal(found.geometry, gone.geometry);
  assert.equal(position.count, 100 * 12);
  assert.equal(position.getX(0), 0);
  assert.equal(position.getX(position.count - 2), 100);
  position.onUploadCallback();
  assert.equal(position.array, null);
});
test("a shallow tunnel has continuous earth over the locomotive, including the seam and blind end", () => {
  const faces = [], dig = cuttings(flat, () => ({ quad: (...args) => faces.push(args), add() {} }));
  const line = [0, 5, 10].map((x) => ({ x, y: -1.3 - x * 0.05, z: 0 }));
  const edge = { wide: 2.3, up: 0, shared: false };
  dig.add({ line, edges: line.map(() => [edge, { ...edge, shared: true }]), sides: line.map(() => [0, 1]), mouths: [true, false], dark: [0, 0.5, 1], gravel: 20 });
  const loco = carShape({ long: 20, look: "loco" });
  loco.computeBoundingBox();
  const earth = faces.filter((q) => q[7] === 19).map((q) => q.slice(0, 4));
  for (const p of line) {
    assert.ok(earth.some((q) => q.some((v) => v.x === p.x && v.z === 0 && v.y > p.y + 0.12 + loco.boundingBox.max.y)));
    for (const way of [-1, 1]) assert.ok(earth.some((q) => q.some((v) => v.x === p.x && v.z * way > edge.wide && v.y < 0)));
  }
  assert.ok(earth.some((q) => q.some((p) => p.x > 10 && p.y < 0)));
  loco.dispose();
});
test("a flat bank meets the shadow plane without a second shaded skirt or a buried end patch", () => {
  const faces = [], dig = cuttings(flat, () => ({ quad: (...args) => faces.push(args), add() {} }), true);
  const line = [-2, -4.9, -5.1, -5.6].map((y, i) => ({ x: i * 4, y, z: 0 }));
  const edge = { wide: 2.3, up: 0, shared: false };
  dig.add({ line, edges: line.map(() => [edge, edge]), sides: line.map(() => [0, 1]), mouths: [true, false], dark: [0, 0.5, 1, 1], gravel: 20 });
  const bank = faces.filter((q) => q[7] === 19).map((q) => q.slice(0, 4));
  assert.ok(bank.some((q) => q.some((p) => Math.abs(p.z) > 3 && Math.abs(p.y) < 0.05)));
  assert.ok(bank.every((q) => q.every((p) => p.y >= 0) && q.some((p) => p.y > 0.05)));
});
test("a wide shared tunnel bank flattens out before meeting the riverside", () => {
  const faces = [], dig = cuttings(flat, () => ({ quad: (...args) => faces.push(args), add() {} }), true);
  const line = [0, 4, 8].map((x) => ({ x, y: -1.3, z: 0 }));
  const edge = { wide: 7, up: 0, shared: false };
  dig.add({ line, edges: line.map(() => [edge, edge]), sides: line.map(() => [0, 1]), mouths: [true, false], dark: [0, 0.1, 0.2], floor: [-2, -2, -2], gravel: 20 });
  const bank = faces.filter((q) => q[7] === 19).flatMap((q) => q.slice(0, 4)).filter((p) => p.x === 4 && p.z > 7);
  const [toe, bend, crest] = [...new Map(bank.map((p) => [p.z, p])).values()].sort((a, b) => b.z - a.z);
  assert.ok(crest && toe.y < bend.y && bend.y < crest.y);
  assert.ok((bend.y - toe.y) / (toe.z - bend.z) < 0.15);
});
test("the openings in the ground face up, so from a cutting people see the sky", () => {
  const p = (x) => ({ x, y: -5, z: 0 }), dig = cuttings(() => 0, () => ({ quad() {} })), edge = { wide: 2.3, up: 0, shared: false };
  dig.add({ line: [p(0), p(20), p(40)], edges: [0, 1, 2].map(() => [edge, edge]), sides: [0, 1, 2].map(() => [0, 1]), dark: [] });
  assert.ok(dig.lids.length > 0);
  for (let i = 0; i < dig.lids.length; i += 9) { const [ax, , az, bx, , bz, cx, , cz] = dig.lids.slice(i, i + 9); assert.ok((bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0); }
});
test("a yard stays level where only its side tracks run under a building", () => {
  const yard = (tags) => map(way(1, 0, -80, 0, { railway: "rail", service: "yard", tunnel: "yes", ...tags }), { ...way(2, 0, 0, 600, { railway: "rail", service: "yard" }), nodes: [11, 21] });
  const { tracks } = dug(rails(track(0, 0, 600)), yard(), place, scene);
  assert.ok(Math.abs(upAt(tracks, 1, 0) - 0.3) < 0.01);
  assert.ok(tracks.every((t) => t[0] < 8), "nothing is dug");
  assert.ok(upAt(dug(rails(track(0, 0, 600)), yard({ service: undefined }), place, scene).tracks, 1, 0) < -4.5, "a main line does go down");
});
test("no wall and no block of ground stands between two tracks in one cutting", async () => {
  /** The spots across the cutting where walls stand, and whether the ground is open at a spot, for two tracks this far from each other. */
  const between = async (apart, lower = 0) => {
    const quads = [], dig = cuttings(() => 0, () => ({ quad: (a, b, c, d, normal) => quads.push({ z: a.z, tall: Math.max(a.y, b.y, c.y, d.y) - Math.min(a.y, b.y, c.y, d.y), normal }) })), edge = { wide: 2.3, up: 0, shared: false };
    for (const [z, y] of [[0, -5], [apart, -5 - lower]]) dig.add({ line: [0, 20, 40].map((x) => ({ x, y, z })), edges: [0, 1, 2].map(() => [edge, edge]), sides: [0, 1, 2].map(() => [0, 1]), dark: [], gravel: 20 });
    await dig.finish(async () => {});
    const open = (x, z) => { for (let i = 0; i < dig.lids.length; i += 9) { const [ax, , az, bx, , bz, cx, , cz] = dig.lids.slice(i, i + 9), s = [[ax, az, bx, bz], [bx, bz, cx, cz], [cx, cz, ax, az]].map(([p, q, r, t]) => (r - p) * (z - q) - (t - q) * (x - p)); if (s.every((v) => v >= 0) || s.every((v) => v <= 0)) return true; } return false; };
    return { inner: quads.filter((q) => Math.abs(q.normal[2]) === 1 && q.z > 1 && q.z < apart - 1), open: open(21, apart / 2) };
  };
  assert.deepEqual(await between(4), { inner: [], open: true });
  assert.deepEqual(await between(9), { inner: [], open: true });
  const far = await between(20); assert.ok(far.inner.length > 0 && !far.open, "wide ground stays, with its walls");
  const step = await between(4, 2); assert.ok(step.inner.length > 0 && step.inner.every((q) => q.tall < 2.5), "a higher track has a wall under it, no higher than itself");
});

test("a long paired cutting keeps both outer walls and no inner ones across layout batches", async () => {
  const ends = new Set(), dig = cuttings(flat, () => ({
    quad(a, b, c, d, normal) {
      if (!normal[2]) return;
      assert.ok(a.z < 0 || a.z > 4);
      ends.add(`${a.x},${Math.sign(normal[2])}`);
    },
  }));
  const edge = { wide: 2.3, up: 0, shared: false };
  for (const z of [0, 4]) {
    const line = Array.from({ length: 129 }, (_, i) => ({ x: i * 4, y: -5, z }));
    dig.add({ line, edges: line.map(() => [edge, edge]), sides: line.map(() => [0, 1]), dark: [], gravel: 20 });
  }
  await dig.finish(async () => {});
  for (let x = 0; x < 512; x += 4) for (const side of [-1, 1]) assert.ok(ends.has(`${x},${side}`));
});
