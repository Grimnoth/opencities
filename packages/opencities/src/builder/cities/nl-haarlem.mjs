import { AHN, BAG3D, dutchRoofs, dutchTrees, heights } from "../netherlands.mjs";

// Haarlem. Inside the old moat each house is drawn in its measured levels, because most have a lower house behind the one in front.
const OLD_TOWN = [[52.3812, 4.6364], [52.3853, 4.6345], [52.3772, 4.6335], [52.3808, 4.6438], [52.3760, 4.6375]];
// The photo is a little green here, so most clay roofs came out gray. This makes the sunny slate of the Grote Kerk and the Grote Markt's paving neutral, as measured in it.
export const CAST = [1, 0.93, 0.97];
// Small buildings in the water without a register number, which 3DBAG doesn't have. The tops are read from AHN4 itself.
const LOW = { 1267129086: 3, 511867023: 2, 511867024: 2, 511867025: 2 };
/** Mappers drew the supports of the bridges over the Spaarne as buildings, which came out as brick houses standing in the river. The builder makes its own supports under a bridge. */
export function tidy(buildings) {
  for (let i = buildings.length - 1; i >= 0; i--) { const { id, tags } = buildings[i]; if (tags?.["bridge:support"]) buildings.splice(i, 1); else if (LOW[id] && tags) tags.height ??= String(LOW[id]); }
  return buildings;
}
/** The city and the polders lie between 5 m under the sea and 2.5 m over it, so they are drawn as one even level, and the quays and streets stay sharp. Only the dunes in the west, the railway's banks and a few mounds rise from there. The world's usual heights put a false hill of 10 m under the old town. */
export const LEVEL = 1.1;
/** A measured height as the map draws it: low ground on the even level, and higher ground as it is, with a short slope between them. */
export const drawn = (z) => (z < 2.5 ? LEVEL : z < 3.5 ? LEVEL + (z - 2.5) * (3.5 - LEVEL) : z);
/** The middle height of the open ground around a spot in the laser scan's bare ground, in meters. The scan has none under buildings and on water. `up` is a square grid in decimeters, `n` wide, with one number for each meter from the northwest. */
export function groundAt(up, n, c, r, near = 14) {
  const seen = [];
  for (let j = Math.max(0, r - near); j <= Math.min(n - 1, r + near); j += 2) for (let i = Math.max(0, c - near); i <= Math.min(n - 1, c + near); i += 2) if (up[j * n + i] > -300) seen.push(up[j * n + i]);
  return drawn(seen.length > 8 ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : LEVEL);
}
const CENTER = [52.3812, 4.6364], HALF = 4219, KY = 111320, KX = KY * Math.cos((CENTER[0] * Math.PI) / 180), scan = () => heights("dtm", CENTER, HALF);
async function ground() {
  const up = await scan();
  return (lat, lon) => groundAt(up, HALF * 2, Math.round((lon - CENTER[1]) * KX + HALF), Math.round(HALF - (lat - CENTER[0]) * KY));
}
/** The station's tracks lie on a bank 3.7 m over the streets, and squares of 32 m made one long slope of it. The scan sees no ground under the sheds, so there it is as high as the bank just outside them. Under other buildings it is as high as beside them. */
const STATION = [52.38798, 4.6383], TURN = (-9 * Math.PI) / 180, BANK = 4.8;
export const underSheds = (x, y) => { const u = x * Math.cos(TURN) + y * Math.sin(TURN), v = y * Math.cos(TURN) - x * Math.sin(TURN); return u > -110 && u < 130 && v > -20 && v < 34; };
async function bank([lat, lon]) {
  const up = await scan(), n = HALF * 2, east = (lon - CENTER[1]) * KX, north = (lat - CENTER[0]) * KY;
  return (x, y) => {
    if (underSheds(x, y)) return BANK;
    const c = Math.round(east + x + HALF), r = Math.round(HALF - north - y);
    for (let far = 2; far <= 32; far *= 2) { const seen = []; for (let j = -far; j <= far; j++) for (let i = -far; i <= far; i++) { const v = up[(r + j) * n + c + i]; if (v > -300) seen.push(v); } if (seen.length > far) return drawn(seen.sort((a, b) => a - b)[seen.length >> 1] / 10); }
    return LEVEL;
  };
}
export default {
  box: [52.33, 4.55, 52.44, 4.72], joins: true, square: true, ground, groundSource: { ...AHN, used: "Bare ground" }, level: true, hilly: true, whole: true, finer: { spots: [[...STATION, 340]], read: bank },
  roofs: (buildings, box, more) => dutchRoofs(tidy(buildings), box, { ...more, focus: OLD_TOWN, near: 500, water: -0.6, cast: CAST }),
  source: { ...BAG3D, used: "Heights, levels and shapes of roofs" },
  trees: { source: { ...AHN, used: "Positions and heights of trees" }, read: (box) => dutchTrees(box, { most: 90000 }), every: true },
};
