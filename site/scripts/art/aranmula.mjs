// Aranmula's landmarks: original shapes drawn from OpenStreetMap outlines and openly licensed photos, which places/in/aranmula/SOURCES.md lists.
// Run after each build of the place, from the repository's folder: node site/scripts/art/aranmula.mjs places/in/aranmula GITHUB_USERNAME [name ...], then: npm run roads -- places/in/aranmula
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, mix, plus, rect, round, shape, sub, unit } from "./tools.mjs";

const { abs, cos, max, min, PI, sin } = Math, METERS = 111320;
const BLACK = "stone #2f2c2a", MARK = "paint #dcd8cc", GRANITE = "stone #77716a", RUBBLE = "ashlar #6f675b", STEP = "concrete #9a9183", CREAM = "paint #e9dcae", BROWN = "paint #8a4a35", BLUE = "paint #2f7d95", DEEP = "paint #1f4f63", RED = "slate #9a3b31", TILE = "slate #86503f", OLD_TILE = "slate #7a5042", WOOD = "plain #3f2a22", RACK = "plain #2b2321", SHELF = "plain #57463a", GOLD = "gold #c79a3c", STEEL = "metal #8d9296", ORANGE = "paint #c9643a", PLAIN = "paint #d5cdbd", THATCH = "wood #8f7350", POLE = "wood #6d5a45";

/** A drawing whose bars have their outside listed first, so they catch the light from the right side. */
function drawing() {
  const g = shape(), bar = g.bar;
  g.bar = (m, a, b, w, h = w) => { const from = g.sets.get(m)?.length ?? 0; bar(m, a, b, w, h); const s = g.sets.get(m); for (let i = from; i < s.length; i += 9) for (let k = 3; k < 6; k++) [s[i + k], s[i + k + 3]] = [s[i + k + 3], s[i + k]]; };
  return g;
}
/** The middle, width and depth of a block given by its west, east, north and south edges. */
const block = (west, east, north, south) => [(west + east) / 2, (north + south) / 2, east - west, south - north];
const slab = (s, m, b, y0, y1) => s.box(m, ...block(...b), y0, y1);

/** A tiled roof with a gable at both ends. `way` is the ridge's direction, and `lean` moves the ridge's ends outward, as on Kerala's temples. */
function gabled(s, roof, [x, z, w, d], eave, ridge, way, over = 0.8, { end = WOOD, lean = 0, under = true } = {}) {
  const [a, b, c, e] = rect(x, z, w + over * 2, d + over * 2, eave);
  const [p, q, p2, q2] = way === "x" ? [a[0], b[0], a[0] - lean, b[0] + lean].map((v) => [v, ridge, z]) : [a[2], c[2], a[2] + lean, c[2] - lean].map((v) => [x, ridge, v]);
  if (way === "x") { s.quad(roof, a, b, q2, p2); s.quad(roof, c, e, p2, q2); s.tri(end, b, c, q); s.tri(end, e, a, p); }
  else { s.quad(roof, b, c, q2, p2); s.quad(roof, e, a, p2, q2); s.tri(end, a, b, p); s.tri(end, c, e, q); }
  if (under) s.quad(WOOD, a, e, c, b);
}
/** The usual roof of a Kerala temple: four slopes below, and a ridge with a small gable at each end above. */
function crowned(s, roof, [x, z, w, d], eave, ridge, way, over = 0.8, end = WOOD) {
  const W = w + over * 2, D = d + over * 2, cut = ((way === "x" ? D : W) / 2) * 0.42, middle = eave + (ridge - eave) * 0.42;
  s.skin(roof, [rect(x, z, W, D, eave), rect(x, z, W - cut * 2, D - cut * 2, middle)], { base: true });
  gabled(s, roof, [x, z, W - cut * 2, D - cut * 2], middle, ridge, way, 0, { lean: 0.6, under: false, end });
}
/** Four sloping sides of a lower roof around a wall that goes on above it. */
const skirt = (s, roof, [x, z, w, d], eave, top, over, inset) => s.skin(roof, [rect(x, z, w + over * 2, d + over * 2, eave), rect(x, z, w - inset * 2, d - inset * 2, top)], { base: true });
const finial = (s, x, z, y, h, m = GOLD) => s.skin(m, [round(h * 0.17, y, 8, x, z), round(h * 0.28, y + h * 0.3, 8, x, z), round(h * 0.12, y + h * 0.55, 8, x, z), round(h * 0.03, y + h, 8, x, z)], { base: true });

/** The gilded flagmast on its black base: rings all the way up. */
function flagmast(s, x, z, h) {
  s.box(BLACK, x, z, 1.7, 1.7, -0.4, 0.6);
  const rings = [round(0.7, 0.6, 12, x, z), round(0.72, 1, 12, x, z), round(0.27, 1.7, 12, x, z)], n = Math.round(h / 0.75);
  for (let i = 1; i < n; i++) { const up = 1.7 + ((h - 3) * i) / n, r = 0.24 - (0.07 * i) / n; rings.push(round(r, up, 12, x, z), round(r + 0.07, up + 0.06, 12, x, z), round(r, up + 0.12, 12, x, z)); }
  rings.push(round(0.17, h - 1.2, 12, x, z), round(0.5, h - 1, 12, x, z), round(0.1, h - 0.6, 12, x, z), round(0.04, h, 12, x, z));
  s.skin(GOLD, rings);
  // The dark railing around it.
  for (const f of [-1, 1]) for (const y of [0.12, 1.75]) { s.box(RACK, x, z + f * 1.5, 3.1, 0.1, y, y + 0.1); s.box(RACK, x + f * 1.5, z, 0.1, 2.9, y, y + 0.1); }
  for (let i = 0; i <= 8; i++) for (const f of [-1, 1]) { const o = -1.5 + (i * 3) / 8; s.box(RACK, x + o, z + f * 1.5, 0.08, 0.08, -0.4, 1.8); s.box(RACK, x + f * 1.5, z + o, 0.08, 0.08, -0.4, 1.8); }
}
/** A dark lamp pillar of many plates, on a square base. */
function lamps(s, x, z, h, tiers) {
  s.box(BLACK, x, z, 1.7, 1.7, 0, 0.35); s.box(BLACK, x, z, 1.3, 1.3, 0.35, 0.75);
  const rings = [round(0.4, 0.75, 10, x, z), round(0.14, 1, 10, x, z)];
  for (let i = 0; i < tiers; i++) { const y = 1.3 + ((h - 1.9) * i) / tiers, r = 0.42 - (0.2 * i) / tiers; rings.push(round(0.1, y, 10, x, z), round(r, y + 0.08, 10, x, z), round(r, y + 0.13, 10, x, z), round(0.09, y + 0.18, 10, x, z)); }
  rings.push(round(0.18, h - 0.35, 10, x, z), round(0.02, h, 10, x, z));
  s.skin("metal #35312d", rings);
}
/** A wall of wooden racks for small oil lamps on a black stone base, as seen on the temple's cloister. `sides` are the faces that people see. */
function racks(s, [w, e, n, so], base, top, sides) {
  slab(s, BLACK, [w, e, n, so], -0.1, base - 0.15); slab(s, "stone #8a5a40", [w + 0.12, e - 0.12, n + 0.12, so - 0.12], base - 0.15, base);
  const [a, b, c, d] = [w + 1, e - 1, n + 1, so - 1];
  slab(s, RACK, [a, b, c, d], base, top);
  for (const side of sides) {
    const flat = side === "n" || side === "s", z = side === "n" ? c - 0.07 : d + 0.07, x = side === "w" ? a - 0.07 : b + 0.07;
    for (let y = base + 0.25; y < top - 0.1; y += 0.36) flat ? s.box(SHELF, (a + b) / 2, z, b - a, 0.16, y, y + 0.07) : s.box(SHELF, x, (c + d) / 2, 0.16, d - c, y, y + 0.07);
    const long = flat ? b - a : d - c, count = Math.round(long / 1.1);
    for (let i = 0; i <= count; i++) { const at = (i * long) / count; flat ? s.box(RACK, a + at, z, 0.1, 0.2, base, top) : s.box(RACK, x, c + at, 0.2, 0.1, base, top); }
  }
}

// The temple. Meters east and south of 9.32785, 76.68752, and up from the yard.
const TEMPLE = [9.32785, 76.68752], spotOf = ([lat, lon], x, z) => [lat - z / METERS, lon + x / (METERS * cos((lat * PI) / 180))].map((n) => Math.round(n * 1e7) / 1e7);
const passage = (at, width, height, ...ends) => ({ width, height, ends: ends.map(([x, z]) => spotOf(at, x, z)) });
/** The middle of the east gate and of its stairs, and how far the street lies below the yard. */
const GATE = -21, STREET = -2.8, FOOT = 93.6;
// Under the pavilion, through the gate, and under the long shelter. Both models need all of them, because each outline covers the whole yard.
const WAYS = [passage(TEMPLE, 16, 2.9, [78, -18.3], [60.9, -18.3]), passage(TEMPLE, 3.6, 3.2, [101, GATE], [74.6, GATE]), passage(TEMPLE, 19.4, 3, [-26, 13.8], [74, 13.8])];

function temple() {
  const s = drawing();
  // The cloister: racks of lamps on a black base, under red roofs with a steep slope on both sides.
  const [w, e, n, so] = [0, 48.5, -43.5, 0.2], ranges = [[[w, 5.2, n, so], "w"], [[w, e, -6, so], "s"], [[w, e, n, -34.3], "n"], [[38, e, n, so], "e"]];
  for (const [b, side] of ranges) racks(s, b, 0.85, 3.1, [side]);
  // Its roof is one ring, with a ridge all the way round.
  const ring = (inset, y) => rect((w + e) / 2, (n + so) / 2, e - w - inset * 2, so - n - inset * 2, y), [out, top, inner] = [ring(-0.3, 2.9), ring(3.3, 5.6), ring(6.9, 2.9)];
  for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; s.quad(RED, out[i], out[k], top[k], top[i]); s.quad(RED, top[i], top[k], inner[k], inner[i]); s.quad(WOOD, out[k], out[i], inner[i], inner[k]); }
  // A small gable near each end of the north and south sides, as a photo shows it at the northeast corner.
  for (const x of [w + 6, e - 6]) for (const z of [n + 3.3, so - 3.3]) { const f = z < -20 ? -1 : 1; gabled(s, RED, [x, z + f * 0.9, 2.2, 2.6], 4.5, 6.1, "z", 0.2, { end: BLUE, lean: 0.25 }); finial(s, x, z, 6, 0.7, WOOD); }
  // Doors in the middle of the west, north and south sides. A photo shows the one in the north.
  for (const [x, z, a, b] of [[24, n + 0.9, 1.9, 0.35], [24, so - 0.9, 1.9, 0.35], [w + 0.9, -19.6, 0.35, 1.9]]) { s.box(BLACK, x, z, a, b, 0.85, 3); s.box("wood #a5562f", x, z, a > 1 ? 1 : a + 0.06, b > 1 ? 1 : b + 0.06, 0.85, 2.8); s.box(BLACK, x + (a < 1 ? -0.9 : 0), z + (a > 1 ? (z < -20 ? -0.9 : 0.9) : 0), 1.8, 1.8, -0.1, 0.45); }
  // The east side has a lower roof of its own in front of the high one.
  for (const [a, b] of [[n + 0.4, -24.6], [-14.6, so - 0.4]]) { s.quad(RED, [e + 1.1, 2.6, b], [e + 1.1, 2.6, a], [e - 1.6, 3.7, a], [e - 1.6, 3.7, b]); s.box(WOOD, e + 1.05, (a + b) / 2, 0.12, b - a, 2.45, 2.62); }
  // The entrance hall: black pillars, a cream slope with red points, a floor of dark wood, and a roof that joins the cloister's, with its gable to the east.
  {
    const b = block(47, 56.4, -24.2, -15), [x, z, wide, deep] = b;
    s.box(BLACK, x, z, wide, deep, -0.1, 0.55);
    for (const zz of [-23.7, -21.2, -18, -15.5]) for (const xx of [51.5, 55.9]) s.box(BLACK, xx, zz, 0.55, 0.55, 0.55, 2.35);
    for (const zz of [-23.7, -15.5]) s.box(CREAM, 49, zz, 3.6, 0.3, 0.55, 2.35);
    s.skin(CREAM, [rect(x, z, wide + 1.3, deep + 1.3, 2.3), rect(x, z, wide + 1.3, deep + 1.3, 2.5), rect(x, z, wide - 1.4, deep - 1.4, 3.1), rect(x, z, wide - 1.8, deep - 1.8, 3.6)], { base: true });
    for (let i = 0; i <= 5; i++) for (const zz of [-24.75, -14.45]) s.box(ORANGE, 49 + i * 1.45, zz, 0.32, 0.12, 2.5, 2.82);
    for (let i = 0; i <= 5; i++) s.box(ORANGE, 57, -23.8 + i * 1.68, 0.12, 0.32, 2.5, 2.82);
    s.box(WOOD, x, z, wide - 1.4, deep - 1.4, 3.6, 4.5);
    s.skin(RED, [rect(x - 2, z, wide + 5.6, deep + 1.8, 4.1), rect(x - 2.8, z, wide + 1.8, deep - 2.6, 5.5)], { base: true });
    gabled(s, RED, [x - 3.4, z, wide + 3.4, deep - 2.6], 5.3, 7, "x", 0, { lean: 0.5, under: false });
    for (const xx of [42.4, 49, 55]) finial(s, xx, z, 6.9, 0.9, WOOD);
  }
  // No photo shows the round sanctum inside, so it is a plain round block on its outline, no higher than the cloister that hides it.
  s.skin(PLAIN, [round(7.9, 0, 40, 20.3, -19.4), round(7.9, 3.2, 40, 20.3, -19.4)]);
  slab(s, PLAIN, [27, 38, -23.4, -15.4], 0, 3.2);
  flagmast(s, 59.4, -19.6, 15);
  for (const z of [-28.5, -10.7]) lamps(s, 57, z, 4.6, 7);
  for (const z of [-33.5, -6]) lamps(s, 53.6, z, 2.9, 4);
  // The open pavilion between the flagmast and the gate: its map outline is the roof's.
  {
    const b = [62, 77, -24.6, -12], [x, z, wide, deep] = block(...b);
    s.box(GRANITE, x, z, wide, deep, -0.7, 0.21);
    for (let i = 0; i <= 5; i++) for (const zz of [-24, -20.9, -16, -12.6]) { s.box(BLACK, 62.6 + i * 2.76, zz, 0.42, 0.42, 0.1, 3.2); }
    crowned(s, OLD_TILE, [x, z, wide, deep], 3, 6.6, "x", 0.6);
  }
  // Halls in the yard with tiled roofs over plain walls, on their outlines.
  for (const [b, eave, ridge, way] of [[[26.6, 53.4, -58.2, -51.5], 2.8, 5, "x"], [[31, 74.6, -66.8, -60.4], 3, 5.6, "x"], [[77.2, 82.6, -56.6, -29.6], 3, 5.8, "z"], [[80.6, 88.4, -12.8, 5.6], 3, 6, "z"], [[-32.6, -19.6, -72, -37.4], 3, 5.8, "z"], [[-33, -27, -31.6, -19.6], 2.8, 4.8, "z"]]) { slab(s, RUBBLE, b, -5.5, -0.4); slab(s, CREAM, b, -0.4, eave); slab(s, BLACK, [b[0] - 0.05, b[1] + 0.05, b[2] - 0.05, b[3] + 0.05], -0.4, 0.5); gabled(s, TILE, block(...b), eave - 0.1, ridge, way, 0.8, { end: CREAM }); }
  // The long shelter for the feast. The map has its outline and no photo shows it, so it is a plain low roof on posts.
  for (let i = 0; i <= 16; i++) for (const z of [5.4, 13.8, 22.2]) s.box("metal #7d8184", -22.6 + i * 5.81, z, 0.24, 0.24, -0.3, 3.7);
  gabled(s, "metal #868b88", block(-23, 70.8, 5, 22.6), 3.6, 5.2, "x", 0.4, { end: "metal #868b88" });
  for (const [x, z, a] of [[-14, 0, 4.2], [-19.4, 0, 2.6], [-10, -6, 3]]) { s.box(PLAIN, x, z, a, a, 0, 2.4); s.skin(TILE, [rect(x, z, a + 1, a + 1, 2.3), rect(x, z, 0.2, 0.2, 3.8)], { base: true }); }
  // Balabhadran's shrine stands in the lower court north of the cloister.
  { const b = [1.9, 22.8, -61.7, -52.6]; slab(s, CREAM, b, -3.1, -0.2); slab(s, BLACK, [b[0] - 0.05, b[1] + 0.05, b[2] - 0.05, b[3] + 0.05], -3.1, -2.4); gabled(s, OLD_TILE, block(...b), -0.4, 2.2, "x", 0.8, { end: CREAM }); }
  return { s, id: "aranmula-parthasarathy-temple", at: TEMPLE, building: "r3824886", name: "Aranmula Parthasarathy Temple", terrainFit: true, replaces: ["w288287573", "w798679800", "w953992385", "w1582349984"],
    gates: WAYS,
    notes: "The outlines are OpenStreetMap's, and those of the smaller halls come from open satellite outlines. The cloister, the entrance hall, the flagmast and the lamp pillars are drawn from openly licensed photos, to about 1 m. No photo shows the round sanctum or the long shelter for the feast, so those are a plain block and a plain roof on their outlines. The heights of the other halls are estimated." };
}

/** The compound's edge from OpenStreetMap: corners in meters east and south of the temple's spot. */
const EDGE = [[-34.1, 26.5], [82.4, 29.7], [84.6, -47], [85.2, -72.2], [31.4, -73.7], [12.9, -74.2], [-31.3, -75.5]];
function walls() {
  const s = drawing();
  /** A stone wall with a cream parapet. `foot` is how deep it reaches, and `up` how high the parapet stands. */
  const run = (a, b, foot = -4.5, up = 1.15) => { const p = (q, y) => [q[0], y, q[1]]; s.bar(RUBBLE, p(a, (foot + up - 0.35) / 2), p(b, (foot + up - 0.35) / 2), 0.6, up - 0.35 - foot); s.bar(CREAM, p(a, up - 0.15), p(b, up - 0.15), 0.8, 0.4); };
  run(EDGE[0], EDGE[1]); run(EDGE[1], [83.3, 5.8]); run([84.4, -57], EDGE[3]); run(EDGE[3], EDGE[4]); run(EDGE[5], EDGE[6], -5.5); run(EDGE[6], EDGE[0], -5.5);
  // The wall between the yard and the lower court, seen in a photo, and stairs between the two. Where the stairs are is a guess.
  run([-19, -47.4], [25.4, -47.4], -4, 0.95); run([25.4, -47.4], [25.4, -59.6], -4, 0.95); run([-19, -47.4], [-19, -74.8], -4, 0.95);
  for (let i = 0; i < 16; i++) s.box(STEP, 41.7 - i * 0.65, -70.4, 0.65, 4.6, -3.6, -0.02 - (i * 3) / 16);
  // The east gate. Heights and widths are measured in a photo taken from the street.
  const z = GATE;
  s.box(BLACK, 81.6, z, 12.4, 13.2, STREET, 0);
  for (const f of [-1, 1]) {
    for (const [y, m] of [[0, BLACK], [0.42, MARK], [0.5, BLACK], [0.88, MARK], [0.96, BLACK]]) s.box(m, 82.6, z + f * 4.5, 9.8, 4.2, y, y + (m === MARK ? 0.08 : 0.38));
    s.box(CREAM, 81.4, z + f * 4.2, 6.2, 4.4, 1.2, 2.9);
    s.box("paint #6d6048", 84.52, z + f * 3.6, 0.1, 0.9, 1.5, 2.4);
    for (const zz of [2.2, 4.4, 6.4]) { s.skin(BLACK, [round(0.28, 1.2, 8, 86.9, z + f * zz), round(0.2, 1.5, 8, 86.9, z + f * zz), round(0.19, 2.4, 8, 86.9, z + f * zz), round(0.32, 2.75, 8, 86.9, z + f * zz)]); }
    for (const zz of [1.95, 2.9]) s.skin(BLACK, [round(0.36, 0, 8, 88.3, z + f * zz), round(0.24, 0.5, 8, 88.3, z + f * zz), round(0.24, 2.7, 8, 88.3, z + f * zz), round(0.36, 3.3, 8, 88.3, z + f * zz)]);
  }
  s.box(WOOD, 81.4, z, 6, 4.2, 3.2, 3.5);
  // The lower roof, the porch with its blue carved gable, and the brown band above them.
  skirt(s, TILE, [82, z, 10, 13.4], 2.6, 4.5, 0.9, 1.6);
  s.box(WOOD, 88, z, 1.8, 5.8, 3.2, 3.4);
  gabled(s, TILE, [86.4, z, 4.8, 5.8], 3.3, 5.6, "x", 0.5, { end: DEEP, lean: 0.25 });
  for (const f of [-1, 1]) s.bar(BLUE, [89.42, 3.3, z + f * 3.45], [89.42, 5.68, z], 0.14, 0.34);
  s.box(BROWN, 81.8, z, 8, 10.4, 4.3, 4.75);
  // The upper floor of blue slats, which leans out to its eaves, wider in the middle.
  const flare = (m, x0, z0, a, b, y0, y1, out) => s.skin(m, [rect(x0, z0, a, b, y0), rect(x0, z0, a + out * 2, b + out * 2, y1)], { base: true });
  flare(BLUE, 81.8, z, 8, 10.4, 4.75, 6, 0.7); flare(BLUE, 83.4, z, 7, 5, 4.75, 6.5, 0.7);
  for (let i = 0; i < 4; i++) { const y = 4.95 + i * 0.27, o = ((y - 4.75) / 1.25) * 0.7 + 0.03; s.box(DEEP, 81.8, z, 8 + o * 2, 10.4 + o * 2, y, y + 0.06); }
  for (let i = 0; i < 5; i++) { const y = 4.95 + i * 0.3, o = ((y - 4.75) / 1.75) * 0.7 + 0.03; s.box(DEEP, 83.4, z, 7 + o * 2, 5 + o * 2, y, y + 0.06); }
  for (const f of [-1, 1]) s.box("paint #16262c", 86, z + f * 3.9, 0.9, 0.6, 5.1, 5.75);
  crowned(s, TILE, [81.8, z, 9, 11.6], 5.9, 8.2, "z", 0.9, BLUE);
  // The middle part comes forward, with a small gable on top. The sign's words are left out.
  skirt(s, TILE, [83.4, z, 8, 6.2], 6.4, 7.7, 0.5, 2);
  s.box("paint #27586b", 87.95, z, 0.12, 2.8, 5.75, 6.15);
  s.box(DEEP, 84.6, z, 4.4, 2, 7.2, 7.9);
  gabled(s, TILE, [84.8, z, 4.6, 2.2], 7.8, 9.3, "x", 0.5, { end: DEEP, lean: 0.35 });
  for (const f of [-1, 1]) s.bar(BLUE, [87.72, 7.8, z + f * 1.65], [87.72, 9.36, z], 0.12, 0.24);
  // Eighteen black steps with pale edges, and wide stepped banks on both sides.
  const rise = -STREET / 18, going = (FOOT - 88) / 18;
  for (let i = 0; i < 18; i++) { const x = 88 + (i + 0.5) * going, y = -i * rise; s.box(BLACK, x, z, going, 10.6, STREET - 0.4, y); s.box(MARK, x + going / 2 + 0.006, z, 0.02, 10.5, y - 0.07, y - 0.005); }
  for (const f of [-1, 1]) for (let i = 0; i < 7; i++) { const y = 0.9 - i * 0.52, x1 = 88.2 + i * 0.75; s.box(BLACK, (84 + x1) / 2, z + f * 7.8, x1 - 84, 4.8, STREET - 0.4, y); s.box(MARK, x1 + 0.006, z + f * 7.8, 0.02, 4.7, y - 0.09, y - 0.01); }
  for (const f of [-1, 1]) for (const h of [0.55, 0.95]) s.bar(STEEL, [88.2, h, z + f * 4.6], [FOOT, STREET + h, z + f * 4.6], 0.07);
  for (const f of [-1, 1]) for (let i = 0; i <= 4; i++) { const t = i / 4; s.bar(STEEL, [mix(88.2, FOOT, t), t * STREET, z + f * 4.6], [mix(88.2, FOOT, t), t * STREET + 0.98, z + f * 4.6], 0.07); }
  // The small orange and blue shrine for offerings beside the stairs.
  { const [x, y, q] = [92.6, STREET, z + 7.9]; s.box(DEEP, x, q, 2.3, 2.3, y - 0.3, y + 0.5); s.box(ORANGE, x, q, 2, 2, y + 0.5, y + 2.3); s.box(CREAM, x, q, 2.06, 1.2, y + 0.6, y + 2.2); s.box(CREAM, x, q, 1.2, 2.06, y + 0.6, y + 2.2); s.skin(ORANGE, [rect(x, q, 3, 3, y + 2.3), rect(x, q, 2, 2, y + 2.9)], { base: true }); s.box(CREAM, x, q, 1.8, 1.8, y + 2.9, y + 3.3); s.box(ORANGE, x, q, 2.1, 2.1, y + 3.3, y + 3.6); s.skin("paint #a03a34", [round(0.45, y + 3.6, 12, x, q), round(0.75, y + 4, 12, x, q), round(0.6, y + 4.4, 12, x, q), round(0.12, y + 4.6, 12, x, q)]); finial(s, x, q, y + 4.6, 0.7); }
  // The river steps, 57 of them, between two walls of rubble. The map has their outline.
  const top = [[12.9, -74.2], [31.4, -73.7]], low = [[9.5, -98.3], [26.6, -101.2]], N = 57, y = (i) => COURT - (i * (COURT - WATER + 0.35)) / N, at = (k, t) => [mix(top[k][0], low[k][0], t), mix(top[k][1], low[k][1], t)];
  for (let i = 0; i < N; i++) { const [a, b, c, d] = [at(0, i / N), at(1, i / N), at(1, (i + 1) / N), at(0, (i + 1) / N)], h = y(i), g = y(i + 1) - 0.3, p = (q, v) => [q[0], v, q[1]]; s.quad(STEP, p(a, h), p(b, h), p(c, h), p(d, h)); s.quad(GRANITE, p(d, h), p(c, h), p(c, g), p(d, g)); }
  for (const k of [0, 1]) { const f = k ? 0.35 : -0.35, p = (t, h) => { const q = at(k, t); return [q[0] + f, h, q[1]]; }; for (let i = 0; i < 6; i++) { const [t, u] = [i / 6, (i + 1) / 6], a = [y(t * N), y(u * N)]; s.bar(RUBBLE, p(t, a[0] - 0.1), p(u, a[1] - 0.1), 0.7, 4.6); } }
  return { s, id: "aranmula-temple-east-gate", at: TEMPLE, building: "w288286054", name: "Aranmula Temple East Gate and River Steps", hollow: true, terrainFit: true,
    gates: [...WAYS, passage(TEMPLE, 13, 5, [20.5, -66], [19, -108]), passage(TEMPLE, 4, 5, [45, -70.4], [28, -70.4])],
    notes: "The compound's edge and the outline of the river steps are OpenStreetMap's. The east gate, its 18 steps and the parapet beside the lower court are measured in openly licensed photos, to about 0.5 m, and the walls beside the river steps are drawn from another. The other sides of the wall, the lower court's size and the stairs down to it are estimated. The gate's painted sign, posters and lettering are left out." };
}
/** Heights of the lower court and of the river, counted from the yard. */
const COURT = -3, WATER = -12.9;

/** One palliyodam, Aranmula's snake boat: a slim black hull of about 31 m, whose stern curls up some 6 m. `x` runs from the middle to the bow. It floats on height 0. */
function palliyodam(g, [x0, z0], degrees, base = 0) {
  const HULL = "wood #1f1a18", INNER = "wood #7a5a3a", BRASS = "gold #c79a3c", a = (degrees * PI) / 180, c = cos(a), d = sin(a), q = (x, y, z) => [x0 + x * c - z * d, base + y, z0 + x * d + z * c];
  // The line of the rim, from the stern's tip to the bow: how far along, how high, and half the width there.
  const RIM = [[-15.4, 6, 0.05], [-15.5, 5.3, 0.1], [-15.1, 4.2, 0.16], [-14.3, 3.1, 0.24], [-13.1, 2.1, 0.36], [-11.2, 1.25, 0.52], [-8, 0.72, 0.7], [-4, 0.5, 0.78], [0, 0.45, 0.8], [5, 0.5, 0.76], [9.5, 0.7, 0.6], [12.5, 1.05, 0.4], [14.6, 1.5, 0.2], [15.6, 1.8, 0.06]];
  const deep = (i) => { const [x, y] = RIM[i]; return x < -11 ? [x + 0.55 + (y > 3 ? 0.25 : 0), y - 0.75 - (y < 2 ? 0.3 : 0)] : [x - (x > 12 ? 0.35 : 0), max(-0.35, y - 1)]; };
  const line = (i) => { const [x, y, w] = RIM[i], [kx, ky] = deep(i); return [q(x, y, -w), q(mix(x, kx, 0.75), mix(y, ky, 0.75), -w * 0.72), q(kx, ky, 0), q(mix(x, kx, 0.75), mix(y, ky, 0.75), w * 0.72), q(x, y, w)]; };
  for (let i = 0; i + 1 < RIM.length; i++) {
    const A = line(i), B = line(i + 1);
    for (let k = 0; k < 4; k++) g.quad(HULL, B[k], B[k + 1], A[k + 1], A[k]);
    const inner = (j) => { const [x, y, w] = RIM[j], [kx, ky] = deep(j); return [-1, 1].map((f) => q(mix(x, kx, 0.25), mix(y, ky, 0.25), f * w * 0.95)); }, F = inner(i), G = inner(i + 1);
    g.quad(INNER, F[0], G[0], G[1], F[1]);
    for (const k of [0, 4]) g.bar(i < 5 ? BRASS : INNER, A[k], B[k], 0.09, 0.09);
  }
  for (let x = -9; x < 12; x += 1.5) { const w = along(RIM.map((r) => [r[0] === -15.5 ? -15.41 : r[0], r[2]]).sort((m, n) => m[0] - n[0]), x), y = along(RIM.map((r) => [r[0], r[1]]).sort((m, n) => m[0] - n[0]), x); g.bar(INNER, q(x, y - 0.06, -w), q(x, y - 0.06, w), 0.24, 0.05); }
  // Silk umbrellas on poles, in the middle.
  for (const x of [-3.4, 3.2]) {
    g.bar("wood #8a6a42", q(x, 0.2, 0), q(x, 3, 0), 0.06);
    const [cx, , cz] = q(x, 0, 0), ring = (r, y) => round(r, base + y, 12, cx, cz);
    g.skin("paint #b5322c", [ring(0.95, 2.55), ring(0.95, 2.8)], { cap: false }); g.skin("gold #d3a23f", [ring(1, 2.78), ring(0.72, 3), ring(0.1, 3.2)], { base: true });
  }
}
/** Four boats on the river below the temple's steps. Meters east and south of the spot. */
function boats() {
  const s = drawing();
  for (const [x, z, turn] of [[17, 13, -14], [-8, 2, -13], [-31, 14, -17], [-46, -3, -12]]) palliyodam(s, [x, z], turn);
  return { s, id: "aranmula-palliyodams", at: BOATS, building: "w1547643665", name: "Aranmula Snake Boats", partly: true, terrainFit: true,
    notes: "Typical palliyodams, not particular boats: their number and places are chosen for the map, and most of the year the boats lie in sheds. Their length of about 31 m and the stern's height of about 6 m follow published descriptions, and the shape follows openly licensed photos of Kerala's snake boats. The outline of the steps beside them is OpenStreetMap's." };
}
const BOATS = spotOf(TEMPLE, 0, -122);

// Kozhencherry's old bridge: OpenStreetMap has its line. `u` runs in meters from the west bank, `v` to the south, `h` above the road.
const WEST = [9.3382284, 76.70308], BANK = [9.3375556, 76.7044502], KX = METERS * cos((9.338 * PI) / 180), LINE = [(BANK[1] - WEST[1]) * KX, -(BANK[0] - WEST[0]) * METERS], LONG = Math.hypot(...LINE), [ux, uz] = LINE.map((v) => v / LONG), ROAD = 10.5;
const bridgeSpot = (u) => [WEST[0] - (uz * u) / METERS, WEST[1] + (ux * u) / KX].map((n) => Math.round(n * 1e7) / 1e7);
function bridge() {
  const s = drawing(), p = (u, v, h) => [ux * (u - LONG / 2) - uz * v, h, uz * (u - LONG / 2) + ux * v], bar = (m, a, b, w, h) => s.bar(m, p(...a), p(...b), w, h);
  const SPANS = 4, span = LONG / SPANS, WHITE = "concrete #d9d0b0", GRAY = "concrete #6f6a62", HANGER = "paint #a8574c", half = 3.4;
  for (let i = 0; i < SPANS; i++) {
    const a = i * span + 3.3, b = (i + 1) * span - 3.3, N = 12, rise = 5.8, arch = (t) => [mix(a, b, t), 4 * rise * t * (1 - t)];
    for (const v of [-half - 0.35, half + 0.35]) {
      for (let k = 0; k < N; k++) { const [m, n] = [arch(k / N), arch((k + 1) / N)]; bar(WHITE, [m[0], v, m[1]], [n[0], v, n[1]], 0.5, 0.75); }
      for (let k = 1; k < N; k++) { const [u, h] = arch(k / N); bar(HANGER, [u, v, -0.2], [u, v, h], 0.22); }
    }
    for (const k of [4, 6, 8]) { const [u, h] = arch(k / N); bar(WHITE, [u, -half - 0.35, h], [u, half + 0.35, h], 0.3, 0.4); }
  }
  bar(GRAY, [0, 0, -0.75], [LONG, 0, -0.75], half * 2 + 1.2, 1.1);
  for (const v of [-half - 0.35, half + 0.35]) { bar(GRAY, [0, v, -0.45], [LONG, v, -0.45], 0.6, 1.3); bar(HANGER, [0, v, 0.95], [LONG, v, 0.95], 0.14); bar(HANGER, [0, v, 0.55], [LONG, v, 0.55], 0.1); }
  for (let i = 1; i < SPANS; i++) {
    const cap = (h, r) => { const [x, , z] = p(i * span, 0, 0); return Array.from({ length: 20 }, (_, k) => { const t = (k / 20) * 2 * PI, u = r * cos(t), v = (r + 2) * -sin(t); return [x + ux * u - uz * v, h, z + uz * u + ux * v]; }); };
    s.skin(GRAY, [cap(-ROAD - 1, 1.7), cap(-3, 1.25), cap(-2.6, 1.6), cap(-1.3, 1.7)]);
  }
  return { s, id: "kozhencherry-old-bridge", at: bridgeSpot(LONG / 2), building: "w287466003", name: "Kozhencherry Old Bridge", partly: true,
    road: { height: ROAD, width: 6.6, ends: [bridgeSpot(0), bridgeSpot(LONG)], along: [0, 0.25, 0.5, 0.75, 1].map((t) => [...bridgeSpot(LONG * t), ROAD]) },
    notes: "The line and the length are OpenStreetMap's. The white arches with their red hangers, the dark deck and the round piers are drawn from an openly licensed photo of February 2007 or later that shows three arches. Four arches in all is an estimate from the length, and so are the road's height over the water and the bridge's width." };
}

// The riverbed at Maramon in February: the long shed with its roof of woven palm leaves, and the footbridge to it.
const MARAMON = [9.334683, 76.702436], SHED = [180, 44], SLOPE = -65;
function convention() {
  const s = drawing(), [long, wide] = SHED, a = (SLOPE * PI) / 180, p = (u, v, y) => [u * cos(a) - v * sin(a), y, u * sin(a) + v * cos(a)], bar = (m, q, r, w, h) => s.bar(m, p(...q), p(...r), w, h);
  // Low roofs side by side, each with a slight ridge, so the whole looks nearly flat.
  const rows = 4, deep = wide / rows;
  for (let i = 0; i < rows; i++) for (let k = 0; k < 10; k++) {
    const [u0, u1] = [k, k + 1].map((n) => -long / 2 + (n * long) / 10), v0 = -wide / 2 + i * deep, v1 = v0 + deep, m = (v0 + v1) / 2, y = 2.7 + ((k * 7 + i * 3) % 4) * 0.05;
    const c = (k + i) % 3 ? THATCH : "wood #8a6f4f", over = 0.4;
    s.quad(c, p(u0, v1 + over, y), p(u1, v1 + over, y), p(u1, m, y + 0.9), p(u0, m, y + 0.9)); s.quad(c, p(u1, v0 - over, y), p(u0, v0 - over, y), p(u0, m, y + 0.9), p(u1, m, y + 0.9));
    s.quad(POLE, p(u0, v0 - over, y - 0.06), p(u1, v0 - over, y - 0.06), p(u1, v1 + over, y - 0.06), p(u0, v1 + over, y - 0.06));
    if (!k) s.tri(THATCH, p(u0, v0 - over, y), p(u0, v1 + over, y), p(u0, m, y + 0.9)); if (k === 9) s.tri(THATCH, p(u1, v1 + over, y), p(u1, v0 - over, y), p(u1, m, y + 0.9));
  }
  for (let i = 0; i <= rows; i++) for (let k = 0; k <= 25; k++) bar(POLE, [-long / 2 + (k * long) / 25, -wide / 2 + i * deep, -0.6], [-long / 2 + (k * long) / 25, -wide / 2 + i * deep, 2.8], 0.16);
  return { s, id: "maramon-convention-shed", at: MARAMON, building: "w1550283880", name: "Maramon Convention Riverbed", partly: true, terrainFit: true, open: true,
    notes: "The riverbed's outline is OpenStreetMap's. The shed of palm leaves stands only for the gathering in February. Its look is drawn from openly licensed photos, and its size of 180 by 44 m and its exact place on the riverbed are estimated from them. The rows of stalls are left out." };
}

/** A palliyodam on trestles at the mapped boatyard of Arattupuzha. */
const YARD = [9.3288285, 76.6469407];
function boatyard() {
  const s = drawing();
  palliyodam(s, [0, 0], 89, 0.75);
  for (const z of [-9, -4.5, 0, 4.5, 9]) { s.box("wood #6d5a45", 0, z, 1.9, 0.3, 0, 0.36); }
  return { s, id: "arattupuzha-palliyodam", at: YARD, building: "w767817983", name: "Arattupuzha Palliyodam", partly: true, terrainFit: true,
    notes: "OpenStreetMap has this village's snake boat and its narrow yard beside the Pamba. No open photo shows the boat or its shed, so a typical palliyodam stands there on low blocks, and the shed is left out." };
}

const LANDMARKS = { temple, walls, boats, bridge, convention, boatyard }, [folder, by, ...only] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the place's folder and your GitHub username.");
const out = mkdtempSync(join(tmpdir(), "aranmula-"));
try {
  for (const name of only.length ? only : Object.keys(LANDMARKS)) {
    const { s, ...o } = LANDMARKS[name](), file = process.env.KEEP ? join(process.env.KEEP, `${o.id}.glb`) : join(out, `${o.id}.glb`);
    writeFileSync(file, glb(s));
    await addLandmark(folder, file, { by, credit: "rajivjc", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/aranmula.mjs", license: "MIT", ...o }, console.log);
  }
} finally { rmSync(out, { recursive: true }); }
