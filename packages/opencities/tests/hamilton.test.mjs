import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

// Before anything is imported, because the folder for downloads is chosen then.
const folder = mkdtempSync(join(tmpdir(), "hamilton-"));
process.env.OPENCITIES_CACHE = folder;
after(() => rmSync(folder, { recursive: true, force: true }));

test("a tile of a survey that was cut off is asked for again and never kept", async () => {
  const { nztm, openSurvey } = await import("../src/builder/newzealand.mjs"), real = globalThis.fetch, wait = globalThis.setTimeout, spot = [-37.8263, 175.2249], [east, north] = nztm(...spot);
  // A survey file of one tile, 512 pixels wide, whose tile is 100 bytes long and lies past the first 64 KB.
  const head = Buffer.alloc(65536), tags = [[256, 3, 1, 512], [257, 3, 1, 512], [259, 3, 1, 34887], [322, 3, 1, 512], [324, 4, 1, 70000], [325, 4, 1, 100], [33550, 12, 3, 1000], [33922, 12, 6, 1100]];
  head.write("II"); head.writeUInt16LE(42, 2); head.writeUInt32LE(8, 4); head.writeUInt16LE(tags.length, 8);
  tags.forEach(([tag, kind, many, value], i) => { const p = 10 + i * 12; head.writeUInt16LE(tag, p); head.writeUInt16LE(kind, p + 2); head.writeUInt32LE(many, p + 4); if (kind === 3) head.writeUInt16LE(value, p + 8); else head.writeUInt32LE(value, p + 8); });
  [1, 1, 0].forEach((v, i) => head.writeDoubleLE(v, 1000 + i * 8)); [0, 0, 0, east - 256, north + 256, 0].forEach((v, i) => head.writeDoubleLE(v, 1100 + i * 8));
  const asked = [], sizes = () => readdirSync(folder).map((f) => statSync(join(folder, f)).size);
  globalThis.setTimeout = (f) => wait(f, 0);
  globalThis.fetch = async (_, { headers: { Range } }) => { if (/bytes=0-/.test(Range)) return new Response(head, { status: 206 }); asked.push([Range, sizes()]); return new Response(Buffer.alloc(asked.length === 1 ? 40 : 100, 7), { status: 206 }); };
  try {
    // The made-up tile holds no heights, so opening it fails in the end. What counts is what was asked for, and what stayed.
    await openSurvey("hamilton-ground", [spot[0] - 0.0001, spot[1] - 0.0001, spot[0] + 0.0001, spot[1] + 0.0001], 1).catch(() => {});
    assert.deepEqual(asked.map(([range]) => range), ["bytes=70000-70099", "bytes=70000-70099"]);
    assert.ok(!asked[1][1].includes(40), "the piece that was cut off isn't kept");
    assert.ok(sizes().includes(100), "the whole one is");
  } finally { globalThis.fetch = real; globalThis.setTimeout = wait; }
});

test("only Hamilton uses Hamilton's photos", async () => {
  const { photoKey, photosAt } = await import("../src/builder/ground.mjs");
  assert.equal(photoKey("nz", [-37.807, 175.262]), "hamilton");
  assert.match(photosAt("nz", [-37.807, 175.262]).source.url, /hamilton_2025_0\.05m/);
  assert.equal(photoKey("nz", [-44.67, 167.92]), "nz", "Milford Sound");
  assert.equal(photoKey("nz", [-36.85, 174.76]), "auckland", "Auckland");
});

test("each survey has an address of its own, and roofs and trees share one credit", async () => {
  const { GROUND, HAMILTON_PHOTO, SURFACE } = await import("../src/builder/hamilton.mjs"), { default: hamilton } = await import("../src/builder/cities/nz-hamilton.mjs");
  assert.equal(new Set([GROUND, SURFACE, HAMILTON_PHOTO.source].map((s) => s.url)).size, 3);
  assert.deepEqual(hamilton.source, hamilton.trees.source);
  assert.equal(hamilton.trees.positionsOnly, true, "species come from OpenStreetMap");
});

test("people stand on the steps as they are drawn, in the Italian garden and before the temple", async () => {
  const { groundOf } = await import("../src/engine/hills.ts"), { pavedOn } = await import("../src/engine/explore/collide.ts"), { NORTH, northAt } = await import("../../../site/scripts/art/hamilton-parts.mjs"), { L, SEA, SPOT, walkZ } = await import("../../../site/scripts/art/hamilton-temple-plan.mjs");
  const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/nz/hamilton/${f}`, import.meta.url), "utf8")), { hills, floors } = read("scene.json"), { center: [lat0, lon0] } = read("place.json"), on = pavedOn(groundOf(hills), floors), wide = 111320 * Math.cos((lat0 * Math.PI) / 180);
  const at = ([lat, lon], [x, y]) => on((lon - lon0) * wide + x, -((lat - lat0) * 111320 + y)) + (hills.low ?? 0), turn = (5.3 * Math.PI) / 180;
  for (const [i, way] of [-1, 1].entries()) for (let far = 0; far <= NORTH.run * NORTH.steps + 1; far += 0.29) for (const b of [18, 18.7, 19.4]) {
    const a = NORTH.from[i] + way * far, up = at([-37.807086, 175.302759], [a * Math.cos(turn) + b * Math.sin(turn), b * Math.cos(turn) - a * Math.sin(turn)]);
    assert.ok(Math.abs(up - northAt(a)) < 0.25, `the garden's steps at ${a.toFixed(1)}, ${b}: ${up.toFixed(2)} instead of ${northAt(a).toFixed(2)}`);
  }
  for (const u of [-8.58, 8.4]) for (let v = 35.8; v < 88; v += 0.4) { const up = at(SPOT, L(u, v)) - SEA; assert.ok(Math.abs(up - walkZ(v)) < 0.3, `the temple's walk at ${u}, ${v.toFixed(1)}: ${up.toFixed(2)} instead of ${walkZ(v).toFixed(2)}`); }
});
