// The Albert Memorial on Albert Square in Manchester, as simple sections for its file in `buildings/`. People see it first when they start walking.
// Its middle, its turn and the heights of its corner pinnacles are measured from the Environment Agency's laser scan (LIDAR Composite 2022, first return, 1 m). Its listing describes the steps, the open arches and the spire. Other sizes and the colors are estimated from an openly licensed photo.
// Run with: node site/scripts/art/manchester-albert-memorial.mjs places/gb/manchester
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const { PI, cos, sin, abs, min, max, round } = Math;
/** Spots are [along, across] in meters from the middle, along toward the Town Hall. */
const MID = [53.479528, -2.245231], TURN = (-20 * PI) / 180, sections = [];
const place = ([u, v]) => { const x = u * cos(TURN) - v * sin(TURN), y = u * sin(TURN) + v * cos(TURN); return [MID[0] + y / 111320, MID[1] + x / (111320 * cos((MID[0] * PI) / 180))].map((n) => round(n * 1e7) / 1e7); };
const STONE = "#83786a", TRIM = "#91867a", DARK = "#655d52", MARBLE = "#e4e1d8", IRON = "#3f4242", tidy = (v) => round(v * 100) / 100;
const plan = (outline, base, top, wall = STONE, o = {}) => sections.push({ outline: outline.map(place), ...(base > 0 && { base: tidy(base) }), top: tidy(top), windows: "none", wall, roofColor: wall, ...o });
const box = (u0, u1, v0, v1, base, top, wall, o) => plan([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], base, top, wall, o);
const square = (r, base, top, wall, o) => box(-r, r, -r, r, base, top, wall, o);
const eight = (u, v, r, base, top, wall, o) => plan(Array.from({ length: 8 }, (_, i) => [u + r * cos(((i + 0.5) * PI) / 4), v + r * sin(((i + 0.5) * PI) / 4)]), base, top, wall, o);
const pointed = (roofHeight) => ({ roof: "pointed", roofHeight });

// Five steps, and the base with its bands.
for (let i = 0; i < 5; i++) square(4.5 - i * 0.3, i * 0.2, (i + 1) * 0.2, TRIM);
square(2.95, 1, 1.6, DARK); square(2.75, 1.6, 3.5); square(2.95, 3.5, 3.9, TRIM);
// The prince, in white marble.
square(0.75, 3.9, 4.3, TRIM); square(0.55, 4.3, 5.3); eight(0, 0, 0.42, 5.3, 6.6, MARBLE); eight(0, 0, 0.36, 6.6, 7.3, MARBLE); eight(0, 0, 0.16, 7.3, 7.7, MARBLE);
// Four corner piers, each with a canopy and a pinnacle.
for (const a of [-1, 1]) for (const b of [-1, 1]) {
  const u = a * 2, v = b * 2, pier = (r, base, top, wall, o) => box(u - r, u + r, v - r, v + r, base, top, wall, o);
  pier(0.62, 3.9, 8.4); pier(0.76, 8.4, 8.8, TRIM);
  for (const i of [-1, 1]) for (const j of [-1, 1]) eight(u + i * 0.48, v + j * 0.48, 0.12, 8.8, 11, TRIM);
  pier(0.34, 8.8, 11, DARK); pier(0.66, 11, 11.4, TRIM); eight(u, v, 0.5, 11.4, 13.4, STONE, pointed(1.8));
}
// A pointed arch under a gable on each side, in upright slices.
const HALF = 1.38, SLICES = 10, arch = (t) => 7.2 + Math.sqrt(max(0, (2 * HALF) ** 2 - (HALF + abs(t)) ** 2)), gable = (t) => 13.1 - 1.75 * abs(t);
for (let i = 0; i < SLICES; i++) {
  const [a, b] = [i, i + 1].map((k) => -HALF + (2 * HALF * k) / SLICES), m = (a + b) / 2, high = max(gable(a), gable(b)), rise = abs(gable(a) - gable(b));
  for (const k of [-1, 1]) for (const across of [false, true]) {
    const [p, q] = [1.75, 2.35].map((v) => v * k), spot = (t, r) => (across ? [t, r] : [r, t]), east = m > 0 ? 1 : -1, bearing = across ? (east > 0 ? 90 : 270) : (east > 0 ? 0 : 180);
    plan([spot(a, min(p, q)), spot(b, min(p, q)), spot(b, max(p, q)), spot(a, max(p, q))], arch(m), high, STONE, { roof: "slope", roofHeight: tidy(rise), slopeToward: (bearing + 20) % 360, roofColor: TRIM });
  }
}
// The roof over the middle, and the eight-sided spire with its iron finial.
square(1.9, 9.7, 14.2, DARK, pointed(3.4));
eight(0, 0, 1.05, 11.6, 18.2, STONE, pointed(6)); eight(0, 0, 0.09, 17.8, 19.2, IRON); box(-0.3, 0.3, -0.05, 0.05, 18.6, 18.72, IRON); box(-0.05, 0.05, -0.3, 0.3, 18.6, 18.72, IRON);

writeFileSync(join(process.argv[2], "buildings", "w570278857.json"), `${JSON.stringify({
  id: "w570278857", name: "Albert Memorial", by: "jasoncartwright", facts: {},
  shapeSources: ["https://environment.data.gov.uk/survey", "https://britishlistedbuildings.co.uk/101197820-albert-memorial-city-centre-ward", "https://commons.wikimedia.org/wiki/File:Albert_Memorial,_Albert_Square,_Manchester_1.jpg"],
  notes: "Made by site/scripts/art/manchester-albert-memorial.mjs. Its middle, its turn and the height of its pinnacles are measured from the Environment Agency's 1 m laser scan, which puts it about 2 m northeast of the map's outline. The steps, arches and spire follow its listing. Other sizes and colors, and the spire above 17 m, are estimated from photos.",
  sections,
}, null, 1)}\n`);
console.log("Albert Memorial:", sections.length, "sections");
