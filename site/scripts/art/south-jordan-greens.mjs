// Gives the grass and the plants of both temple gardens in South Jordan the material names that the viewer looks for: `lawn` and `planting` (AGENTS.md, "Add a 3D model of a landmark").
import { BLOOMS } from "./south-jordan-parts.mjs";

const TURF = ["dull #647f43", "dull #6a8649", "dull #678346"], BARE = ["dull #4d3a2d", "dull #4e3b2e", "dull #4f3d31", "dull #5a4538", "dull #5b4536", "dull #5d5d5e"];
/** Renames every surface of `k` that is grass or a plant. In these gardens the other dull surfaces are soil and asphalt. */
export function greens(k) {
  for (const [name, list] of [...k.s.sets]) {
    const kind = TURF.includes(name) ? "lawn" : BLOOMS.includes(name) || (name.startsWith("dull") && !BARE.includes(name)) ? "planting" : null; if (!kind) continue;
    const to = name.replace(/^\w+/, kind), have = k.s.sets.get(to); k.s.sets.delete(name); if (have) for (const v of list) have.push(v); else k.s.sets.set(to, list);
  }
}
