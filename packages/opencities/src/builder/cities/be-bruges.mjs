import { readFileSync } from "node:fs";
import { BRUGES, brugesGround, brugesRoofs, brugesTrees, GROUND_BY, ROOFS_BY, TREES_BY } from "../bruges.mjs";
import { project } from "../geo.mjs";
import { cells } from "../measure.mjs";
import { linesOf } from "../prague.mjs";

// Bruges, inside its egg-shaped ring canal and a little way out.
const FACADES = JSON.parse(readFileSync(new URL("./be-bruges-facades.json", import.meta.url), "utf8"));
/** Newer than the scan of 2013 to 2015, which shows what stood there before or a building site: the BRUSK museum, the convention center on the Beursplein, and three apartment houses that the aerial photo of 2021 or the map has and the scan hasn't. The map's own words count for these. */
export const NEWER = ["w1462138335", "w1039069251", "w548245671", "w721148462", "w1201506294"];
/** The old town lies between 5 and 9 m above the sea and the meadows around it at 3 m. On squares of 32 m those small differences only made streets and quays wavy, so all of it is drawn as one even level. What rises from there is real: the mounds of the windmills, the railway's bank, and the sand ridge in the southwest. */
export const LEVEL = 7, LOW = 9, HIGH = 13;
/** A measured height as the map draws it: low ground on the even level, high ground as it is, with a short slope between them. */
export const drawn = (z) => (z === undefined || z < LOW ? LEVEL : z < HIGH ? LEVEL + ((z - LOW) * (HIGH - LEVEL)) / (HIGH - LOW) : z);
/** The photo is blue: the sunny slate of the Church of Our Lady is (111, 108, 115) and that of the market halls (101, 99, 114) in red, green and blue. So most clay roofs read as gray. This takes 4% off green and 12% off blue. */
const CAST = [1, 0.96, 0.88];
const MILLS = [51.2163, 3.2372, 420], STATION = [51.1972, 3.217, 320], KY = 111320;
let bare;
const ground = async () => { const at = await (bare ??= brugesGround(BRUGES)); return (lat, lon) => drawn(at(lat, lon, 12)); };
async function close([lat, lon]) {
  const at = await (bare ??= brugesGround(BRUGES)), kx = KY * Math.cos((lat * Math.PI) / 180);
  return (x, y) => drawn(at(lat + y / KY, lon + x / kx, 3) ?? at(lat + y / KY, lon + x / kx, 16));
}
/** Mappers draw the supports of bridges as buildings, which came out as brick houses standing in the water. The builder makes its own supports. The shelters of the bus station became little brick houses too. A bare roof on posts isn't drawn anywhere else either. */
export function tidy(buildings) {
  for (let i = buildings.length - 1; i >= 0; i--) { const t = buildings[i].tags; if (t?.["bridge:support"] || t?.shelter_type === "public_transport") buildings.splice(i, 1); }
  return buildings;
}
const TWICE = 0.85, SAME = 0.8;
/** Some buildings are on the map twice, such as a shopping center and each of its shops, or a school and the club on its second floor. One that others cover for at least 85% is left out: first what the map puts on a floor of another building, then what has no name, then what the map says least about. When the bigger outline stays and has no name, it takes over the words of the other. Their courtyards don't count. `half` is how far the map goes, in meters. */
export function once(buildings, center, half = 3500) {
  const { to } = project(center), n = half * 2, over = new Uint8Array(n * n), all = [];
  for (const b of buildings) {
    const on = new Set();
    for (const role of ["outer", "inner"]) for (const l of linesOf(b, role)) cells(l.filter(Boolean).map(to), half, n, (k) => { if (role === "outer") on.add(k); else on.delete(k); });
    if (on.size) all.push({ b, on });
    for (const k of on) over[k]++;
  }
  const covered = ({ on }) => { let twice = 0; for (const k of on) if (over[k] > 1) twice++; return twice >= on.size * TWICE; }, named = (t) => (t.level !== undefined ? 0 : t.name || t.wikidata ? 2 : 1), words = (t) => Object.keys(t).length;
  const double = all.filter(covered).sort((p, q) => named(p.b.tags ?? {}) - named(q.b.tags ?? {}) || words(p.b.tags ?? {}) - words(q.b.tags ?? {}) || p.on.size - q.on.size), gone = new Set();
  for (const d of double) {
    if (!covered(d)) continue;
    gone.add(d.b); for (const k of d.on) over[k]--;
    if (named(d.b.tags ?? {}) < 2) continue;
    const shared = ({ on }) => { let both = 0; for (const k of d.on) if (on.has(k)) both++; return both; }, whole = all.find((o) => !gone.has(o.b) && !o.b.tags?.name && o.on.size >= d.on.size && shared(o) >= o.on.size * SAME);
    if (whole) whole.b.tags = { ...whole.b.tags, ...d.b.tags };
  }
  for (let i = buildings.length - 1; i >= 0; i--) if (gone.has(buildings[i])) buildings.splice(i, 1);
  return buildings;
}
/** The drawbridge at the Gentpoort and the cycle paths beside it, by their numbers on the map. The scan shows its road at 7.9 m above the sea, as high as the street on both sides. The rules for roads lifted it by 6 m, as they would a bridge over a road, with ramps through the streets around it. */
const DRAWBRIDGE = new Set([266685036, 527066420, 527066416, 527066418]);
export const gentpoort = (_, low = 0) => (id) => (DRAWBRIDGE.has(Number(id)) ? LEVEL - low : undefined);
export default {
  box: BRUGES, joins: true, square: true, whole: true, lawns: true, mostTrees: 60_000,
  ground, groundSource: GROUND_BY, level: true, hilly: true, finer: { spots: [MILLS, STATION], read: close },
  roofs: (buildings, box, more) => brugesRoofs(once(tidy(buildings), more.center), box, { ...more, facades: FACADES, skip: NEWER, cast: CAST }), source: ROOFS_BY,
  roadSurvey: gentpoort,
  trees: { source: TREES_BY, read: brugesTrees, every: true },
};
