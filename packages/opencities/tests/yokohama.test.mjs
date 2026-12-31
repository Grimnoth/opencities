import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import city from "../src/builder/cities/jp-yokohama.mjs";
import { finerGround } from "../src/builder/finer.mjs";
import { cornersNear, groundFrom, touches } from "../src/builder/yokohama-ground.mjs";

const K = 111320, [LAT, LON] = [35.4168, 139.659], KX = K * Math.cos((LAT * Math.PI) / 180), place = (x, y) => [LAT + y / K, LON + x / KX];
/** Triangles every 5 m, as PLATEAU writes them: latitude, longitude, height. */
const survey = (up, half = 90) => {
  const out = [], corner = (x, y) => { const [a, b] = place(x, y); return `${a.toFixed(8)} ${b.toFixed(8)} ${up(x, y).toFixed(2)}`; };
  for (let y = -half; y < half; y += 5) for (let x = -half; x < half; x += 5) out.push(`<gml:posList>${corner(x, y)} ${corner(x + 5, y)} ${corner(x, y + 5)} ${corner(x, y)}</gml:posList>`);
  return Buffer.from(out.join("\n"));
};
const corners = (file, spots, size = file.length) => { const { take, result } = cornersNear(spots); for (let i = 0; i < file.length; i += size) take(file.subarray(i, i + size)); return result(); };

test("a terrace cut into a hill stays flat to its edge", async () => {
  // Level at 10 m, and a bank up to 24 m that starts 20 m to the east. Heights 32 m apart make a ramp of it.
  const real = (x) => (x < 20 ? 10 : Math.min(24, 10 + (x - 20) * 1.4)), at = groundFrom(corners(survey(real), [[LAT, LON, 80]]));
  const ups = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) ups.push(Math.round(real(c * 32 - 64) * 10));
  const hills = { half: 64, across: 5, low: 0, steps: ups.map((v, n) => v - (n ? ups[n - 1] : 0)) };
  const { fine } = await finerGround(hills, [LAT, LON], [[LAT, LON, 30]], async ([a, b]) => (x, y) => at(a + y / K, b + x / KX));
  assert.ok(fine.squares.length >= 2);
  assert.ok(Math.abs(at(...place(14, 0)) - 10) < 0.5); assert.ok(Math.abs(at(...place(40, 0)) - 24) < 1);
});

test("corners are found however the file is cut, and only near the spots", () => {
  const file = survey((x, y) => 20 + x / 10 + y / 20), whole = corners(file, [[LAT, LON, 30]]);
  assert.ok(whole.length > 100 && whole.length < 200, `${whole.length}`);
  for (const size of [7, 61, 5000]) assert.deepEqual(corners(file, [[LAT, LON, 30]], size), whole);
  assert.ok(whole.every(([a, b]) => Math.hypot((a - LAT) * K, (b - LON) * KX) <= 30));
});

test("ground that nobody measured is unknown, not zero", () => {
  const at = groundFrom(corners(survey(() => 12), [[LAT, LON, 30]]));
  assert.equal(at(...place(0, 0)), 12); assert.equal(at(...place(70, 0)), undefined); assert.equal(groundFrom([])(LAT, LON), undefined);
  assert.deepEqual(corners(Buffer.from(`<gml:posList>${LAT} ${LON} -9999 ${LAT} ${LON} -9999 ${LAT} ${LON} -9999 ${LAT} ${LON} -9999</gml:posList>`), [[LAT, LON, 30]]), []);
});

test("only the files that hold a spot are read", () => {
  // The first digits are a map sheet of 5 by 7.5 minutes, and the pair after the year a quarter of it.
  const file = (name) => `https://example.com/udx/dem/${name}_op.gml`;
  assert.ok(touches(file("533914_dem_6697"), [35.45, 139.55, 50])); assert.ok(!touches(file("533915_dem_6697"), [35.45, 139.55, 50]));
  assert.ok(touches(file("533914_dem_6697_00"), [35.43, 139.52, 50])); assert.ok(!touches(file("533914_dem_6697_55"), [35.43, 139.52, 50]));
  assert.ok(touches(file("533914_dem_6697_05"), [35.43, 139.60, 50])); assert.ok(touches(file("533914_dem_6697_50"), [35.48, 139.52, 50]));
  // A spot on the line between two sheets needs both.
  assert.ok(["533914_dem_6697", "533915_dem_6697"].every((n) => touches(file(n), [35.45, 139.625, 50])));
  assert.ok(touches(file("a-new-name"), [35.45, 139.55, 50]));
});

test("every finer spot is inside the city's box", () => {
  const [s, w, n, e] = city.box; assert.ok(city.finer.spots.length);
  for (const [a, b, r] of city.finer.spots) assert.ok(a > s && a < n && b > w && b < e && r >= 20 && r <= 200, `${a}, ${b}`);
});

test("the Marine Tower's old lamp room isn't left inside its model", () => {
  // The map has it as a building of its own from 80 to 88 m, so it hung there in the air.
  const { replaces } = JSON.parse(readFileSync(new URL("../../../places/jp/yokohama/models/yokohama-marine-tower.json", import.meta.url)));
  assert.ok(replaces.includes("w319050351"));
});

test("the shapes drawn in code are credited, also after a new build", () => {
  const { sources } = JSON.parse(readFileSync(new URL("../../../places/jp/yokohama/place.json", import.meta.url)));
  assert.equal(sources.filter((s) => s.name === "OpenCities, original landmark shapes").length, 1);
});
