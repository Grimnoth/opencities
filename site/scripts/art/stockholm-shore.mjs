// Where Stockholm's map has land and water, for the scripts that plant trees and moor boats.
import { boxOf, insideOf } from "../../../packages/opencities/src/builder/geo.mjs";

export const pairs = (f, step = 2) => Array.from({ length: f.length / step }, (_, i) => [f[i * step], f[i * step + 1]]);
/** Tells whether a spot is in any of the rings. */
export const within = (rings) => { const l = rings.map((r) => [boxOf(r), insideOf(r)]); return (q) => l.some(([b, on]) => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3] && on(q)); };
/** Tells whether a spot, in half meters from the map's center, is wet. The sea lies outside the land, and the lake is drawn on it, with islands. */
export function shore(scene) {
  const [land, water, isle] = [scene.land, scene.water, scene.islands].map((l) => within(l.map((r) => pairs(r))));
  return (q) => !land(q) || (water(q) && !isle(q));
}
