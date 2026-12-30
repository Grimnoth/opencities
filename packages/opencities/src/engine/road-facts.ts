// What the map says about each street: its name, which way traffic goes, lanes, speed limit, sidewalks and bike lanes.
// It is in a file of its own, `road-facts.json`, that is made for one list of roads and loads only when something asks for it.

type Line = [width: number, ...line: number[]];
type Scene = { roads: Line[]; decks?: Line[] };
/** Left and right as seen along the street's own line. A side is missing where the map doesn't say. */
export type Sides = { left?: boolean; right?: boolean };
/** Anything missing is something the map doesn't say, or doesn't say clearly. */
export type RoadFacts = {
  name?: string;
  /** Which way traffic goes: along the street's own line (1), against it (-1), both (0), or it changes with the time of day. It doesn't say who may drive there, and a bus may have a lane the other way. */
  way?: 1 | -1 | 0 | "varies";
  /** All lanes together. The three after it are there only when the map tells them apart: with the line, against it, and in the middle for both. */
  lanes?: number; along?: number; against?: number; shared?: number;
  speed?: { limit: number; unit: "mph" | "km/h" };
  sidewalk?: Sides; bikeLane?: Sides;
  /** Small stones laid in rows, from curb to curb. Any other surface is left out. */
  surface?: "setts";
  /** The side of the street that people drive on. */
  drives: "left" | "right";
};
type Side = 1 | 0 | null;
/** One set of facts, as the file writes it. */
export type Kind = { way?: RoadFacts["way"]; lanes?: number | [along: number, against: number, shared?: number]; mph?: number; kmh?: number; sidewalk?: [left: Side, right: Side]; bikeLane?: [left: Side, right: Side]; surface?: RoadFacts["surface"]; drives?: RoadFacts["drives"] };
/** For each street, in the scene's order, its place in the lists of names and kinds. */
type Column = { name: number[]; kind: number[] };
/** `road-facts.json`. The first name and the first kind are empty, for streets the map says nothing about. */
export type RoadFile = { source: string; license: string; read: string; drives: RoadFacts["drives"]; /** The fingerprint of the roads it was made for. */ fits: string; names: string[]; kinds: Kind[]; roads: Column; decks: Column };

/**
 * A short code for a scene's list of streets, which changes when one is added, moved, turned or put in another order.
 * Of a raised road it holds only the width and both ends, because a scan changes heights and the site evens out the middle of a bridge that two maps share.
 */
export function fingerprint({ roads, decks = [] }: Scene) {
  let h = 2166136261;
  const add = (v: number) => { h = Math.imul(h ^ Math.round(v * 10), 16777619); h ^= h >>> 13; };
  add(roads.length); add(decks.length);
  for (const r of roads) { add(r.length); for (const v of r) add(v); }
  for (const d of decks) for (const i of [0, 1, 2, d.length - 3, d.length - 2]) add(d[i]);
  return (h >>> 0).toString(36);
}

const sides = ([left, right]: [Side, Side]): Sides => ({ ...(left !== null && { left: left === 1 }), ...(right !== null && { right: right === 1 }) });

/** Reads the file for the scene it was made for. Null when there is none, or when it was made for other roads, because then every fact would be about the wrong street. */
export function roadFactsOf(file: RoadFile | null | undefined, scene: Scene) {
  if (!file || ![file.names, file.kinds, file.roads?.name, file.roads?.kind, file.decks?.name, file.decks?.kind].every(Array.isArray) || file.fits !== fingerprint(scene)) return null;
  const at = (streets: Line[], column: Column) => (i: number): RoadFacts | undefined => {
    if (!streets[i]) return undefined;
    const name = file.names[column.name[i]], { way, lanes, mph, kmh, sidewalk, bikeLane, surface, drives = file.drives } = file.kinds[column.kind[i]] ?? {}, limit = mph ?? kmh;
    return {
      ...(name && { name }), ...(way !== undefined && { way }),
      ...(typeof lanes === "number" ? { lanes } : lanes && { lanes: lanes[0] + lanes[1] + (lanes[2] ?? 0), along: lanes[0], against: lanes[1], ...(lanes[2] && { shared: lanes[2] }) }),
      ...(limit && { speed: { limit, unit: mph ? "mph" : "km/h" } }), ...(sidewalk && { sidewalk: sides(sidewalk) }), ...(bikeLane && { bikeLane: sides(bikeLane) }), ...(surface && { surface }), drives,
    };
  };
  const { roads, decks = [] } = scene;
  // The city's own list of streets is joined and in another order, so the numbers here only mean something together with these two lists.
  return { roads, decks, road: at(roads, file.roads), deck: at(decks, file.decks) };
}
