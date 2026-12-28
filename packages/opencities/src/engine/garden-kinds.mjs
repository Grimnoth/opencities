/** What stands in `gardens.json`. A `hedge` follows its line, and a `block` fills the outline it is given. */
export const KINDS = ["hedge", "block", "bed", "shrub"];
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
