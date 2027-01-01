// Buildings of Culiacán as sections: the Santuario, the art museum, the city hall, the state government palace, the Garmendia market, the university's old main building, the bus station, the Forum mall, the towers of Tres Ríos and the science center.
// Outlines are from OpenStreetMap (ODbL). Shapes and colors are estimated from openly licensed photos, most by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0). Statues, coats of arms, lettering and advertising are left out.
// Run with: node site/scripts/art/culiacan-buildings.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const { cos, sin, PI } = Math, KY = 111320, r2 = (n) => Math.round(n * 100) / 100, out = new URL("../../../places/mx/culiacan/buildings/", import.meta.url);
const osm = (id) => `https://www.openstreetmap.org/${id[0] === "r" ? "relation" : "way"}/${id.slice(1)}`, photo = (n) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(n.replaceAll(" ", "_"))}`, page = (p) => `https://www.sinaloa360.com/${p}/`;
const TOPS = "Google Open Buildings 2.5D Temporal (2023)", BY = "Photos: Miguel Angel Victoria / Sinaloa 360, CC BY 4.0.";

/** Sections around a spot. `turn` is how far the building's u direction is turned from east, counterclockwise in degrees, and v is to its left. */
function draw([lat, lon], turn) {
  const list = [], c = cos((turn * PI) / 180), s = sin((turn * PI) / 180), kx = KY * cos((lat * PI) / 180), at = ([u, v]) => [lat + (u * s + v * c) / KY, lon + (u * c - v * s) / kx].map((n) => Math.round(n * 1e7) / 1e7);
  const add = (ring, base, top, wall, more = {}) => list.push({ outline: ring.map(at), ...(base > 0 && { base: r2(base) }), top: r2(top), windows: "none", wall, roofColor: wall, ...more });
  const box = (u0, v0, u1, v1, base, top, wall, more) => add([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], base, top, wall, more);
  const ring = (u, v, r, base, top, wall, { n = 12, ...more } = {}) => add(Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * PI; return [u + r * cos(a), v + r * sin(a)]; }), base, top, wall, more);
  const dome = (u, v, r, base, top, color, n = 16) => ring(u, v, r, base, top, color, { n, roof: "dome", roofHeight: r2(top - base - 0.05), roofColor: color });
  /** A flat piece on a wall that faces u or v: `side` is "u" or "v", `w` its line, `t` the middle along the wall. */
  const on = (side, w, t, half, base, top, color, out = 0.12) => side === "u" ? box(w - out, t - half, w + out, t + half, base, top, color) : box(t - half, w - out, t + half, w + out, base, top, color);
  /** A window or door with a round top, in steps. */
  const arch = (side, w, t, half, base, top, color, out = 0.12) => { on(side, w, t, half, base, top - half, color, out); on(side, w, t, half * 0.9, top - half, top - half * 0.55, color, out); on(side, w, t, half * 0.62, top - half * 0.55, top - half * 0.15, color, out); };
  return { list, add, box, ring, dome, on, arch };
}
mkdirSync(out, { recursive: true });
const save = (id, name, d, shapeSources, notes, facts) => { writeFileSync(new URL(`${id}.json`, out), JSON.stringify({ id, name, by: "eduardoemb", ...(facts && { facts }), shapeSources: [osm(id), ...shapeSources], notes, sections: d.list }, null, 1) + "\n"); console.log(`${name}: ${d.list.length} sections`); };
const steps = (a, b, gap) => { const n = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: n }, (_, k) => a + ((b - a) * (k + 0.5)) / n); };
const DARK = "#4a4038";

// The Santuario: a wide front of pink stone with one tall bell tower and two small ones. The front faces southwest, where the map's outline is round.
{
  const d = draw([24.808215, -107.400559], 45.2), PINK = "#c4877b", GRAY = "#c9ccca", CREAM = "#efe9dc", GOLD = "#d2a63c", BLUE = "#31486b", AX = -0.8, F = -13.5;
  d.box(-8, -9, 29, 9.6, 0, 13.5, "#a8674f", { windows: "separate", roofColor: "#bdb6a9" }); d.box(F, AX - 8, -7, AX + 8, 0, 17.6, GRAY, { roofColor: PINK });
  for (const [a, b] of [[7.6, 8.2], [17, 17.9]]) d.box(F - 0.4, AX - 8.4, -6.7, AX + 8.4, a, b, PINK);
  for (const v of [-7.6, -4.9, -2.7, 2.7, 4.9, 7.6]) d.on("u", F, AX + v, 0.42, 0, 17, PINK, 0.35);
  // The porch with three arches, and the balcony on it.
  d.box(F - 2.4, AX - 6.6, F, AX + 6.6, 0, 8.4, CREAM, { roofColor: PINK }); d.box(F - 2.7, AX - 6.9, F, AX + 6.9, 7.7, 8.4, PINK); d.box(F - 2.6, AX - 6.7, F - 2.2, AX + 6.7, 8.4, 9.5, PINK);
  for (const v of [-6.2, -2.2, 2.2, 6.2]) d.on("u", F - 2.4, AX + v, 0.45, 0, 7.7, PINK, 0.3);
  for (const [v, h, t] of [[-4.2, 1.35, 5], [0, 1.6, 5.6], [4.2, 1.35, 5]]) { d.arch("u", F - 2.4, AX + v, h + 0.35, 0, t + 0.4, PINK, 0.16); d.arch("u", F - 2.4, AX + v, h, 0, t, v ? "#8f8a82" : "#4c2f22", 0.26); }
  d.box(F - 1, AX - 3, F, AX + 3, 8.4, 19, PINK); d.arch("u", F - 1, AX, 1.9, 9.4, 16.2, "#7d7f80", 0.2); for (const v of [-4, 4]) d.arch("u", F, AX + v, 0.95, 10.2, 14.4, "#aeb3b3", 0.2);
  d.box(F - 1.3, AX - 3.3, -7.5, AX + 3.3, 18.6, 19.6, PINK);
  // The bell tower.
  const c = F + 2; d.box(c - 2.5, AX - 2.5, c + 2.5, AX + 2.5, 19.6, 25.3, PINK); for (const [side, w, t] of [["u", c - 2.5, AX], ["u", c + 2.5, AX], ["v", AX - 2.5, c], ["v", AX + 2.5, c]]) for (const e of [-1, 1]) d.arch(side, w, t + e * 0.95, 0.68, 20.6, 24.5, DARK, 0.15);
  d.box(c - 2.8, AX - 2.8, c + 2.8, AX + 2.8, 25, 25.7, PINK); d.ring(c, AX, 2, 25.7, 29, PINK, { n: 8 }); for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * PI; d.ring(c + 1.85 * cos(a), AX + 1.85 * sin(a), 0.4, 26.2, 28.4, DARK, { n: 6 }); }
  d.ring(c, AX, 2.3, 29, 29.5, GRAY, { n: 8 }); d.dome(c, AX, 2.05, 29.5, 31.6, GOLD); d.ring(c, AX, 0.35, 31.5, 32.2, BLUE, { n: 6 }); d.box(c - 0.07, AX - 0.07, c + 0.07, AX + 0.07, 32.2, 33.2, DARK);
  for (const e of [-1, 1]) { const v = AX + e * 6.4, u = F + 1.7; d.ring(u, v, 1.55, 17.9, 21.4, PINK, { n: 8 }); for (let k = 0; k < 4; k++) d.ring(u + 1.35 * cos((k * PI) / 2), v + 1.35 * sin((k * PI) / 2), 0.38, 19, 20.8, DARK, { n: 6 }); d.ring(u, v, 1.75, 21.4, 21.8, GRAY, { n: 8 }); d.ring(u, v, 1.6, 21.8, 22, BLUE); d.dome(u, v, 1.5, 22, 23.5, GOLD); d.ring(u, v, 0.22, 23.4, 24.3, BLUE, { n: 6 }); }
  save("w197867180", "Santuario del Sagrado Corazón de Jesús", d, [page("parroquia-del-sagrado-corazon-de-jesus-en-culiacan")], `All heights are estimated from a photo of the front and its width, about 33 m to the cross. That the front stands on the southwest side, and the plain nave behind it, are estimated. Its exposed brick is from https://www.tusbuenasnoticias.com/noticias/culiacan/2022/01/04/11765-santuario-del-sagrado-corazon-de-jesus. ${BY}`);
}

// The art museum: two floors in yellow with white frames and iron balconies.
{
  const d = draw([24.810742, -107.394309], 8.8), Y = "#e0ab4e", W = "#f2eee6", IRON = "#2f2b2a", WOOD = "#8a4b2c", H = 10.6, [u0, v0, u1, v1] = [-22.3, -18.4, 33.4, 12.2], M = (u0 + u1) / 2;
  d.box(u0, v0, u1, v1, 0, H, Y, { roofColor: "#c3bcae" });
  for (const [a, b, o] of [[0, 1.2, 0.1], [5.2, 5.6, 0.14], [9.2, 9.8, 0.3], [10.4, 10.7, 0.2]]) { d.box(u0 - o, v0 - o, u1 + o, v1 + o, a, b, W, { roofColor: b > 10 ? "#c3bcae" : W }); if (b > 10) d.box(u0 + 0.4, v0 + 0.4, u1 - 0.4, v1 - 0.4, 10.6, 10.75, "#c3bcae"); }
  const wall = (side, w, list) => { for (const t of list) { d.on(side, w, t, 1.05, 6, 9, W, 0.18); d.on(side, w, t, 0.62, 6, 8.3, WOOD, 0.26); d.on(side, w, t, 1.3, 5.6, 6.6, IRON, 0.55); d.on(side, w, t, 1, 1.2, 4.4, W, 0.18); d.on(side, w, t, 0.62, 1.4, 3.9, WOOD, 0.26); } };
  for (const v of [v0, v1]) { wall("v", v, steps(u0, u1, 4.6).filter((t) => Math.abs(t - M) > 3)); for (const e of [-1, 1]) d.on("v", v, M + e * 2.3, 0.75, 0, 10.6, W, 0.35); d.on("v", v, M, 1.2, 0, 4.7, "#a9826f", 0.3); d.on("v", v, M, 0.95, 0, 4.4, WOOD, 0.38); d.on("v", v, M, 0.62, 6, 8.3, WOOD, 0.3); d.on("v", v, M, 5.4, 5.6, 6.6, IRON, 0.7); for (const [h, t] of [[2.4, 11.4], [1.6, 12.4], [1, 13.2]]) d.on("v", v, M, h, 10.6, t, W, 0.4); }
  for (const u of [u0, u1]) wall("u", u, steps(v0, v1, 4.6));
  save("w1481210272", "Museo de Arte de Sinaloa (MASIN)", d, [page("museo-de-arte-de-sinaloa")], `The front is drawn from one photo and repeated on the opposite side, with plainer sides that are estimated. The height of about 10.6 m agrees with ${TOPS}. The building's courtyard isn't on the map, so it is left out. ${BY}`);
}

// The city hall: two high floors in white around a courtyard with arches.
{
  const d = draw([24.807015, -107.393839], 1.6), W = "#eceaea", TRIM = "#f8f7f5", ROOF = "#c4beb2", IN = "#5b5550", H = 13.6, o = [-29.3, -30.3, 44, 20.2], c = [-18.6, -23.4, 12.1, 3.6];
  for (const [a, b, e, f] of [[o[0], o[1], o[2], c[1]], [o[0], c[3], o[2], o[3]], [o[0], c[1], c[0], c[3]], [c[2], c[1], o[2], c[3]]]) { d.box(a, b, e, f, 0, H, W, { roofColor: ROOF }); }
  for (const [a, b, e, f] of [[o[0], o[1], o[2], o[1]], [o[0], o[3], o[2], o[3]], [o[0], o[1], o[0], o[3]], [o[2], o[1], o[2], o[3]]]) for (const [x, h, k] of [[0.18, 7, 7.4], [0.35, 12.4, 13], [0.15, 13.6, 14.7]]) d.box(a - x, b - x, e + x, f + x, h, k, TRIM);
  for (const u of [o[0], o[2]]) for (const v of [o[1], o[3]]) d.box(u - 0.55, v - 0.55, u + 0.55, v + 0.55, 0, 12.4, TRIM);
  const wall = (side, w, list) => { for (const t of list) for (const h of [2, 8.4]) { d.on(side, w, t, 0.95, h - 0.3, h + 3.4, TRIM, 0.16); d.on(side, w, t, 0.6, h, h + 2.8, IN, 0.24); } };
  for (const v of [o[1], o[3]]) wall("v", v, steps(o[0], o[2], 6)); for (const u of [o[0], o[2]]) wall("u", u, steps(o[1], o[3], 6));
  // Each short front has a low gable, and the west one a porch.
  for (const u of [o[0], o[2]]) for (const [h, t] of [[7, 15.2], [4.5, 16], [2, 16.8]]) d.on("u", u, -5, h, H, t, TRIM, 0.35);
  d.box(o[0] - 3, -8.4, o[0], -1.6, 6.8, 7.4, TRIM); for (const v of [-8, -5.9, -4.1, -2]) d.ring(o[0] - 2.6, v, 0.32, 0, 6.8, TRIM, { n: 8 }); d.on("u", o[0], -5, 1.2, 0, 4.4, "#6a432c", 0.3);
  // Arches around the courtyard, on both floors.
  for (const [h, half] of [[0, 1.35], [7.2, 1.35]]) { for (const v of [c[1], c[3]]) for (const t of steps(c[0], c[2], 3.9)) d.arch("v", v, t, half, h, h + 5.2, IN, 0.14); for (const u of [c[0], c[2]]) for (const t of steps(c[1], c[3], 3.9)) d.arch("u", u, t, half, h, h + 5.2, IN, 0.14); }
  save("r3826769", "Ayuntamiento de Culiacán", d, [page("palacio-municipal-de-culiacan")], `The height of about 13.6 m to the roof is from ${TOPS} and the photos. The spacing of the windows and arches, and the porch on the west side, are estimated. ${BY}`);
}

// The state government palace: a huge flat concrete roof on tall columns, over stepped floors around a courtyard.
{
  const d = draw([24.798029, -107.408436], 45.3), CON = "#b9b4aa", LIGHT = "#cfcac0", GLASS = "#4b555b", ROOF = "#c9c8c6", o = [-48.3, -50.1, 65.7, 64.1], c = [-8, -7, 18, 18.6];
  const ringOf = (a, b, base, top, wall, more) => { for (const [x0, y0, x1, y1] of [[a[0], a[1], a[2], b[1]], [a[0], b[3], a[2], a[3]], [a[0], b[1], b[0], b[3]], [b[2], b[1], a[2], b[3]]]) d.box(x0, y0, x1, y1, base, top, wall, more); }, inside = (r, e) => [r[0] + e, r[1] + e, r[2] - e, r[3] - e];
  ringOf(inside(o, 1), c, 0, 1, "#a8a095"); ringOf(inside(o, 15), c, 1, 6.4, GLASS);
  for (const [h, e] of [[6.4, 9], [11.6, 10.5], [16.8, 12]]) { ringOf(inside(o, e), c, h, h + 2.4, LIGHT); ringOf(inside(o, e + 2), c, h + 2.4, h + 5.2, GLASS); }
  ringOf(o, inside(c, -1), 22, 27.4, CON, { roofColor: ROOF }); ringOf(inside(o, 5), inside(c, -4), 27.4, 28, LIGHT, { roofColor: ROOF });
  for (const u of [o[0] + 3.5, o[0] + 40, o[2] - 40, o[2] - 3.5]) for (const v of [o[1] + 3.5, o[1] + 40, o[3] - 40, o[3] - 3.5]) if (u < o[0] + 5 || u > o[2] - 5 || v < o[1] + 5 || v > o[3] - 5) d.box(u - 1.6, v - 1.6, u + 1.6, v + 1.6, 0, 22, CON);
  // The front looks northeast: wide steps between two thick columns, a deep balcony over the door, and the floors stepping back on both sides.
  const F = o[2], M = 3.5; for (const e of [-1, 1]) { d.box(F - 5, M + e * 18 - 1.4, F - 1.4, M + e * 18 + 1.4, 0, 22, CON); d.box(F - 14, M + e * 18 - 0.6, F - 5, M + e * 18 + 0.6, 0, 22, CON); }
  for (let k = 0; k < 10; k++) d.box(F - 12, M - 15.5, F + 13.5 - k * 1.3, M + 15.5, 0, 0.42 * (k + 1), k % 2 ? "#c2b5a4" : "#cdc1b1"); d.box(F - 16, M - 17, F - 12, M + 17, 0, 4.4, "#c2b5a4");
  d.box(F - 13, M - 17, F - 9.5, M + 17, 13, 15.8, LIGHT); for (const v of steps(M - 16, M + 16, 4)) d.box(F - 16.2, v - 0.25, F - 15.6, v + 0.25, 4.4, 22, "#8f8a80"); d.box(F - 16.4, M - 17, F - 16, M + 17, 4.4, 12.6, "#39434a"); d.box(F - 16.4, M - 17, F - 16, M + 17, 15.8, 22, "#39434a");
  // On the roof: ribs toward the edge, a raised deck where helicopters land, two rooms for machines, and two thin masts.
  for (const v of steps(o[1] + 4, o[3] - 4, 7.2)) for (const [u0, u1] of [[o[0] + 1, o[0] + 5], [o[2] - 5, o[2] - 1]]) d.box(u0, v - 0.2, u1, v + 0.2, 27.4, 27.9, "#a9a8a4"); for (const u of steps(o[0] + 4, o[2] - 4, 7.2)) for (const [v0, v1] of [[o[1] + 1, o[1] + 5], [o[3] - 5, o[3] - 1]]) d.box(u - 0.2, v0, u + 0.2, v1, 27.4, 27.9, "#a9a8a4");
  d.box(26, 26, 50, 50, 28, 30.4, "#8b8d8c", { roofColor: "#5d7466" }); d.ring(38, 38, 9, 30.4, 30.5, "#dfe3df", { n: 24 }); d.ring(38, 38, 8.3, 30.45, 30.56, "#5d7466", { n: 24 }); d.box(24, -30, 40, -18, 28, 30.6, LIGHT, { roofColor: ROOF }); d.box(-36, 24, -22, 40, 28, 31, LIGHT, { roofColor: ROOF });
  for (const [u, v, h] of [[-34, -14, 52], [-26, 20, 64]]) for (const [k, w] of [[0, 0.5], [1, 0.32], [2, 0.2]]) d.ring(u, v, w, 28 + (k * (h - 28)) / 3, 28 + ((k + 1) * (h - 28)) / 3, k % 2 ? "#e8e6e0" : "#b5483a", { n: 6 });
  save("r20246015", "Palacio de Gobierno de Sinaloa", d, [page("palacio-de-gobierno-de-sinaloa")], `The height of about 28 m is from ${TOPS} and the proportions in the photos. It is a modern building, so it is a plain shape: the columns, steps and floors are simplified. The steps, the balcony, the landing deck and the two masts follow an aerial photo, with estimated sizes. ${BY}`);
}

// The Garmendia market: a high hall with an arched window at each end, and a low ring of shops around it.
{
  const d = draw([24.808235, -107.396358], 95.1), W = "#efece4", CREAM = "#e6d7a8", WALL = "#ddd0c2", ROOF = "#b8b1a6", M = -3.8;
  d.add([[-31.6, 17.2], [-33, -24.8], [49.3, -24.8], [46.9, 15.4]], 3.4, 5.2, W, { roofColor: "#d3cec4" }); d.add([[-29, 14.6], [-30.2, -22.2], [46.7, -22.2], [44.4, 12.9]], 0, 3.4, "#7c6f62");
  for (const t of steps(-31, 47.5, 6.2)) for (const v of [-24, 14.8]) d.box(t - 0.45, v - 0.45, t + 0.45, v + 0.45, 0, 3.4, CREAM); for (const u of [-31.2, 46.5]) for (const t of steps(-23, 14, 6.2)) d.box(u - 0.45, t - 0.45, u + 0.45, t + 0.45, 0, 3.4, CREAM);
  d.box(-25, M - 14.5, 41, M + 14.5, 0, 14, WALL, { roofColor: ROOF });
  for (const v of [M - 14.5, M + 14.5]) { for (const [x, a, b] of [[0.3, 6.2, 6.6], [0.35, 12.8, 13.4], [0.2, 14, 15.1]]) d.box(-25, v - x, 41, v + x, a, b, W); for (const t of steps(-23, 39, 3.4)) { d.on("v", v, t, 0.75, 7, 12.2, W, 0.14); d.on("v", v, t, 0.48, 7.3, 11.9, "#4c4a4a", 0.22); } }
  for (const [u, e] of [[-25, -1], [41, 1]]) {
    d.box(Math.min(u, u + e * 1.6), M - 9, Math.max(u, u + e * 1.6), M + 9, 0, 15, CREAM); for (const [h, t] of [[7, 16.4], [4.8, 17.6], [2.4, 18.6]]) d.box(Math.min(u, u + e * 1.4), M - h, Math.max(u, u + e * 1.4), M + h, 15, t, CREAM, { roofColor: W });
    for (const k of [-1, 1]) { d.box(Math.min(u, u + e * 2.4), M + k * 7.6 - 1.5, Math.max(u, u + e * 2.4), M + k * 7.6 + 1.5, 0, 17, W); d.box(Math.min(u, u + e * 2.8), M + k * 7.6 - 1.9, Math.max(u, u + e * 2.8), M + k * 7.6 + 1.9, 16.2, 17.2, CREAM); }
    d.arch("u", u + e * 1.6, M, 4.2, 6.2, 15, W, 0.14); d.arch("u", u + e * 1.6, M, 3.6, 6.4, 14.2, "#3f474c", 0.24); for (const v of [-1.8, 0, 1.8]) d.on("u", u + e * 1.6, M + v, 0.1, 6.4, 12.6, W, 0.32);
  }
  save("w1356281586", "Mercado Garmendia", d, [page("mercado-garmendia-en-culiacan")], `The height of about 14 m, and 18.6 m at the two ends, agrees with ${TOPS}. The photos show one end, and the other is drawn the same. The spacing of windows and posts is estimated. ${BY}`);
}

// The university's old main building: two floors of arches in white with pink stone, around three courtyards.
{
  const d = draw([24.8082, -107.401419], 92.3), W = "#efe9df", PINK = "#c39a88", ROOF = "#c1b9ac", IN = "#4d4743", H = 11.4, more = { roofColor: ROOF };
  for (const [a, b, e, f] of [[-44.9, 21.7, 45, 28.7], [-36.5, 3.7, 45, 14.6], [-20.5, -12.4, 43.4, -3.4], [21.7, 14.6, 45, 21.7], [21.7, -3.4, 43.6, 3.7], [-36.5, 14.6, -4.9, 21.7], [-45, -12, -36.5, 21.7]]) d.box(a, b, e, f, 0, H, W, more); d.box(-48.3, -29.1, -20.9, -12, 0, 7, W, more);
  const line = (side, w, a, b, e) => { for (const t of steps(a, b, 3.6)) { d.arch(side, w, t, 1.5, 0.3, 4.9, PINK, 0.14); d.arch(side, w, t, 1.12, 0.3, 4.5, IN, 0.22); d.arch(side, w, t, 1.4, 6, 10.3, PINK, 0.14); d.arch(side, w, t, 1.05, 6.3, 9.9, IN, 0.22); } side === "v" ? d.box(a, w - 0.3, b, w + 0.3, 5.3, 5.7, PINK) : d.box(w - 0.3, a, w + 0.3, b, 5.3, 5.7, PINK); side === "v" ? d.box(a, w - 0.35, b, w + 0.35, 10.9, 12.3, W) : d.box(w - 0.35, a, w + 0.35, b, 10.9, 12.3, W); };
  line("v", 28.7, -44, 44.4); line("u", 45, -11, 28.4);
  // The gable with the old bells over the middle of the west side.
  for (const [h, t] of [[3.6, 13.4], [2.4, 14.6], [1.2, 15.6]]) d.on("v", 28.5, 0, h, 12.3, t, W, 0.45); d.arch("v", 28.5, 0, 0.7, 12.6, 14.6, IN, 0.55);
  save("r20258281", "Edificio Central de la Universidad Autónoma de Sinaloa", d, [page("universidad-autonoma-de-sinaloa")], `The height of about 12 m to the parapet is estimated from the photos and ${TOPS}. The arches are drawn on the west and north sides, toward the square and the street, and their number and the place of the gable are estimated. ${BY}`);
}

// The bus station: brown block walls with a cream band, and a low canopy on pairs of steel posts all along the bus bays.
{
  const d = draw([24.79745, -107.432091], 20.6), B = "#7d5f4e", CREAM = "#dfd3b8", GL = "#3b464b", STEEL = "#8b8d90", ROOF = "#cfcabf", more = { roofColor: ROOF };
  const plan = [[-48.1, 158.7], [-86.1, 158.8], [-86.2, -10.3], [-86.6, -47.8], [-36.3, -98.5], [-27.1, -101.8], [160.2, -101.8], [160.5, -70.6], [160.9, -33.3], [109.7, -33.9], [109.7, -44.8], [9.8, -43.9], [-31.2, -43.8], [-41.1, -34], [-41.1, 7.7], [-49.2, 7.3], [-48.5, 64.2], [-40.6, 64.7], [-40.2, 101.7], [-48.5, 101.3]], halls = [[-71, -42, -49.4, 156], [-30, -86, 158, -45]];
  d.add(plan, 5.4, 6.6, CREAM, more); d.add([[-71, -42], [-30, -86], [-30, -45], [-42, -34], [-49.4, -34]], 0, 9.4, B, more);
  for (const [a, b, c, e] of halls) { d.box(a, b, c, e, 0, 9.4, B, more); d.box(a - 0.15, b - 0.15, c + 0.15, e + 0.15, 7.6, 9.2, CREAM, more); }
  for (const t of steps(-36, 154, 9)) { d.on("u", -71, t, 3.1, 1.1, 4.4, GL); d.on("u", -49.4, t, 3.1, 0.4, 4.4, GL); } for (const t of steps(-26, 156, 9)) { d.on("v", -86, t, 3.1, 1.1, 4.4, GL); d.on("v", -45, t, 3.1, 0.4, 4.4, GL); }
  const pair = (u, v) => { for (const e of [-0.7, 0.7]) d.box(u + e - 0.28, v - 0.28, u + e + 0.28, v + 0.28, 0, 5.4, STEEL); };
  for (const t of steps(-44, 157, 14)) pair(-83, t); for (const t of steps(-24, 158, 14)) pair(t, -98.6); for (const k of [0.25, 0.5, 0.75]) pair(-84 + 49 * k, -46 - 49 * k);
  save("w187560844", "Central de Autobuses Millenium Culiacán", d, [photo("Central Internacional de Autobuses, Culiacán, 14 de julio de 2022 05.jpg"), photo("Central Internacional de Autobuses, Culiacán, 14 de julio de 2022 39.jpg")], `The walls, the canopy and its posts are drawn from photos of the bus bays (CC0). The height of 9.4 m is the middle one of ${TOPS}. No photo shows the side toward the parking lot, so it is estimated.`);
}

const GLASS = "#3f4d58";
/** Turns meters east and north of the map's center into a drawing's own u and v. */
const local = ([lat, lon], turn) => { const c = cos((turn * PI) / 180), s = sin((turn * PI) / 180), x0 = (lon + 107.4245) * 101050, y0 = (lat - 24.799) * KY; return (x, y) => [(x - x0) * c + (y - y0) * s, -(x - x0) * s + (y - y0) * c]; };
// The Forum mall: halls of many heights with gray and terracotta roofs, and the brick store in the west with its round openings, green glass and white corner.
{
  const at = [24.814015, -107.400458], d = draw(at, 40.2), P = local(at, 40.2), WALL = "#e9e4d9", BRICK = "#b8683d", GREEN = "#4f9384", RED = { roofColor: "#96685b" }, PALE = { roofColor: "#cbc7bd" }, U = [[-118.2, -38.9], [-85, -55.3], [-86.9, -60.2], [-81, -63.8], [-70.6, -65.9], [-65.3, -74.2], [-53, -68.2], [-49.9, -72.8], [-43.3, -69], [-37.7, -78.5], [7.2, -101.1], [9.6, -96.8], [66, -128.7], [76, -125.1], [116.1, -55.6], [64.1, -26.6], [62.2, -29.6], [57.2, -27], [45.2, -11.4], [56.7, -4.7], [63.9, -12.9], [87.7, -25.5], [129.3, -51.8], [152.7, -53.1], [152.6, -24.2], [132.9, 40.3], [118, 41.5], [116.2, 78.8], [94.8, 78.4], [94.4, 97.9], [53.8, 97.4], [53.9, 91.7], [43.3, 93.1], [41.4, 93.2], [41.4, 122.4], [48.4, 122.4], [47.4, 196.7], [-58.2, 196.7], [-59, 105.6], [-63.9, 105.4], [-63.1, 29.1], [-74.3, 6.8], [-38.5, -12.9], [-41.4, -17.7], [-53.4, -10.8], [-56.2, -14.7], [-76.1, -3.7], [-77.1, -5.6], [-85, -9.9], [-83.7, -12.7], [-91.5, -16.5], [-95.5, -8.8], [-102.3, -12.5], [-104.2, -11.3]];
  d.add(U, 0, 8.6, WALL, RED);
  const hall = (list, top, wall = WALL, more = PALE) => d.add(list.map(([x, y]) => P(x, y)), 0, top, wall, more);
  hall([[2366, 1572], [2400, 1577], [2428, 1575], [2437, 1588], [2450, 1590], [2442, 1648], [2412, 1656], [2380, 1650], [2376, 1620], [2362, 1597]], 16.5, WALL, RED); hall([[2378, 1586], [2424, 1590], [2420, 1640], [2388, 1634]], 17.6);
  hall([[2450, 1632], [2494, 1640], [2490, 1662], [2447, 1655]], 12.2); hall([[2494, 1674], [2514, 1678], [2510, 1699], [2497, 1692]], 13); hall([[2505, 1604], [2562, 1617], [2553, 1668], [2500, 1657]], 9.6); hall([[2500, 1734], [2556, 1722], [2552, 1744], [2508, 1772]], 9.8);
  // Long halls under low gables, side by side, from the store to the river.
  for (const [u0, u1, v0, v1, top] of [[-41, -20, 10, 104, 14], [-17, 3, 8, 104, 13.2], [6, 24, 14, 92, 12.2]]) d.box(u0, v0, u1, v1, 0, top, WALL, { ...PALE, roof: "gable", roofHeight: 1.6 });
  d.box(27, 20, 46, 66, 0, 11, WALL, RED); d.box(52, 18, 99, 88, 0, 14.6, WALL, { ...PALE, roof: "gable", roofHeight: 2.2 }); d.box(49.5, 15, 51.5, 90, 0, 15, WALL); d.box(52, 88, 97, 92, 0, 14, WALL);
  // The brick store.
  const [v0, v1] = [108, 196.6]; d.box(-58, v0, 47.6, v1, 0, 15.2, BRICK, PALE); d.box(-58.3, v0, 47.9, v1 + 0.3, 14.7, 15.4, "#cfc6b8", PALE); d.box(-46, v0 + 6, 30, v1 - 8, 15, 17.4, "#cfcabf", { roofColor: "#c4beb0", roof: "gable", roofHeight: 1.4 }); d.box(-56, 95, -34, 124, 0, 20, WALL, PALE);
  for (const u of steps(-56, 40, 8)) { d.on("v", v1, u, 0.85, 12.5, 13.7, "#efe3c6", 0.14); d.on("v", v1, u, 0.6, 12.2, 14, "#efe3c6", 0.14); } for (const v of steps(112, 190, 8)) if (Math.abs(v - 152) > 8) { d.on("u", 47.6, v, 0.85, 12.5, 13.7, "#efe3c6", 0.14); d.on("u", 47.6, v, 0.6, 12.2, 14, "#efe3c6", 0.14); }
  d.box(43.4, 192.4, 48.8, 197.8, 0, 13, "#e6ddcc"); d.box(46, 147, 48.8, 157, 0, 17.2, GREEN); for (const h of steps(1, 16, 3)) d.on("u", 48.8, 152, 5, h, h + 0.16, "#cfe0d9", 0.05); d.on("u", 48.9, 152, 3, 0, 3, GLASS, 0.1);
  // A bowed window of green glass on the side of the large car park.
  { const bow = Array.from({ length: 13 }, (_, i) => { const k = i / 12; return [-22 + 34 * k, v1 + 3.4 * sin(PI * k)]; }); d.add([...bow, [12, v1 - 0.5], [-22, v1 - 0.5]], 4.2, 9.4, GREEN); d.add([...bow.map(([u, v]) => [u, v + 0.15]), [12, v1 - 0.5], [-22, v1 - 0.5]], 9.4, 9.8, "#d8cdb9"); d.add([...bow.map(([u, v]) => [u, v + 0.15]), [12, v1 - 0.5], [-22, v1 - 0.5]], 3.8, 4.2, "#d8cdb9"); for (const h of [5.9, 7.6]) d.add([...bow.map(([u, v]) => [u, v + 0.06]), [12, v1 - 0.5], [-22, v1 - 0.5]], h, h + 0.12, "#cfe0d9"); }
  // Glass doors and orange awnings of the entrances beside the hotel.
  for (const [x, y] of [[2392, 1783], [2420, 1789]]) { const [u, v] = P(x, y); d.box(u - 5, v - 3, u + 5, v + 2, 0, 5.4, GLASS); d.box(u - 5.6, v - 3, u + 5.6, v + 3, 5.4, 6, "#d8d2c4"); }
  for (const [u, v] of [[-30, 30], [-30, 62], [-7, 40], [15, 60], [36, 40], [70, 40], [85, 70], [-10, -30], [30, -20], [50, -45], [-60, -50], [-45, -30]]) d.box(u, v, u + 4, v + 2.6, 8, v > 0 ? 15.6 : 10.6, "#b9bcbb");
  save("w189152801", "Forum Culiacán", d, [page("forum-culiacan"), page("parque-las-riberas-de-culiacan")], `Drawn from aerial and ground photos, without signs. Where each hall stands and how high it is are read from ${TOPS}, and simplified. ${BY}`);
}

// The towers of Tres Ríos. The satellites give where each part stands and how high it is.
/** Panes in rows on one side of a tower. */
const panes = (d, side, w, from, to, n, half, base, floors, storey, tall, color, out) => { for (let k = 0; k < floors; k++) for (const t of steps(from, to, (to - from) / n)) d.on(side, w, t, half, base + k * storey, base + k * storey + tall, color, out); };
{
  // Cuatro Ríos: two towers on a shopping center beside the Humaya.
  const d = draw([24.82371, -107.400751], 0), BROWN = "#b98a62", STONE = "#d3c7b6", RED = { roofColor: "#a3604f" }, PALE = { roofColor: "#cfc9bd" };
  d.add([[-48, -4], [58, -9], [58, 50], [-46, 50]], 0, 31, BROWN, PALE); d.box(-36, 20, 24, 46, 31, 43, BROWN, PALE); d.box(-46, 88, 12, 107, 0, 11, STONE, PALE);
  d.add([[-55, -100], [-52, -60], [-47, -28], [-41, -20], [-41, -4], [13, -6], [13, -16], [1, -24], [-11, -37], [-22, -54], [-24.5, -63], [-26, -100]], 0, 19, BROWN, RED); d.box(-57, -135, -27, -100, 0, 21, BROWN, RED);
  for (const [v0, v1, w] of [[-132, -103, -57], [-97, -66, -55], [-60, -32, -52]]) for (const h of [0.6, 6.4, 12.2]) { d.on("u", w, (v0 + v1) / 2, (v1 - v0) / 2, h, h + 4, GLASS, 0.5); d.on("u", w, (v0 + v1) / 2, (v1 - v0) / 2 + 0.6, h + 4, h + 5.2, STONE, 1.6); }
  for (const [u0, v0, u1, v1, top] of [[-34, 50, 3, 86, 118], [24, 54, 53, 87, 100]]) {
    d.box(u0, v0, u1, v1, 0, top, STONE, PALE); const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
    for (const [side, w, m, half] of [["v", v0, mu, (u1 - u0) / 2], ["v", v1, mu, (u1 - u0) / 2], ["u", u0, mv, (v1 - v0) / 2], ["u", u1, mv, (v1 - v0) / 2]]) {
      const low = side === "v" && w === v0 ? 46 : 9; // The shopping center hides the lower floors of the south side.
      for (const t of [0.34, 0.5, 0.66, 0.82]) for (const e of [-1, 1]) d.on(side, w, m + e * half * t, 0.55, low, top - 2, GLASS, 0.15);
      d.on(side, w, m, 3, low, top - 2, "#5a5650", 0.12); for (let h = low; h < top - 4; h += 4.1) d.on(side, w, m, 3, h, h + 0.9, STONE, 0.5);
    }
  }
  d.box(-24, 60, -7, 76, 118, 120.43, STONE, PALE);
  save("w582752323", "Cuatro Ríos", d, [page("parque-las-riberas-de-culiacan")], `Two towers on a shopping center, drawn from a photo taken during construction. Where the towers and wings stand, and the heights of the wings, are from ${TOPS}. The satellites stop near 100 m, so the second tower may be higher. No source says which tower is Torre Miletto, so the 120.43 m is given to the western one, which was finished first. ${BY}`,
    { height: { value: 120.43, source: "https://www.luznoticias.mx/2025-06-05/sinaloa/este-es-el-edificio-mas-alto-de-culiacan-cuanto-mide-y-cuantos-pisos-tiene/247368", checked: "2026-12-28" } });
}
{
  // Torre Tres Ríos: a slim cream tower with rounded balconies, a lower shoulder and a mast, on a two-storey base.
  const d = draw([24.815717, -107.399455], -36.6), CREAM = "#e8dabf", BASE = "#e3dccd", ROOF = { roofColor: "#d5cfc3" };
  d.add([[-43.7, -17.6], [18.5, -17.7], [19.5, 4.6], [24.9, 4.6], [24.7, 13], [-43.8, 13]], 0, 9, BASE, ROOF); d.box(-20, -14, 18, 12.4, 9, 13, BASE, ROOF); d.ring(-41, -2.3, 14, 0, 9, BASE, { n: 20, ...ROOF });
  for (const h of [0.6, 5]) { d.on("v", -17.7, -12, 28, h, h + 3, GLASS, 0.2); d.on("v", 13, -12, 28, h, h + 3, GLASS, 0.2); }
  for (const [u0, u1, v0, v1, top, side] of [[-12, 9, -8.5, 13, 80, 1], [9, 19, -6, 11, 49, 0]]) {
    d.box(u0, v0, u1, v1, 0, top, CREAM, ROOF); const n = Math.round((top - 14) / 3.95);
    for (let k = 0; k < n; k++) { const h = 14 + k * 3.95; d.on("v", v0, (u0 + u1) / 2, (u1 - u0) / 2 - 1.2, h + 1.1, h + 3, GLASS, 0.15); d.box(u0 - (side ? 1.1 : 0), v0 - 1.6, u1 + (side ? 0 : 1.1), v0 + 0.1, h, h + 0.9, CREAM); d.on("u", side ? u0 : u1, (v0 + v1) / 2 - 2, 5.5, h + 1.1, h + 3, GLASS, 0.15); if (k % 2) d.ring(side ? u0 + 1 : u1 - 1, v0 + 0.6, 2.6, h, h + 0.9, CREAM, { n: 12 }); }
  }
  d.box(-13, -9.6, 10, 13.6, 80, 81, CREAM, ROOF); d.ring(-4, 2, 5, 81, 84.5, CREAM, { n: 16, ...ROOF }); d.ring(-4, 2, 0.45, 84.5, 97, "#d8d8d4", { n: 6 });
  save("w596773302", "Torre Tres Ríos", d, [page("torre-tres-rios")], `Drawn from photos. The roof at about 80 m and the shoulder at 49 m are read from ${TOPS}, and the mast is estimated from a photo. ${BY}`);
}
{
  // Torre Santa María: a stepped white block with green glass, on a low base.
  const d = draw([24.815191, -107.398683], -36.1), WHITE = "#ece7dc", GREEN = "#5f857c", ROOF = { roofColor: "#d8d3c8" };
  d.add([[-22.2, -24], [33.4, -24], [33.3, 17.1], [-22.2, 17.1]], 0, 12.6, WHITE, ROOF); d.box(6, -5, 28, 16, 12.6, 46, WHITE, ROOF); d.box(9, -1, 25, 13, 46, 52, WHITE, ROOF);
  for (const [side, w, a, b] of [["v", -5, 7, 27], ["v", 16, 7, 27], ["u", 6, -4, 15], ["u", 28, -4, 15]]) panes(d, side, w, a, b, 5, 1.5, 14, 8, 4, 2.7, GREEN, 0.15);
  for (const [side, w, a, b] of [["v", -1, 10, 24], ["v", 13, 10, 24], ["u", 9, 0, 12], ["u", 25, 0, 12]]) d.on(side, w, (a + b) / 2, (b - a) / 2, 47.4, 50.6, GREEN, 0.15);
  for (const [side, w, a, b] of [["v", -24, -21, 32], ["v", 17.1, -21, 32], ["u", -22.2, -23, 16], ["u", 33.4, -23, 16]]) for (const h of [1, 5, 9]) d.on(side, w, (a + b) / 2, (b - a) / 2, h, h + 2, GREEN, 0.15);
  save("w1361174720", "Torre Santa María", d, [page("torre-tres-rios")], `Drawn from photos. Heights and the place of each part are read from ${TOPS}. ${BY}`);
}
{
  // Hotel Lucerna: a long sand-colored slab with an arched top floor and small domes.
  const d = draw([24.813755, -107.398267], -11.1), SAND = "#dcc59d", ROOF = { roofColor: "#cbb894" };
  d.box(-24, -12.3, 24, 7.7, 0, 37, SAND, ROOF); d.box(-24.5, -12.8, 24.5, 8.2, 32.4, 33, "#cbb086"); d.box(-24.5, -12.8, 24.5, 8.2, 4.4, 5, "#cbb086"); d.box(-28.5, -8, -24, 3.6, 0, 34, SAND, ROOF); d.box(24, -6, 28, 5, 0, 12, SAND, ROOF);
  for (const w of [-12.3, 7.7]) { panes(d, "v", w, -23, 23, 12, 1.1, 5.8, 8, 3.3, 2, "#5b4d3f", 0.15); for (const t of steps(-23, 23, 3.83)) d.arch("v", w, t, 1.3, 33.4, 36.4, "#5b4d3f", 0.15); d.on("v", w, 0, 22, 0.6, 3.8, "#5b4d3f", 0.15); }
  for (const u of [-21, 21]) { d.ring(u, -2.3, 3, 37, 39.4, SAND, { n: 12 }); d.dome(u, -2.3, 2.8, 39.4, 41.6, "#b9855a"); }
  save("w194368444", "Hotel Lucerna", d, [page("torre-tres-rios")], `Drawn from photos. The height is read from ${TOPS}. ${BY}`);
}
{
  // Hotel One: cream ends and a blue middle, beside the mall's entrance.
  const at = [(1807.5 / KY) + 24.799, 2456.5 / 101050 - 107.4245], d = draw(at, 41.2), CREAM = "#e9e1cd", BLUE = "#2f6cab", ROOF = { roofColor: "#b8a79b" }, H = 27;
  d.box(-15.8, -9.4, 15.8, 9.4, 0, H, CREAM, ROOF); for (const v of [-9.5, 9.5]) d.box(-5.6, Math.min(v, v * 0.9), 6.4, Math.max(v, v * 0.9), 0, H + 0.8, BLUE, ROOF); d.box(-3, -5, 4, 5, H, H + 3, BLUE, ROOF); d.box(15.6, -5, 16.1, 1.6, 2, H - 1.5, BLUE); d.box(16, -2.6, 16.3, -0.8, 3, H - 2.5, "#dfe6e2");
  for (const w of [-9.5, 9.5]) panes(d, "v", w, -15, 15, 9, 0.6, 3.9, 7, 3.2, 1.4, "#c3ced4", 0.12); for (const w of [-9.5, 9.5]) d.on("v", w, 0, 6, 0.3, 3, GLASS, 0.2);
  save("w1053721264", "Hotel One", d, [page("forum-culiacan"), page("torre-tres-rios")], `Drawn from photos, without its sign. The height is read from ${TOPS}. ${BY}`);
}
{
  // Unidad de Gobierno, on the bank of the Humaya: a long white wing with narrow windows, a passage under it, a corner of glass, and a second wing.
  const at = [(3236 / KY) + 24.799, 2121 / 101050 - 107.4245], WHITE = "#f0eeea", TEAL = "#46696a", DARKW = "#4b5557", ROOF = { roofColor: "#a5493d" };
  {
    const d = draw(at, 2.95), E = 13.3, H = 24;
    d.box(-13.3, -56.4, E, -42, 0, 17.5, WHITE, ROOF); d.box(-13.3, -42, E, -2, 0, H - 1.5, WHITE, ROOF); d.box(-13.3, -2, E, 25, 13.5, H, WHITE, ROOF); d.box(-13.3, 25, E, 57, 0, H, WHITE, ROOF); d.box(-13.3, -2, -9.5, 25, 0, 13.5, WHITE);
    for (const [w, lines] of [[E, 1], [-13.3, 0]]) { for (const v of steps(-55, -43, 2.4)) d.on("u", w, v, 0.45, 3.6, 15.6, DARKW, 0.1); for (const v of steps(-40, -5, 2.6)) d.on("u", w, v, 0.5, 8, 18.4, DARKW, 0.1); for (const v of steps(-40, -5, 3)) d.on("u", w, v, 0.55, 20, 21.2, DARKW, 0.1); for (const v of steps(-38, -6, 5)) d.on("u", w, v, 0.7, 2.2, 3.8, DARKW, 0.1); if (lines) d.on("u", w, 11.5, 12, 18.6, 22, TEAL, 0.12); }
    for (const v of [30, 33]) d.on("u", E, v, 0.35, 18, 20.4, DARKW, 0.1); for (const [x, y] of [[-9, 57], [E - 10, 57]]) d.box(x, y - 1, x + 8, y + 0.2, 4, H - 2, TEAL);
    // The glass corner toward the car park, and the open stairs beside it.
    d.box(3, 57, 13, 76, 0, H + 1.6, WHITE, ROOF); for (const [side, w, t, half] of [["u", 13, 69, 5], ["v", 76, 8.4, 3.6]]) { d.on(side, w, t, half, 0.4, H - 1.6, TEAL, 0.14); for (const h of steps(3.5, H - 3, 3.4)) d.on(side, w, t, half, h, h + 0.22, "#dfe3df", 0.2); }
    for (const [u, v] of [[-8, -48], [-6, -30], [-6, -14], [-5, 8], [-6, 36], [-6, 46]]) d.box(u, v, u + 4, v + 9, H - (v < -42 ? 6.6 : v < -2 ? 1.6 : 0.1), H + (v < -42 ? -4.8 : v < -2 ? 0.2 : 1.7), "#9da19f");
    save("w190381036", "Unidad de Gobierno", d, [page("parque-las-riberas-de-culiacan"), "https://www.luznoticias.mx/2021-06-14/sinaloa/inaugura-quirino-ordaz-la-unidad-de-gobierno-en-culiacan/117852"], `Drawn from an aerial photo, without its sign. The map still has an earlier owner's name. The news page places it in Tres Ríos in front of the stadium's car park, which fits this outline. The height of about 24 m is read from ${TOPS}. ${BY}`);
  }
  {
    const d = draw([(3307.4 / KY) + 24.799, 2076 / 101050 - 107.4245], 0.2), H = 24;
    d.box(-26.3, -10.2, 26.3, 10.4, 0, H, WHITE, ROOF); for (const w of [-10.2, 10.4]) for (const u of steps(-21, 21, 2.8)) d.on("v", w, u, 0.45, 1.2, H - 3.4, DARKW, 0.1); for (const u of [-18, -4, 10]) d.box(u, -4, u + 10, 0, H, H + 1.7, "#9da19f");
    save("w190381047", "Unidad de Gobierno, ala poniente", d, [page("parque-las-riberas-de-culiacan")], `Drawn from an aerial photo, without its sign. The height of about 24 m is read from ${TOPS}. ${BY}`);
  }
}
{
  // Torre Tres Afluencias: three heights on the map's outline. No open photo shows it, so it stays plain.
  const d = draw([24.818424, -107.405014], 0), W = "#d6d3cb", more = { windows: "auto", roofColor: "#c9c4b8" };
  d.add([[-24, -5.4], [38.1, -24.1], [39.8, -18.2], [47.1, -21], [55.1, 3.5], [-17.7, 26.6]], 0, 68, W, more); d.add([[-41.7, -0.4], [-24, -5.4], [-17.7, 26.6], [-26.9, 20.6], [-31.4, 8.4], [-38.4, 10]], 0, 74, W, more); d.add([[-12, -7], [14, -14], [19, 6], [-6, 15]], 68, 79, W, more);
  save("w584075853", "Torre Tres Afluencias", d, [], `No openly licensed photo was found, so only the outline and the three heights, read from ${TOPS}, are true to the place. Windows and color are typical ones.`);
}
{
  // The science center: white halls around an open court.
  const d = draw([24.829199, -107.385311], 0), W = "#efece4", R = { roofColor: "#dedad0" };
  d.add([[-63, 14.8], [-64.4, 28.1], [-50.4, 38.9], [-35.2, 32.5], [-22.5, 41.4], [-13, 37], [-13, 13], [-42.8, 6.6]], 0, 12.5, W, R); d.add([[-13, 8], [-13, 37], [3.1, 30.3], [11, 36], [11, 3], [-6, -0.6]], 0, 15.5, W, R);
  d.add([[11, -2], [11, 36], [25.3, 46.8], [35.7, 41.9], [45.1, 48.6], [46.6, 37.7], [51.5, 37.5], [52.7, 21.6], [50.4, 19.2], [32, 12], [30, -4]], 0, 17, W, R); d.ring(-1, 20, 7, 15.5, 21.5, "#a9adb0", { n: 16, roof: "pointed", roofHeight: 5.9, roofColor: "#a9adb0" });
  d.add([[-48.6, -22.6], [-47.6, -25.3], [-10, -21.6], [-12.2, -4.5], [-42.6, 1.4], [-49.1, -1.3]], 0, 3.2, W, R); d.add([[32, -6], [38.8, -21.9], [50.5, -27.5], [61.4, -20.2], [59.4, -8.6], [52.7, 12]], 0, 3.2, W, R);
  save("w185395338", "Centro de Ciencias de Sinaloa", d, [photo("Centro de Ciencias de Sinaloa.jpg"), photo("CCdeS.jpg")], `White halls and a gray cone, drawn from two photos (CC BY-SA 4.0), without its lettering. The heights of the halls are read from ${TOPS}. Which hall carries the cone is estimated.`);
}

// ---------------------------------------------------------------- Campuses
// Ciudad Universitaria, the Tecnológico de Culiacán, the Tec de Monterrey, the UAdeO and the USE. Outlines are from OpenStreetMap, and the height of each building was read from the satellites into culiacan-campus.json.
const CAMPUS = JSON.parse(readFileSync(new URL("culiacan-campus.json", import.meta.url), "utf8"));
/** A drawing in meters east and north of an outline's first corner, with the outline counterclockwise. */
function plot({ ring }) {
  const [o] = ring, kx = KY * cos((o[0] * PI) / 180), d = draw(o, 0), open = ring.slice(0, -1).map(([lat, lon]) => [(lon - o[1]) * kx, (lat - o[0]) * KY]), size = open.reduce((n, [x, y], i) => { const [a, b] = open[(i + 1) % open.length]; return n + x * b - a * y; }, 0), r = size > 0 ? open : [...open].reverse();
  return { d, r, xy: (x, y) => [x - (o[1] + 107.4245) * 101050, y - (o[0] - 24.799) * KY] };
}
/** Every straight side as its length and a way to put a piece on it: `t` along the side and `o` outward, in meters. */
const sidesOf = (d, r) => r.map((a, i) => {
  const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1], -u[0]], at = (t, o) => [a[0] + u[0] * t + n[0] * o, a[1] + u[1] * t + n[1] * o];
  return { l, u, n, at, put: (t0, t1, o0, o1, base, top, color, more) => d.add([at(t0, o0), at(t0, o1), at(t1, o1), at(t1, o0)].reverse(), base, top, color, more) };
});
/** The outline moved outward by `by` meters. */
const widen = (r, by) => r.map((p, i) => { const a = r.at(i - 1), b = r[(i + 1) % r.length], n = (q, s) => { const l = Math.hypot(s[0] - q[0], s[1] - q[1]) || 1; return [(s[1] - q[1]) / l, -(s[0] - q[0]) / l]; }, [m, k] = [n(a, p), n(p, b)], c = Math.max(0.35, 1 + m[0] * k[0] + m[1] * k[1]); return [p[0] + ((m[0] + k[0]) * by) / c, p[1] + ((m[1] + k[1]) * by) / c]; });
/** A school building: floors with bands of windows between posts, open corridors along its longest side, and a flat roof with water tanks. */
function hall(b, { wall, trim = wall, post = wall, glass = "#48545a", roof = "#d3d0c8", walk = true, fascia = 0.9, every = 6 }) {
  const { d, r } = plot(b), H = Math.max(3.4, b.top), floors = Math.max(1, Math.round(H / 3.6)), storey = (H - 0.4) / floors, sides = sidesOf(d, r), long = Math.max(...sides.map((s) => s.l)), first = sides.findIndex((s) => s.l === long);
  d.add(r, 0, H, wall, { roofColor: roof }); d.add(widen(r, walk ? 0.5 : 0.25), H - fascia, H + 0.35, trim, { roofColor: roof });
  sides.forEach((s, i) => {
    if (s.l < 7) return; const out = walk && (i === first || (s.l > long * 0.85 && i % 2 === first % 2 && floors > 1 && r.length > 5)), n = Math.max(1, Math.round(s.l / every)), gap = s.l / n;
    for (let k = 0; k < floors; k++) { const y = k * storey; if (s.l > 12) s.put(0.9, s.l - 0.9, 0.02, 0.1, y + (out ? 0.2 : 1.1), y + Math.min(storey - 0.5, 2.9), glass); if (out && k) { s.put(0, s.l, 0, 2, y - 0.25, y, trim); s.put(0, s.l, 1.88, 2, y, y + 1, trim); } }
    for (let k = 0; k <= n; k++) { const t = Math.min(s.l - 0.25, Math.max(0.25, k * gap)); s.put(t - 0.2, t + 0.2, 0, out ? 0.22 : 0.3, 0, H - 0.5, post); if (out && floors > 1) s.put(t - 0.17, t + 0.17, 1.66, 2, 0, H - 0.5, post); }
    if (out) s.put(0, s.l, 0, 2.2, H - 0.45, H + 0.35, trim, { roofColor: roof });
  });
  const c = [0, 1].map((k) => r.reduce((t, p) => t + p[k], 0) / r.length), s = sides[first], in1 = r.length < 6; // Tanks and air conditioners, only where the middle of the outline is surely roof.
  if (in1) for (const [t, k, w] of [[-0.3, 0.1, 1.1], [-0.05, -0.12, 0.8], [0.22, 0.08, 1.1], [0.34, -0.1, 0.8]]) { const p = [c[0] + s.u[0] * s.l * t + s.n[0] * s.l * k * 0.4, c[1] + s.u[1] * s.l * t + s.n[1] * s.l * k * 0.4]; d.add([[-w, -w], [w, -w], [w, w], [-w, w]].map(([x, y]) => [p[0] + s.u[0] * x + s.n[0] * y * 0.7, p[1] + s.u[1] * x + s.n[1] * y * 0.7]), H + 0.2, H + 1.4, w > 1 ? "#c5c8c8" : "#4b4e50"); }
  return d;
}
const campus = (key, names, page, look, special = {}) => { for (const [id, b] of Object.entries(CAMPUS[key].buildings)) if (b.top && special[id] !== null) (special[id] ?? ((x) => save(id, x.name ?? names, hall(x, look(x, id)), page, look.notes)))(b, id); };

// Ciudad Universitaria: white halls with flat pale roofs, some with blue, and the brick-red Torre Académica.
{
  const from = [page("universidad-autonoma-de-sinaloa")], look = (b, id) => { const k = Number(id.slice(-2)) % 5; return { wall: ["#e9e5da", "#e3ddcf", "#ece9e1", "#dfd9cc", "#e9e5da"][k], trim: ["#f1eee6", "#e8e3d7", "#3a68a6", "#f1eee6", "#ded7c8"][k], roof: k === 4 ? "#a99a8f" : "#dbd9d2" }; };
  look.notes = `The outline is from OpenStreetMap and the height from ${TOPS}. The white walls, pale roofs and open corridors follow aerial photos of the campus. The number of windows and posts, and which halls have blue edges, are estimated. ${BY}`;
  campus("uas", "Universidad Autónoma de Sinaloa", from, look, {
    w268795875: null, w289026180: null,
    w262526484: (b, id) => {
      const { d, r } = plot(b), RED = "#b8512f", DARK = "#9c4226", ROOF = { roofColor: "#d9d2c6" }, s = sidesOf(d, r);
      const { xy } = plot(b), P = (list) => list.map(([x, y]) => xy(x, y));
      d.add(r, 0, 11, RED, ROOF); d.add(widen(r, 0.15), 10.2, 11.4, DARK, ROOF);
      // The stage tower in the west, the sloping hall in front of it, a low vault and the wing of classrooms.
      d.add(P([[4186, 2525], [4204, 2534], [4213, 2516], [4195, 2507]]), 0, 21, RED, ROOF); d.add(P([[4206, 2527], [4226, 2536], [4240, 2508], [4214, 2495], [4202, 2519]]), 0, 16.5, RED, { ...ROOF, roof: "slope", roofHeight: 2.4, slopeToward: 120 });
      d.add(P([[4228, 2537], [4243, 2543], [4256, 2517], [4241, 2510]]), 11, 15, "#c9c2ae", { roofColor: "#c4bfae", roof: "gable", roofHeight: 2.6 }); d.add(P([[4246, 2500], [4262, 2508], [4270, 2491], [4254, 2483]]), 0, 13.5, RED, ROOF);
      for (const q of s) if (q.l > 12) { for (const h of [1.2, 5]) for (const t of steps(2, q.l - 2, 4.2)) q.put(t - 1.1, t + 1.1, 0.02, 0.12, h, h + 1.7, "#3d3a3c"); q.put(0, q.l, 0, 0.25, 8.2, 8.5, DARK); }
      save(id, "Torre Académica UAS", d, from, `Drawn from three aerial photos: brick-red blocks, a high stage tower, a sloping hall, a low vault and a wing with small windows. Where each part stands and how high it is are read from ${TOPS} and simplified. ${BY}`);
    },
    w268795882: (b, id) => {
      const { d, r } = plot(b), s = sidesOf(d, r); d.add(r, 0, 10.4, "#d9d4c8", { roofColor: "#d2cfc6" }); d.add(widen(r, 1.2), 8.7, 11.2, "#ece8de", { roofColor: "#d9d6cd" }); d.add(widen(r, 1.6), 4.6, 5.3, "#ece8de");
      for (const q of s) if (q.l > 10) { q.put(1, q.l - 1, 0.02, 0.12, 0.5, 4.4, "#3f4c52"); q.put(1, q.l - 1, 0.02, 0.12, 5.4, 8.5, "#3f4c52"); for (const t of [0.4, ...steps(1, q.l - 1, 4.5), q.l - 0.4]) q.put(t - 0.18, t + 0.18, 0, 1.35, 0, 8.8, "#e6e1d5"); }
      save(id, b.name, d, from, `The outline is from OpenStreetMap and the height of about 11 m from ${TOPS}. No open photo shows the library up close, so its glass front between white fins under a heavy flat roof is estimated from an aerial photo. ${BY}`);
    },
  });
}

// The UAdeO: cream walls under broad brick-red roofs. The theater is a model.
{
  const from = [page("universidad-de-occidente")], CREAM = "#e6dfcf", RED = "#8e3d2c", look = (b) => ({ wall: CREAM, trim: RED, post: CREAM, roof: "#cfc8ba", walk: b.top > 6, fascia: 1.3 });
  look.notes = `The outline is from OpenStreetMap and the height from ${TOPS}. The cream walls and the brick-red edge of the roof follow photos of the campus. The number of windows and posts is estimated. ${BY}`;
  const red = (b, id) => { // Two floors of cream and glass, with a brick-red block in the middle and a red band all around the top.
    const { d, r } = plot(b), s = sidesOf(d, r), H = b.top; d.add(r, 0, H, CREAM, { roofColor: "#cfc8ba" }); d.add(widen(r, 0.8), H - 1.9, H + 0.5, RED, { roofColor: "#cfc8ba" });
    for (const q of s) if (q.l > 14) { const m = q.l / 2; for (const [t0, t1] of [[1, m - 5.4], [m + 5.4, q.l - 1]]) { if (t1 - t0 < 1.5) continue; q.put(t0, t1, 0.02, 0.12, H * 0.42, H - 2, "#46616e"); q.put(t0, t1, 0.02, 0.12, 0.4, H * 0.3, "#46616e"); q.put(t0 - 0.4, t1 + 0.4, 0, 0.7, H * 0.3, H * 0.42, "#efe9db"); } q.put(m - 5.2, m + 5.2, 0, 1.1, 0, H - 1.6, "#9a4a35"); q.put(m - 1.8, m + 1.8, 1.1, 1.2, 0, 3, "#39434a"); q.put(m - 4.4, m + 4.4, 1.1, 1.2, H * 0.5, H - 2.4, "#46616e"); }
    save(id, b.name, d, from, `Drawn from a photo of one front, and repeated on the other long sides. The outline is from OpenStreetMap and the height from ${TOPS}. ${BY}`);
  };
  campus("uadeo", "Universidad Autónoma de Occidente", from, look, { w1570572652: null, w1594780976: null, w1594780977: null, w1594780978: null, w1573154212: null, w189803239: red, w189803218: red });
}

// The Tec de Monterrey: cream buildings with rows of windows. The low student center has a plain front over round steps.
{
  const from = [page("campus-sinaloa-del-tec-de-monterrey")], CREAM = "#e8ddc6", look = () => ({ wall: CREAM, trim: "#efe6d3", post: "#efe6d3", glass: "#4a5a62", roof: "#cdc6b8", walk: false, every: 4 });
  look.notes = `The outline is from OpenStreetMap and the height from ${TOPS}. The cream walls and rows of windows follow photos of the campus, which show only part of it. The number of windows is estimated. ${BY}`;
  campus("tec", "Tecnológico de Monterrey", from, look, {
    w584077533: (b, id) => {
      const { d, r } = plot(b), s = sidesOf(d, r), q = s.reduce((a, c) => (c.n[0] > a.n[0] ? c : a)), m = q.l / 2, W = "#e9dfca"; d.add(r, 0, 7.4, W, { roofColor: "#cdc6b8" }); d.add(widen(r, -5), 7.4, 11, W, { roofColor: "#cdc6b8" });
      q.put(0, q.l, 0, 1.4, 4.7, 7.7, "#efe6d2"); q.put(m - 7, m + 7, 0.02, 0.14, 0.2, 3.9, "#2f3a3f"); for (const t of steps(m - 7, m + 7, 2)) q.put(t - 0.07, t + 0.07, 0.02, 0.22, 0.2, 3.9, "#1f2527"); for (const e of [-1, 1]) q.put(m + e * 7.5 - 0.5, m + e * 7.5 + 0.5, 0, 0.8, 0, 4.7, "#efe6d2"); q.put(m - 8, m + 8, 0, 0.8, 3.9, 4.7, "#efe6d2");
      for (let k = 0; k < 4; k++) d.add(Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * PI, w = 14 - k * 0.45; return q.at(m + w * cos(a), 0.1 + (5.6 - k * 0.42) * sin(a)); }), 0, 0.16 + k * 0.16, k % 2 ? "#cdb7a0" : "#d9c7b0");
      for (const o of s) if (o !== q) for (const t of steps(2, o.l - 2, 6)) o.put(t - 1.4, t + 1.4, 0.02, 0.12, 1, 3.2, "#4a5a62");
      save(id, "Tecnológico de Monterrey", d, from, `The student center, with its plain cream front, wide glass door and round steps, is drawn from a photo without its banner. Which building it is, and that its front looks east, are estimated from the height of ${TOPS} and the campus paths. ${BY}`);
    },
  });
}

// The Tecnológico de Culiacán: rows of low classroom halls among trees.
{
  const from = [], look = (b, id) => { const k = Number(id.slice(-1)) % 3; return { wall: ["#e2dacb", "#dcd5c8", "#e6e0d3"][k], trim: ["#c9bfad", "#b9b0a2", "#cfc6b6"][k], roof: "#cbc6bb" }; };
  look.notes = `The outline and name are from OpenStreetMap and the height from ${TOPS}. No openly licensed photo of this campus was found, so the colors, windows and corridors are the plain ones usual for such classroom halls, and are estimated.`;
  campus("itc", "Tecnológico de Culiacán", from, look, { w1482621863: null, w292109060: null });
}

// The Unidad de Servicios Estatales: a wide office building around an open court toward the car park.
{
  const { d, r } = plot(CAMPUS.use.buildings.w191518799), s = sidesOf(d, r), { xy } = plot(CAMPUS.use.buildings.w191518799), W = "#d9d2c4", ROOF = { roofColor: "#c8c2b6" }, P = (list) => list.map(([x, y]) => xy(x, y)), H = 15.4;
  // The satellites show a court of 28 by 18 m in the middle, so the building is drawn as pieces around it.
  const c = [-2037, -1131], u = [0.842, -0.54], n = [0.54, 0.842], at = (a, b) => [c[0] + u[0] * a + n[0] * b, c[1] + u[1] * a + n[1] * b];
  d.add(r, 0, 5, W, ROOF);
  const court = [at(-14, 4), at(14, 4), at(14, 24), at(-14, 24)], cut = (ring, f) => ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], a = f(p), b = f(q); return [...(a >= 0 ? [p] : []), ...(a >= 0 !== b >= 0 ? [p.map((v, k) => v + ((q[k] - v) * a) / (a - b))] : [])]; }), of = (p, k) => (p[0] - c[0]) * k[0] + (p[1] - c[1]) * k[1], whole = CAMPUS.use.buildings.w191518799.ring.slice(0, -1).map(([lat, lon]) => [(lon + 107.4245) * 101050, (lat - 24.799) * KY]);
  const west = cut(whole, (p) => -14 - of(p, u)), east = cut(whole, (p) => of(p, u) - 14), mid = cut(cut(cut(whole, (p) => of(p, u) + 14), (p) => 14 - of(p, u)), (p) => 4 - of(p, n));
  for (const [ring, top] of [[west, 18], [east, 16], [mid, H]]) { const q = P(ring); d.add(q, 5, top, W, ROOF); d.add(q, top, top + 0.7, "#eae5da", ROOF); }
  for (const q of s) if (q.l > 6) { const top = [18, 16, H][Math.abs(of([q.at(q.l / 2, 0)[0] - xy(0, 0)[0], q.at(q.l / 2, 0)[1] - xy(0, 0)[1]], u)) <= 14 ? 2 : of([q.at(q.l / 2, 0)[0] - xy(0, 0)[0], q.at(q.l / 2, 0)[1] - xy(0, 0)[1]], u) < 0 ? 0 : 1]; for (let h = 1; h < top - 2.4; h += 3.8) q.put(0.7, q.l - 0.7, 0.02, 0.14, h, h + 1.9, "#46545c"); for (const t of steps(0, q.l, 5.5)) q.put(t - 0.25, t + 0.25, 0, 0.4, 0, top, "#eae5da"); }
  void court; const door = P([at(-9, 27), at(9, 27), at(9, 19), at(-9, 19)]); d.add(door, 4.1, 4.9, "#eae5da"); for (const a of [-8, 0, 8]) d.add(P([at(a - 0.35, 26.4), at(a + 0.35, 26.4), at(a + 0.35, 25.7), at(a - 0.35, 25.7)]), 0, 4.1, "#eae5da");
  save("w191518799", "Unidad de Servicios Estatales", d, [], `The outline and name are from OpenStreetMap. The two high wings, the middle part and the open court between them follow ${TOPS}. No openly licensed photo was found, so the colors, the rows of windows and the entrance roof are estimated.`);
}
