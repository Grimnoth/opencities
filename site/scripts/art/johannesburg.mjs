// What the Johannesburg South Africa Temple and its grounds share: where it stands, and which way it points.
export const SPOT = [-26.17808, 28.03922];
/** The long axis runs from west-northwest to east-southeast on OpenStreetMap. `u` goes along it toward the east front and `v` to its left, both in meters from the middle of the building. */
const TURN = -21, c = Math.cos((TURN * Math.PI) / 180), s = Math.sin((TURN * Math.PI) / 180), MID = [2.2, -0.85];
export const L = (u, v) => [(u + MID[0]) * c - (v + MID[1]) * s, (u + MID[0]) * s + (v + MID[1]) * c];
/** The other way: a spot in meters east and north, as [u, v]. */
export const UV = (x, y) => [x * c + y * s - MID[0], -x * s + y * c - MID[1]];
export const AXIS = TURN;
/** The terrace that the building stands on, in meters over the map's ground at SPOT. The land falls away to the north and west of it. */
export const LEVEL = 0.9;
/** The land with that terrace: level around the building, then a bank down to the map's own ground. The map's grass lies a little over the bare land, so nothing here goes below that. */
export const terrace = (z, x, y) => { const [u, v] = UV(x, y), d = Math.hypot(Math.max(-28.5 - u, 0, u - 40), Math.max(-21.5 - v, 0, v - 16.5)); return Math.max(z + 0.15, LEVEL - 0.85 * d); };
/** Raises what has been drawn so far, from corner `from` of each material on. */
export function raise(k, by, from = new Map()) { for (const [m, p] of k.s.sets) for (let i = (from.get(m) ?? 0) + 1; i < p.length; i += 3) p[i] += by; }
export const mark = (k) => new Map([...k.s.sets].map(([m, p]) => [m, p.length]));
