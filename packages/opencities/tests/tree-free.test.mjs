import assert from "node:assert/strict";
import { test } from "node:test";
import { buildScene } from "../src/builder/scene.mjs";

const center = [43.6, 1.44], tree = (id, lat, lon) => ({ type: "node", id, lat, lon, tags: { natural: "tree" } });

test("a square that a city keeps free of trees has none, from the city's list or the map", () => {
  const map = { buildings: [], parts: [], ground: [tree(1, 43.6001, 1.4401), tree(2, 43.6031, 1.4401)] }, planted = [{ lat: 43.6002, lon: 1.4402, tall: 8, shape: 0 }, { lat: 43.6032, lon: 1.4402, tall: 8, shape: 0 }];
  const count = (treeless) => buildScene({ center, reach: 900, kind: "city", map: structuredClone(map), planted: structuredClone(planted), neatTrees: true, treeless }).counts.mappedTrees;
  assert.equal(count([]), 4);
  assert.equal(count([[43.5995, 1.4395, 43.6005, 1.4405]]), 2);
});
