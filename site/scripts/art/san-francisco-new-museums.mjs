// Writes simple shapes for two museums in Golden Gate Park: the de Young and the California Academy of Sciences.
//   node site/scripts/art/san-francisco-new-museums.mjs
// Both are newer than December 1, 1990, so they get plain sections in `buildings/` and no detailed model. See "In the US" in BUILDING.md.
// Plans, roofs, courts, hills and the twist of the tower: the 2023 laser scan of the US Geological Survey (CA_SanFrancisco_1_B23). Map ids: OpenStreetMap.
// A plan counts meters from `at`: u runs south-east and v north-east. Heights are meters above the sea, as in the scan.
import { writeFileSync } from "node:fs";
import { clear, groundAt } from "./san-francisco.mjs";

const { PI, abs, cos, hypot, max, min, round, sin } = Math;
const TURN = (-48 * PI) / 180, folder = new URL("../../../places/us/san-francisco/buildings/", import.meta.url), SCAN = "https://www.usgs.gov/3d-elevation-program", photo = (name) => `https://commons.wikimedia.org/wiki/File:${name}`;
/** Which way a slope faces that falls along (du, dv), as a compass direction. */
const facing = (du, dv) => (round((Math.atan2(du * cos(TURN) - dv * sin(TURN), du * sin(TURN) + dv * cos(TURN)) * 180) / PI) + 360) % 360;

/** Collects sections in plan meters, then writes them with heights above the average ground, as the site counts them. */
function shape({ id, name, at, shapeSources, notes }, draw) {
  const all = [], spot = ([u, v]) => [at[0] + (u * sin(TURN) + v * cos(TURN)) / 111320, at[1] + (u * cos(TURN) - v * sin(TURN)) / (111320 * cos((at[0] * PI) / 180))].map((n) => round(n * 1e7) / 1e7);
  draw((ring, base, top, more = {}) => all.push({ ring, base, top, more }), (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  const feet = all.filter((s) => s.base === null).flatMap((s) => s.ring.map((q) => groundAt(spot(q)))), zero = feet.reduce((a, b) => a + b, 0) / feet.length, cm = (n) => round(n * 100) / 100;
  const sections = all.map(({ ring, base, top, more }) => ({ outline: ring.map(spot), ...(base !== null && { base: cm(base - zero) }), top: cm(top - zero), windows: "none", ...more }));
  writeFileSync(new URL(`${id}.json`, folder), `${JSON.stringify({ id, name, by: "andyszy", shapeSources, notes }, null, 2).slice(0, -2)},\n  "sections": [\n    ${sections.map((s) => JSON.stringify(s)).join(",\n    ")}\n  ]\n}\n`);
  console.log(`${name}: ${sections.length} sections, average ground ${zero.toFixed(1)} m`);
}

// ---------- The de Young Museum ----------
const COPPER = "#67544e", ROOF = "#6d625d", DARK = "#2f3437", GLASS = "#28323a", W = -40.3, E = 36, CANOPY = -58.5;
/** The height of the roof along the building. */
const RIDGE = [[-75, 86.75], [-58.5, 88.6], [-48, 89.05], [-27, 89.88], [12, 88.8], [48, 87.7], [70, 87.05]];
const along = (v) => { const i = max(1, RIDGE.findIndex((r) => r[0] >= v - 1e-6)), [a, b] = [RIDGE[i - 1], RIDGE[i]]; return a[1] + ((b[1] - a[1]) * (v - a[0])) / (b[0] - a[0]); };
const COURTS = [[[-12, 70], [-12, -0.9], [-11.2, -0.9], [-5.7, 32], [-5.7, 70]], [[-11.9, -8.8], [-11.2, -8.8], [-11.2, -59.4], [-17.2, -69.8], [-17.2, -23.6]], [[11.4, 53.5], [19.3, 33], [16.8, 17], [6.3, 17], [3.7, 32]], [[11.4, -30.2], [19, -71.4], [4, -71.4]]];
/** The spots where a line of the plan at `v` crosses a court, looking a hair to one side. */
const crossings = (court, v, side) => court.flatMap((a, i) => { const b = court[(i + 1) % court.length], w = v + side * 1e-4; return a[1] > w !== b[1] > w ? [a[0] + ((b[0] - a[0]) * (w - a[1])) / (b[1] - a[1])] : []; }).sort((x, y) => x - y);

shape({
  id: "r1652482", name: "de Young Museum", at: [37.77147, -122.46867],
  shapeSources: [SCAN, photo("De_Young_Museum_roof_from_Hamon_Observation_Tower_01.jpg"), photo("Hamon_Tower,_De_Young_Museum_2.JPG"), photo("De_Young_Museum_main_entrance.JPG")],
  notes: "A simple shape, because the building is newer than December 1, 1990. The plan, the roof, the four courts and the twist of the tower are measured from the 2023 USGS laser scan. The colors and the long windows on the front follow openly licensed photos, and the rest is left plain.",
}, (add, box) => {
  // The roof rises and falls along the building, and the courts are cut out of it.
  const cuts = [...new Set([-75, CANOPY, 25, 30.5, 70, ...RIDGE.map((r) => r[0]), ...COURTS.flat().map((q) => q[1])])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [c, e] = [cuts[i], cuts[i + 1]]; if (e - c < 0.05) continue;
    const at = (v, side) => [W, ...COURTS.flatMap((q) => crossings(q, v, side)).sort((x, y) => x - y), E], lower = at(c, 1), upper = at(e, -1), [p, q] = [along(c), along(e)], under = e <= CANOPY + 0.01;
    for (let j = 0; j + 1 < lower.length; j += 2) {
      if (lower[j + 1] - lower[j] < 0.05 && upper[j + 1] - upper[j] < 0.05) continue;
      // The way in from the Music Concourse runs under the roof to the first court.
      const way = c >= 25 && e <= 30.5 && j + 2 === lower.length, ring = [[lower[j], c], [lower[j + 1], c], [upper[j + 1], e], [upper[j], e]].filter((a, n, list) => hypot(a[0] - list[(n + 1) % 4][0], a[1] - list[(n + 1) % 4][1]) > 0.05);
      add(ring, under ? min(p, q) - 3.1 : way ? 80.6 : null, max(p, q), { roof: "slope", roofHeight: round(abs(p - q) * 100) / 100, slopeToward: p > q ? facing(0, 1) : facing(0, -1), wall: COPPER, roofColor: ROOF });
    }
  }
  for (const [v0, v1, y0, y1] of [[-57.4, -45.7, 76.3, 79.2], [-37, -20.9, 76.3, 79.1], [-14.3, -2.7, 76.3, 78.3]]) add(box(E, E + 0.12, v0, v1), y0, y1, { windows: "glass", wall: GLASS });
  // The tower turns from the line of the building to the line of the streets.
  const foot = [[-40.4, 58.5], [-12, 58.5], [-12, 70], [-40.4, 70]], head = [[-40.4, 65.4], [-12, 49.6], [-12, 61.7], [-40.4, 78]], N = 20, low = 87, high = 119.9;
  for (let i = 0; i < N; i++) { const z = low + ((high - low) * i) / N, t = min(1, (z + 1 - 76) / (high - 78)), ring = foot.map((a, n) => a.map((x, k) => x + (head[n][k] - x) * t)), glass = z > 111 && z < 113; add(ring, i ? z : 84, z + (high - low) / N, glass ? { windows: "glass", wall: DARK, roofColor: ROOF } : { wall: COPPER, roofColor: ROOF }); }
});

// ---------- The California Academy of Sciences ----------
const STONE = "#d5cdbb", CONCRETE = "#c5c1b8", STEEL = "#c3cbc9", PALE = "#a7b8b4", GREEN = "#75803f", PANE = "#5d6d73";
const HILLS = [[1.6, 28.5, 7.3, 18], [1.6, -31, 7.4, 18], [26.5, -1.5, 5.4, 11.4], [27, 21, 2.6, 8.6], [27, -23, 2.6, 8.6], [-18.5, 8.8, 2.5, 4.9], [-18.5, -9.6, 2.5, 4.9]];

shape({
  id: "w28695389", name: "California Academy of Sciences", at: [37.76986, -122.4661],
  shapeSources: [SCAN, photo("California_Academy_of_Sciences_aerial_view.jpg"), photo("California_Academy_of_Sciences_from_Hamon_Observation_Tower_01.jpg"), photo("California_Academy_of_Sciences_pano.jpg")],
  notes: "A simple shape, because the building is newer than December 1, 1990. The plan, the seven hills of the living roof, the canopy, the glass square in the middle and the visitors' deck are measured from the 2023 USGS laser scan. The colors follow openly licensed photos. The number of columns and round windows is estimated.",
}, (add, box) => {
  const [U0, U1, V0, V1] = [-36, 47.5, -70.7, 68.7], top = 88.1, glass = { windows: "glass", wall: PANE };
  for (const [a, b, c, e, more] of [[U0, -17, 12.8, V1, { wall: STONE }], [-17, 22, 12.8, 63.5, glass], [22, U1, 12.8, V1, { wall: STONE }], [U0, -17, V0, -14.5, { wall: CONCRETE }], [-17, 22, -66, -14.5, glass], [22, U1, V0, -14.5, { wall: CONCRETE }], [-29.7, U1, -14.5, 12.8, glass]]) add(box(a, b, c, e), null, top, more);
  // The canopy reaches past the walls on slim columns.
  const [a, b, c, e] = [-46.5, 55.7, -81.5, 79.3], n = 3;
  add([[a + n, c], [b - n, c], [b - n, c + n], [b, c + n], [b, e - n], [b - n, e - n], [b - n, e], [a + n, e], [a + n, e - n], [a, e - n], [a, c + n], [a + n, c + n]], 88, 88.45, { wall: STEEL, roofColor: PALE });
  const post = (u, v) => add(box(u - 0.17, u + 0.17, v - 0.17, v + 0.17), null, 88.05, { wall: STEEL });
  for (let i = 0; i <= 14; i++) { const v = -76.6 + (i * 151) / 14; post(a + 1.6, v); post(b - 1.6, v); } for (let i = 0; i <= 8; i++) { const u = U0 + 1 + (i * (U1 - U0 - 2)) / 8; post(u, e - 1.6); post(u, c + 1.6); }
  // The living roof. Each hill is a ring of slopes, steeper halfway up.
  add(box(U0, U1, V0, V1), 88.4, 88.85, { wall: GREEN, roofColor: GREEN });
  for (const [u, v, h, r] of HILLS) {
    const rings = h > 5 ? 5 : 3, sides = h > 5 ? 20 : 12, up = (q) => h * cos((q * PI) / 2) ** 2, spot = (q, i) => [u + r * q * cos((2 * PI * i) / sides), v + r * q * sin((2 * PI * i) / sides)];
    for (let j = 1; j < rings; j++) for (let i = 0; i < sides; i++) { const [p, q] = [j / rings, (j + 1) / rings], w = (2 * PI * (i + 0.5)) / sides; add([spot(p, i), spot(q, i), spot(q, i + 1), spot(p, i + 1)], 88.4, 88.85 + up(p), { roof: "slope", roofHeight: round((up(p) - up(q)) * 100) / 100, slopeToward: facing(cos(w), sin(w)), wall: GREEN, roofColor: GREEN }); }
    add(Array.from({ length: sides }, (_, i) => spot(1 / rings, i)), 88.4, 88.85 + h, { roof: "pointed", roofHeight: round((h - up(1 / rings)) * 100) / 100, wall: GREEN, roofColor: GREEN });
    if (h > 7) for (const [q, count] of [[0.3, 6], [0.5, 11], [0.68, 15]]) for (let i = 0; i < count; i++) { const w = (2 * PI * (i + 0.5)) / count, x = u + r * q * cos(w), y = v + r * q * sin(w); if (abs(y) < 13.5) continue; const z = 88.85 + up(q), fall = round(160 * h * (PI / 2 / r) * sin(q * PI)) / 100; add(Array.from({ length: 8 }, (_, k) => [x + 0.8 * cos((k * PI) / 4), y + 0.8 * sin((k * PI) / 4)]), z - 1.6, z + 0.12 + fall / 2, { roof: "slope", roofHeight: fall, slopeToward: facing(cos(w), sin(w)), wall: STEEL, roofColor: "#cfd8d8" }); }
  }
  add(box(-13.5, 15, -11.8, 9.7), 88.4, 88.98, { wall: STEEL, roofColor: "#8ba0a6" }); add(box(-6.5, 8.5, -6.7, 4.5), 88.4, 89.2, { wall: STEEL, roofColor: "#a9bbbe" });
  add(box(-31, -18.5, -41.3, -19.3), 88.4, 89.65, { wall: "#a69a86", roofColor: "#a69a86" }); add(box(-25.2, -20.9, -27, -22.4), 89.65, 94.75, { windows: "glass", wall: "#8fa5ac", roofColor: STEEL });
});

clear({ at: [37.77147, -122.46867], turn: -48, boxes: [[-41, 37, -76, 79]] });
clear({ at: [37.76986, -122.4661], turn: -48, boxes: [[-47, 56, -82, 80]] });
