// The Las Vegas Strip after dark: places/us/las-vegas/lights.json. It loads only when someone chooses night.
// The colors of the best-known resorts follow the openly licensed photos listed in SOURCES, and the others are typical. The walls and roofs are the map's own.
// Where each screen hangs is typical, not recorded: they go on the walls that face the Boulevard, and show moving colors, never words or a real sign.
//   BY=your-github-username node site/scripts/art/las-vegas-lights.mjs
import { CANOPY, COLUMNS, spot as mall } from "./fremont.mjs";
import { PLACE as STADIUM, reach as reachOf, rim, roofAt, wall as shell } from "./stadium.mjs";
import { along as read } from "./tools.mjs";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const { cos, sin, PI, hypot, min, max, abs, ceil } = Math, by = process.env.BY;
if (!by) throw new Error("Say whose work this is: BY=your-github-username node site/scripts/art/las-vegas-lights.mjs");
const PLACE = new URL("../../../places/us/las-vegas/", import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, PLACE), "utf8"));
const scene = json("scene.json"), { center: [lat0, lon0] } = json("place.json"), wide = 111320 * cos((lat0 * PI) / 180);
const n = (v, k = 1e6) => Math.round(v * k) / k, spot = ([x, y]) => [n(lat0 + y / 111320), n(lon0 + x / wide)], meters = ([lat, lon]) => [(lon - lon0) * wide, (lat - lat0) * 111320];
const area = (r) => r.reduce((t, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return t + (x * v - u * y); }, 0) / 2;
/** The same number every time. */
const roll = (k) => { const s = sin(k * 12.9898) * 43758.5453; return s - Math.floor(s); };

const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const SOURCES = [
  "5G9A2991_Las_Vegas.jpg", "1_Las_vegas_strip.jpg", "Bellagio_Las_Vegas_Nacht.JPG", "MGM_Grand_by_night.jpg", "Wynn,_Encore_and_Resorts_World_Las_Vegas_at_night.jpg", "Stratosphere_Las_Vegas_Night.jpg",
  "2012.10.05.183114_Mandalay_Bay_Hotel_Las_Vegas_Nevada.jpg", "2012.10.05.190442_New_York_New_York_Hotel_Las_Vegas_Nevada.jpg", "2012.10.05.190625_Excalibur_Hotel_Las_Vegas_Nevada.jpg",
  "2012.09.08.201618_Caesars_Palace_The_Strip_Las_Vegas_Nevada.jpg", "2012.10.05.190354_Reflector_Luxor_Hotel_Las_Vegas_Nevada.jpg", "2018-12_Las_Vegas.png", "Bright_night_lights,_Las_Vegas_(NV,_USA)_(8391655117).jpg", "Las_Vegas_(Nevada,_USA),_The_Strip_--_2012_--_6232.jpg", "Las_Vegas,_Planet_Hollywood.jpg", "2020_New_Years_Eve_on_the_Las_Vegas_Strip.jpg", "Las_Vegas_Strip_2025b.jpg", "Las_Vegas_Strip_2025e.jpg", "Las_Vegas_Strip_2025g.jpg", "The_Cromwell_Las_Vegas_at_Night.jpg", "Resorts_World_Las_Vegas_exterior_and_LED_screen.jpg", "Fontainebleau_Las_Vegas_exterior.jpg", "Circus_Circus_Front_Entrance_Vegas.jpg", "Bellagio_from_Eiffel_Tower_(9177003295).jpg",
].map((f) => COMMONS + f);

/** Every piece of a building with its outline in meters, from contributed shapes where there are some. */
function piecesOf(id) {
  if (existsSync(new URL(`buildings/${id}.json`, PLACE))) { const { sections } = json(`buildings/${id}.json`); if (sections?.length) return sections.map((s) => ({ ring: s.outline.map(meters), base: s.base ?? 0, top: s.top - (s.roof && s.roof !== "flat" ? s.roofHeight ?? 0 : 0) })); }
  const two = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2] / 2, f[i * 2 + 1] / 2]);
  return [...scene.buildings.filter((b) => b[0] === id).map((b) => ({ ring: two(b.slice(2)), base: 0, top: b[1] / 2 })), ...scene.parts.filter((p) => p[9] === id).map((p) => ({ ring: two(p.slice(10)), base: p[1] / 2, top: (p[0] - (p[3] ?? 0)) / 2 }))];
}

// ---- Walls ----

const GOLD = "#ffb54e", AMBER = "#ffae62", CREAM = "#ffd399", IVORY = "#ffe4bf", BULB = "#fff0cf", WHITE = "#e8eeff";
/** [color, strength, look, bulbs around the roof]. */
const WALLS = {
  // Gold from top to bottom, as in the photos from the south.
  w134921373: [GOLD, 1.05, "wall", BULB], w134921371: [GOLD, 0.95, "wall", BULB], w134921379: ["#9fd0d8", 0.5, "wall", BULB],
  w27831697: [AMBER, 0.85, "wall", BULB], w33974140: [GOLD, 0.95, "wall", BULB], w27897921: [GOLD, 0.9, "wall", BULB], w116867081: [AMBER, 0.8, "wall", "#ff9ad5"],
  // Warm cream, with a bright line under the roof.
  w25723909: [CREAM, 0.95, "wall", BULB], r1599958: [CREAM, 0.95, "wall", BULB], w25723910: [CREAM, 0.85, "wall", BULB],
  w134949102: [IVORY, 0.72, "wall", BULB], w134944648: [IVORY, 0.5, "wall", BULB], w1176928048: [IVORY, 0.52, "wall", BULB], w126267789: [IVORY, 0.5, "wall", BULB], w134949402: [IVORY, 0.6, "wall", BULB], w134949098: [IVORY, 0.55, "wall", BULB], w134949101: [IVORY, 0.55, "wall", BULB],
  r7770314: [CREAM, 0.72, "wall", BULB], w30618090: [CREAM, 0.72, "wall", BULB], w111322067: [CREAM, 0.6, "wall", BULB], w30424125: [CREAM, 0.6, "wall", BULB], w180584269: [CREAM, 0.6, "wall", BULB], w43875964: [IVORY, 1, "wall", BULB],
  w33959894: ["#ff8d55", 0.7, "wall", BULB],
  // Thin lines on dark glass: along each floor, or up the wall.
  w205501268: ["#ffc37a", 0.8, "floors", BULB], w27910891: ["#ffc37a", 0.8, "floors", BULB],
  w27858550: [GOLD, 1, "lines", BULB], w116660358: [GOLD, 1, "lines", BULB], w118347176: [GOLD, 1, "lines", BULB], w111380666: [GOLD, 0.75, "lines", GOLD],
  // One strong color.
  w116770006: ["#12e04a", 0.8, "wall", "#c8ff8a"], w116761428: ["#ff4fa0", 0.72, "wall", "#ff8fc8"], w115766962: ["#ff4fa0", 0.55, "wall", "#ff8fc8"], w115766957: ["#ff6aa8", 0.55, "wall", "#ff8fc8"], w61239326: ["#b45cff", 0.7, "wall", "#e0b0ff"],
  w115773426: ["#5f8dff", 0.6, "wall", WHITE], w115771295: ["#c86bff", 0.6, "wall", BULB], w128632721: [AMBER, 0.6, "wall", BULB], w111367828: [AMBER, 0.6, "wall", BULB], w128632722: [AMBER, 0.6, "wall", BULB],
  w134795273: ["#7f6bff", 0.42, "floors", WHITE], w27897905: ["#7f6bff", 0.42, "floors", WHITE], w699020452: ["#6a5cff", 0.8, "lines", "#b9b0ff"],
  // Downtown.
  w316174410: ["#5f86ff", 1, "floors", WHITE], w206151446: [GOLD, 0.7, "wall", BULB], w206291994: ["#ffb27a", 0.42, "wall", "#ff9a5a"], w132157010: ["#ff4a4a", 0.9, "lines", "#ff6a5a"], w699874292: ["#ff9a7a", 0.38, "wall", "#ff7a5a"], w33967431: ["#c79aff", 0.8, "wall", "#ff8ad8"],
  w115661793: ["#ffbe7d", 0.62, "wall", WHITE], r8086330: ["#dfe6ff", 0.52, "wall", "#8fa8ff"], w27831695: ["#8fe3b0", 0.42, "wall", BULB], w118361200: ["#ff5a48", 0.6, "wall", BULB],
  w972129019: ["#ff4038", 0.62, "floors", "#ff6a5c"], w134068318: ["#5aa8ff", 0.5, "lines", WHITE], w134068317: ["#5aa8ff", 0.5, "wall", WHITE], w135332959: ["#ff6fb4", 0.55, "wall", BULB], w135448016: ["#ff5fa8", 0.7, "wall", "#ffb0d8"],
  r5342155: [WHITE, 0.32, "lines", WHITE], w52194829: ["#ffd9a0", 0.35, "floors", BULB], w95223231: [IVORY, 0.45, "wall", BULB], w95223232: [IVORY, 0.45, "wall", BULB], w95223224: [IVORY, 0.45, "wall", BULB], w276427203: [CREAM, 0.42, "wall", BULB], w27897911: [CREAM, 0.42, "wall", BULB],
  w206151446: [GOLD, 0.85, "wall", BULB],
};
const washes = [];
const wash = (ring, base, top, [color, strength, look, crown], more = {}) => washes.push({ outline: ring.map(spot), ...(base && { base: n(base, 10) }), top: n(top, 10), color, strength, ...(look !== "wall" && { look }), ...(crown && { crown }), ...more });
for (const [id, how] of Object.entries(WALLS)) {
  const pieces = piecesOf(id).filter((p) => p.top - p.base > 5 && abs(area(p.ring)) > 60);
  if (!pieces.length) { console.log(`${id} isn't on this map.`); continue; }
  const tall = max(...pieces.map((p) => p.top));
  // A podium gets less light than its tower. On Fremont Street the fronts have their own lights, so a wash would drown them.
  for (const p of pieces) if (p.ring[0][1] < 3800 || p.top > 27) wash(p.ring, p.base, p.top, [how[0], n(how[1] * (p.top < tall * 0.4 ? 0.6 : 1), 100), how[2], how[3]]);
}
// The Stratosphere: a white shaft, a blue pod and a red needle.
for (const p of piecesOf("w135457469").filter((p) => p.top - p.base > 2.5)) wash(p.ring, p.base, p.top, p.base > 275 ? ["#ff1f2a", 1.5, "wall"] : p.top > 235 ? ["#5f7cff", 0.8, "wall"] : ["#dfeeff", 0.95, "wall"]);

// ---- Las Vegas Boulevard ----

/** The middle of the road, from OpenStreetMap, in meters east and north of the map's center. */
const ROAD = [[-884, -5050], [-896, -3450], [-897, -2100], [-888, -1700], [-890, -1400], [-877, -1250], [-847, -1100], [-799, -950], [-753, -850], [-297, 0], [411, 1350], [703, 1900], [787, 2050], [862, 2200]];
const line = ROAD.slice(0, -1).flatMap((a, i) => { const b = ROAD[i + 1], k = ceil(hypot(b[0] - a[0], b[1] - a[1]) / 25); return Array.from({ length: k }, (_, j) => a.map((v, c) => v + ((b[c] - v) * j) / k)); }).concat([ROAD.at(-1)]);
const nearest = ([x, y]) => line.reduce((m, p) => { const d = hypot(p[0] - x, p[1] - y); return d < m.d ? { d, p } : m; }, { d: Infinity });

// The low fronts between the towers: blue, violet, pink and some amber, as they are in the photos from above. Which one has which is typical.
const FRONTS = ["#3f6bff", "#7a4bff", "#ff3fa4", "#1fb6ff", "#b13bff", "#ff9a3c", "#4a5cff", "#ff5f7e"], done = new Set(Object.keys(WALLS));
let front = 0;
for (const [id, base, top, ring] of [...scene.buildings.map((b) => [b[0], 0, b[1] / 2, b.slice(2)]), ...scene.parts.map((p) => [p[9], p[1] / 2, p[0] / 2, p.slice(10)])]) {
  if (top >= 36) continue;
  const r = Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2] / 2, ring[i * 2 + 1] / 2]), close = min(...r.map((p) => nearest(p).d)), [, y] = r[0];
  if (done.has(id) || id === "w27858544" || id === "w976405284" || id === "w135457469" || top - base < 4 || close > 120 || y < -4500 || y > 1100 || abs(area(r)) < 250) continue;
  const north = y > -500, color = FRONTS[Math.floor(roll(++front * 5.3) * FRONTS.length)];
  if (north && roll(front * 9.1) > 0.4) continue;
  wash(r, base, top, [color, n((top > 45 ? 0.4 : 0.72) * (north ? 0.6 : 1), 100), "wall", top > 14 && roll(front * 2.7) > 0.5 ? BULB : undefined]);
}

// Every other tower near the Strip is dark glass with small lit windows.
for (const id of new Set([...scene.buildings.filter((b) => b[1] / 2 >= 36).map((b) => b[0]), ...scene.parts.filter((p) => p[0] / 2 >= 36).map((p) => p[9])])) {
  if (!id || done.has(id) || ["w27858544", "w976405284", "w135457469", "w364846544"].includes(id)) continue;
  for (const p of piecesOf(id)) { const [x, y] = p.ring[0]; if (((nearest([x, y]).d < 1500 && y > -4900 && y < 3000) || hypot(x - 1750, y - 4480) < 800) && p.top - p.base > 6 && abs(area(p.ring)) > 60) wash(p.ring, p.base, p.top, ["#a9bde0", 0.9, "glass"]); }
}

// Screens on the walls along it, most of them where the resorts stand close together.
const PAIRS = [["#ff2f9e", "#5a2bff"], ["#19b9ff", "#1238ff"], ["#ff3b30", "#ffb020"], ["#e9f1ff", "#3f8cff"], ["#ffd23f", "#ff5a1f"], ["#b03bff", "#ff4fc3"], ["#16e0c8", "#1766ff"], ["#ffffff", "#ff2f6e"]];
const screens = [];
let k = 0;
for (const [id, height, ring] of [...scene.buildings.map((b) => [b[0], b[1] / 2, b.slice(2)]), ...scene.parts.filter((p) => !p[1]).map((p) => [p[9], p[0] / 2, p.slice(10)])]) {
  let r = Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2] / 2, ring[i * 2 + 1] / 2]);
  if (area(r) < 0) r = r.reverse();
  if (id === "w27858544" || id === "w976405284" || height < 6) continue;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], long = hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], { d, p } = nearest(m);
    if (long < 6 || d > 130 || m[1] < -4500 || m[1] > 1100) continue;
    const out = [(b[1] - a[1]) / long, -(b[0] - a[0]) / long], face = (out[0] * (p[0] - m[0]) + out[1] * (p[1] - m[1])) / (d || 1);
    // Fewer north of the Wynn, where the resorts thin out.
    if (face < 0.35 || roll(++k) > (m[1] > -500 ? 0.45 : 0.95)) continue;
    const pieces = max(1, Math.round(long / 26));
    for (let j = 0; j < pieces; j++) {
      const share = 0.55 + 0.4 * roll(k * 3 + j), size = min(30, (long / pieces) * share), at = ((j + 0.5) / pieces) * long, on = (t, off = 0.8) => [a[0] + ((b[0] - a[0]) * t) / long + out[0] * off, a[1] + ((b[1] - a[1]) * t) / long + out[1] * off];
      const low = 3.6 + 3 * roll(k * 5 + j), high = min(height - 0.6, low + max(3, min(20, size * (0.4 + 0.9 * roll(k * 7 + j)))));
      if (size < 4 || high - low < 2) continue;
      screens.push({ from: spot(on(at - size / 2)), to: spot(on(at + size / 2)), low: n(low, 10), high: n(high, 10), colors: PAIRS[Math.floor(roll(k * 11 + j) * PAIRS.length)] });
    }
  }
}
// The tall screens that the photos show: Resorts World's west side, and the top of the Cosmopolitan.
const tallScreen = (id, from, to, low, high, colors) => {
  const { ring } = piecesOf(id).sort((p, q) => q.top - p.top)[0], r = area(ring) < 0 ? [...ring].reverse() : ring;
  const [a, b] = r.map((a, i) => [a, r[(i + 1) % r.length]]).sort((p, q) => hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) - hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]))[0], long = hypot(b[0] - a[0], b[1] - a[1]), out = [((b[1] - a[1]) / long) * 0.9, (-(b[0] - a[0]) / long) * 0.9];
  screens.push({ from: spot(a.map((v, c) => v + (b[c] - v) * from + out[c])), to: spot(a.map((v, c) => v + (b[c] - v) * to + out[c])), low, high, colors });
};
tallScreen("w972129019", 0.25, 0.75, 95, 165, ["#3f5cff", "#e9f1ff"]);
tallScreen("w134795273", 0.1, 0.9, 170, 183, ["#dfe6ff", "#8f7bff"]);

// ---- The signs, each where the photos show it ----

const cells = JSON.parse(readFileSync(new URL("las-vegas-signs.json", import.meta.url), "utf8")), signs = [], pylons = [];
/** Hangs a name between two spots, seen from the side where `a` is on the left. */
const hang = (name, a, b, low, high) => signs.push({ from: spot(a), to: spot(b), low: n(low, 10), high: n(high, 10), cell: cells[name].at });
/** The outer walls of a building's tall pieces. */
const wallsOf = (id, share = 0.72) => { const pieces = piecesOf(id).filter((p) => p.top - p.base > 5), tall = max(...pieces.map((p) => p.top)); return pieces.filter((p) => p.top > tall * share).flatMap(({ ring, top }) => { const r = area(ring) < 0 ? [...ring].reverse() : ring; return r.map((a, i) => { const b = r[(i + 1) % r.length], long = hypot(b[0] - a[0], b[1] - a[1]) || 1; return { a, b, long, top, out: [(b[1] - a[1]) / long, -(b[0] - a[0]) / long] }; }); }); };
/** A sign on the wall that looks most nearly in a compass direction. `above` stands it on the roof, `at` moves it along the wall from 0 to 1, and `down` lowers it. */
function onWall(id, name, dir, high, { above = false, at = 0.5, down = 1.4, share, fit = 0.92 } = {}) {
  if (!piecesOf(id).length) return console.log(`No wall for ${name}.`);
  const d = [sin((dir * PI) / 180), cos((dir * PI) / 180)], w = wallsOf(id, share).map((q) => ({ ...q, worth: (q.out[0] * d[0] + q.out[1] * d[1]) ** 3 * min(q.long, 60) * (q.top / 100) })).sort((p, q) => q.worth - p.worth)[0], tall = min(high, (w.long * (above ? 1.15 : fit)) / cells[name].aspect), size = tall * cells[name].aspect, mid = max(size / 2, min(w.long - size / 2, w.long * at)), on = (t) => [0, 1].map((c) => w.a[c] + ((w.b[c] - w.a[c]) * t) / w.long + w.out[c] * (above ? -0.6 : 0.9)), low = above ? w.top + 0.5 : w.top - down - tall;
  // In front of whatever part of the building sticks out there.
  const ends = [on(mid - size / 2), on(mid + size / 2)], blocks = above ? [] : piecesOf(id).filter((p) => p.top > low && p.base < low + tall), within = (r, x, y) => r.reduce((odd, a, i) => { const b = r[(i + 1) % r.length]; return a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !odd : odd; }, false);
  let push = 0; while (push < 12 && blocks.some((p) => Array.from({ length: 41 }, (_, i) => i / 40).some((t) => within(p.ring, ends[0][0] + (ends[1][0] - ends[0][0]) * t + w.out[0] * push, ends[0][1] + (ends[1][1] - ends[0][1]) * t + w.out[1] * push)))) push += 0.5;
  const [a, b] = ends.map((e) => e.map((v, c) => v + w.out[c] * (push ? push + 0.6 : 0)));
  hang(name, a, b, low, low + tall);
}
const EAST_SIDE = 270, WEST_SIDE = 90;
for (const [id, name, dir, high, more] of [
  // Planet Hollywood's white letters stand on the roof, and red discs hang below its corners.
  ["w134921373", "hollywood", 300, 9, { above: true }], ["w134921373", "planet", 20, 9, { above: true }], ["w134921373", "hollywood", 200, 9, { above: true }],
  ["w205501268", "wynn", 290, 15, { above: true, at: 0.8 }], ["w205501268", "wynn", 110, 15, { above: true, at: 0.2 }], ["w27910891", "encore", 300, 14, { above: true, at: 0.8 }], ["w27910891", "encore", 190, 14, { above: true, at: 0.3 }], ["w27910891", "encore", 20, 13, { above: true }],
  ["r7770314", "venetian", EAST_SIDE, 6], ["r7770314", "venetian", 190, 6], ["w30618090", "venetian", EAST_SIDE, 7], ["w30618090", "venetian", 180, 7], ["w30424125", "palazzo", 280, 8], ["w30424125", "palazzo", 190, 8],
  ["w33959894", "treasure", 110, 7, { above: true }], ["w33959894", "treasure", 200, 7, { above: true }],
  ["w116761428", "flamingo", EAST_SIDE, 14, { at: 0.3, down: 3 }], ["w116761428", "flamingo", 190, 14, { at: 0.4, down: 3 }], ["w61239326", "vanderpump", EAST_SIDE, 9, { down: 2 }], ["w61239326", "vanderpump", 190, 9, { down: 2 }],
  ["w116867081", "horse", EAST_SIDE, 7, { above: true }], ["w116867081", "horse", 350, 7, { above: true }], ["w115773426", "linq", EAST_SIDE, 8, { down: 2 }], ["w115773426", "linq", 190, 8, { down: 2 }], ["w115771295", "harrahs", EAST_SIDE, 8, { above: true }],
  ["w1176928048", "caesars", WEST_SIDE, 10, { down: 4, fit: 0.98 }], ["w1176928048", "caesarsWide", 180, 7.5, { down: 3 }], ["w134944648", "caesars", WEST_SIDE, 10, { down: 4, fit: 0.98 }], ["w134944648", "caesarsWide", 0, 9, { down: 4, at: 0.8 }], ["w134944648", "caesarsWide", 200, 8, { down: 3 }], ["w126267789", "caesarsWide", 180, 7.5, { down: 3 }],
  ["w134795273", "cosmo", WEST_SIDE, 9, { above: true }], ["w134795273", "cosmo", 180, 9, { above: true }], ["w27897905", "cosmopolitan", WEST_SIDE, 4.5, { above: true }], ["w27897905", "cosmopolitan", 0, 4.5, { above: true }],
  ["w27831695", "park", WEST_SIDE, 7, { down: 2 }], ["w27831695", "park", 180, 7, { down: 2 }], ["w116770006", "mgm", EAST_SIDE, 11, { above: true }], ["w116770006", "mgm", 190, 11, { above: true }], ["w116770006", "mgm", 0, 10, { above: true }],
  ["w27858550", "mandalay", WEST_SIDE, 8, { down: 1 }], ["w27858550", "mandalay", 0, 8, { down: 1 }], ["w27858550", "mandalay", 200, 8, { down: 1 }], ["w118347176", "w", WEST_SIDE, 11, { down: 2 }], ["w118347176", "w", 0, 11, { down: 2 }], ["r8086330", "excalibur", WEST_SIDE, 7, { down: 2 }], ["r8086330", "excalibur", 180, 7, { down: 2 }],
  ["w52194829", "waldorf", WEST_SIDE, 4, { down: 2 }], ["w52194829", "waldorf", 180, 4, { down: 2 }], ["r5342155", "elara", EAST_SIDE, 6, { above: true }], ["r5342155", "elara", 180, 6, { above: true }], ["w111380666", "trump", WEST_SIDE, 13, { down: 3 }], ["w111380666", "trump", 180, 13, { down: 3 }], ["w111380666", "trump", 0, 13, { down: 3 }],
  // Resorts World's three hotels each have their own name along the roof.
  ["w972129019", "resorts", 200, 9, { at: 0.2, down: 3 }], ["w972129019", "hilton", 200, 7, { at: 0.85, down: 3 }], ["w972129019", "crockfords", 110, 4.5, { at: 0.2, down: 3 }], ["w972129019", "conrad", 110, 5, { at: 0.88, down: 3 }], ["w972129019", "resorts", 20, 9, { down: 3 }],
  ["w134068318", "fontainebleau", EAST_SIDE, 4.5, { down: 7 }], ["w134068318", "fontainebleau", 200, 4.5, { down: 7 }], ["w135332959", "circus", 110, 6, { down: 2 }], ["w135332959", "circus", 200, 6, { down: 2 }], ["w135332959", "circusTall", 200, 34, { at: 0.06, down: 3 }], ["w118361200", "oyo", EAST_SIDE, 8, { down: 2 }], ["w118361200", "oyo", 180, 8, { down: 2 }], ["w206151446", "nugget", 180, 6, { above: true }], ["w206151446", "nugget", 0, 6, { above: true }],
]) onWall(id, name, dir, high, more);

/** The marquees along the Boulevard: how far up the road, on which side, how far from its middle, and the boxes, names and screens they are made of. Both faces show the same to traffic each way. */
function marquee(y, off, boxes, names = [], shows = [], turnBy = 0) {
  const i = line.reduce((b, p, k) => (abs(p[1] - y) < abs(line[b][1] - y) ? k : b), 1), a = line[max(0, i - 1)], b = line[min(line.length - 1, i + 1)], road = Math.atan2(b[0] - a[0], b[1] - a[1]) + (turnBy * PI) / 180, at = [line[i][0] + off * cos(road), line[i][1] - off * sin(road)];
  pylons.push({ at: spot(at), turn: n((road * 180) / PI, 10), boxes });
  for (const q of [1, -1]) {
    // Facing up the road (1) or down it (-1): what is left for whoever looks at it.
    const ahead = [sin(road) * q, cos(road) * q], left = [ahead[1], -ahead[0]], to = (u, v) => [at[0] + left[0] * -u * -1 + ahead[0] * v, at[1] + left[1] * -u * -1 + ahead[1] * v];
    for (const { name, x = 0, d, low, high } of names) {
      // A name stays inside the part of the sign that it hangs on.
      const mid = (low + high) / 2, wide = (high - low) * cells[name].aspect, room = (boxes.find((b) => b.low <= mid && b.high >= mid)?.w ?? Infinity) * 0.92, k = min(1, room / wide), w = wide * k, half = ((high - low) / 2) * k;
      if (k < 1 && q > 0) console.log(`${name} is ${Math.round(k * 100)}% as large, to fit its sign`);
      hang(name, to(-x + w / 2, d / 2 + 0.25), to(-x - w / 2, d / 2 + 0.25), mid - half, mid + half);
    }
    for (const { x = 0, w, d, low, high, colors } of shows) screens.push({ from: spot(to(-x + w / 2, d / 2 + 0.2)), to: spot(to(-x - w / 2, d / 2 + 0.2)), low, high, colors });
  }
}
const TAN = "#cdb58c", BLACK = "#101014", STONE = "#d9cbb0";
// Bellagio's bell tower, with its name in gold and the round O of its show.
marquee(-2088, -34, [{ w: 13, d: 7, low: 0, high: 13, color: TAN, glow: 0.75 }, { w: 11, d: 6, low: 13, high: 27, color: TAN, glow: 0.95 }, { w: 12.4, d: 7, low: 27, high: 28.2, color: STONE, glow: 1.3 }, { w: 6, d: 6, low: 28.2, high: 37, color: TAN, glow: 1.15 }, { w: 7, d: 7, low: 37, high: 38, color: STONE, glow: 1.4 }, { w: 4, d: 4, low: 38, high: 42, color: "#e0c890", glow: 1.4 }], [{ name: "bellagio", d: 6, low: 23.6, high: 25.4 }], [{ w: 9.4, d: 6.1, low: 13.8, high: 22.6, colors: ["#0b1f5c", "#050a24"] }, { w: 10, d: 7, low: 4, high: 11.5, colors: ["#ff2f6e", "#5a2bff"] }]);
// Caesars Palace: a temple front on columns over its screens.
marquee(-1470, -36, [{ w: 19, d: 5, low: 0, high: 4, color: STONE, glow: 0.7 }, { w: 17, d: 3, low: 4, high: 20, color: "#e9e2d2", glow: 0.5 }, ...[-8, -2.7, 2.7, 8].map((x) => ({ x, w: 1.3, d: 1.6, low: 20, high: 26, color: STONE, glow: 1.2 })), { w: 20, d: 4.6, low: 26, high: 34.5, color: STONE, glow: 0.85 }, { w: 21, d: 5.2, low: 34.5, high: 35.5, color: "#efe6d0", glow: 1.4 }, { w: 14, d: 4.6, low: 35.5, high: 37.6, color: STONE, glow: 1.1 }, { w: 7, d: 4.6, low: 37.6, high: 39.4, color: STONE, glow: 1.1 }], [{ name: "caesars", d: 4.6, low: 26.8, high: 33.8 }], [{ w: 15.6, d: 3, low: 5, high: 19, colors: ["#f4f7ff", "#ff3b30"] }]);
marquee(-1575, 38, [{ w: 7, d: 4, low: 0, high: 15, color: "#e9a9c4", glow: 0.7 }, { w: 15, d: 3.4, low: 15, high: 24, color: "#5b1238", glow: 0.35 }], [{ name: "flamingo", d: 3.4, low: 17, high: 22.4 }], [{ w: 6, d: 4, low: 4, high: 14, colors: ["#ff4fa6", "#ffb020"] }]);
marquee(-1735, 36, [{ w: 11, d: 5, low: 0, high: 46, color: "#1b1430", glow: 0.25 }, { x: -7.4, w: 4, d: 5, low: 8, high: 46, color: "#5a0f1c", glow: 0.6 }], [{ name: "horseshoe", x: -7.4, d: 5, low: 10, high: 44.5 }], [{ w: 9.6, d: 5, low: 24, high: 44, colors: ["#2f5bff", "#ffd23f"] }, { w: 9.6, d: 5, low: 8, high: 22, colors: ["#e9f1ff", "#b03bff"] }]);
marquee(-2205, 38, [{ w: 9, d: 5, low: 0, high: 40, color: "#2a1638", glow: 0.3 }], [{ name: "planet", d: 5, low: 34.6, high: 37.1 }, { name: "hollywood", d: 5, low: 32, high: 33.55 }], [{ w: 8, d: 5, low: 17, high: 29, colors: ["#ff2f9e", "#5a2bff"] }, { w: 8, d: 5, low: 4.5, high: 16, colors: ["#19b9ff", "#e9f1ff"] }]);
// Aria's black slab at Harmon Avenue.
marquee(-2440, -42, [{ w: 14, d: 3.2, low: 0, high: 76, color: BLACK, glow: 0.05 }], [{ name: "aria", d: 3.2, low: 66.8, high: 70 }], [{ w: 11.6, d: 3.2, low: 10, high: 62, colors: ["#e01e2c", "#2a0a4a"] }]);
marquee(-3165, -40, [{ w: 16, d: 7, low: 0, high: 44, color: "#1f3a34", glow: 0.35 }, { w: 14, d: 6, low: 44, high: 57, color: "#16302b", glow: 0.35 }, { w: 9, d: 5, low: 57, high: 62, color: "#1f3a34", glow: 0.5 }, { w: 4, d: 3, low: 62, high: 68, color: "#2b5048", glow: 0.8 }, { w: 0.9, d: 0.9, low: 68, high: 80, color: "#ff5a48", glow: 1.6 }], [{ name: "newyork", d: 6, low: 46.8, high: 54.4 }], [{ w: 14, d: 7, low: 27, high: 42, colors: ["#ffd23f", "#ff2f6e"] }, { w: 14, d: 7, low: 9, high: 25, colors: ["#19b9ff", "#1238ff"] }]);
marquee(-3070, 42, [{ w: 17, d: 6, low: 0, high: 58, color: "#0f4a2a", glow: 0.75 }, { w: 18, d: 7, low: 58, high: 60, color: "#ffd24a", glow: 1.3 }], [{ name: "mgm2", d: 6, low: 48.6, high: 55.6 }], [{ w: 14.6, d: 6, low: 28, high: 45.5, colors: ["#12e04a", "#ffd23f"] }, { w: 14.6, d: 6, low: 8, high: 26, colors: ["#ff3b30", "#e9f1ff"] }]);
marquee(-3440, -40, [{ w: 11, d: 5, low: 0, high: 32, color: "#e4e0d6", glow: 0.6 }, { w: 12, d: 6, low: 32, high: 33.4, color: "#c51d28", glow: 1 }], [{ name: "excalibur", d: 5, low: 28.6, high: 30.4 }], [{ w: 9.4, d: 5, low: 9, high: 27, colors: ["#ffd23f", "#2f5bff"] }]);
marquee(-3780, -40, [{ w: 13, d: 5.5, low: 0, high: 41, color: TAN, glow: 0.7 }, { w: 14.4, d: 6.6, low: 41, high: 43, color: STONE, glow: 1.1 }], [{ name: "luxor", d: 5.5, low: 34, high: 38.4 }], [{ w: 10.6, d: 5.5, low: 20, high: 32.4, colors: ["#ff2430", "#ffb020"] }, { w: 10.6, d: 5.5, low: 6, high: 18, colors: ["#1238ff", "#050a24"] }]);
marquee(-4260, -42, [{ w: 14, d: 6, low: 0, high: 40, color: "#a88f66", glow: 0.7 }, { w: 15.4, d: 7, low: 40, high: 42, color: STONE, glow: 1.1 }], [{ name: "mandalay2", d: 6, low: 31, high: 38.4 }], [{ w: 12, d: 6, low: 18.5, high: 29, colors: ["#19b9ff", "#e9f1ff"] }, { w: 12, d: 6, low: 5, high: 17, colors: ["#ffd23f", "#ff2f6e"] }]);
marquee(-640, -36, [{ w: 11, d: 5, low: 0, high: 45, color: "#3a1512", glow: 0.35 }], [{ name: "ti", d: 5, low: 35.5, high: 43 }], [{ w: 9.6, d: 5, low: 8, high: 33.5, colors: ["#ff5a1f", "#ffd23f"] }]);
marquee(-820, 34, [{ w: 12, d: 5, low: 0, high: 38, color: STONE, glow: 0.8 }], [{ name: "venetian", d: 5, low: 34.4, high: 36.2 }], [{ w: 10.4, d: 5, low: 6, high: 33, colors: ["#b03bff", "#ffd23f"] }]);
// Wynn and Encore: a white screen under a bronze oval.
for (const [y, name] of [[-330, "wynn"], [40, "encore"]]) marquee(y, 38, [{ w: 11, d: 3.6, low: 0, high: 37, color: "#6b4a30", glow: 0.35 }, { w: 14, d: 4, low: 37, high: 46, color: "#7a5232", glow: 0.55 }], [{ name, d: 4, low: 38.6, high: 44.6 }], [{ w: 9.4, d: 3.6, low: 3, high: 36, colors: ["#ffffff", "#cfe2ff"] }]);
marquee(420, -36, [{ w: 16, d: 4, low: 0, high: 7, color: "#c51d28", glow: 0.9 }, { w: 16, d: 4, low: 7, high: 34, color: BLACK, glow: 0.1 }, { w: 16, d: 4, low: 34, high: 43, color: "#c51d28", glow: 0.9 }], [{ name: "resorts", d: 4, low: 36, high: 41.4 }, { name: "conrad", d: 4, low: 2.4, high: 4.8 }], [{ w: 14, d: 4, low: 8, high: 33, colors: ["#ff2f6e", "#5a2bff"] }]);
marquee(905, -40, [{ w: 6, d: 4, low: 0, high: 16, color: "#c9307a", glow: 0.7 }, { w: 17, d: 3.6, low: 16, high: 31, color: "#13225e", glow: 0.4 }], [{ name: "circusSign", d: 3.6, low: 20, high: 26.5 }], [{ w: 14, d: 4, low: 5, high: 14, colors: ["#ff5fa8", "#ffd23f"] }]);
marquee(830, 40, [{ w: 12, d: 4, low: 0, high: 48, color: "#0c2130", glow: 0.2 }], [{ name: "fontainebleau", d: 4, low: 45.2, high: 46.5 }], [{ w: 10.8, d: 4, low: 5, high: 44, colors: ["#38e0ff", "#0a4bd0"] }]);

// ---- Landmarks ----

const circle = (x, y, r, count) => Array.from({ length: count }, (_, i) => [x + r * cos((i / count) * 2 * PI), y + r * sin((i / count) * 2 * PI)]);
const bulbs = [];
// The High Roller's rim, whose colors go around. Its middle, its size and the way it faces are those of its model.
{
  const [x, y] = meters([36.11768, -115.168142]), wheel = json("models/high-roller.json"), at = [];
  const points = []; for (let i = 0, p = [0, 0, 0]; i < wheel.corners.length; i += 3) { p = p.map((v, c) => v + wheel.corners[i + c]); points.push(p.map((v) => v / 10)); }
  const lit = wheel.faces.find((f) => f[1] === "lit").slice(2).map((i) => points[i]), HUB = 88.35, R = 72;
  // The rim lies in one upright plane, whose direction is the longest one its points spread along.
  const sum = (f) => lit.reduce((t, [e, , north]) => t + f(e, north), 0), turn = 0.5 * Math.atan2(2 * sum((e, m) => e * m), sum((e, m) => e * e - m * m)), u = [cos(turn), sin(turn)];
  for (let i = 0; i < 168; i++) { const a = (i / 168) * 2 * PI; const [la, lo] = spot([x + u[0] * R * sin(a), y + u[1] * R * sin(a)]); at.push([la, lo, n(HUB + R * cos(a), 10)]); }
  bulbs.push({ at, colors: ["#ff5fc8", "#8f6bff", "#4fb4ff", "#e8eeff"], size: 7 });
}
// The Eiffel Tower's own bulbs, on corners of its model.
{
  const tower = json("models/eiffel-tower.json"), [x, y] = meters(tower.at), at = [];
  for (let i = 0, p = [0, 0, 0]; i < tower.corners.length; i += 3) { p = p.map((v, c) => v + tower.corners[i + c]); if (roll(i * 0.37) < 0.24) at.push([...spot([x + p[0] / 10, y + p[2] / 10]), n(max(0.3, p[1] / 10), 10)]); }
  bulbs.push({ at, colors: ["#ffcf73", "#ffb23a"], size: 1.7 });
}
// Dashes down the four edges of Luxor, and its beam.
const [luxor] = piecesOf("w27858544"), peak = [0, 1].map((c) => luxor.ring.reduce((t, p) => t + p[c], 0) / luxor.ring.length);
bulbs.push({ at: luxor.ring.flatMap((c) => Array.from({ length: 44 }, (_, i) => i).filter((i) => i % 4 < 3).map((i) => { const t = i / 44, [la, lo] = spot(c.map((v, q) => v + (peak[q] - v) * t)); return [la, lo, n(106.7 * t + 0.8, 10)]; })), colors: ["#f2f5ff"], size: 4 });
const beams = [{ at: spot(peak), base: 105, high: 2200, wide: 9, color: "#8fb2ff" }];
const balls = [{ at: spot([0, 1].map((c) => { const { ring } = piecesOf("w976405284").at(-1); return ring.reduce((t, p) => t + p[c], 0) / ring.length; })), middle: 33.2, radius: 80.6, colors: ["#1f3bff", "#ff2fa8", "#12d6ff", "#ff8a1f"], faces: ["smile", "love", "cool", "jackpot", "wink", "boom", "party", "alien", "rocker", "cowboy", "melt", "sleep"] }];
// The balloon in front of Paris, on its round base of screens, with its name on all four sides.
const balloon = [-856, -2071], balloons = [{ at: spot(balloon), middle: 42, radius: 11.8, skin: "#1c3fb8", seams: "#ffd65a" }];
for (let k = 0; k < 4; k++) { const a = (k / 4) * 2 * PI + 0.2, c = [cos(a), sin(a)], w = 5.2 * cells.paris.aspect; hang("paris", [0, 1].map((q) => balloon[q] + c[q] * 12.2 + [c[1], -c[0]][q] * w / 2), [0, 1].map((q) => balloon[q] + c[q] * 12.2 - [c[1], -c[0]][q] * w / 2), 39.4, 44.6); }
for (let k = 0; k < 8; k++) { const [a, b] = [k, k + 1].map((v) => (v / 8) * 2 * PI), p = (t) => [balloon[0] + 8.3 * cos(t), balloon[1] + 8.3 * sin(t)]; screens.push({ from: spot(p(a)), to: spot(p(b)), low: 5, high: 17, colors: k % 2 ? ["#ff2f9e", "#2f5bff"] : ["#2f5bff", "#ffd23f"] }); }
// Bellagio's fountains: a long curve and a ring in the lake. The pattern is typical, not recorded.
const jets = [
  ...Array.from({ length: 110 }, (_, i) => { const t = i / 109; return { at: spot([-962 - 26 * sin(t * PI), -2030 + 225 * t]), high: i % 8 === 4 ? 62 : 26 }; }),
  ...circle(-1012, -1918, 24, 44).map((p) => ({ at: spot(p), high: 34 })), { at: spot([-1012, -1918]), high: 74 },
];

// Bellagio's lake mirrors everything around it, and the pools of the resorts are lit from inside.
const two2 = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2] / 2, f[i * 2 + 1] / 2]), lakes = [];
for (const w of scene.water) { const r = two2(w), size = abs(area(r)), { d } = nearest(r[0]); if (r[0][1] < -4700 || r[0][1] > 1200) continue; if (size > 12_000 && d < 260) lakes.push({ outline: r.map(spot), colors: ["#ffb347", "#4fc3d8"] }); else if (size > 60 && size < 6000 && d < 750) lakes.push({ outline: r.map(spot), colors: ["#1fd8e8", "#2a8bff"], lit: true }); }
const glitter = { colors: ["#ffb866", "#ffa348", "#ffd9a0", "#fff1dc", "#ff8c3a", "#e8f1ff", "#ff5a4a", "#7dffb0", "#7fb4ff"], most: 60_000 };

const streets = [{ line: line.filter((_, i) => i % 2 === 0 || i === line.length - 1).map(spot), wide: 84, colors: ["#1d140f", "#181219", "#141222", "#1e111a"], lanes: 3 }];
// ---- Fremont Street and the stadium ----

const panels = [], strings = [], five = (v) => Math.round(v * 1e6) / 1e6, up2 = (v) => n(v, 100), tidy = ([la, lo], up) => [five(la), five(lo), up2(up)];
/** A screen from rows of spots. */
const panel = (rows, wide, high, shows, more = {}) => panels.push({ points: rows.flat(), cols: rows[0].length, wide: up2(wide), high: up2(high), shows, ...more });
{
  const { from, to, mid, half, curve } = CANOPY, across = Array.from({ length: 13 }, (_, j) => half - (j / 12) * half * 2), lift = (d) => read(curve, abs(d)) - 1.6, long = across.slice(1).reduce((t, d, i) => t + hypot(d - across[i], lift(d) - lift(across[i])), 0);
  panel(across.map((d) => Array.from({ length: 32 }, (_, i) => tidy(mall(from + ((to - from) * i) / 31, mid + d), lift(d)))), to - from, long, ["words", "nebula", "chevrons", "sky", "suits", "petals", "ribbons", "bubbles"], { hold: 13, words: cells.viva.at });
  // Circa's curved wall, the slot machine's own screen, and the one at the way in.
  const flat = (p, w, low, high, shows, more) => panel([low, high].map((u) => [-w / 2, w / 2].map((x) => p(x, u))), w, high - low, shows, more);
  flat((x, u) => tidy(mall(50 + x, 8.6 - 0.62), u), 90, 6, 21.4, ["ribbons", "nebula"], { hold: 17, power: 0.42 });
  flat((x, u) => tidy(mall(501 - 0.5, -6 - x), u), 10, 6.2, 11.8, ["suits", "chevrons"], { hold: 9 });
  flat((x, u) => tidy(mall(-1.5 - 0.15, mid - x), u), 11, 1.6, 7.9, ["sky", "suits"], { hold: 10 });
  for (const [k, [t, c]] of COLUMNS.entries()) for (const w of [-1, 1]) { const a = [t + w * 1.1, c - w * 0.9], b = [t + w * 1.1, c + w * 0.9]; screens.push({ from: mall(...a), to: mall(...b), low: 2.8, high: 7, colors: [["#5a2bff", "#ff2f9e"], ["#19b9ff", "#ffd23f"], ["#ff5a1f", "#b03bff"], ["#12e0a0", "#2f5bff"]][(k + (w > 0 ? 1 : 0)) % 4], quiet: true }); }
  // Bulbs that run along every awning and sign.
  const G = ["#ffd98a", "#fff1d0", "#ffb84a"], R = ["#ff5a3a", "#ffd98a", "#ff8a3a"], run = (t0, t1, s, u, colors = G, step = 0.5) => strings.push({ line: [tidy(mall(t0, s), u), tidy(mall(t1, s), u)], step, size: 0.15, colors });
  for (const u of [3.65, 4.4]) { run(243, 325, -12.2, u); run(356, 444, -12.8, u, R); run(4, 50, -12.4, u, R); run(121, 199, 4.05, u); run(236, 330, 2.5, u, R); } run(52, 190, -14.5, 11.95); run(52, 190, -14.7, 4.3); run(5, 95, 5.0, 4.5); run(5, 95, 7.6, 21.9, ["#cfe2ff", "#ffffff", "#8fb4ff"]); for (const [t, w] of [[354, 16], [372, 15], [389, 16], [405, 13], [420, 14], [437, 15]]) run(t - w / 2, t + w / 2, 2.75, 3.6, ["#ff8ad0", "#fff1d0", "#8affea"]);
}
const stadium = (a, h, out) => { const [x, y, z] = shell(a, h, out); return tidy([STADIUM[0] - z / 111_320, STADIUM[1] + x / (111_320 * cos((36.13 * PI) / 180))], y); }, foot = STADIUM;
{
  const wallOf = (m, low, high, half0, half1, rows, cols) => Array.from({ length: rows }, (_, j) => { const h = low + ((high - low) * j) / (rows - 1), w = half0 + ((half1 - half0) * j) / (rows - 1); return Array.from({ length: cols }, (_, i) => stadium(m - w + (2 * w * i) / (cols - 1), h, 0.45)); });
  panel(wallOf(-14, 0.2, 0.69, 20, 13.5, 7, 19), 82, 25, ["shards", "ribbons", "shards", "nebula"], { hold: 12, foot, words: cells.vegas.at, power: 1.05 });
  panel(wallOf(60, 0.33, 0.8, 20.6, 20.6, 7, 21), 105, 22, ["stands"], { foot, add: true, power: 0.9 });
  // The clear roof glows from the lights over the field.
  panel(Array.from({ length: 19 }, (_, j) => Array.from({ length: 19 }, (_, i) => { const [u, v] = [i / 9 - 1, j / 9 - 1], x = u * Math.sqrt(1 - (v * v) / 2), y = v * Math.sqrt(1 - (u * u) / 2), a = ((Math.atan2(y, x) * 180) / PI + 360) % 360, f = hypot(x, y) * 0.675, r = reachOf(a) * f; return tidy([STADIUM[0] + (r * Math.sin((a * PI) / 180)) / 111_320, STADIUM[1] + (r * cos((a * PI) / 180)) / (111_320 * cos((36.13 * PI) / 180))], roofAt(a, f) + 0.5); })), 190, 190, ["glow"], { foot, add: true, power: 0.95 });
}
const street = { from: mall(-2, CANOPY.mid), to: mall(446, CANOPY.mid), half: 12.3, high: 24, panel: 0, left: ["#3f6bff", "#5a86ff", "#ffb08a", "#1fd0b8", "#25d8c0", "#ff5a4a", "#ff3a22", "#ff5a22", "#ff4a2a", "#ff5fc8", "#38e0d0", "#ffb84a"], right: ["#ffc45a", "#ffcf6a", "#ffd68a", "#ffd98a", "#ffcf7a", "#ffc860", "#ff8a2a", "#ff9a3a", "#ff7a2a", "#ff2f3a", "#ff3a5a", "#ff4a3a"] };

const lights = { by, sources: SOURCES, notes: "The colors of Paris, Planet Hollywood, Bellagio, Caesars Palace, the Venetian, MGM Grand, Mandalay Bay, Luxor, New York-New York, Excalibur, Wynn, the Cosmopolitan, the Flamingo and the Stratosphere follow the photos, some of which are years old. Those of the other hotels and of the low fronts are typical, not recorded. The signs follow photos in their words, kind of letters, colors and place, but are set in openly licensed fonts and leave out pictures that belong to a hotel. How wide and tall each marquee is, the place, size and color of each screen, the pattern of the fountains, the lights of the city around and the faces on the Sphere are typical, not recorded.", washes, screens, board: "lights-signs.webp", signs, pylons, balloons, lakes, glitter, panels, strings, mall: street, bulbs, streets, beams, balls, jets };
writeFileSync(new URL("lights.json", PLACE), JSON.stringify(lights));
console.log(`${washes.length} walls, ${screens.length} screens, ${signs.length} signs, ${pylons.length} marquees, ${bulbs.reduce((t, b) => t + b.at.length, 0)} bulbs, ${jets.length} fountains: ${Math.round(JSON.stringify(lights).length / 1024)} KB.`);
