// Ala Moana Center, the university's arena and Waiʻalae Avenue, as plain sections. The arena and the mall's newer wings are from after 1990, so they get simple shapes and no detailed models (see BUILDING.md).
// Outlines and heights are from the 2020 laser scan (NOAA, through USGS 3DEP). Colors and glazing are estimated from open photos or the Waiʻalae field survey.
// It writes one file for each building. Run it again after the map's ground changes:
// node --experimental-strip-types site/scripts/art/honolulu-sections.mjs places/us/honolulu
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";

const folder = process.argv[2], json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { cos, sin, PI, round } = Math;
const ground = groundFrom(json("scene.json").hills), [lat, lon] = json("place.json").center, K = 111320, KX = K * cos((lat * PI) / 180);
const SCAN = "https://www.usgs.gov/3d-elevation-program", COMMONS = "https://commons.wikimedia.org/wiki/", CHECKED = "2026-12-30";
/** From meters on a plan, with its middle at [E, N] and turned counterclockwise by `turn` degrees, to meters east and north. */
const plan = ([e, n], turn) => { const c = cos((turn * PI) / 180), s = sin((turn * PI) / 180); return ([u, v]) => [e + u * c - v * s, n + u * s + v * c]; };
const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

/** Each piece is [outline, from, to, wall, windows, more], with heights in meters above the sea. A piece from null stands on the ground. */
function write(id, name, to, pieces, sources, notes, checked = CHECKED) {
  // Heights in the file count from the average ground under the pieces that stand on it.
  const under = pieces.filter((p) => p[1] === null).flatMap((p) => p[0].map((q) => ground(to(q).map((x) => x * 2)))), zero = under.reduce((a, b) => a + b, 0) / under.length, up = (z) => +(z - zero).toFixed(1);
  const sections = pieces.map(([ring, from, top, wall, windows, more]) => ({ outline: ring.map((q) => { const [e, n] = to(q); return [+(lat + n / K).toFixed(7), +(lon + e / KX).toFixed(7)]; }), ...(from === null ? {} : { base: up(from) }), top: up(top), wall, windows, ...more }));
  const height = Math.max(...sections.map((s) => s.top));
  writeFileSync(join(folder, "buildings", `${id}.json`), `${JSON.stringify({ id, name, by: "andyszy", facts: { height: { value: height, source: SCAN, checked } }, shapeSources: [SCAN, `https://www.openstreetmap.org/${id[0] === "r" ? "relation" : "way"}/${id.slice(1)}`, ...sources], notes, sections }, null, 1)}\n`);
  console.log(id, name, `${height} m,`, sections.length, "sections, ground at", zero.toFixed(1));
}

// ---------- Ala Moana Center ----------
const at = plan([-390, -750], -24.8), CREAM = "#d9d0c0", PALE = "#e4ded2", TAN = "#c4b49c", ROOF = { roofColor: "#c9c6bd" }, SLAB = "#cfc8ba", DECK = { roofColor: "#a9a69e" }, CLAY = { roofColor: "#a8705a" };
/** A wing: shop fronts along the open-air mall, plain walls above, and its roof. */
const wing = (ring, top, wall = CREAM, shops = 13) => [[ring, null, shops, "#7e8a8c", "glass", ROOF], [ring, shops, top, wall, "none", ROOF]];
/** The same on the side where the street is a floor lower. */
const raised = (ring, top, wall = CREAM) => [[ring, null, 8.6, TAN, "bands", ROOF], [ring, 8.6, 13, "#7e8a8c", "glass", ROOF], [ring, 13, top, wall, "none", ROOF]];
const box = (ring, from, top, wall = PALE, more = ROOF) => [ring, from, top, wall, "none", more];
const MALL = (what) => `${what} Outlines and heights are from the 2020 laser scan. Colors, and which walls are glass, are estimated from photos. Simple shapes, because parts of the mall were built after 1990.`;
const mall = (id, name, what, pieces) => write(id, name, at, pieces, [`${COMMONS}Category:Ala_Moana_Center`], MALL(what));

mall("r18559164", "Ala Moana Center", "The parking decks around the shops.", [
  [[[21.7, -117.2], [0.4, -116.6], [-15.8, -93.2], [-16.6, -65.5], [1.2, -62.2], [1.5, -52.2], [-33.4, -51.8], [-33.5, -50.2], [-88.5, -49.2], [-93.9, -56.6], [-93.9, -70.9], [-150.8, -71.9], [-149.8, -127.6], [-142.2, -127.4], [-142.6, -113.3], [-24.7, -113.3], [-25, -152], [-7.8, -152.3], [-7.6, -144.5], [37.8, -143.9], [37.4, -136.9], [105.8, -138.4], [249, -114.6], [316.1, -57.2], [315.6, -45.3], [362.7, -5.4], [405.4, 28.7], [316.9, 135.4], [172, 137.9], [110.1, 138.4], [108.9, 56.4], [104.2, 57], [103.9, 54.1], [141.7, 53.4], [150.7, 54.2], [303.2, 52], [302, -45.5], [292.1, -45.7], [292.1, -61.1], [230.6, -60.3], [230.7, -41.6], [220.7, -41.3], [210.8, -41.4], [210.8, -54.6], [201, -54.7], [200.9, -59.2], [91.1, -57.6], [89.9, -118.2]], null, 8.8, SLAB, "bands", DECK],
  // The upper deck, on the side of the mountains.
  [[[110.1, 57], [303.4, 54], [304, -9], [336, -9], [374, 34], [388, 47], [316, 134.6], [172, 137.1], [111, 137.6]], 11.2, 14.4, SLAB, "bands", DECK],
]);
mall("w495218176", "Ala Moana Center", "The middle of the mall, on the side of the mountains.", [
  ...wing([[-141, -2], [-6, -2], [-6, 20], [-42, 20], [-42, 47], [-112, 47], [-112, 20], [-141, 20]], 21.2),
  ...wing(rect(-141, -112, 20, 50), 16.3, PALE), ...wing(rect(-42, -18, 20, 47), 16.3, PALE), ...wing([[-18, 20], [-6, 20], [-6, -8], [25, -8], [25, 9.4], [43, 9.4], [43, 50], [-18, 50]], 18.1, PALE),
  box(rect(-141, -6, -5.5, -2), 13, 13.9, SLAB), box(rect(-19, -8, 14, 22), 21.2, 23.4),
]);
mall("w495218177", "Ala Moana Center", "The middle of the mall, on the side of the sea.", [
  ...wing([[-148.6, -17], [1.5, -17], [1.5, -48.5], [-94, -48.5], [-94, -70], [-139, -70], [-139, -47.5], [-148.6, -47.5]], 21.2),
  ...wing(rect(1.5, 28.6, -45.8, -11), 17.6, PALE), box(rect(-148.6, 1.5, -17, -12.5), 13, 13.9, SLAB),
  [rect(-89, -53, -25, -18), 21.2, 22.5, "#93a3a6", "glass", { roofColor: "#aebabb" }], [rect(-27, 1, -25, -18), 21.2, 22.5, "#93a3a6", "glass", { roofColor: "#aebabb" }],
  box(rect(-100, -90, -56, -48), 21.2, 23.6), box(rect(-52, -42, -54, -48), 21.2, 24),
]);
mall("r13563506", "Ala Moana Center", "The wing on the Ewa side with its round court, and the department store beside it.", [
  ...wing([[-294, 0], [-294, 51], [-209, 51], [-209, 17], [-219.6, 3.2], [-219.3, -2], [-290, -2]], 21.4), ...wing([[-288, -17], [-219, -17], [-211, -29], [-211, -42], [-288, -42]], 21.4),
  ...wing([[-200, 51], [-141.6, 51], [-141.6, -2], [-190.5, -2], [-190.3, 2], [-200, 16.5]], 21.4), ...wing([[-190, -17], [-149.4, -17], [-149.4, -40], [-201, -40], [-201, -29]], 21.4),
  box(rect(-287, -222, -17, -12.5), 14.3, 15.3, SLAB), box(rect(-188.5, -149.4, -17, -12.5), 14.3, 15.3, SLAB), box(rect(-211, -201, -42, -30), 14.3, 15.3, SLAB), box(rect(-245, -222, -16, -2), 22.4, 23.6, "#8d9294"),
  box(rect(-276, -257, 20, 43), 21.4, 28.3), ...[-289, -213, -193].map((u) => box(rect(u - 4, u + 4, 44, 52), 21.4, 26.5, TAN)), box(rect(-290, -282, -48, -41), 21.4, 26, TAN),
  ...wing(rect(-243.4, -161, -107.2, -44), 26.7, PALE, 14),
]);
mall("w599506096", "Nordstrom", "The department store at the mall's Ewa end.", [...raised([[-296.6, 43.6], [-360.8, 44.2], [-362, -45], [-297.8, -45.6]], 26.6, PALE), box(rect(-337, -322, 6, 40), 26.6, 31), box(rect(-321, -300, 14, 38), 26.6, 29)]);
mall("w495218180", "Ala Moana Center", "Shops beside the middle court.", raised(rect(57.5, 91.5, -9, 52), 18.1, PALE));
mall("w495218178", "Ala Moana Center", "Shops beside the middle court.", raised(rect(51, 75.5, -51, -18), 17.6, PALE));
mall("w495218181", "Ala Moana Center", "The wing on the Diamond Head side, toward the mountains.", [
  ...raised([[95.2, 47], [94.1, -9.4], [127.4, -10], [127.5, 7.7], [132, 7.6], [132.1, -9.4], [163.7, -9.7], [164, 6.4], [167.8, 6.5], [167.7, -11.2], [200, -11.6], [200, 47]], 25), ...raised([[200, 22], [220.9, 22], [221.1, 50], [200, 50]], 23.7), ...raised(rect(200, 208, -11, 22), 21.4, PALE),
  box(rect(106, 164, 9, 32), 25, 25.9), box(rect(101, 108, 38, 47), 25, 29.7, TAN), box(rect(157, 165, 39, 47), 25, 28, TAN), box(rect(94.5, 199, -13.4, -9.8), 13.4, 14.3, SLAB),
]);
mall("w495218179", "Ala Moana Center", "The wing on the Diamond Head side, toward the sea.", [
  ...raised([[178.2, -18.5], [167.9, -18.8], [159.3, -27.7], [137.8, -27.7], [124.7, -17.3], [77, -19], [77, -51.8], [91.2, -52], [91.1, -57.6], [200.9, -59.2], [201, -54.7], [210.8, -54.6], [210.8, -41.4], [220.4, -41.3], [220.6, -19]], 23.6),
  box([[80, -27], [118, -27], [118, -20], [80, -20]], 23.6, 25.6), box(rect(182, 219, -33, -21), 23.6, 25.6),
  // The entrances from the parking deck stand a little taller.
  ...[[115, 125], [155, 165], [188, 203]].map(([a, b]) => box(rect(a, b, -61, -51), 8.8, 26.6, TAN)),
]);
mall("w495218182", "Macy's", "The department store at the mall's Diamond Head end.", [...raised([[303.2, 48], [221.6, 48], [221, -41.3], [230.7, -41.6], [230.6, -65], [287, -65], [287, -61], [292.1, -61.1], [292.1, -45.7], [302, -45.5]], 24.2, PALE), box(rect(235, 285, -58, 38), 24.2, 25.8), box(rect(255, 266, -18, 6), 25.8, 31)]);
mall("r21116608", "Ala Moana Center", "The department store that stands forward toward the sea.", [
  [[[28.9, -52], [1.3, -52], [1.2, -62.2], [-10, -72], [-10, -98], [0.4, -116.6], [19, -121], [70, -121], [89.9, -118.2], [91, -58], [70, -52]], null, 13.8, PALE, "bands", ROOF], [rect(4, 85, -118, -58), 13.8, 25.3, PALE, "bands", ROOF],
  box(rect(10, 65, -72, -57), 25.3, 30.5, PALE), box(rect(33, 48, -94, -83), 25.3, 29.6),
  ...[rect(0, 23, -101, -71), rect(65, 88, -101, -71)].flatMap((r) => [[r, 13.8, 27.2, PALE, "bands", ROOF], [r, 27.2, 31.4, PALE, "none", { roof: "pointed", roofHeight: 4.1, ...CLAY }]]),
  [rect(16, 66, -125, -107), 13.8, 27, PALE, "bands", ROOF], [rect(16, 66, -125, -107), 27, 31.2, PALE, "none", { roof: "pointed", roofHeight: 4.1, ...CLAY }],
]);

// ---------- The arena of the University of Hawaiʻi ----------
const disc = (r, n = 48, from = 0, to = 2 * PI) => Array.from({ length: n }, (_, i) => [r * cos(from + (i / n) * (to - from)), r * sin(from + (i / n) * (to - from))].map((x) => round(x * 100) / 100));
const arc = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * PI) / 180; return [r * cos(t), r * sin(t)]; }), WHITE = { roofColor: "#dcdad3" }, STUCCO = "#e6e0d4", PANEL = "#b3a28b";
write("w61956430", "Stan Sheriff Center", plan([2189.5, -413.9], 32.1), [
  [disc(49.6), null, 10.4, "#3f474c", "glass", WHITE], [disc(50), 10.4, 17.6, PANEL, "none", WHITE], [disc(50.4), 17.6, 20.6, STUCCO, "none", WHITE],
  ...[[48, 20.6, 22.2], [45.6, 22.2, 24], [42.6, 24, 25.8], [39.4, 25.8, 27.6], [36.4, 27.6, 28.6]].map(([r, a, b]) => [disc(r), a, b, "#d6d3cb", "none", WHITE]),
  [disc(34), 28.6, 37, "#d6d3cb", "none", { roof: "dome", roofHeight: 6.6, ...WHITE }],
  [[...arc(56, -25, 38, 12), ...arc(50.5, 38, -25, 12)], 9.4, 14, STUCCO, "none", WHITE],
], [`${COMMONS}File:Stan_Sheriff_Center.jpg`], "The dome and the walls are from the 2020 laser scan. The band of glass around the entrances and the colors are estimated from the photo. A simple shape, because the arena was built after 1990.");

// ---------- Waiʻalae Avenue ----------
// The avenue climbs about 15 m through these blocks. Keep each shop's own street level and roof.
const survey = "https://3650waialae.com/wp-content/uploads/sites/13/2024/06/2017-07-16-Waialae-Field-Seminar-REPORT-FINAL.pdf";
const west = plan([4000, -1550], -28), east = plan([4283, -1700.2], -28);
/** The viewer hangs a shop's name on the lowest wall that reaches 2.9 m, about 4 m above the street. So the painted wall runs from the ground to the roof, the beam ends below the name,
 * and the glass in front of the wall is split at 2 m, so that neither half counts as a wall. */
function shop(id, name, to, ring, [left, right, front, out], top, paint, upper = "none") {
  const strip = (a, b, from, till) => rect(a, b, Math.min(front + out * from, front + out * till), Math.max(front + out * from, front + out * till));
  const street = [0, 1, 2, 3, 4].map((i) => ground(to([left + ((right - left) * i) / 4, front + out]).map((x) => x * 2))).reduce((a, b) => a + b, 0) / 5, sill = street + 2, lintel = street + 2.85;
  const pieces = [
    [ring, null, top, paint, upper, DECK],
    [strip(left, right, 0, 0.12), null, sill, "#718386", "glass", ROOF], [strip(left, right, 0, 0.12), sill, lintel, "#718386", "glass", ROOF],
    box(strip(left, right, 0, 0.55), lintel, lintel + 0.35, PALE),
    box(strip(left, right, 0, 0.3), top - 0.28, top, PALE),
  ];
  const bays = Math.ceil((right - left) / 5);
  for (let i = 0; i <= bays; i++) {
    const x = left + (right - left - 0.38) * i / bays;
    pieces.push(box(strip(x, x + 0.38, 0, 0.3), null, lintel, paint));
  }
  write(id, name, to, pieces, [survey], "Mapped footprint and 2020 USGS roof heights. The painted piers, display glazing and cornice are estimates based on the Waiʻalae field survey (pp. 18–19), not individual shop fittings.", "2026-12-31");
}
shop("w1352259781", "Cemm Building", west, rect(-152.8, -138.9, -46.3, -18.4), [-152.8, -138.9, -18.4, 1], 49.8, "#d6cdc1", "separate");
shop("w1080658963", "Y.F.ZANE Building", west, [[-93, -47.7], [-55.5, -47.7], [-55.5, -20.4], [-87, -20.4], [-87, -25], [-93, -25]], [-87, -55.5, -20.4, 1], 47.5, "#c0ccc4");
shop("w1091405049", "Lafite Plaza", west, [[-55.4, -64], [-31, -64], [-31, -22.5], [-48, -22.5], [-48, -27.8], [-55.4, -27.8]], [-48, -31, -22.5, 1], 49, TAN, "bands");
shop("w820786108", "Tamura’s Fine Wines & Liquors", west, [[-15.3, 11.5], [-1, 11.5], [-1, 5.5], [9, 5.5], [9, 44], [0, 44], [0, 46.7], [-15.3, 46.7]], [-1, 9, 5.5, -1], 51, CREAM, "separate");
shop("w1353092587", "Lee & Lee Building", west, rect(75.6, 90.2, -0.1, 14.2), [75.6, 90.2, -0.1, -1], 55, "#e5d6bc", "bands");
shop("w1353092588", "Lee & Lee Building", west, rect(90.2, 106, -0.1, 14.2), [90.2, 106, -0.1, -1], 55.6, "#e5d6bc", "bands");
shop("w1191951793", "Maguro-ya", east, rect(-126, -111.9, -49, -22), [-126, -111.9, -22, 1], 57, "#c6b7a0");
shop("w825126498", "Kim Chee II", east, rect(-99.6, -82.1, -49.1, -22.4), [-99.6, -82.1, -22.4, 1], 58.3, "#dbbda4");
shop("w1354356515", "Bank of Hawaii", east, [[-41.6, 3.6], [-33.2, 3.6], [-33.2, 0.8], [-27.8, 0.8], [-27.8, 31.2], [-41.6, 31.2]], [-33.2, -27.8, 0.8, -1], 66.7, PALE, "bands");
shop("w1354530014", "Talk Kaimuki", east, [[-2.7, -38.6], [12.3, -39.1], [12.8, -21.9], [4.3, -21.9], [0.7, -22.6], [-2.1, -25.8], [-2.7, -27.8]], [4.3, 12.8, -21.9, 1], 61.3, "#b8c6c4");
