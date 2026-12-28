// Where the St. George Utah Temple stands, and the land around it. The temple and its grounds both read this, so they always meet.
import { floorOf } from "./wasatch-grounds.mjs";

export const TEMPLE = ["us/st-george", [37.10053, -113.5781]];
/** The public laser scan counts from the middle height of the block, and the map from the land under the model's own spot. The lawns around the temple lie 0.55 m over the scan's zero, and this is what to add to a height from the scan. */
export const lift = () => floorOf(...TEMPLE, [[34, -8], [34, 0], [34, 8], [0, -22], [-10, -22], [10, -22], [-34, -4], [-34, 4]]) - 0.55;
