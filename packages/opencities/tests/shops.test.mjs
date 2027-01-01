import assert from "node:assert/strict";
import * as THREE from "three";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { shopsFrom } from "../src/builder/street.mjs";
import { flatten } from "../src/engine/data.ts";
import { groundOf } from "../src/engine/hills.ts";
import { solidsOf } from "../src/engine/pick.ts";
import { worldOf } from "../src/engine/explore/collide.ts";
import { nowIn, openNow, readHours } from "../src/engine/explore/hours.ts";
import { signalsNear, streetOf } from "../src/engine/explore/posts.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { hang, shopsOf, sortShops } from "../src/engine/explore/shops.ts";

const at = (hours, day, h, m = 0) => openNow(readHours(hours), [day, h * 60 + m]);
test("opening hours", () => {
  const shop = "Mo-Fr 08:00-20:00; Sa 09:00-18:30; Su off";
  assert.deepEqual(at(shop, 0, 12), { open: true, at: 1200 });
  assert.deepEqual(at(shop, 0, 7), { open: false, at: 480, days: 0 });
  assert.deepEqual(at(shop, 0, 20), { open: false, at: 480, days: 1 });
  assert.deepEqual(at(shop, 5, 19), { open: false, at: 480, days: 2 });
  // A bar that closes after midnight is still open early the next day.
  assert.deepEqual(at("Mo-Th 17:00-02:00; Fr,Sa 17:00-03:00", 5, 1), { open: true, at: 180 });
  assert.deepEqual(at("11:00-14:00,17:00-22:00", 2, 15), { open: false, at: 1020, days: 0 });
  assert.deepEqual(at("Mo-Fr 08:00-17:00, Sa 09:00-12:00", 5, 10), { open: true, at: 720 });
  assert.deepEqual(at("24/7", 3, 3), { open: true });
});
test("a shop stays open until the first gap between its hours", () => {
  const saturday = "Sa 10:30-15:00, 15:00-16:00, 16:00-23:00";
  assert.deepEqual(at(saturday, 5, 12), { open: true, at: 23 * 60 });
  assert.deepEqual(at("09:00-12:00,11:00-14:00,15:00-19:00", 0, 10), { open: true, at: 14 * 60 });
  assert.deepEqual(at("Su 20:00-02:00; Mo 02:00-04:00", 6, 22), { open: true, at: 4 * 60 });
  assert.deepEqual(at("00:00-12:00,12:00-24:00", 0, 10), { open: true });
});
test("hours after a comma add to the ones before", () => {
  const lunch = "Tu-Sa 09:00-13:00, Tu,We,Fr 14:00-18:00, Th 14:00-19:00";
  assert.deepEqual(at(lunch, 1, 10), { open: true, at: 780 });
  assert.deepEqual(at(lunch, 3, 18, 30), { open: true, at: 1140 });
  assert.deepEqual(at("Mo-Fr 09:00-16:00, Mo-Fr 16:00-17:00", 0, 10), { open: true, at: 1020 });
  // Ones that overlap take their place, like ones after a semicolon, and so does a closed day.
  assert.deepEqual(readHours("Mo-Su 10:00-18:00, Su 11:00-17:00")[6], [[660, 1020]]);
  assert.deepEqual(readHours("Mo-Su 10:30-18:30, Tu off")[1], []);
  assert.deepEqual(readHours("Mo-Fr 09:00-12:00; Fr 10:00-11:00")[4], [[600, 660]]);
});
test("holidays are left out, wherever they stand", () => {
  const all = readHours("Mo-Su 07:00-23:00");
  for (const h of ["PH,Mo-Su 07:00-23:00", "Mo-Su,PH 07:00-23:00", "Mo-Su 07:00-23:00, PH off", "Mo-Su 07:00-23:00; PH 10:00-12:00"]) assert.deepEqual(readHours(h), all, h);
});
test("hours that aren't fully understood claim nothing", () => { for (const h of ["by appointment", "Mo-Fr 11:30+", "Mar-Oct Mo-Su 12:00-22:00", "", "off"]) assert.equal(readHours(h), null, h); });
test("the time is the place's own", () => assert.deepEqual(nowIn("America/Chicago", new Date("2026-12-24T03:30:00Z")), [2, 21 * 60 + 30]));

const places = new URL("../../../places/", import.meta.url), read = (f) => JSON.parse(readFileSync(new URL(f, places), "utf8"));
for (const id of ["us/chicago", "us/san-francisco"]) test(`signs in ${id} hang on outside walls and never overlap`, () => {
  const scene = read(`${id}/scene.json`), place = read(`${id}/place.json`), file = read(`${id}/street.json`), ground = scene.hills ? groundOf(scene.hills) : () => 0, flat = flatten(place.center), taken = new Map(), signs = [];
  const world = worldOf(solidsOf(scene, ground, true), ground, scene.decks ?? []), roads = roadsOf(scene.roads);
  const shops = file.shops.slice(0, 1500);
  for (const s of shops) { const [x, y] = flat(s.at), sign = hang(world, roads, s, [x / 2, -y / 2], taken); if (sign) signs.push(sign); }
  assert.ok(signs.length > shops.length * 0.5, `${signs.length} of ${shops.length}`);
  for (const [i, a] of signs.entries()) for (const b of signs.slice(i + 1)) {
    if (Math.abs(a.x - b.x) > 7 || Math.abs(a.z - b.z) > 7 || a.nx * b.nx + a.nz * b.nz < 0.99 || Math.abs((b.x - a.x) * a.nx + (b.z - a.z) * a.nz) > 0.5) continue;
    assert.ok(Math.abs((b.x - a.x) * a.nz - (b.z - a.z) * a.nx) >= (a.wide + b.wide) / 2, `${a.shop.name} and ${b.shop.name}`);
  }
});
test("traffic lights stand beside a crossing, facing the drivers, and take turns", () => {
  // Two main streets of 12 meters, in half meters, that cross in the middle.
  const roads = roadsOf([[12, -400, 0, 400, 0], [12, 0, -400, 0, 400]]), all = signalsNear(roads, 0, 0, 100);
  assert.equal(all.length, 4);
  for (const s of all) {
    assert.ok(roads.edge(s.x, s.z) > 0.4);
    // Drivers come from outside, so the light faces away from the crossing.
    assert.ok(s.x * Math.sin(s.turn) + s.z * Math.cos(s.turn) > 0);
    // On the right side of someone driving toward the crossing.
    const dx = -Math.sin(s.turn), dz = -Math.cos(s.turn);
    assert.ok(s.x * -dz + s.z * dx > 0);
  }
  assert.equal(all.filter((s) => s.first).length, 2);
  assert.equal(signalsNear(roadsOf([[6, -400, 0, 400, 0], [6, 0, -400, 0, 400]]), 0, 0, 100).length, 0);
});
test("a lamp knows its own street", () => assert.equal(streetOf(roadsOf([[12, -400, 0, 400, 0], [6, 0, -400, 0, 400]]), [30, 8, 6, 12]).road, 0));

function signFixture(t, centers, records, upstairs) {
  t.mock.method(performance, "now", () => 0);
  const painted = [], pen = { measureText: (text) => ({ width: text.length * 10 }), fillRect() {}, strokeRect() {}, fillText(text) { painted.push(text); } };
  const doc = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => pen }) };
  t.after(() => { if (doc) globalThis.document = doc; else delete globalThis.document; });
  const renderer = { initTexture() {}, copyTextureToTexture() {} }, ground = () => 0, noRoof = () => -Infinity;
  const blocks = solidsOf({ buildings: centers.map((x) => [`w${x}`, 20, 2 * x - 15, -15, 2 * x + 15, -15, 2 * x + 15, 15, 2 * x - 15, 15]) }, ground, true);
  const world = worldOf([], ground, []), roads = roadsOf([[12, -100, -45, 220, -45]]);
  const file = { shops: centers.map((x, i) => ({ id: `n${x}`, kind: "cafe", name: "Cafe", ...records?.[i], at: [x, 0] })), timeZone: "UTC" };
  const scene = new THREE.Scene(), shops = shopsOf(scene, world, roads, file, (at) => at, {}, true, undefined, upstairs);
  t.after(() => shops.dispose());
  const follow = (solids) => { world.setSolids(solids, noRoof); shops.follow(renderer, 0, 20, solids); };
  const lowest = (mesh = 0) => {
    const p = scene.children[mesh].geometry.attributes.position;
    let y = Infinity;
    for (let i = 0; i < p.count; i++) if (p.getZ(i)) y = Math.min(y, p.getY(i));
    return y;
  };
  return { shops, blocks, follow, lowest, painted };
}

test("Insadong Geujib paints its local name but opens its English card, including legacy sign fallback", (t) => {
  // OpenStreetMap node 5186409376 in Seoul.
  const [insadong] = shopsFrom([{
    type: "node", id: 5186409376, lat: 37.57445, lon: 126.98454,
    tags: { name: "인사동그집", "name:en": "Insadong Geujib", amenity: "restaurant" },
  }]);
  const { shops, blocks, follow, painted } = signFixture(t, [0, 40], [insadong, { name: "Legacy Cafe" }]);
  follow(blocks);
  assert.deepEqual(painted, ["인사동그집", "Legacy Cafe"]);
  const sign = shops.up().find((s) => s.shop.id === "n5186409376");
  assert.ok(sign.wide < shops.up().find((s) => s.shop.name === "Legacy Cafe").wide);
  const { x, y, z, nx, nz } = sign;
  const ray = new THREE.Ray(new THREE.Vector3(x + nx * 4, y, z + nz * 4), new THREE.Vector3(-nx, 0, -nz));
  assert.equal(shops.under(ray, () => false)?.name, "Insadong Geujib");
});

test("a chain's shop window looks like any other shop's, and leaves with its wall", (t) => {
  const { blocks, follow, lowest } = signFixture(t, [0], [{ kind: "convenience", name: "7-Eleven" }]);
  follow(blocks); // The sign, then its light on the pavement, then the window with a room behind it
  assert.ok(lowest() > 3 && lowest() < Infinity);
  assert.ok(lowest(2) < 0);
  follow([]);
  assert.equal(lowest(), Infinity);
  assert.equal(lowest(2), Infinity);
});

test("only open, visible shop windows contribute reflections", (t) => {
  const { shops, blocks, follow } = signFixture(t, [0, 40, 80], [{ hours: "24/7" }, { hours: "off" }, {}]);
  follow(blocks);
  assert.equal(shops.lights().length, 1);
  follow([]);
  assert.equal(shops.lights().length, 0);
});

test("a shop whose name hangs on an upper floor loses its sign on the street, also when the lights arrive late", (t) => {
  let names = null;
  const { shops, blocks, follow } = signFixture(t, [0, 40], undefined, () => names), ids = () => shops.up().map((s) => s.shop.id).sort();
  follow(blocks);
  assert.deepEqual(ids(), ["n0", "n40"]);
  names = new Set(["n40"]);
  follow(blocks);
  assert.deepEqual(ids(), ["n0"]);
  const early = signFixture(t, [0, 40], undefined, () => names);
  early.follow(early.blocks);
  assert.deepEqual(early.shops.up().map((s) => s.shop.id), ["n0"]);
});

test("a sign waiting for the next frame isn't drawn when its name turns out to hang upstairs", (t) => {
  let names = null;
  const { shops, blocks, follow } = signFixture(t, [0, 22, 44, 84], undefined, () => names);
  follow(blocks);
  assert.equal(shops.count(), 3);
  names = new Set(["n84"]);
  follow(blocks);
  follow(blocks);
  assert.equal(shops.count(), 3);
});

test("a fence never gets a shop sign, even when its uphill end is tall enough", (t) => {
  const { shops, blocks, follow } = signFixture(t, [0]);
  follow([{ ...blocks[0], site: true }]);
  assert.equal(shops.count(), 0);
});

test("a streamed shop sign follows its wall arriving, leaving and returning", (t) => {
  const { shops, blocks, follow } = signFixture(t, [0]);
  follow([]);
  assert.equal(shops.count(), 0);
  follow(blocks);
  assert.equal(shops.count(), 1);
  follow([]);
  assert.equal(shops.count(), 0);
  follow(blocks);
  assert.equal(shops.count(), 1);
});

test("a sign waiting for the next frame loses its wall before it can be drawn", (t) => {
  const { shops, blocks, follow } = signFixture(t, [0, 22, 44, 84]);
  follow(blocks);
  assert.equal(shops.count(), 3);
  follow(blocks.slice(0, 3));
  assert.equal(shops.count(), 3);
  follow(blocks);
  assert.equal(shops.count(), 4);
});

test("a long list of shops is sorted with rests, and every shop on the street stays in it", async () => {
  const shops = Array.from({ length: 4000 }, (_, i) => ({ id: `n${i}`, name: `Shop ${i}`, kind: "cafe", at: [i % 7, i % 11] }));
  let rests = 0;
  const spot = ([lat, lon]) => [lon * 100, lat * 100];
  const sorted = await sortShops({ shops }, spot, async () => { rests++; });
  assert.equal(rests, 2);
  assert.equal([...sorted.values()].flat().length, 4000);
  assert.deepEqual([...sorted], [...await sortShops({ shops }, spot)]);
});
