// Girona's five landmarks, as site/scripts/art/girona.mjs draws them.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { groundFrom } from "../../packages/opencities/src/builder/bridges.mjs";

const place = new URL("../../places/es/girona/", import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, place), "utf8"));
/** Where each stands, and its height in meters above the street, with what the national laser scan or a book says. */
const FIVE = [
  ["girona-cathedral", "r1012115", [41.98732, 2.82614], 62, 72],
  ["sant-feliu", "r1009233", [41.98790, 2.82489], 50, 63],
  ["arab-baths", "r1012911", [41.98806, 2.82571], 7, 13],
  ["sant-pere-de-galligants", "w63912713", [41.98872, 2.82656], 21, 27],
  ["peixateries-velles", "w61946755", [41.98455, 2.82390], 3.5, 9],
];

test("each of the five landmarks has its own drawing, in its place and as tall as it is", () => {
  for (const [id, building, [lat, lon], low, high] of FIVE) {
    assert.ok(existsSync(new URL(`models/${id}.json`, place)), `${id} has no drawing`);
    const m = json(`models/${id}.json`);
    // Each corner is stored as its distance from the one before, in decimeters
    let y = 0, top = 0;
    m.corners.forEach((d, i) => { if (i % 3 === 1) { y += d / 10; top = Math.max(top, y); } });
    assert.equal(m.building, building);
    assert.ok(Math.hypot((m.at[0] - lat) * 111320, (m.at[1] - lon) * 82750) < 30, `${id} stands ${m.at}`);
    assert.ok(top >= low && top <= high, `${id} is ${top} m tall`);
  }
});

test("the plain blocks under the drawings are gone, and the tour goes to all five", () => {
  const scene = json("scene.json"), ids = new Set(FIVE.map((f) => f[1])), facts = json("facts.json"), tour = json("place.json").landmarks;
  assert.deepEqual(scene.buildings.filter(([id]) => ids.has(id)).map(([id]) => id), []);
  assert.deepEqual((scene.parts ?? []).filter((p) => ids.has(p[9])).length, 0);
  assert.deepEqual(tour.map((l) => l.id).sort(), [...ids].sort());
  for (const id of ids) assert.ok(facts[id]?.name, `${id} has no name`);
  assert.ok(!tour.some((l) => l.shape), "all five are buildings on the map, so none needs a shape");
});

test("the ruined Castle of Montjuïc follows its hillside, so the hill doesn't come up through it", () => {
  const m = json("models/castell-de-montjuic.json"), under = groundFrom(json("scene.json").hills), { center } = json("place.json"), east = 111320 * Math.cos((center[0] * Math.PI) / 180);
  const ground = (lat, lon) => under([(lon - center[1]) * 2 * east, (lat - center[0]) * 2 * 111320]), zero = ground(...m.at), p = [0, 0, 0], over = [];
  assert.equal(m.building, "w226118430");
  m.corners.forEach((d, i) => { p[i % 3] += d / 10; if (i % 3 === 2) over.push(zero + p[1] - ground(m.at[0] + p[2] / 111320, m.at[1] + p[0] / east)); });
  // Each corner is a foot in the ground or the top of a wall: 4 m over it in the castle, 2 m in its outworks
  const tops = over.filter((h) => h > 0);
  assert.ok(tops.length > 60, `${tops.length} tops`);
  for (const h of over) assert.ok(Math.abs(h - 4) < 0.5 || Math.abs(h - 2) < 0.5 || Math.abs(h + 1.5) < 0.5, `${h.toFixed(1)} m over the ground`);
  assert.ok(json("facts.json").w226118430.name);
  // Its two ravelins and the covered way around them have no roofs either
  const ruin = ["w226118430", "w305160230", "w305160235", "w305160240"];
  assert.deepEqual(json("scene.json").buildings.map(([id]) => id).filter((id) => ruin.includes(id)), []);
});

test("the castle has walls along its outline only, and none across its ground or in the air between its bastions", () => {
  const m = json("models/castell-de-montjuic.json"), p = [0, 0, 0], at = [], tops = [], walls = [];
  m.corners.forEach((d, i) => { p[i % 3] += d / 10; if (i % 3 === 2) at.push([...p]); });
  for (const [, , ...list] of m.faces) for (let i = 0; i < list.length; i += 3) {
    const t = list.slice(i, i + 3).map((k) => at[k]), [a, b, c] = t, flat = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]);
    if (Math.abs(flat) > 1e-6) tops.push(t);
    // A wall has one corner right above another. A crumb of the ground that is thinner than the map's decimeters has not
    else if ([[a, b], [b, c], [c, a]].some(([g, h]) => Math.hypot(g[0] - h[0], g[2] - h[2]) < 0.01 && Math.abs(g[1] - h[1]) > 1)) { const [q, r] = [[a, b], [b, c], [c, a]].toSorted((g, h) => Math.hypot(h[0][0] - h[1][0], h[0][2] - h[1][2]) - Math.hypot(g[0][0] - g[1][0], g[0][2] - g[1][2]))[0]; walls.push([q, r]); }
  }
  /** The height of the ruin at a spot, or nothing. */
  const high = (x, z) => { for (const [a, b, c] of tops) { const all = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]), v = ((x - a[0]) * (c[2] - a[2]) - (z - a[2]) * (c[0] - a[0])) / all, w = ((b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])) / all; if (v >= 0 && w >= 0 && v + w <= 1) return a[1] + v * (b[1] - a[1]) + w * (c[1] - a[1]); } };
  assert.ok(tops.length > 100 && walls.length > 100, `${tops.length} tops, ${walls.length} walls`);
  const wrong = walls.filter(([a, b]) => {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]); if (long < 1) return false;
    const [u, v] = [((b[2] - a[2]) / long) * 0.3, ((a[0] - b[0]) / long) * 0.3], [x, z] = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2], [g, h] = [high(x + u, z + v), high(x - u, z - v)];
    return (g === undefined && h === undefined) || Math.abs(g - h) < 1;
  });
  assert.equal(wrong.length, 0, `${wrong.length} of ${walls.length} walls stand off the outline`);
});

test("the red bridge is walked on the map's own path, which stays out of sight under the drawing", () => {
  const scene = json("scene.json"), { center } = json("place.json"), { road } = json("models/peixateries-velles.json"), east = 111320 * Math.cos((center[0] * Math.PI) / 180);
  const [a, b] = road.ends.map(([lat, lon]) => [(lon - center[1]) * 2 * east, (lat - center[0]) * 2 * 111320]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const over = scene.decks.flatMap((d, i) => { for (let k = 1; k + 5 < d.length; k += 3) { const [x, y, u, v] = [d[k], d[k + 1], d[k + 3], d[k + 4]], t = Math.max(0, Math.min(1, ((mid[0] - x) * (u - x) + (mid[1] - y) * (v - y)) / ((u - x) ** 2 + (v - y) ** 2))); if (Math.hypot(x + (u - x) * t - mid[0], y + (v - y) * t - mid[1]) < 6) return [[i, d[k + 2] + (d[k + 5] - d[k + 2]) * t]]; } return []; });
  assert.equal(over.length, 1, "one path crosses there");
  assert.equal(scene.deckPaths?.[over[0][0]], "model");
  assert.ok(Math.abs(over[0][1] / 2 - road.height) < 0.15, `${over[0][1] / 2} m, and the footway is at ${road.height}`);
});
