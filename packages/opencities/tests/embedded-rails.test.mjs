import test from "node:test";
import assert from "node:assert/strict";
import { chicagoAtGrade } from "../src/engine/chicago-crossings.ts";
import { embeddedRails, pavedTracks } from "../src/engine/embedded-rails.ts";
import { lineOf } from "../src/engine/rails.ts";

const point = (x, z = 0, y = 0.3) => ({ x, y, z });
const flat = () => 0;
const inStreet = ({ line, embedded }) => line.flatMap((p, i) => embedded[i] ? [[p, line[i + 1]]] : []);

test("a long track drops only at the curbs, even where two streets overlap", () => {
  const split = embeddedRails([[6, 20, -50, 20, 50], [6, 28, -50, 28, 50]], flat);
  const track = [point(-200), point(0), point(100)], path = split(0, track);
  assert.deepEqual(inStreet(path), [[point(7, 0, 0.07), point(17, 0, 0.07)]]);
  assert.deepEqual(path.line.slice(0, 2), track.slice(0, 2));
  assert.equal(path.line.at(-2).y, 0.3, "the long approach retains its ballast height");
  assert.equal(path.embedded.length, path.line.length - 1);
});

test("at a skew crossing the outer corner of the ballast stays off the asphalt", () => {
  const split = embeddedRails([[6, 0, -50, 0, 50]], flat);
  const [[a, b]] = inStreet(split(1, [point(-20, -20), point(20, 20)]));
  const corner = 1.9 / Math.SQRT2;
  assert.ok(Math.abs(a.x + corner + 3) < 0.01);
  assert.ok(Math.abs(b.x - corner - 3) < 0.01);
});

test("both approaches meet the street rails above the asphalt without a step at either curb", () => {
  const data = { tracks: [[1, -200, 0, 3, 400, 0, 0]] };
  const { tracks } = pavedTracks(data, [[9, 0, -50, 0, 50]], flat, [{ x: 0, z: 0 }]);
  const [before, street, after] = tracks.map((t) => lineOf(t, 1));
  for (const [approach, curb] of [[before.at(-1), street[0]], [after[0], street.at(-1)]]) {
    assert.ok(Math.abs(approach.y - 0.07) < 1e-6, `approach ends at ${approach.y} m`);
    assert.ok(Math.hypot(approach.x - curb.x, approach.y - curb.y, approach.z - curb.z) < 1e-6);
  }
});

test("bogies ease down the actual approaches in either direction, not on a nearby or raised line", () => {
  const data = { tracks: [[1, -200, 0, 3, 400, 0, 0]] };
  const paved = pavedTracks(data, [[9, 0, -50, 0, 50]], flat, [{ x: 0, z: 0 }]);
  for (const way of [-1, 1]) {
    const line = [point(-20 * way), point(0), point(20 * way)], at = [0, 20, 40];
    const support = paved.supports(line, at, 0.12);
    assert.equal(support(10), undefined);
    for (const [d, y] of [[14.5, 0.245], [15.5, 0.07], [20, 0.07], [24.5, 0.07], [25.5, 0.245]]) {
      assert.ok(Math.abs(support(d) - y) < 1e-6, `height at ${d} m: ${support(d)}`);
    }
    assert.equal(support(30), undefined);
    assert.equal(paved.supports(line.map((p) => ({ ...p, z: 3 })), at, 0.12), undefined);
    assert.equal(paved.supports(line.map((p) => ({ ...p, y: 7 })), at, 0.12), undefined);
  }
});

test("a long route segment picks up separate crossings despite a small survey offset", () => {
  const data = { tracks: [[1, -3000, 0, 3, 6000, 0, 0]] };
  const sites = [{ x: -128, z: 0 }, { x: 192, z: 0 }];
  const paved = pavedTracks(data, sites.map(({ x }) => [9, x * 2, -50, x * 2, 50]), flat, sites);
  const support = paved.supports([point(-300, -0.2), point(300, -0.2)], [0, 600], 0.12);
  assert.equal(support(172), 0.07);
  assert.equal(support(300), undefined);
  assert.equal(support(492), 0.07);
});

test("Chicago: both MD-W cab bogies sit on the Canal Street grooves at 68.27 seconds", () => {
  // Track 702 and the shorter survey of the outbound route omit different points on the bend.
  const data = { tracks: [[1, -16727, 1410, 3, 53, -66, 0, 37, -51, 0, 34, -52, 0, 62, -99, 0, 138, -260, 0]] };
  const roads = [[9, -3321, 266, -3321, 326, -3326, 465], [9, -3314, 94, -3321, 266]];
  const paved = pavedTracks(data, roads, flat, chicagoAtGrade([41.88639671, -87.61990991]));
  const line = [point(-1640.3, -88.2), point(-1654.1, -114.2), point(-1663.7, -129.3), point(-1667.4, -134.4)];
  const at = [921.494137, 950.929490, 968.822785, 975.123579];
  const support = paved.supports(line, at, 0.12);
  // Measured route distances at the two supports, after the timetable's scale.
  for (const d of [953.83136, 970.83146]) assert.ok(Math.abs(support(d) - 0.07) < 1e-6);
  assert.equal(support(945), undefined);
  assert.deepEqual(at, [921.494137, 950.929490, 968.822785, 975.123579]);
});

test("Canal Street stays level across the sidewalk before the tracks descend", () => {
  const roads = [[9, -3314, 94, -3321, 266]];
  const data = { tracks: [[1, -16603, 1241, 0, 62, -99, 0, 138, -260, -13]] };
  const paved = pavedTracks(data, roads, flat, chicagoAtGrade([41.88639671, -87.61990991]));
  const [street, approach] = paved.tracks.map((t) => lineOf(t, 1));
  assert.ok(street.at(-1).x > -1648, "the cutting starts beyond the sidewalk");
  assert.deepEqual(approach[0], street.at(-1));
  assert.equal(approach.at(-1).y, -1.3);
  const line = lineOf(data.tracks[0], 1), distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const turn = distance(line[0], line[1]), at = [0, turn, turn + distance(line[1], line[2])];
  const support = paved.supports(line, at, 0.12);
  assert.ok(Math.abs(support(turn + distance(line[1], approach[0])) - 0.07) < 1e-6);
});

test("street-running rails follow the pavement across bends and stop at the street ends", () => {
  const ground = (x, z) => 6 + 0.02 * x - 0.01 * z;
  const split = embeddedRails([[6, -20, 40, 0, 40, 20, 40, 40, 60]], ground);
  const track = [[-30, -20], [3, -20], [10, -20], [30, -40]].map(([x, z]) => point(x, z, ground(x, z) + 0.3));
  const spans = inStreet(split(1, track));
  assert.equal(spans[0][0].x, -10);
  assert.ok(Math.abs(spans.at(-1)[1].x - 20) < 0.01);
  for (const [i, [a, b]] of spans.entries()) {
    if (i) assert.deepEqual(a, spans[i - 1][1]);
    for (const p of [a, b]) assert.equal(p.y, ground(p.x, p.z) + 0.07);
  }
  assert.equal(track[1].y, ground(3, -20) + 0.3, "the source line is not lowered");
});

test("nearby streets, narrow paths, freeways and grade separation keep the original track", () => {
  const track = [point(-40), point(40)];
  const beside = embeddedRails([[6, -80, 7, 80, 7], [9, 0, 1, 0, 40], [3, 10, -40, 10, 40], [16, 60, -40, 60, 40]], flat);
  assert.equal(beside(1, track).line, track);
  const across = embeddedRails([[9, 0, -40, 0, 40]], flat);
  for (const kind of [2, 3, 4, 5, 6]) assert.equal(across(kind, track).line, track);
  for (const height of [-4, 5.5]) {
    const separate = [point(-40, 0, height), point(40, 0, height)];
    assert.equal(across(1, separate).line, separate);
  }
});

test("Chicago: Carpenter and Aberdeen share one long track segment, unlike Des Plaines and the Loop", () => {
  // Packed roads and decoded track endpoints from Chicago's scene.json and rails.json.
  const split = embeddedRails([
    [6, -5528, -445, -5557, 707], [6, -5722, -449, -5747, 724],
    [11, -4045, 405, -4044, 337], [11, -1590, -144, -1330, -143], [11, -1057, -142, -1057, -248, -1053, -424],
  ], flat, chicagoAtGrade([41.88639671, -87.61990991]));
  const shared = split(1, [point(-2686.6, -227.6), point(-2968, -222.9)]);
  assert.deepEqual(inStreet(shared).map(([a, b]) => Math.round((a.x + b.x) / 2)), [-2775, -2871]);
  // Des Plaines is mapped flat but the tracks pass under it (FRA 372053A).
  assert.deepEqual(inStreet(split(1, [point(-2011.1, -175.8), point(-2207.2, -171.9)])), []);
  for (const elevated of [[point(-667.8, 69.4, 7), point(-794.3, 69.8, 7)], [point(-530, 122.2, 7), point(-528.3, 208.8, 7)]]) {
    assert.equal(split(3, elevated).line, elevated);
  }
});
