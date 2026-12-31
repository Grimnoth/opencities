import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chicagoCoach } from "../src/engine/chicago-trains.ts";

const rails = JSON.parse(readFileSync(new URL("../../../places/us/chicago/rails.json", import.meta.url), "utf8"));
const green = rails.cars["metro #009b3a cab"];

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
