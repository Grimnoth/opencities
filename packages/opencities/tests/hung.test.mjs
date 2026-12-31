import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { roadHeights, roadWidths, shapeBridge } from "../src/builder/bridges.mjs";
import { project } from "../src/builder/geo.mjs";
import { hang, hangBridges, liftRoads } from "../src/builder/hang.mjs";
import { hangFromMap, hungBridges, hungTowers, takeHung } from "../src/builder/hung.mjs";
import { fingerprint } from "../src/engine/road-facts.ts";
import { checkRopes } from "../src/changed.mjs";

// A bridge of 1,000 m from west to east, with towers 500 m apart and its road 40 m up.
const center = [40, -75], p = project(center), at = (x, y = 0) => p.from([x * 2, y * 2]);
const box = (x, y, w, h) => [at(x - w, y - h), at(x + w, y - h), at(x + w, y + h), at(x - w, y + h), at(x - w, y - h)];
const outline = { type: "way", id: 1, tags: { man_made: "bridge", "bridge:structure": "suspension", name: "Example Bridge" }, geometry: box(0, 0, 500, 12) };
const lane = { type: "way", id: 2, tags: { highway: "primary", bridge: "yes", "bridge:structure": "suspension", name: "Main Street" }, geometry: [at(-500, 5), at(500, 5)] };
const pylons = [-250, 250].map((x, i) => ({ type: "way", id: 10 + i, tags: { "bridge:support": "pylon" }, geometry: box(x, 0, 4, 12) }));
const decks = [[20, -1200, 0, 80, 1200, 0, 80]], heightAt = roadHeights(decks), widthAt = roadWidths(decks), road = { heightAt, widthAt };
const ropesOf = (beams) => beams.filter((b) => b[2] === b[5] && b[3] === b[6] && b[1] === 0.18);

test("a mapped suspension bridge gets towers, two main cables and ropes down to its road", () => {
  const { drawn, bare } = hangFromMap([outline, lane, ...pylons], p, center, road);
  assert.equal(drawn.length, 1, "the lane is part of the same bridge");
  assert.deepEqual(bare, []);
  const [b] = drawn, ropes = ropesOf(b.beams);
  assert.equal(b.cables.length, 6);
  assert.ok(ropes.length > 100);
  assert.ok(ropes.every((r) => r[4] === 80 && r[7] > 80), "every rope runs from the road up to the cable");
  assert.ok(Math.abs(b.spec.towers[0].top - (40 + 500 / 9)) < 1, "an unknown height follows from the span");
  assert.deepEqual(checkRopes({ decks: [...decks, ...b.cables], beams: b.beams }), []);
});

test("a tower's height on the map is used, and one counted from the road is not", () => {
  const top = (height) => hangFromMap([outline, ...pylons.map((e) => ({ ...e, tags: { ...e.tags, height } }))], p, center, road).drawn[0].spec.towers[0].top;
  assert.equal(top("117"), 117);
  assert.ok(top("50") > 90);
  assert.equal(hangFromMap([outline, ...pylons.map((e) => ({ ...e, tags: { ...e.tags, height: "80" } }))], p, center, { ...road, ground: () => 20 }).drawn[0].spec.towers[0].top, 100, "it stands on the ground");
});

test("a bridge without mapped towers is named instead of staying a plain road unnoticed", () => {
  const { drawn, bare } = hangFromMap([outline], p, center, road);
  assert.equal(drawn.length, 0);
  assert.deepEqual(bare.map(([id, name]) => [id, name]), [["w1", "Example Bridge"]]);
  assert.match(checkRopes({ decks, unhung: bare })[0], /Example Bridge hangs from cables/);
});

test("bridges that somebody described, short ones and ones without a road here are left alone", () => {
  assert.deepEqual(hangFromMap([outline, ...pylons], p, center, road, [[100, 0]]), { drawn: [], bare: [] });
  assert.deepEqual(hangFromMap([{ ...outline, geometry: box(0, 0, 60, 3) }], p, center, road), { drawn: [], bare: [] });
  assert.deepEqual(hangFromMap([outline, ...pylons], p, center, { ...road, heightAt: () => null }), { drawn: [], bare: [] });
});

test("a cable-stayed bridge needs only one tower", () => {
  const stayed = { ...outline, tags: { ...outline.tags, "bridge:structure": "cable-stayed" } }, { drawn } = hangFromMap([stayed, pylons[0]], p, center, road);
  assert.equal(drawn[0].spec.type, "stayed");
  assert.equal(drawn[0].cables.length, 0);
  assert.ok(drawn[0].beams.length > 40);
});

test("the plain blocks of towers stay out only where a bridge is drawn from them", () => {
  assert.equal(hungTowers([outline, ...pylons], p).length, 2);
  assert.equal(hungTowers([outline, pylons[0]], p).length, 0);
  const pier = { type: "way", id: 3, tags: { natural: "water" } }, { hung, ground } = takeHung([outline, pier, ...pylons]);
  assert.equal(hung.length, 3);
  assert.deepEqual(ground, [pier]);
  assert.equal(hungBridges([lane], p)[0].long, 1000);
});

const spec = { type: "suspension", deck: 40, width: 20, color: "#8f979c", ropes: 10, towers: [-250, 250].map((x) => { const q = at(x); return { at: [q.lat, q.lon], top: 100 }; }), ends: [-450, 450].map((x) => { const q = at(x); return [q.lat, q.lon]; }) };

test("ropes stand as far apart as the bridge says", () => {
  const xs = [...new Set(ropesOf(shapeBridge(spec, center, heightAt).beams).map((r) => r[2]))].filter((x) => Math.abs(x) < 481).sort((a, b) => a - b);
  assert.equal(xs.length, 49);
  assert.ok(xs.slice(1).every((x, i) => Math.abs(x - xs[i] - 20) < 0.3));
});

test("a side span hangs less than the main one, as the same pull does", () => {
  const { cables } = shapeBridge(spec, center, heightAt), side = cables[0], n = (side.length - 1) / 3, z = (i) => side[3 + i * 3] / 2, middle = Math.floor(n / 2), straight = z(0) + ((z(n - 1) - z(0)) * middle) / (n - 1);
  const dip = straight - z(middle), main = 100 - 43;
  assert.ok(Math.abs(dip - main * (200 / 500) ** 2) < 1.5, `${dip}`);
});

test("cables that meet at a single tower spread to both sides of the road", () => {
  const one = { ...spec, gathered: true, towers: [spec.towers[0]], ends: [spec.ends[0], spec.towers[1].at] }, { cables } = shapeBridge(one, center, heightAt);
  assert.equal(cables[0].at(-2), 0);
  assert.equal(Math.abs(cables[0][2]), 20);
});

test("of two roads one above the other, ropes end on the upper one", () => {
  assert.equal(roadHeights([[20, -1200, 0, 60, 1200, 0, 60], ...decks])([0, 0]), 40);
});

test("drawing a place's bridges again replaces their cables, ropes and plain towers, and nothing else", () => {
  const block = (x) => [200, 0, 0, 0, 0, 3, "#8f979c", "", 1, 0, x - 6, -6, x + 6, -6, x + 6, 6, x - 6, 6], far = ["#fff", 1, 0, 900, 0, 0, 900, 10];
  const scene = { decks: [...decks, [1, -900, 20, 100, 0, 20, 90, 900, 20, 100]], beams: [far], parts: [block(-500), block(500), block(2000)], unhung: [["w1", "Example Bridge", ...center]] };
  assert.match(checkRopes({ ...scene, unhung: undefined })[0], /1 main cable has no ropes/);
  hang(scene, [spec], center);
  assert.equal(scene.parts.length, 1);
  assert.equal(scene.unhung, undefined);
  assert.deepEqual(scene.beams[0], far);
  assert.equal(scene.decks.length, 7);
  assert.equal(scene.deckColors.length, 7);
  assert.deepEqual(checkRopes(scene), []);
  const once = JSON.stringify(scene);
  hang(scene, [spec], center);
  assert.equal(JSON.stringify(scene), once, "running it twice changes nothing");
});

test("a road drawn far below its bridge is lifted, and comes down beyond both ends", () => {
  const spec = { deck: 70, width: 20, towers: [], ends: [at(-500), at(500)].map((q) => [q.lat, q.lon]) }, low = [20, -4000, 0, 60, -1000, 0, 20, 1000, 0, 20, 1200, 0, 20], below = [10, 0, -400, 10, 0, 400, 10], scene = { decks: [low, below] };
  assert.equal(liftRoads(scene, spec, center), 1);
  assert.deepEqual([low[3], low[6], low[9], low[12]], [60, 140, 140, 132]);
  assert.deepEqual(below, [10, 0, -400, 10, 0, 400, 10], "a road that passes below stays");
  assert.equal(liftRoads(scene, spec, center), 0, "the second time there is nothing to do");
});

test("a large bridge that the map keeps as a relation is found by its outline", () => {
  const whole = { type: "relation", id: 7, tags: { type: "bridge", "bridge:structure": "suspension", name: "Example Bridge" }, members: [{ role: "outline", geometry: outline.geometry }, { role: "across", geometry: lane.geometry }] };
  const [b] = hungBridges([whole, lane], p);
  assert.equal(b.id, "r7");
  assert.equal(hangFromMap([whole, ...pylons], p, center, road).drawn.length, 1);
});

test("a nameless block that stands for an anchorage goes, and its neighbors stay", () => {
  const spec = { type: "suspension", deck: 40, width: 20, color: "#999999", clear: [[at(500).lat, at(500).lon]], towers: [-250, 250].map((x) => ({ at: [at(x).lat, at(x).lon], top: 100 })), ends: [at(-500), at(500)].map((q) => [q.lat, q.lon]) };
  const ring = (x) => [x - 40, -40, x + 40, -40, x + 40, 40, x - 40, 40], scene = { decks: structuredClone(decks), beams: [], buildings: [[0, 160, ...ring(1000)], ["w5", 160, ...ring(1000)], [0, 160, ...ring(1300)]] };
  hang(scene, [spec], center);
  assert.deepEqual(scene.buildings.map((r) => [r[0], r[2]]), [["w5", 960], [0, 1260]]);
});

test("on a map that counts from the sea, a bridge still counts from the lowest ground", () => {
  const spec = { type: "suspension", deck: 40, width: 20, color: "#999999", towers: [-250, 250].map((x) => ({ at: [at(x).lat, at(x).lon], top: 100 })), ends: [at(-500), at(500)].map((q) => [q.lat, q.lon]) };
  const flat = { decks: structuredClone(decks), beams: [], buildings: [] }, high = { decks: [[20, -1200, 0, 480, 1200, 0, 480]], beams: [], buildings: [], hills: { low: 0, steps: [2050, -50, 30] } };
  hang(flat, [spec], center); hang(high, [spec], center);
  assert.equal(high.beams.length, flat.beams.length);
  assert.ok(high.beams.every((r, i) => Math.abs(r[4] - flat.beams[i][4] - 400) < 0.01 && Math.abs(r[7] - flat.beams[i][7] - 400) < 0.01));
});

test("a tower that the map drew as a building goes, and a low house beside it stays", () => {
  const spec = { type: "suspension", deck: 40, width: 20, color: "#999999", towers: [-250, 250].map((x) => ({ at: [at(x).lat, at(x).lon], top: 100 })), ends: [at(-500), at(500)].map((q) => [q.lat, q.lon]) };
  const ring = [-506, -20, -494, -20, -494, 20, -506, 20], scene = { decks: structuredClone(decks), beams: [], buildings: [["w5", 198, ...ring], ["w6", 20, ...ring]] };
  assert.deepEqual(hang(scene, [spec], center).ids, ["w5"]);
  assert.deepEqual(scene.buildings.map((r) => r[0]), ["w6"]);
});

test("a bridge whose towers are buildings keeps them and gets only cables and ropes", () => {
  const spec = { type: "suspension", legs: 0, deck: 40, width: 20, color: "#999999", towers: [-250, 250].map((x) => ({ at: [at(x).lat, at(x).lon], top: 100 })), ends: [at(-500), at(500)].map((q) => [q.lat, q.lon]) };
  const scene = { decks: structuredClone(decks), beams: [], buildings: [["w5", 198, -506, -20, -494, -20, -494, 20, -506, 20]] };
  hang(scene, [spec], center);
  assert.equal(scene.buildings.length, 1);
  assert.ok(scene.beams.length && scene.beams.length === ropesOf(scene.beams).length);
});

test("the facts of each street still fit after a bridge is drawn", () => {
  const folder = mkdtempSync(join(tmpdir(), "bridge-")), write = (f, v) => writeFileSync(join(folder, f), JSON.stringify(v)), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
  const spec = { type: "suspension", deck: 40, width: 20, color: "#999999", towers: [-250, 250].map((x) => ({ at: [at(x).lat, at(x).lon], top: 100 })), ends: [at(-500), at(500)].map((q) => [q.lat, q.lon]) };
  // An old cable stands before the road in the list.
  const scene = { roads: [], decks: [[1, -900, 0, 200, 900, 0, 200], ...decks], beams: [], buildings: [] };
  mkdirSync(join(folder, "bridges")); write("bridges/a.json", spec); write("place.json", { center }); write("scene.json", scene);
  write("road-facts.json", { fits: fingerprint(scene), names: ["", "Main Street"], kinds: [{}], roads: { name: [], kind: [] }, decks: { name: [0, 1], kind: [0, 0] } });
  hangBridges(folder);
  const after = read("scene.json"), file = read("road-facts.json");
  assert.equal(file.fits, fingerprint(after));
  assert.equal(file.decks.name.length, after.decks.length);
  assert.deepEqual([after.decks[0][0], file.decks.name[0], file.decks.name[1]], [20, 1, 0]);
  rmSync(folder, { recursive: true });
});

test("the lists that name a road by its place follow it when an old cable goes", () => {
  const spec = { type: "suspension", deck: 40, width: 20, color: "#999999", towers: [-250, 250].map((x) => ({ at: [at(x).lat, at(x).lon], top: 100 })), ends: [at(-500), at(500)].map((q) => [q.lat, q.lon]) };
  const scene = { decks: [[12, 4000, 0, 20, 5000, 0, 20], [1, -900, 0, 200, 900, 0, 200], ...structuredClone(decks), [3, 4000, 900, 20, 5000, 900, 20]], beams: [], buildings: [], banks: [0, 2], oneWay: { roads: [5], decks: [2] }, deckPaths: { 3: "footway" }, drives: [[["decks", 0], ["roads", 5], ["decks", 2]]] };
  hang(scene, [spec], center);
  assert.deepEqual([scene.banks, scene.oneWay, scene.deckPaths, scene.drives], [[0, 1], { roads: [5], decks: [1] }, { 2: "footway" }, [[["decks", 0], ["roads", 5], ["decks", 1]]]]);
});

test("parallel cables in the middle of the road are fixed where the bridge says", () => {
  const spec = { type: "stayed", deck: 20, width: 30, color: "#999999", stays: 4, cables: [0], attach: [47, 101], mast: { base: 2, tip: 1.5 }, towers: [{ at: [at(0).lat, at(0).lon], top: 103 }], ends: [at(-250), at(250)].map((q) => [q.lat, q.lon]) };
  const { beams } = shapeBridge(spec, center, () => 20), cables = beams.filter((r) => r[1] === 0.16);
  assert.equal(cables.length, 8);
  assert.deepEqual(cables.slice(0, 4).map((r) => r[7] / 2), [47, 65, 83, 101]);
  // Parallel cables all rise at the same slope.
  const slopes = cables.map((r) => (r[7] - r[4]) / Math.hypot(r[2] - r[5], r[3] - r[6]));
  assert.ok(Math.max(...slopes) / Math.min(...slopes) < 1.03);
  assert.ok(cables.every((r) => Math.abs(r[3] - r[6]) < 1));
});

test("a stayed bridge whose towers are buildings gets only cables", () => {
  const spec = { type: "stayed", deck: 20, width: 20, legs: 0, color: "#999999", stays: 3, towers: [{ at: [at(0).lat, at(0).lon], top: 95 }], ends: [at(-100), at(300)].map((q) => [q.lat, q.lon]) };
  assert.equal(shapeBridge(spec, center, () => 20).beams.length, 12);
});

test("a road that is tagged as its own tower doesn't count as one", () => {
  const stayed = { ...outline, tags: { ...outline.tags, "bridge:structure": "cable-stayed", "bridge:support": "pylon" } };
  assert.equal(hangFromMap([stayed], p, center, road).drawn.length, 0);
});

test("a carriageway drawn too low beside a high one is lifted, and a lower deck stays below", () => {
  const b = { type: "stayed", deck: 40, width: 40, towers: [{ at: [at(0).lat, at(0).lon], top: 100 }], ends: [at(-300), at(300)].map((q) => [q.lat, q.lon]) }, line = (y, z) => [-600, y, z, 600, y, z];
  const scene = { decks: [[12, ...line(0, 80)], [12, ...line(30, 40)], [12, ...line(0, 40)]] };
  assert.equal(liftRoads(scene, b, center), 1);
  assert.deepEqual(scene.decks.map((d) => d[3]), [80, 80, 40]);
});

test("the roads that go on from a lifted one rise with it, and no joint opens", () => {
  const b = { deck: 70, width: 20, towers: [], ends: [at(-500), at(500)].map((q) => [q.lat, q.lon]) };
  const own = [20, -1000, 0, 20, 1000, 0, 20], long = [20, 1000, 0, 20, 2000, 0, 20, 9000, 0, 20], ramp = [8, 9000, 0, 20, 9400, 0, 0], short = [20, -1400, 0, 4, -1000, 0, 20], below = [10, 1000, -400, 10, 1000, 400, 10];
  const scene = { decks: [own, long, ramp, short, below], posts: [[2000, 0, 20, 0, 20], [1000, -300, 10, 0, 10]] };
  liftRoads(scene, b, center);
  assert.deepEqual([own[3], own[6]], [140, 140]);
  assert.deepEqual([long[3], long[6], long[9]], [140, 100, 20], "it sinks by 4 cm in every meter");
  assert.deepEqual(ramp, [8, 9000, 0, 20, 9400, 0, 0], "the lift ends before it");
  assert.deepEqual([short[3], short[6]], [4, 140], "it still reaches the ground where it did");
  assert.deepEqual(below, [10, 1000, -400, 10, 1000, 400, 10], "a road that passes below stays");
  assert.deepEqual(scene.posts.map((q) => q[2]), [100, 10]);
});

test("a low road goes as high as the one beside it, and a neighboring bridge leaves it there", () => {
  const spec = (y) => ({ deck: 40, width: 30, towers: [], ends: [-300, 300].map((x) => [at(x, y).lat, at(x, y).lon]) });
  const scene = { decks: [[12, -600, 0, 66, 600, 0, 66], [8, -600, 24, 40, 600, 24, 40], [12, -600, 80, 30, 600, 80, 30]] };
  liftRoads(scene, spec(0), center); liftRoads(scene, spec(40), center);
  assert.deepEqual(scene.decks.map((d) => d[3]), [66, 66, 80]);
});

test("one bridge can be drawn while the others stay as they are", () => {
  const folder = mkdtempSync(join(tmpdir(), "bridge-")), write = (f, v) => writeFileSync(join(folder, f), JSON.stringify(v));
  const spec = (x) => ({ type: "stayed", deck: 40, width: 20, color: "#999999", towers: [{ at: [at(x).lat, at(x).lon], top: 100 }], ends: [at(x - 150), at(x + 150)].map((q) => [q.lat, q.lon]) }), old = ["#999999", 0.16, -4000, 0, 80, -4100, 0, 180];
  mkdirSync(join(folder, "bridges")); write("bridges/a.json", spec(-2000)); write("bridges/b.json", spec(0)); write("place.json", { center }); write("scene.json", { roads: [], decks: structuredClone(decks), beams: [old], buildings: [] });
  hangBridges(folder, undefined, ["b"]);
  const { beams } = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
  assert.deepEqual(beams[0], old);
  assert.ok(beams.length > 1 && beams.slice(1).every((r) => Math.abs(r[2]) < 400));
  assert.throws(() => hangBridges(folder, undefined, ["c"]), /has no c\.json/);
  rmSync(folder, { recursive: true });
});
