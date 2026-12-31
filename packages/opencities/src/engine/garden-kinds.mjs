/** Tall grass, from "tallGrass" in `place.json`: a `meadow` is hay before it is cut, a `prairie` stands in clumps, and `wild` grass covers hills with dry summers. */
export const TALL = ["meadow", "prairie", "wild"];
/** The color of tall grass on the map, from above and from far away. */
export const MEADOW = "#87854f";
/** How golden wild grass is, from 0 to 1, by the rain of an average year in millimeters. */
export const golden = (rain = 600) => { const t = Math.min(1, Math.max(0, (rain - 400) / 800)); return 1 - t * t * (3 - 2 * t); };
/** The color of wild grass on the map, from above and from far away. The stems up close in `explore/meadow.ts` go from the same green to the same gold. @param {number} [rain] */
export function wildColor(rain) {
  const g = golden(rain), green = [0.38, 0.46, 0.2], gold = [0.66, 0.55, 0.32];
  return `#${green.map((v, i) => Math.round((v + (gold[i] - v) * g) * 0.9 * 255).toString(16).padStart(2, "0")).join("")}`;
}
/** What stands in `gardens.json`. A `hedge` follows its line, and a `block` fills the outline it is given. */
export const KINDS = ["hedge", "block", "bed", "shrub", ...TALL];
/** Meters, for a hedge whose height or width isn't on the map. */
export const USUAL = { high: 1, wide: 0.8 };
export const LIMITS = { high: [0.2, 6], wide: [0.3, 5] };
/** Lines are kept in whole millionths of a degree, about 11 cm. Each corner is written as the step from the one before it. */
const GRAIN = 1e6;
/** @param {[lat: number, lon: number][]} line @returns {number[]} */
export function pack(line) {
  const out = [];
  let a = 0, b = 0;
  for (const [lat, lon] of line) { const p = Math.round(lat * GRAIN), q = Math.round(lon * GRAIN); out.push(p - a, q - b); a = p; b = q; }
  return out;
}
/** @param {number[]} steps @returns {[lat: number, lon: number][]} */
export function unpack(steps) {
  /** @type {[number, number][]} */
  const out = [];
  let a = 0, b = 0;
  for (let i = 0; i < steps.length; i += 2) { a += steps[i]; b += steps[i + 1]; out.push([a / GRAIN, b / GRAIN]); }
  return out;
}
/** Whether grass there dries out every summer, from the average rain of each month in millimeters. This is Köppen's rule for a Mediterranean climate: the driest summer month has less than 40 mm, and less than a third of the wettest winter month. South of the equator, summer is from October to March. @param {number[]} rain @param {number} lat */
export function drySummer(rain, lat) {
  const warm = rain.slice(3, 9), cold = [...rain.slice(9), ...rain.slice(0, 3)], [summer, winter] = lat < 0 ? [cold, warm] : [warm, cold];
  return Math.min(...summer) < 40 && Math.min(...summer) < Math.max(...winter) / 3;
}
