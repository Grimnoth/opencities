// The SIS Building in Vauxhall, London, as sections. It is a recent building, so this is a simple version and not a replica.
// Heights and roofs come from the Environment Agency's laser scan of December 2020. Walls, windows and colors come from openly licensed photos, by fitting each camera to the building's outline on OpenStreetMap.
// Run with: node site/scripts/art/sis-building.mjs
import { writeFileSync } from "node:fs";

// The scan shows the building 3% shorter along the river than the map's outline, and about 2 m farther west.
const LONG = 0.972;
// The building is symmetric, so it is described along its river front (s, south is positive) and toward the river (r), in meters.
const LAT = 51.487264309615384, LON = -0.12439269038461538, KY = 111195, KX = 111320 * Math.cos((LAT * Math.PI) / 180);
const TURN = Math.atan2(18, 10), S = [-Math.cos(TURN), -Math.sin(TURN)], R = [-Math.sin(TURN), Math.cos(TURN)], FROM = [11.4, -5.95];
const spot = ([s, r]) => { const x = FROM[0] + s * LONG * S[0] + r * R[0], y = FROM[1] + s * LONG * S[1] + r * R[1]; return [+(LAT + y / KY).toFixed(7), +(LON + x / KX).toFixed(7)]; };
const heading = ([x, y]) => Math.round((Math.atan2(x, y) * 180) / Math.PI + 360) % 360, SOUTH = heading(S), NORTH = (SOUTH + 180) % 360;

const STONE = "#dcc7a1", LEDGE = "#c0ad8c", GLASS = "#2f8f6e", DARK = "#1f3b3a", FRAME = "#2f4a45", RED = "#6d2f2b", PAVING = "#a79f90";
const stone = { wall: STONE, roofColor: LEDGE, windows: "none" }, glass = { wall: GLASS, roofColor: "#5c7772", windows: "glass" }, dark = { wall: DARK, roofColor: DARK, windows: "none" }, frame = { wall: FRAME, roofColor: FRAME, windows: "none" };
const pane = { wall: "#2c6b5c", roofColor: LEDGE, windows: "glass" };

const sections = [], round = (v) => +v.toFixed(2);
const poly = (ring, base, top, look) => sections.push({ outline: ring.map(spot), ...(base ? { base: round(base) } : {}), top: round(top), ...look });
const box = (s0, s1, r0, r1, base, top, look = stone) => poly([[s0, r0], [s1, r0], [s1, r1], [s0, r1]], base, top, look);
const both = (s0, s1, r0, r1, base, top, look = stone) => { box(s0, s1, r0, r1, base, top, look); box(-s1, -s0, r0, r1, base, top, look); };
const circle = (s, r, radius, n = 24, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * 2 * Math.PI; return [s + radius * Math.sin(a), r + radius * Math.cos(a)]; });
const drum = (s, r, radius, base, top, look = stone, n = 24) => poly(circle(s, r, radius, n), base, top, look);
// A window stands 12 cm in front of its wall. `out` says which way the wall faces along r.
const window = (s, r, out, wide, low, high, look = pane) => box(s - wide / 2, s + wide / 2, Math.min(r, r + out * 0.12), Math.max(r, r + out * 0.12), low, high, look);
const windows = (at, r, out, wide, low, high, look) => { for (const s of at) for (const k of s ? [s, -s] : [s]) window(k, r, out, wide, low, high, look); };
const sideWindows = (s, at, wide, low, high) => { for (const r of at) both(s, s + 0.12, r - wide / 2, r + wide / 2, low, high, pane); };
const row = (from, to, step) => Array.from({ length: Math.floor((to - from) / step + 1e-6) + 1 }, (_, i) => from + i * step);
const turned = (s, r, radius, angle, wide, base, top, look, deep = 0.12) => {
  const a = (angle * Math.PI) / 180, o = [Math.sin(a), Math.cos(a)], t = [o[1], -o[0]], at = (u, v) => [s + o[0] * v + t[0] * u, r + o[1] * v + t[1] * u];
  poly([at(-wide / 2, radius - 0.4), at(wide / 2, radius - 0.4), at(wide / 2, radius + deep), at(-wide / 2, radius + deep)], base, top, look);
};
const STOREY = 4;

// The river terraces.
poly([[-19.8, 48.5], [-19.8, 50.5], [0, 55.9], [19.8, 50.5], [19.8, 48.5]], 0, 11.1, { ...stone, roofColor: PAVING });
poly([[-36.4, 59.5], [-11.6, 53.3], [-11.6, 49], [-36, 49]], 0, 6.1, { ...stone, roofColor: PAVING });
poly([[11.6, 53.6], [33.2, 62.3], [36.9, 63.8], [37.5, 54.7], [37.6, 49], [11.6, 49]], 0, 6.1, { ...stone, roofColor: PAVING });
box(-19.8, 19.8, 20.8, 48.5, 0, 15.1, { ...stone, roofColor: PAVING });
for (const side of [1, -1]) for (const s of row(1.6, 18, 2.6)) {
  const r = 55.9 - (s * 5.4) / 19.8, a = Math.atan2(5.4, 19.8), t = [Math.cos(a), -Math.sin(a)], o = [Math.sin(a), Math.cos(a)], at = (u, v) => [side * (s + t[0] * u + o[0] * v), r + t[1] * u + o[1] * v];
  poly([at(-0.65, -0.3), at(0.65, -0.3), at(0.65, 0.12), at(-0.65, 0.12)], 6.4, 8.6, pane);
}
windows(row(6.4, 17, 2.53), 48.5, 1, 1.25, 11.9, 13.8);
// The two round bays at the river.
for (const s of [26.75, -26.75]) {
  drum(s, 49, 6.85, 0, 14.6); drum(s, 49, 7.1, 14.6, 15.1, { ...stone, wall: LEDGE });
  for (const a of [0, 22, -22, 44, -44, 66, -66]) { turned(s, 49, 6.8, a, 1.4, 11, 13, pane); turned(s, 49, 6.8, a, 1.4, 6.5, 9.2, pane); }
  drum(s, 49, 4.2, 15.1, 18.6, glass); drum(s, 49, 4.5, 18.6, 19, { ...stone, wall: LEDGE });
  for (let a = -120; a <= 120; a += 30) turned(s, 49, 4.45, a, 0.6, 15.1, 19.5, stone, 0.45);
}
// The garden on the terrace.
both(2, 4.4, 44, 46, 15.1, 18.2); both(1.6, 4.9, 43.4, 46.6, 18.2, 18.7, frame);
drum(0, 49.4, 2.6, 11.1, 14.2, { ...stone, wall: LEDGE }, 16);

// Three pairs of green glass wings, each held by stone slabs. C is nearest the river, then B, then A.
both(20, 41.2, 38.2, 46.2, 0, 5.3); both(20, 41.2, 38.2, 46.2, 5.3, 24.3, glass);
both(19.8, 38.7, 46.2, 49.2, 0, 19.1); both(38.7, 41.2, 46.2, 49.1, 0, 15.1);
both(33.8, 45.2, 9.2, 17.4, 0, 5.3); both(33.8, 45.2, 9.2, 17.4, 5.3, 36.3, glass); both(22.6, 33.8, 9.2, 17.4, 31.2, 36.3, glass);
both(33.8, 42.4, 17.4, 20.4, 0, 27.1); both(42.4, 45, 17.4, 20.3, 0, 15.1);
both(20.6, 49.2, -19.4, -11.6, 0, 5.3); both(20.6, 49.2, -19.4, -11.6, 5.3, 48.3, glass); both(18.8, 20.6, -19.4, -11.6, 43.1, 46.9, glass);
both(25.6, 46, -11.6, -8, 0, 39.2); both(46, 48.6, -11.6, -8, 0, 15.1); both(10.65, 25.6, -11.6, -8, 27.1, 43.1);
box(-53, -46, -22.4, -7.9, 0, 6.1, { ...stone, roofColor: PAVING });
// A dark band of louvers near the top of each wing, and thin upright ribs.
for (const [s0, s1, r0, r1, low, high] of [[20, 41.2, 38.2, 46.2, 20, 22.9], [33.8, 45.2, 9.2, 17.4, 32, 34.9], [20.6, 49.2, -19.4, -11.6, 44, 46.9]]) {
  both(s0 + 0.3, s1 + 0.15, r0 - 0.15, r1 + 0.15, low, high, frame);
  for (const s of row(s0 + 2, s1 - 0.4, 4.9)) both(s - 0.2, s + 0.2, r1, r1 + 0.4, low - 0.6, high + 1.4, frame);
  for (const r of row(r0 + 1.6, r1 - 0.8, (r1 - r0 - 3.2) / 2)) both(s1, s1 + 0.4, r - 0.2, r + 0.2, 5.5, high + 1.4, frame);
}
for (const low of [34.3, 30.3, 26.3]) windows([30.9, 33.4, 36.9, 39.4], -8, 1, 1.3, low, low + 2);
windows([17.3, 19.85, 22.4], -8, 1, 1.3, 38.9, 40.9);

// Glass walls set back between the wings, over a stone base.
for (const [s, r0, r1] of [[38.4, 20.3, 38.2], [42.2, -8, 9.2]]) {
  both(19.8, s, r0, r1, 0, 5.3); both(19.8, s - 0.3, r0, r1, 5.3, 19.1, glass);
  for (const r of row(r0 + 2.2, r1 - 1.5, 3.4)) both(s, s + 0.12, r - 1, r + 1, 1, 4, dark);
}
both(19.8, 34.2, -8, 7.3, 19.1, 27.1);

// The river block across the middle, with its row of tall windows.
box(-33.8, 33.8, 7.3, 20.8, 15.1, 31.2); box(-33.6, 33.6, 20.45, 20.65, 31.2, 31.9, frame);
windows([5.65, 10.65, 15.65, 20.7, 25.7, 30.7], 20.8, 1, 2.4, 23.2, 29.1); for (const s of [-1.05, 1.05]) window(s, 20.8, 1, 1.9, 23.2, 29.1);
windows([13.9, 16.4, 18.9], 20.8, 1, 1.3, 19.4, 21.4);
both(3, 3.9, 20.8, 22, 22.6, 25.1); windows([8.15, 13.15, 18.2, 23.2, 28.2], 20.8, 9, 1.5, 22.6, 25.1, stone);
// The pavilion on the terrace.
both(7.4, 10.4, 20.8, 30.4, 15.1, 21); box(-7.4, 7.4, 20.8, 29.4, 15.1, 21, glass);
poly([[-11, 20.8], [-11, 30.8], [0, 34], [11, 30.8], [11, 20.8]], 21, 23.1, stone);
drum(0, 32.4, 0.7, 15.1, 21, { wall: RED, roofColor: RED, windows: "none" }, 12);

// The twin towers, with walls that step out toward the bottom and sloping glass behind them.
box(-26, 26, -8, 7.3, 24, 27.1);
both(2.6, 10.65, -11, 8, 27.1, 55.2);
box(-2.6, 2.6, -11, 0.6, 27.1, 49.2, glass); box(-2.6, 2.6, 0.6, 8, 27.1, 43.2);
// The drum in front of the towers.
drum(0, 10, 6.8, 31.2, 39.3); drum(0, 10, 7.05, 39.3, 39.8, { ...stone, wall: LEDGE });
for (const a of [0, 24, -24, 48, -48, 72, -72]) turned(0, 10, 6.75, a, 1.5, 32.4, 37.4, pane);
drum(0, 10, 4.4, 39.8, 42.9, glass);
for (let a = -96; a <= 96; a += 24) turned(0, 10, 4.7, a, 0.6, 39.8, 43.6, stone, 0.55);
for (const [half, low, high] of [[10.9, 48.7, 51.2], [11.5, 41.4, 48.7], [12.9, 39.2, 41.4], [14.3, 37, 39.2], [16, 35, 37], [17.65, 33.2, 35], [19.1, 31.2, 33.2]]) both(2.6, half, 8, 8.9, low, high);
for (const [side, toward] of [[1, SOUTH], [-1, NORTH]]) poly([[side * 13.2, -8], [side * 20.4, -8], [side * 20.4, 8], [side * 13.2, 8]], 27.1, 40, { ...glass, roof: "slope", roofHeight: 8.3, slopeToward: toward, roofColor: "#3d6e67" });
both(10.65, 13.2, -8, 8, 27.1, 45.3, frame);
sideWindows(10.65, row(-7.4, 5.2, 3.1), 1.3, 49.7, 51.4);

// The street side: a tall stone wall with even rows of windows, a lower block in front of it, and two entrance towers.
box(-11.4, 11.4, -18.2, -11, 0, 49.4); box(-11.6, 11.6, -18.4, -11, 49.4, 50, { ...stone, wall: LEDGE });
box(-25.6, 25.6, -22.4, -19.4, 0, 43.1); both(11.4, 18.8, -19.4, -11.6, 0, 43.1); box(-11.4, 11.4, -19.4, -18.2, 0, 43.1);
both(25.6, 46, -22.4, -19.4, 0, 39.2); both(46, 48.4, -22.4, -19.4, 0, 15.1);
windows([17.6, 20.2, 22.8], -22.4, -1, 1.3, 40.1, 42);
for (const low of [35.6, 31.6]) windows(row(15, 40.4, 2.52), -22.4, -1, 1.3, low, low + 2);
for (let i = 0; i < 5; i++) windows([40.2], -22.4, -1, 1.3, 27.5 - i * STOREY, 29.5 - i * STOREY);
both(5.8, 38.3, -26.6, -22.4, 0, 27.1); both(38.3, 39.8, -26.6, -22.4, 0, 11.1);
for (let i = 0; i < 4; i++) windows(row(17.6, 37.5, 2.45), -26.6, -1, 1.3, 23 - i * STOREY, 25 - i * STOREY);
windows(row(17.6, 37.5, 2.45), -26.6, -1, 1.3, 5.5, 8.3);
for (const s of [20.1, 27.5, 34.8]) {
  both(s - 2.7, s + 2.7, -25.6, -23.4, 27.1, 29, glass);
  for (const k of row(-2.6, 2.6, 1.3)) both(s + k - 0.3, s + k + 0.3, -26.5, -25.6, 27.1, 30.4, { ...stone, roof: "pointed", roofHeight: 1.6, roofColor: STONE });
}
both(6.6, 9.2, -35.6, -26.6, 0, 27.6); both(12.7, 14.9, -35.6, -26.6, 0, 27.6); both(9.2, 12.7, -35, -26.6, 0, 6.2); both(9.2, 12.7, -35, -26.6, 6.2, 32, glass);
both(7.4, 8.8, -36.4, -35.6, 0, 10.3, { ...stone, wall: LEDGE }); both(13.1, 14.7, -36.4, -35.6, 0, 10.3, { ...stone, wall: LEDGE });
for (const low of [22.9, 18.9, 14.9, 10.9]) { sideWindows(14.9, [-33.4, -31, -28.6], 1.2, low, low + 2); if (low > 20) sideWindows(6.48, [-33.4], 1.2, low, low + 2); }
sideWindows(14.9, [-33.4, -31, -28.6], 1.2, 5.5, 8.3);
box(-6.6, 6.6, -30.3, -22.4, 0, 19.1); window(0, -30.3, -1, 6.4, 0, 12.4, dark);
for (const s of [1.1, 3.1, 5.1]) for (const k of [s, -s]) window(k, -30.3, -1, 0.7, 13.8, 17.2);
poly([[-5.4, -22.4], [-4.6, -23.6], [0, -25], [4.6, -23.6], [5.4, -22.4]], 31.6, 45.6, glass); box(-5.4, 5.4, -22.4, -20, 43.1, 45.6, glass);
poly([[-5.8, -22.4], [-5, -24], [0, -25.5], [5, -24], [5.8, -22.4]], 30.8, 31.6, { ...stone, wall: LEDGE });

const file = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(" ", "_"))}`;
const building = {
  id: "w32998733",
  name: "SIS Building",
  by: "jasoncartwright",
  shapeSources: [
    "https://www.openstreetmap.org/way/32998733",
    ...[
      "2011-10-07 MI6 Headquarters.jpg",
      "Government building Vauxhall.jpg",
      "Headquarters of MI6 - Secret Intelligence Service, Vauxhall, London, England (U.K.) (53337074714).jpg",
      "Headquarters of MI6 - Secret Intelligence Service, Vauxhall, London, England (U.K.) (53337196635).jpg",
      "London - Albert Embankment - South Bank - Jubilee Walkway - View South on SIS Building 1989-94 by Terry Farrell II.jpg",
      "London - Vauxhall Bridge Road - View East on SIS (Secret Intelligence Services, MI6) Building 1994 by Terry Farrell.jpg",
    ].map(file),
    "https://www.geograph.org.uk/photo/1013002",
    "https://www.geograph.org.uk/photo/1011946",
    "https://environment.data.gov.uk/survey",
  ],
  notes: "Roof heights come from the Environment Agency's laser scan of 12 December 2020 (1 m, Open Government Licence), measured from the riverside ground. It shows the building about 3% shorter along the river than the map's outline and 2 m farther west, and the model follows the scan. Walls, windows and colors are estimated from photos, and the street side is less exact. Thin masts and roof equipment are left out. It is kept simple on purpose.",
  sections,
};
// OpenStreetMap also has the whole outline as a second building, a relation, which would stand in front of the lower floors as a plain block. A small block inside the towers takes its place.
const twin = {
  id: "r6495602",
  name: "SIS Building",
  by: building.by,
  shapeSources: ["https://www.openstreetmap.org/relation/6495602"],
  notes: "OpenStreetMap has this building twice, with the same outline. Its shape is in w32998733, and this small hidden block only takes away the second copy.",
  sections: [{ outline: [[4, -4], [8, -4], [8, 0], [4, 0]].map(spot), top: 5, windows: "none" }],
};
for (const b of [building, twin]) writeFileSync(new URL(`../../../places/gb/london/buildings/${b.id}.json`, import.meta.url), `${JSON.stringify(b, null, 1)}\n`);
console.log(`${sections.length} sections, ${Math.max(...sections.map((s) => s.top))} m tall`);
