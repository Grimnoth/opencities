import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { prepareNeighbors } from "../scripts/continuity.mjs";
import { checkTrips } from "../scripts/neighbor-trips.mjs";

const file = (name) => new URL(`../../${name}`, import.meta.url);
const read = (name) => JSON.parse(readFileSync(file(name)));
const links = read("examples/links.json");
function readMap(id) {
  const folder = links[id] ?? `places/${id}`;
  return { ...read(`${folder}/place.json`), id, link: id in links, folder: fileURLToPath(file(folder)) };
}

test("neighbor trips find both directions across the actual Bay and Delaware bridge maps", async () => {
  const maps = ["us/san-francisco", "connector/bay-bridge", "us/oakland", "us/philadelphia", "us/camden"].map(readMap);
  const { reports } = prepareNeighbors(maps, read("examples/shared-decks.json"));
  assert.equal(reports.length, 3);
  for (const { a, b } of reports) {
    const { trips, warnings, route, gap } = await checkTrips(a, b);
    assert.ok(gap !== null && gap < 0.0001, route);
    assert.equal(trips, 2, `${a.id} / ${b.id}: ${warnings.join("; ")}`);
    assert.deepEqual(warnings, []);
    assert.match(route, /deck.*-?\d+\.\d+, -?\d+\.\d+/i);
  }
});

const point = (x, y = 0) => [y / 111320, x / 111320];
const map = (id, x, reach = 1200, scene = { roads: [] }) => ({ id, center: point(x), reach, scene });

test("an unnamed pair finds a shared road and tests both transitions", async () => {
  const scene = { roads: [[8, -2400, 0, 2400, 0]] };
  const { trips, warnings, route } = await checkTrips(map("a", 0, 1200, scene), map("b", 1400, 1200, scene));
  assert.equal(trips, 2);
  assert.deepEqual(warnings, []);
  assert.match(route, /road.*0\.00000, 0\.\d+/i);
});

test("a geographical fallback reports its limits, and a gap or unreachable map cannot count as a trip", async () => {
  const a = map("a", 0);
  const fallback = await checkTrips(a, map("b", 1400));
  assert.equal(fallback.trips, 2);
  assert.equal(fallback.kind, "geographic");
  assert.match(fallback.warnings.join("; "), /shared road or deck/i);
  for (const b of [map("gap", 3000), map("covered", 0, 400)]) {
    const result = await checkTrips(a, b);
    assert.equal(result.trips, 0);
    assert.match(result.warnings.join("; "), /-?\d+\.\d+, -?\d+\.\d+/);
  }
});

test("an overpass high above the other deck cannot prove a shared crossing", async () => {
  const raised = (id, x, h) => map(id, x, 1200, { roads: [], decks: [[9, -2200, 0, h, 2200, 0, h]] });
  const trip = await checkTrips(raised("a", 0, 24), raised("b", 1400, 48));
  assert.match(trip.route, /geographic/);
  assert.match(trip.warnings.join(" "), /shared road or deck/);
});

test("the Bay and Delaware crossings agree without any hand-entered elevations", async () => {
  const maps = ["us/san-francisco", "connector/bay-bridge", "us/oakland", "us/philadelphia", "us/camden"].map(readMap);
  const { reports } = prepareNeighbors(maps, []);
  for (const { a, b } of reports) {
    const trip = await checkTrips(a, b);
    assert.match(trip.route, /^deck/);
    assert.ok(trip.gap < 0.0001, trip.route);
  }
});

test("a flat map cannot prove a crossing 20 meters above the same local road", async () => {
  const scene = { roads: [[14, -2400, 0, 2400, 0]] };
  const a = { ...map("a", 0, 1200, scene), elevation: 181 };
  const b = { ...map("b", 1400, 1200, scene), elevation: 201 };
  assert.equal((await checkTrips(a, b)).kind, "geographic");
});
