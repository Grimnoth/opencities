import test from "node:test";
import assert from "node:assert/strict";
import { Vector2 } from "three";
import { chainsOf, colorOf, cutFree, intervalOf, layRails, netOf } from "../src/builder/trains.mjs";
import { checkRails } from "../src/check.mjs";
import { gatesOf } from "../src/engine/gates.ts";
import { buildRails, lineOf } from "../src/engine/rails.ts";
import { timeline } from "../src/engine/timetable.ts";
import { moveCars } from "../src/engine/traffic.ts";

// A small place on the equator, where a degree is as long in both directions.
const M = 111320, center = [0, 0], reach = 1500, at = ([x, y]) => ({ lat: y / M, lon: x / M });
const way = (id, tags, line) => ({ type: "way", id, tags, nodes: line.map((p) => p[2] ?? Number(`${id}${Math.abs(Math.round(p[0]))}${Math.abs(Math.round(p[1]))}`)), geometry: line.map(at) });
const stop = (id, x, y = 0) => ({ type: "node", id, tags: { railway: "stop" }, ...at([x, y]) });
const line = (tags, ways, stops) => ({ type: "relation", id: 1, tags: { type: "route", route: "train", ...tags }, members: [...stops.map((ref) => ({ type: "node", ref, role: "stop" })), ...ways.map((ref) => ({ type: "way", ref, role: "" }))] });
const scene = (more = {}) => ({ roads: [], decks: [], water: [], ...more });
const rail = { railway: "rail", electrified: "contact_line" };
const lay = (ways, relations = [], spots = [], more, bridges = []) => layRails([ways, relations, spots, [], bridges], { center, reach }, scene(more));
const highest = (rails) => Math.max(...rails.tracks.flatMap((t) => lineOf(t, 1).map((p) => p.y)));

test("colors and intervals are read as people write them, and nothing is made up from the rest", () => {
  assert.deepEqual(["#E32017", "00782a", "#abc", "red", "pinkish", undefined].map(colorOf), ["#e32017", "#00782a", "#aabbcc", "#c8102e", null, null]);
  assert.deepEqual(["10", "00:10", "01:30:00", "4-6", "", "often"].map((interval) => intervalOf({ interval })), [600, 600, 5400, 240, null, null]);
});
test("tracks lie on the ground, and a place without any above it has no file", () => {
  assert.ok(highest(lay([way(1, rail, [[-900, 0], [900, 0]])])) < 0.5);
  assert.equal(lay([way(1, { ...rail, tunnel: "yes" }, [[-900, 0], [900, 0]])]), null);
  assert.equal(lay([]), null);
});
test("a train on a railway for tourists is slow, unless the map says how fast it goes", () => {
  const tour = { railway: "rail", usage: "tourism" }, speed = (tags) => lay([way(1, tags, [[-900, 0, 1], [900, 0, 2]])], [line({ name: "Beach Train" }, [1], [])]).routes[0].speed;
  assert.deepEqual([{ railway: "rail" }, tour, { ...tour, maxspeed: "50" }].map(speed), [24, 9, 13.9]);
});
test("a bridge clears the road it crosses, and the tracks climb to it no faster than a train can", () => {
  const net = netOf([way(1, rail, [[-900, 0, 1], [-20, 0, 2]]), way(2, { ...rail, bridge: "yes", layer: "1" }, [[-20, 0, 2], [20, 0, 3]]), way(3, rail, [[20, 0, 3], [900, 0, 4]])], ({ lat, lon }) => [lon * M, lat * M], reach);
  const rails = lay([way(1, rail, [[-900, 0, 1], [-20, 0, 2]]), way(2, { ...rail, bridge: "yes", layer: "1" }, [[-20, 0, 2], [20, 0, 3]]), way(3, rail, [[20, 0, 3], [900, 0, 4]])], [], [], { roads: [[10, 0, -400, 0, 400]] });
  assert.equal(net.parts.size, 3);
  const all = rails.tracks.flatMap((t) => lineOf(t, 1)), over = all.filter((p) => Math.abs(p.x) <= 20);
  assert.ok(over.length && over.every((p) => p.y > 5.5 && p.y < 8), `${over.map((p) => p.y)}`);
  for (const t of rails.tracks) { const l = lineOf(t, 1); for (let i = 1; i < l.length; i++) assert.ok(Math.abs(l[i].y - l[i - 1].y) <= Math.hypot(l[i].x - l[i - 1].x, l[i].z - l[i - 1].z) * 0.05 + 0.11); }
});
test("a rack railway follows its mountain, where other tracks need a bank", () => {
  // The ground climbs 1 in 6 toward the east.
  const across = 101, up = Array.from({ length: across * across }, (_, k) => Math.round((((k % across) * 32) / 6) * 10)), hills = { half: 1600, across, low: 0, steps: up.map((v, i) => v - (up[i - 1] ?? 0)) };
  const above = (tags) => Math.max(...lay([way(1, { railway: "narrow_gauge", ...tags }, [[-900, 0, 1], [900, 0, 2]])], [], [], { hills }).tracks.flatMap((l) => lineOf(l, 1).map((p) => p.y - (p.x + 1600) / 6)));
  assert.ok(above({ rack: "abt" }) < 1, `${above({ rack: "abt" })}`);
  assert.ok(above({ rack: "no" }) > 5);
});
test("a track under a road bridge stays on the ground", () => assert.ok(highest(lay([way(1, rail, [[-900, 0], [900, 0]])], [], [], { decks: [[10, 0, -400, 14, 0, 400, 14]] })) < 0.5));
test("tracks lie on their own bridge where the map has its height, even under a road bridge beside them", () => {
  const over = { ...rail, bridge: "yes", layer: "1" }, own = [3.5, -600, 0, 4, 600, 0, 4], road = way(9, { highway: "primary", bridge: "yes", layer: "2" }, [[-300, 6], [300, 6]]);
  const rails = lay([way(1, rail, [[-900, 0, 1], [-300, 0, 2]]), way(2, over, [[-300, 0, 2], [300, 0, 3]]), way(3, rail, [[300, 0, 3], [900, 0, 4]])], [], [], { decks: [own] }, [road]);
  const ups = rails.tracks.flatMap((t) => lineOf(t, 1)).filter((p) => Math.abs(p.x) <= 300).map((p) => p.y);
  assert.ok(ups.length && ups.every((y) => Math.abs(y - 2.35) < 0.3), `${ups}`);
});
test("a line follows its tracks in the map's order, whichever way each was drawn", () => {
  const net = netOf([way(1, rail, [[-900, 0, 1], [0, 0, 2]]), way(2, rail, [[900, 0, 3], [0, 0, 2]])], ({ lat, lon }) => [lon * M, lat * M], reach);
  const chains = (ids) => chainsOf(ids, net).map((l) => [net.nodes[l[0]].x, net.nodes[l.at(-1)].x].map(Math.round));
  assert.deepEqual(chains([1, 2]), [[-900, 900]]); assert.deepEqual(chains([2, 1]), [[900, -900]]);
});
test("trains run on the line's tracks in its color, and no two are ever in one place", () => {
  const tracks = [way(1, rail, [[-1700, 0], [1700, 0]]), way(2, rail, [[1700, 4], [-1700, 4]])], spots = [stop(11, 0), stop(12, 0, 4)];
  const rails = lay(tracks, [line({ ref: "S1", colour: "#00aa55" }, [1], [11]), line({ ref: "S1", colour: "#00aa55" }, [2], [12]), { ...line({ ref: "S2", interval: "5" }, [1], [11]), id: 3 }], spots);
  assert.deepEqual(checkRails(rails), []);
  assert.deepEqual([...new Set(rails.routes.map((r) => r.name))].sort(), ["S1", "S2"]);
  assert.ok(Object.values(rails.cars).some((c) => c.paint.includes("#00aa55")));
  assert.ok(rails.routes.every((r) => r.stops.length === 1));
  // Every 5 s, trains on the same track are more than a train apart.
  const running = rails.trips.map(([r, name, start]) => { const cars = rails.trains[name].cars, long = cars.reduce((s, c) => s + rails.cars[c.replace(/^-/, "")].long + 0.6, 0); return { r, start, long, time: timeline(rails.routes[r], long, rails.trains[name].speed) }; });
  for (let t = 0; t < rails.period; t += 5) {
    const here = running.flatMap((q) => { const s = (((t - q.start) % rails.period) + rails.period) % rails.period; return s < q.time.total ? [{ track: rails.routes[q.r].line[1] > 20, front: q.time.at(s), long: q.long }] : []; });
    here.forEach((a, i) => here.slice(i + 1).forEach((b) => { if (a.track === b.track) assert.ok(a.front < b.front ? b.front - b.long > a.front : a.front - a.long > b.front, `two trains meet at ${t} s`); }));
  }
});
test("a railway without a line on the map gets a train each way, for passengers where there is a station", () => {
  const track = [way(1, { railway: "rail" }, [[-1700, 0], [1700, 0]])], looks = (rails) => { assert.deepEqual(checkRails(rails), []); assert.equal(rails.trips.length, 2); return [...new Set(Object.values(rails.cars).map((c) => c.look))]; };
  assert.ok(looks(lay(track)).includes("wagon"));
  assert.ok(!looks(lay(track, [], [{ ...stop(5, 0), tags: { railway: "station" } }])).includes("wagon"));
  assert.equal(lay([way(1, { railway: "rail", service: "yard" }, [[-1700, 0], [1700, 0]])]).trips.length, 0);
});
test("a platform is cut back from the tracks along its whole side, and falls in two around one", () => {
  const ring = [[0, 0], [100, 0], [100, 10], [0, 10]], sizes = (ways) => cutFree(ring, ways, 1.7).map((r) => [0, 1].map((k) => [Math.min(...r.map((p) => p[k])), Math.max(...r.map((p) => p[k]))].map(Math.round)));
  assert.deepEqual(sizes([]), [[[0, 100], [0, 10]]]);
  assert.deepEqual(sizes([[-20, 0, 50, 0], [50, 0, 120, 0]]), [[[0, 100], [2, 10]]]);
  assert.deepEqual(sizes([[-20, 5, 50, 5], [50, 5, 120, 5]]).sort((a, b) => a[1][0] - b[1][0]), [[[0, 100], [0, 3]], [[0, 100], [7, 10]]]);
  assert.deepEqual(sizes([[-20, 1.8, 120, 1.8], [-20, 5.5, 120, 5.5], [-20, 9, 120, 9]]), [], "nothing is left that is too narrow to stand on");
});
test("a platform that the map draws over a track is kept, with room for the trains", () => {
  const stand = way(7, { railway: "platform" }, [[-60, 0.5], [60, 0.5], [60, 8], [-60, 8], [-60, 0.5]]), rails = layRails([[way(1, rail, [[-900, 0], [900, 0]])], [], [], [stand], []], { center, reach }, scene());
  assert.equal(rails.platforms.length, 1);
  assert.ok(lineOf(rails.platforms[0]).every((p) => -p.z > 1.6 && Math.abs(p.y - 1.1) < 0.11), `${JSON.stringify(lineOf(rails.platforms[0]))}`);
});
test("light rail in a street is left out, because cars drive there", () => {
  const tram = { ...rail, railway: "light_rail" };
  assert.equal(lay([way(1, tram, [[-900, 0], [900, 0]])], [], [], { roads: [[12, -2000, 0, 2000, 0]] }), null);
  assert.ok(lay([way(1, tram, [[-900, 0], [900, 0]])], [], [], { roads: [[12, 0, -2000, 0, 2000]] }));
});
test("a street that crosses tracks at their height has gates, and a bridge over them has none", () => {
  const street = (heights) => ({ points: [new Vector2(0, -100), new Vector2(0, 100)], heights }), track = { line: [{ x: -100, y: 0.4, z: 0 }, { x: 100, y: 0.4, z: 0 }], at: [0, 200] };
  const { gates, crossings } = gatesOf([street(), street([7, 7])], [track, { ...track, line: track.line.map((p) => ({ ...p, z: -4 })) }], () => 0);
  assert.equal(crossings.length, 1, "two tracks side by side share a crossing");
  assert.deepEqual(gates[0].map((g) => [Math.round(g.at), g.way]), [[92, 1], [112, -1]]); assert.deepEqual(gates[1], []);
});
test("cars wait at a shut crossing with or without rules, and go on when it opens", () => {
  for (const rules of [null, { stops: [[]], round: { value: 0 } }]) {
    const car = { at: 20, speed: 10, now: 10, route: 0, total: 200, lengths: [200] }, crossing = { shut: true, trains: [] }, gates = [[{ at: 92, way: 1, crossing }, { at: 112, way: -1, crossing }]];
    const drive = (s) => { for (let t = 0; t < s; t += 0.05) moveCars([car], 0.05, rules, [[car]], gates); };
    drive(30); assert.ok(car.at > 85 && car.at <= 92.5, `${car.at}`); assert.ok(car.now < 0.2);
    crossing.shut = false; drive(5); assert.ok(car.at > 100, `${car.at}`);
  }
});
test("a crossing is shut while a train comes and passes, and open after", async () => {
  const rails = await buildRails({ period: 300, cars: { end: { long: 20, paint: ["#ffffff", "#2b8fd0", "#1f4f9e", "#c9ced2"] } }, trains: { short: { cars: ["end", "-end"], speed: 20 } }, tracks: [[0, 0, 0, 0, 10000, 0, 0]], platforms: [], routes: [{ name: "a", line: [0, 0, 0, 10000, 0, 0], long: 1000, speed: 20, stops: [], hidden: [] }], trips: [[0, "short", 0]] }, () => 0, { defines: {}, uniforms: {} }, async () => {});
  const [[gate]] = rails.cross([{ points: [new Vector2(500, -100), new Vector2(500, 100)] }]), shut = (t) => { rails.clock(t); return gate.crossing.shut; };
  assert.deepEqual([10, 22, 26, 40, 200].map(shut), [false, true, true, false, false]);
  assert.equal(rails.cross([{ points: [new Vector2(500, 50), new Vector2(500, 100)] }]), null);
});
test("a laser scan's height of a bridge counts more than an estimate, and carries the tracks on until the ground is as high", () => {
  const net = [way(1, rail, [[-900, 0, 1], [-100, 0, 2]]), way(2, { ...rail, bridge: "viaduct" }, [[-100, 0, 2], [100, 0, 3]]), way(3, rail, [[100, 0, 3], [900, 0, 4]])];
  // The deck is 20 m up, also for 48 m past the end that the map gives. One spot reads a post beside the track.
  const measured = (x) => (x > -101 && x < 149 ? (Math.abs(x) < 2 ? 27 : 20) : 0), rails = layRails([net, [], [], [], []], { center, reach }, scene(), () => {}, { measured });
  const up = (from, to) => rails.tracks.flatMap((t) => lineOf(t, 1)).filter((p) => p.x >= from && p.x <= to).map((p) => p.y);
  assert.ok(up(-100, 145).every((y) => Math.abs(y - 20.35) < 0.2), `${up(-100, 145)}`);
  assert.ok(up(860, 900).every((y) => y < 1));
});
test("no posts stand under a railway bridge that has a model of its own", () => {
  const net = [way(1, rail, [[-900, 0, 1], [-100, 0, 2]]), way(2, { ...rail, bridge: "yes" }, [[-100, 0, 2], [100, 0, 3]]), way(3, rail, [[100, 0, 3], [900, 0, 4]])], kinds = (models) => new Set(layRails([net, [], [], [], []], { center, reach }, scene(), () => {}, { models }).tracks.map((t) => t[0]));
  assert.ok(kinds([]).has(2)); assert.ok(!kinds([{ road: { along: [[0, -100 / M, 9], [0, 100 / M, 9]] } }]).has(2));
});
