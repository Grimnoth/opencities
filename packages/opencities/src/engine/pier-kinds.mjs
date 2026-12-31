// What `piers.json` holds, and the usual sizes. The builder, the checks and the viewer share this list.
export { pack, unpack } from "./garden-kinds.mjs";

/** A `pier` stands on posts and a `float` lies on the water, both along a line. A `deck` and a `raft` are the same two as an outline. */
export const KINDS = ["pier", "float", "deck", "raft"];
export const isArea = (kind) => kind === "deck" || kind === "raft";
export const floats = (kind) => kind === "float" || kind === "raft";
/** Meters, for a width that the map gives. */
export const WIDE = [0.5, 30];
/** An outline this many meters wide in the middle is already painted as ground, from `scene.json`, often with streets and houses on it. */
export const BROAD = 6;
/** How wide a line is that the map gives no width. The short ones are the fingers between two berths. Estimated. */
export const wideOf = (kind, long) => (long < 25 ? 1.4 : kind === "float" ? 2.4 : 3);
/** Meters from the water to the top of the deck. Estimated. */
export const topOf = (kind) => (floats(kind) ? 0.5 : 1.4);
