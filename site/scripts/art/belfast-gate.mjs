// Draws the gate that keeps the sea out of Belfast's Building Dock, below Samson and Goliath.
//   node site/scripts/art/belfast-gate.mjs places/gb/belfast
// Its place, height and thickness come from Northern Ireland's laser scan of the coast in 2021.
import { COAST } from "../../../packages/opencities/src/builder/belfast.mjs";
import { groundAt } from "./belfast-ground.mjs";
import { box, landmark, side } from "./london-kit.mjs";

// Heights are meters above the sea. The gate runs along u, and the sea is on the side of +v.
const C = { wall: "concrete #a29d92", top: "concrete #b3aea2", steel: "paint #6d7376", rail: "paint #d9b21c", dark: "concrete #7d786e" }, FLOOR = -8.8, TOP = 3.3, L = 46.6, AT = [54.609948, -5.89782];

await landmark((d) => {
  const { k } = d; d.prism(C.wall, C.top, box(-L, L, -4.6, 6.4), FLOOR, TOP);
  // Ribs on the dry side, the hollows between them, and a walkway with railings on top.
  const f = side([-L, -4.6], [L, -4.6]), g = side([L, 6.4], [-L, 6.4]);
  for (let u = 3; u < f.long - 1; u += 5.8) { k.block(C.wall, f, u - 0.5, u + 0.5, FLOOR, TOP - 1, 0, 1.1); if (u + 4 < f.long) k.pane(C.dark, f, u + 0.8, u + 5, FLOOR + 1, TOP - 1.6, 0.03); }
  d.band(f, 0, f.long, TOP - 1, TOP - 0.5, 1.3, C.top); d.band(g, 0, g.long, TOP - 0.5, TOP, 0.4, C.top);
  for (const w of [f, g]) { for (const y of [0.55, 1.1]) d.curb(C.rail, w, 0.5, w.long - 0.5, TOP + y - 0.03, TOP + y + 0.03, -0.36, -0.3); for (let u = 0.5; u <= w.long; u += 2.314) d.curb(C.rail, w, u - 0.03, u + 0.03, TOP, TOP + 1.13, -0.36, -0.3); }
  for (const u of [-34, -12, 12, 34]) { d.box(C.steel, u - 1.3, u + 1.3, 0, 2.2, TOP, TOP + 1.4); k.turned(C.steel, u + 3, 1.2, [[0.45, TOP], [0.45, TOP + 0.5], [0.2, TOP + 0.6], [0.2, TOP + 1.1], [0.55, TOP + 1.15], [0.55, TOP + 1.25]], 12); }
}, {
  zero: groundAt(AT, FLOOR), turn: -39.3, building: "w1494033068", id: "building-dock-gate", name: "Building Dock", at: AT, source: COAST.url, credit: COAST.name,
  notes: "The gate's place, height and thickness are from the 2021 NI 3D Coastal Survey. Its ribs, railings and machines are estimated.",
});
