import type { Sides } from "./road-facts.ts";

/** How wide a freeway is drawn, in meters. No other kind of road has this width, so it tells them apart. */
export const FREEWAY = 16;
/** The few freeways beside which the map has a sidewalk: their place in the list of roads, and 1 for the left and the right side that has one. */
export type Walks = [road: number, left: 0 | 1, right: 0 | 1][];

const NONE: Sides = { left: false, right: false };
/** On which sides a street has a sidewalk. Where the map doesn't say, a freeway has none and every other street has both. */
export const sidesOf = <S extends Sides>(width: number, said?: S): S | Sides | undefined => (width !== FREEWAY ? said : said ? { ...said, left: said.left ?? false, right: said.right ?? false } : NONE);

/** Finds those freeways, once for the site, so nobody has to download what the map says about every street. */
export function walksOf(roads: number[][], said: (road: number) => { sidewalk?: Sides } | undefined): Walks {
  return roads.flatMap(([width], i) => { const s = width === FREEWAY ? said(i)?.sidewalk : undefined; return s?.left || s?.right ? [[i, s.left ? 1 : 0, s.right ? 1 : 0] as Walks[number]] : []; });
}
