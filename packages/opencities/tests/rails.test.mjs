import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildRails, carShape, Corners, FINE, lineOf } from "../src/engine/rails.ts";
import { supportsOf } from "../src/engine/gondolas.ts";
import { timeline } from "../src/engine/timetable.ts";
import { checkRails } from "../src/check.mjs";
import { clearBlocks, layViaducts, onMap } from "../src/builder/viaducts.mjs";

const near = (a, b, by = 0.01) => assert.ok(Math.abs(a - b) < by, `${a} isn't ${b}`);
// A straight track 1 km to the east, with a tunnel in its middle and a stop at 300 m.
const small = () => ({
  period: 120, cars: { end: { long: 20, paint: ["#ffffff", "#2b8fd0", "#1f4f9e", "#c9ced2"], nose: 2 } }, trains: { short: { cars: ["end", "-end"], speed: 20 } },
  tracks: [[0, 0, 0, 0, 10000, 0, 0], [2, 0, 500, 100, 1000, 0, 0]], platforms: [[2500, 20, 8, 1000, 0, 0, 0, 40, 0, -1000, 0, 0]], roofs: [[2500, 20, 50, 1000, 0, 0, 0, 40, 0, -1000, 0, 0]], masts: [100, 30, 0, 0],
  routes: [{ name: "a", line: [0, 0, 0, 10000, 0, 0], long: 1000, speed: 20, stops: [[300, 30]], hidden: [[500, 700]] }], trips: [[0, "short", 0]],
});
const build = (data) => buildRails(data, () => 0, { defines: {}, uniforms: {} }, async () => {});

// The parts of the aerial lifts in what was built: towers and stations, ropes, then the cabins of each lift.
const liftOf = (rails) => rails.group.children.find((child) => child.isGroup && child.children[1]?.isLineSegments).children;
const spotsOf = (cabins) => Array.from({ length: cabins.count }, (_, i) => cabins.instanceMatrix.array.slice(i * 16 + 12, i * 16 + 15));
const lift = (points, more) => ({ ...small(), gondolas: [{ id: 1, points, ...more }] });
const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test("aerial lifts use mapped supports and move upright cabins in opposite directions", async () => {
  const data = lift([[0, 0, 1], [100, 0, 0], [200, 0, 1]]);
  assert.deepEqual(checkRails(data), []);
  assert.equal(supportsOf(data.gondolas[0], () => 0, () => 3.7).stops.length, 3);
  const rails = await build(data), [towers, cables, cabins] = liftOf(rails);
  assert.ok(cables.geometry.attributes.position.count > 8);
  rails.clock(1);
  const before = spotsOf(cabins), going = (sign) => before.findIndex(([x, , z]) => x > 40 && x < 160 && Math.sign(z) === sign), [a, b] = [going(1), going(-1)];
  rails.clock(2);
  const after = spotsOf(cabins);
  assert.ok((after[a][0] - before[a][0]) * (after[b][0] - before[b][0]) < 0);
  near(far(before[a], after[a]), 5);
  assert.ok(cabins.instanceMatrix.array.every(Number.isFinite));
  // Upright: the up axis of every cabin stays straight up.
  for (let i = 0; i < cabins.count; i++) near(cabins.instanceMatrix.array[i * 16 + 5], 1);
  const { version } = cabins.instanceMatrix;
  rails.follow(3000); rails.clock(3);
  assert.equal(cabins.instanceMatrix.version, version);
  rails.follow(500); rails.clock(4);
  assert.ok(cabins.instanceMatrix.version > version);
  let disposed = 0;
  const parts = [cabins, towers.geometry, cables.geometry, cabins.geometry, cabins.material, cables.material];
  for (const part of parts) part.addEventListener("dispose", () => disposed++);
  rails.dispose();
  assert.equal(disposed, parts.length);
});

test("an aerial lift climbs a cliff, and its lower station stays on the ground", () => {
  // 220 m up over 330 m, and the ground bulges toward the cabins.
  const cliff = (x) => 220 * Math.max(0, Math.min(1, x / 330)) ** 0.6, data = lift([[-20, 0, 1], [350, 0, 1]]).gondolas[0], seen = [];
  const { stops, steepest, down } = supportsOf(data, cliff, (s) => { seen.push(s); return 3.5 + s; });
  assert.ok(steepest > 0.6 && steepest < 1.6, `${steepest}`);
  near(stops[0].y, 11, 1.5); near(stops.at(-1).y - 220, 11, 1.5);
  assert.ok(stops.length > 2, "a tower stands where the cliff would touch the cabins");
  for (const s of stops) assert.ok(s.y - s.base < 46, `${s.y - s.base} m high`);
  assert.ok(down > 4 && Math.max(...seen) > 0.6);
});

test("cabins never touch the ground, whatever its shape", async () => {
  const shapes = { cliff: (x) => (x > 200 ? 180 : 0), ridge: (x) => 90 * Math.exp(-(((x - 200) / 60) ** 2)), valley: (x) => 80 * Math.cos((x / 400) * Math.PI * 2), down: (x) => -0.9 * x };
  for (const [name, ground] of Object.entries(shapes)) for (const shuttle of [undefined, 1, 6]) {
    const data = lift([[0, 0, 1], [400, 0, 1]], { shuttle }), rails = await buildRails(data, ground, { defines: {}, uniforms: {} }, async () => {}), [, , cabins] = liftOf(rails);
    cabins.geometry.computeBoundingBox();
    const { min } = cabins.geometry.boundingBox;
    for (let t = 0; t < 300; t += 0.5) { rails.clock(t); for (const [x, y] of spotsOf(cabins)) assert.ok(y + min.y > ground(x) + 0.2, `${name} ${shuttle}: ${(y + min.y - ground(x)).toFixed(1)} m at ${x.toFixed(0)}`); }
    rails.dispose();
  }
});

test("a cable car's two cabins go back and forth, wait at the ends, and pass in the middle", async () => {
  const rails = await build(lift([[0, 0, 1], [500, 0, 1]], { shuttle: 1, holds: 60 })), [, , cabins] = liftOf(rails);
  assert.equal(cabins.count, 2);
  rails.clock(0);
  assert.deepEqual(spotsOf(cabins).map(([x]) => Math.round(x)), [500, 0]);
  let still = 0, last = null, top = 0;
  for (let t = 0; t < 400; t += 1) { rails.clock(t); const [a, b] = spotsOf(cabins); near(a[0] + b[0], 500, 0.5); if (last) { const d = far(a, last); top = Math.max(top, d); if (d < 1e-6) still++; } last = a; }
  assert.ok(still > 60 && top > 6 && top < 7.3, `${still} ${top}`);
  rails.dispose();
});

test("aerial lifts follow the light of the city", async () => {
  const uNight = { value: 0 }, rails = await buildRails(lift([[0, 0, 1], [100, 0, 1]]), () => 0, { defines: {}, uniforms: { uNight } }, async () => {});
  for (const part of liftOf(rails)) assert.equal(part.material.uniforms.uNight, uNight);
});

test("aerial lifts reject empty spans, invalid station flags and odd cabins", () => {
  for (const points of [[], [[0, 0, 1], [0, 0, 0]], [[0, 0, 1], [10, 0, 2]]]) assert.ok(checkRails(lift(points)).some((m) => m.includes("gondolas")));
  for (const more of [{ shuttle: 0 }, { shuttle: 1.5 }, { holds: 900 }, { speed: 40 }, { paint: "red" }]) assert.ok(checkRails(lift([[0, 0, 1], [90, 0, 1]], more)).some((m) => m.includes("gondolas")), JSON.stringify(more));
});

test("close approach pylons keep the cable and cabin level through a station", async () => {
  const rails = await build(lift([[-95, 0, 1], [-17, 0, 0], [-12, 0, 0], [0, 0, 1], [12, 0, 0], [95, 0, 1]])), [, cables, cabins] = liftOf(rails), vertices = cables.geometry.attributes.position.array;
  let passes = 0;
  for (let i = 0; i < vertices.length; i += 3) if (Math.abs(vertices[i]) <= 12) near(vertices[i + 1], 11);
  for (let frame = 0; frame < 400; frame++) { rails.clock(frame / 20); for (const [x, y] of spotsOf(cabins)) if (Math.abs(x) <= 8) { passes++; near(y, 11); } }
  assert.ok(passes > 20);
  rails.dispose();
});

test("a train slows down for its stop, waits there with its middle at the platform's, and leaves the map", () => {
  const { total, at } = timeline({ long: 1000, stops: [[300, 30]] }, 40, 20);
  near(at(0), 0); near(at(total), 1040);
  let still = 0;
  for (let t = 0; t < total; t += 0.5) { const v = (at(t + 0.5) - at(t)) / 0.5; assert.ok(v >= -1e-6 && v <= 20.001); if (v < 1e-6) { still += 0.5; near(at(t), 320); } }
  near(still, 30, 1);
});
test("a train starts and ends at the buffers of a terminus", () => {
  const { total, at } = timeline({ long: 1000, stops: [], starts: true, ends: true }, 40, 20);
  near(at(0), 40); near(at(total), 1000); assert.ok(at(1) - at(0) < 1);
});
test("lines are read as changes in decimeters, with north toward -z", () => assert.deepEqual(lineOf([10, 20, 30, 10, 0, -10]).map(({ x, y, z }) => [x, y, z]), [[1, 3, -2], [2, 2, -2]]));
test("a car has its length, and its nose is in front", () => {
  const p = carShape({ long: 26, nose: 6, paint: [] }).attributes.position.array; let front = 0, back = 0, wide = 0;
  for (let i = 0; i < p.length; i += 3) { front = Math.max(front, p[i + 2]); back = Math.min(back, p[i + 2]); if (p[i + 2] > 12.99) wide = Math.max(wide, p[i]); }
  near(front, 13); near(back, -13); assert.ok(wide < 1);
});
test("matching CTA bodies share their vertices but open their doors at different times", async () => {
  const data = small();
  for (const [name, color, start] of [["Green", "#009b3a", 0], ["Pink", "#e27ea6", 25]]) {
    const kind = `metro ${color} cab`;
    data.cars[kind] = { ...data.cars.end };
    data.trains[name] = { cars: [kind], speed: 20 };
    data.trips.push([0, name, start]);
  }
  const rails = await buildRails(data, () => 0, { defines: {}, uniforms: {} }, async () => {}, "us", undefined, { id: "us/chicago", center: [41.88, -87.62], roads: [] });
  try {
    const [green, pink] = rails.group.children.filter((m) => m.material?.defines?.CTA).map((m) => m.geometry.attributes);
    assert.equal(green.position, pink.position);
    assert.equal(green.normal, pink.normal);
    rails.clock(35);
    assert.equal(Math.abs(green.aDoors.getX(0)), 1);
    assert.equal(pink.aDoors.getX(0), 0);
    rails.clock(60);
    assert.equal(green.aDoors.getX(0), 0);
    assert.equal(Math.abs(pink.aDoors.getX(0)), 1);
  } finally {
    rails.dispose();
  }
});
test("trains move with the clock, and nothing shows deep in a tunnel", async () => {
  const rails = await build(small()), where = (t) => { rails.clock(t); return rails.trains.map((q) => q.x); }, { at } = timeline(small().routes[0], 41.2, 20);
  near(where(30)[0], at(30) - 30.6);
  for (let t = 0; t < 120; t += 1) for (const x of where(t)) assert.ok(x < 546.5 || x > 653.5, `a car shows at ${x} m`);
  assert.deepEqual(where(10), where(10 + 120));
  rails.clock(0); rails.update(5); near(rails.clock(), 5);
  rails.dispose();
});
test("a coach stays while either end is in the lit lead, with depths measured from both mouths", async () => {
  const data = small();
  data.cars.end.long = 26;
  data.trains.short.cars = ["-end"];
  const rails = await build(data), time = timeline(data.routes[0], 26.6, 20);
  for (const front of [540, 559, 667, 680, 740]) {
    let lo = 0, hi = time.total;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (time.at(mid) < front) lo = mid; else hi = mid;
    }
    rails.clock(hi);
    const visible = front !== 559 && front !== 667;
    assert.equal(rails.trains.length, visible ? 1 : 0, `front at ${front}`);
    if (!visible) continue;
    const depth = rails.group.children.find((m) => m.material?.uniforms?.uCar).geometry.attributes.aTunnel;
    // Local +z is the tail of this reversed car.
    for (const z of [-13, 13]) {
      const at = front - 13 - z;
      near(Math.max(0, Math.min(depth.getX(0) + z, depth.getY(0) - z)), Math.max(0, Math.min(at - 500, 700 - at)));
    }
  }
  rails.dispose();
});
test("Warsaw's railways pass the check, and mistakes are named", () => {
  const warsaw = JSON.parse(readFileSync(new URL("../../../places/pl/warsaw/rails.json", import.meta.url), "utf8"));
  assert.deepEqual(checkRails(warsaw), []); assert.deepEqual(checkRails(small()), []);
  assert.match(checkRails({ tracks: [[7, 1, 2, 3]] })[0], /tracks must be/);
  assert.match(checkRails({ ...small(), trips: [[4, "short", 0]] })[0], /a trip needs/);
  assert.match(checkRails({ ...small(), trains: { short: { cars: ["none"], speed: 20 } } })[0], /train short/);
});
test("no two trains in Warsaw are ever in the same place", async () => {
  const rails = await build(JSON.parse(readFileSync(new URL("../../../places/pl/warsaw/rails.json", import.meta.url), "utf8")));
  for (let t = 0; t < 420; t += 3) { rails.clock(t); const all = rails.trains; for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) { const [a, b] = [all[i], all[j]], d = Math.hypot(a.x - b.x, a.z - b.z); assert.ok(d > 2.5 || Math.abs(a.y - b.y) > 3, `${a.name} and ${b.name} meet at ${t} s, ${a.x}, ${a.z}`); } }
  rails.dispose();
});

test("a viaduct carries its tracks on columns, follows the ground, and stays the same when it is laid again", async () => {
  const flat = () => ({ roads: [], buildings: [["w1"], ["w2"]], parts: [] }), lat = (m) => 48.86 + m / 111320, lon = (m) => 2.32 + m / (111320 * Math.cos((48.86 * Math.PI) / 180));
  const list = [{ name: "a", along: [[lat(0), lon(0), 0.1], [lat(0), lon(60), 7], [lat(0), lon(600), 7]], halls: [[lat(0), lon(200), lat(0), lon(275)]] }], rails = { ...small(), tracks: [[0, 0, 15, 0, 6000, 0, 0], [0, 3000, -500, 0, 0, 1000, 0]], platforms: [], roofs: [], masts: [], routes: [{ name: "a", line: [0, 15, 0, 6000, 0, 0], long: 600, speed: 20, stops: [[240, 30]], hidden: [] }] };
  const laid = layViaducts(rails, list, flat(), [48.86, 2.32]);
  assert.deepEqual(checkRails(laid), []); assert.deepEqual(layViaducts(laid, list, flat(), [48.86, 2.32]), laid);
  assert.deepEqual(laid.tracks.map((t) => t[0]), [6, 0], "a track that only crosses under it stays on the ground");
  near(lineOf(laid.routes[0].line).at(-1).y, 7, 0.3);
  const [v] = laid.viaducts, kinds = v.posts.filter((_, i) => i % 3 === 2); assert.ok(kinds.includes(0) && kinds.includes(3)); assert.equal(v.halls.length, 1);
  const drawn = await build(laid); drawn.dispose();
  assert.match(checkRails({ ...laid, viaducts: [] })[0], /needs a viaduct/);
  assert.deepEqual(clearBlocks({ ...flat(), buildings: [["w1", 40, 0, 0], ["w2", 40, 0, 0]] }, ["w1"], { w2: 3 }).buildings, [["w2", 6, 0, 0]]);
});

// A viaduct of 600 m to the east, 7 m high, that begins and ends in the air. Everything around it stands at 0.
const aloft = () => {
  const center = [48.86, 2.32], lat = 48.86, lon = (m) => 2.32 + m / (111320 * Math.cos((48.86 * Math.PI) / 180)), list = [{ name: "a", along: [[lat, lon(0), 7], [lat, lon(600), 7]] }];
  return { center, list, lay: (tracks, more = {}, roads = []) => layViaducts({ ...small(), tracks, platforms: [], roofs: [], masts: [], routes: [], trips: [], ...more }, list, { roads, buildings: [], parts: [] }, center) };
};
test("the change in height fades out over the next track, so no two tracks meet at a step", () => {
  // The track on the viaduct goes on for 30 m, and there another one begins. A third only passes the same spot high above.
  const { lay } = aloft(), laid = lay([[1, 0, 0, 0, 6300, 0, 0], [0, 6300, 0, 0, 2000, 0, 0], [3, 6300, -500, 200, 0, 1000, 0]]), lines = laid.tracks.map((t) => ({ kind: t[0], line: lineOf(t, 1) }));
  const [on, ramp, next, above] = lines; assert.deepEqual(lines.map((l) => l.kind), [6, 1, 0, 3]);
  assert.deepEqual(on.line.at(-1), ramp.line[0]); assert.deepEqual(ramp.line.at(-1), next.line[0]); assert.ok(next.line[0].y > 3 && next.line[0].y < 6);
  const beside = lay([[1, 0, 0, 0, 6300, 0, 0], [0, 6300, 0, 0, 2000, 0, 0]], { platforms: [[6350, 17, 8, 50, 0, 0, 0, 40, 0, -50, 0, 0]] }), rail = lineOf(beside.tracks[2], 1)[0].y; near(lineOf(beside.platforms[0])[0].y, rail * (45 / 50) + 0.8, 0.1);
  near(next.line.at(-1).y, 0); assert.ok(above.line.every((p) => p.y === 20));
});
test("a railway under a viaduct keeps its masts, and the viaduct's own tracks lose theirs", () => {
  // Masts are packed as differences: one on the viaduct's track at 100 m, one at 300 m on the track that crosses under it.
  const { lay } = aloft(), laid = lay([[1, 0, 0, 70, 6000, 0, 0], [0, 3000, -500, 0, 0, 1000, 0]], { masts: [1000, 0, 70, 90, 2000, 0, -70, 0] });
  assert.deepEqual(laid.masts, [3000, 0, 0, 0]);
});
test("no support of a viaduct stands in a street that crosses, not even the last one", () => {
  // Streets of 8 m across both ends and the middle, in half meters.
  const { lay } = aloft(), at = [3, 300, 597], laid = lay([[1, 0, 0, 0, 6000, 0, 0]], {}, at.map((x) => [16, x * 2, -200, x * 2, 200])), [v] = laid.viaducts;
  const posts = v.posts.filter((_, i) => i % 3 === 0).map((s) => s / 10);
  assert.ok(posts.length > 20 && posts.every((s) => at.every((x) => Math.abs(s - x) >= 8)), posts.join()); assert.deepEqual(v.raised, [0, 6000]);
});
test("a station too short to draw is refused, and a map that a viaduct doesn't reach goes without it", () => {
  const { center, list, lay } = aloft(), laid = lay([[1, 0, 0, 0, 6000, 0, 0]]), short = (to) => checkRails({ ...laid, viaducts: [{ ...laid.viaducts[0], halls: [[1000, to]] }] });
  assert.deepEqual(short(1100), []); assert.match(short(1020)[0], /at least 10 m/);
  assert.equal(onMap(list, { reach: 700 }, center).length, 1); assert.equal(onMap(list, { reach: 400 }, center).length, 0);
});

test("corners keep their numbers while their lists grow", () => {
  const c = new Corners(); assert.ok(c.empty);
  for (let i = 0; i < 20_000; i++) { const q = (x) => ({ x: i * 10 + x, y: 1, z: 2 }); c.quad(q(0), q(1), q(2), q(3), [0, 1, 0], [-1.35, 0, 0, 0], [i, 0, 0, 0], 22.4, i === 19_999 ? [1, 2, 3, 4] : undefined); }
  const g = c.done(), at = g.attributes; assert.equal(at.position.count, 80_000); assert.equal(g.index.count, 120_000);
  assert.equal(at.position.getX(79_999), 199_993); assert.equal(at.aAlong.getX(79_996), 19_999); assert.equal(at.normal.getY(40_000), 1);
  assert.ok(Math.abs(at.aAbout.getX(79_996) / FINE.across + 1.35) < 0.002); assert.equal(at.aAbout.getY(79_996) / FINE.what, 22.4);
  assert.deepEqual([0, 79_996, 79_999].map((i) => at.aRise.getX(i)), [0, 1, 4]);
  assert.deepEqual([...g.index.array.slice(-6)], [79_996, 79_997, 79_998, 79_996, 79_998, 79_999]);
});

test("a strip keeps each corner once, and two only where its direction or its kind changes", () => {
  const strip = (kind, facing) => { const c = new Corners(), at = (x, z) => ({ x, y: 0, z }); for (let i = 0; i < 10; i++) c.quad(at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1), facing(i), [-1, 1, 1, -1], [i, i, i + 1, i + 1], kind(i)); return c.done(); };
  const same = strip(() => 5, () => [0, 1, 0]); assert.equal(same.attributes.position.count, 22); assert.equal(same.index.count, 60);
  assert.equal(strip((i) => (i < 5 ? 5 : 6), () => [0, 1, 0]).attributes.position.count, 24);
  assert.equal(strip(() => 5, (i) => (i < 5 ? [0, 1, 0] : [1, 0, 0])).attributes.position.count, 24);
});
