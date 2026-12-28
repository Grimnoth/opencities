// Where the Albuquerque New Mexico Temple stands, and the masses both of its scripts share.
// Meters from the temple's spot, x to the east and y to the north. Heights are over the floor at the west doors.
// The outline follows OpenStreetMap, and every height was read in the public 2018 laser scan.
import { rect } from "./temple-kit.mjs";

export const ALBUQUERQUE = ["us/albuquerque", [35.16766, -106.52536]];
/** Spots on the paving west of the doors. Their middle height is the floor. */
export const BEFORE_DOORS = [[-31, -5], [-31, -1.5], [-31, 2]];
/** The middle of the building from north to south. */
export const AXIS = -1.5;
/** The low hall, counterclockwise from its northeast corner. */
export const HALL = [[17, 22], [-9.6, 22], [-9.6, 13.9], [-9.6, -15], [-9.8, -15], [-9.8, -23], [16.5, -23], [16.6, -5.3], [17, 2.8]];
export const HALL_TOP = 11.5;
/** The front steps up in tiers to the middle: [outline, top]. */
export const TIERS = [
  [[[-7, -15], [-7, 13.9], [-15.8, 13.9], [-15.8, -15]], 12.8],
  [[[-2, -10.1], [-2, 9], [-19.5, 9], [-19.5, -10.1]], 14.1],
  [rect(-1.25, AXIS, 36.5, 7.4), 15.9],
  [rect(-17.25, AXIS, 6.5, 7.4), 16.8],
  [rect(-18.75, AXIS, 3.5, 4.1), 17.7],
];
/** The middle of the spire, at the east end. */
export const SPIRE = [19.4, -1.2];
/** The spire's stages above the tower: [width, foot, top]. */
export const STAGES = [[5.3, 17, 18.1], [4, 18.1, 20.7], [1.7, 20.7, 28], [1, 28, 31.4]];
