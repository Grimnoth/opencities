// Eight landmarks of Sheffield as plain sections for `buildings/`: Bramall Lane, Hillsborough, the Winter Garden, the car park on Charles Street, the Crucible, the Arts Tower, Park Hill and the City Hall.
// Their designs may still be protected, and the law's exception for buildings doesn't mention 3D models. So they have only their real footprints, heights and roof lines, without trusses, ribs, panels, columns, floors, names or crests.
// Footprints are OpenStreetMap's, and heights are measured from the Environment Agency's laser scan of March 2021 (LIDAR Composite 2022, 1 m). Seats and colors are estimated.
// Run after npm run new, with: node site/scripts/art/sheffield-plain.mjs places/gb/sheffield
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { mix } from "./tools.mjs";

const { PI, cos, sin, hypot, abs, atan2, max, min, round } = Math, rad = (d) => (d * PI) / 180, tidy = (v, n = 10) => round(v * n) / n;
const ROOF = "#aeb1b0", WALL = "#8f9497", CONCRETE = "#a7a59f", rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Pieces of buildings in one frame. Spots are [along, across] in meters from `middle`, `turn` is how many degrees "along" points north of east, and heights are above the ground at `middle`, or above the sea if `zero` is 0. */
function frame(middle, turn, zero) {
  const made = {}, c = cos(rad(turn)), s = sin(rad(turn)), kx = 111320 * cos(rad(middle[0]));
  const place = ([u, v]) => [middle[0] + (u * s + v * c) / 111320, middle[1] + (u * c - v * s) / kx].map((n) => tidy(n, 1e7));
  const block = (id, plan, base, top, o = {}) => (made[id] ??= []).push({ outline: plan.map(place), base, top, windows: "none", wall: WALL, roofColor: ROOF, ...o });
  /** A block whose top falls toward `[u, v]`, from `high` to `low`. */
  const slope = (id, plan, base, low, high, [u, v], o) => block(id, plan, base, high, { ...(high - low >= 0.2 && { roof: "slope", roofHeight: tidy(high - low), slopeToward: round(90 - turn - (atan2(v, u) * 180) / PI + 720) % 360 }), ...o });
  /** One stand: a slope of seats, a wall behind it and a roof. `at` turns (along, away from the pitch) into a spot, and `ends` are its two ends along the pitch. `seats` is [front, back, height at the back], and `roof` lists [distance, height] from its front edge to its back. */
  const stand = (id, at, ends, { seats: [front, back, high], roof, color }) => {
    const quad = (d0, d1) => [at(ends[0], d0), at(ends[1], d0), at(ends[1], d1), at(ends[0], d1)], [o, p] = [at(0, 0), at(0, 1)], out = [p[0] - o[0], p[1] - o[1]], way = Math.sign(back - front), last = roof.at(-1);
    slope(id, quad(front, back), 0, 1, high, out.map((v) => -v * way), { wall: CONCRETE, roofColor: color });
    block(id, quad(back, last[0]), 0, min(last[1], roof.at(-2)[1]) - 1);
    for (let i = 0; i + 1 < roof.length; i++) { const [[d0, z0], [d1, z1]] = [roof[i], roof[i + 1]]; slope(id, quad(d0, d1), min(z0, z1) - 1, min(z0, z1), max(z0, z1), out.map((v) => v * way * (z0 > z1 ? 1 : -1))); }
  };
  return { made, place, middle, zero, block, slope, stand };
}
const long = (u, v) => [u, v], across = (v, u) => [u, v];
/** Spots on a circle, from one direction to another in degrees. */
const arc = ([x, y], r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = rad(mix(from, to, i / n)); return [x + r * cos(a), y + r * sin(a)]; });

export function bramallLane() {
  const NORTH = "w140644373", EAST = "w140644370", SOUTH = "w140644368", WEST = "w140644372", OFFICES = "w140644374", CORNER = "w140644375", ROUND = "w1062376781", color = "#a8494a";
  const f = frame([53.370389, -1.470866], 11.59), { block, slope, stand } = f;
  stand(NORTH, long, [-58, 56.3], { seats: [37.5, 65, 14.5], roof: [[37, 20.9], [50, 19.9], [62, 18.9], [74.3, 15.8]], color });
  stand(EAST, across, [-57.2, 42.5], { seats: [57.2, 92, 15.2], roof: [[54.8, 20.5], [66.4, 23], [95.6, 16.6]], color });
  stand(SOUTH, long, [-51, 55.3], { seats: [-39.5, -73, 15.4], roof: [[-41, 20.2], [-60, 19.5], [-77.6, 18.6]], color });
  stand(WEST, across, [-31, 45], { seats: [-57, -78, 16], roof: [[-57.6, 20.9], [-67, 20.4], [-80, 19.4]], color });
  // The corner to the south, whose outline is cut off.
  stand(CORNER, across, [-58, -31], { seats: [-57, -78, 16], roof: [[-57.6, 20.9], [-67, 20.4], [-80, 19.4]], color });
  slope(CORNER, [[-57, -35], [-51.2, -40.6], [-51.2, -58], [-57, -58]], 0, 1, 8, [1, 1], { wall: CONCRETE, roofColor: color });
  block(CORNER, [[-57.6, -35.2], [-51.2, -41], [-51.2, -58], [-57.6, -58]], 19.7, 20.7);
  block(CORNER, [[-71.7, -58], [-51.2, -58], [-51.2, -72.8], [-59.3, -72.7]], 0, 20.7);
  // The round corner: four wedges, whose roof falls outward.
  { const tip = [56.3, 42.5], rim = arc(tip, 31.6, 0, 90, 4), inner = arc(tip, 26, 0, 90, 4);
    for (let i = 0; i < 4; i++) { const away = [rim[i][0] + rim[i + 1][0] - 2 * tip[0], rim[i][1] + rim[i + 1][1] - 2 * tip[1]]; slope(ROUND, [tip, inner[i], inner[i + 1]], 0, 1, 10, away.map((v) => -v), { wall: CONCRETE, roofColor: color }); block(ROUND, [inner[i], rim[i], rim[i + 1], inner[i + 1]], 0, 14.4); slope(ROUND, [tip, rim[i], rim[i + 1]], 14.4, 15.4, 19.4, away); } }
  // The offices in the fourth corner.
  block(OFFICES, rect(-79.1, -58, 45.2, 74.6), 0, 22.9, { windows: "separate", wall: "#d3d3cf" });
  block(OFFICES, rect(-66.4, -60, 53, 73.5), 22.9, 25.4, { wall: "#d3d3cf" });
  return f;
}

export function hillsborough() {
  const SOUTH = "w217859580", WEST = "w217859581", KOP = "w217859582", NORTH = "w217859583", OPEN = "w91008498", RAMP = "w1062376777", color = "#5b7fa8";
  const f = frame([53.411417, -1.500711], -14.77), { block, slope, stand } = f;
  stand(SOUTH, long, [-58, 60.5], { seats: [-37.6, -79, 21], roof: [[-36.2, 18], [-52.4, 28.6], [-82, 25.3]], color });
  for (const [a, b, back, top] of [[-51.7, -41.8, -90.6, 23.4], [44, 53.7, -90.6, 23.4], [-12, 10, -91, 25.2], [-20, -12, -95.6, 3.4], [10, 21, -95.6, 3.4]]) block(SOUTH, rect(a, b, back, -82), 0, top);
  block(SOUTH, rect(-12, 10, -95.6, -91), 0, 3.4);
  stand(NORTH, long, [-53.6, 56.6], { seats: [38.4, 75.6, 15.6], roof: [[37.6, 17.6], [78, 18.1]], color });
  // The lower hall behind it. It is 6 m deeper in truth, but a section may only reach 15 m past the building that the map draws.
  slope(NORTH, rect(-19.4, 37.4, 83, 86), 0, 10.2, 11.4, [0, -1]); slope(NORTH, rect(-19.4, 37.4, 86, 90), 0, 10, 11.4, [0, 1]);
  stand(WEST, across, [-37, 37], { seats: [-57.4, -88, 16], roof: [[-59.6, 23.2], [-92, 18]], color });
  // The open corner has seats and a low wall, but no roof.
  { const tip = [-56, 38.6], inner = arc(tip, 27, 90, 180, 4), rim = arc(tip, 29.5, 90, 180, 4); for (let i = 0; i < 4; i++) { slope(OPEN, [tip, inner[i], inner[i + 1]], 0, 1, 8.6, [2 * tip[0] - inner[i][0] - inner[i + 1][0], 2 * tip[1] - inner[i][1] - inner[i + 1][1]], { wall: CONCRETE, roofColor: color }); block(OPEN, [inner[i], rim[i], rim[i + 1], inner[i + 1]], 0, 10.6); } }
  // The Kop, whose roof has cut corners.
  slope(KOP, rect(61.6, 102, -51.6, 42.6), 0, 1, 16.4, [-1, 0], { wall: CONCRETE, roofColor: color });
  block(KOP, [[102, -52.4], [109.8, -40], [110, 31.4], [102, 43.9]], 0, 20.3);
  slope(KOP, [[63.6, -52.4], [93, -52.4], [93, 43.9], [66, 43.9]], 17, 18, 23.1, [-1, 0]); slope(KOP, [[93, -52.4], [102.3, -52.4], [109.8, -40], [110, 31.4], [102.2, 43.9], [93, 43.9]], 20.3, 21.3, 23.1, [1, 0]);
  block(RAMP, [[63.6, 53.4], [62, 45], [90, 45], [79.4, 54.5], [78, 49.5]], 0, 3.2, { wall: CONCRETE });
  return f;
}

/** One plain vault that steps up toward its middle, over low sides. The vault is made of long strips. */
export function winterGarden() {
  const id = "w103906516", f = frame([53.379881, -1.468012], 59.93), { block, slope } = f, glass = { windows: "glass", wall: "#9fb4b6", roofColor: "#b4c6c6" }, AXIS = 2.4, HALF = 10.9, ts = [-1, -0.9, -0.74, -0.5, 0, 0.5, 0.74, 0.9, 1];
  for (const [a, b, h] of [[-40.2, -30.6, 12.2], [-30.6, -23.4, 15.2], [-23.4, -13.6, 18.2], [-13.6, 7.6, 21.2], [7.6, 16.6, 18.2], [16.6, 23.4, 15.2], [23.4, 33.2, 12.2]]) for (let i = 0; i + 1 < ts.length; i++) {
    const [s, t] = [ts[i], ts[i + 1]], z = [s, t].map((k) => 0.3 + (h - 0.3) * (1 - abs(k) ** 2.45));
    slope(id, rect(a, b, AXIS + s * HALF, AXIS + t * HALF), 0, min(...z), max(...z), [0, s < 0 ? -1 : 1], glass);
  }
  for (const [a, b] of [[-9.1, -6.2], [11, 14.3]]) block(id, rect(-37, 30.6, a, b), 0, 6.2, glass);
  return f;
}

export function charlesStreet() {
  const id = "w107291235", f = frame([53.378641, -1.468861], 40.25), look = { wall: "#a3a29b", roofColor: "#83868a" };
  f.block(id, rect(-21.3, 29.1, -14.9, 19.3), 0, 41.6, look); f.block(id, rect(9, 27.5, -13, 8.5), 41.6, 44, look);
  return f;
}

export function crucible() {
  const id = "w175579051", f = frame([53.381087, -1.466768], -46.41), { block } = f, look = { wall: "#b4ab9c", roofColor: "#6d6a6c" };
  block(id, [[-8.2, -25.1], [6.5, -25.2], [17.7, -23.6], [22.5, -23.9], [33.3, -13.5], [33.8, -0.3], [31.7, 1.7], [31.8, 14.1], [21.5, 23], [17.8, 23.7], [17.4, 26.8], [7.3, 27.7], [2.9, 23.2], [-7.7, 23.2], [-24.9, 22.1], [-29.2, 14.7], [-27, 8.5], [-27.3, 3.1], [-30.3, 0.1], [-30.2, -13.2], [-26, -15.8], [-26.7, -19.4], [-19.3, -27.1], [-14.6, -27.2], [-11.5, -24.4]], 0, 9.3, look);
  block(id, arc([3, 0.8], 23.5, 22.5, 337.5, 7), 9.3, 15, { ...look, roof: "pointed", roofHeight: 3.4 });
  block(id, rect(6.5, 17.7, -32.6, -23.6), 0, 11, look); block(id, rect(11.5, 17.3, 21.5, 27), 9.3, 13.4, look);
  return f;
}

export function artsTower() {
  const id = "w16165929", f = frame([53.382742, -1.487308], 18.77), look = { wall: "#8a9a9f", roofColor: "#7f8386" };
  f.block(id, rect(-16.4, 19.9, -10.4, 10.2), 0, 78, { ...look, windows: "glass" }); f.block(id, rect(-7, 10, -8, 2), 78, 80, look);
  return f;
}

/** Four wings under one level roof, 98.7 m above the sea, on a hillside. The wings are only joined by bridges, drawn as one lower block each. */
export function parkHill(outline) {
  const id = "w23032889", f = frame([53.3802, -1.4577], 0, 0), { block } = f, TOP = 98.7, look = { wall: "#a08a74", roofColor: "#7f7d78" }, kx = 111320 * cos(rad(53.3802));
  const plan = outline.map(([lat, lon]) => [(lon + 1.4577) * kx, (lat - 53.3802) * 111320]), near = ([x, y]) => plan.reduce((best, p, i) => (hypot(p[0] - x, p[1] - y) < hypot(plan[best][0] - x, plan[best][1] - y) ? i : best), 0);
  // The two ends of each bridge, as [one side, other side] of the outline.
  const cuts = [[[19.7, -90.3], [17.8, -88]], [[31.6, -79.9], [29.6, -77.7]], [[-103.4, 15.5], [-106.1, 14.2]], [[-107.8, 26.9], [-110.3, 26]], [[-86.3, -94.5], [-85.7, -96.5]], [[-91.4, -96.2], [-90.6, -98.5]]].map((c) => c.map(near));
  let pieces = [plan.map((_, i) => i)];
  for (const [a, b] of cuts) pieces = pieces.flatMap((p) => { const [i, j] = [p.indexOf(a), p.indexOf(b)].sort((x, y) => x - y); return i < 0 ? [p] : [p.slice(i, j + 1), [...p.slice(j), ...p.slice(0, i + 1)]]; });
  for (const p of pieces) { const ring = p.map((i) => plan[i]), size = abs(ring.reduce((t, q, i) => { const n = ring[(i + 1) % ring.length]; return t + (q[0] * n[1] - n[0] * q[1]) / 2; }, 0)); if (size > 300) block(id, ring, 0, TOP, { ...look, windows: "separate" }); else block(id, ring, TOP - 13, TOP - 5.5, look); }
  // Lift rooms on the roof.
  for (const [x, y, r, h] of [[-95, -101, 2.4, 3], [-76, -98, 2.4, 3.6], [13, -94, 2.5, 2.9], [-99, 8.5, 2.3, 3], [-110.5, 32, 2.3, 3.6], [-35.5, 177.5, 2.4, 3.6]]) block(id, rect(x - r, x + r, y - r, y + r), TOP, TOP + h, look);
  return f;
}

export function cityHall() {
  const id = "w4398703", f = frame([53.380929, -1.472478], -74.2), { block } = f, look = { wall: "#b5a88b", roofColor: "#83868a" };
  block(id, rect(-15.7, 33.8, -18.5, 18.5), 0, 16.4, look); block(id, rect(33.8, 43.6, -15.4, 16.4), 0, 16.4, look);
  block(id, rect(-13.5, 33.6, -24.7, -18.5), 0, 13.9, look); block(id, rect(-14.4, 33.4, 18.5, 25.1), 0, 13.9, look);
  for (const [plan, h] of [[rect(-18.6, -13.5, -24.1, -18.9), 3.2], [rect(-19, -14.4, 19, 24.3), 3.2], [rect(33.6, 38.6, -23.7, -18.2), 4], [rect(33.4, 38, 19.3, 24.4), 4]]) block(id, plan, 0, h, look);
  // The big hall above, with its round ends, and the half round hall behind.
  block(id, [[-12.5, -13.5], [22, -13.5], [29.8, -9], [32, -3], [32, 3], [29.8, 9], [22, 13.5], [-12.5, 13.5]], 16.4, 20.2, look); block(id, rect(-10, 21.5, -8.5, 8.5), 20.2, 23.6, look);
  block(id, arc([-15.9, 0.1], 17, 90, 270, 12), 0, 8.9, look);
  return f;
}

const NAMES = { w140644373: "John Street Stand", w140644370: "Kop Stand", w140644368: "Tony Currie Stand", w140644372: "Bramall Lane Stand", w140644374: "Blades Enterprise Centre", w140644375: "Bramall Lane Corner", w1062376781: "John Street Corner", w217859580: "South Stand", w217859581: "West Stand", w217859582: "Spion Kop", w217859583: "North Stand", w91008498: "North West Corner", w1062376777: "Kop Corner", w103906516: "Winter Garden", w107291235: "Charles Street", w175579051: "The Crucible", w16165929: "Arts Tower", w23032889: "Park Hill", w4398703: "Sheffield City Hall" };
const SCAN = "https://environment.data.gov.uk/survey", CHECKED = "2026-12-27";
if (process.argv[1]?.endsWith("sheffield-plain.mjs")) {
  const folder = process.argv[2], read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8")), { center } = read("place.json"), scene = read("scene.json"), land = groundFrom(scene.hills), kx = 222640 * cos(rad(center[0]));
  const level = ([lat, lon]) => land([(lon - center[1]) * kx, (lat - center[0]) * 222640]);
  const [, , , , , , , , , , ...flat] = scene.parts.find((p) => p[9] === "w23032889"), outline = Array.from({ length: flat.length / 2 }, (_, i) => [center[0] + flat[i * 2 + 1] / 222640, center[1] + flat[i * 2] / kx]);
  mkdirSync(join(folder, "buildings"), { recursive: true });
  const plans = [], meters = ([lat, lon]) => [(lon - center[1]) * kx, (lat - center[0]) * 222640];
  for (const [f, part, more] of [[bramallLane(), "One part of Bramall Lane"], [hillsborough(), "One part of Hillsborough Stadium"], [winterGarden(), "The Winter Garden"], [charlesStreet(), "The car park"], [crucible(), "The theatre"], [artsTower(), "The tower"], [parkHill(outline), "Park Hill", " The roof is level, 98.7 m above the sea, so its height above the street differs from wing to wing. The bridges between the wings are one block each."], [cityHall(), "The hall"]]) for (const [id, raw] of Object.entries(f.made)) {
    // Heights in `buildings/` count from the average ground around the building, and these from one level. The height on its page stays the measured one where the two are close.
    const feet = raw.filter((s) => !s.base).flatMap((s) => s.outline).map(level), street = feet.reduce((a, b) => a + b, 0) / feet.length, down = street - (f.zero === undefined ? level(f.middle) : f.zero - scene.hills.low);
    const sections = raw.map(({ outline: ring, base, top, ...s }) => ({ outline: ring, ...(base > 0 && { base: tidy(max(0.1, base - down)) }), top: tidy(top - down), ...s, ...(s.roofHeight && { roofHeight: tidy(min(s.roofHeight, top - down - (base > 0 ? max(0.1, base - down) : 0))) }) }));
    const notes = `${part}, kept to plain sections because the design may be protected. Footprint from OpenStreetMap, and heights and roof lines from the Environment Agency's 1 m laser scan of March 2021. ${/Stand|Kop|Corner/.test(NAMES[id]) ? "Seats and colors" : "Colors"} are estimated.${more ?? ""} Made by site/scripts/art/sheffield-plain.mjs.`, above = max(...raw.map((s) => s.top)), tallest = max(...sections.map((s) => s.top)), height = abs(above - tallest) < 2 ? above : tallest;
    writeFileSync(join(folder, "buildings", `${id}.json`), `${JSON.stringify({ id, name: NAMES[id], by: "jasoncartwright", facts: { height: { value: height, source: SCAN, checked: CHECKED } }, shapeSources: [SCAN, `https://www.openstreetmap.org/way/${id.slice(1)}`], notes, sections }, null, 1)}\n`);
    plans.push(...raw.map((s) => s.outline.map(meters)));
    console.log(id, NAMES[id], sections.length, "sections, up to", height, "m, ground", tidy(down), "m off");
  }
  // The laser takes the see-through edges of the stands for trees, so the map plants trees that stick through their roofs. Take away the ones inside, or less than 2 m beside a wall.
  const file = join(folder, "trees.bin"), bytes = readFileSync(file), list = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), kept = [], near = Array.from({ length: 9 }, (_, i) => (i ? [4 * cos((i * PI) / 4), 4 * sin((i * PI) / 4)] : [0, 0]));
  for (let i = 0; i < list.length; i += 3) if (!plans.some((r) => near.some(([x, y]) => inside([list[i] + x, list[i + 1] + y], r)))) kept.push(list[i], list[i + 1], list[i + 2]);
  if (kept.length < list.length) { writeFileSync(file, Buffer.from(Int16Array.from(kept).buffer)); const place = read("place.json"); place.counts.trees = kept.length / 3; writeFileSync(join(folder, "place.json"), `${JSON.stringify(place, null, 2)}\n`); console.log(`Trees taken away: ${(list.length - kept.length) / 3}`); }
}
