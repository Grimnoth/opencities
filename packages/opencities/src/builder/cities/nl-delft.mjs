import { AHN, BAG3D, dutchRoofs, dutchTrees } from "../netherlands.mjs";

// Delft. In the old town each house is drawn in its measured levels, because most have a lower house behind the one in front.
const CANALS = [[52.0145, 4.3562], [52.0113, 4.3592], [52.0078, 4.3592], [52.0092, 4.3640]];
// The photo is a little green here, so half the clay roofs came out gray. Sunny slate and paving were measured in it, and this makes them neutral.
const CAST = [1, 0.92, 0.93];
/** Mappers gave the slate roofs of the churches the color "light_grey", which the builder can't read or would draw nearly white. */
export const slate = (parts) => { for (const { tags: t } of parts) if (t?.["roof:colour"] === "light_grey") t["roof:colour"] = "#6e7174"; return parts; };
/** The university library is on the map twice: as a relation with its name, and as the outline in it. Two shapes would stand in each other, so the outline takes the name and the relation goes. */
export function once(buildings) {
  const i = buildings.findIndex((b) => b.type === "relation" && b.id === 6737536), outline = buildings.find((b) => b.type === "way" && b.id === 60302729);
  if (i < 0 || !outline) return;
  (outline.tags ??= {}).name ??= buildings[i].tags?.name;
  buildings.splice(i, 1);
}
export default {
  box: [51.978, 4.320, 52.034, 4.408], joins: true, square: true,
  roofs: (buildings, box, more) => { slate(more.drawn ?? []); once(buildings); return dutchRoofs(buildings, box, { ...more, focus: CANALS, near: 450, water: -0.4, cast: CAST }); },
  source: { ...BAG3D, used: "Heights, levels and shapes of roofs" },
  trees: { source: { ...AHN, used: "Positions and heights of trees" }, read: (box) => dutchTrees(box, { most: 40000 }), every: true },
};
