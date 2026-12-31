// What a splash pool can be made of, for the viewer, the command that reads pools from the map, and the checks.

/** The floors that a pool can have, with the usual color of each. */
export const FLOORS = { granite: "#565a5e", stone: "#b9b1a2", tiles: "#7fc4d6", pebbles: "#8f8674" };
/** The least and the most that a size can be, in meters. */
export const SIZES = { depth: [0.03, 1.2], rim: [0, 0.8], up: [-1, 12], top: [0, 12], high: [0.1, 40], reach: [0, 20] };
/** How far down people wade. Nobody walks into anything deeper. */
export const WADE = 0.6;
/** How many of each a place can have, so that they stay light. */
export const MOST = { pools: 400, corners: 400, stones: 600, jets: 400, falls: 60 };
/** The ground under one pool can't fall more than this from one side to the other, or it would stand on a wall. */
export const FALLS = 1.6;
