// Henderson: Sunset Station with its clock tower, the Green Valley Ranch resort, and Lee's Family Forum.
// Every spot and height was read from the public 2022 laser scan, in meters east and north of the map's center. Colors come from openly licensed photos.
//   BY=your-github-username node site/scripts/art/henderson.mjs            writes places/us/henderson/buildings/
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const PLACE = new URL("../../../places/us/henderson/", import.meta.url), by = process.env.BY;
if (!by) throw new Error("Say whose work this is: BY=your-github-username node site/scripts/art/henderson.mjs");
const scene = JSON.parse(readFileSync(new URL("scene.json", PLACE), "utf8")), { center: [lat0, lon0] } = JSON.parse(readFileSync(new URL("place.json", PLACE), "utf8"));
const wide = 111320 * Math.cos((lat0 * Math.PI) / 180), n = (v) => Math.round(v * 1e7) / 1e7, spot = ([x, y]) => [n(lat0 + y / 111320), n(lon0 + x / wide)];
const area = (r) => Math.abs(r.reduce((t, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return t + (x * v - u * y); }, 0));
/** The outline the map gives a building. After a scan it may be the largest of its sections. */
const outline = (id) => {
  const b = scene.buildings.find((q) => q[0] === id), found = b ? [b.slice(2)] : scene.parts.filter((p) => p[9] === id).map((p) => p.slice(10));
  if (!found.length) throw new Error(`${id} isn't on this map.`);
  return found.map((f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2] / 2, f[i * 2 + 1] / 2])).sort((p, q) => area(q) - area(p))[0].map(spot);
};
const OSM = (id) => `https://www.openstreetmap.org/${id[0] === "r" ? "relation" : "way"}/${id.slice(1)}`, USGS = "https://www.usgs.gov/3d-elevation-program", COMMONS = "https://commons.wikimedia.org/wiki/File:";
mkdirSync(new URL("buildings/", PLACE), { recursive: true });
function save(id, name, sections, notes, photo) {
  const height = Math.max(...sections.map((s) => s.top));
  writeFileSync(new URL(`buildings/${id}.json`, PLACE), `${JSON.stringify({ id, name, by, facts: { height: { value: height, source: USGS, checked: "2026-12-25" } }, shapeSources: [OSM(id), USGS, COMMONS + photo], notes, sections }, null, 2)}\n`);
  console.log(`${id} ${name}: ${sections.length} sections, ${height} m`);
}
/** Points on the way from a to b, and boxes made from four corners. */
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), box = (corners, more) => ({ outline: corners.map(spot), ...more });
const square = (x, y, half, deg = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const a = (deg * Math.PI) / 180; return [x + half * (i * Math.cos(a) - j * Math.sin(a)), y + half * (i * Math.sin(a) + j * Math.cos(a))]; });

// ---- Sunset Station ----
{
  const WALL = "#d3c8aa", TRIM = "#c2b48f", TILE = "#6d4438", [a, b, c, d] = [[723.5, 1724.8], [743.7, 1745], [700.5, 1788.2], [680.3, 1768]];
  // The far end of the tower is a little wider and taller than the rest.
  const end = [mix(a, b, -0.08), mix(a, b, 1.08), mix(mix(a, b, 1.08), mix(d, c, 1.08), 0.24), mix(mix(a, b, -0.08), mix(d, c, -0.08), 0.24)];
  save("w27738460", "Sunset Station", [
    { outline: outline("w27738460"), top: 12.3, wall: WALL, roofColor: "#cfcabd", windows: "none" },
    box([[681.8, 1760.7], [705.7, 1789.2], [690.5, 1802], [666.6, 1773.5]], { top: 39.7, wall: TRIM, roofColor: "#c8c2b4", windows: "separate" }),
    box([a, b, c, d], { top: 61.4, wall: WALL, roofColor: "#c8c2b4", windows: "separate" }),
    box(end, { top: 64.5, wall: TRIM, roofColor: "#c8c2b4", windows: "separate" }),
    box(square(716, 1753, 4.5, 45), { base: 61.4, top: 67.6, wall: TRIM, roofColor: "#c8c2b4", windows: "none" }),
    // The clock tower over the entrance, with its brown dome.
    box(square(626.5, 1893.5, 7.5), { base: 12.3, top: 22, wall: WALL, roofColor: TILE, windows: "none" }),
    box(square(626.5, 1893.5, 4.5), { base: 22, top: 35.7, roof: "dome", roofHeight: 6, wall: WALL, roofColor: TILE, windows: "none" }),
    ...[[470.5, 1679], [549, 1863]].map(([x, y]) => box(square(x, y, 5), { base: 12.3, top: 25.6, roof: "pointed", roofHeight: 4, wall: WALL, roofColor: TILE, windows: "none" })),
  ], "The heights of the casino, the hotel tower and the clock tower are from the scan. A newspaper gives the tower as 230 ft, about 2.5 m more than the scan saw. The clock tower is simplified, and its colors, the same on all sides, are from one photo.", "Sunset_Station,_Henderson_NV.jpg");
}

// ---- Green Valley Ranch ----
{
  const WALL = "#cdb985", TILE = "#7d5142", PHOTO = "Green_Valley_Ranch_hotel_and_pool_(2005).jpg", NOTE = "Outlines are from the map, and heights and the small hipped towers from the scan. Colors are from one photo of the hotel, and the same on all sides.";
  const tower = (x, y, half, base, top) => box(square(x, y, half, 15), { base, top, roof: "pointed", roofHeight: 2.6, wall: WALL, roofColor: TILE, windows: "none" });
  save("w341326766", "Green Valley Ranch East Tower", [
    { outline: outline("w341326766"), top: 33, wall: WALL, roofColor: TILE, windows: "separate" },
    ...[[-3878, -2608.2, 6.8, 37.5], [-3892.6, -2600.1, 4.9, 36.6], [-3913.6, -2562.2, 4.7, 36.3], [-3894.4, -2557, 4.5, 36.4]].map(([x, y, half, top]) => tower(x, y, half, 33, top)),
  ], NOTE, PHOTO);
  save("w341326765", "Green Valley Ranch Casino", [
    { outline: outline("w341326765"), top: 17.6, wall: WALL, roofColor: "#cbc4b3", windows: "none" },
    ...[[-3764.5, -2671.7, 6.8, 23.7], [-3850.2, -2662.4, 5, 22.8], [-3746.9, -2709, 4.6, 21]].map(([x, y, half, top]) => tower(x, y, half, 17.6, top)),
  ], NOTE, PHOTO);
  const west = [[-3965, -2646, 6, 27.6], [-3965, -2667.5, 5.7, 27.6], [-3946.5, -2661, 5.6, 27.2], [-3984.4, -2662.5, 5, 27.1], [-3980.5, -2647, 3.8, 26.5], [-3923.9, -2639.6, 3.9, 26.6], [-3920.1, -2653.4, 3.8, 26.5], [-3950.4, -2647.1, 3.7, 26.5], [-4010.5, -2653.7, 3.7, 26.2]];
  // The map has this wing twice, by itself and as the whole hotel. Both get the same shape, so neither shows through the other.
  for (const [id, name] of [["r23150239", "Green Valley Ranch"], ["w341326770", "Green Valley Ranch West Tower"]]) save(id, name, [{ outline: outline("r23150239"), top: 22.5, wall: WALL, roofColor: TILE, windows: "separate" }, ...west.map(([x, y, half, top]) => tower(x, y, half, 22.5, top))], NOTE, PHOTO);
}

// ---- Lee's Family Forum ----
save("w1068868023", "Lee's Family Forum", [
  { outline: outline("w1068868023"), top: 10.6, wall: "#a4a8ab", roofColor: "#d9dbda", windows: "bands" },
  // The hall's roof is a shallow arch, drawn as a low gable.
  box([[-3101.5, -2903.4], [-3041, -2851.5], [-3079.5, -2809], [-3134, -2878]].map((p) => mix(p, [-3091, -2865.5], 0.06)), { base: 10.6, top: 14.2, roof: "gable", roofHeight: 1.8, wall: "#e3e5e5", roofColor: "#e6e7e5", windows: "none" }),
  box([[-3099.8, -2823.8], [-3086.9, -2821.5], [-3088.9, -2810.5], [-3101.7, -2812.7]], { top: 15.2, wall: "#2d2f32", roofColor: "#55585b", windows: "none" }),
], "Outline from the map, and heights from the scan. The arched roof is simplified. Colors are from a photo taken shortly before it opened, when it was called the Dollar Loan Center.", "DLC_Arena_01.2022.png");
