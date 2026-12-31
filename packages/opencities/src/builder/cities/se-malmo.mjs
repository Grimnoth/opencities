import { inside, METERS } from "../geo.mjs";
import { SWEDEN, swedenGround } from "../sweden.mjs";

/** The city from before about 1945, as [longitude, latitude]: the old town and the districts around it, from Slottsstaden to Kirseberg and Sofielund. */
const OLD = [[12.958, 55.6015], [12.975, 55.6038], [12.9905, 55.6052], [13.0, 55.6095], [13.018, 55.6085], [13.035, 55.6125], [13.052, 55.6132], [13.056, 55.604], [13.036, 55.5975], [13.033, 55.587], [13.01, 55.5845], [12.985, 55.588], [12.96, 55.593]];
/** Clay tiles from new to old, with some slate and dark sheet metal between them. */
const CLAY = ["#a85841", "#9a4f3b", "#b4654b", "#a3563f", "#8f4b39", "#ae5f47"], DARK = ["#55575a", "#626466", "#4c4f52"];
/** Red and yellow brick, and plaster from ochre to pale gray. */
const WALL = ["#a5614a", "#b0705a", "#c9ab78", "#d3b98a", "#dccaa6", "#e2d8c4", "#d8c7ad", "#cfcac0", "#c8a58c", "#e6e0d2"];
const ORDINARY = /^(apartments|residential|yes|house|detached|terrace|semidetached_house|dormitory|hotel|school|public|civic|retail|commercial|office)$/;

const roll = (id, salt) => Math.abs(Math.sin((id % 100000) * 12.9898 + salt * 78.233) * 43758.5453) % 1, pick = (list, id, salt) => list[Math.floor(roll(id, salt) * list.length)];
/** An outline's size in square meters. */
const size = (line) => Math.abs(line.reduce((n, [x, y], i) => { const [a, b] = line[(i + 1) % line.length]; return n + (x - line[0][0]) * (b - line[0][1]) - (a - line[0][0]) * (y - line[0][1]); }, 0)) * METERS ** 2 * Math.cos((line[0][1] * Math.PI) / 180) / 2;

/** A typical roof and wall for an ordinary house in the older city, or null. The map records few of them, so they are picked by the building's number. A color or a shape on the map stays. */
export function malmoRoofs(tags, line, id = 0) {
  if (line.length < 4 || !ORDINARY.test(tags.building ?? "") || !inside(line[0], OLD)) return null;
  const floors = parseFloat(tags["building:levels"]) || 0, year = parseInt(tags.start_date?.match(/\d{4}/)?.[0] ?? "0", 10);
  if (tags["roof:shape"] === "flat" || floors > 7 || parseFloat(tags.height) > 28 || year >= 1945 || size(line) > 2600) return null;
  const small = floors <= 3 && size(line) < 260, whole = !tags["roof:shape"] && !tags["roof:material"] && !tags["roof:colour"];
  return { color: pick(small || roll(id, 7) < 0.8 ? CLAY : DARK, id, 5), wall: pick(WALL, id, 3), whole, low: small ? 4.5 : 7, ...(small ? { shape: 3, rise: 3 } : { rise: 4 }) };
}

// Malmö. The city lies low along the Öresund, and only the old moraine at Kirseberg and the southeast rise above it. The laser scan covers all of Sweden.
export default {
  box: [55.54, 12.88, 55.68, 13.12], ground: swedenGround, groundSource: SWEDEN, clay: malmoRoofs,
  // The old town's squares and walking streets are laid with setts and slabs, which the map says street by street.
  paved: true,
};
