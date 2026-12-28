import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { openNow, readHours } from "../src/engine/explore/hours.ts";
import { EACH, isOpen, minuteIn, openLights, sortOf } from "../src/engine/open.ts";
import { ENOUGH, planLights, spansOf } from "../src/engine/open-plan.ts";

const HOURS = ["Mo-Fr 08:00-20:00; Sa 09:00-18:30; Su off", "Mo-Th 17:00-02:00; Fr,Sa 17:00-03:00", "Su 20:00-02:00; Mo 02:00-04:00", "11:00-14:00,17:00-22:00", "00:00-12:00,12:00-24:00", "24/7", "Su 22:00-06:00", "Sa 10:30-15:00, 15:00-16:00, 16:00-23:00"];
test("a light is on exactly while its shop's page says it is open", () => {
  for (const text of HOURS) {
    const week = readHours(text), spans = spansOf(week);
    for (let m = 0; m < 7 * 1440; m += 5) assert.equal(isOpen(spans, m), openNow(week, [Math.floor(m / 1440), m % 1440]).open, `${text}, minute ${m}`);
  }
});
test("the clock is the place's own", () => assert.equal(minuteIn("Asia/Tokyo", new Date("2026-12-27T15:30:00Z")), 30));
test("a bar, a cafe and a shop each have a color", () => assert.deepEqual(["bar", "cafe", "books"].map(sortOf), [2, 1, 0]));

/** A street with a row of blocks along it, each with one shop. */
const town = (n, hours) => {
  const step = 60, center = [0, 0], deg = 2 * 111320;
  return [
    { reach: 5000, buildings: Array.from({ length: n }, (_, i) => [`w${i + 1}`, 20, i * step, 0, i * step + 40, 0, i * step + 40, 40, i * step, 40]), stadiums: [], roads: [[8, -100, -24, n * step, -24]] },
    { timeZone: "Europe/London", shops: Array.from({ length: n }, (_, i) => ({ id: `n${i}`, kind: "pub", name: "Pub", hours: hours(i), at: [6 / deg, (i * step + 20) / deg] })) }, center,
  ];
};
test("every shop with known hours gets a light on the street side of its wall", () => {
  const n = ENOUGH + 10, file = planLights(...town(n, (i) => (i < ENOUGH + 5 ? (i % 2 ? "Mo-Su 18:00-23:00" : "Mo-Su 09:00-17:00") : i % 2 ? undefined : "by appointment")));
  assert.equal(file.shops.length / EACH, ENOUGH + 5);
  assert.equal(file.zone, "Europe/London");
  assert.equal(file.weeks.length, 2);
  for (let i = 0; i < file.shops.length; i += EACH) {
    const [, south, turn, sort] = file.shops.slice(i, i + EACH);
    assert.ok(Math.abs(south) <= 1 && Math.abs(turn) < 1 && sort === 2, `${south} ${turn}`);
  }
  const lights = openLights(file, () => 0, { uNight: { value: 1 }, uFar: { value: 6000 }, uScale: { value: 1 } }), at = (time) => { lights.follow(new Date(`2026-12-28T${time}:00Z`)); return lights.count(); };
  assert.equal(at("10:00"), Math.ceil((ENOUGH + 5) / 2));
  assert.equal(at("19:00"), Math.floor((ENOUGH + 5) / 2));
  assert.equal(at("03:00"), 0);
  lights.dispose();
});
test("a town with few known hours keeps the light it had", () => assert.equal(planLights(...town(ENOUGH - 1, () => "24/7")), null));
test("a real city lights up in the evening and goes dark at night", () => {
  const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/nl/amsterdam/${f}`, import.meta.url), "utf8")), file = planLights(read("scene.json"), read("street.json"), read("place.json").center), n = file.shops.length / EACH;
  const lights = openLights(file, () => 0, { uNight: { value: 1 }, uFar: { value: 6000 }, uScale: { value: 1 } }), at = (date) => { lights.follow(new Date(date)); return lights.count() / n; };
  assert.ok(n > 3000);
  assert.ok(at("2026-12-26T19:00:00Z") > 0.3);
  assert.ok(at("2026-12-28T03:30:00Z") < 0.08);
  lights.dispose();
});
