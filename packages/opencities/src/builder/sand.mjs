// Finds the sandy beaches on the map, for a new place and for reading them again.
import { area, simplify, tidy } from "./geo.mjs";
import { clip, join } from "./shapes.mjs";

/** What to ask the map for. `natural=sand` is left out, because in cities it is mostly golf bunkers. */
export const BEACHES = ['way["natural"="beach"]', 'relation["natural"="beach"]'];
const STONY = /gravel|pebble|shingle|cobble|rock|stone/;
/** A beach counts as sand unless the map says it is stony. */
export const isSand = (t = {}) => t.natural === "beach" && !STONY.test(t.surface ?? "");

/** The outlines of the sandy beaches among `elements`, cut to the square from -h to h. `p` is the place's projection. */
export function sandIn(elements, p, h) {
  const line = (g) => (g ?? []).filter(Boolean).map(p.to), out = [];
  for (const e of elements) {
    if (!isSand(e.tags)) continue;
    const lines = e.type === "way" ? [line(e.geometry)] : join((e.members ?? []).filter((m) => m.type === "way" && m.role !== "inner").map((m) => line(m.geometry)));
    for (const c of lines) {
      if (c.length < 4 || c[0][0] !== c.at(-1)[0] || c[0][1] !== c.at(-1)[1]) continue;
      const r = clip(simplify(tidy(c.slice(0, -1)) ?? [], 1.5), h);
      if (r && area(r) > 40) out.push(r);
    }
  }
  return out;
}
