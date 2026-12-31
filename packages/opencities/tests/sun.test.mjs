import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLight, HOURS } from "../src/engine/light.ts";
import { hourAt, moonAt, moved, nightAt, overcast, sunAt } from "../src/engine/sun.ts";

const near = (got, high, way, name) => { assert.ok(Math.abs(got.high - high) < 0.3, `${name}: ${got.high}`); if (way !== null) assert.ok(Math.abs(((got.way - way + 540) % 360) - 180) < 0.6, `${name}: ${got.way}`); };
test("the sun stands where geometry says it must", () => {
  // At local noon on a solstice or equinox its height is 90 degrees minus the latitude, plus or minus the tilt of the earth.
  near(sunAt(new Date("2026-06-21T12:02:00Z"), 51.48, 0), 90 - 51.48 + 23.44, 180, "Greenwich in June");
  near(sunAt(new Date("2026-12-21T11:58:00Z"), 51.48, 0), 90 - 51.48 - 23.44, 180, "Greenwich in December");
  near(sunAt(new Date("2026-12-21T01:53:20Z"), -33.87, 151.21), 90 - 33.87 + 23.44, 0, "Sydney looks north to it");
  near(sunAt(new Date("2026-03-20T12:07:30Z"), 0, 0), 90, null, "the equator in March");
  // It rises in the east and sets in the west.
  near(sunAt(new Date("2026-03-20T06:07:30Z"), 0, 0), 0, 90, "sunrise");
  near(sunAt(new Date("2026-03-20T18:07:30Z"), 0, 0), 0, 270, "sunset");
});
test("the light changes smoothly all day long, in every season and on both halves of the earth", () => {
  for (const lat of [-34, 1, 21, 60, 69]) for (const day of ["2026-03-20", "2026-06-21", "2026-12-21"]) {
    let last = null;
    for (let m = 0; m < 1440; m += 4) {
      const sun = sunAt(new Date(Date.parse(`${day}T00:00:00Z`) + m * 60000), lat, 0), h = hourAt(sun), [x, up, z] = h.sun;
      assert.match(h.sky + h.mid + h.horizon + h.storm, /^(#[\da-f]{6}){4}$/);
      assert.ok(up / Math.hypot(x, up, z) > 0.35 && up / Math.hypot(x, up, z) < 0.99, "shadows stay short, and have a direction");
      assert.ok([...h.beam, ...h.shade, h.night, h.dark].every((v) => Number.isFinite(v) && v >= 0));
      if (last) assert.ok(Math.abs(h.night - last.night) < 0.12 && Math.abs(h.shade[0] - last.shade[0]) < 0.12, `${lat} ${day} ${m}`);
      last = h;
    }
  }
});
test("named times of day are what the real sun gives at that height", () => {
  assert.equal(hourAt({ high: -30, way: 10 }), HOURS.night);
  assert.deepEqual(hourAt({ high: 70, way: 180 }).beam, HOURS.noon.beam);
  assert.deepEqual(hourAt({ high: 4, way: 250 }).beam, HOURS.sunset.beam);
  assert.deepEqual(hourAt({ high: 4, way: 100 }).beam, HOURS.sunrise.beam);
});
test("a sun that creeps never fades out, and one that jumps does", () => {
  const { uniforms: u, set, settle } = buildLight();
  let turns = 0;
  const step = () => settle(0.1, 0, () => turns++), a = { high: 30, way: 200 }, b = { high: 29.5, way: 201 };
  set(hourAt(a)); for (let i = 0; i < 60; i++) step();
  assert.equal(turns, 1);
  const bright = u.uBeam.value.x;
  assert.ok(moved(a, b) < 3);
  set(hourAt(b)); step();
  assert.equal(turns, 2);
  assert.ok(Math.abs(u.uBeam.value.x - bright) < 0.02);
  set(HOURS.night); step(); step();
  assert.ok(u.uBeam.value.x < bright * 0.9);
});
test("only a nearly closed sky turns gray", () => {
  assert.deepEqual([null, 0, 0.5, 0.75].map(overcast), [0, 0, 0, 0]);
  assert.ok(overcast(0.9) > 0.3 && overcast(1) === 0.8);
});
const ball = (lamp, disc) => { const size = Math.hypot(...disc) * Math.hypot(...lamp); return (1 - (lamp[0] * disc[0] + lamp[1] * disc[1] + lamp[2] * disc[2]) / size) / 2; };
test("the moon is where the almanac says, and as full", () => {
  // Total eclipses put the moon in front of the sun, or right across from it: April 8, 2024 in Mazatlán, and March 14, 2025.
  const eclipse = new Date("2024-04-08T18:09:00Z"), dark = new Date("2025-03-14T06:59:00Z");
  assert.ok(moved(sunAt(eclipse, 23.24, -106.42), moonAt(eclipse, 23.24, -106.42)) < 0.6);
  assert.ok(moved(sunAt(dark, 0, 0), moonAt(dark, 0, 0)) > 178);
  // Quarters: first on January 6, 2025 at 23:56 and last on January 21 at 20:31.
  for (const [day, side] of [["2025-01-06T23:56:00Z", -1], ["2025-01-21T20:31:00Z", 1]]) {
    const night = nightAt(new Date(day)), share = ball(night.lamp, night.disc);
    assert.ok(Math.abs(share - 0.5) < 0.02, `${day}: ${share}`);
    assert.equal(Math.sign(night.lamp[0]), side, "a growing moon is lit from the west, a shrinking one from the east");
  }
  assert.ok(ball(nightAt(dark).lamp, HOURS.night.disc) > 0.99);
  assert.ok(ball(nightAt(eclipse).lamp, HOURS.night.disc) < 0.01);
});
test("a live night has the real moon, or none", () => {
  const full = hourAt({ high: -40, way: 0 }, { high: 40, way: 180 }), none = hourAt({ high: -40, way: 0 }, { high: -20, way: 90 });
  assert.ok(full.disc[1] > 0.6 && ball(full.lamp, full.disc) > 0.99);
  assert.ok(none.disc[1] < 0 && none.glare.every((v) => v === 0));
  assert.deepEqual([none.beam, none.shade], [HOURS.night.beam, HOURS.night.shade], "streets stay as light as they were");
  // The moon's light never comes from below, or from so low that shadows cross the city.
  assert.ok(hourAt({ high: -40, way: 0 }, { high: 2, way: 90 }).sun[1] > 0.4);
});
