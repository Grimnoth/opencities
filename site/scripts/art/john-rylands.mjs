// John Rylands Library in Manchester, as simple sections for its file in `buildings/`.
// Its walls, roofs and towers are measured from the Environment Agency's laser scan (LIDAR Composite 2022, first return, 1 m). Its listing describes the front. Windows, buttresses and battlements are estimated.
// Run with: node site/scripts/art/john-rylands.mjs places/gb/manchester
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const { PI, cos, sin, round } = Math;
/** Spots are [along, across] in meters: along toward Deansgate, across toward the north side. Heights are above the pavement of Deansgate. */
const AT = [53.4803, -2.2489], TURN = (-11.8 * PI) / 180;
const place = ([u, v]) => { const x = u * cos(TURN) - v * sin(TURN), y = u * sin(TURN) + v * cos(TURN); return [AT[0] + y / 111320, AT[1] + x / (111320 * cos((AT[0] * PI) / 180))].map((n) => round(n * 1e7) / 1e7); };

const STONE = "#9b6152", TRIM = "#ab7362", DARK = "#7c4a3f", LEAD = "#7a7f82", SLATE = "#5f6468", PALE = "#b9b2a4", PANE = "#39424a", sections = [];
const plan = (outline, base, top, wall = STONE, o = {}) => sections.push({ outline: outline.map(place), ...(base && { base }), top, windows: "none", wall, roofColor: LEAD, ...o });
const box = (u0, u1, v0, v1, base, top, wall, o) => plan([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], base, top, wall, o);
const round8 = (u, v, r, base, top, wall, o) => plan(Array.from({ length: 8 }, (_, i) => [u + r * cos(((i + 0.5) * PI) / 4), v + r * sin(((i + 0.5) * PI) / 4)]), base, top, wall, o);
/** Battlements along the sides of a box. */
const battled = (u0, u1, v0, v1, top, { size = 0.9, sides = "news" } = {}) => {
  const row = (from, to, put) => { const n = Math.max(2, round((to - from) / (size * 2))), s = (to - from) / n; for (let i = 0; i < n; i++) put(from + (i + 0.25) * s, from + (i + 0.75) * s); };
  if (sides.includes("e")) row(v0, v1, (a, b) => box(u1 - 0.4, u1, a, b, top, top + 0.8, TRIM));
  if (sides.includes("w")) row(v0, v1, (a, b) => box(u0, u0 + 0.4, a, b, top, top + 0.8, TRIM));
  if (sides.includes("n")) row(u0, u1, (a, b) => box(a, b, v1 - 0.4, v1, top, top + 0.8, TRIM));
  if (sides.includes("s")) row(u0, u1, (a, b) => box(a, b, v0, v0 + 0.4, top, top + 0.8, TRIM));
};

// The reading hall: a long steep roof over tall windows, with lower aisles between buttresses.
box(-26, 14, 5.2, 14.8, 0, 26, STONE, { roof: "gable", roofHeight: 4, roofColor: SLATE });
box(-26, 14, 2.2, 5.2, 0, 19, STONE); box(-26, 14, 14.8, 18.4, 0, 18.4, STONE);
box(-17.5, 11, -1.6, 2.2, 0, 5.2, STONE);
for (let i = 0; i < 7; i++) {
  const u = -14.6 + i * 3.7;
  for (const [v, k] of [[2.2, -1], [18.4, 1]]) {
    // A buttress with a small spire, and a tall window in two lights beside it.
    box(u - 0.45, u + 0.45, Math.min(v, v + k), Math.max(v, v + k), 0, 17.6, TRIM, { roof: "slope", roofHeight: 1.4, slopeToward: (360 + 90 + 11.8 - k * 90) % 360 });
    box(u - 0.35, u + 0.35, Math.min(v, v - k * 0.7), Math.max(v, v - k * 0.7), 19, 21.8, TRIM, { roof: "pointed", roofHeight: 1.8 });
    if (i < 6) for (const [a, b] of [[0.8, 1.75], [1.95, 2.9]]) { box(u + a, u + b, Math.min(v, v + k * 0.08), Math.max(v, v + k * 0.08), 7, 11, PANE); box(u + a, u + b, Math.min(v, v + k * 0.08), Math.max(v, v + k * 0.08), 12.4, 17, PANE); }
  }
  if (i < 6) for (const [v, k] of [[5.2, -1], [14.8, 1]]) box(u + 0.8, u + 2.9, Math.min(v, v + k * 0.08), Math.max(v, v + k * 0.08), 19.6, 21.6, PANE);
}
// The cross wing at its west end.
box(-26, -17.6, -1.6, 21.8, 0, 21.6, STONE, { roof: "gable", roofHeight: 2.4, roofColor: SLATE }); battled(-26, -17.6, -1.6, 21.8, 19.2, { sides: "ew" });
for (const [v, k] of [[-1.6, -1], [21.8, 1]]) for (const u of [-24, -22.3, -20.6]) box(u, u + 1.1, Math.min(v, v + k * 0.08), Math.max(v, v + k * 0.08), 8, 16.5, PANE);
// Two square towers beside the hall's great east window.
for (const [a, b] of [[13.4, 21.2], [-2, 5.6]]) {
  box(10.6, 18, a, b, 0, 24.6, STONE); battled(10.6, 18, a, b, 24.6);
  for (const u of [10.6, 18]) for (const v of [a, b]) { round8(u, v, 0.75, 0, 25.6, TRIM, { roof: "pointed", roofHeight: 1.2 }); }
  for (const v of [(a + b) / 2 - 1.5, (a + b) / 2 + 0.5]) { box(18, 18.08, v, v + 1, 14, 17.4, PANE); box(18, 18.08, v, v + 1, 19, 22.6, PANE); }
  const [v, k] = a > 0 ? [b, 1] : [a, -1];
  for (const u of [12.6, 14.9]) for (const [lo, hi] of [[6, 10], [12, 16], [18.6, 22.4]]) box(u, u + 1.1, Math.min(v, v + k * 0.08), Math.max(v, v + k * 0.08), lo, hi, PANE);
}
box(14, 16.6, 5.6, 13.4, 0, 25, STONE, { roof: "gable", roofHeight: 3.4, roofColor: SLATE, ridge: "short" });
for (let i = 0; i < 5; i++) box(16.6, 16.68, 6.2 + i * 1.36, 7.3 + i * 1.36, 13.4, 19.6 + [0, 1.2, 1.8, 1.2, 0][i], PANE);
// The front on Deansgate: a gatehouse in the middle and two wings, which carry eight-sided lanterns.
box(16.6, 23, 3.6, 15.6, 0, 12.2, STONE); battled(16.6, 23, 3.6, 15.6, 12.2, { sides: "e" });
for (const [a, b] of [[15.6, 21.8], [-2.4, 3.6]]) {
  const v = (a + b) / 2;
  box(18, 23.2, a, b, 0, 13, STONE); battled(18, 23.2, a, b, 13, { sides: "ens" });
  round8(20.6, v, 2.5, 13, 18.4, TRIM); round8(20.6, v, 2.56, 14.2, 17, PANE);
  for (let i = 0; i < 8; i++) { const q = ((i + 0.5) * PI) / 4; round8(20.6 + 2.55 * cos(q), v + 2.55 * sin(q), 0.28, 13, 19.8, TRIM, { roof: "pointed", roofHeight: 1 }); }
  for (const c of [a + 0.9, b - 2.1]) { box(23.2, 23.28, c, c + 1.2, 2.2, 4.8, PANE); box(23.2, 23.28, c, c + 1.2, 6.8, 10.6, PANE); }
  for (const c of [a, v, b]) box(23.2, 23.7, c - 0.3, c + 0.3, 0, 11.4, TRIM);
}
// The doorway, under a row of windows.
box(23, 23.5, 6.6, 12.6, 0, 7.4, TRIM, { roof: "gable", roofHeight: 1.6, ridge: "short" });
for (const v of [7.6, 9.9]) box(23.5, 23.58, v, v + 1.8, 0.3, 4.2, DARK);
for (let i = 0; i < 5; i++) box(23, 23.08, 5 + i * 2, 6.3 + i * 2, 8.2, 10.9, PANE);
for (const v of [4.4, 14.8]) box(23, 23.5, v - 0.3, v + 0.3, 0, 12, TRIM);
// At the back: the extension of 1912, and the newer wing with the visitors' entrance.
box(-52, -26, 9.8, 21.3, 0, 12.8, STONE, { windows: "separate" }); box(-59.6, -52, 4.6, 12, 0, 12, STONE, { windows: "separate" });
box(-52, -26, 4.4, 9.8, 0, 15.6, PALE, { windows: "bands" });
box(-59.8, -29.4, -9.4, 4.4, 0, 13.9, PALE, { windows: "bands", roofColor: "#8c9092" });
box(-29.4, -26, -1.5, 4.4, 0, 13.9, PANE, { windows: "glass" });

const folder = join(process.argv[2], "buildings");
mkdirSync(folder, { recursive: true });
writeFileSync(join(folder, "w29460499.json"), `${JSON.stringify({
  id: "w29460499", name: "John Rylands Library", by: "jasoncartwright", facts: {},
  shapeSources: ["https://environment.data.gov.uk/survey", "https://britishlistedbuildings.co.uk/101217800-john-rylands-library-and-attached-railings-gates-and-lamp-standards-city-centre-ward"],
  notes: "Made by site/scripts/art/john-rylands.mjs. Walls, roofs and towers measured from the Environment Agency's 1 m laser scan. The front follows its description in the list of protected buildings, and its windows, buttresses, battlements and colors are estimated.",
  sections,
}, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]")}\n`);
console.log(`${sections.length} sections`);
