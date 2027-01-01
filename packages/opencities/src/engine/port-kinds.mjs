// What a container port is made of. Whoever lays it out, whoever draws it and the checks share this list. Sizes are in meters.
export { pack, unpack } from "./garden-kinds.mjs";
export { seedOf } from "./boat-kinds.mjs";

/** A 40-foot container with the gap to the next one, and how high it is. A 40-foot box is 12.19 by 2.44 m, and most are 2.59 or 2.90 m high. */
export const BOX = { long: 12.6, wide: 2.62, high: 2.75 };
/** Containers side by side in a block, between the legs of a yard crane. */
export const ROWS = 6;
/** A crane that reaches over a ship: between its rails, along the quay, up to its boom, to its tip, and how far the boom reaches past the edge of the quay. Typical sizes, estimated for each crane. */
export const CRANE = { gauge: 30, wide: 18, boom: 44, tip: 74, reach: 60, edge: 3.5 };
/** What a crane does: its boom is down over a ship, or up while no ship is there, or it stands over a block of containers. */
export const DOWN = 0, UP = 1, YARD = 2;
/** Container ships, the largest first: long, wide, from the water to the deck, how many containers stand on the deck, and where the bridge is, from the stern. Typical sizes. */
export const SHIPS = [
  { long: 366, wide: 51, deck: 14, high: 7, bridge: 0.64 },
  { long: 300, wide: 43, deck: 12, high: 6, bridge: 0.24 },
  { long: 210, wide: 32, deck: 9, high: 5, bridge: 0.13 },
  { long: 140, wide: 22, deck: 6, high: 3, bridge: 0.12 },
];
/** How many containers stand on each other at each half of a bay, from a number from 0 to 1. Some places are empty. */
export const stackOf = (dice) => (dice < 0.07 ? 0 : 1 + Math.floor(((dice - 0.07) / 0.93) ** 0.8 * 5));
