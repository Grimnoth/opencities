import assert from "node:assert/strict";
import test from "node:test";
import { hoursOf, reportAt } from "../src/lib/weather.ts";

const step = (time, symbol_code, cloud_area_fraction, air_temperature = 12) => ({ time, data: { instant: { details: { cloud_area_fraction, air_temperature } }, next_1_hours: { summary: { symbol_code } } } });
const hours = (...steps) => hoursOf({ properties: { timeseries: steps } }), one = (...s) => hours(step("2026-12-30T06:00:00Z", ...s))[0][1];

test("reads the sky from MET Norway's symbols", () => {
  assert.deepEqual(one("clearsky_day", 0), { sky: null, clouds: 0 });
  assert.deepEqual(one("cloudy", 97.7), { sky: null, clouds: 0.977 });
  assert.deepEqual(one("fog", 20), { sky: null, clouds: 1 });
  assert.equal(one("lightrainshowersandthunder_night", 80).sky, "rain");
  assert.equal(one("heavysnowshowers_polartwilight", 80).sky, "snow");
  assert.equal(one("sleet", 100, 2).sky, "rain");
  assert.equal(one("sleet", 100, -1).sky, "snow");
});
test("takes the hour that it is now", () => {
  const h = hours(step("2026-12-30T06:00:00Z", "rain", 100), step("2026-12-30T07:00:00Z", "clearsky_day", 0)), at = (t) => reportAt(h, Date.parse(`2026-12-30T${t}:00Z`));
  assert.equal(at("06:59").sky, "rain");
  assert.equal(at("07:00").sky, null);
  // The first hour of a fresh forecast can lie just ahead.
  assert.equal(at("05:30").sky, "rain");
  // An old forecast says nothing about now.
  assert.equal(at("09:30"), null);
});
test("a last step without a symbol is no reason to fail", () => assert.deepEqual(hours({ time: "2026-12-30T06:00:00Z", data: { instant: { details: {} } } })[0][1], { sky: null, clouds: 0.4 }));
