/** Whether the map has this building but no block is drawn for it, such as a building site or a bare roof. A city's own record of a finished building there still counts. */
export const isUndrawn = (t = {}) => /^(roof|no|ruins|construction)$/.test(t.building) || t.construction === "yes" || t.location === "underground";
