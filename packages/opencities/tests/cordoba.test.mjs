import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { groundsOf, withGrounds } from "../../../site/scripts/art/football-grounds.mjs";
import { fieldsFrom, plotsFrom } from "../src/builder/greenery.mjs";
import { lighter } from "../src/builder/blocks.mjs";
import cordoba from "../src/builder/cities/ar-cordoba.mjs";
import { area } from "../src/builder/geo.mjs";

const across = ([, ...r]) => [Math.hypot(r[2] - r[0], r[3] - r[1]), Math.hypot(r[4] - r[2], r[5] - r[3])].map((v) => Math.round(v / 2));

test("a city can say how large its fields are, and the others keep the usual plots", () => {
  const farm = [() => 0.6, () => true, 1000];
  assert.deepEqual(across(plotsFrom(...farm)[0]), [44, 21]);
  const large = plotsFrom(...farm, cordoba.greenery.plot);
  assert.deepEqual(across(large[0]), [149, 88]);
  assert.ok(large.length * 8 < plotsFrom(...farm).length);
});

test("blocks far over the memory limit get plainer outlines, and sheds that stand alone go", () => {
  const L = [[0, 0], [100, 0], [100, 40], [92, 40], [92, 49], [60, 49], [60, 100], [0, 100]], shed = [[200, 0], [210, 0], [210, 12], [200, 12]], own = [[300, 0], [306, 0], [306, 6], [300, 6]];
  const out = lighter([{ ring: L, height: 5, houses: 6 }, { ring: shed, height: 3, houses: 1 }, { ring: own, height: 12, houses: 1, from: {} }], cordoba.lighter);
  assert.deepEqual(out.map((b) => b.houses), [6, 1]);
  assert.ok(out[0].ring.length >= 4 && out[0].ring.length < L.length);
  assert.ok(Math.abs(area(out[0].ring) / area(L) - 1) < 0.25);
  // A house that keeps its true walls stays as it is.
  assert.equal(out[1].ring, own);
});

test("a plainer outline never crosses itself", () => {
  const turn = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  /** The first two walls that cross, or null. */
  const cut = (r) => { for (let i = 0; i < r.length; i++) for (let j = i + 2; j < r.length; j++) { if (!i && j === r.length - 1) continue; const [a, b, c, d] = [r[i], r[i + 1], r[j], r[(j + 1) % r.length]]; if (turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0) return [i, j]; } return null; };
  let seed = 7; const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Winding outlines, like those of joined houses: spots in any order, untangled until no walls cross.
  const winding = () => { const r = Array.from({ length: 8 + Math.floor(any() * 10) }, () => [Math.round(any() * 160), Math.round(any() * 160)]); for (let n = 0, x; n < 300 && (x = cut(r)); n++) r.splice(x[0] + 1, x[1] - x[0], ...r.slice(x[0] + 1, x[1] + 1).reverse()); return r; };
  const rings = Array.from({ length: 3000 }, winding).filter((r) => Math.abs(area(r)) > cordoba.lighter.least && !cut(r));
  const out = lighter(rings.map((ring) => ({ ring, height: 5, houses: 4 })), cordoba.lighter);
  assert.ok(rings.length > 2000 && out.some((b, i) => b.ring.length < rings[i].length));
  assert.equal(out.filter((b) => cut(b.ring)).length, 0);
});

const place = (f) => JSON.parse(readFileSync(new URL(`../../../places/ar/cordoba/${f}`, import.meta.url), "utf8")), center = place("place.json").center;
const grounds = groundsOf("cordoba-grounds.json", "Córdoba", center);

test("every football ground is drawn alike, without club colors, and none is on the tour", () => {
  const looks = new Set(grounds.flatMap((g) => g.sections.map((s) => [s.wall, s.roofColor, s.windows].join())));
  assert.deepEqual([grounds.length, looks.size], [9, 1]);
  const tour = new Set(place("place.json").landmarks.map((l) => l.id));
  for (const g of grounds) { assert.ok(!tour.has(g.id)); assert.equal(place(`buildings/${g.id}.json`).sections.length, g.sections.length); }
});

test("no stadium of the map's own stands inside a ground, also where its stands are open on one side", () => {
  const { scene } = withGrounds(place("scene.json"), place("facts.json"), center, grounds);
  const left = scene.stadiums.filter(([, ...flat]) => grounds.some((g) => g.under(flat)));
  assert.equal(left.length, 0);
  assert.deepEqual(withGrounds(scene, place("facts.json"), center, grounds).scene.stadiums, scene.stadiums);
});

test("larger squares of green ground cover the same land with far fewer outlines", () => {
  const green = (x, y) => (Math.hypot(x, y) < 1500 ? 0.8 : 0.1), total = (rings) => rings.reduce((s, r) => s + area(r), 0), usual = fieldsFrom(green, 1200), large = fieldsFrom(green, 1200, cordoba.greenery.tile);
  assert.ok(large.length * 3 < usual.length);
  assert.ok(Math.abs(total(large) / total(usual) - 1) < 0.02);
});
