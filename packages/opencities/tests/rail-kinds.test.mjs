import test from "node:test";
import assert from "node:assert/strict";
import { buildRails } from "../src/engine/rails.ts";
import { BEDS, systemOf, trackLook } from "../src/engine/rail-kinds.mjs";

const look = (country, tags, where) => trackLook(systemOf({ railway: "rail", ...tags }, country), country, where);

test("the gauge and the power of a track come from the map", () => {
  const bart = { railway: "subway", gauge: "1676", electrified: "rail", operator: "San Francisco Bay Area Rapid Transit District" };
  assert.deepEqual(systemOf(bart, "us"), { kind: "subway", gauge: 1676, power: "rail", sort: "concrete" });
  assert.deepEqual([look("us", bart).half, look("us", bart).third, look("us", bart).bed], [0.838, 1, BEDS.concrete]);
  assert.equal(look("us", bart, { bridge: true }).bed, BEDS.slab);
  assert.deepEqual(systemOf({ railway: "rail", gauge: "broad" }, "in"), { kind: "rail" });
});
test("a Shinkansen lies on a slab beside narrow tracks on stones, and the oldest one on stones too", () => {
  const fast = { gauge: "1435", highspeed: "yes", electrified: "contact_line" };
  assert.deepEqual([look("jp", { ...fast, name: "東北新幹線" }), look("jp", { ...fast, name: "東海道新幹線" }), look("jp", { gauge: "1067", electrified: "contact_line" })].map((l) => [l.half * 2, l.bed]), [[1.435, BEDS.slab], [1.435, BEDS.concrete], [1.067, BEDS.concrete]]);
  assert.equal(look("fr", fast).bed, BEDS.concrete);
});
test("two gauges on the same ties have three rails", () => {
  const l = look("jp", { gauge: "1067;1435" });
  assert.equal(l.half, 0.7175); assert.ok(Math.abs(l.half + l.inner - 1.067) < 1e-9);
});
test("rubber tires, racks, linear motors and old metros look like themselves", () => {
  const metro = (network, name, more) => ({ railway: "subway", gauge: "1435", electrified: "rail", network, name, ...more });
  assert.equal(look("fr", metro("", "Métro 6", { operator: "RATP" })).tires, 1);
  assert.equal(look("fr", metro("", "Métro 2", { operator: "RATP" })).tires, 0);
  assert.equal(look("fr", { railway: "subway", gauge: "2060" }).tires, 2);
  assert.equal(look("ch", { railway: "narrow_gauge", gauge: "800", rack: "riggenbach" }).middle, 1);
  assert.equal(look("ca", metro("SkyTrain", "Expo Line")).middle, 2);
  assert.deepEqual([look("us", metro("CTA", "Loop", { operator: "Chicago Transit Authority" }), { bridge: true })].map((l) => [l.bed, l.third]), [[BEDS.open, 2]]);
  assert.equal(look("gb", metro("London Underground", "District Line", { electrified: "4th_rail" })).middle, 3);
});
test("a track that nothing is known about looks like its country's", () => {
  assert.deepEqual(["us", "de"].map((c) => [trackLook(undefined, c).half, trackLook(undefined, c).bed]), [[0.7175, BEDS.wood], [0.7175, BEDS.concrete]]);
  assert.equal(trackLook(undefined, "us", { street: true }).bed, BEDS.street);
});

test("two branches that leave a track together never lie on each other's ties, which left them without any", async () => {
  // One track goes on, and two leave it at the same spot and to the same side, a little apart.
  const line = (points) => { let last = [0, 0, 0]; return points.flatMap((p) => { const v = p.map((q) => Math.round(q * 10)), d = v.map((q, i) => q - last[i]); last = v; return d; }); };
  const data = { period: 600, cars: {}, trains: {}, platforms: [], routes: [], trips: [], tracks: [[1, ...line([[-60, 0, 0], [0, 0, 0]])], [1, ...line([[0, 0, 0], [80, 0, 0]])], [1, ...line([[0, 0, 0], [80, 9, 0]])], [1, ...line([[0, 0, 0], [80, 11, 0]])]] };
  const made = await buildRails(data, () => 0, { defines: {}, uniforms: {} }, async () => {}, "us"), ties = [], rails = [];
  made.group.traverse((o) => {
    const p = o.geometry?.attributes.position, a = o.geometry?.attributes.aAbout;
    if (o.renderOrder !== 8 || !a) return;
    const at = o.geometry.index.array;
    for (let i = 0; i < at.length; i += 6) if (a.getY(at[i]) > 195) (a.getY(at[i]) % 10 === 2 ? rails : ties).push([0, 1, 2, 5].map((k) => [p.getX(at[i + k]), p.getZ(at[i + k])]));
  });
  const inside = (c, [x, y]) => { const s = c.map((q, i) => { const r = c[(i + 1) % 4]; return (r[0] - q[0]) * (y - q[1]) - (r[1] - q[1]) * (x - q[0]); }); return s.every((v) => v > -1e-4) || s.every((v) => v < 1e-4); };
  assert.ok(rails.length > 1);
  for (const c of rails) for (const t of [0.1, 0.5, 0.9]) { const at = [0, 1].map((k) => ((c[0][k] + c[1][k]) * (1 - t) + (c[3][k] + c[2][k]) * t) / 2); assert.ok(ties.some((q) => inside(q, at)), `no ties at ${at}`); }
  made.dispose();
});
