import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import surrey from "../src/builder/cities/ca-surrey.mjs";
import { blueLakesIn } from "../src/builder/records.mjs";

test("Surrey's own file covers its map", () => {
  const [s, w, n, e] = surrey.box;
  for (const [lat, lon] of [[49.1486, -122.9098], [49.2294, -122.7862]]) assert.ok(lat > s && lat < n && lon > w && lon < e);
  assert.equal(surrey.trees.every, true);
  assert.equal(blueLakesIn([(s + n) / 2, (w + e) / 2]), false);
});

test("Port Mann Bridge's road has its measured heights, and no other road does", () => {
  const KX = 111320 * Math.cos(49.189 * Math.PI / 180), exact = ({ lat, lon }) => [(lon + 122.848) * KX * 2, (lat - 49.189) * 111320 * 2];
  const { roads } = JSON.parse(readFileSync(new URL("../src/builder/cities/ca-surrey-decks.json", import.meta.url))), low = -5, at = surrey.roadSurvey({ exact }, low);
  for (const [id, line] of Object.entries(roads)) {
    const [lat, lon, up] = line[1], [x, y] = exact({ lat, lon }).map((v) => v / 2);
    assert.ok(Math.abs(at(id, x, y) - (up - low)) < 0.01, id);
    assert.equal(at(id, x + 500, y), undefined);
    assert.equal(at("1", x, y), undefined);
  }
  assert.ok(Math.max(...roads["270786062"].map((r) => r[2])) > 50, "it arches high over the river");
});
