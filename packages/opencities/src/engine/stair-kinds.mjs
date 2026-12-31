/** What stands in `stairs.json`. `steps` are stone or concrete, a `trail` has wooden steps in the earth, and a `landing` is the short path between two flights. */
export const KINDS = ["steps", "trail", "landing"];
/** Meters. `usual` is for stairs whose width isn't on the map, which is nearly all of them. `grand` is the most for a staircase between two squares. */
export const WIDE = { least: 0.6, most: 30, usual: 2.2, grand: 80 };
/** The longest path between two flights that is still a landing. */
export const LANDING = 25;
/** What the command writes at the top of every `stairs.json`. */
export const FROM = { source: "OpenStreetMap contributors, by way of Overture Maps", license: "ODbL" };
