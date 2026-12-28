// Draws Pulteney Weir: long stone steps in the shape of a horseshoe, over which the Avon falls below Pulteney Bridge. The tall river wall of Grand Parade beside it is part of the same model.
//   node site/scripts/art/bath-pulteney-weir.mjs places/gb/bath
// The outline of both is OpenStreetMap's, and the levels of the water above and below come from the Environment Agency's laser scan.
import { M, bath, mix, side } from "./bath-kit.mjs";

// The upper and the lower edge, in meters east and north of the spot, from Grand Parade's wall around to the lock.
const UPPER = [[-6.9, -22.4], [-7.5, -18.6], [-19.8, 2], [-32, 22.5], [-32.6, 25], [-31.4, 28.4], [-28.7, 29.9], [-22.2, 29.6], [-14.6, 26], [-7, 22.3], [0.4, 18], [7.8, 13.5]];
const LOWER = [[-2.6, -21.5], [-2.8, -19.8], [-12, -4.9], [-21.2, 10.7], [-22.7, 15.6], [-22.2, 18.6], [-20, 20.1], [-15.3, 19.4], [-9.3, 17.8], [-5.2, 15.7], [-1.4, 13.4], [5, 7.9]];
/** The foot of the wall in the river, from the bridge southward, and the street behind it. */
const WALL = [[-60.6, 39.4], [-56.5, 37.4], [-31.1, 7], [-7.3, -20.2], [-1.9, -25.9]], STREET = [26, 26.25, 26.3, 26.1, 25.95], BACK = 6.2;
const STEPS = 4, TOP = 16.85, FOOT = 15.98, FOAM = "paint #e3ebec", WATER = "paint #9db4b8";

await bath((d) => {
  const { k } = d, at = (i, t, z) => [mix(UPPER[i][0], LOWER[i][0], t), z, -mix(UPPER[i][1], LOWER[i][1], t)], drop = (TOP - FOOT) / STEPS;
  for (let i = 0; i + 1 < UPPER.length; i++) {
    const quad = (m, a, y, b, z) => k.s.quad(m, at(i, b, z), at(i + 1, b, z), at(i + 1, a, y), at(i, a, y));
    quad(M.dark, -0.02, FOOT - 0.4, 0, TOP); quad(M.stone, 0, TOP, 0.09, TOP);
    for (let n = 0; n < STEPS; n++) {
      const a = 0.09 + (n * 0.91) / STEPS, b = 0.09 + ((n + 1) * 0.91) / STEPS, y = TOP - n * drop, z = y - drop;
      // The water leaps from each step and runs, half white, over the next.
      quad(FOAM, a, y, a + 0.025, z + 0.03); quad(FOAM, a + 0.025, z + 0.03, a + 0.09, z + 0.03); quad(WATER, a + 0.09, z + 0.03, b, z + 0.03);
    }
    quad(FOAM, 1, FOOT + 0.05, 1.16, FOOT + 0.04);
  }
  for (let i = 0; i + 1 < WALL.length; i++) {
    // The river is on the wall's outside, which is on the right of a line that runs from south to north.
    const f = side(WALL[i + 1], WALL[i]), [z, y] = [STREET[i], STREET[i + 1]], low = Math.min(z, y) - 0.7, n = Math.floor(f.long / 5.2), step = f.long / Math.max(1, n);
    // A row of vaults under the street, dark inside.
    const vaults = Array.from({ length: n }, (_, j) => ({ u0: (j + 0.5) * step - 1.35, u1: (j + 0.5) * step + 1.35, y0: 17.6, y1: 23, deep: 0.35, arch: true, rise: 1.35, fill: (h, e) => k.pane(M.dark, f, h.u0, h.u1, h.y0, h.y1, e) }));
    k.wall(M.block, f, 0, f.long, 14.6, low, 0, vaults); for (const h of vaults) d.dress(f, h, 0, { frame: 0.35, sill: false, key: 0.55, m: M.stone });
    k.s.quad(M.block, f.at(0, low, 0), f.at(f.long, low, 0), f.at(f.long, z, 0), f.at(0, y, 0)); d.band(f, 0, f.long, 16.6, 16.85, 0.18); d.cornice(f, 0, f.long, low + 0.2, { out: 0.45, h: 0.5 });
    d.balustrade(f, 0, f.long, (z + y) / 2, (z + y) / 2 + 1.05, { every: 5.2, gap: 0.5 });
    k.s.quad("stone #8f8a7d", f.at(0, y + 0.03, 0), f.at(f.long, z + 0.03, 0), f.at(f.long, z + 0.03, -BACK), f.at(0, y + 0.03, -BACK));
  }
}, {
  id: "pulteney-weir", name: "Pulteney Weir", at: [51.3825, -2.3572], zero: 15.4, building: "w48174917",
  notes: "The outline is OpenStreetMap's, and the water levels are from the Environment Agency's laser scan. The steps, and the vaults in the wall of Grand Parade, are estimated.",
});
