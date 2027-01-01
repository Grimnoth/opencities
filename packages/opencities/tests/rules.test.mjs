import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { aboutPlace, bestOf, copyOf, FURTHEST, kindOf, reachOf, slug, townIn } from "../src/builder/places.mjs";
import { clearHaze, stepFor } from "../src/builder/ground.mjs";
import { softOutside } from "../src/builder/ground.mjs";
import { distantCoast } from "../src/builder/shapes.mjs";
import { buildScene, halfOf, includeCompleted } from "../src/builder/scene.mjs";
import { clip, coastReach, join, landFrom } from "../src/builder/shapes.mjs";
import { area, project, tidy } from "../src/builder/geo.mjs";
import { leaves, treetops } from "../src/builder/canopy.mjs";
import { matcher } from "../src/builder/extract.mjs";
import { shapeBridge } from "../src/builder/bridges.mjs";
import { meaning } from "../src/engine/gesture.ts";
import { checkBridge, checkBuilding, checkBusiness, downloadOf } from "../src/check.mjs";

test("every real place gets the nearer of the engine's two kinds, and none is refused", () => {
  const park = (r) => assert.equal(kindOf(r, false), "park", JSON.stringify(r)), city = (r) => assert.equal(kindOf(r, false), "city", JSON.stringify(r));
  park({ extratags: { boundary: "national_park" } });
  // Petra, Mount Etna's reserve, the Annapurna Conservation Area, a regional park, an island and a mountain.
  park({ category: "tourism", type: "attraction", extratags: { boundary: "protected_area", protect_class: "22" } });
  park({ category: "leisure", type: "nature_reserve", extratags: { boundary: "protected_area", protect_class: "4" } });
  park({ category: "boundary", type: "protected_area", extratags: { protect_class: "5" } });
  park({ category: "place", type: "island", addresstype: "island" });
  park({ category: "natural", type: "volcano" });
  city({ category: "place", type: "village", addresstype: "village" });
  city({ category: "place", type: "island", addresstype: "island", extratags: { population: "73,777" } });
  city({ category: "amenity", type: "university" });
  city({ category: "boundary", type: "administrative", addresstype: "region" });
});

test("a mountain isn't mistaken for a far village of its name, and a town still goes before the nature beside it", () => {
  const etna = { name: "Mount Etna", category: "leisure", type: "nature_reserve", address: { country_code: "it" } }, village = { name: "Mount Etna", category: "boundary", type: "administrative", addresstype: "village", extratags: { population: "106" }, address: { country_code: "us" } };
  assert.equal(bestOf([etna, village], false), etna);
  const falls = { name: "Niagara Falls", category: "waterway", type: "waterfall", address: { country_code: "us" } }, town = { ...village, name: "Niagara Falls" };
  assert.equal(bestOf([falls, town], false), town);
  const street = { name: "Balmaceda", category: "highway", type: "residential", address: { country_code: "cl" } };
  assert.equal(bestOf([street, village], false), village);
  assert.equal(bestOf([street], false), street);
  assert.equal(bestOf([], false), undefined);
});

test("a second copy of a place is found under another name, and another part of a large park isn't one", () => {
  const all = [["places/us/yosemite", { osm: "relation/1643367", center: [37.74, -119.59], reach: 7000 }]];
  assert.equal(copyOf(all, "relation/1643367")[0], "places/us/yosemite");
  assert.equal(copyOf(all, "relation/1643367", [37.75, -119.6])[0], "places/us/yosemite");
  assert.equal(copyOf(all, "relation/1643367", [37.88, -119.35]), null);
  assert.equal(copyOf(all, "relation/1"), null);
});

test("a place says what it is, and maps grow with their people", () => {
  assert.equal(aboutPlace({ name: "A", kind: "city", population: 5000 }), "A has about 5,000 people.");
  assert.equal(aboutPlace({ name: "A", kind: "city" }), "A is a city, a town or a village.");
  assert.equal(aboutPlace({ name: "A", kind: "park", national: true }), "A is a protected national or major park.");
  assert.equal(aboutPlace({ name: "A", kind: "park", town: false }), "A is a real place on OpenStreetMap.");
  assert.equal(aboutPlace({ name: "A", kind: "city", town: false }), "A is a real place on OpenStreetMap.");
  assert.equal(reachOf({ kind: "city", population: 3e6 }), 6000);
  assert.equal(reachOf({ kind: "city", population: 5000 }), 1500);
  assert.equal(reachOf({ kind: "city", population: 40 }), 1500);
  assert.equal(reachOf({ kind: "city" }), 1500);
  assert.equal(slug("São Paulo"), "sao-paulo");
});

test("shapes are cut to the map", () => {
  assert.equal(area(clip([[-50, -50], [50, -50], [50, 50], [-50, 50]], 10)), 100);
  assert.equal(clip([[20, 20], [30, 20], [30, 30]], 10), null);
  assert.equal(join([[[0, 0], [1, 0]], [[1, 1], [1, 0]], [[1, 1], [0, 0]]]).length, 1);
});

test("land lies on the left of a coastline", () => {
  // Running north, land is to the west.
  const west = landFrom([[[0, -20], [0, 20]]], 10);
  assert.equal(west.length, 1);
  assert.equal(area(west[0]), 50);
  assert.ok(west[0].every(([x]) => x <= 0));
  // Running south, land is to the east.
  assert.ok(landFrom([[[0, 20], [0, -20]]], 10)[0].every(([x]) => x >= 0));
  // A small ring running counterclockwise is an island.
  assert.equal(landFrom([[[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]]], 10).length, 1);
  assert.equal(landFrom([], 10), null);
});

const center = [40, -75], { from } = project(center), at = (x, y) => { const p = from([x, y]); return [p.lat, p.lon]; };
const about = { center, reach: 1000, outlines: new Map([["w1", [tidy([[0, 0], [40, 0], [40, 40], [0, 40]])]]]) };
const fact = (value) => ({ value, source: "https://example.org/a", checked: "2026-12-01" });
const good = { id: "w1", name: "Hall", by: "someone", facts: { height: fact(20) }, sections: [{ outline: [at(0, 0), at(40, 0), at(40, 40), at(0, 40)], top: 20, wall: "#cdc3b1" }], shapeSources: ["https://example.org/plan"] };

test("contributed buildings", () => {
  assert.deepEqual(checkBuilding(good, "w1.json", about), []);
  const fails = (change, words) => assert.match(checkBuilding({ ...good, ...change }, "w1.json", about).join("; "), words);
  fails({ facts: { height: { value: 20 } } }, /source/);
  fails({ facts: { height: { ...fact(20), source: "https://maps.google.com/x" } } }, /can't be maps\.google\.com/);
  fails({ facts: { height: fact(60) } }, /shape is 20 m tall/);
  fails({ sections: [{ ...good.sections[0], outline: [at(400, 400), at(440, 400), at(440, 440)] }] }, /outside the real building/);
  assert.deepEqual(checkBuilding({ ...good, sections: [good.sections[0], { ...good.sections[0], outline: [at(60, 10), at(69, 10), at(69, 20)] }] }, "w1.json", about), []);
  fails({ sections: [{ ...good.sections[0], outline: [at(60, 10), at(72, 10), at(72, 20)] }] }, /outside the real building/);
  fails({ shapeSources: undefined }, /shapeSources/);
  fails({ id: "w2" }, /isn't a building/);
  fails({ script: "x" }, /isn't a field/);
});


test("haze comes off a photo, and white stays white", async () => {
  const hazy = await sharp(Buffer.from([50, 64, 75, 219, 219, 219]), { raw: { width: 2, height: 1, channels: 3 } }).png().toBuffer();
  const clear = [...await sharp(await clearHaze(hazy, [50, 64, 75], 219)).raw().toBuffer()];
  // Computers round the last step differently.
  for (const [i, v] of [0, 0, 0, 219, 219, 219].entries()) assert.ok(Math.abs(clear[i] - v) <= 1, `${clear}`);
});

test("treetops are told apart from lawns, water and roofs", () => {
  // Four 40-pixel squares: rough leaves, an even lawn, dark water and a rough gray roof. Each pixel is infrared, red, green.
  const n = 80, photo = new Uint8Array(n * n * 3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const rough = (x * 7 + y * 13) % 5 < 2 ? 0.6 : 1, right = x >= 40, low = y >= 40;
    photo.set((!low ? (right ? [190, 90, 110] : [180 * rough, 70 * rough, 80 * rough]) : right ? [150 * rough, 150 * rough, 150 * rough] : [20, 40, 50]).map(Math.round), (y * n + x) * 3);
  }
  const found = treetops(photo, n), at = (x, y) => found[y * n + x];
  assert.deepEqual([at(20, 20), at(60, 20), at(20, 60), at(60, 60)], [1, 0, 0, 0]);
  // With a laser scan to say how tall it is, an even lawn may count as green too, but never water or a roof.
  const green = leaves(photo, n), on = (x, y) => green[y * n + x];
  assert.deepEqual([on(20, 20), on(60, 20), on(20, 60), on(60, 60)], [1, 1, 0, 0]);
});

test("a downloaded map answers the same questions", () => {
  const water = matcher('way["natural"~"^(water|wood)$"]'), pier = matcher('way["man_made"="pier"]'), any = matcher('relation["building"]');
  assert.equal(any.type, "relation");
  assert.ok(any.test({ building: "yes" }) && !any.test({ "building:part": "yes" }));
  assert.ok(water.test({ natural: "wood" }) && !water.test({ natural: "waterfall" }) && !water.test({}));
  assert.ok(pier.test({ man_made: "pier" }) && !pier.test({ man_made: "piers" }));
});

test("contributed bridges", () => {
  const b = { id: "old-bridge", name: "Old Bridge", by: "someone", type: "suspension", deck: 30, width: 20, color: "#a89b88", towers: [{ at: at(-400, 0), top: 80 }, { at: at(400, 0), top: 80 }], ends: [at(-900, 0), at(900, 0)], shapeSources: ["https://example.org/plan"] };
  assert.deepEqual(checkBridge(b, "old-bridge.json"), []);
  assert.match(checkBridge({ ...b, towers: [] }, "old-bridge.json").join(), /towers/);
  const { beams, cables } = shapeBridge(b, center, () => 30);
  assert.ok(beams.length > 50 && cables.length === 6);
  assert.ok(beams.every((m) => m.slice(1).every(Number.isFinite)));
});

test("an arch bridge", () => {
  const arch = { top: 134, foot: 8, thick: 18, endThick: 57, apart: 30, panels: 28 };
  const b = { id: "arch", name: "Arch", by: "someone", type: "arch", deck: 52, width: 48, color: "#70777b", arch, towers: [{ at: at(-280, 0), top: 89 }, { at: at(280, 0), top: 89 }], ends: [at(-250, 0), at(250, 0)], shapeSources: ["https://example.org/arch"] };
  assert.deepEqual(checkBridge(b, "arch.json"), []);
  assert.match(checkBridge({ ...b, arch: undefined }, "arch.json").join(), /needs "arch"/);
  assert.match(checkBridge({ ...b, arch: { ...arch, top: 40 } }, "arch.json").join(), /needs "arch"/);
  assert.match(checkBridge({ ...b, type: "truss" }, "arch.json").join(), /only for bridges/);
  const { beams, cables } = shapeBridge(b, center, () => 52), steel = beams.filter((m) => m[1] <= 1);
  assert.equal(cables.length, 0);
  assert.ok(beams.every((m) => m.slice(1).every(Number.isFinite)));
  // Heights are in half meters. The steel reaches exactly from its feet to the published top.
  assert.equal(Math.max(...steel.flatMap((m) => [m[4], m[7]])), 268);
  assert.equal(Math.min(...steel.flatMap((m) => [m[4], m[7]])), 16);
  // Four stone towers, and nothing from one side to the other at the height of the traffic.
  assert.equal(beams.length - steel.length, 4);
  assert.ok(steel.every((m) => Math.abs(m[3] - m[6]) < 40 || [m[4], m[7]].every((z) => z > 120 || z < 98)));
});

test("contributed businesses", () => {
  const shop = { id: "shop", name: "Shop", category: "cafe", at: at(10, 10), building: "w1", website: "https://shop.example", source: "https://shop.example/about", checked: "2026-12-01", by: "someone" };
  assert.deepEqual(checkBusiness(shop, "shop.json", about), []);
  assert.match(checkBusiness({ ...shop, phone: "1" }, "shop.json", about).join(), /Phone numbers/);
  assert.match(checkBusiness({ ...shop, source: "https://www.yelp.com/biz/shop" }, "shop.json", about).join(), /yelp/);
  assert.match(checkBusiness({ ...shop, at: [41, -75] }, "shop.json", about).join(), /outside/);
});

test("what two fingers mean", () => {
  const at = [[100, 300], [200, 300]], by = (a, b) => meaning(at, [[100 + a[0], 300 + a[1]], [200 + b[0], 300 + b[1]]]);
  assert.equal(by([0, -2], [1, -3]), null);
  assert.equal(by([1, -9], [2, -7]), "tilt");
  assert.equal(by([-2, 12], [0, 6]), "tilt");
  assert.equal(by([-12, 0], [12, 0]), "pinch");
  assert.equal(by([2, -12], [-2, 12]), "pinch");
  assert.equal(by([0, 0], [4, 25]), "pinch");
  assert.equal(by([12, 1], [12, 2]), "pinch");
});

test("a place's size is what a visitor downloads", () => {
  const same = Buffer.alloc(100_000, 1);
  assert.ok(downloadOf("scene.json", same) < 1000, "data travels compressed");
  assert.equal(downloadOf("far.webp", same), 100_000);
  assert.equal(downloadOf("far-small.webp", same), 0);
  assert.equal(downloadOf("preview.jpg", same), 0);
});

test("the widest map keeps its trees in place and its ground light, and smaller maps stay as sharp as before", () => {
  assert.ok(halfOf(FURTHEST) * 2 <= 32767);
  assert.ok((2 * halfOf(FURTHEST)) / stepFor(halfOf(FURTHEST), 20) <= 840);
  assert.equal(stepFor(halfOf(8000), 20), 20);
  assert.equal(stepFor(halfOf(12000), 32), 32);
});

test("large outdoor swimming pools become water, while indoor or tiny ones stay out", () => {
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => { const [lat, lon] = at(x, y); return { lat, lon }; });
  const { scene } = buildScene({
    center,
    reach: 1000,
    kind: "city",
    map: {
      buildings: [],
      parts: [],
      ground: [
        { type: "way", id: 1, tags: { leisure: "swimming_pool" }, geometry: rect(0, 0, 40, 20) }, // 20x10 = 200 m² -> kept
        { type: "way", id: 2, tags: { leisure: "swimming_pool", location: "indoor" }, geometry: rect(80, 0, 130, 40) }, // indoor -> skipped
        { type: "way", id: 3, tags: { leisure: "swimming_pool" }, geometry: rect(160, 0, 180, 16) }, // 10x8 = 80 m² -> skipped
      ],
    },
  });
  assert.equal(scene.water.length, 1);
  assert.equal(scene.green.length, 0);
});

test("confirmed completions replace stale construction tags only for the listed buildings", () => {
  const listed = { type: "way", id: 1, tags: { building: "construction", construction: "apartments", height: "60" } };
  const listedBuilding = { type: "way", id: 2, tags: { building: "construction", construction: "hospital" } };
  const elsewhere = { type: "way", id: 3, tags: { building: "construction", construction: "apartments" } };
  const finished = { type: "way", id: 4, tags: { building: "apartments", height: "32" } };
  const map = { buildings: [listed, listedBuilding, elsewhere, finished] };
  includeCompleted(map, ["w1", "w2", "w4"]);
  assert.deepEqual(listed.tags, { building: "apartments", height: "60" });
  assert.deepEqual(listedBuilding.tags, { building: "hospital" });
  assert.equal(elsewhere.tags.building, "construction");
  assert.deepEqual(finished.tags, { building: "apartments", height: "32" });
});

test("a coast beyond the edge is drawn roughly, and every point inside stays", () => {
  const wavy = Array.from({ length: 41 }, (_, i) => [i * 10 - 200, i % 2 ? 3 : 0]), ring = [...wavy, [200, -300], [-200, -300]];
  const [out] = distantCoast([ring], 100, 12), inside = (r) => r.filter((q) => Math.max(...q.map(Math.abs)) <= 100);
  assert.deepEqual(inside(out), inside(ring));
  assert.ok(out.length < ring.length - 12);
  // A rock far outside is left out, and an island of some size stays.
  assert.equal(distantCoast([[[300, 300], [304, 300], [302, 304]], [[300, 300], [400, 300], [400, 400], [300, 400]]], 100, 12).length, 1);
});

test("a photo stays sharp inside the city's border and is blurred outside it", async () => {
  const { default: sharp } = await import("sharp"), noise = await sharp({ create: { width: 200, height: 200, channels: 3, background: "#808080", noise: { type: "gaussian", mean: 128, sigma: 50 } } }).png().toBuffer();
  const out = await softOutside(noise, [[[0, 0], [100, 0], [100, 200], [0, 200]]], { blur: 6, edge: 5 });
  const rough = async (png, left) => (await sharp(await sharp(png).extract({ left, top: 20, width: 60, height: 160 }).toBuffer()).stats()).channels[0].stdev;
  assert.equal((await sharp(out).metadata()).channels, 3);
  assert.ok(Math.abs((await rough(out, 10)) - (await rough(noise, 10))) < 1);
  assert.ok((await rough(out, 130)) < 10);
});

test("a coast that the map file cuts past the map's edge still closes", () => {
  // Land lies left of the line. The file stops at 18, before the 20 that the coast is drawn to.
  const cut = [[[0, -30], [0, 18]]];
  assert.equal(landFrom(cut, 20).length, 0);
  assert.equal(coastReach(cut, 10, 20), 17);
  assert.ok(landFrom(cut, 17)[0].every(([x]) => x <= 0));
  // Neither does it flood when the file stops right past the edge.
  assert.equal(coastReach([[[0, -30], [0, 10.5]]], 10, 20), 10);
  // A scrap of an islet, and a coast that ends inside the map, change nothing.
  assert.equal(coastReach([[[0, -30], [0, 30]], [[11, 0], [11, 0.5], [11.5, 0.5]], [[-5, 5], [-5, 14]]], 10, 20), 20);
  // A coast that goes on past it, and an island, change nothing.
  assert.equal(coastReach([[[0, -30], [0, 30]], [[12, 0], [14, 0], [14, 2], [12, 0]]], 10, 20), 20);
});

test("a city whose coast is cut past its edge is built on land", () => {
  // Land lies west of the coast, which the file cuts at 1.5 times the reach.
  const at = (x, y) => ({ lat: 40.8 + y / 111320, lon: -73.8 + x / (111320 * Math.cos(40.8 * Math.PI / 180)) });
  const ground = [{ type: "way", id: 1, tags: { natural: "coastline" }, geometry: [at(500, -2500), at(500, 0), at(500, 1500)] }];
  const { scene } = buildScene({ center: [40.8, -73.8], reach: 1000, kind: "city", map: { buildings: [], parts: [], ground, beyond: true } });
  assert.ok(scene.land?.length > 0, "the land is there");
});

test("A town goes before the district that shares its name, and never one from somewhere else", () => {
  const district = { name: "Siraha", addresstype: "county", address: { country_code: "np" }, boundingbox: ["26.5", "26.9", "86.1", "86.5"], extratags: { population: "740000" } }, town = { name: "Siraha", addresstype: "town", lat: "26.65", lon: "86.2" }, far = { ...town, lat: "10", lon: "10" };
  assert.equal(townIn([district, far, town]), town); assert.equal(townIn([district, far]), district);
  const paris = { name: "Paris", addresstype: "city" }; assert.equal(townIn([paris, town]), paris); assert.equal(townIn([]), undefined);
  const york = { ...district, name: "York", address: { country_code: "gb" } }; assert.equal(townIn([york, { ...town, name: "York" }]), york, "a British city is a district of its own");
});
