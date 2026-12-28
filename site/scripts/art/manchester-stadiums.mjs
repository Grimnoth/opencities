// Manchester's two football grounds, Old Trafford and the Etihad Stadium, as plain sections for the files of their stands in `buildings/`.
// The designs of both may still be protected, and the law's exception for buildings doesn't mention 3D models. So each stand is only a sloping block of seats, a wall and a roof, without trusses, cables, facades, names or crests.
// Heights and the lines of the roofs are measured from the Environment Agency's laser scan (LIDAR Composite 2022, first return, 1 m), and footprints are OpenStreetMap's. The scan is older than the Etihad's larger north stand of 2026, so its height is estimated from the south stand opposite.
// Run with: node site/scripts/art/manchester-stadiums.mjs places/gb/manchester
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { along, mix } from "./tools.mjs";

const { PI, cos, sin, hypot, abs, atan2, max, min, round } = Math, rad = (d) => (d * PI) / 180, tidy = (v, n = 10) => round(v * n) / n;
const ROOF = "#c4c7c8", WALL = "#8c9296", CONCRETE = "#a7a59f", STEEL = "#8b9196";
/** How high the Etihad's masts reach, measured in an openly licensed aerial photo of July 2023. */
const MAST = 63, PHOTO = "https://commons.wikimedia.org/wiki/File:City_of_Manchester_Stadium_2023_cropped.jpg";

/** The sections of one ground, by the map id of each stand. Spots are [along, across] in meters from `middle`, `turn` is how many degrees "along" points north of east, and heights are above the street. */
function ground(middle, turn, seats) {
  const stands = {}, c = cos(rad(turn)), s = sin(rad(turn)), kx = 111320 * cos(rad(middle[0]));
  const place = ([u, v]) => [middle[0] + (u * s + v * c) / 111320, middle[1] + (u * c - v * s) / kx].map((n) => tidy(n, 1e7));
  const block = (id, plan, base, top, o = {}) => (stands[id] ??= []).push({ outline: plan.map(place), ...(base > 0 && { base: tidy(base) }), top: tidy(top), windows: "none", wall: WALL, roofColor: ROOF, ...o });
  /** A block whose top falls toward `[u, v]`, from `high` to `low`. */
  const slope = (id, plan, base, low, high, [u, v], o) => block(id, plan, base, high, { ...(high - low >= 0.2 && { roof: "slope", roofHeight: tidy(high - low), slopeToward: round(90 - turn - (atan2(v, u) * 180) / PI + 720) % 360 }), ...o });
  /** One piece of a stand between a front line and a back line, each [left, right]: seats, the wall behind them and the roof over them. `lip` is where the roof begins, and `near` and `far` are its heights there and at the back. `under` is the lowest the roofs beside it get, so no gap opens where two roofs of different heights meet. */
  const stand = (id, { front, lip, back, near, far, under = min(near, far) }) => {
    const mid = ([a, b]) => a.map((v, i) => (v + b[i]) / 2), f = mid(front), b = mid(back), look = [f[0] - b[0], f[1] - b[1]], wall = back.map((q, i) => q.map((v, k) => mix(v, front[i][k], 2 / hypot(...look))));
    const quad = (p, q) => [p[0], p[1], q[1], q[0]].filter((a, i, all) => !all.slice(0, i).some((o) => hypot(o[0] - a[0], o[1] - a[1]) < 0.01));
    slope(id, quad(front, wall), 0, 1, under - 5, look, { wall: CONCRETE, roofColor: seats });
    block(id, quad(wall, back), 0, min(near, far) - 1);
    slope(id, quad(lip, back), under - 1, min(near, far), max(near, far), far >= near ? look : look.map((v) => -v));
  };
  return { stands, block, slope, stand };
}

export function oldTrafford() {
  const NORTH = "w351220227", WEST = "w351220229", EAST = "w351220231", SOUTH = "w351220232";
  const { stands, block, slope, stand } = ground([53.46307, -2.291349], 19.38, "#a5544f");
  stand(NORTH, { front: [[-57, 41], [57, 41]], lip: [[-60, 42.5], [60, 42.5]], back: [[-60, 99], [60, 99]], near: 23.4, far: 37.4 });
  for (const [k, id, back, far] of [[-1, WEST, 119, 34], [1, EAST, 117, 33]]) {
    stand(id, { front: [[k * 57, -41], [k * 57, 41]], lip: [[k * 57, -42.5], [k * 57, 44]], back: [[k * back, -42.5], [k * back, 44]], near: 23.8, far });
    // The wall that closes its south end, above the low stand.
    slope(id, [[k * 57, -43.3], [k * back, -43.3], [k * back, -42.5], [k * 57, -42.5]], 0, 22.8, far - 1, [-k, 0]);
    // The corner toward the north: four wedges around the corner of the pitch.
    const tip = [k * 60, 44], rim = [[k * back, 44, 35], [k * 114.5, 62, 35.6], [k * 101, 82, 37], [k * 81, 96.5, 37.8], [k * 60, 99, 37.4]];
    for (let i = 0; i < 4; i++) stand(NORTH, { front: [tip, tip], lip: [tip, tip], back: [rim[i], rim[i + 1]].map(([u, v]) => [u, v]), near: 24, far: (rim[i][2] + rim[i + 1][2]) / 2 });
    // Two stair towers stand behind it. They are the highest part.
    for (const [x, y] of k < 0 ? [[-93, 87.5], [-104.5, 75.5]] : [[94.5, 87], [106.5, 75.5]]) block(NORTH, [[0, -5.4], [5.4, 0], [0, 5.4], [-5.4, 0]].map(([u, v]) => [x + u, y + v]), 0, 47);
  }
  // The lower front of the east stand.
  block(EAST, [[117, -34], [123, -34], [123, -23], [125, -11], [126, 1], [125, 13], [123, 25], [123, 35], [117, 35]], 0, 23.4, { windows: "glass" });
  // One low stand beside the railway, with a nearly flat roof and cut corners.
  stand(SOUTH, { front: [[-57, -41], [57, -41]], lip: [[-57, -42.5], [57, -42.5]], back: [[-57, -90], [57, -90]], near: 16.2, far: 14 });
  for (const k of [-1, 1]) {
    const tip = [k * 57, -42.5], rim = [[k * 98, -43.5], [k * 96, -54], [k * 84, -68], [k * 70, -77], [k * 57, -80]];
    for (let i = 0; i < 4; i++) stand(SOUTH, { front: [tip, tip], lip: [tip, tip], back: [rim[i], rim[i + 1]], near: 16.2, far: 14 });
    // The middle reaches further back than the corners, so its ends get a wall.
    block(SOUTH, [[k * 56.5, -90], [k * 57.2, -90], [k * 57.2, -78], [k * 56.5, -78]], 0, 13);
  }
  return stands;
}

/** The Etihad's roof, read from the scan as [direction, value]: how far its inner and outer edges are from the middle, and how high. Directions are degrees from east, turning toward north. From 68 to 130 the south stand's values stand in for the newer north stand. */
const IN = [[0, 49.8], [18, 50], [30, 52.4], [42, 58], [54, 67], [64, 79.5], [70.5, 84], [78, 81], [90, 79], [102, 78.5], [114, 79.5], [122, 82], [127.5, 82.5], [132, 72.5], [138, 65], [144, 58.8], [150, 53.4], [162, 47], [174, 43.6], [186, 42], [198, 42.6], [210, 45], [222, 49], [234, 56], [239.5, 59.5], [246, 57], [258, 54], [270, 52], [288, 52.4], [300, 54.4], [312, 59], [325, 61.5], [336, 57], [348, 52], [360, 49.8]];
const IN_Z = [[0, 32], [24, 32.7], [42, 31.6], [54, 30.2], [64, 28.4], [70.5, 27.4], [78, 31], [90, 32.2], [104, 32.4], [116, 31.4], [122, 30.2], [127.5, 26.8], [138, 29.6], [150, 32], [168, 32.8], [192, 32.6], [210, 31.5], [228, 29.4], [239.5, 27.2], [246, 29.8], [258, 31.4], [276, 32.6], [294, 32.6], [312, 31], [319, 29.8], [325, 27.2], [336, 29.2], [348, 31.1], [360, 32]];
const OUT = [[0, 99], [24, 102.6], [42, 108.4], [54, 111], [64, 116.5], [70.5, 119], [73, 132], [92, 132], [112, 132], [124, 130.5], [128, 119], [132, 111], [150, 106], [168, 98.4], [186, 94], [204, 90], [222, 92.4], [234, 93], [239.5, 98], [246, 102.6], [258, 107], [270, 110], [294, 110.4], [306, 110], [318, 107], [325, 100.4], [336, 98], [360, 99]];
const OUT_Z = [[0, 30.4], [18, 31.7], [36, 29.8], [54, 25], [64, 22], [70.5, 21], [76, 32], [92, 37.4], [104, 38], [116, 36], [124, 31], [128, 20.6], [138, 23], [150, 27.2], [168, 30.8], [186, 31.7], [204, 30], [222, 25.8], [234, 22.8], [239.5, 21.8], [246, 28.6], [258, 34.4], [270, 37.2], [282, 38], [294, 37], [306, 34.4], [318, 28.4], [325, 23], [336, 24.6], [348, 28], [360, 30.4]];

export function etihad() {
  const NORTH = "w193811665", WEST = "w193811666", SOUTH = "w193811663", EAST = "w193811664";
  const { stands, block, stand } = ground([53.4831 - 6 / 111320, -2.2004], 0, "#8fb0c4");
  const of = (list) => (d) => along(list, ((d % 360) + 360) % 360), [rIn, zIn, rOut, zOut] = [IN, IN_Z, OUT, OUT_Z].map(of), at = (r, d) => [r * cos(rad(d)), r * sin(rad(d))];
  /** How far the front row is: a rounded box around the pitch, whose long side points 100.9 degrees from east. */
  const front = (d) => { const u = at(1, d), t = rad(100.9); let r = 30; for (; r < 110; r += 0.5) { const x = r * u[0] + 0.5, y = r * u[1] - 14.7, a = max(abs(x * cos(t) + y * sin(t)) - 49, 0), b = max(abs(y * cos(t) - x * sin(t)) - 31.5, 0); if (hypot(a, b) > 9) break; } return r; };
  for (const [id, from, to, n] of [[NORTH, 70.5, 127.5, 9], [WEST, 127.5, 239.5, 16], [SOUTH, 239.5, 325, 13], [EAST, 325, 430.5, 15]]) for (let i = 0; i < n; i++) {
    const ends = [i, i + 1].map((k) => mix(from, to, k / n)), d = (ends[0] + ends[1]) / 2, step = (to - from) / n, line = (r) => ends.map((e) => at(r(e), e)), under = min(...[d - step, d, d + step].flatMap((e) => [zIn(e), zOut(e)]));
    stand(id, { front: line(front), lip: line((e) => max(rIn(e), front(e))), back: line(rOut), near: zIn(d), far: zOut(d), under });
  }
  // The eight round towers with ramps, and a mast on each. The masts lean outward in truth, and are drawn upright.
  for (const [id, x, y] of [[EAST, 102.5, -36.5], [EAST, 109, 6], [EAST, 100.5, 54.5], [EAST, 78.5, 92.5], [WEST, -76.5, -67.5], [WEST, -99, -30.5], [WEST, -107.5, 18.5], [WEST, -100, 61.5]]) {
    const round12 = (r) => Array.from({ length: 12 }, (_, i) => { const [u, v] = at(r, i * 30); return [x + u, y + v]; });
    block(id, round12(9.6), 0, 15, { wall: CONCRETE });
    block(id, round12(0.7), 15, MAST, { wall: STEEL, roofColor: STEEL });
  }
  return stands;
}

const NAMES = { w351220227: "Sir Alex Ferguson Stand", w351220229: "West Stand", w351220231: "East Stand", w351220232: "Sir Bobby Charlton Stand", w193811665: "Pep Guardiola Stand", w193811666: "Colin Bell Stand", w193811663: "South Stand", w193811664: "East Stand" };
if (process.argv[1]?.endsWith("manchester-stadiums.mjs")) {
  const folder = join(process.argv[2], "buildings");
  mkdirSync(folder, { recursive: true });
  for (const [made, where] of [[oldTrafford(), "Old Trafford"], [etihad(), "the Etihad Stadium"]]) for (const [id, sections] of Object.entries(made)) {
    const masts = sections.some((s) => s.top === MAST), more = `${id === "w193811665" ? " It grew in 2026, after the scan, so its height is estimated from the south stand." : ""}${masts ? " The masts were measured in the photo. They lean outward in truth, and are drawn upright." : ""}`;
    const notes = `One stand of ${where}, kept to plain sections because its design may be protected. Footprint from OpenStreetMap, heights and roof lines measured from the Environment Agency's 1 m laser scan. Seats and colors are estimated. Made by site/scripts/art/manchester-stadiums.mjs.${more}`;
    const shapeSources = ["https://environment.data.gov.uk/survey", `https://www.openstreetmap.org/way/${id.slice(1)}`, ...(masts ? [PHOTO] : [])];
    // The Etihad's heights are partly estimated, so only Old Trafford's are given as facts.
    const top = max(...sections.map((s) => s.top)), facts = where === "Old Trafford" ? { height: { value: top, source: shapeSources[0], checked: "2026-12-27" } } : {};
    writeFileSync(join(folder, `${id}.json`), `${JSON.stringify({ id, name: NAMES[id], by: "jasoncartwright", facts, shapeSources, notes, sections }, null, 1)}\n`);
    console.log(id, NAMES[id], sections.length, "sections, up to", top, "m");
  }
}
