// Typical roofs and plaster colors for the houses of Södermalm in Stockholm.
import { inside, METERS } from "./geo.mjs";

/** The island, as [longitude, latitude]. */
const ISLAND = [[18.0285, 59.3215], [18.045, 59.3212], [18.0605, 59.3203], [18.0715, 59.3196], [18.0725, 59.3185], [18.079, 59.3183], [18.092, 59.3172], [18.106, 59.3155], [18.1055, 59.3085], [18.094, 59.3045], [18.078, 59.3035], [18.06, 59.3045], [18.044, 59.3085], [18.03, 59.314]];
/** Quarters built after the war, where flat roofs and low ones are usual: the old railway yard, the harbor in the south, and the south shore. */
const LATER = [
  [[18.0545, 59.3143], [18.0655, 59.3146], [18.0725, 59.3142], [18.0725, 59.3112], [18.0545, 59.3108]],
  [[18.08, 59.3066], [18.092, 59.3078], [18.106, 59.3098], [18.106, 59.3035], [18.078, 59.3025]],
  [[18.05, 59.3085], [18.0725, 59.3072], [18.0725, 59.303], [18.05, 59.303]],
];
/** Painted sheet metal in black and red, a little weathered copper, and clay tiles on low old houses. */
const METAL = ["#3a3c3e", "#424547", "#35373a", "#4a4c4e", "#3f4143", "#47494b", "#8a463b", "#7d9c8d"], TILES = ["#99573f", "#8d5140", "#a26049", "#87503f"];
/** Lime plaster from ochre to cream, pink and light gray, and red brick. Low wooden houses are red, ochre or white. */
const PLASTER = ["#d8b078", "#cfa164", "#e2cd9f", "#dcc79c", "#d9c3a0", "#d6aa8d", "#cc9a7d", "#cfcbc0", "#dcd8cb", "#c3c4b5", "#e0b98a", "#a55f48", "#96563f"], WOOD = ["#8a4638", "#8a4638", "#d2ab6a", "#ddd8cb", "#caa873"];

const pick = (list, id, salt) => list[Math.floor(Math.abs(Math.sin((id % 100000) * 12.9898 + salt * 78.233) * 43758.5453) % 1 * list.length)];
/** Twice the size of an outline in square meters. */
const twice = (line) => Math.abs(line.reduce((n, [x, y], i) => { const [a, b] = line[(i + 1) % line.length]; return n + (x - line[0][0]) * (b - line[0][1]) - (a - line[0][0]) * (y - line[0][1]); }, 0)) * METERS ** 2 * Math.cos((line[0][1] * Math.PI) / 180);

/** A typical roof and wall for an ordinary house on Södermalm, or null. No map records most of them, so they are picked by the building's number. A color or a shape on the map stays. */
export function sodermalmRoofs(tags, line, id = 0) {
  if (line.length < 4 || !tags.building || !inside(line[0], ISLAND)) return null;
  const floors = parseFloat(tags["building:levels"]) || 0, year = parseInt(tags.start_date?.match(/\d{4}/)?.[0] ?? "0", 10);
  if (tags["roof:shape"] === "flat" || floors > 8 || parseFloat(tags.height) > 30 || year >= 1945 || LATER.some((r) => inside(line[0], r))) return null;
  if (!/^(apartments|residential|yes|house|detached|terrace|semidetached_house|dormitory|hotel|school|public|civic|retail|commercial|office)$/.test(tags.building)) return null;
  const small = floors <= 3 && twice(line) < 640, wall = small && floors <= 2 ? pick(WOOD, id, 3) : pick(PLASTER, id, 3), whole = !tags["roof:shape"] && !tags["roof:material"] && !tags["roof:colour"];
  return small ? { color: pick(TILES, id, 5), wall, whole, shape: 3, rise: 2.4, low: 4.5 } : { color: pick(METAL, id, 5), wall, whole, rise: floors >= 5 ? 3.6 : 3, low: 8 };
}
