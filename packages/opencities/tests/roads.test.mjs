import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { refreshRoads } from "../src/builder/refresh.mjs";
import { simplify } from "../src/builder/geo.mjs";
import { layOut, levels, railsIn, settle, underCover } from "../src/builder/roads.mjs";
import { clipLine } from "../src/builder/shapes.mjs";

// Points are written in meters, and two roads join where they share one.
const way = (highway, points, tags = {}) => ({ type: "way", tags: { highway, ...tags }, nodes: points.map(String), geometry: points.map(([x, y]) => ({ x, y })) });
const bridge = (highway, points, layer = 1, tags = {}) => way(highway, points, { bridge: "yes", layer: String(layer), ...tags });
const solve = (ways, more = {}) => levels(ways, { to: ({ x, y }) => [x, y], ...more });
const scene = (r) => ({ reach: 2000, buildings: [], stadiums: [], green: [], water: [], islands: [], land: [], piers: [], inland: true, ...layOut(r, { wet: () => false, h: 4200, clip: clipLine, simplify }) });
const heightNear = ({ V, h }, x, y) => { let best = 0; V.forEach((v, i) => { if (Math.hypot(v.x - x, v.y - y) < 8) best = Math.max(best, h[i]); }); return best; };
/** Heights from a scan that can also see a gap, or the road above. */
const unsure = (seen) => Object.assign((...at) => seen(...at), { doubt: true });
const slopes = ({ V, h, lines }) => lines.flatMap((l) => l.path.slice(1).map((v, i) => { const a = l.path[i], d = Math.hypot(V[a].x - V[v].x, V[a].y - V[v].y); return d > 2 ? Math.abs(h[a] - h[v]) / d : 0; }));
const overpass = [way("primary", [[-900, 0], [-20, 0]]), bridge("primary", [[-20, 0], [20, 0]]), way("primary", [[20, 0], [900, 0]]), way("motorway", [[0, -900], [0, 900]])];

test("a short overpass clears the road beneath, and its approaches rise to meet it", () => {
  const r = solve(overpass);
  assert.deepEqual(r.counts, { crossings: 1, cleared: 1, gaveUp: 0 });
  assert.ok(heightNear(r, 0, 0) >= 6.5);
  assert.ok(heightNear(r, 60, 0) > 2, "the approach is up as well");
  assert.equal(heightNear(r, 800, 0), 0);
  assert.equal(heightNear(r, 0, 400), 0, "the freeway stays down");
  assert.ok(Math.max(...slopes(r)) < 0.07);
});

test("a scan's height of a covered bridge is that of the roads beside it, not of its roof", () => {
  const path = bridge("cycleway", [[0, 0], [200, 0]], 1, { covered: "yes" }), to = ({ x, y }) => [x, y], scan = (sides) => (x, y) => (Math.abs(y) < 3 ? 20 : sides);
  assert.equal(underCover([path], to, scan(13))(100, 0), 13);
  assert.equal(underCover([path], to, scan(13))(100, 9), 13, "the roads beside it stay as the scan saw them");
  assert.equal(underCover([path], to, scan(0))(100, 0), null, "with only water beside it, its height is unknown");
  assert.equal(underCover([bridge("cycleway", [[0, 0], [200, 0]])], to, scan(13))(100, 0), 20);
});

test("four levels stack up in the map's order", () => {
  const spoke = (a, layer) => { const at = (d) => [Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d)]; return layer ? [way("motorway", [at(-1500), at(-120)]), bridge("motorway", [at(-120), at(120)], layer), way("motorway", [at(120), at(1500)])] : [way("motorway", [at(-1500), at(1500)])]; };
  const r = solve([0, 1, 2, 3].flatMap((l) => spoke((l * Math.PI) / 4 + 0.01, l)));
  assert.equal(r.counts.cleared, r.counts.crossings);
  assert.ok(Math.max(...r.h) > 19 && Math.max(...r.h) < 30, `${Math.max(...r.h)}`);
});

test("an exit is level with its freeway where they part", () => {
  const r = solve([way("motorway", [[-900, 0], [-300, 0]]), bridge("motorway", [[-300, 0], [100, 0], [300, 0]], 1, { lanes: "3" }), way("motorway", [[300, 0], [900, 0]]), bridge("motorway_link", [[100, 0], [160, -6], [300, -40]], 1, { lanes: "1" }), way("motorway_link", [[300, -40], [700, -200]]), way("primary", [[0, -500], [0, 500]])]);
  assert.ok(Math.abs(heightNear(r, 130, 0) - heightNear(r, 130, -3)) < 0.5);
  assert.ok(heightNear(r, 700, -200) < 0.1);
});

test("roads that can't all be right still get an answer", () => {
  // Each of three roads passes over the next, in a circle.
  const p = [[0, 0], [100, 0], [50, 80]], ring = [0, 1, 2].flatMap((i) => { const a = p[i], b = p[(i + 1) % 3], at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return [bridge("primary", [at(-0.3), at(0.4)], 1), way("primary", [at(0.4), at(1.3)])]; });
  // A road whose two levels are joined by one far too short to climb.
  const knot = [bridge("secondary", [[500, 0], [530, 0]]), way("secondary", [[530, 0], [530, 10], [515, 10], [515, -10]])];
  // A bridge that ends in the air, roads with no length, and a road that goes off the map.
  const odd = [bridge("primary", [[900, 0], [1000, 0]], 5), way("primary", [[950, -50], [950, 50]]), way("primary", [[1200, 0], [1200, 0]]), { ...way("primary", [[1300, 0], [1310, 0]]), geometry: [{ x: 1300, y: 0 }, null] }, bridge("primary", [[1400, 0], [1500, 0]], 99), bridge("primary", [[1450, -50], [1450, 50]], "x")];
  const r = solve([...ring, ...knot, ...odd]);
  assert.ok(r.h.every((v) => Number.isFinite(v) && v >= 0 && v < 40), `${Math.max(...r.h)}`);
});

test("random tangles of roads always settle, on slopes no car would refuse", () => {
  let seed = 11;
  const rand = (n) => ((seed = (seed * 16807) % 2147483647) / 2147483647) * n;
  for (let turn = 0; turn < 12; turn++) {
    const spots = Array.from({ length: 14 }, () => [Math.round(rand(900) - 450), Math.round(rand(900) - 450)]), kinds = ["motorway", "motorway_link", "primary", "secondary", "residential"];
    const ways = Array.from({ length: 16 }, () => { const points = Array.from({ length: 2 + Math.floor(rand(3)) }, () => spots[Math.floor(rand(14))]), kind = kinds[Math.floor(rand(5))]; return rand(1) < 0.4 ? bridge(kind, points, 1 + Math.floor(rand(4))) : way(kind, points); });
    const r = solve(ways, { ground: ([x, y]) => 8 + 8 * Math.sin(x / 150) * Math.cos(y / 170) });
    assert.ok(r.h.every((v, i) => Number.isFinite(v) && v >= r.V[i].g - 1e-6 && v < r.V[i].g + 60), `turn ${turn}`);
  }
});

test("a long bridge is high over wide water, and as high as somebody wrote down", () => {
  const line = [bridge("motorway", [[-1500, 0], [1500, 0]])], wet = ([x]) => Math.abs(x) < 300;
  assert.ok(Math.abs(heightNear(solve(line, { wet }), 0, 0) - 34) < 1);
  assert.ok(Math.abs(heightNear(solve(line, { wet, known: [{ height: 45, near: () => true }] }), 0, 0) - 45) < 1);
});

test("a scan that is lower than a typical bridge wins", () => {
  const line = [bridge("motorway", [[-600, 0], [600, 0]])], wet = ([x]) => Math.abs(x) < 300;
  assert.ok(heightNear(solve(line, { wet }), 0, 0) > 20);
  assert.ok(Math.abs(heightNear(solve(line, { wet, seen: () => 9 }), 0, 0) - 9) < 0.1);
});

test("where a scan sees only the upper of two bridges, the upper one stays and the lower one passes beneath", () => {
  const ways = [bridge("motorway", [[-400, 0], [400, 0]], 2), bridge("primary", [[0, -400], [0, 400]], 1)];
  const r = solve(ways, { seen: (x, y) => (Math.abs(y) < 10 ? 16 : 8) }), at = (n) => r.lines[n].path.map((v) => [Math.hypot(r.V[v].x, r.V[v].y), r.h[v]]).sort((a, b) => a[0] - b[0])[0][1];
  assert.ok(Math.abs(at(0) - 16) < 0.1, `${at(0)}`);
  assert.ok(Math.abs(at(1) - 8) < 0.5, `${at(1)}`);
});

test("a scan that saw a gap, the road above or only the end of a bridge doesn't make a road steep", () => {
  const steepest = (r) => Math.max(...r.lines.flatMap((l) => l.path.slice(1).map((v, i) => { const u = l.path[i]; return Math.abs(r.h[v] - r.h[u]) / Math.hypot(r.V[v].x - r.V[u].x, r.V[v].y - r.V[u].y); })));
  const line = [way("primary", [[-400, 0], [-200, 0]]), bridge("primary", [[-200, 0], [200, 0]]), way("primary", [[200, 0], [400, 0]])], under = way("primary", [[0, -200], [0, 200]]);
  const faults = { gap: (x) => (Math.abs(x - 60) < 7 ? 3 : 10), above: (x) => (Math.abs(x + 60) < 20 ? 18 : 10), end: (x, _, expected) => (Math.abs(x) > 180 ? (expected > 4 ? null : 0) : 10) };
  for (const [name, seen] of Object.entries(faults)) {
    const ways = [...line, under], doubted = solve(ways, { seen: unsure(seen) });
    assert.ok(steepest(solve(ways, { seen })) > 0.3 || name === "end", name);
    assert.ok(steepest(doubted) < 0.16, `${name}: ${steepest(doubted)}`);
    assert.ok(Math.abs(heightNear(doubted, 0, 0) - 10) < 0.5, name);
    // A height that somebody measured by hand, such as the road of a model, always stays.
    if (name === "gap") assert.ok(steepest(solve(ways, { seen: unsure(seen), told: seen })) > 0.3);
  }
});

test("a path through a gatehouse isn't raised to the roof that a scan sees, nor one that crosses nothing to a tree", () => {
  const up = (points, seen, more = {}) => heightNear(solve([bridge("pedestrian", points, 1, { loose: true })], { seen: unsure(() => seen), ...more }), 0, 0), short = [[-6, 0], [6, 0]];
  assert.ok(up(short, 15, { wet: () => true }) < 6, "a roof");
  assert.ok(up(short, 6) < 1, "a tree");
  assert.ok(Math.abs(up(short, 4) - 4) < 0.3, "a footbridge over a railway that isn't drawn");
  assert.ok(Math.abs(up(short, 6, { wet: () => true }) - 6) < 0.3, "a footbridge over a canal");
});

test("a measured footbridge clears the road under it, and people can walk onto it where there is room for stairs", () => {
  const over = (reach, seen, more = {}) => solve([bridge("pedestrian", [[-reach, 0], [0, 0], [reach, 0]], 1, { loose: true }), way("primary", [[1, -200], [1, 200]])], { seen: unsure((x) => (Math.abs(x) <= reach + 1 ? seen : null)), ...more });
  const low = over(40, 2.5), high = over(40, 6), tight = over(10, 5.5);
  assert.ok(heightNear(low, 0, 0) >= 4.6, `${heightNear(low, 0, 0)}`);
  assert.ok(Math.abs(heightNear(high, 0, 0) - 6) < 0.3, "one that is high enough stays");
  for (const x of [-40, 40]) assert.ok(heightNear(high, x, 0) < 0.1, "its ends come down");
  assert.ok(heightNear(tight, 0, 0) >= 4.6);
  // The heights of a model or a survey stay exactly as they are, however low or high above the street.
  for (const given of [{ told: () => 2.5 }, { surveyed: () => 2.5 }]) { const own = over(40, 6, given); for (const x of [-40, 0, 40]) assert.ok(Math.abs(heightNear(own, x, 0) - 2.5) < 0.01, `${x}: ${heightNear(own, x, 0)}`); }
});

test("stairs go on past the end of a footbridge that is too short, but never into a wall or onto a road", () => {
  const up = (x, y, more, built) => { const r = solve([bridge("pedestrian", [[-10, 0], [0, 0], [10, 0]], 1, { loose: true }), way("primary", [[1, -200], [1, 200]]), ...(more ?? [])], { seen: unsure((a) => (Math.abs(a) <= 11 ? 5.5 : a > 14 && x ? 9 : 0)), built }); return r.lines.filter((l) => l.loose).flatMap((l) => l.path.map((v) => [r.V[v].x, r.V[v].y, r.h[v]])).filter(([a]) => (y ? a < 0 : a > 0)); };
  const open = up(false), wall = up(true), street = up(false, true, [way("primary", [[-20, -200], [-20, 200]])]), newer = up(false, false, [], ([a]) => a > 14);
  for (const l of [open, wall, street, newer]) assert.ok(Math.min(...l.map((q) => q[2])) < 0.1, "people get up from the ground");
  assert.ok(Math.max(...open.map((q) => q[0])) > 19, "straight on");
  for (const l of [wall, newer]) assert.ok(Math.max(...l.map((q) => q[0])) < 15, "beside the wall");
  assert.ok(Math.min(...street.map((q) => q[0])) > -20 + 4, "clear of the street");
});

test("a survey sets a viaduct straight across the valley, even where half of it was being replaced or a tree hides it", () => {
  const ways = [way("primary", [[-600, 0], [-100, 0]]), bridge("primary", [[-100, 0], [100, 0]]), way("primary", [[100, 0], [600, 0]])], ground = ([x]) => (Math.abs(x) > 90 ? 30 : 0);
  const seen = Object.assign((x) => (x > 60 ? ground([x]) : Math.abs(x + 30) < 8 ? 48 : 31), { sure: true }), r = solve(ways, { ground, seen });
  for (const x of [-90, -60, -30, 0, 30, 60]) assert.ok(Math.abs(heightNear(r, x, 0) - 31) < 0.3, `${x}: ${heightNear(r, x, 0)}`);
  assert.ok(heightNear(r, 84, 0) > 29, `${heightNear(r, 84, 0)}`);
});

test("measured heights move a bridge, and its ramps follow", () => {
  const decks = [[10, 0, 0, 0, 100, 0, 10], [10, 100, 0, 10, 200, 0, 12, 300, 0, 12], [10, 300, 0, 12, 500, 0, 0]];
  assert.equal(settle(decks, () => 0, (x) => (x >= 100 && x <= 300 ? 9 : null)), 1);
  assert.deepEqual(decks.map((d) => d.filter((_, i) => i && i % 3 === 0)), [[0, 18], [18, 18, 18], [18, 0]]);
});

test("reading roads again keeps the cables of a bridge, and their color", async () => {
  const way = { type: "way", id: 1, tags: { highway: "primary", bridge: "yes", layer: "1" }, nodes: [1, 2], geometry: [{ lat: 0, lon: -0.004 }, { lat: 0, lon: 0.004 }] }, cable = [1, -200, 0, 100, 200, 0, 100];
  for (const colors of [undefined, ["", "#123456"]]) {
    const folder = mkdtempSync(join(tmpdir(), "roads-"));
    writeFileSync(join(folder, "place.json"), JSON.stringify({ kind: "city", center: [0, 0], reach: 1000 }));
    writeFileSync(join(folder, "scene.json"), JSON.stringify({ reach: 1000, inland: true, buildings: [], roads: [], water: [], land: [], islands: [], decks: [[13, -200, 0, 60, 200, 0, 60], cable], deckColors: colors }));
    await refreshRoads(folder, () => {}, async () => [way]);
    const now = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
    rmSync(folder, { recursive: true });
    assert.deepEqual(now.decks.at(-1), cable);
    // With no colors of its own, a place leaves them to the viewer, which knows the Golden Gate is red.
    assert.equal(now.deckColors?.at(-1), colors?.[1]);
    if (colors) assert.equal(now.deckColors.length, now.decks.length);
  }
});
test("reading roads again keeps a named bridge that is closed to cars", async () => {
  const at = (lon) => ({ lat: 0, lon }), bridge = { type: "way", id: 1, tags: { highway: "footway", bridge: "yes", name: "Weeks Footbridge", layer: "1" }, nodes: [1, 2], geometry: [at(-0.001), at(0.001)] }, asked = [];
  const folder = mkdtempSync(join(tmpdir(), "roads-"));
  writeFileSync(join(folder, "place.json"), JSON.stringify({ kind: "city", center: [0, 0], reach: 1000 }));
  writeFileSync(join(folder, "scene.json"), JSON.stringify({ reach: 1000, inland: true, buildings: [], roads: [], water: [], land: [], islands: [], decks: [] }));
  await refreshRoads(folder, () => {}, async (query) => { asked.push(query); return [bridge, { ...bridge, id: 2, tags: { highway: "footway" }, geometry: [at(0.001), at(0.003)] }]; });
  const { decks, roads } = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
  rmSync(folder, { recursive: true });
  assert.match(asked.join(), /footway[^;]*\["bridge"\]\["name"\]/, "the map is asked for these bridges");
  assert.equal(decks.length, 1);
  assert.ok(decks[0].slice(1).every((v, i) => i % 3 || Math.abs(v) <= 223), "the path that leads there isn't drawn");
  assert.ok(roads.length <= 2);
});

test("only long service roads count", async () => {
  const { asAccess } = await import("../src/builder/ways.mjs"), at = (lat, lon) => ({ lat, lon }), line = (g) => g.map((q) => [q.lon * 1e5, q.lat * 1e5]);
  const way = (tags) => ({ tags, geometry: [at(0, 0), at(0, 0.002)] });
  assert.equal(asAccess([way({ highway: "service" })])[0].tags.highway, "access");
  assert.deepEqual(asAccess([{ tags: { highway: "service" }, geometry: [at(0, 0), at(0, 0.0002)] }]), []);
  // A gate and a bridge split one road into short pieces, which stay. A short stub beside it goes, and so does the one behind it.
  const piece = (a, b, tags = {}) => ({ tags: { highway: "service", ...tags }, geometry: [a, b] }), long = piece(at(0, 0.0005), at(0, 0.0025)), gate = piece(at(0, 0.0003), at(0, 0.0005)), bridge = piece(at(0, 0), at(0, 0.0003), { name: "Mill Road" });
  const stub = piece(at(0, 0.0025), at(0.0002, 0.0025)), behind = piece(at(0.0002, 0.0025), at(0.0004, 0.0025));
  assert.deepEqual(asAccess([long, gate, bridge, stub, behind], [{ tags: {}, geometry: [at(-0.001, 0), at(0, 0)] }]).map((w) => w.tags.highway), ["access", "access", "unclassified"]);
});

test("two tracks on one viaduct stay level, clear the street beneath, and are too narrow to drive on", () => {
  const track = (y, layer, bridge = "viaduct") => ({ ...way(undefined, [[-400, y], [400, y]]), tags: { railway: "rail", bridge, layer } });
  const rails = railsIn([track(0, "1"), track(4.3, "2"), track(50, "0", "no"), way("primary", [[0, -900], [0, 900]])]);
  assert.equal(rails.length, 2, "only raised tracks");
  const r = solve([way("primary", [[0, -900], [0, 900]]), ...rails]), { decks, roads } = layOut(r, { wet: () => false, h: 4200, clip: clipLine, simplify });
  assert.ok(heightNear(r, 0, 0) >= 6.5);
  for (const x of [-200, 0, 200]) { const [a, b] = [0, 4.3].map((y) => Math.max(...r.V.map((v, i) => (Math.hypot(v.x - x, v.y - y) < 2 ? r.h[i] : 0)))); assert.ok(Math.abs(a - b) < 0.5, `${a} and ${b}`); }
  assert.ok(decks.length === 2 && decks.every(([w]) => w < 4));
  assert.ok(roads.every(([w]) => w > 0), "tracks on the ground aren't drawn as streets");
});

test("a short bridge between quay walls keeps the height of its model", () => {
  // The street is 9 m above a river 40 m wide. Only its two ends stand on the quays.
  const ground = ([x]) => (Math.abs(x) < 21 ? 0 : 9), wet = ([x]) => Math.abs(x) < 20;
  const r = solve([way("tertiary", [[-300, 0], [-26, 0], [-22, 0]]), bridge("tertiary", [[-22, 0], [0, 0], [22, 0]]), way("tertiary", [[22, 0], [26, 0], [300, 0]])], { ground, wet, known: [{ height: 9, near: () => true }] });
  const high = r.V.map((v, i) => [v.x, r.h[i]]).filter(([x]) => Math.abs(x) < 23).map(([, h]) => h); assert.ok(high.length && Math.min(...high) > 7.5, high.join(" "));
});

test("a street over a railway in a cutting stays level where a scan is asked about every bridge", () => {
  const cutting = ([x]) => (Math.abs(x) < 20 ? 0 : 6), ways = [way("primary", [[-300, 0], [-30, 0]]), bridge("primary", [[-30, 0], [30, 0]]), way("primary", [[30, 0], [300, 0]])];
  const middle = (every) => heightNear(solve(ways, { ground: cutting, seen: Object.assign((x) => (Math.abs(x) < 30 ? 6 : null), { doubt: true, every }) }), 0, 0);
  assert.ok(Math.abs(middle(true) - 6) < 0.3, `${middle(true)}`);
  assert.ok(middle(false) < 5, `${middle(false)}`);
});
