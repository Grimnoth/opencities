import assert from "node:assert/strict";
import * as THREE from "three";
import test from "node:test";
import { addGardens, filled, gardensFrom, metersIn } from "../src/builder/gardens.mjs";
import { checkGardens } from "../src/check.mjs";
import { DESKTOP, fill, PHONE, planting, plantsOf, sheetOf, sidesOf } from "../src/engine/explore/garden.ts";
import { gardenOf, roomOf } from "../src/engine/explore/garden.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { thingsOf } from "../src/engine/explore/things.ts";
import { LIMITS, pack, unpack } from "../src/engine/garden-kinds.mjs";

const place = { center: [48.86, 2.33], reach: 1000 }, KX = 111320 * Math.cos((48.86 * Math.PI) / 180);
/** A spot some meters east and north of the middle. */
const at = (east, north) => ({ lat: 48.86 + north / 111320, lon: 2.33 + east / KX });
const way = (id, tags, points) => ({ type: "way", id, tags, geometry: points.map(([x, y]) => at(x, y)) });
const hedge = (id, points, tags = {}) => way(id, { barrier: "hedge", ...tags }, points);
const square = (n) => [[0, 0], [n, 0], [n, n], [0, n], [0, 0]];
const spot = ([lat, lon]) => [(lon - 2.33) * KX, -(lat - 48.86) * 111320];
const flat = () => 0, everywhere = () => 9;
const planted = (elements, { x = 0, z = 0, limits = DESKTOP, ground = flat, room = everywhere } = {}) => {
  const sheet = sheetOf(limits);
  for (const _ of planting(plantsOf({ plants: gardensFrom(elements, place) }, spot), x, z, sheet, limits, ground, room));
  return sheet;
};

test("lines come back as they went in, to about 11 cm", () => {
  const line = [[48.8634127, 2.3280001], [-33.1, -70.5], [0, 0]];
  unpack(pack(line)).forEach((p, i) => p.forEach((v, k) => assert.ok(Math.abs(v - line[i][k]) <= 1.1e-6)));
});
test("heights and widths are read only when they make sense", () => {
  assert.equal(metersIn("1.5", LIMITS.high), 1.5);
  assert.equal(metersIn("1,5 m", LIMITS.high), 1.5);
  assert.equal(metersIn("6 ft", LIMITS.high), 1.83);
  for (const odd of [undefined, "", "tall", "150", "0", "-1", "1-2"]) assert.equal(metersIn(odd, LIMITS.high), undefined, String(odd));
});
test("a narrow outline is the hedge itself, and a wide one is a hedge around something", () => {
  assert.equal(filled([[0, 0], [70, 0], [70, 2], [0, 2]], {}), true);
  assert.equal(filled([[0, 0], [30, 0], [30, 30], [0, 30]], {}), false);
  assert.equal(filled([[0, 0], [3.5, 0], [3.5, 3.5], [0, 3.5]], {}), false);
  assert.equal(filled([[0, 0], [30, 0], [30, 30], [0, 30]], { area: "yes" }), true);
  assert.equal(filled([[0, 0], [70, 0], [70, 2], [0, 2]], { area: "no" }), false);
});
test("the map says what is planted, and nothing indoors or below the ground is", () => {
  const kinds = (e) => gardensFrom(e, place).map((p) => p.slice(1, 2).concat(p.slice(3)));
  assert.deepEqual(kinds([hedge(1, [[0, 0], [20, 0]])]), [["hedge"]]);
  assert.deepEqual(kinds([hedge(1, [[0, 0], [20, 0]], { height: "2", width: "1.2" }), hedge(2, [[0, 0], [20, 0]], { width: "1.2" })]), [["hedge", 2, 1.2], ["hedge", 0, 1.2]]);
  assert.deepEqual(kinds([way(1, { landuse: "flowerbed", height: "3" }, square(5)), way(2, { natural: "shrubbery" }, square(5)), { type: "node", id: 3, ...at(1, 1), tags: { natural: "shrub" } }]), [["shrub"], ["bed"], ["block"]]);
  assert.deepEqual(kinds([hedge(1, [[0, 0], [20, 0]], { indoor: "yes" }), hedge(2, [[0, 0], [20, 0]], { location: "roof" }), hedge(3, [[0, 0], [20, 0]], { layer: "-1" }), way(4, { landuse: "flowerbed" }, [[0, 0], [5, 0]]), hedge(5, [[3000, 0], [3020, 0]])]), []);
});
test("the check finds a file that something else wrote", () => {
  const file = { source: "OpenStreetMap contributors", read: "2026-12-27" }, about = place;
  assert.deepEqual(checkGardens({ ...file, plants: gardensFrom([hedge(1, [[0, 0], [20, 0]]), way(2, { landuse: "flowerbed" }, square(5))], place) }, about), []);
  assert.equal(checkGardens({ ...file, plants: [["w1", "hedge", [1, 2]], ["w1", "bush", [48860000, 2330000]], ["w3", "shrub", [0, 0]], ["w4", "hedge", pack([[48.86, 2.33], [48.861, 2.33]]), 90]] }, about).length, 5);
  assert.equal(checkGardens({ plants: [] }, about).length, 1);
});
test("a place without any has no file", async () => {
  const { mkdtempSync, writeFileSync, existsSync, rmSync } = await import("node:fs"), { join } = await import("node:path"), { tmpdir } = await import("node:os");
  const folder = mkdtempSync(join(tmpdir(), "gardens-"));
  try {
    writeFileSync(join(folder, "place.json"), JSON.stringify({ ...place, name: "Here" }));
    await addGardens(folder, () => {}, { read: () => [hedge(1, [[0, 0], [20, 0]])] });
    assert.ok(existsSync(join(folder, "gardens.json")));
    await addGardens(folder, () => {}, { read: () => [] });
    assert.ok(!existsSync(join(folder, "gardens.json")));
  } finally { rmSync(folder, { recursive: true }); }
});
test("a hedge is as wide as it says, and its corners close without long spikes", () => {
  const { left, right, closed } = sidesOf([[0, 0], [10, 0], [10, 10]], 2);
  assert.equal(closed, false);
  assert.deepEqual([left[0], right[0]].map((p) => p.map(Math.round)), [[0, 1], [0, -1]]);
  for (const [a, b] of left.map((l, i) => [l, right[i]])) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) <= 3.01);
  const back = sidesOf([[0, 0], [10, 0], [0, 0.1]], 1);
  for (const p of [...back.left, ...back.right]) assert.ok(p.every(Number.isFinite) && Math.hypot(...p) < 12);
});
test("an outline is filled completely by pieces small enough to follow a hill", () => {
  const ring = [[0, 0], [30, 0], [30, 12], [10, 12], [10, 30], [0, 30]];
  let all = 0;
  for (const next of fill(ring)) { if (!next) continue; const [a, b, c] = next.t; all += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; for (const [p, q] of [[a, b], [b, c], [c, a]]) assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 4.3); }
  assert.ok(Math.abs(all - 540) < 0.01, `${all}`);
});
test("the leaves of a hedge face out, whichever way its line was drawn", () => {
  for (const line of [square(12), [...square(12)].reverse()]) {
    const { corners, out, place: where } = planted([hedge(1, line, { area: "yes", height: "2" })]);
    let walls = 0;
    for (let i = 0; i < corners; i++) {
      const nx = out[i * 4], nz = out[i * 4 + 2];
      if (!nx && !nz) continue;
      walls++;
      assert.ok(nx * (where[i * 3] - 6) + nz * (where[i * 3 + 2] + 6) > 0);
    }
    assert.ok(walls > 0);
  }
  // A hedge along a line has two sides and two ends.
  const { corners, out, place: where } = planted([hedge(1, [[-9, 0], [9, 0]], { width: "2" })]);
  for (let i = 0; i < corners; i++) if (!out[i * 4 + 1]) assert.ok(out[i * 4] * (Math.abs(where[i * 3]) > 8.9 ? where[i * 3] : 0) + out[i * 4 + 2] * where[i * 3 + 2] > 0);
});
test("plants stand on the ground, also on a hill", () => {
  const ground = (x, z) => 40 + x * 0.2 - z * 0.1, { cards, at: spots } = planted([hedge(1, [[-20, 0], [20, 8]]), way(2, { landuse: "flowerbed" }, square(9)), { type: "node", id: 3, ...at(-5, -5), tags: { natural: "shrub" } }], { ground });
  assert.ok(cards > 1000);
  for (let i = 0; i < cards; i++) { const up = spots[i * 4 + 1] - ground(spots[i * 4], spots[i * 4 + 2]); assert.ok(up > -0.25 && up < 1.6, `${up}`); }
});
test("a large garden stays within the limits, with the nearest plants first", () => {
  const rows = Array.from({ length: 160 }, (_, i) => hedge(i + 1, [[-100, i * 3 - 240], [100, i * 3 - 240]], { height: "3", width: "2" }));
  for (const limits of [DESKTOP, PHONE]) {
    const s = planted(rows, { limits });
    assert.ok(s.cards <= limits.cards && s.corners <= limits.corners && s.casts <= limits.corners);
    assert.ok(s.corners > limits.corners * 0.9);
    let close = 0;
    for (let i = 0; i < s.corners; i++) if (Math.hypot(s.place[i * 3], s.place[i * 3 + 2]) < 10) close++;
    assert.ok(close > 100);
  }
});
test("the same garden looks the same each time, and nothing is planted in a road", () => {
  const beds = [way(2, { landuse: "flowerbed" }, square(9)), hedge(1, [[-20, 0], [20, 0]])], a = planted(beds), b = planted(beds);
  assert.deepEqual([a.cards, ...a.at.slice(0, 400)], [b.cards, ...b.at.slice(0, 400)]);
  const s = planted(beds, { room: (x) => -x });
  assert.ok(s.cards > 100);
  for (let i = 0; i < s.cards; i++) assert.ok(s.at[i * 4] < 1.7);
});
test("a hedge stops people, without a gap, and a low one or a flower bed doesn't", () => {
  const walk = (elements) => {
    const things = thingsOf(flat, roadsOf([]));
    things.hedge(planted(elements).solid);
    // Straight at it, in many spots along its length.
    return Array.from({ length: 60 }, (_, i) => { const p = { x: -9 + i * 0.3, y: 0, z: 4 }; for (let k = 0; k < 80; k++) { p.z -= 0.1; things.push(p, 0.3, 1.8); } return p.z; });
  };
  assert.ok(walk([hedge(1, [[-12, 0], [12, 0]])]).every((z) => z > 0.2));
  assert.ok(walk([hedge(1, [[-12, -1], [12, -1], [12, 1], [-12, 1], [-12, -1]], { area: "yes" })]).every((z) => z > 1 && z < 1.4));
  assert.ok(walk([hedge(1, [[-12, -1.5], [12, -1.5]], { width: "3" })]).every((z) => z > 1.4 - 1.5));
  assert.ok(walk([hedge(1, [[-12, 0], [12, 0]], { height: "0.3" })]).every((z) => z < -3));
  assert.ok(walk([way(1, { landuse: "flowerbed" }, square(8))]).every((z) => z < -3));
});
test("only what is near takes time, however long a hedge or how large a bed is", () => {
  const far = 5e8, long = [["w1", "hedge", far], ["w2", "block", far], ["w3", "bed", far]].map(([id, kind, w]) => ({ kind, line: kind === "hedge" ? [[-3, 0], [w, 5]] : [[-3, 0], [-3, -9], [w, -9], [w, 0]], high: 1, wide: 1, seed: Number(id[1]), box: [-9, -9, w, 9] }));
  for (const plant of long) {
    const s = sheetOf(PHONE);
    let steps = 0;
    for (const _ of planting([plant], 0, 0, s, PHONE, flat, everywhere)) steps++;
    assert.ok(s.corners > 100 && steps < 30_000, `${plant.kind} ${steps}`);
    for (let i = 0; i < s.corners; i++) assert.ok(Math.abs(s.place[i * 3]) < PHONE.reach + 30);
  }
  const file = { source: "OpenStreetMap contributors", read: "2026-12-27", plants: [["w1", "hedge", [48860000, 2330000, 0, 90000000]]] };
  assert.equal(checkGardens(file, place).length, 1);
});
test("no part of a plant is in a street, and what is left has no gap in it", () => {
  // The street is north of 1.2 m, and a hedge 2 m wide reaches 30 cm into it.
  const room = (_, z) => Math.min(9, z + 1.2), inside = (elements) => {
    const s = planted(elements, { room });
    assert.ok(s.corners > 100 && s.solid.length > 20);
    for (let i = 0; i < s.corners; i++) assert.ok(s.place[i * 3 + 2] > -1.2001, `${s.place[i * 3 + 2]}`);
    for (const p of s.solid) assert.ok(p.z - p.r > -1.2001, `${p.z} ${p.r}`);
  };
  inside([hedge(1, [[-20, 0.5], [20, 0.5]], { width: "2" })]);
  inside([hedge(1, [[-20, -4], [20, -4], [20, 6], [-20, 6], [-20, -4]], { area: "yes" })]);
  // One that ends right before the street.
  inside([hedge(1, [[0, -15], [0, 1.15]], { width: "1.6" })]);
  assert.equal(planted([hedge(1, [[-20, 3], [20, 3]])], { room }).corners, 0);
});
test("nobody bumps into what isn't drawn", () => {
  const long = Array.from({ length: 12 }, (_, i) => hedge(i + 1, [[-100, i * 2], [100, i * 2]])), shrubs = Array.from({ length: 300 }, (_, i) => ({ type: "node", id: 900 + i, ...at((i % 20) * 2 - 20, -(Math.floor(i / 20) * 2) - 3), tags: { natural: "shrub" } }));
  const limits = { ...PHONE, cards: 3000, corners: 6000 }, s = planted([...long, ...shrubs], { limits });
  assert.ok(s.corners <= limits.corners && s.solid.length > 50);
  const drawn = Array.from({ length: s.corners }, (_, i) => [s.place[i * 3], s.place[i * 3 + 2]]);
  for (const p of s.solid) assert.ok(drawn.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 2.2), `${p.x} ${p.z}`);
});
test("a very large planted area is drawn whole on a phone, and still stops people", () => {
  const big = [hedge(1, [[-100, 0], [100, 0], [100, 200], [-100, 200], [-100, 0]], { area: "yes" })], s = planted(big, { limits: PHONE });
  assert.ok(s.corners < PHONE.corners - 100, `${s.corners}`);
  const things = thingsOf(flat, roadsOf([]));
  things.hedge(s.solid);
  for (let i = 0; i < 60; i++) { const p = { x: -9 + i * 0.3, y: 0, z: 4 }; for (let k = 0; k < 80; k++) { p.z -= 0.1; things.push(p, 0.3, 1.8); } assert.ok(p.z > 0); }
});
test("a map id that is no real number is refused", () => {
  assert.equal(checkGardens({ source: "OpenStreetMap contributors", read: "2026-12-27", plants: [[`n${"9".repeat(310)}`, "shrub", [48860000, 2330000]]] }, place).length, 1);
});
/** A world with buildings, each given as the corners of its outline in meters east and south. */
const worldWith = (...rings) => ({ ground: flat, decksBy: () => [], push: () => false, near: () => rings.map((r) => ({ ring: r.map(([x, z]) => ({ x, y: -z })), low: 0, high: 10, box: { min: { x: Math.min(...r.map((p) => p[0])), z: Math.min(...r.map((p) => p[1])) }, max: { x: Math.max(...r.map((p) => p[0])), z: Math.max(...r.map((p) => p[1])) } } })) });
test("the distance to streets and walls is measured, also from inside", () => {
  const room = roomOf(roadsOf([[6, -100, 0, 100, 0]].map(([w, ...l]) => [w, ...l.map((v) => v * 2)])), worldWith([[10, -30], [20, -30], [20, -10], [10, -10]]));
  for (const [x, z, d] of [[0, 5, 2], [0, 1, -2], [8, -20, 2], [13, -20, -3], [7, -6, 3], [-50, 60, 9]]) assert.ok(Math.abs(room(x, z) - d) < 1e-6, `${x} ${z} ${room(x, z)}`);
});
test("a hedge makes way for the corner of a building, wherever that is", () => {
  for (let k = 0; k < 30; k++) for (const [line, tags] of [[[[-9, 0], [9, 0]], {}], [[[-9, -3], [9, -3], [9, 3], [-9, 3], [-9, -3]], { area: "yes" }]]) {
    const cx = k * 0.1, corner = [[cx, 0.05], [cx + 6, -6], [cx - 6, -6]], s = planted([hedge(1, line, tags)], { room: roomOf(roadsOf([]), worldWith(corner)) }), room = roomOf(roadsOf([]), worldWith(corner));
    assert.ok(s.corners > 100);
    // No drawn triangle has a spot in the building.
    for (let i = 0; i < s.corners; i += 3) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [0.5, 0], [0, 0.5], [0.5, 0.5], [0.33, 0.33]]) {
      const at = (n) => s.place[i * 3 + n] + (s.place[i * 3 + 3 + n] - s.place[i * 3 + n]) * u + (s.place[i * 3 + 6 + n] - s.place[i * 3 + n]) * v;
      assert.ok(room(at(0), at(2)) > -0.001, `${k} ${at(0)} ${at(2)}`);
    }
    for (const p of s.solid) assert.ok(room(p.x, p.z) >= p.r - 1e-6);
  }
});
test("planting that finds no room at all still stops after each small step", () => {
  let asked = 0, most = 0;
  const plants = plantsOf({ plants: gardensFrom([way(2, { landuse: "flowerbed" }, square(200)), hedge(1, square(200), { area: "yes" }), hedge(3, [[0, 0], [200, 0]])], place) }, spot);
  for (const _ of planting(plants, 0, 0, sheetOf(PHONE), PHONE, flat, () => { asked++; return 0; })) { most = Math.max(most, asked); asked = 0; }
  assert.ok(most <= 40, `${most}`);
});
test("a hedge makes way when a building arrives later", (t) => {
  t.mock.method(console, "warn", () => {});
  let rings = [], solid = [];
  const world = { ...worldWith(), near: () => worldWith(...rings).near() }, scene = new THREE.Scene(), file = { plants: gardensFrom([hedge(1, [[-9, 0], [9, 0]])], place) };
  const garden = gardenOf(scene, roadsOf([]), world, {}, file, spot, true, (list) => { solid = list; }), plant = (contact) => { for (let i = 0; i < 200; i++) garden.follow(0, 0, contact); };
  plant(1);
  assert.ok(solid.some((p) => p.x > 3));
  rings = [[[2, -5], [12, -5], [12, 5], [2, 5]]];
  plant(2);
  assert.ok(solid.length > 5 && solid.every((p) => p.x + p.r <= 2));
  garden.dispose();
  assert.equal(scene.children.length + solid.length, 0);
});
test("a wide hedge with sharp bends stays out of a building in its corner", () => {
  for (let k = -20; k <= 20; k++) {
    const e = k * 0.15, room = roomOf(roadsOf([]), worldWith([[1.8 + e, -1], [6 + e, -1], [6 + e, 1.5], [1.8 + e, 1.5]])), s = planted([hedge(1, [[-14, 0], [0, 0], [0, 4], [14, 4]], { width: "5" })], { room });
    for (let i = 0; i < s.corners; i += 3) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [0.5, 0], [0, 0.5], [0.5, 0.5], [0.33, 0.33], [0.2, 0.7]]) {
      const at = (n) => s.place[i * 3 + n] + (s.place[i * 3 + 3 + n] - s.place[i * 3 + n]) * u + (s.place[i * 3 + 6 + n] - s.place[i * 3 + n]) * v;
      assert.ok(room(at(0), at(2)) > -0.001, `${k} ${at(0)} ${at(2)} ${room(at(0), at(2))}`);
    }
    for (const p of s.solid) assert.ok(room(p.x, p.z) >= p.r - 1e-6);
  }
});
test("nothing grows under a low building or bridge, also on a slope, but it does above a tunnel", () => {
  const ring = [[-3, -3], [3, -3], [3, 3], [-3, 3]], slope = (_, z) => z * 0.2;
  const under = (world) => { const s = planted([hedge(1, [[-20, 0], [20, 0]], { height: "3", width: "5" })], { ground: slope, room: roomOf(roadsOf([]), { ...worldWith(), ground: slope, ...world }) }); assert.ok(s.corners > 100); return Array.from({ length: s.corners }, (_, i) => s.place[i * 3]).some((x) => Math.abs(x) < 2.9) || s.solid.some((p) => Math.abs(p.x) < 2.9); };
  const building = (low) => ({ near: () => worldWith(ring).near().map((s) => ({ ...s, low, high: low + 10 })) }), bridge = (high) => ({ decksBy: () => [{ ax: 0, ay: high, az: -30, bx: 0, by: high, bz: 30, half: 3 }] });
  assert.deepEqual([under(building(3.3)), under(building(20)), under(bridge(4)), under(bridge(20)), under(bridge(-8))], [false, true, false, true, true]);
});
test("a hedge beside a ramp stays out of it, from the very start of the ramp", () => {
  // The ramp is 6 m wide and rises from the ground to 5 m. The middle of the hedge is 20 cm beside it.
  const room = roomOf(roadsOf([]), { ...worldWith(), decksBy: () => [{ ax: -40, ay: 0, az: 0, bx: 40, by: 5, bz: 0, half: 3 }] });
  for (const off of [3.2, 3.6, 0]) { const s = planted([hedge(1, [[-30, off], [60, off]], { width: "2" })], { room }); assert.ok(s.corners > 100); for (let i = 0; i < s.corners; i++) assert.ok(room(s.place[i * 3], s.place[i * 3 + 2]) > -0.001); for (const p of s.solid) assert.ok(room(p.x, p.z) >= p.r - 1e-6); }
});
