// Leeds's recent landmarks as plain sections, for their files in `buildings/`: Elland Road, the roof of the station, the Civic Hall and the Parkinson Building.
// Their designs may still be protected, and the law's exception for buildings doesn't mention 3D models. So each keeps only its outline, its heights and the line of its roofs, without columns, clocks, carvings, folds or rows of seats.
// Outlines and heights are measured from the Environment Agency's laser scans, and the outlines of the stands and the station are OpenStreetMap's.
// Run with: node site/scripts/art/leeds-plain.mjs places/gb/leeds
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { mix } from "./tools.mjs";

const { PI, cos, sin, hypot, atan2, max, min, round } = Math, rad = (d) => (d * PI) / 180, tidy = (v, n = 10) => round(v * n) / n;
const SCAN = "https://environment.data.gov.uk/survey", CHECKED = "2026-12-27", box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], square = (u, v, r) => box(u - r, u + r, v - r, v + r);

/** Collects sections. Spots are [along, across] in meters from `at`, and `turn` is how many degrees "along" points north of east. Heights are given in meters above the sea, less `ground`, the street around the building. */
function plan(at, turn, ground = 0) {
  const c = cos(rad(turn)), s = sin(rad(turn)), kx = 111320 * cos(rad(at[0])), sections = [];
  const place = ([u, v]) => [at[0] + (u * s + v * c) / 111320, at[1] + (u * c - v * s) / kx].map((n) => tidy(n, 1e7));
  const block = (outline, base, top, wall, roofColor, o = {}) => sections.push({ outline: outline.map(place), ...(base - ground > 0 && { base: tidy(base - ground) }), top: tidy(top - ground), windows: "none", wall, roofColor, ...o });
  /** A block whose top falls toward `[u, v]`, from `high` to `low`. */
  const slope = (outline, base, low, high, [u, v], wall, roofColor) => block(outline, base, high, wall, roofColor, high - low >= 0.2 ? { roof: "slope", roofHeight: tidy(high - low), slopeToward: round(90 - turn - (atan2(v, u) * 180) / PI + 720) % 360 } : {});
  return { place, sections, block, slope };
}

/** The football ground, one file for each part of the map's stands. Each is a slope of seats, a wall and a roof. Heights are above the pitch. */
function ellandRoad() {
  const SEATS = "#3f62a3", ROOF = "#c4c7c8", WALL = "#a9adaf", CONCRETE = "#a7a59f", stands = {};
  const on = (id, name) => { const p = plan([53.777811, -1.572164], 29); stands[id] = { name, sections: p.sections }; return p; };
  /** One piece between a front and a back line, each [one end, the other]. `roof` lists the lines of the roof from the pitch to the back, as [how far back from 0 to 1, height]. */
  const stand = (p, front, back, roof) => {
    const quad = (a, b) => [a[0], a[1], b[1], b[0]].filter((q, i, all) => !all.slice(0, i).some((o) => hypot(o[0] - q[0], o[1] - q[1]) < 0.01)), line = (t) => front.map((q, i) => q.map((v, k) => mix(v, back[i][k], t))), mid = ([a, b]) => a.map((v, i) => (v + b[i]) / 2);
    const f = mid(front), b = mid(back), look = [f[0] - b[0], f[1] - b[1]], wall = line(1 - 2 / hypot(...look)), low = min(...roof.map(([, z]) => z)) - 1;
    p.slope(quad(front, wall), 0, 1, low - 4, look, CONCRETE, SEATS); p.block(quad(wall, back), 0, low, WALL, ROOF);
    for (let i = 0; i + 1 < roof.length; i++) { const [[t0, z0], [t1, z1]] = [roof[i], roof[i + 1]]; p.slope(quad(line(t0), line(t1)), low, min(z0, z1), max(z0, z1), z1 >= z0 ? look : look.map((v) => -v), WALL, ROOF); }
  };
  const fan = (p, tip, rim, roof) => rim.slice(1).forEach((q, i) => stand(p, [tip, tip], [rim[i], q], roof));
  const LOW = [[0.05, 13.2], [0.58, 16.6], [1, 12.4]], NORTH = [[0.05, 14.4], [1, 13]], CORNER = [[0.05, 14], [1, 14]];
  const west = on("w193807774", "John Charles Stand"); stand(west, [[-39.5, -59.8], [-39.5, 54.4]], [[-70, -59.8], [-70, 54.4]], LOW); west.block(box(-69.4, -37.8, -77.4, -59.8), 0, 14, WALL, ROOF);
  stand(on("w193807777", "Don Revie Stand"), [[-39.5, 57.9], [37, 58.8]], [[-49, 86.7], [46.4, 87.6]], NORTH);
  stand(on("w193807779", "Norman Hunter Stand"), [[-37.7, -59.7], [35.4, -59.2]], [[-37.7, -89.2], [35.5, -89]], LOW);
  fan(on("w193807775", "North East Corner"), [39, 57], [[68.3, 55.4], [65.5, 68.8], [58.8, 77.7], [45.6, 85.2]], CORNER);
  fan(on("w193807776", "North West Corner"), [-41, 57], [[-48.2, 84.3], [-58.2, 79], [-67.9, 67.3], [-70.5, 54.6]], CORNER);
  fan(on("w193807778", "South East Corner"), [37.5, -58.8], [[35.5, -89], [51, -86.2], [60.8, -78.4], [67.5, -67.5], [69.2, -57.2]], CORNER);
  // The tall stand, with its glass entrance behind it.
  const east = on("w193807773", "Jack Charlton Stand"); stand(east, [[40.6, -57], [40.6, 55]], [[92.4, -57], [92.4, 55]], [[0, 26.6], [0.66, 35.3], [1, 32]]); east.block(box(92.4, 102.4, -12.1, 14.9), 0, 17, WALL, ROOF, { windows: "glass" });
  return stands;
}

/** One flat block for the roof, over the raised tracks. Its real bays rise from 47 to 52 m above the sea, and the flat top is halfway. */
function station() {
  const p = plan([53.7945, -1.5478], 25, 29.2);
  const outline = [[-7.1, 72.1], [-71.7, 63.5], [-67.4, 17.4], [-70.8, -25.8], [-73.4, -51.8], [-67.4, -71.7], [-60.8, -71.2], [-54.2, -55.5], [-23.9, -60.4], [25.5, -68.4], [66.1, -75], [77.4, -61.2], [103.9, -17], [36.3, -0.1], [4.3, 6.8], [1.2, 24.3]].reverse();
  p.block(outline, 0, 34.4, "#8a6a5a", "#a3a19b"); p.block(outline, 34.4, 46.3, "#b9c4c8", "#b4babd", { windows: "glass" }); p.block(outline, 46.3, 49.4, "#c9cdce", "#b4babd");
  return p.sections;
}

/** The front with a gabled porch, two stepped towers, and two wings that open like a V. */
function civicHall() {
  const p = plan([53.802271, -1.548497], -9, 52.45), STONE = "#d3cfc3", LEAD = "#8b8f91", SLATE = "#74787a", windows = "separate";
  p.block(box(-19, 19.8, -37.2, -18.4), 0, 63.3, STONE, LEAD, { windows });
  p.block(box(-6.8, 7.6, -45, -37.2), 0, 67.2, STONE, LEAD, { roof: "gable", roofHeight: 3, ridge: "short" });
  for (const [a, b] of [[-19, -13], [13.8, 19.8]]) p.block(box(a, b, -37.6, -19.6), 0, 71, STONE, LEAD, { roof: "gable", roofHeight: 2.4 });
  p.block(box(-13.6, 14.4, -27, -18.4), 0, 74.3, STONE, SLATE, { roof: "gable", roofHeight: 3.1 });
  p.block(box(-10, 10.6, -18.4, 4.6), 0, 65.8, STONE, LEAD); p.block(box(-14.4, 15, 4.6, 12.4), 0, 62.6, STONE, LEAD, { windows });
  // The wings, under flat roofs halfway up the real slopes.
  p.block([[-13.4, -18.4], [-15.4, 6], [-19.4, 20.5], [-7.4, 45.6], [-19.4, 55.8], [-36.6, 20.8], [-20.4, -18.4]], 0, 72.5, STONE, SLATE, { windows }); p.block([[21.2, -18.4], [40.2, 27.8], [22.6, 30.4], [14.6, 5], [14.2, -18.4]], 0, 72.5, STONE, SLATE, { windows });
  for (const u of [-16.2, 17.2]) for (const [r, base, top, o] of [[3.7, 0, 80.4], [2.7, 80.4, 89.1], [1.75, 89.1, 94.2], [1.55, 94.2, 102.4, { roof: "pointed", roofHeight: 8.2 }]]) p.block(square(u, -22.6, r), base, top, STONE, STONE, o);
  return p.sections;
}

/** A long front with a porch, two floors set back above it, and a stepped tower. */
function parkinson() {
  const p = plan([53.80766, -1.552809], -2, 79.07), STONE = "#d6d1c4", LEAD = "#8b8f91", windows = "separate";
  p.block(box(3, 20.4, -14, 66), 0, 96.8, STONE, LEAD, { windows }); p.block(box(20.4, 22.6, 12.6, 39), 0, 93.3, STONE, LEAD);
  p.slope(box(22.6, 29.6, 15.9, 35.7), 0, 79.6, 83.2, [1, 0], STONE, STONE);
  p.block(box(-6.5, 11, -6.8, 59.5), 0, 101.2, STONE, LEAD, { windows }); p.block(box(-3.8, 7.6, -11.5, 64), 0, 105.8, STONE, LEAD);
  for (const [v0, v1, top] of [[-14, 1, 101], [18.5, 35, 96.8], [47, 58, 101], [58, 66, 97]]) p.block(box(-8, 3, v0, v1), 0, top, STONE, LEAD, { windows });
  p.block(box(-7.6, 3, -4, 47), 0, 91, STONE, LEAD, { windows });
  for (const [r, base, top, o] of [[5.5, 105.8, 114.3], [4.95, 114.3, 120.4], [4.6, 120.4, 127.6], [3.8, 127.6, 133.2], [3.2, 133.2, 136.1, { roof: "pointed", roofHeight: 2.8 }]]) p.block(square(2.2, 26.4, r), base, top, STONE, STONE, o);
  return p.sections;
}

const folder = join(process.argv[2], "buildings"), WHY = "Kept to plain sections because its design may still be protected";
mkdirSync(folder, { recursive: true });
function save(id, name, sections, notes, height, sources = []) {
  const top = max(...sections.map((s) => s.top)), facts = { height: { value: height?.[0] ?? top, source: height?.[1] ?? SCAN, checked: CHECKED } };
  writeFileSync(join(folder, `${id}.json`), `${JSON.stringify({ id, name, by: "jasoncartwright", facts, shapeSources: [SCAN, `https://www.openstreetmap.org/way/${id.slice(1)}`, ...sources], notes: `${notes} Made by site/scripts/art/leeds-plain.mjs.`, sections }, null, 1)}\n`);
  console.log(id, name, sections.length, "sections, up to", top, "m");
}
for (const [id, { name, sections }] of Object.entries(ellandRoad())) save(id, name, sections, `One part of Elland Road. ${WHY}. Footprint from OpenStreetMap, heights and roof lines measured from the laser scan of December 2019. Colors are estimated.`);
save("w27478966", "Leeds Railway Station", station(), `The roof over the platforms. ${WHY}. Outline from OpenStreetMap, height from the laser scan of December 2019. The real roof has bays that rise from 18 to 23 m above the street, and this flat one is halfway. Colors are estimated.`);
save("w61979197", "Leeds Civic Hall", civicHall(), `${WHY}: its architect, Vincent Harris, died in 1971. Outline and heights are from the laser scans of 2005 and 2019. The height is 170 feet, as the souvenir of its opening in 1933 says. Colors and windows are estimated.`, [51.8, "https://secretlibraryleeds.net/2018/08/31/a-new-civic-hall-for-leeds/"]);
save("w84749524", "Parkinson Building", parkinson(), `${WHY}: its architect, Thomas Arthur Lodge, died in 1967. Outline and heights are from the laser scan of December 2019. Colors and windows are estimated.`);
