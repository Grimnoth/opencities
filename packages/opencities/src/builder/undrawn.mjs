/** Whether the map has this building but no block is drawn for it, such as a building site, a bare roof, a garage or a station below the street or the end of a storm drain. A city's own record of a finished building there still counts. */
export const isUndrawn = (t = {}) => /^(roof|no|ruins|construction)$/.test(t.building) || t.construction === "yes" || t.location === "underground" || t.man_made === "outfall"
  // A layer below 0 alone says little, because many ordinary houses have one.
  || (Number(t.layer) < 0 && ((t.parking === "underground" && t.location !== "surface") || /^(transportation|train_station|toilets)$/.test(t.building) || /地下街$/.test(t.name ?? "")));
