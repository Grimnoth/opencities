// BY=your-github-username node site/scripts/art/brindisi.mjs FOLDER
// Local plans in metres from the top of the Scalinata and the crypt entrance.
// OpenStreetMap outlines and steps, see places/it/brindisi/SOURCES.md for the dimensions and photographs.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { lift, masonry } from "./masonry.mjs";

const folder = process.argv[2], by = process.env.BY;
if (!folder || !by) throw new Error("Give a folder for the models and set BY to your GitHub username.");
mkdirSync(folder, { recursive: true });
const place = fileURLToPath(new URL("../../../places/it/brindisi", import.meta.url));
const { PI, cos, sin } = Math;
const marble = "flood #ebe4d6", stone = "stone #d7cebe", trim = "stone #eee4cf", iron = "metal #3c3934";
const carparo = "flood #cba875", path = "flood #c9b99d";
const point = (x, y, h) => [x, h, -y];
function solid(k, m, plan, bottom, top) {
  k.s.skin(m, [lift(plan, bottom), lift(plan, top)], { cap: false });
  k.lid(m, plan, top);
}
async function save(k, building, id, name, notes, open = false) {
  const columns = building === "n2714492696", file = join(folder, id + ".glb");
  k.turn(columns ? -38.2 : 24.5);
  writeFileSync(file, k.save());
  const source = "https://www.openstreetmap.org/" + ({ n: "node", w: "way", r: "relation" })[building[0]] + "/" + building.slice(1);
  await addLandmark(place, file, { building, id, name, by, source, license: "ODbL-1.0", credit: "OpenStreetMap contributors",
    at: columns ? [40.64115, 17.946847] : [40.644504, 17.947061], terrainFit: true, open, notes }, console.log);
}

function column(k, x, y, whole) {
  // The eight marble drums span 11.45 m. Only one survives on the second pedestal.
  k.square(stone, x, y, [[1.32, 0], [1.32, 0.3], [1.23, 0.34], [1.23, 0.53], [1.06, 0.70], [1.06, 3.46], [1.22, 3.63], [1.22, 3.86]], 12);
  k.square(trim, x, y, [[1.28, 3.86], [1.28, 4], [1.03, 4.12]], 12);
  k.turned(marble, x, y, [[0.98, 4.12], [1, 4.22], [0.85, 4.29], [0.92, 4.36], [0.87, 4.44]], 28);
  const r = (i) => 0.81 - i * 0.018;
  for (let i = 0; i < (whole ? 8 : 1); i++) {
    const a = 4.44 + i * 11.45 / 8, b = a + 11.45 / 8;
    k.turned(i % 2 ? "flood #e0d9ce" : marble, x, y, [[r(i) - 0.02, a], [r(i), a + 0.025], [r(i + 1), b - 0.025], [r(i + 1) - 0.02, b]], 32);
  }
  if (!whole) return;
  k.turned(marble, x, y, [[0.68, 15.89], [0.79, 16], [0.69, 16.12], [0.78, 16.6], [1.12, 17.48]], 28);
  // Two ranks of stylised acanthus leaves and the four projecting corners of the abacus.
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8, high = i % 2, out = (r, h) => point(x + cos(a) * r, y + sin(a) * r, h);
    k.s.bar(trim, out(0.7, 16.13), out(1.02 + high * 0.18, 16.73 + high * 0.57), 0.17, 0.22);
    k.s.bar(marble, out(1.02 + high * 0.18, 16.73 + high * 0.57), out(1.12 + high * 0.17, 16.6 + high * 0.57), 0.19);
  }
  k.square(trim, x, y, [[0.98, 17.37], [1.22, 17.56], [1.23, 17.74]], 12);
  k.turned(stone, x, y, [[0.84, 17.74], [0.88, 18.03], [0.84, 18.1], [0.9, 18.17], [0.91, 18.61], [0.96, 18.67], [0.96, 18.74]], 28);
}

{
  const k = masonry(), { s } = k;
  // The stair widens from 20.7 m at the top to 23.8 m at the quay. Fit the last
  // treads to the slight crossfall of the terrain, which falls away to the east.
  const length = 22.8, edge = (t) => [-10 - 1.9 * t, 10.7 + 1.2 * t];
  const tread = (i) => -6.68 * i / 52;
  for (let i = 0; i < 52; i++) {
    const t = i / 52, u = (i + 1) / 52, [l, r] = edge(t), [L, R] = edge(u);
    const plan = [[l, length * t], [r, length * t], [R, length * u], [L, length * u]];
    const top = plan.map(([x, y]) => point(x, y, tread(i) - 0.073 * x * t));
    s.skin(i % 2 ? "stone #d4c7b5" : stone, [top.map(([x, h, z]) => [x, h - 2.4, z]), top]);
    s.bar(trim, top[2], top[3], 0.053, 0.035);
  }
  // The waterfront tilts more sharply than the steps. A shallow apron meets the paving.
  const quay = [[-11.9, length], [11.9, length], [11.9, 26.4], [-11.9, 26.4]];
  s.skin(stone, [lift(quay, -10.8), quay.map(([x, y]) => point(x, y, tread(52) - 0.073 * x - (y - length) * 0.65))]);
  solid(k, stone, [[-12.6, -10.8], [-2.7, -18.4], [1.4, -19.6], [5.2, -21.7], [10.7, 0], [-10, 0]], -3.4, 0);
  solid(k, "stone #bcb3a1", [[-8.2, -5.2], [-11, -6.8], [-12.6, -10.8], [-2.7, -18.4], [1.4, -19.6], [5.2, -5.8]], -0.3, 0.14);
  column(k, 0.88, -11.15, true);
  column(k, -7.85, -8.97, false);
  for (const [x, y] of [[7.9, 11.8], [7.7, 17.2], [-7.6, 11], [-7.7, 16]]) {
    const h = tread(Math.floor(y * 52 / length)) - 0.073 * x * y / length;
    k.square(trim, x, y, [[0.7, h - 0.46], [0.7, h + 0.92], [0.79, h + 1.03], [0.79, h + 1.17]]);
    k.turned(iron, x, y, [[0.31, h + 1.17], [0.21, h + 1.52], [0.1, h + 1.68], [0.08, h + 3.1], [0.18, h + 3.24]], 10);
    for (let i = 0; i < 5; i++) {
      const a = i * PI / 2, r = i === 4 ? 0 : 0.52, u = x + r * cos(a), v = y + r * sin(a), z = h + (i === 4 ? 3.84 : 3.4);
      s.bar(iron, point(x, y, h + 2.7), point(u, v, z - 0.18), 0.075);
      k.turned("lamp #fff4d8", u, v, [[0.08, z - 0.23], [0.2, z - 0.13], [0.24, z], [0.2, z + 0.13], [0.09, z + 0.22]], 10);
    }
  }
  k.move(0, 3.78, 0);
  await save(k, "n2714492696", "colonne-romane", "Colonne Romane e Scalinata Virgiliana",
    "Drawn by site/scripts/art/brindisi.mjs. The two plinths, stairs and four lamps follow OpenStreetMap. The port gives the heights of the column's parts, the Touring Club the 52 steps. The capital, lamps, heights of the treads and colours are estimated. See SOURCES.md.", true);
}

const deck = 8.4;
{
  const k = masonry();
  // Plain rudder silhouette, measured from the level of the crypt entrance.
  const profile = [[0, -1.6], [21.7, -1.6], [21.7, deck], [20, 19], [12, 38], [9.3, 49], [9.3, 54], [0, 54]];
  k.slab(carparo, { at: (u, h, d) => point(d + 0.045 * u, u, h) }, profile, -2.86, 2.86);
  await save(k, "w267756655", "monumento-al-marinaio", "Monumento al Marinaio d'Italia",
    "Plain outline drawn by site/scripts/art/brindisi.mjs from the OpenStreetMap footprint and the municipal height of 54 m. The terrace is a separate model. See SOURCES.md.");
}

{
  const k = masonry();
  // Plain retaining walls leave the garden open behind them.
  solid(k, carparo, [[-58.1, 24.5], [-39.5, 5.5], [-16.9, -4.1], [-9.1, -0.5], [-14, 0.6], [-17, -1.3], [-38, 7.7], [-56, 26]], -3, 8);
  solid(k, carparo, [[8.4, -0.4], [16.9, -5], [41.8, 1.2], [59.2, 15], [57, 17], [40.7, 3.6], [17, -2.3], [13.5, 1], [8.6, 2]], -3, 8);
  solid(k, carparo, [[57, 14], [78.1, -0.5], [79, 1.5], [58, 17]], -3, 8);
  // Upper terrace. The openings between its arms and the tower take the twin stairs.
  const westPier = [[-14.5, -0.2], [-9.1, -0.5], [-8.1, 22.1], [-8.3, 39], [-12.5, 39.2]];
  const eastPier = [[8.4, -0.4], [12.5, -1], [14.6, 37.3], [10.6, 37.5], [9, 21.2]];
  for (const plan of [westPier, eastPier]) solid(k, carparo, plan, -2, deck);
  solid(k, path, [[-8.1, 22.1], [9, 21.2], [10.2, 33.2], [-8.7, 34.3]], -1, deck);
  // Represent each mapped stairway by a single inclined surface.
  function flight(plan, start, end) {
    k.s.skin(path, [lift(plan, -1.4), plan.map(([x, y], i) => point(x, y, i < 2 ? start : end))]);
  }
  flight([[-9.1, -0.5], [-2.84, 0], [-1.86, 21.8], [-8.1, 22.1]], 0, deck);
  flight([[2.84, 0], [8.4, -0.4], [9, 21.2], [3.77, 21.5]], 0.26, deck);
  flight([[-8.7, 34.3], [10.2, 33.2], [10.6, 37.5], [-8.3, 39]], deck, 5.42);
  await save(k, "r14680797", "terrazza-del-marinaio", "Terrazza del Monumento al Marinaio",
    "Plain terrace and retaining walls drawn by site/scripts/art/brindisi.mjs from OpenStreetMap. Slopes mark the three stairways. Levels are estimates. See SOURCES.md.", true);
}
