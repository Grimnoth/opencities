import assert from "node:assert/strict";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { eyeOf, firstFiles, homeOf } from "../../packages/opencities/src/engine/opening.ts";
import { squaresFrom } from "../../packages/opencities/src/engine/pack.ts";
import { turnOf } from "../../packages/opencities/src/engine/squares.ts";
import { DAILY, turnOn } from "../src/lib/daily.ts";
import { early, HERE } from "../src/lib/early.ts";

// A city of 20 by 20 squares of 500 m each.
const spots = Array.from({ length: 400 }, (_, i) => { const x = (i % 20) * 1000 - 10_000, y = Math.floor(i / 20) * 1000 - 10_000; return { key: `16_${i}_1`, box: [x, y, x + 1000, y + 1000], high: 20, ...(i % 3 === 1 ? { packed: true } : i % 3 === 2 && { steps: true }) }; });
const place = { id: "us/test", center: [40, -74], reach: 5000, view: { at: [40.002, -74.003], facing: 30, distance: 1800 }, files: "https://maps.example/us/test/1", squares: { made: "abc", packed: true, spots } };

test("asks only for files that every screen needs, under the names the viewer uses", async () => {
  const { at, names } = firstFiles(place, "/places");
  assert.equal(at, "https://maps.example/us/test/1/squares/abc");
  assert.equal(names[0], "base-packed");
  assert.ok(names.length > 5 && names.length < 200);
  for (const [width, height] of [[360, 640], [390, 844], [820, 1180], [844, 390], [1280, 800], [2560, 1080]]) {
    const asked = [], square = squaresFrom(spots, async (name) => { asked.push(name); return {}; });
    await Promise.all(spots.filter((s) => turnOf(s, eyeOf(homeOf(place), width, height)) < 0).map((s) => square(s.key)));
    assert.deepEqual(names.slice(1).filter((n) => !asked.includes(n)), [], `${width} x ${height}`);
  }
});

test("a site that keeps its own maps, and places that choose their squares themselves", () => {
  assert.equal(firstFiles({ ...place, files: undefined }, "/places").at, "/places/us/test/squares/abc");
  assert.equal(firstFiles({ ...place, squares: { ...place.squares, stream: true } }, "/places"), null);
  assert.equal(firstFiles({ ...place, squares: undefined }, "/places"), null);
});

const open = (home, { stored = null, search = "", here = [], root = new Set(), files = { folder: "/places/us/test", at: "https://maps.example/x", names: ["base", "16_1_1"] }, now = Date.now() } = {}) => {
  const links = [], scripts = ["/a.js", "/b.js"].map((src) => ({ src, async: true, heard: {}, addEventListener(type, f) { this.heard[type] = f; } }));
  runInNewContext(early(files, home), { Date: { now: () => now }, localStorage: { getItem: () => stored }, location: { search }, performance: { getEntriesByName: (n) => (here.includes(n) ? [1] : []) }, document: { documentElement: { hasAttribute: (n) => root.has(n) }, scripts: [{ src: "" }, ...scripts], createElement: () => ({}), head: { appendChild: (l) => links.push(l) } } });
  return { links, scripts };
};
test("connects at once, asks for the ground when the scripts are here, and then for the squares", () => {
  const { links, scripts } = open(false);
  assert.deepEqual(links.map((l) => l.rel), ["preconnect", "preload", "preload"]);
  assert.deepEqual(links.slice(1).map((l) => l.href), ["/places/us/test/place.json", "/places/us/test/edits-light.json"]);
  scripts[0].heard.load();
  assert.equal(links.length, 3);
  scripts[1].heard.error();
  assert.equal(links.length, 4);
  assert.equal(links[3].onerror, undefined, "without the ground, the squares wait for the viewer");
  links[3].onload();
  assert.deepEqual(links.slice(3).map(({ rel, as, crossOrigin, href }) => ({ rel, as, crossOrigin, href })), ["base", "16_1_1"].map((n) => ({ rel: "preload", as: "fetch", crossOrigin: "anonymous", href: `https://maps.example/x/${n}.json` })));
  assert.equal(open(false, { here: ["/a.js", "/b.js"] }).links.length, 4);
});
test("once the viewer runs it asks for the rest itself, so nothing comes twice", () => {
  const root = new Set(), { links, scripts } = open(false, { root });
  scripts.forEach((s) => s.heard.load());
  assert.equal(links.length, 4);
  root.add(HERE);
  links[3].onload();
  assert.equal(links.length, 4);
  assert.equal(open(false, { here: ["/a.js", "/b.js"], root }).links.length, 3);
});
test("the home page stays out of the way of someone who opens another city there", () => {
  assert.equal(open(true, { here: ["/a.js", "/b.js"] }).links.length, 4);
  assert.equal(open(true, { stored: "40.7,-74" }).links.length, 0);
  assert.equal(open(true, { search: "?place=us/boston" }).links.length, 0);
  assert.equal(open(false, { stored: "40.7,-74" }).links.length, 3);
});
test("the home page asks only for the city of the day, the same one the page opens", () => {
  const files = DAILY.map((id) => ({ folder: `/places/${id}`, at: `https://maps.example/${id}`, names: ["base"] }));
  for (let day = -20; day < 40; day++) for (const ms of [0, 86_399_999]) {
    const now = Date.UTC(2026, 11, 29 + day) + ms, { links } = open(true, { files, now, here: ["/a.js", "/b.js"] }), id = DAILY[turnOn(now, DAILY.length)];
    assert.deepEqual(links.map((l) => l.href), [`https://maps.example/${id}`, `/places/${id}/place.json`, `/places/${id}/edits-light.json`, `https://maps.example/${id}/base.json`]);
  }
  assert.equal(open(true, { files: [null] }).links.length, 0, "a city that chooses its files itself");
});

test("preload the same base as the viewer when walks use steps", () => {
  const squares = { ...place.squares, floorSteps: true };
  assert.equal(firstFiles({ ...place, squares }, "/places").names[0], "base-steps");
});
