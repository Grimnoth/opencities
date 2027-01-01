// Draws Calpe's Oceanic, Suitopía, two more hotels, the Plaza Central mall and the gas stations as simple sections: node site/scripts/art/calpe-buildings.mjs
// Outlines are OpenStreetMap's, in calpe-buildings.json. Heights and most details are estimates, as each file's notes say.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const folder = join(import.meta.dirname, "../../../places/es/calpe/buildings");
mkdirSync(folder, { recursive: true });
const map = JSON.parse(readFileSync(new URL("calpe-buildings.json", import.meta.url), "utf8"));
const round = (n) => Math.round(n * 1e6) / 1e6, by = "journeysbyjoke", osm = (w) => `https://www.openstreetmap.org/way/${w}`;
/** Spain's official aerial photo, which shows the roofs. */
const PNOA = "https://www.ign.es/wms-inspire/pnoa-ma";
const save = (id, name, shapeSources, notes, sections) => {
  writeFileSync(join(folder, `${id}.json`), `${JSON.stringify({ id, name, by, shapeSources, notes, sections }, null, 1)}\n`);
  console.log(`${id} ${name}: ${sections.length} sections`);
};
/** Meters along and across a straight front, from one of its corners. */
const frame = ([lat, lon], [lat2, lon2]) => {
  const kx = 111320 * Math.cos((lat * Math.PI) / 180), dx = (lon2 - lon) * kx, dy = (lat2 - lat) * 111320, long = Math.hypot(dx, dy), [c, s] = [dx / long, dy / long];
  return { long, at: (u, v) => [round(lat + (u * s + v * c) / 111320), round(lon + (u * c - v * s) / kx)], of: ([a, b]) => { const x = (b - lon) * kx, y = (a - lat) * 111320; return [x * c + y * s, y * c - x * s]; } };
};
const arc = (cu, cv, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [cu + r * Math.cos(a), cv + r * Math.sin(a)]; });
const box = (u, v, u2, v2) => [[u, v], [u2, v], [u2, v2], [u, v2]];

/** The Oceanic, whose long front with seventeen pairs of glass bays and balconies faces the beach. */
{
  const RED = "#ab4f40", CREAM = "#ead7a4", GLASS = "#4c5a62", RAIL = "#43302c", WHITE = "#e9e5dc";
  const f = frame([38.6419532, 0.0560005], [38.642045, 0.0567823]), L = f.long, N = 17, START = 4.2, W = (L - START - 0.4) / N, GROUND = 3.6, FLOOR = 2.9, FLOORS = 7, ROOF = GROUND + FLOORS * FLOOR, TOWER = ROOF + 4.4, BACK = 11.3, out = [];
  const put = (ring, base, top, wall, windows = "none", roofColor = wall) => out.push({ outline: ring.map(([u, v]) => f.at(u, v)), ...(base && { base: Math.round(base * 100) / 100 }), top: Math.round(top * 100) / 100, wall, windows, roof: "flat", roofColor });
  // Shops along the promenade, and the low wing at the back.
  put(box(0, 0, L, BACK), 0, GROUND, WHITE, "glass");
  put([[L - 7.2, BACK], [L - 7.2, BACK + 4.2], [L + 4.2, BACK + 4.2], [L + 4.2, BACK + 1.8], [L - 1, BACK + 1.8], [L - 1, BACK]], 0, GROUND, WHITE);
  // The flats stand back behind the balconies, and look out at the back too.
  put(box(0, 1.5, L, BACK), GROUND, ROOF, RED, "separate", "#a94c42");
  for (let i = 0; i < N; i++) {
    const u = START + i * W;
    // A rounded glass bay, then a balcony between two red walls.
    put([[u + 0.05, 1.6], ...arc(u + 0.95, 0.8, 0.9, 180, 360, 8), [u + 1.85, 1.6]], GROUND, ROOF, GLASS, "glass");
    put(box(u + 1.85, 0.1, u + 2.05, 1.5), GROUND, ROOF, RED);
    put(box(u + W - 0.15, 0.1, u + W + 0.05, 1.5), GROUND, ROOF, RED);
  }
  // Balconies of one floor are one piece that reaches out at each bay and hides in the building between them.
  const comb = (reach) => [...Array.from({ length: N }, (_, i) => { const a = START + i * W + 2.05, b = START + (i + 1) * W - 0.15; return [[a, 1.7], [a, 0.1], [a + 0.5, -reach], [b, -reach + 0.3], [b, 1.7]]; }).flat(), [L - 0.1, 2.4], [0.1, 2.4]];
  for (let k = 0; k < FLOORS; k++) {
    const y = GROUND + k * FLOOR;
    put(comb(0.85), y, y + 0.35, CREAM);
    put(comb(0.75), y + 0.35, y + 1.2, RAIL);
  }
  // A plain straight edge around the roof, because the design may still be protected.
  put(box(0, 0.1, L, 2.6), ROOF, ROOF + 1.7, CREAM);
  put(box(0, 0.1, START, 1.5), GROUND, ROOF, RED);
  put(box(0, BACK - 0.5, L, BACK), ROOF, ROOF + 1, CREAM);
  // Two round stair towers at each end: a cream one toward the beach, and a red one with a cream top behind it.
  for (const [u, side] of [[L - 0.6, 1], [0.6, -1]]) {
    const [cream, red] = [[u, 3.1], [u + side * 0.7, 7]], r = 2.25;
    put(arc(...cream, r, 0, 337.5, 15), 0, TOWER, CREAM, "none", "#b8735e");
    put(arc(...red, r, 0, 337.5, 15), 0, TOWER - 3, RED);
    put(arc(...red, r + 0.05, 0, 337.5, 15), TOWER - 3, TOWER, CREAM, "none", "#b8735e");
  }
  save("w374480050", "Edificio Oceanic", [osm(374480050), PNOA], "The outline and the 8 floors are OpenStreetMap's. The red roof and the number of bays follow Spain's official aerial photo. The dark red walls, the cream round towers, the glass bays and the balconies follow a photo by the contributor. The portholes are left out and the roof edge is straight on purpose, because the design may still be protected. Heights and the west end are estimated.", out);
}

/** Gas stations: a roof on posts, with pumps under it. The map gives the roof's outline, and draws no roofs without walls. */
const NOTE = "The roofs' outlines are OpenStreetMap's. The height of the roofs, the posts, the pumps and the colors are estimated.";
const POST = "#c9ccce", PUMP = "#dfe2e3", TOPS = "#d9dad7";
const middle = (ring) => [0, 1].map((k) => (Math.min(...ring.map((p) => p[k])) + Math.max(...ring.map((p) => p[k]))) / 2);
/** `ring` is the roof as the map draws it. Posts and pumps stand in a row along its longest side. */
const canopy = (ring, { edge = "#eceeed", band, islands = 2, high = 4.9 } = {}) => {
  const sides = ring.map((p, i) => [p, ring[(i + 1) % ring.length]]), [a, b] = sides.reduce((x, s) => (frame(...s).long > frame(...x).long ? s : x)), f = frame(a, b), all = ring.map(f.of), us = all.map((p) => p[0]), vs = all.map((p) => p[1]), [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)], v = (v0 + v1) / 2, out = [];
  const put = (r, base, top, wall, roofColor = wall) => out.push({ outline: r.map(([x, y]) => f.at(x, y)), ...(base && { base }), top, wall, windows: "none", roof: "flat", roofColor });
  out.push({ outline: ring, base: high, top: high + 0.3, wall: band ?? edge, windows: "none", roof: "flat", roofColor: TOPS });
  out.push({ outline: ring, base: high + 0.3, top: high + 0.9, wall: edge, windows: "none", roof: "flat", roofColor: TOPS });
  for (let i = 0; i < islands; i++) {
    const u = u0 + ((u1 - u0) * (i + 0.5)) / islands;
    put(box(u - 2.4, v - 0.6, u + 2.4, v + 0.6), 0, 0.18, "#b9b7b0");
    for (const d of [-1.9, 1.9]) put(box(u + d - 0.18, v - 0.18, u + d + 0.18, v + 0.18), 0.18, high, POST);
    for (const d of [-0.75, 0.75]) { put(box(u + d - 0.45, v - 0.28, u + d + 0.45, v + 0.28), 0.18, 1.5, PUMP); put(box(u + d - 0.45, v - 0.28, u + d + 0.45, v + 0.28), 1.5, 2, band ?? "#5b6770"); }
  }
  return out;
};
const shop = (ring, top, wall = "#e4e2dc") => ({ outline: ring, top, wall, windows: "glass", roof: "flat", roofColor: TOPS });
const OSM_ONLY = `${NOTE} Aerial photos confirm where the roofs stand.`;
const station = (id, name, sections, extra = []) => save(id, name, [osm(id.slice(1)), ...extra.map((w) => osm(w.slice(1))), PNOA], OSM_ONLY, sections);
station("w925068463", "Gas station", canopy(map.w925068463));
station("w925068466", "BP", canopy(map.w925068466, { band: "#3f8f4f" }).map((s) => (s.roofColor === TOPS ? { ...s, roofColor: "#8d6a5c" } : s)));
/** At these the roof over the pumps is its own shape on the map, too far from the shop for a file in `buildings/`. So they become small models, with `--models`. */
const GLASS = "#4d6477", store = (ring, top, wall = "#e4e2dc") => [{ ...shop(ring, top - 1, GLASS), windows: "none" }, { ...shop(ring, top, wall), windows: "none", base: top - 1 }];
const MODELS = [
  ["repsol", "Repsol", "w376556421", [...store(map.w376556421, 4.2, "#e9e7e2"), ...canopy(map.w376556420, { band: "#d9702f", high: 5 }), { outline: map.w376556422, base: 3.4, top: 3.8, wall: "#c9ccce", windows: "none", roof: "flat", roofColor: TOPS }]],
  ["drz", "DRZ", "w376562307", [...store(map.w376562307, 4), ...canopy(map.w376562305, { islands: 3 })]],
  ["gas-station-diputacio", "Gas station", "w377259491", [...store(map.w377259491, 4), ...canopy(map.w377259489, { islands: 4, band: "#6f93ba" }).map((s) => (s.roofColor === TOPS ? { ...s, roofColor: "#8fa9c4" } : s))]],
  ["cejero", "Cejero", "w385828744", [...store(map.w385828744, 4), ...canopy(map.w385828742)]],
  ["calpe-automocion", "Calpe Automoción", "w380766768", [...store(map.w380766768, 4), ...canopy(map.w380766765, { islands: 3 }), ...canopy(map.w380766766, { islands: 3 })]],
];
{
  // A roof over the pumps at the west end, and a white shop at the east end.
  const [ne, , , nw] = [map.w925068464[1], 0, 0, map.w925068464[0]], [se, sw] = [map.w925068464[2], map.w925068464[3]], mix = (a, b, t) => a.map((v, k) => round(v + (b[k] - v) * t));
  station("w925068464", "GasExpress", [...canopy([nw, mix(nw, ne, 0.55), mix(sw, se, 0.55), sw]), shop([mix(nw, ne, 0.66), ne, se, mix(sw, se, 0.66)], 3.8, "#eceae5")]);
}

/** Suitopía: 29 floors, straight toward the sea and rounded on the other side. The lines on its white wall are left out, because the design is recent. */
{
  const WHITE = "#ecebe6", GLASS = "#3f5468", out = [], f = frame(map.w575361642[13], map.w575361642[0]), ring = map.w575361642.map(f.of), PODIUM = 9, FLOOR = 3.05, FLOORS = 26, ROOF = PODIUM + FLOORS * FLOOR;
  const put = (r, base, top, wall, windows = "none", roofColor = wall) => out.push({ outline: r.map(([u, v]) => f.at(u, v)), ...(base && { base: round(base) }), top: round(top), wall, windows, roof: "flat", roofColor });
  // The rounded side from west to east, by how far along it is.
  const curve = ring.slice(2, 13).reverse(), far = (u) => { let i = 0; while (i < curve.length - 2 && curve[i + 1][0] < u) i++; const [a, b] = [curve[i], curve[i + 1]]; return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]); };
  const [w0, w1] = [curve[0][0], curve.at(-1)[0]], P0 = w0 + (w1 - w0) * 0.33, P1 = w0 + (w1 - w0) * 0.67, along = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), strip = (a, b, n, out0, out1) => [...along(a, b, n).map((u) => [u, far(u) + out1]), ...along(a, b, n).reverse().map((u) => [u, far(u) + out0])];
  // The base of the tower, and the tower itself, set back behind its terraces.
  put(ring, 0, PODIUM, "#2f3236", "glass", "#c9c2b5");
  put([[1.2, 1.8], ...along(w0 + 1.2, w1 - 1.2, 8).map((u) => [u, far(u) - 1.2]), [f.long - 1.2, 1.8]], PODIUM, ROOF, GLASS, "glass", "#dcdad4");
  // A thin white edge at every floor.
  for (let k = 1; k <= FLOORS; k++) put([[0, 0], ...along(w0, w1, 8).map((u) => [u, far(u)]), [f.long, 0]], PODIUM + k * FLOOR - 0.45, PODIUM + k * FLOOR, WHITE);
  // The white wall in the middle of the rounded side, with paler strips beside it.
  put(strip(P0, P1, 5, -1.4, 0.35), PODIUM, ROOF + 1, WHITE);
  put(strip(P0 - 4.5, P0, 2, -1.3, -0.25), PODIUM, ROOF, "#dfe0de", "separate");
  put(strip(P1, P1 + 4.5, 2, -1.3, -0.25), PODIUM, ROOF, "#dfe0de", "separate");
  // The open crown.
  put(strip(w0, w1, 8, -0.6, 0.1), ROOF, ROOF + 3, WHITE);
  put([[8, 3], [f.long - 8, 3], [f.long - 8, 8], [8, 8]], ROOF, ROOF + 3.2, "#cfcfca");
  save("w575361642", "ESTIMAR Calpe Suitopía", [osm(575361642), "https://www.comunitatvalenciana.com/en/alacant-alicante/calp/alojamientos/hoteles/estimar-calpe-suitopia-3-three", PNOA], "The outline and the 29 floors are OpenStreetMap's. The plain colors of its wall, glass and floor edges are read by eye from the photo on the regional tourism site, and nothing is copied from it. The height is estimated. The lines on the wall are left out on purpose, because the design is recent.", out);
}

/** Hotel Ifach: a tower whose balconies lean out farther on every lower floor, on a wide base with a pointed entrance. */
{
  const CREAM = "#e8d6bb", GLASS = "#6d6a63", STRIP = "#7f868c", out = [], at = (px, py) => [round(38.64215 + ((500 - py) * 0.09) / 111320), round(0.0697 + ((px - 500) * 0.09) / (111320 * Math.cos((38.64215 * Math.PI) / 180)))];
  const f = frame(at(545, 700), at(545, 325)), put = (r, base, top, wall, windows = "none", roofColor = wall) => out.push({ outline: r.map(([u, v]) => f.at(u, v)), ...(base && { base: round(base) }), top: round(top), wall, windows, roof: "flat", roofColor });
  const BASE = 5, FLOOR = 2.9, FLOORS = 16, L = f.long, BAYS = 8, W = L / BAYS, MID = 4;
  out.push({ outline: map.w375112136, top: BASE, wall: "#e3d8c6", windows: "glass", roof: "flat", roofColor: "#c4a98a" });
  // Half the depth of a floor: 23.4 m at the bottom and 12 m at the top, and steeper higher up, as the aerial photo shows.
  const half = (k) => 12 + 11.4 * (1 - k / (FLOORS - 1)) ** 1.7;
  /** A floor's outline. Between the walls of each bay it steps back by `back`, and by `mid` in the glass strip in the middle of the front. */
  const floor = (h, back, mid, t = 0.35) => { const side = (s) => Array.from({ length: BAYS }, (_, i) => { const d = h - (i === MID ? mid : back), a = i * W + t / 2, b = (i + 1) * W - t / 2; return [[i * W, s * h], [a, s * h], [a, s * d], [b, s * d], [b, s * h]]; }).flat(); return [...side(-1), [L, -h], ...[...side(1), [L, h]].reverse()]; };
  for (let k = 0; k < FLOORS; k++) {
    const y = BASE + k * FLOOR, h = half(k);
    put([[0.1, -h + 1.6], [L - 0.1, -h + 1.6], [L - 0.1, h - 1.6], [0.1, h - 1.6]], y, y + FLOOR, k % 2 ? GLASS : "#6a675f", "none", "#c9b8a0");
    put(floor(h, 1.7, 1.55), y + 1.15, y + FLOOR, CREAM);
    put(floor(h, 0, 1), y, y + 1.15, CREAM);
    for (const s of [-1, 1]) put([[MID * W + 0.4, s * (h - 1.7)], [(MID + 1) * W - 0.4, s * (h - 1.7)], [(MID + 1) * W - 0.4, s * (h - 0.85)], [MID * W + 0.4, s * (h - 0.85)]], y, y + FLOOR, k % 2 ? STRIP : "#787f85", "glass");
  }
  const TOP = BASE + FLOORS * FLOOR;
  put([[0, -12], [L, -12], [L, 12], [0, 12]], TOP, TOP + 0.6, CREAM, "none", "#cbb397");
  for (const s of [-1, 1]) put([[0.8, s * 11.2], [L - 0.8, s * 11.2], [L - 0.8, s * 11.8], [0.8, s * 11.8]], TOP + 0.6, TOP + 3.4, CREAM);
  out.push({ outline: [at(490, 580), at(670, 580), at(670, 400), at(490, 400)], base: round(TOP + 0.6), top: round(TOP + 3.6), wall: "#b9b4aa", windows: "none", roof: "flat", roofColor: "#7f807e" });
  // The entrance: a roof like the bow of a ship, and the glass hall toward the pool.
  out.push({ outline: [at(380, 318), at(715, 318), at(548, 165)], base: BASE, top: BASE + 5, roof: "slope", roofHeight: 4, slopeToward: 0, wall: "#f0ece2", windows: "none", roofColor: "#a89a74" });
  out.push({ outline: [at(130, 550), at(283, 550), at(283, 430), at(130, 430)], base: BASE, top: BASE + 1.6, wall: "#dfe3e6", windows: "none", roof: "flat", roofColor: "#5f7385" });
  save("w375112136", "Hotel Ifach", [osm(375112136), PNOA], "The outline of the base and the 18 floors are OpenStreetMap's. The tower's place, its two sides that lean out toward the ground, the roof and the pointed entrance follow Spain's official aerial photo. The balconies, the glass strip and the colors follow a photo by the contributor. Heights and the exact lean are estimated.", out);
}

/** Solymar: ten floors with rounded corners around two open courts. */
{
  const WHITE = "#ecebe7", out = [], at = (px, py) => [round(38.6423 + ((500 - py) * 0.12) / 111320), round(0.0494 + ((px - 500) * 0.12) / (111320 * Math.cos((38.6423 * Math.PI) / 180)))];
  const ring = map.w372255013, kx = Math.cos((38.6423 * Math.PI) / 180), mid = middle(ring);
  /** The outline drawn in by some meters. */
  const inward = (d) => { const p = ring.map(([a, b]) => [(b - mid[1]) * 111320 * kx, (a - mid[0]) * 111320]), sum = p.reduce((s, [x, y], i) => { const [x2, y2] = p[(i + 1) % p.length]; return s + x * y2 - x2 * y; }, 0), w = Math.sign(sum); return p.map((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [round(mid[0] + (q[1] + (w * dx * d) / l) / 111320), round(mid[1] + (q[0] - (w * dy * d) / l) / (111320 * kx))]; }); };
  /** Cuts holes by running the outline in and back out along one line. */
  const holed = (outer, holes) => { let r = outer; const m = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * kx), wise = (q) => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[1] * b[0] - b[1] * a[0]; }, 0) > 0; for (const h of holes) { const g = wise(h) === wise(outer) ? [...h].reverse() : h; let best = [Infinity]; r.forEach((a, i) => g.forEach((b, j) => { const d = m(a, b); if (d < best[0]) best = [d, i, j]; })); const [, i, j] = best; r = [...r.slice(0, i + 1), ...g.slice(j), ...g.slice(0, j + 1), ...r.slice(i)]; } return r; };
  const courts = [[at(585, 345), at(635, 385), at(490, 550), at(442, 510)], [at(400, 565), at(445, 600), at(330, 730), at(275, 712)]], FLOOR = 3.15;
  out.push({ outline: ring, top: 4.4, wall: "#d9d5cc", windows: "glass", roof: "flat", roofColor: "#b9b2a6" });
  for (let k = 0; k < 9; k++) {
    const y = 4.4 + k * FLOOR;
    out.push({ outline: holed(inward(k === 8 ? 5 : 1.6), courts), base: round(y), top: round(y + FLOOR), wall: k % 2 ? "#56636d" : "#535f69", windows: "glass", roof: "flat", roofColor: k === 8 ? "#a9685a" : "#c9c6bf" });
    if (k < 8) out.push({ outline: holed(inward(0), courts), base: round(y), top: round(y + 1.15), wall: WHITE, windows: "none", roof: "flat", roofColor: "#cfcdc7" });
  }
  out.push({ outline: holed(inward(0), courts), base: round(4.4 + 8 * FLOOR), top: round(4.4 + 8 * FLOOR + 1.1), wall: WHITE, windows: "none", roof: "flat", roofColor: "#c4c2bc" });
  for (const r of [[at(385, 475), at(505, 575), at(470, 615), at(352, 510)], [at(675, 320), at(720, 350), at(660, 465), at(612, 420)]]) out.push({ outline: r, base: round(4.4 + 9 * FLOOR), top: round(4.4 + 9 * FLOOR + 2.8), wall: "#d8d5cd", windows: "none", roof: "flat", roofColor: "#a8a49b" });
  save("w372255013", "Solymar Gran Hotel", [osm(372255013), PNOA], "The outline and the 10 floors are OpenStreetMap's. The two open courts, the rounded terraces, the floor that stands back at the top and the roof colors follow Spain's official aerial photo. Heights and the wall colors are estimated.", out);
}

/** Plaza Central: a dark gray mall whose rounded end faces the roundabout, with a gallery behind it and two open courts in the middle. */
{
  const DARK = "#565d60", LINE = "#eceae4", ROOF = "#a39c90", out = [], at = (px, py) => [round(38.64575 + ((500 - py) * 0.15) / 111320), round(0.0491 + ((px - 500) * 0.15) / (111320 * Math.cos((38.64575 * Math.PI) / 180)))];
  const put = (r, base, top, wall, windows = "none", roofColor = ROOF) => out.push({ outline: r.map(([x, y]) => at(x, y)), ...(base && { base }), top, wall, windows, roof: "flat", roofColor });
  const LOW = 4, HIGH = 8, SCREEN = 10.4;
  // The rounded wall at the northwest corner, with its white line on top.
  const bend = [[156, 372], [140, 352], [118, 318], [103, 292], [103, 276], [109, 256], [123, 238], [147, 229]], inner = [[158, 236], [136, 248], [124, 264], [120, 282], [124, 300], [140, 326], [164, 358]];
  put([...bend, [245, 233], [245, 240], ...inner], 0, HIGH - 0.6, DARK, "none", LINE);
  put([...bend, [245, 233], [245, 236], [150, 233], [128, 243], [113, 259], [108, 278], [108, 290], [122, 315], [144, 348], [159, 368]], HIGH - 0.6, HIGH - 0.2, LINE);
  // Shops on the street, and the gallery above them that is open to the southwest.
  put([[150, 380], [265, 516], [322, 525], [322, 549], [388, 560], [388, 588], [476, 600], [476, 240], [150, 238], [130, 260], [126, 290]], 0, LOW, "#4a5154", "glass");
  put([[142, 382], [265, 516], [322, 525], [322, 549], [345, 553], [345, 500], [300, 500], [180, 366]], LOW, LOW + 0.35, LINE);
  put([[142, 382], [265, 516], [268, 511], [148, 378]], LOW + 0.35, LOW + 1.4, "#7b8386");
  // The upper floor.
  put([[250, 240], [476, 247], [476, 560], [345, 535], [322, 520], [190, 366], [140, 300], [134, 275], [142, 255], [160, 244]], LOW, HIGH, DARK, "separate", "#8f8c86");
  put([[380, 275], [480, 285], [445, 532], [345, 518]], HIGH, HIGH + 1.1, "#8b8880", "none", "#b3a88f");
  // The dark slats around its roof, one above the other with gaps.
  const edge = [[320, 512], [190, 366], [150, 306], [136, 282], [140, 258], [160, 245], [250, 243], [378, 252]], back = [[378, 256], [250, 247], [161, 249], [143, 261], [140, 282], [153, 304], [193, 363], [323, 509]];
  for (let k = 0; k < 6; k++) put([...edge, ...back], round(HIGH + k * 0.4), round(HIGH + k * 0.4 + 0.27), k % 2 ? "#4b5255" : "#4e5558", "none", "#4b5255");
  // The east side, with a roof terrace and a lawn, around the two open courts.
  put([[476, 247], [746, 265], [728, 422], [788, 431], [754, 666], [577, 637], [577, 618], [476, 602], [476, 565], [560, 575], [575, 435], [590, 435], [590, 380], [476, 372]], 0, 6.2, "#d7cfc0", "bands", "#c2b094");
  put([[476, 432], [575, 435], [570, 470], [476, 460]], 0, 6.2, "#8f867b", "none", "#8b7a69");
  put([[556, 288], [698, 305], [692, 358], [640, 356], [585, 345], [556, 320]], 6.2, 6.4, "#5f8a4c", "none", "#5f8a4c");
  put([[655, 462], [712, 470], [700, 568], [642, 558]], 6.2, 9.2, "#e6e4de", "none", "#dedcd6");
  // Glass over the lower court, and the tall dark sign tower without its lettering.
  put([[512, 460], [533, 463], [525, 524], [505, 520]], 5, 5.4, "#9db4c0", "glass", "#9db4c0");
  put([[568, 375], [588, 378], [586, 392], [566, 389]], 0, 15.5, "#3a4144", "none", "#3a4144");
  save("w376628856", "Centro Comercial Plaza Central", [osm(376628856), PNOA, "https://via-arquitectura.net/08/08-104.htm"], "The outline is OpenStreetMap's. The roofs, the two open courts and the lawn follow Spain's official aerial photo. The dark walls, the rounded end, the open gallery, the slats and the sign tower follow a photo by the contributor, and the layout follows the architects' page. Heights are estimated, and the sign has no lettering, because logos stay out.", out);
}

/** McDonald's and KFC, side by side near the roundabout by Suitopía. No logos, because those stay out. */
{
  // Spots in an aerial photo of 1000 by 1000 points, 7 cm each.
  const at = ([x, y]) => [round(38.6446 + ((500 - y) * 0.07) / 111320), round(0.0543 + ((x - 500) * 0.07) / (111320 * Math.cos((38.6446 * Math.PI) / 180)))];
  const S = (r, base, top, wall, windows = "none", roofColor = wall) => ({ outline: r.map(at), ...(base && { base }), top, wall, windows, roof: "flat", roofColor });
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), shades = (from, to, n, color) => Array.from({ length: n }, (_, i) => { const [x, y] = mix(from, to, i / (n - 1)); return [S([[x - 2, y - 2], [x + 2, y - 2], [x + 2, y + 2], [x - 2, y + 2]], 0, 2.2, "#77736b"), S([[x - 12, y - 9], [x + 9, y - 12], [x + 12, y + 9], [x - 9, y + 12]], 2.2, 2.5, color)]; }).flat();
  const NOTES = "The roof, its colors and the terrace follow Spain's official aerial photo. The wall colors and the height are estimated, and the signs are left out, because logos stay out.";
  save("w376488655", "McDonald's", [osm(376488655), PNOA], NOTES, [
    S([[655, 240], [745, 265], [735, 322], [783, 335], [738, 515], [600, 485]], 0, 4.3, "#4f5047", "none", "#e6e6e1"), S([[655, 240], [745, 265], [735, 322], [783, 335], [738, 515], [600, 485]], 4.3, 5, "#e9e8e2"),
    S([[600, 485], [738, 515], [712, 665], [560, 637]], 0, 4, "#4c5a5f", "glass", "#3f7d68"), S([[596, 482], [742, 512], [716, 669], [556, 641]], 4, 4.7, "#3f7d68"),
    S([[755, 235], [800, 245], [785, 325], [738, 318]], 0, 3.6, "#d9d8d2", "none", "#e6e6e1"), S([[795, 365], [845, 370], [835, 440], [785, 432]], 2.8, 3, "#8fb3cc"),
    ...shades([655, 672], [735, 690], 4, "#d9b25a"), ...shades([733, 585], [722, 655], 3, "#d9b25a"), ...shades([768, 585], [752, 660], 3, "#d9b25a"),
  ]);
  save("w952941949", "KFC", [osm(952941949), PNOA], NOTES, [
    S([[318, 215], [455, 262], [388, 510], [250, 480]], 0, 3.6, "#e8e6e0", "none", "#eceae5"), S([[318, 215], [455, 262], [388, 510], [250, 480]], 3.6, 4.6, "#b3342f", "none", "#eceae5"),
    S([[247, 482], [388, 512], [387, 517], [246, 487]], 0.4, 3.2, "#3d4a51", "glass"), S([[335, 128], [410, 138], [408, 175], [328, 170]], 0, 3, "#a4553c"),
    S([[195, 490], [235, 490], [235, 570], [195, 570]], 2.6, 2.8, "#d8c3ab"), S([[235, 488], [385, 520], [385, 600], [235, 580]], 2.8, 3, "#d8c3ab"),
    ...[[200, 495], [200, 565], [380, 525], [380, 595], [290, 580]].map(([x, y]) => S([[x - 2, y - 2], [x + 2, y - 2], [x + 2, y + 2], [x - 2, y + 2]], 0, 2.8, "#77736b")),
    ...shades([318, 612], [390, 595], 3, "#b9774c"),
  ]);
}

/** Run with `--models` after every rebuild of the map: it writes the stations' models and puts them into `scene.json`. */
if (process.argv.includes("--models")) {
  const root = join(import.meta.dirname, "../../.."), cache = join(root, ".cache"), run = (...a) => execFileSync(process.execPath, a, { cwd: root, encoding: "utf8" });
  mkdirSync(cache, { recursive: true });
  for (const [id, name, building, sections] of MODELS) {
    const at = middle(map[building]).map(round), glb = join(cache, `${id}.glb`);
    writeFileSync(join(cache, `${id}.json`), JSON.stringify({ place: "es/calpe", id: building, at, colors: [], glass: [GLASS], sections }));
    run("--experimental-strip-types", "site/scripts/art/sections.mjs", `../../../.cache/${id}`, glb);
    console.log(run("packages/opencities/bin/opencities.mjs", "landmark", "places/es/calpe", glb, "--building", building, "--at", at.join(", "), "--name", name, "--by", by, "--source", osm(building.slice(1)), "--license", "ODbL-1.0", "--credit", "OpenStreetMap contributors", "--open", "--notes", NOTE).trim());
  }
}
