// Liseberg in Gothenburg, the amusement park from 1923, drawn in code: its coasters on the hillside, the tower, the big wheel and the carousels.
// The tracks follow OpenStreetMap, which says where they run and which part passes over which. It also has the heights of the tower and of three coasters. Everything else is estimated from the openly licensed photos listed in SOURCES.md in Gothenburg's folder.
// The rides are recent, so they are drawn simply. Luna isn't drawn, because no openly licensed photo of it was found.
// Run with: node site/scripts/art/gothenburg-liseberg.mjs. Run it after npm run new.
import { readFileSync } from "node:fs";
import { rides } from "./rides.mjs";
process.env.PLACE = "gothenburg";
const { kit, more } = await import("./stockholm-kit.mjs");

const { PI, cos, sin } = Math, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/gothenburg-liseberg.mjs", TRACKS = JSON.parse(readFileSync(new URL("liseberg-tracks.json", import.meta.url), "utf8"));
const WHITE = "paint #e9e8e2", PINK = "paint #d9b3a6", GREYS = "metal #a9adb0", IRON = "metal #2f3133", RED = "paint #b23a30", CREAM = "paint #efe3c6", MINT = "paint #9cc7ae", DECK = "wood #7d6a58", GREEN = "paint #2f7a55", BULB = "lamp #ffe2a0", TIMBER = "wood #a89a84";
const k = kit({ o: [2050, -1130], u: [1, 0], trim: WHITE, pane: "glass #3b444a", bars: WHITE }), { s, P, local, land } = k, x = more(k), { path, afar, steel, train, level, seats, tent, wooden } = rides(k, x);
const spot = (a, b) => { const p = local([a, b]); return [...p, land(...p)]; };

// ---- Coasters. The levels are meters above the ground, because the park lies on a hill.
const old = path(TRACKS.Lisebergbanan, { "-1": 3, 1: 5.5, 2: 12 }, { ground: true, soft: 6, peaks: [[1906, -1085, 9, 60, 45]] }); steel(old, { rail: WHITE, spine: WHITE, post: "paint #6f97a3", every: 5, thick: 0.32, gauge: 0.7, pipes: 0.13, back: 0.3 }); train(old, level(old, 10), 10, "paint #2b2d33", 1.8);
const helix = path(TRACKS.Helix, { "-1": 2.5, 1: 6, 2: 13, 3: 20 }, { ground: true, soft: 6 }); steel(helix, { rail: GREEN, spine: GREEN, post: GREYS, every: 6, thick: 0.34, gauge: 0.6, pipes: 0.13, back: 0.34 }); train(helix, level(helix, 6), 6, "paint #3f9a6a", 1.7);
const dive = path(TRACKS.Valkyria, { "-1": 1.5, 2: 9, 3: 17 }, { ground: true, soft: 5, peaks: [[2095.5, -1278.5, 34, 45, 22]] }); steel(dive, { rail: "paint #a08a55", spine: "paint #8d7847", post: "paint #b9c2c6", every: 6, thick: 0.45, gauge: 0.9, pipes: 0.15, back: 0.4 }); train(dive, level(dive, 3), 3, "paint #5d6d72", 4.6);
const wood = path(TRACKS.Balder, { "-1": 4, 2: 9, 3: 13, 4: 17 }, { step: 3.4, soft: 2, ground: true, wave: (a) => 2.5 * sin(a * 8), peaks: [[2230, -1296, 17, 50, 26]] }); wooden(wood, { rail: "wood #8d7a62", post: TIMBER }); train(wood, level(wood, 6), 6, RED, 1.6);
for (const [name, rail, at] of [["Rabalder", RED, { "-1": 2, 0: 2.5, 1: 6 }], ["Kaninlandsbanan", MINT, { "-1": 1.2, 0: 2 }], ["Stampbanan", "paint #d9b13b", { 0: 1.8 }]]) steel(path(TRACKS[name], at, { ground: true, soft: 3 }), { rail, spine: rail, post: WHITE, every: 3, thick: 0.12 });

{ // AtmosFear, 116 meters: a pink shaft on the hilltop, with a cabin that widens upward.
  const [u, v, g] = spot(1889.5, -1019.2), shaft = [[g - 4, 2.1], [g + 90, 1.9]]; x.turned("stone #b9b4a8", u, v, [[g - 4, 6], [g + 1.2, 6]], 20); x.turned(PINK, u, v, shaft, 16);
  x.turned("metal #6e747a", u, v, [[g + 86.6, 2], [g + 87, 5], [g + 88.6, 5.2], [g + 88.8, 3]], 24); x.turned(GREYS, u, v, [[g + 88.8, 3], [g + 90, 3.4], [g + 98.6, 5.5], [g + 99, 5.6]], 24); x.turned("glass #51606b", u, v, [[g + 93, 4.35], [g + 96.4, 5.12]], 24, 0.06); x.turned(GREYS, u, v, [[g + 99, 5.6], [g + 99.6, 5.2], [g + 100, 2.4], [g + 102, 1.3]], 24);
  x.turned(PINK, u, v, [[g + 101.5, 1.1], [g + 107, 0.6], [g + 116, 0.12]], 10); for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * 2 * PI; s.bar(GREYS, P(u + 2.25 * cos(a), v + 2.25 * sin(a), g), P(u + 2.25 * cos(a), v + 2.25 * sin(a), g + 87), 0.3); } seats(u, v, g + 31, 3.1, 14, IRON); x.turned("metal #6e747a", u, v, [[g + 30.6, 2.5], [g + 32.6, 2.5]], 16);
  afar.bar(PINK, P(u, v, g - 2), P(u, v, g + 90), 3.8); afar.bar(GREYS, P(u, v, g + 88), P(u, v, g + 100), 8.6); afar.bar(PINK, P(u, v, g + 100), P(u, v, g + 116), 0.9);
}
{ // Lisebergshjulet, the big wheel, 60 meters, with 42 closed cabins.
  const [u, v, g] = spot(1831.5, -943), r = 27.5, z = g + 31.5, n = 42, d = [0.79, 0.61], w = [-0.61, 0.79], p = (i, o, q = r) => { const a = (i / n) * 2 * PI; return P(u + q * cos(a) * d[0] + o * w[0], v + q * cos(a) * d[1] + o * w[1], z + q * sin(a)); };
  for (const o of [-1.1, 1.1]) for (let i = 0; i < n; i++) { s.bar(WHITE, p(i, o), p(i + 1, o), 0.3); if (i % 2 === 0) { s.bar(WHITE, p(i, o, 25.6), p(i + 2, o, 25.6), 0.18); s.bar(WHITE, p(i, o * 1.6, 1), p(i, o, r), 0.13); } }
  for (let i = 0; i < n; i++) { s.bar(WHITE, p(i, -1.1), p(i, 1.1), 0.16); const q = p(i, 0, r + 0.2), c = (h) => [q[0], q[1] + h, q[2]]; s.bar(WHITE, c(-2.5), c(-0.35), 1.75, 1.75); s.bar("glass #30383d", c(-2), c(-0.8), 1.86, 1.86); }
  for (const o of [-1, 1]) for (const e of [-1, 1]) { const a = u + e * 12 * d[0] + o * 7.5 * w[0], b = v + e * 12 * d[1] + o * 7.5 * w[1]; s.bar(WHITE, P(a, b, land(a, b) - 1), p(0, o * 2.6, 0), 0.95); } s.bar(GREYS, p(0, -3.2, 0), p(0, 3.2, 0), 2);
  x.turned(DECK, u, v, [[g - 3, 11], [g + 1, 11]], 24); for (let i = 0; i < 21; i++) afar.bar(WHITE, p(i * 2, 0), p(i * 2 + 2, 0), 1.3); for (let i = 0; i < 42; i += 6) afar.bar(WHITE, p(i, 0, 0), p(i, 0), 0.4); for (const e of [-1, 1]) afar.bar(WHITE, P(u + e * 12 * d[0], v + e * 12 * d[1], g - 1), p(0, 0, 0), 1.1);
}
{ // AeroSpin, two small planes on a turning arm, 35 meters.
  const [u, v, g] = spot(1999, -1207); s.bar(GREYS, P(u, v, g - 0.5), P(u, v, g + 18), 1.7); s.bar(RED, P(u - 9, v + 1.4, g + 4.5), P(u + 9, v + 1.4, g + 31.5), 1); for (const e of [-1, 1]) { s.bar(CREAM, P(u + e * 9 - 2.6, v + 1.4, g + 18 + e * 13.5), P(u + e * 9 + 2.6, v + 1.4, g + 18 + e * 13.5), 1.3); s.bar(RED, P(u + e * 9 + 0.6, v - 2.2, g + 18 + e * 13.5), P(u + e * 9 + 0.6, v + 5, g + 18 + e * 13.5), 1, 0.2); }
}
{ // Slänggungan, the chain carousel.
  const [u, v, g] = spot(2052.3, -1267.2); x.turned(DECK, u, v, [[g - 1.5, 8], [g + 0.4, 8]], 24); x.turned(CREAM, u, v, [[g + 0.4, 1.7], [g + 2.4, 1.5], [g + 2.7, 1.1], [g + 7, 1.1], [g + 8, 2.4], [g + 9, 5.6]], 16); tent(u, v, g, 6, 9.9, 1.9, CREAM, MINT, 24);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, o = i % 2 ? 5.5 : 4.5, q = (r, z) => P(u + r * cos(a), v + r * sin(a), g + z); s.bar(GREYS, q(o, 9.2), q(o + 2.2, 4.6), 0.05); s.bar(i % 3 ? RED : GREEN, q(o + 2.2, 3.8), q(o + 2.2, 4.6), 0.5); }
}
for (const [a, b, r, z, rise, m, cups] of [[2092.3, -1018.2, 9.6, 4.8, 3.4, MINT, true], [1958.5, -1184, 5, 4.4, 2.8, PINK], [2114.5, -1126.5, 5.8, 4.4, 2.4, "paint #3d7f9c"], [2095.5, -996.7, 5.2, 4.4, 2.4, RED]]) { // The coffee cups and three small carousels.
  const [u, v, g] = spot(a, b); x.turned(DECK, u, v, [[g - 1.2, r - 0.4], [g + 0.4, r - 0.4]], 20); tent(u, v, g, r, z, rise, m, CREAM); x.turned(CREAM, u, v, [[g + 0.4, 0.8], [g + z - 0.7, 0.8]], 12);
  for (let i = 0; i < 10; i++) { const c = (i / 10) * 2 * PI, q = [u + (r - 0.5) * cos(c), v + (r - 0.5) * sin(c)], w = [u + r * 0.6 * cos(c), v + r * 0.6 * sin(c)]; s.bar(WHITE, P(...q, g + 0.3), P(...q, g + z - 0.66), 0.16); if (cups) x.turned(i % 2 ? WHITE : MINT, ...w, [[g + 0.4, 0.5], [g + 0.8, 1], [g + 1.4, 1.15]], 10); else s.bar(i % 2 ? CREAM : RED, P(w[0] - 0.7 * sin(c), w[1] + 0.7 * cos(c), g + 1.3), P(w[0] + 0.7 * sin(c), w[1] - 0.7 * cos(c), g + 1.3), 0.5, 0.7); }
}
{ // The small round kiosk by the north entrance.
  const [u, v, g] = spot(1893.6, -847.4); x.turned(CREAM, u, v, [[g - 1, 2.4], [g + 2.6, 2.4]], 12); x.turned("glass #3b444a", u, v, [[g + 1, 2.4], [g + 2.2, 2.4]], 12, 0.05); x.turned(MINT, u, v, [[g + 2.6, 3], [g + 2.8, 3], [g + 4, 0.2]], 12); x.turned(BULB, u, v, [[g + 2.5, 2.9], [g + 2.6, 2.95]], 12);
}
await k.save({ afar, id: "liseberg", name: "Liseberg", building: "w772903719", source: SELF, credit: "Landmark drawings for OpenCities, by jgerell", houses: true, open: true, replaces: ["w105571545", "w119259952", "w219469703", "w219469704", "w132920412"],
  notes: "Drawn in code, and kept simple because the rides are recent. The tracks follow OpenStreetMap, which also has the heights of the tower and of three coasters. The rest is estimated from openly licensed photos, listed in SOURCES.md. Luna isn't drawn." });
