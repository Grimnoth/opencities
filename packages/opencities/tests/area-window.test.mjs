import assert from "node:assert/strict";
import { test } from "node:test";
import { createAreaWindow, mapFor, nested } from "../src/engine/area-window.ts";
import { ownerOf } from "../src/engine/beside.ts";
import { neighborsOf } from "../src/engine/regions.ts";

const at = (x, y = 0) => [y / 111320, x / 111320];
const map = (id, x, reach = 1200) => ({ id, center: at(x), reach });
const flush = () => new Promise((resolve) => setImmediate(resolve));

function fixture(areas = [map("a", 0), map("b", 1400), map("c", 6500)]) {
  const loads = [], released = [], changes = [];
  const window = createAreaWindow({
    areas,
    load: (id, signal) => new Promise((resolve, reject) => loads.push({ id, signal, resolve, reject })),
    release: (value, id) => released.push([value, id]),
    change: () => changes.push(window.status()),
  });
  const request = async (id) => { await flush(); const load = loads.at(-1); assert.equal(load.id, id); return load; };
  const finish = async (id, value = id) => { (await request(id)).resolve(value); await flush(); };
  return { window, loads, released, changes, request, finish };
}

test("prefetch stays warm until the interior advantage is large enough, and reversal reuses the old area", async () => {
  const { window, loads, finish } = fixture();
  window.update(at(0));
  await finish("a");
  window.update(at(600), at(980));
  await finish("b");
  assert.deepEqual(window.loaded(), [{ id: "a", value: "a" }, { id: "b", value: "b" }]);
  window.update(at(800));
  assert.equal(window.current().id, "a");
  window.update(at(900));
  assert.equal(window.current().id, "b");
  window.update(at(690));
  assert.equal(window.current().id, "b");
  window.update(at(550));
  assert.equal(window.current().id, "a");
  assert.deepEqual(loads.map(({ id }) => id), ["a", "b"]);
});

test("an abrupt jump keeps the last good map, drops the old warm map and disposes a canceled late result", async () => {
  const { window, request, finish, released } = fixture();
  window.update(at(0), at(950));
  await finish("a");
  const late = await request("b");
  window.update(at(6500));
  assert.equal(late.signal.aborted, true);
  assert.equal(window.current().id, "a");
  late.resolve("late b");
  await finish("c");
  assert.deepEqual(window.status(), { active: "c", pending: null, failed: null, resident: ["c", "a"] });
  assert.deepEqual(released, [["late b", "b"]]);
  window.update(at(950));
  assert.deepEqual(released, [["late b", "b"], ["a", "a"]]);
  await finish("b");
  assert.equal(window.current().id, "b");
  window.update(at(30_000));
  assert.equal(window.current().id, "b");
  assert.equal(window.status().pending, null);
});

test("a failed successor leaves the last map visible and only an explicit retry repeats a load", async () => {
  const { window, loads, request, finish } = fixture();
  window.update(at(0));
  await finish("a");
  window.update(at(1000));
  (await request("b")).reject(new Error("offline"));
  await flush();
  assert.equal(window.status().failed, "b");
  for (let i = 0; i < 4; i++) window.update(at(1010 + i));
  await flush();
  assert.equal(loads.length, 2);
  assert.equal(window.current().id, "a");
  window.update(at(0));
  assert.equal(window.status().failed, null);
  window.update(at(1000));
  await flush();
  assert.equal(loads.length, 2);
  window.retry();
  await finish("b");
  assert.equal(window.current().id, "b");
  assert.equal(window.status().failed, null);
});

test("square coverage wraps the date line and includes its diagonal corners", async () => {
  const { window, finish } = fixture([{ id: "date-line", center: [50, 179.99], reach: 1500 }, { id: "far", center: [50, 170], reach: 1500 }]);
  window.update([50.011, -179.993]);
  await finish("date-line");
  assert.equal(window.current().id, "date-line");
});

test("release and change callbacks can steer or dispose without reviving superseded requests", async () => {
  const loads = [], releases = [], statuses = [];
  const window = createAreaWindow({
    areas: [map("a", 0), map("b", 1400), map("c", 6500)],
    load: (id, signal) => new Promise((resolve) => loads.push({ id, signal, resolve })),
    release(value, id) {
      releases.push([value, id]);
      if (value === "b-resident") window.update(at(6500));
    },
    change() {
      const status = window.status();
      statuses.push(status);
      if (status.active === "c") window.dispose();
    },
  });
  window.update(at(0), at(1000));
  await flush();
  loads[0].resolve("a");
  await flush();
  loads[1].resolve("b-resident");
  await flush();
  window.update(at(6500));
  await flush();
  assert.deepEqual(loads.map(({ id }) => id), ["a", "b", "c"]);
  loads[2].resolve("c");
  await flush();
  assert.equal(window.current(), null);
  assert.deepEqual(window.loaded(), []);
  assert.deepEqual(releases, [["b-resident", "b"], ["c", "c"], ["a", "a"]]);
  const count = statuses.length;
  window.update(at(0));
  window.retry();
  window.dispose();
  assert.equal(statuses.length, count);
});

test("a canceled request for the same ID cannot attach after a reversal, and disposal aborts in-flight loading", async () => {
  const { window, request, loads, released, changes } = fixture();
  window.update(at(0));
  const original = await request("a");
  window.update(at(6500));
  const other = await request("c");
  window.update(at(0));
  const later = await request("a");
  assert.notEqual(original, later);
  original.resolve("old a");
  other.resolve("old c");
  await flush();
  assert.equal(window.current(), null);
  assert.equal(window.status().pending, "a");
  window.dispose();
  assert.equal(later.signal.aborted, true);
  const count = changes.length;
  later.resolve("after close");
  await flush();
  assert.deepEqual(released, [["old a", "a"], ["old c", "c"], ["after close", "a"]]);
  assert.equal(changes.length, count);
  assert.equal(loads.length, 3);
});

test("a thousand synthetic neighbors reuse two slots and release every area", async () => {
  const areas = Array.from({length: 1000}, (_,i) => map(String(i), 1400 * i));
  const live = new Set();
  let peak = 0, opened = 0;
  const window = createAreaWindow({
    areas,
    async load(id) {
      opened++;
      live.add(id);
      peak = Math.max(peak, live.size);
      return id;
    },
    release(id) { assert.ok(live.delete(id)); },
    change() {},
  });
  for (let i = 0; i < areas.length; i++) {
    window.update(areas[i].center, areas[i+1]?.center);
    await flush();
    assert.equal(window.current().id, areas[i].id);
    assert.ok(live.size <= 2);
  }
  assert.equal(peak, 2);
  assert.equal(opened, areas.length);
  window.dispose();
  assert.equal(live.size, 0);
});

test("the real border decides which city someone is in, wherever the maps end", async () => {
  // The maps overlap from 400 to 3000 m. The river between the cities is at 2400 m, far from the middle of the overlap.
  const box = (x0, x1) => [[at(x0, -4000), at(x1, -4000), at(x1, 4000), at(x0, 4000)]];
  const { window, finish } = fixture([{ ...map("west", 0, 3000), border: box(-5000, 2400) }, { ...map("east", 3400, 3000), border: box(2400, 9000) }]);
  const go = (x, y = 0) => { window.update(at(x, y)); return window.current()?.id; };
  go(0); await finish("west");
  window.update(at(2000), at(2700)); await finish("east");
  assert.equal(go(2300), "west");
  assert.equal(go(2450), "west", "a few steps over the border change nothing");
  assert.equal(go(2520), "east");
  assert.equal(go(2350), "east");
  assert.equal(go(2280), "west");
});

test("without a border around someone, or near the end of a map, the deepest map is used", async () => {
  const box = (x0, x1) => [[at(x0, -400), at(x1, -400), at(x1, 400), at(x0, 400)]];
  const { window, finish } = fixture([{ ...map("a", 0, 3000), border: box(-3000, 2900) }, { ...map("b", 3400, 3000), border: box(3300, 6000) }]);
  const go = (x, y = 0) => { window.update(at(x, y)); return window.current()?.id; };
  go(0); await finish("a");
  window.update(at(1700), at(2800)); await finish("b");
  assert.equal(go(2500), "a", "inside its border");
  assert.equal(go(2750), "b", "its map is about to end");
  assert.equal(go(1500, 1000), "a", "outside both borders");
  assert.equal(go(2200, 1000), "b");
});

test("a preferred approach sets the crossing in both directions while nearby streets stay in the city", async () => {
  const bridge = { ...map("bridge", 1000), link: true, preferred: [at(100, -30), at(500, -30), at(700, 170), at(700, 240), at(490, 30), at(100, 30)] };
  const { window, loads, finish } = fixture([{ ...map("city", 0), border: [[at(-2000,-500),at(2000,-500),at(2000,500),at(-2000,500)]] }, bridge]);
  window.update(at(0));
  await finish("city");
  window.update(at(80), at(130));
  await finish("bridge");
  assert.equal(window.current().id, "city");
  window.update(at(120, 60));
  assert.equal(window.current().id, "city");
  window.update(at(120));
  assert.equal(window.current().id, "bridge");
  window.update(at(99.5));
  assert.equal(window.current().id, "bridge");
  window.update(at(98));
  assert.equal(window.current().id, "city");
  window.update(at(99.5));
  assert.equal(window.current().id, "city");
  window.update(at(600, 110));
  assert.equal(window.current().id, "bridge");
  assert.deepEqual(loads.map(({ id }) => id), ["city", "bridge"]);
});

test("a preferred outline never extends the map's coverage", async () => {
  const bridge = { ...map("bridge", 2000), link: true, preferred: [at(-100, -100), at(500, -100), at(500, 100), at(-100, 100)] };
  const { window, finish, loads } = fixture([{ ...map("city", 0), border: [[at(-2000,-500),at(2000,-500),at(2000,500),at(-2000,500)]] }, bridge]);
  window.update(at(0));
  await finish("city");
  window.update(at(50), at(80));
  await flush();
  assert.equal(window.current().id, "city");
  assert.deepEqual(loads.map(({ id }) => id), ["city"]);
});

test("a spot can be asked about before anyone goes there, and gets the same answer as whoever does", async () => {
  // Like Oracle's towers: just inside the small map's border, near its end, with a strip beyond it that belongs to neither city.
  const box = (from, to) => [[at(from, -9000), at(to, -9000), at(to, 9000), at(from, 9000)]];
  const areas = [{ ...map("small", 0, 3000), border: box(-3000, 2000) }, { ...map("large", 5000, 5000), border: box(3500, 10000) }], [small] = areas;
  assert.equal(mapFor(areas, small, at(1900)), "small", "inside its border");
  assert.equal(mapFor(areas, small, at(2100)), "large", "past the border, where the other map reaches further");
  assert.equal(mapFor(areas, small, at(-3100)), null, "where no map is");
  const { window, finish } = fixture(areas);
  window.update(at(1900));
  await finish("small");
  window.update(at(2100));
  await finish("large");
  assert.equal(window.current().id, "large");
});

test("the rest of a city is no neighbor of its own city, and leads to the same places as before", () => {
  const areas = [map("city", 0), { ...map("shore", 2000), link: true, part: "city" }, map("town", 4000)];
  assert.deepEqual(neighborsOf(areas, "city").map((a) => a.id), ["town"]);
  assert.deepEqual(neighborsOf(areas, "shore").map((a) => a.id), ["town"]);
  // Its own map takes over where the city's ends.
  assert.equal(mapFor(areas, areas[0], at(1500)), "shore");
  assert.equal(mapFor(areas, areas[1], at(0)), "city");
});

test("a borough comes before the city around it, whichever is listed first", () => {
  const box = (x0, x1, y0, y1) => [[at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)]];
  const city = { ...map("city", 0, 9000), border: box(-8000, 8000, -8000, 8000) }, borough = { ...map("borough", 5000, 4000), border: box(3000, 8020, -3000, 3000) };
  const town = { ...map("town", 12000, 5000), border: box(8000, 15000, -8000, 8000) };
  assert.ok(nested(borough.border, city.border)); assert.ok(!nested(city.border, borough.border)); assert.ok(!nested(town.border, city.border));
  for (const areas of [[city, borough, town], [town, borough, city]]) {
    const drawn = (x, y = 0) => areas[ownerOf(areas, at(x, y))].id;
    assert.equal(mapFor(areas, null, at(4000)), "borough"); assert.equal(drawn(4000), "borough");
    assert.equal(mapFor(areas, null, at(0)), "city"); assert.equal(drawn(0), "city");
    assert.equal(mapFor(areas, null, at(5000, 5000)), "city"); assert.equal(drawn(5000, 5000), "city");
    assert.equal(mapFor(areas, null, at(9500)), "town");
  }
});

test("where three borders hold a spot, the order of the list changes nothing", () => {
  const box = (x0, x1, y0, y1) => [[at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)]];
  const city = { ...map("city", 0, 30000), border: box(-8000, 8000, -8000, 8000) }, borough = { ...map("borough", 5000, 30000), border: box(3000, 8000, -3000, 3000) }, town = { ...map("town", 12000, 30000), border: box(4000, 20000, -8000, 8000) };
  for (const areas of [[city, borough, town], [city, town, borough], [borough, city, town], [borough, town, city], [town, city, borough], [town, borough, city]]) {
    assert.equal(areas[ownerOf(areas, at(5500, 2900))].id, "town"); assert.equal(mapFor(areas, null, at(5500, 2900)), "town");
  }
});

test("someone keeps a borough for 100 m past its border, as between two cities", () => {
  const box = (x0, x1, y0, y1) => [[at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)]];
  const city = { ...map("city", 0, 9000), border: box(-8000, 8000, -8000, 8000) }, borough = { ...map("borough", 5000, 4000), border: box(3000, 8000, -3000, 3000) }, areas = [city, borough];
  assert.equal(mapFor(areas, borough, at(2950)), "borough"); assert.equal(mapFor(areas, borough, at(2850)), "city");
  assert.equal(mapFor(areas, city, at(3050)), "city"); assert.equal(mapFor(areas, city, at(3150)), "borough");
});

test("a town that a city only wraps around does not lie inside it", () => {
  const city = [[at(-9000, -9000), at(9000, -9000), at(9000, 9000), at(3000, 9000), at(3000, 0), at(-3000, 0), at(-3000, 9000), at(-9000, 9000)]];
  const town = [[at(-3010, -10), at(3010, -10), at(3010, 9000), at(-3010, 9000)]];
  assert.ok(!nested(town, city));
});
