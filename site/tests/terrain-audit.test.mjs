import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { project } from "../../packages/opencities/src/builder/geo.mjs";
import { ROOF } from "../../packages/opencities/src/engine/parts.ts";
import { auditTerrain } from "../scripts/terrain-audit.mjs";

const place = { center: [51, 0] };
const box = (x0, y0, x1, y1) => [x0, y0, x1, y0, x1, y1, x0, y1].map((v) => 2 * v);
const tall = box(-10, -10, 10, 10);
const part = (top, base, roof, rise, turn, id, ring = tall, group = 1) => [2 * top, 2 * base, roof, 2 * rise, turn, 4, "", "", group, id, ...ring];
const hills = (surface) => {
  const steps = [];
  let last = 0;
  for (let z = -30; z <= 30; z++) for (let x = -30; x <= 30; x++) {
    const up = Math.round(surface(x, z) * 10);
    steps.push(up - last);
    last = up;
  }
  return { half: 30, across: 61, steps };
};
const audit = (surface, { buildings = [], parts = [], ...rest } = {}) =>
  auditTerrain({ scene: { buildings, parts, hills: hills(surface) }, place, ...rest });

test("normal downhill foundations are not roof intersections; prolonged deep contact is actionable", () => {
  const buildings = [["w1", 12, ...tall], [0, 6, ...tall]];
  const { findings } = audit((x) => x / 2, { buildings });
  assert.equal(findings.length, 1);
  const [hit] = findings;
  assert.deepEqual([hit.layer, hit.row, hit.id, hit.kind], ["buildings", 1, null, "localized"]);
  assert.ok(hit.buriedMeters > 20 && hit.buriedMeters < 28);
  assert.equal(hit.depthMeters, 2);
});

test("a sampled wall-side bank needs support from the surrounding grade", () => {
  const buildings = [["w1", 4, ...tall]];
  const bump = (x, z) => x === 10 && Math.abs(z) < 6 ? 3 : 0;
  assert.equal(audit(bump, { buildings }).findings.length, 0);
  const bank = (x, z) => x >= 10 && Math.abs(z) < 6 ? 4 : 0;
  const [hit] = audit(bank, { buildings }).findings;
  assert.equal(hit.kind, "localized");
  assert.equal(hit.depthMeters, 2);
});

test("a shed roof uses its actual downhill eave, not its ridge or a flat low roof", () => {
  const terrain = (x) => x / 2;
  const fallingWest = part(9, 0, ROOF.slope, 7, 270, "w1");
  const fallingEast = part(9, 0, ROOF.slope, 7, 90, "w1");
  assert.deepEqual(audit(terrain, { parts: [fallingWest] }).findings, []);
  const [hit] = audit(terrain, { parts: [fallingEast] }).findings;
  assert.equal(hit.kind, "localized");
  assert.ok(hit.depthMeters >= 3 && hit.depthMeters < 4);
});

test("a bank beyond the wall can bury the rendered roof overhang", () => {
  const shed = part(5, 0, ROOF.slope, 3, 90, "w1");
  const [hit] = audit((x) => x > 10 ? 10 : 0, { parts: [shed] }).findings;
  assert.equal(hit.id, "w1");
  assert.ok(hit.depthMeters > 2);
});

test("a shared roof seam is not exterior, but a stepped edge above a lower section is", () => {
  const west = part(2, 0, 0, 0, 0, "w1", box(-20, -10, 0, 10));
  const east = part(2, 0, 0, 0, 0, "w1", box(0, -10, 20, 10));
  const bank = (x, z) => Math.abs(x) < 2 && Math.abs(z) < 8 ? 7 : 0;
  assert.deepEqual(audit(bank, { parts: [west, east] }).findings, []);
  const high = [...east];
  high[0] = 8;
  const { findings } = audit(bank, { parts: [west, high] });
  assert.deepEqual(findings.map((hit) => hit.row), [1]);
});

test("sections share a footing, but underground rows and marked IDs are not reported", () => {
  const parts = [
    part(20, 0, 0, 0, 0, "w1", box(-20, -4, -10, 4)),
    part(2, 0, 0, 0, 0, "w1", box(10, -4, 20, 4)),
    part(-1, -4, 0, 0, 0, "w2", tall, 2),
    part(1, 0, 0, 0, 0, "w3", tall, 3),
  ];
  const { findings, skippedUnderground } = audit((x) => x / 2, { parts, buried: ["w3"] });
  assert.equal(skippedUnderground, 2);
  assert.equal(findings.length, 1);
  assert.deepEqual([findings[0].id, findings[0].row, findings[0].kind], ["w1", 1, "widespread"]);
  assert.equal(findings[0].roofMeters, 2);
});

test("contributed sections replace the mapped row and an elevated section does not change its footing", () => {
  const { from } = project(place.center);
  const outline = (ring) => ring.filter((_, i) => i % 2 === 0).map((x, i) => {
    const { lat, lon } = from([x, ring[2 * i + 1]]);
    return [lat, lon];
  });
  const buildings = [["w1", 80, ...tall]];
  const sections = [{ top: 2, outline: outline(tall) }, { base: 4, top: 30, outline: outline(box(15, -4, 20, 4)) }];
  const { findings } = audit((x) => x / 2, { buildings });
  assert.deepEqual(findings, []);
  const hit = auditTerrain({
    scene: { buildings, hills: hills((x) => x / 2) }, place,
    buildings: { w1: { id: "w1", name: "not reported", sections } },
  }).findings;
  assert.equal(hit.length, 1);
  assert.deepEqual([hit[0].layer, hit[0].row, hit[0].id, hit[0].roofMeters], ["sections", 0, "w1", 2]);
  assert.ok(!JSON.stringify(hit).includes("not reported"));
});

test("a cut-down court uses its pit floor rather than the uncut terrain", () => {
  const surface = (x) => x / 2, buildings = [["w1", 4, ...tall]];
  const scene = { buildings, hills: hills(surface) }, edge = [[-13, -13], [13, -13], [13, 13], [-13, 13]];
  const { from } = project(place.center), at = ([x, z]) => {
    const { lat, lon } = from([2 * x, -2 * z]);
    return [lat, lon];
  };
  const pits = [{ edge: edge.map(at), floor: [edge.map((p) => [...at(p), 0])] }];
  assert.equal(auditTerrain({ scene, place }).findings.length, 1);
  assert.deepEqual(auditTerrain({ scene, place: { ...place, pits } }).findings, []);
  assert.equal(auditTerrain({ scene: { buildings }, place }).terrain, false);
});

test("the Git reader reports a missing place and still scans the other requested scene", () => {
  const cli = new URL("../scripts/terrain-audit.mjs", import.meta.url);
  const result = spawnSync(process.execPath, ["--experimental-strip-types", fileURLToPath(cli), "--json", "no/not-a-place", "gb/lewes"], { encoding: "utf8" });
  assert.equal(result.status, 1, result.stderr);
  const { ref, places } = JSON.parse(result.stdout);
  assert.match(ref, /^[0-9a-f]{40}$/);
  assert.deepEqual(places[0], { place: "no/not-a-place", error: "No tracked scene.json" });
  assert.equal(places[1].terrain, true);
  assert.ok(Array.isArray(places[1].findings));
});
