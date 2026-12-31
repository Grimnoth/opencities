import { GEDTM, townGround } from "../gedtm.mjs";
import { area, inside, METERS } from "../geo.mjs";
import { addTops, openTops, topOf, withTops } from "../openbuildings.mjs";
import { tiled } from "../ground.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The wall around Jantar Mantar (OpenStreetMap way 102879535), as [longitude, latitude]. The satellite took its great sundials for houses. */
const JANTAR_MANTAR = [[75.8234754, 26.9244979], [75.8252834, 26.9241056], [75.8255444, 26.9251121], [75.8244742, 26.9253472], [75.8244082, 26.9253184], [75.82433, 26.9250817], [75.8242625, 26.9250635], [75.8236507, 26.9251839]];

/** Meters across, for a shape drawn as [longitude, latitude]. */
const across = (ring) => { const [x0, y0] = ring[0], k = Math.cos((y0 * Math.PI) / 180); return Math.sqrt(Math.abs(area(ring.map(([x, y]) => [(x - x0) * k * METERS * 2, (y - y0) * METERS * 2])))); };

/** The satellite sees about 4 m, so a small piece beside a tower reads the tower's height. Nothing may be taller than three times its width, or 12 m if that is more. */
const most = (ring) => Math.round(Math.max(12, across(ring) * 3) * 10) / 10;
export const slender = (q) => (q.m > most(q.ring) ? { ...q, m: most(q.ring) } : q);

/** Water tanks on tall legs, as [latitude, longitude]: OpenStreetMap's water towers that stand beside a small block of 18 m or more. A solid block with windows would be wrong, so none is drawn. The last one isn't on the map. It is 15 m wide and reads 38 m, among village houses of 5 m, which fits only a tank. */
const TANKS = [[26.8952914, 75.7942939], [26.9175145, 75.7926159], [26.9394311, 75.7899641], [26.9188985, 75.7842713], [26.9185378, 75.8115218], [26.8998502, 75.8324675], [26.99155, 75.88752]];
export const isTank = (q) => q.m >= 18 && across(q.ring) < 20 && TANKS.some(([lat, lon]) => { const n = q.ring.length, x = q.ring.reduce((t, c) => t + c[0], 0) / n, y = q.ring.reduce((t, c) => t + c[1], 0) / n; return Math.hypot((x - lon) * Math.cos((lat * Math.PI) / 180), y - lat) * METERS < 20; });

/** Amber Fort's ridge. GEDTM30 took the palace off the ground and cut a dent of 25 m into the ridge with it: the court of public audience came out 12 m below Jaleb Chowk, though people climb to it by the main stair (https://en.wikipedia.org/wiki/Amber_Fort). The world's terrain tiles, which are SRTM here, keep the ridge whole and give four levels that rise to the south. So the palace stands on those, and they fade out over 60 m around it. */
const AMBER = { at: [26.986069, 75.850402], turn: (33 * Math.PI) / 180, east: 10, north: -12, wide: 65, long: 85, fade: 60 }, HALF = 260, SPOTS = 53;
/** `was`, with the ridge from `tiles` under the palace. */
export function withRidge(was, tiles) {
  const cell = (2 * HALF) / (SPOTS - 1), k = METERS * Math.cos((AMBER.at[0] * Math.PI) / 180), c = Math.cos(AMBER.turn), s = Math.sin(AMBER.turn);
  return (lat, lon) => {
    const z = was(lat, lon), e = (lon - AMBER.at[1]) * k, n = (lat - AMBER.at[0]) * METERS, off = Math.hypot(Math.max(0, Math.abs(e * c - n * s - AMBER.east) - AMBER.wide), Math.max(0, Math.abs(e * s + n * c - AMBER.north) - AMBER.long)) / AMBER.fade;
    if (z === null || off >= 1) return z;
    const x = (e + HALF) / cell, y = (HALF - n) / cell, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, at = (p, q) => tiles[q * SPOTS + p], ridge = (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    return ridge + (z - ridge) * off * off * (3 - 2 * off);
  };
}
const ground = async (...ask) => withRidge(await townGround(...ask), await tiled(AMBER.at, HALF, SPOTS));

/** On the bare ridges the satellites took rocks and walls for houses. A piece on ground steeper than 3 in 10 goes if nothing stood there in 2023 and no house with a height is within about 40 m. */
export function withoutRocks(pieces, ground) {
  const D = 0.0003, CELL = 0.0004, key = ([x, y]) => [Math.floor(x / CELL), Math.floor(y / CELL)], sure = new Set(pieces.filter((q) => q.m).map((q) => key(q.ring[0]).join()));
  return pieces.filter((q) => {
    if (q.m) return true;
    const [x, y] = q.ring[0], [i, j] = key(q.ring[0]), k = METERS * Math.cos((y * Math.PI) / 180), [n, s, e, w] = [ground(y + D, x), ground(y - D, x), ground(y, x + D), ground(y, x - D)];
    // Beside ground without a height nobody can tell, so it stays.
    if ([n, s, e, w].includes(null) || !(Math.hypot((n - s) / (2 * D * METERS), (e - w) / (2 * D * k)) > 0.3)) return true;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (sure.has(`${i + a},${j + b}`)) return true;
    return false;
  });
}

/** Many large outlines hold a low hall or a yard beside one tower, and the tower's height went to all of it: 2,400 square meters came out 32 m tall where the middle of the readings is 5 m. Finds the tower, as a rectangle along the outline's longest wall around the high readings. Returns it and the height of the rest, or null where the outline is one building or the high part isn't one clear block. */
export function towerIn(ring, m, at) {
  if (!(m >= 20) || across(ring) < 26) return null;
  const [x0, y0] = ring[0], kx = METERS * Math.cos((y0 * Math.PI) / 180), flat = ring.map(([x, y]) => [(x - x0) * kx, (y - y0) * METERS]), STEP = 2;
  const [, c, s] = flat.reduce((best, [x, y], i) => { const [a, b] = flat[(i + 1) % flat.length], long = Math.hypot(a - x, b - y); return long > best[0] ? [long, (a - x) / long, (b - y) / long] : best; }, [0, 1, 0]);
  const turned = flat.map(([x, y]) => [x * c + y * s, y * c - x * s]), us = turned.map((q) => q[0]), vs = turned.map((q) => q[1]), back = ([u, v]) => [x0 + (u * c - v * s) / kx, y0 + (u * s + v * c) / METERS], all = [];
  for (let u = Math.min(...us) + STEP / 2; u < Math.max(...us); u += STEP) for (let v = Math.min(...vs) + STEP / 2; v < Math.max(...vs); v += STEP) if (inside([u, v], turned)) { const [x, y] = back([u, v]), z = at(y, x); if (z !== null) all.push([u, v, z]); }
  const sorted = (list) => list.sort((a, b) => a - b), cut = m / 2, high = all.filter((q) => q[2] > cut), low = sorted(all.filter((q) => q[2] <= cut).map((q) => q[2]));
  if (low.length < all.length * 0.35 || high.length < 25) return null;
  const span = (i) => { const l = sorted(high.map((q) => q[i])); return [l[Math.floor(l.length * 0.03)] - STEP / 2, l[Math.floor(l.length * 0.97)] + STEP / 2]; }, [a, b] = span(0), [d, e] = span(1), box = (b - a) * (e - d);
  if (high.length * STEP * STEP < box * 0.6 || box > all.length * STEP * STEP * 0.75) return null;
  const top = Math.min(topOf(sorted(high.map((q) => q[2]))), Math.sqrt(box) * 3);
  return { rest: Math.max(3.5, topOf(low) ?? 0), tower: { ring: [[a, d], [b, d], [b, e], [a, e]].map(back), m: Math.round(top * 10) / 10, main: true, own: true } };
}

/** OpenStreetMap has about 10,000 of the city's houses, so the rest come from Overture. Almost none has a height, so those come from Google's satellite heights of 2023. The monuments have models of their own. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), [...buildings.map(lineOf).filter((l) => l.length > 3), JANTAR_MANTAR]), known = new Set(buildings.filter((b) => b.tags?.height || b.tags?.["building:levels"]));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "39_EPSG_32643_2023_06_30.json", zone: 43 }, box), added = addTops(buildings, at);
  const towers = [];
  for (const b of buildings) if (!known.has(b) && b.tags?.height) {
    const ring = lineOf(b), two = towerIn(ring, parseFloat(b.tags.height), at), top = two?.rest ?? most(ring);
    if (two) towers.push(two.tower);
    if (parseFloat(b.tags.height) > top) b.tags = { ...b.tags, height: String(top) };
  }
  const houses = withoutRocks(withTops(pieces, at).filter((q) => !isTank(q)), await ground(box));
  say(`Left out ${pieces.length - houses.length} rocks, walls and water tanks.`);
  const split = houses.map((q) => { const two = q.m && towerIn(q.ring, q.m, at); if (!two) return slender(q); towers.push(two.tower); return { ...q, m: two.rest, own: true }; });
  say(`Found ${towers.length} towers that stand on part of their outline.`);
  return { added, houses: [...split, ...towers] };
}

// Jaipur, a plain at about 440 m among ridges of the Aravalli, with Amber behind them. `townGround` leaves streets here as they are, because all of it lies above its ceiling: lowering them would cut up to 15 m from the foot of the ridges, and the old city is flat already.
export default {
  box: [26.879, 75.763, 27.009, 75.907], ground, groundSource: GEDTM, hilly: true, calm: true, roofs, joins: true, square: true,
  // Two workshops of 3 and 2 floors are 20 m tall on the map, and the satellite reads 11 and 2 m.
  trueFloors: { w1578358648: 3, w1247652666: 2 },
  // October 20, 2026, after the monsoon and without a cloud.
  greenery: { day: "S2C_MSIL2A_20261020T052841_R105_T43REK_20261020T101804", cover: "ESA_WorldCover_10m_2021_v200_N24E075", source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
