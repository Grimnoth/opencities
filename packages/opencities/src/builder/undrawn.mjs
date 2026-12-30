/** Whether the map has this building but no block is drawn for it, such as a building site, a bare roof or a garage below the street. A city's own record of a finished building there still counts. */
export const isUndrawn = (t = {}) => /^(roof|no|ruins|construction)$/.test(t.building) || t.construction === "yes" || t.location === "underground"
  // A layer below 0 alone says little, because many ordinary houses have one.
  || (t.parking === "underground" && Number(t.layer) < 0 && t.location !== "surface");
