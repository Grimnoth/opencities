import assert from "node:assert/strict";
import test from "node:test";
import { addRecords } from "../src/builder/records.mjs";

test("Ankara drops the stray w397750660 roof part on rebuild without affecting neighbors", async () => {
  const center = [39.922, 32.854];
  const box = [39.88, 32.80, 39.96, 32.91];
  const buildings = [
    { type: "way", id: 397750660, tags: { building: "yes", height: "25", min_height: "22" } },
    { type: "way", id: 28241512, tags: { building: "yes", name: "Anıtkabir" } },
  ];
  const drawn = [
    { type: "way", id: 397750660, tags: { "building:part": "yes", height: "25", min_height: "22" } },
    { type: "relation", id: 397750660, tags: { "building:part": "yes" } },
    { type: "way", id: 6276462, tags: { "building:part": "yes" } },
  ];

  const credit = await addRecords(buildings, center, box, "tr", () => {}, drawn);

  assert.equal(credit, null);
  assert.deepEqual(buildings.map((e) => `${e.type}/${e.id}`), ["way/28241512"]);
  assert.deepEqual(drawn.map((e) => `${e.type}/${e.id}`), ["relation/397750660", "way/6276462"]);
});
