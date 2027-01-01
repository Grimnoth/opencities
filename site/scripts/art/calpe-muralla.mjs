// Draws La Muralla Roja in Calpe as simple blocks: node --experimental-strip-types site/scripts/art/calpe-muralla.mjs
// It stays a simple shape, as BUILDING.md asks for a recent building in Spain, so its stairs, terrace walls and real windows are left out.
// The wings, courtyards and the pool lie where Spain's official aerial photo (PNOA, June 2024) shows them. Heights come from the length of the shadows on that photo and the floors on OpenStreetMap.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { footing, groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const folder = join(import.meta.dirname, "../../../places/es/calpe"), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
const { center } = read("place.json"), ground = groundOf(read("scene.json").hills);
// The building's own axes: `u` runs along its wings to the southeast and `v` to the northeast, in meters from AT.
const AT = [38.6392662, 0.0406818], TURN = (-22.7 * Math.PI) / 180, [c, s] = [Math.cos(TURN), Math.sin(TURN)], KY = 111320, KX = KY * Math.cos((AT[0] * Math.PI) / 180);
const { max } = Math, round = (n, k = 1e7) => Math.round(n * k) / k, globe = ([u, v]) => [round(AT[0] + (u * s + v * c) / KY), round(AT[1] + (u * c - v * s) / KX)];

const RED = "#bd5748", DEEP = "#a4463a", WARM = "#c96856", ROSE = "#d98d86", PALE = "#e2b7b1", FLOOR = "#cbc3b8", TILE = "#8f3d37";
const SKY = "#86b4dc", BLUE = "#5a7fc0", INDIGO = "#4a55a0", VIOLET = "#8583c4", MIST = "#c3cfdd", WATER = "#2f6f94", GLASS = "#3d4a55";

/** Every height below is in meters above the sea, because the wings share courtyards but stand on a steep slope. */
let out;
const box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const put = (ring, base, top, wall, windows = "none", roofColor = wall) => out.push({ ring, base, top, wall, windows, roofColor });
/** The same outline, `d` further in. All corners are square. */
const inset = (ring, d) => ring.map((p, i) => { const a = ring.at(i - 1), b = ring[(i + 1) % ring.length], dir = (f, t) => [Math.sign(t[0] - f[0]), Math.sign(t[1] - f[1])], [x, y] = [dir(a, p), dir(p, b)]; return [p[0] - (x[1] + y[1]) * d, p[1] + (x[0] + y[0]) * d]; });
/** A wall around a roof, as one outline with a hair's breadth open at its first corner. */
function parapet(ring, base, top, wall, thick = 0.35) {
  const inner = inset(ring, thick), [p, q] = ring, e = [Math.sign(q[0] - p[0]) * 0.03, Math.sign(q[1] - p[1]) * 0.03];
  put([[p[0] + e[0], p[1] + e[1]], ...ring.slice(1), p, inner[0], ...inner.slice(1).reverse(), [inner[0][0] + e[0], inner[0][1] + e[1]]], base, top, wall);
}
/** A wing from the ground to its roof terrace. */
const wing = (ring, top, wall, { windows = "separate", floor = FLOOR } = {}) => put(ring, null, top + 1.1, wall, windows, floor);
/** A stair or water tower that rises above the roofs. */
const tower = (u, v, w, d, base, top, wall) => put(box(u - w / 2, v - d / 2, u + w / 2, v + d / 2), base, top, wall, "none", wall);
/** Another color on one side of a wing, where it faces a courtyard. */
const paint = (u0, v0, u1, v1, base, top, wall, windows = "separate") => put(box(u0, v0, u1, v1), base, top, wall, windows);

/** The northwest wings, the pool, the tall spine beside it and the southeast wings. */
function main() {
  // Northwest, around the first courtyard.
  wing([[-32, 13], [-27.2, 13], [-27.2, 8.4], [-23.6, 8.4], [-23.6, 20.4], [-32, 20.4]], 45.6, RED);
  tower(-30.2, 19, 3, 2.4, 45.6, 48.4, DEEP);
  wing([[-23.4, 16.4], [-19, 16.4], [-19, 20.4], [-11.2, 20.4], [-11.2, 25], [-23.4, 25]], 46.8, WARM);
  tower(-13, 23.4, 3, 2.8, 46.8, 49.4, RED);
  tower(-22, 23.6, 2.4, 2.4, 46.8, 49, DEEP);
  wing(box(-19.4, 25.2, -14.8, 30.8), 43.6, RED);
  wing(box(-14.6, 25.2, -11, 27.4), 39.5, DEEP);
  put(box(-23.4, 13.4, -19, 16.2), null, 42.4, ROSE);
  wing(box(-18.8, 13.2, -15.8, 16.4), 42.4, ROSE);
  put(box(-11, 20.2, -7, 23), null, 38.4, RED, "separate");
  wing(box(-10.6, 17, -7.2, 20), 43, RED);
  // The high wall toward the garden, and the courtyard behind it.
  put(box(-23.4, 4.4, -22.2, 13.2), null, 41.2, RED, "none", PALE);
  put(box(-22.2, 4.6, -14.6, 9.6), null, 33, TILE);
  put(box(-19.8, 11.4, -7, 20.2), null, 33.2, TILE);
  put(box(-22.2, 11.4, -19.8, 13.2), null, 33.2, TILE);
  put(box(-14.6, 8.6, -7, 11.4), null, 33.2, TILE);
  paint(-7.2, 11.2, -7, 17, 33.2, 45.8, ROSE);
  paint(-19, 20.2, -11.2, 20.4, 33.2, 46.7, PALE);

  // The pool: a cross of water on top of the building.
  const cross = [[-21.8, 0.2], [-14.2, 0.2], [-14.2, -4.4], [-10.4, -4.4], [-10.4, 0.2], [-6.9, 0.2], [-6.9, 4.4], [-10.4, 4.4], [-10.4, 8.4], [-14.2, 8.4], [-14.2, 4.4], [-21.8, 4.4]];
  put(cross, null, 42.1, RED, "separate", WATER);
  parapet(cross, 42.1, 42.75, MIST, 0.45);
  for (const [v0, v1] of [[4.4, 8.4], [-4.4, 0.2]]) wing(box(-10.4, v0, -6.4, v1), 43, VIOLET, { floor: MIST });
  // The blue court between the pool and the spine.
  put(box(-6.4, -4.4, -4.9, 8.4), null, 38, INDIGO);
  put(box(-4.9, -4.8, -3, 11), null, 31.4, INDIGO);
  // The court on the other side of the pool.
  put(box(-22.6, -4.4, -21.8, 0.2), null, 41.2, RED, "none", PALE);
  put(box(-21.8, -4.4, -14.2, 0.2), null, 31.6, TILE);

  // The spine, one narrow wing after another, blue where it faces the pool.
  wing(box(-7, 11.2, -3.2, 18.6), 45.8, WARM);
  wing(box(-3, 8.4, 1, 14.6), 45, RED);
  wing(box(-3, 3.8, 0.8, 8.2), 46.6, BLUE, { floor: MIST });
  wing(box(-3, -4.8, 1.2, -0.2), 46.6, VIOLET, { floor: MIST });
  put(box(-3, -0.2, 1.4, 3.8), null, 36, INDIGO, "none", BLUE);
  put(box(-3, -0.2, -2.6, 3.8), 36, 45.2, SKY);
  wing([[1.4, -1.2], [7, -1.2], [7, 3.8], [1.4, 3.8]], 46.6, VIOLET, { floor: MIST });
  tower(5.4, 2.2, 2.8, 2.8, 46.6, 49.4, INDIGO);
  tower(-1.4, 6.6, 2.2, 2.2, 46.6, 49, BLUE);
  put(box(0.8, 3.8, 3.2, 8.2), null, 36, INDIGO);
  wing(box(3.4, 4, 6.6, 8.2), 42.4, ROSE);
  wing([[1.4, 10.2], [9, 10.2], [9, 13.6], [6.6, 13.6], [6.6, 17.6], [1.4, 17.6]], 43.2, WARM);
  tower(2.8, 16.2, 2.4, 2.4, 43.2, 46, DEEP);
  wing(box(-1.6, 14.8, 1.2, 19), 40, DEEP);
  wing(box(-6.8, 18.8, 5, 21.4), 39.6, ROSE);

  // The southwest courtyard, and what stands around it.
  wing(box(-10.4, -8.8, -7, -5), 43, RED);
  wing(box(-4.8, -8.6, -2.6, -5), 44.6, RED);
  put(box(-20, -16.4, -2.6, -4.6), null, 30.8, INDIGO, "none", INDIGO);
  put(box(-4.4, -10.6, -2.6, -8.8), 31, 36.4, BLUE);
  wing([[-2.4, -17.6], [1.2, -17.6], [1.2, -5], [-2.4, -5]], 45, WARM);
  paint(-2.6, -17.6, -2.4, -8.6, 30.8, 46, VIOLET);
  tower(-0.6, -15.8, 2.6, 2.6, 45, 48, RED);
  wing(box(1.4, -8.6, 7.4, -4.2), 42.8, ROSE);
  wing(box(1.4, -12.8, 6, -8.8), 40.8, RED);

  // The southern wings around a deep, narrow court.
  put(box(6.6, -13, 14.8, -0.4), null, 27.6, TILE, "none", TILE);
  paint(7.2, -0.6, 14.8, -0.4, 27.6, 36, PALE);
  wing(box(6, -22, 11.8, -14), 41, RED);
  tower(7.6, -15.6, 2.8, 2.8, 41, 44, DEEP);
  wing([[11.4, -13.8], [27, -13.8], [27, -10.2], [20.6, -10.2], [20.6, -4], [15, -4], [15, -10.2], [11.4, -10.2]], 40.6, WARM);
  tower(17, -11.8, 3, 2.8, 40.6, 43.6, RED);
  tower(25.4, -12, 2.4, 2.4, 40.6, 43, DEEP);
  wing(box(20.8, -10, 23.4, -5.8), 37.4, RED);
  wing(box(23.4, -18, 27.4, -14), 38, RED);
  put(box(27.4, -17.8, 31.6, -13.8), null, 30, RED);
  wing([[11.8, -26], [23.4, -26], [23.4, -22.2], [27.2, -22.2], [27.2, -18.4], [19.8, -18.4], [19.8, -21.6], [11.8, -21.6]], 38.4, RED);
  tower(21.4, -20.2, 2.8, 2.8, 38.4, 41.4, WARM);
  tower(13.4, -24, 2.6, 2.6, 38.4, 41, DEEP);
  wing(box(15.8, -30.4, 20, -26.2), 34.4, WARM);
  put(box(12, -21.4, 23.2, -14), null, 25.2, ROSE, "none", ROSE);
}

/** The northeast wings, down toward the car park. */
function northeast() {
  wing([[2.2, 22.2], [10, 22.2], [10, 18.4], [14.4, 18.4], [14.4, 25.2], [6, 25.2], [6, 26.8], [2.2, 26.8]], 43, RED);
  tower(4, 25, 2.6, 2.6, 43, 45.8, DEEP);
  wing(box(10, 25.4, 14.4, 31.4), 41.6, WARM);
  wing(box(6.2, 25.4, 9.8, 31.4), 35.6, DEEP);
  wing([[14.6, 10.4], [19, 10.4], [19, 15], [23, 15], [23, 19.4], [19, 19.4], [19, 23.4], [14.6, 23.4]], 42.4, WARM);
  tower(17.4, 17.2, 3, 3, 42.4, 45.4, RED);
  tower(21.6, 17.8, 2.4, 2.4, 42.4, 44.8, DEEP);
  // Two sunken courts.
  put(box(6.8, 13.8, 14.4, 18.2), null, 28.8, TILE);
  put(box(9.2, 4.8, 14.4, 13.8), null, 28, TILE);
  paint(14.4, 4.8, 14.6, 15, 28, 42, ROSE);
  wing(box(14.8, 0.8, 18.8, 10.2), 37, RED);
  tower(17, 8.6, 2.4, 2.4, 37, 39.8, DEEP);
  wing(box(11, 2, 14.6, 4.8), 36.4, ROSE);
  wing(box(7.2, 2.2, 10.8, 7.8), 39.4, RED);
  put(box(7.2, -0.2, 14.6, 1.8), null, 33, RED, "separate");
}

/** The southwest wings, below the pool. */
function southwest() {
  wing([[-30, -11.8], [-27, -11.8], [-27, -15.8], [-23.8, -15.8], [-23.8, -11.8], [-22.2, -11.8], [-22.2, -7], [-23.6, -7], [-23.6, -4.8], [-27, -4.8], [-27, -7], [-30, -7]], 41.4, RED);
  tower(-25.4, -9.4, 2.8, 2.8, 41.4, 44.4, DEEP);
  wing(box(-22, -7.4, -17.4, -4.6), 39.6, ROSE);
  put(box(-20.4, -11.2, -15.8, -7.6), null, 36.6, RED, "separate");
  wing([[-22, -16], [-17.4, -16], [-17.4, -11.4], [-22, -11.4]], 40.2, WARM);
  wing([[-17.2, -20], [-13, -20], [-13, -12], [-17.2, -12]], 38.4, RED);
  tower(-15.4, -13.6, 2.6, 2.6, 38.4, 41.4, DEEP);
  wing(box(-22, -24.2, -13.4, -20.2), 34.6, WARM);
}

const HOW = "Simple blocks, on purpose, because the architect's rights may still apply. Wings, courtyards and the pool lie where Spain's official aerial photo shows them. Heights are estimated from the shadows on it and the floors on OpenStreetMap, to about 2 m. The colors follow written descriptions: reds outside, pink and blue courtyards. Which wall has which shade, and the roof towers, are estimates. The stairs, terrace walls and real windows are left out.";
for (const [id, map, draw] of [["r15487966", "relation/15487966", main], ["w371512899", "way/371512899", northeast], ["w371512900", "way/371512900", southwest]]) {
  out = [];
  draw();
  // The viewer counts from the average ground under everything that stands on it.
  const feet = out.filter((b) => b.base === null).flatMap((b) => b.ring.map(globe)).map(([lat, lon]) => ({ x: (lon - center[1]) * 111320 * Math.cos((center[0] * Math.PI) / 180), y: (lat - center[0]) * 111320 }));
  const { foot, rise } = footing(ground, feet), zero = foot + rise;
  // Only what reaches the ground may go below that average, so the deepest court is a little less deep.
  const sections = out.map((b) => ({ outline: b.ring.map(globe), ...(b.base !== null && { base: round(max(b.base - zero, 0.1), 100) }), top: round(max(b.top - zero, 0.2), 100), wall: b.wall, windows: b.windows, roof: "flat", roofColor: b.roofColor }));
  const lines = sections.map((x) => `  ${JSON.stringify(x)}`).join(",\n"), head = { id, name: "La Muralla Roja", by: "journeysbyjoke", shapeSources: [`https://www.openstreetmap.org/${map}`, "https://www.ign.es/wms-inspire/pnoa-ma", "https://en.wikipedia.org/wiki/La_Muralla_Roja", "https://www.archdaily.com/332438/ad-classics-la-muralla-roja-ricardo-bofill"], notes: HOW };
  writeFileSync(join(folder, `buildings/${id}.json`), `${JSON.stringify(head, null, 1).slice(0, -2)},\n "sections": [\n${lines}\n ]\n}\n`);
  console.log(`${id}: ${sections.length} sections, ground at ${zero.toFixed(1)} m, ${Math.max(...sections.map((x) => x.top))} m tall`);
}
