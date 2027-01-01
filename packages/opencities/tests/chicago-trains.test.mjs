import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chicagoCoach } from "../src/engine/chicago-trains.ts";
import { buildRails, lineOf } from "../src/engine/rails.ts";
import { fencesOf } from "../src/engine/explore/fences.ts";

const rails = JSON.parse(readFileSync(new URL("../../../places/us/chicago/rails.json", import.meta.url), "utf8"));
const green = rails.cars["metro #009b3a cab"];

test("Canal Street's four converging leads have one clear opening under the retaining wall", async () => {
  const center = [41.88639671, -87.61990991];
  const tracks = rails.tracks.filter(([kind, x, north]) => kind >= 8 && Math.abs(x + 16350) < 60 && Math.abs(north - 780) < 3);
  assert.equal(tracks.length, 4);
  const approaches = rails.tracks.filter((t) => t[0] < 2 && lineOf(t, 1).some((p) => tracks.some((q) => q[1] === p.x * 10 && q[2] === -p.z * 10)));
  assert.equal(approaches.length, 4);
  const roads = [[9, -3321, 266, -3321, 326, -3326, 465], [9, -3314, 94, -3321, 266]];
  const data = { tracks: [...approaches, ...tracks], platforms: [], cars: {}, trains: {}, routes: [], trips: [], period: 120 };
  const made = await buildRails(data, () => 0, { defines: {}, uniforms: {} }, async () => {}, "us", { flat: true, color: "#ffffff" }, { id: "us/chicago", center, roads });
  try {
    const walls = made.group.children.find((m) => m.geometry?.attributes.aRise);
    const { position, normal, aAbout } = walls.geometry.attributes;
    const front = [];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      if (z < -77.9 && y > 4 && normal.getZ(i) < -0.9 && aAbout.getY(i) === 1800) front.push(x);
      if (z > -86 && z < -72 && x > -1639 + (z + 78) * 0.65 && x < -1631 + (z + 78) * 0.55) {
        assert.ok(y > 2.4 || y < -1, `obstruction at ${x}, ${y}, ${z}`);
      }
    }
    assert.equal(new Set(front).size, 2, "only the two outside jambs");
    const file = JSON.parse(readFileSync(new URL("../../../places/us/chicago/fences.json", import.meta.url), "utf8"));
    const [wall] = fencesOf({ fences: file.fences.filter(([id]) => id === "w685519763") }, ([lat, lon]) => [(lon - center[1]) * 111320 * Math.cos(center[0] * Math.PI / 180), (center[0] - lat) * 111320], "us/chicago");
    assert.ok(wall.lines.every((l) => l.every(([x, z], i) => !i || Math.abs(z + 78) > 1 || Math.min(x, l[i - 1][0]) > -1631 || Math.max(x, l[i - 1][0]) < -1639)));
  } finally { made.dispose(); }
});

test("Green Line cab and middle cars use unstriped stainless steel without changing their shape", () => {
  for (const kind of ["metro #009b3a cab", "metro #009b3a mid"]) {
    const coach = rails.cars[kind], before = structuredClone(coach), painted = chicagoCoach(kind, coach);
    assert.notStrictEqual(painted, coach);
    assert.deepEqual(coach, before, "the generated car remains untouched");
    assert.deepEqual([painted.long, painted.nose, painted.look], [coach.long, coach.nose, coach.look]);
    assert.deepEqual(painted.paint, ["#bfc4c7", "#adb5b8", "#3b4147", "#9da3a7"]);
    assert.equal(painted.low, undefined);
    assert.equal(painted.front, undefined);
    assert.equal(painted.doors, "#aab0b4");
    assert.ok(!painted.paint.includes("#009b3a"));
    assert.notStrictEqual(painted.paint, coach.paint);
  }
});

test("all mapped CTA lines get their fleet's appearance, not their route-color paint", () => {
  const fleets = {
    "#009b3a": "5000", "#522398": "5000", "#c60c30": "5000", "#e27ea6": "5000",
    "#62361b": "3200", "#f9461c": "3200", "#00a1de": "7000",
  };
  const mapped = Object.entries(rails.cars).filter(([kind]) => kind.startsWith("metro "));
  assert.equal(mapped.length, Object.keys(fleets).length * 2);
  for (const [kind, original] of mapped) {
    const [, color, end] = /^metro (#[0-9a-f]{6}) (cab|mid)$/.exec(kind);
    assert.ok(fleets[color], `unexpected CTA line: ${kind}`);
    const painted = chicagoCoach(kind, original);
    assert.ok(painted.paint.every((c) => c !== color), kind);
    assert.notEqual(painted.doors, color, kind);
    assert.equal(painted.low, undefined, kind);
    assert.equal(painted.long, original.long, kind);
    assert.equal(painted.nose, original.nose, kind);
    if (fleets[color] === "5000") assert.deepEqual(painted.paint, chicagoCoach("metro #009b3a cab", green).paint);
    if (fleets[color] === "3200") assert.notDeepEqual(painted.paint, chicagoCoach("metro #009b3a cab", green).paint);
    if (fleets[color] === "7000") assert.equal(painted.front, end === "cab" ? "#1889c9" : undefined);
    else assert.equal(painted.front, undefined);
  }
});

test("commuter, intercity and unknown kinds are left alone", () => {
  for (const kind of ["hauled #236214 cab", "hauled #fae218 loco", "local cab", "metro #abcdef cab", "metro #009b3a extra"]) {
    const coach = rails.cars[kind] ?? { ...green, front: "#123456" };
    assert.strictEqual(chicagoCoach(kind, coach), coach, kind);
  }
});
