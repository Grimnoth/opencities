import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { project } from "../src/builder/geo.mjs";
import { refreshRoads } from "../src/builder/refresh.mjs";
import { addRoadFacts, factsIn, roadFactsFrom } from "../src/builder/road-facts.mjs";
import { checkCobbles, checkMappedSidewalks, checkRoadFacts } from "../src/check.mjs";
import { fingerprint, roadFactsOf } from "../src/engine/road-facts.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";

const center = [51.5, -0.12], p = project(center);
let id = 0;
/** A street of the map through points in half meters, as OpenStreetMap gives it. */
const way = (tags, ...line) => ({ type: "way", id: ++id, tags: { highway: "primary", ...tags }, geometry: line.map((q) => p.from(q)) });
/** What the file says about the streets of a small map. */
const told = (ways, roads, decks) => {
  const scene = { roads, ...(decks && { decks }) }, file = roadFactsFrom(ways, scene, { id: "gb/test", center }), facts = roadFactsOf(JSON.parse(JSON.stringify(file)), scene);
  return { file, scene, facts, road: (i) => facts.road(i), deck: (i) => facts.deck(i) };
};

const SWAP = { forward: "backward", backward: "forward", left: "right", right: "left" }, BACK = { yes: "-1", true: "-1", 1: "-1", "-1": "yes" };
/** The tags of the same street, drawn from its other end. */
const otherWay = (tags) => Object.fromEntries(Object.entries(tags).map(([k, v]) => [k.replace(/\b(forward|backward|left|right)\b/g, (side) => SWAP[side]), /(^|:)oneway(:(?!lanes|conditional)|$)/.test(k) ? BACK[v] ?? v : /^sidewalk$/.test(k) ? SWAP[v] ?? v : v]));
/** What the file then says about it. */
const turnedFacts = ({ way, lanes, sidewalk, bikeLane, ...rest }) => ({ ...rest, ...(way !== undefined && { way: typeof way === "number" ? 0 - way : way }), ...(lanes !== undefined && { lanes: Array.isArray(lanes) ? [lanes[1], lanes[0], ...lanes.slice(2)] : lanes }), ...(sidewalk && { sidewalk: [...sidewalk].reverse() }), ...(bikeLane && { bikeLane: [...bikeLane].reverse() }) });

test("what the map's tags say about one street, and nothing more", () => {
  // The same street drawn from its other end must say the same, so each line below is tried both ways. The map's own rules for motorways and roundabouts have no other way.
  const says = (tags, expected) => { for (const [t, x] of [[tags, expected], ...(tags.highway || tags.junction ? [] : [[otherWay(tags), turnedFacts(expected)]])]) assert.deepEqual(factsIn({ highway: "primary", ...t }), x, JSON.stringify(t)); };
  says({}, {});
  says({ name: "  Strand " }, { name: "Strand" });
  // Which way traffic goes.
  for (const v of ["yes", "1", "true"]) says({ oneway: v }, { way: 1 });
  says({ oneway: "-1" }, { way: -1 });
  says({ oneway: "no" }, { way: 0 });
  says({ junction: "roundabout" }, { way: 1 });
  says({ highway: "motorway" }, { way: 1 });
  says({ highway: "motorway", oneway: "no" }, { way: 0 });
  says({ junction: "circular" }, {});
  // It is about cars, so what buses and bikes may do doesn't change it, and what only cars may not do does.
  says({ oneway: "yes", "oneway:bus": "no", "oneway:bicycle": "no" }, { way: 1 });
  says({ oneway: "no", "oneway:motor_vehicle": "yes" }, { way: 1 });
  says({ "vehicle:backward": "no" }, { way: 1 });
  says({ "motor_vehicle:forward": "no", oneway: "no" }, { way: -1 });
  says({ "vehicle:backward": "destination" }, {});
  says({ oneway: "yes", "vehicle:forward": "no" }, {});
  says({ oneway: "reverse", "vehicle:backward": "no" }, {});
  // Traffic has a direction where only buses may drive, too.
  says({ oneway: "yes", motor_vehicle: "no", bus: "yes" }, { way: 1 });
  // Not the same as a street the map says nothing about.
  says({ oneway: "reversible" }, { way: "varies" });
  says({ oneway: "yes", "oneway:conditional": "no @ (19:00-07:00)" }, { way: "varies" });
  says({ "vehicle:backward:conditional": "no @ (Mo-Fr 07:00-19:00)" }, { way: "varies" });
  for (const when of ["no @ delivery", "yes @ (2023 Sep-2023 Dec)"]) says({ oneway: "yes", "oneway:motor_vehicle:conditional": when }, {});
  says({ lanes: "3", oneway: "yes", "oneway:lanes:conditional": "-1 @ (Mo-Fr 06:00-10:00)|yes|yes" }, { way: "varies", lanes: 3 });
  // Lanes, each way only where that is certain.
  says({ lanes: "4" }, { lanes: 4 });
  says({ lanes: "3", oneway: "yes" }, { way: 1, lanes: [3, 0] });
  says({ lanes: "3", oneway: "-1" }, { way: -1, lanes: [0, 3] });
  says({ lanes: "3", "lanes:forward": "2", "lanes:backward": "1" }, { lanes: [2, 1] });
  says({ "lanes:forward": "2", "lanes:backward": "1" }, { lanes: [2, 1] });
  says({ lanes: "3", "lanes:forward": "2" }, { lanes: [2, 1] });
  says({ lanes: "5", "lanes:forward": "2", "lanes:backward": "2", "lanes:both_ways": "1" }, { lanes: [2, 2, 1] });
  says({ lanes: "3", oneway: "yes", "lanes:backward": "1" }, { way: 1, lanes: [2, 1] });
  says({ lanes: "4", "lanes:forward": "2", "lanes:backward": "1" }, { lanes: 4 });
  says({ lanes: "3", "lanes:forward": "1", "lanes:backward": "1" }, { lanes: 3 });
  for (const forward of ["2", "4"]) says({ lanes: "3", oneway: "yes", "lanes:forward": forward }, { way: 1, lanes: 3 });
  says({ lanes: "3", oneway: "yes", "lanes:forward": "3" }, { way: 1, lanes: [3, 0] });
  says({ lanes: "1", "lanes:forward": "1" }, { lanes: 1 });
  // Where buses come the other way, a one-way street doesn't have all its lanes in one direction.
  for (const bus of [{ "oneway:psv": "no" }, { "oneway:bus": "-1" }, { "busway:left": "opposite_lane" }, { "busway:right:oneway": "-1" }, { "busway:left:oneway": "no" }, { "lanes:bus:backward": "1" }, { "bus:backward": "designated" }, { "turn:lanes:backward": "through" }, { "maxspeed:hgv:backward": "20" }]) says({ lanes: "3", oneway: "yes", ...bus }, { way: 1, lanes: 3 });
  for (const bus of [{ "oneway:bus": "yes" }, { "oneway:psv": "no" }, { "psv:forward": "yes" }]) says({ lanes: "3", oneway: "-1", ...bus }, { way: -1, lanes: 3 });
  for (const same of [{ "oneway:bus": "yes" }, { "busway:right": "lane" }, { "lanes:bus:backward": "0" }, { "vehicle:backward": "no" }, { "bicycle:backward": "yes" }, { "traffic_sign:backward": "DE:267" }]) says({ lanes: "3", oneway: "yes", ...same }, { way: 1, lanes: [3, 0] });
  // The same when only cars have to go one way.
  for (const cars of [{ "oneway:motorcar": "yes" }, { "oneway:motor_vehicle": "yes" }, { "motor_vehicle:backward": "no" }]) says({ lanes: "2", oneway: "no", ...cars }, { way: 1, lanes: 2 });
  says({ lanes: "4", "lanes:forward": "3", oneway: "yes", "oneway:psv": "no" }, { way: 1, lanes: [3, 1] });
  says({ lanes: "2", oneway: "yes", "oneway:bicycle": "no" }, { way: 1, lanes: [2, 0] });
  for (const more of [{}, { "lanes:forward": "1", "lanes:backward": "1" }]) says({ lanes: "2;3", ...more }, {});
  says({ lanes: "3", "lanes:forward": "2", "lanes:backward": "1;2" }, {});
  // A number that changes, or that someone explains in a way we don't know, isn't certain.
  for (const k of ["lanes:conditional", "lanes:forward:conditional", "lanes:backward:conditional", "lanes:peak"]) for (const more of [{}, { "lanes:forward": "1", "lanes:backward": "1" }]) says({ lanes: "2", ...more, [k]: "3 @ (07:00-09:00)" }, {});
  says({ lanes: "3", "lanes:forward": "2", "lanes:backward": "1", "oneway:lanes:conditional": "yes|-1 @ (06:00-10:00)|-1" }, { way: "varies", lanes: 3 });
  for (const k of ["lanes:bus", "lanes:psv:forward", "lanes:bus:conditional", "turn:lanes", "note:lanes"]) says({ lanes: "3", [k]: "1" }, { lanes: 3 });
  says({ lanes: "0" }, {});
  // Speed limits, in the unit on the sign.
  says({ maxspeed: "20 mph" }, { mph: 20 });
  says({ maxspeed: "50" }, { kmh: 50 });
  says({ maxspeed: "10 km/h" }, { kmh: 10 });
  // One number isn't the limit where it changes by the hour or by direction.
  for (const k of ["maxspeed:conditional", "maxspeed:variable", "maxspeed:forward", "maxspeed:backward:conditional", "maxspeed:lanes", "maxspeed:lanes:forward", "maxspeed:motor_vehicle", "maxspeed:something"]) says({ maxspeed: "25 mph", [k]: "15 mph" }, {});
  for (const k of ["maxspeed:type", "maxspeed:source", "maxspeed:advisory", "maxspeed:advisory:backward", "maxspeed:enforcement", "maxspeed:hgv", "maxspeed:bicycle", "source:maxspeed"]) says({ maxspeed: "25 mph", [k]: "15 mph" }, { mph: 25 });
  for (const maxspeed of ["none", "walk", "signals", "FR:urban", "30;50", "0", "300"]) says({ maxspeed }, {});
  // What is at each side, as [left, right].
  says({ sidewalk: "both" }, { sidewalk: [1, 1] });
  says({ sidewalk: "left" }, { sidewalk: [1, 0] });
  says({ sidewalk: "no" }, { sidewalk: [0, 0] });
  says({ "sidewalk:both": "separate" }, { sidewalk: [1, 1] });
  says({ "sidewalk:left": "no" }, { sidewalk: [0, null] });
  says({ "cycleway:right": "lane", "cycleway:left": "no" }, { bikeLane: [0, 1] });
  says({ "cycleway:both": "shared_lane" }, { bikeLane: [0, 0] });
  says({ "cycleway:right": "track" }, { bikeLane: [null, 1] });
  // Without a side, the map doesn't say which one.
  for (const v of ["yes", "separate"]) says({ sidewalk: v }, {});
  // Two tags that disagree, or one that changes with the time of day, say nothing.
  says({ sidewalk: "both", "sidewalk:left": "no" }, { sidewalk: [null, 1] });
  says({ cycleway: "no", "cycleway:both": "lane" }, {});
  says({ "cycleway:both": "lane", "cycleway:left:conditional": "no @ (07:00-19:00)" }, {});
  for (const v of ["lane", "track", "separate", "opposite_lane"]) says({ cycleway: v }, {});
  says({ cycleway: "no" }, { bikeLane: [0, 0] });
});

test("a street counts as cobbled only when the map says so for all of it", () => {
  const says = (surface, more = {}) => factsIn({ highway: "residential", surface, ...more }).surface;
  for (const v of ["sett", "cobblestone", "unhewn_cobblestone", "cobblestone:flattened"]) assert.equal(says(v), "setts", v);
  for (const v of [undefined, "asphalt", "paving_stones", "bricks", "sett;asphalt"]) assert.equal(says(v), undefined, v);
  assert.equal(says("sett", { "surface:lanes": "sett|asphalt" }), undefined);
  assert.equal(says("sett", { "surface:note": "relaid in 2019" }), "setts");
  const { road, file, scene } = told([way({ name: "Gansevoort Street", surface: "sett" }, [0, 0], [200, 0]), way({ name: "Gansevoort Street", surface: "asphalt" }, [200, 0], [400, 0])], [[13, 0, 0, 200, 0], [13, 200, 0, 0, 0], [13, 200, 0, 400, 0], [13, 0, 0, 400, 0]]);
  assert.deepEqual([0, 1, 2, 3].map((i) => road(i).surface), ["setts", "setts", undefined, undefined]);
  assert.deepEqual(checkRoadFacts(file, scene), []);
  assert.match(checkRoadFacts({ ...file, kinds: file.kinds.map((k) => (k.surface ? { surface: "mud" } : k)) }, scene).join(), /surface/);
});

test("the look of a city's cobbles is a size and two colors at most", () => {
  for (const good of [{}, { size: [0.2, 0.1] }, { colors: ["#666667", "#9e9991"] }]) assert.deepEqual(checkCobbles(good), []);
  for (const bad of [null, true, [], { size: 0.2 }, { size: [0.2, 0] }, { size: [2, 0.1] }, { colors: ["gray", "#9e9991"] }, { colors: ["#666667"] }, { texture: "cobbles.webp" }]) assert.equal(checkCobbles(bad).length, 1, JSON.stringify(bad));
});

test("a street drawn against the map's direction gets its facts turned around", () => {
  const { road } = told([way({ oneway: "yes", lanes: "2", maxspeed: "20 mph", name: "Fleet Street", "sidewalk:left": "yes", "sidewalk:right": "no" }, [0, 0], [400, 0])], [[13, 0, 0, 400, 0], [13, 400, 0, 0, 0]]);
  assert.deepEqual(road(0), { name: "Fleet Street", way: 1, lanes: 2, along: 2, against: 0, speed: { limit: 20, unit: "mph" }, sidewalk: { left: true, right: false }, drives: "left" });
  assert.deepEqual(road(1), { name: "Fleet Street", way: -1, lanes: 2, along: 0, against: 2, speed: { limit: 20, unit: "mph" }, sidewalk: { left: false, right: true }, drives: "left" });
});

test("lanes in the middle that both ways share are counted apart", () => {
  const { road } = told([way({ lanes: "5", "lanes:forward": "3", "lanes:backward": "1", "lanes:both_ways": "1" }, [0, 0], [400, 0])], [[13, 400, 0, 0, 0]]);
  assert.deepEqual(road(0), { lanes: 5, along: 1, against: 3, shared: 1, drives: "left" });
});

test("a street on two of the map's keeps only what both say", () => {
  const { road } = told([way({ name: "Kingsway", maxspeed: "20 mph", oneway: "yes" }, [0, 0], [200, 0]), way({ name: "Kingsway", maxspeed: "30 mph", oneway: "yes" }, [200, 0], [400, 0])], [[13, 0, 0, 400, 0]]);
  assert.deepEqual(road(0), { name: "Kingsway", way: 1, drives: "left" });
});

test("a short stretch in the middle with another limit counts too", () => {
  const { road } = told([way({ name: "Kingsway", maxspeed: "30 mph" }, [0, 0], [36, 0]), way({ name: "Kingsway", maxspeed: "20 mph" }, [36, 0], [44, 0]), way({ name: "Kingsway", maxspeed: "30 mph" }, [44, 0], [80, 0])], [[13, 0, 0, 80, 0]]);
  assert.deepEqual(road(0), { name: "Kingsway", drives: "left" });
});

test("an end of a street that belongs to another one is never told by the longer part", () => {
  // Also an end of 1.5 m, and also with the line drawn from there.
  for (const end of [64, 77]) for (const line of [[0, 0, 80, 0], [80, 0, 0, 0]])
    assert.deepEqual(told([way({ name: "Kingsway", maxspeed: "30 mph" }, [0, 0], [end, 0]), way({ name: "Aldwych", maxspeed: "20 mph" }, [end, 0], [400, 0])], [[13, ...line]]).road(0), { drives: "left" });
});

test("a slip road that leaves a street doesn't take its name away", () => {
  const { road } = told([way({ name: "Kingsway" }, [0, 0], [300, 0]), way({ name: "Slip Road" }, [0, 0], [100, 10], [200, 60])], [[13, 0, 0, 300, 0]]);
  assert.equal(road(0).name, "Kingsway");
});

test("a street is never told by its neighbors", () => {
  const ways = [way({ name: "Side Street" }, [0, 0], [0, 300]), way({ name: "Other Side", oneway: "yes" }, [0, 16], [400, 16]), way({ name: "Below", tunnel: "yes" }, [0, 0], [400, 0])];
  assert.deepEqual(told(ways, [[13, 0, 0, 400, 0]]).road(0), { drives: "left" }, "not by one that crosses, runs beside it or passes underneath");
});

test("bridges have facts too, and their cables have none", () => {
  const { deck, facts } = told([way({ name: "Tower Bridge", bridge: "yes", maxspeed: "20 mph" }, [0, 0], [400, 0])], [], [[12, 0, 0, 10, 200, 0, 20, 400, 0, 10], [1, 0, 0, 80, 400, 0, 80]]);
  assert.equal(deck(0).name, "Tower Bridge");
  assert.deepEqual(deck(1), { drives: "left" });
  assert.equal(facts.deck(2), undefined);
});

test("one street where people keep to the other side says so", () => {
  const { road, file } = told([way({ name: "Savoy Court", driving_side: "right" }, [0, 0], [100, 0]), way({ name: "Strand", driving_side: "left" }, [0, 50], [100, 50])], [[6, 0, 0, 100, 0], [13, 0, 50, 100, 50]]);
  assert.equal(road(0).drives, "right");
  assert.equal(road(1).drives, "left");
  assert.equal(JSON.stringify(file).match(/"left"/g).length, 1, "the usual side is said once");
});

test("a bare number isn't taken for miles or kilometers where signs show miles", () => {
  const line = (y, tags) => [way(tags, [0, y], [100, y]), [6, 0, y, 100, y]], rows = [line(0, { maxspeed: "20 mph" }), line(50, { maxspeed: "25" })];
  const { road } = told(rows.map(([w]) => w), rows.map(([, r]) => r));
  assert.deepEqual(road(0).speed, { limit: 20, unit: "mph" });
  assert.equal(road(1).speed, undefined);
  // One slip of the pen doesn't take the limits from a city whose signs show kilometers.
  const metric = [line(0, { maxspeed: "20 mph" }), line(50, { maxspeed: "30" }), line(100, { maxspeed: "50" })], paris = told(metric.map(([w]) => w), metric.map(([, r]) => r));
  assert.deepEqual(paris.road(1).speed, { limit: 30, unit: "km/h" });
});

test("facts made for other streets are never used", () => {
  const ring = [[0, 0], [60, 60], [120, 0], [60, -60], [0, 0]], roads = [[13, 0, 0, 400, 0], [9, ...ring.flat()]], decks = [[12, 0, 0, 10, 200, 0, 20, 400, 0, 10]], scene = { roads, decks };
  const file = roadFactsFrom([way({ name: "Strand" }, [0, 0], [400, 0])], scene, { id: "gb/test", center }), use = (change) => roadFactsOf(file, { ...scene, ...change });
  assert.ok(use({}));
  assert.equal(use({ roads: [roads[1], roads[0]] }), null, "in another order");
  assert.equal(use({ roads: [[13, 400, 0, 0, 0], roads[1]] }), null, "drawn the other way");
  assert.equal(use({ roads: [roads[0], [9, ...ring.toReversed().flat()]] }), null, "a circle drawn the other way");
  assert.equal(use({ roads: roads.slice(1) }), null);
  assert.notEqual(fingerprint({ roads: [[6, 0, 0, 40, 0], [6, 40, 13, 60, 10, 100, 10]] }), fingerprint({ roads: [[6, 0, 0, 40, 0, 6, 40], [13, 60, 10, 100, 10]] }), "the same numbers, divided another way");
  assert.equal(use({ decks: [] }), null);
  assert.equal(use({ decks: [[12, 400, 0, 10, 200, 0, 20, 0, 0, 10]] }), null, "a bridge drawn the other way");
  // A scan changes heights, and the site evens out the middle of a bridge that two maps share.
  assert.ok(use({ decks: [[12, 0, 0, 14, 150, 0, 21, 250, 0, 21, 400, 0, 12]] }));
  for (const nothing of [null, undefined, {}, { fits: fingerprint(scene) }]) assert.equal(roadFactsOf(nothing, scene), null);
});

test("the walker can ask about the street under someone's feet", () => {
  const { facts } = told([way({ name: "Strand" }, [0, 0], [400, 0]), way({ name: "Aldwych" }, [0, 80], [400, 80])], [[13, 0, 0, 400, 0], [9, 0, 80, 400, 80]]);
  // The city's own list of streets is joined and in another order, so the facts bring the lines they belong to.
  const [piece] = roadsOf(facts.roads).near(100, -40, 2);
  assert.equal(facts.road(piece.road).name, "Aldwych");
});

const around = async (scene, work, more) => {
  const folder = mkdtempSync(join(tmpdir(), "road-facts-")), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
  writeFileSync(join(folder, "place.json"), JSON.stringify({ id: "gb/test", kind: "city", center, reach: 1000, ...more }));
  writeFileSync(join(folder, "scene.json"), JSON.stringify({ reach: 1000, inland: true, buildings: [], water: [], land: [], islands: [], ...scene }));
  try { await work(folder, read); } finally { rmSync(folder, { recursive: true }); }
};

test("reading the facts leaves the map alone, and reading the roads again keeps both in step", () => around({ roads: [[13, 0, 0, 400, 0]] }, async (folder, read) => {
  const strand = way({ name: "Strand", oneway: "yes" }, [0, 0], [400, 0]), before = readFileSync(join(folder, "scene.json"), "utf8");
  await addRoadFacts(folder, () => {}, { read: async () => [strand] });
  assert.equal(readFileSync(join(folder, "scene.json"), "utf8"), before);
  assert.equal(roadFactsOf(read("road-facts.json"), read("scene.json")).road(0).name, "Strand");
  await refreshRoads(folder, () => {}, async () => [way({ name: "Aldwych" }, [0, 80], [400, 80]), strand]);
  const facts = roadFactsOf(read("road-facts.json"), read("scene.json"));
  assert.deepEqual([facts.road(0).name, facts.road(1).name, facts.road(1).way], ["Aldwych", "Strand", 1]);
}));

test("each name and each set of facts is in the file once, the most used first", () => {
  const line = (y, tags, back) => [way(tags, ...(back ? [[400, y], [0, y]] : [[0, y], [400, y]])), [6, 0, y, 400, y]], both = { sidewalk: "both", oneway: "no", name: "Fleet Street" };
  const rows = [line(0, { name: "Strand", lanes: "2" }), line(50, both), line(100, both, true), line(150, {})], { file } = told(rows.map(([w]) => w), rows.map(([, r]) => r));
  assert.deepEqual(file.names, ["", "Fleet Street", "Strand"]);
  assert.deepEqual(file.kinds, [{}, { way: 0, sidewalk: [1, 1] }, { lanes: 2 }], "also when it is drawn the other way");
  assert.deepEqual(file.roads, { name: [2, 1, 1, 0], kind: [2, 1, 1, 0] });
});

const strand = way({ name: "Strand", highway: "primary" }, [0, 0], [400, 0]), works = way({ highway: "service", maxspeed: "10 mph" }, [400, 0], [400, 300]);
/** Answers as the free service does, and remembers what it was asked. */
const service = (asked) => async (query, filter) => { asked.push(filter); return filter.includes("service") ? [works] : [strand]; };

test("a place that asks for access roads gets their facts too, and no other place asks for them", async () => {
  await around({}, async (folder, read) => {
    const asked = [];
    await refreshRoads(folder, () => {}, service(asked));
    const facts = roadFactsOf(read("road-facts.json"), read("scene.json"));
    assert.deepEqual(facts.roads.map((_, i) => [facts.road(i).name, facts.road(i).speed?.limit]), [["Strand", undefined], [undefined, 10]]);
    const written = read("road-facts.json");
    await addRoadFacts(folder, () => {}, { read: service(asked) });
    assert.deepEqual(read("road-facts.json"), written, "both commands read the same roads");
    assert.deepEqual(asked.slice(0, 2), asked.slice(2), "and ask for them in the same words, so nothing is downloaded twice");
  }, { access: true });
  await around({}, async (folder, read) => {
    const asked = [];
    await refreshRoads(folder, () => {}, service(asked));
    assert.equal(read("scene.json").roads.length, 1);
    assert.equal(asked.length, 1);
    assert.doesNotMatch(String(asked[0]), /access|="service"/, "a kind of our own is never asked for");
  });
});

test("a new place uses the roads it has just read, and nothing else on the map becomes a street", () => around({ roads: [[13, 0, 0, 400, 0], [5, 400, 0, 400, 300], [5, 0, 100, 400, 100]] }, async (folder, read) => {
  const access = { ...works, tags: { ...works.tags, highway: "access" } }, lawn = way({ name: "Temple Gardens", highway: undefined, leisure: "park" }, [0, 100], [400, 100]);
  await addRoadFacts(folder, () => {}, { ways: [strand, access, lawn] });
  const facts = roadFactsOf(read("road-facts.json"), read("scene.json"));
  assert.deepEqual([0, 1, 2].map((i) => [facts.road(i).name, facts.road(i).speed?.limit]), [["Strand", undefined], [undefined, 10], [undefined, undefined]]);
}, { access: true }));

test("roads that were read again are kept when their facts can't be saved", () => around({ roads: [] }, async (folder, read) => {
  mkdirSync(join(folder, "road-facts.json"));
  const said = [];
  await refreshRoads(folder, (m) => said.push(m), async () => [way({ name: "Strand" }, [0, 0], [400, 0])]);
  assert.equal(read("scene.json").roads.length, 1);
  assert.match(said.at(-1), /npm run road-facts/);
}));

test("mapped sidewalks take an optional list of distinct quay names", () => {
  assert.deepEqual(checkMappedSidewalks({}), []);
  assert.deepEqual(checkMappedSidewalks({ quays: ["Quai de l’Île", "River Road"] }), []);
  for (const options of [null, false, 1, "yes", []]) assert.match(checkMappedSidewalks(options).join(), /object/);
  for (const quays of [null, true, "Quay", {}, [], [""], ["  "], [" Quay"], ["Quay "], ["Quay", 1], ["Quay", "Quay"], ["x".repeat(301)]]) {
    assert.match(checkMappedSidewalks({ quays }).join(), /mappedSidewalks.quays/, JSON.stringify(quays));
  }
  assert.match(checkMappedSidewalks({ quays: ["Quay"], width: 7 }).join(), /width/);
});

test("the check names what is wrong with a file", () => {
  const { file, scene } = told([way({ name: "Strand", oneway: "yes", lanes: "2", maxspeed: "20 mph", sidewalk: "both" }, [0, 0], [400, 0])], [[13, 0, 0, 400, 0]]), said = (change, on = scene) => checkRoadFacts({ ...file, ...change }, on).join();
  assert.equal(said({}), "");
  assert.match(said({}, { roads: [...scene.roads, [6, 0, 0, 0, 90]] }), /road-facts/, "it says which command puts it right");
  assert.match(said({ source: "Somebody" }), /road-facts/);
  assert.match(said({ license: "Public domain" }), /road-facts/);
  assert.match(said({ roads: { name: [9], kind: [1] } }), /list/);
  assert.match(said({ roads: { name: [1, 1], kind: [1, 1] } }), /each road/);
  assert.match(said({ kinds: [{}, { surface: "asphalt" }] }), /surface/);
  for (const kind of [{ way: 2 }, { way: "sometimes" }, { lanes: 0 }, { lanes: [1] }, { mph: "20" }, { mph: 20, kmh: 30 }, { sidewalk: [1, 2] }, { drives: "middle" }]) assert.match(said({ kinds: [{}, kind] }), /isn't a|can't be/, JSON.stringify(kind));
  assert.match(said({ names: ["", 7] }), /name/);
});
