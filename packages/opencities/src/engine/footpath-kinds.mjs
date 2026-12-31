// What `footpaths.json` holds, and the usual sizes. The builder, the checks and the viewer share this list.
/** What a path or a square is made of. The viewer finds its look by the place in this list, so add new ones at the end. */
export const KINDS = ["concrete", "asphalt", "stone", "gravel", "dirt", "steps"];
/** Meters. `usual` is for the many paths whose width isn't on the map. */
export const WIDE = { least: 0.6, most: 20, usual: { footway: 2.4, path: 1.6, cycleway: 3, track: 2.6, bridleway: 2, steps: 2.4, pedestrian: 5, service: 4.4 } };
/** What the command writes at the top of every `footpaths.json`. */
export const FROM = { source: "OpenStreetMap contributors, by way of Overture Maps", license: "ODbL" };
