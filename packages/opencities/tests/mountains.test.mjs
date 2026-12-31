import assert from "node:assert/strict";
import { test } from "node:test";
import { withPeaks } from "../src/builder/backdrop.mjs";
import { sentinelCredit, sentinelUrl, utm } from "../src/builder/sentinel.mjs";
import { onStairs, checkWoods, lieOf, pick } from "../src/builder/woods.mjs";
import { shapeOf } from "../src/builder/plants.mjs";
import { checkRock } from "../src/check.mjs";
import { beyondFragment, STONES, terrainFragment } from "../src/engine/shaders.ts";
import { lookOf, STYLES } from "../src/engine/styles.ts";
import { PARASOL, SPREADING } from "../src/engine/tree-shapes.mjs";

const seen = { source: "https://example.org/rock", checked: "2026-12-30" };

test("a mountain's rock needs a kind that can be drawn, and a source", () => {
  assert.deepEqual(checkRock({ kind: "domes", color: "#cbc1b2", ...seen }), []);
  assert.equal(checkRock({ kind: "marble", ...seen }).length, 1);
  assert.equal(checkRock({ kind: "tuff", color: "brown", ...seen }).length, 1);
  assert.ok(checkRock({ kind: "tuff" }).length >= 1);
});

test("the rock belongs to the place, and the style it shares stays as it was", () => {
  const before = JSON.stringify(STYLES.tokyo), look = lookOf({ style: "tokyo", rock: { kind: "domes", color: "#cbc1b2" } });
  assert.equal(look.stone, "domes");
  assert.equal(look.rock, "#cbc1b2");
  assert.equal(JSON.stringify(STYLES.tokyo), before);
  assert.equal(lookOf({ style: "tokyo" }), STYLES.tokyo);
});

test("every kind of rock has a number of its own, and the shaders draw it", () => {
  const kinds = Object.values(STONES).map((s) => s.kind);
  assert.equal(new Set(kinds).size, kinds.length);
  for (const { kind, shows: [all, none] } of Object.values(STONES)) { assert.ok(all < none); if (kind < kinds.length) assert.ok(terrainFragment.includes(`STONE == ${kind}`)); }
  assert.ok(beyondFragment.includes("stoneOn"));
});

test("woods get their plants by share, the same ones every time", () => {
  const mix = { "Quercus mongolica": 0.6, "Pinus densiflora": 0.4 }, count = (ridge) => { let n = 0; for (let x = 0; x < 100; x++) for (let y = 0; y < 100; y++) if (pick(mix, x * 41, y * 37, ridge, "Pinus densiflora") === "Pinus densiflora") n++; return n / 10_000; };
  assert.equal(pick(mix, 12, 34), pick(mix, 12, 34));
  const level = count(0);
  assert.ok(level > 0.25 && level < 0.5, `${level}`);
  assert.ok(count(20) > level && count(-20) < level);
  assert.equal(shapeOf("Pinus densiflora"), PARASOL);
  assert.equal(shapeOf("Prosopis pallida"), SPREADING);
});

test("woods name plants from the catalog, with a source", () => {
  assert.deepEqual(checkWoods([{ mix: { "Pinus densiflora": 1 }, ...seen }]), []);
  assert.equal(checkWoods([{ mix: { "Nosuchia plantus": 1 }, ...seen }]).length, 1);
  assert.equal(checkWoods([{ mix: { "Pinus densiflora": 1 }, ridges: "Quercus", ...seen }]).length, 1);
  assert.equal(checkWoods([{ mix: { "Pinus densiflora": 1 }, scrub: { apart: 9, tall: [2, 5] }, ...seen }]).length, 1);
  // Dry scrub is brown, so a place can say how green and how light the photo is where it grows.
  const area = [[36.45, 25.36], [36.45, 25.38], [36.46, 25.38]], dry = (more) => checkWoods([{ mix: { "Thymbra capitata": 1 }, area, scrub: { apart: 5, tall: [0.7, 2.2], ...more }, ...seen }]).length;
  assert.equal(dry({ green: 0.5, light: 178, share: 0.8 }), 0);
  assert.equal(dry({ share: 3 }), 1);
});

test("a hill's height, slope and ridge are read from its grid", () => {
  // A roof that rises 1 m for every 2 m toward the middle, from west and east.
  const half = 500, across = 101, steps = [];
  let before = 0;
  for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) { const v = Math.round((half - Math.abs(i * 10 - half)) * 5); steps.push(v - before); before = v; }
  const lie = lieOf({ half, across, low: 100, steps }), side = lie(-500, 0), top = lie(0, 0);
  assert.ok(Math.abs(side.high - 225) < 0.2 && Math.abs(side.slope - 0.5) < 0.01 && Math.abs(side.ridge) < 0.5);
  assert.ok(top.high > 349 && top.ridge > 20);
});

test("a summit behind the city stands at its real height", () => {
  const across = 41, beyond = { half: 5000, across, ring: 5, steps: Array(across * across).fill(0) }, up = withPeaks(beyond, 13.1, [37.5, 127], [{ lat: 37.5, lon: 127, height: 113.1 }]);
  let sum = 0, most = 0;
  for (const s of up.steps) most = Math.max(most, (sum += s));
  assert.ok(Math.abs(most / 10 - 100) < 0.2);
});

test("a satellite picture is found by its name, and a spot on its grid", () => {
  assert.equal(sentinelUrl("S2C_52SCG_20260516_0_L2A"), "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/52/S/CG/2026/5/S2C_52SCG_20260516_0_L2A/TCI.tif");
  assert.throws(() => sentinelUrl("beyond"));
  assert.match(sentinelCredit(2026).name, /2026$/);
  // The middle of a zone is at 500 km east by definition, and the equator at 0 north.
  const [e, n] = utm(0, 129, 52);
  assert.ok(Math.abs(e - 500_000) < 0.01 && Math.abs(n) < 0.01);
  assert.ok(utm(-34, 129, 52)[1] > 6_000_000);
});

test("no bush is planted on outdoor stairs", () => {
  // Coordinates in millionths of a degree, and spots in half meters: a flight 10 m to the east, 4 m wide.
  const to = ({ lat, lon }) => [lon * 200000, lat * 200000], on = onStairs({ flights: [["w1", "steps", [0, 0, 0, 100], 4]] }, to);
  assert.ok(on(10, 0) && on(10, 5) && on(-5, 0));
  assert.ok(!on(10, 8) && !on(30, 0));
  assert.ok(!onStairs(null, to)(0, 0));
});
