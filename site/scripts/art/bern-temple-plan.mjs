// Where the Bern temple stands and how it is turned. The building and its grounds both read this, so they always meet.
// Measured in swissSURFACE3D Raster and swissALTI3D (Bundesamt für Landestopografie swisstopo).
import { floorOf } from "./wasatch-grounds.mjs";

/** The middle of the building. */
export const SPOT = [47.002144, 7.458249];
const TURN = (3.9 * Math.PI) / 180, C = Math.cos(TURN), S = Math.sin(TURN);
/** From the building's own axes, u across to the east and v along to the north, to meters east and north. */
export const L = (u, v) => [u * C + v * S, -u * S + v * C];
/** And back. */
export const back = (x, y) => [x * C - y * S, x * S + y * C];
/** Its turn for the tools that count counterclockwise. */
export const DEG = -3.9;
/** The floor before the doors, in meters over the paving in front of the steps, and the steps that lead down from that paving. */
export const FLOOR = 0.65, DROP = 0.62;
export const PLACE = process.env.BERN_PLACE ?? "ch/bern";
/** The height of the paving in front of the doors over the map's land at SPOT. */
export const paving = () => floorOf(PLACE, SPOT, [L(-8, -34), L(-4, -33), L(0, -32), L(4, -33), L(8, -34)]) + 0.27;
