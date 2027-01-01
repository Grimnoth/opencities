// The Light House at 651 Dolores Street in San Francisco, once the Second Church of Christ, Scientist.
// Every wall, roof and height, and the curve of the dome, comes from the points of the 2023 USGS 3DEP laser scan. Windows, columns and colors were read by eye from openly licensed photos on Wikimedia Commons, listed in places/us/san-francisco/SOURCES.md.
// In meters: x toward the east, away from Dolores Street, n toward the north, and heights above the lawn behind it, 25 m above the sea. The block stands 4.5 degrees off the compass.
//   node site/scripts/art/san-francisco-light-house.mjs places/us/san-francisco GITHUB_USERNAME
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { strokes } from "./deco-letters.mjs";
import { facades, putModel } from "./facades.mjs";
import { box, grow, lift, masonry } from "./masonry.mjs";

const [folder, by] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the San Francisco folder and a GitHub username.");
const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
if (place.id !== "us/san-francisco") throw new Error("Only for San Francisco.");

const SPOT = [-43, -4680], TURN = 4.5, SEA = 25, LOW = -3, { PI, cos, sin } = Math;
const wall = "plaster #e9e5dc", trim = "plaster #f3f0e8", base = "plaster #dcd7cc", deck = "plaster #8f9092", dark = "metal #453d39", sky = "glass #9dbfca", pit = "paint #55565a", door = "paint #5a2a22", lamp = "lamp #ffd9a0", stairs = "concrete #c4beb3", letters = "paint #8d8779", brown = "metal #6d5a4f";
const p = project(place.center), { lat, lon } = p.from(SPOT.map((v) => v * 2)), foot = groundFrom(scene.hills)(SPOT.map((v) => v * 2));

// The metal of the dome is dark at its foot and paler near the top, with streaks that run down.
let seed = 7;
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, streaks = Array.from({ length: 150 }, () => { const x = chance() * 512, top = chance() * 120, long = 60 + chance() * 260, pale = chance() < 0.6; return `<rect x="${x.toFixed(1)}" y="${top.toFixed(1)}" width="${(2 + chance() * 7).toFixed(1)}" height="${long.toFixed(1)}" fill="${pale ? "#b9ab9c" : "#4d3d36"}" opacity="${(0.05 + chance() * (pale ? 0.2 : 0.16) * (1 - top / 200)).toFixed(3)}"/>`; }).join("");
const copper = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a39386"/><stop offset="0.22" stop-color="#8a776a"/><stop offset="0.55" stop-color="#6f5b50"/><stop offset="1" stop-color="#58483f"/></linearGradient></defs><rect width="512" height="512" fill="url(#g)"/>${streaks}${Array.from({ length: 12 }, (_, i) => `<rect y="${i * 43 + 20}" width="512" height="1.5" fill="#43352e" opacity="0.35"/>`).join("")}${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 32}" width="1.5" height="512" fill="#43352e" opacity="0.3"/>`).join("")}</svg>`)).png().toBuffer();

function draw(plain) {
  const k = masonry(), s = k.s, w = facades(k, plain, { wall, trim, deck, frame: "paint #efece4", low: LOW }), { from, shift, hole } = w, metal = k.addPicture(copper, brown, false);
  const plan = [[-16.5, -10.5], [-8.5, -10.5], [-5.7, -12.55], [15, -12.55], [17.6, -10.5], [21.7, -10.5], [21.7, 10.5], [17.6, 10.5], [15, 12.55], [-5.7, 12.55], [-8.5, 10.5], [-16.5, 10.5]], TOP = 13.5, ROOF = 13;
  const small = { cols: 2, rows: 2 }, tall = { arch: true, cols: 3, rows: 6, deep: 0.35 };
  const long = (f, l, west) => { const at = (x) => (west ? x + 5.7 : 15 - x); return [...[0.7, 5, 9.3].flatMap((x) => [hole(f, at(x), 2.3, 5.2, 9.9, tall), hole(f, at(x), 1.3, 1.9, 3.3, small)]), ...[-3.6, 13.2].flatMap((x) => [hole(f, at(x), 0.9, 7.4, 8.8, small), hole(f, at(x), 0.9, 1.9, 3.3, small)])]; };
  const single = (f, c) => [hole(f, c, 1.9, 5.2, 9.7, { ...tall, cols: 2 }), hole(f, c, 1.2, 1.9, 3.3, small)];
  w.block(plan, TOP, ROOF, {
    0: (f) => single(f, 4), 1: (f, l) => [hole(f, l / 2, 0.9, 7.4, 8.8, small)], 2: (f, l) => long(f, l, true), 3: (f, l) => [hole(f, l / 2, 0.9, 7.4, 8.8, small)],
    5: (f) => [[4, 7.2], [17, 7.2]].map(([c, y]) => hole(f, c, 1, y, y + 1.6, small)),
    7: (f, l) => [hole(f, l / 2, 0.9, 7.4, 8.8, small)], 8: (f, l) => long(f, l, false), 9: (f, l) => [hole(f, l / 2, 0.9, 7.4, 8.8, small)], 10: (f) => single(f, 4),
    11: () => [w.gap(3, 18, LOW, 11.2)],
  }, { out: 0.1 });
  // The cornice under the parapet, the frieze and the courses that divide the walls
  k.ledge(trim, plan, [[0, 11.05], [0.12, 11.12], [0.16, 11.3], [0.5, 11.42], [0.55, 11.6], [0.1, 11.72], [0, 11.75]]);
  k.ledge(trim, plan, [[0, 10.35], [0.07, 10.4], [0.07, 10.52], [0, 10.55]]);
  k.ledge(trim, plan, [[0, 4.2], [0.14, 4.28], [0.14, 4.5], [0, 4.6]]);
  const f = (i) => { const a = plan[i], b = plan[(i + 1) % plan.length]; return from(a, b); };
  if (!plain) for (const i of [0, 1, 2, 3, 4, 6, 7, 8, 9, 10]) {
    const g = f(i);
    // Grooves between the stones of the lower wall
    for (const y of [1.15, 1.75, 2.35, 2.95, 3.55]) for (const [a, b] of gaps(g, i, y)) k.block(base, g, a, b, y - 0.24, y + 0.24, 0, 0.06);
    // Pilasters at the ends of a side, and between the tall windows
    for (const u of [0.32, g.long - 0.32, ...(i === 2 ? [4.25, 8.55, 12.85, 17.15] : i === 8 ? [3.55, 7.85, 12.15, 16.45] : [])]) { k.block(trim, g, u - 0.3, u + 0.3, 4.55, 10.1, 0, 0.14); k.block(trim, g, u - 0.36, u + 0.36, 10.1, 10.38, 0, 0.2); }
    if (i === 2 || i === 8) for (const x of [0.7, 5, 9.3]) { const c = i === 2 ? x + 5.7 : 15 - x; w.band(trim, g, { u0: c - 1.15, u1: c + 1.15, y0: 5.2, y1: 9.9, arch: true }, 0.2, 0.09); w.carve(trim, g, c, 0, [[9.75, 0.26, 0.12], [10.2, 0.42, 0.2]]); }
    if (i === 0 || i === 10) w.band(trim, g, { u0: 4 - 0.95, u1: 4 + 0.95, y0: 5.2, y1: 9.7, arch: true }, 0.2, 0.09);
  }
  function gaps(g, i, y) { const c = i === 2 ? [2.1, 6.4, 10.7, 15, 18.9] : i === 8 ? [1.8, 5.7, 10, 14.3, 18.6] : i === 0 || i === 10 ? [4] : [], on = y > 1.6 && y < 3.6, cut = on ? c.flatMap((m) => [m - 0.75, m + 0.75]) : [], all = [0, ...cut, g.long]; return Array.from({ length: all.length / 2 }, (_, j) => [all[j * 2], all[j * 2 + 1]]); }

  // ---- The portico on Dolores Street: three arched recesses behind four columns ----
  {
    const F = 4.05, g = from([-16.5, 7.5], [-16.5, -7.5]), L = 15, at = [3.15, 7.5, 11.85], cols = [0.97, 5.33, 9.67, 14.03];
    const back = (_, h, e) => {
      const c = (h.u0 + h.u1) / 2, r = (h.u1 - h.u0) / 2, y = h.y1 - r;
      k.pane(wall, g, h.u0, h.u1, h.y0, y, e); w.fan(wall, g, c, y, r, e);
      k.block(trim, g, c - 1.15, c + 1.15, F + 3.35, F + 3.65, e, e + 0.22); for (const q of [-1.05, 1.05]) k.block(trim, g, c + q - 0.12, c + q + 0.12, F, F + 3.35, e, e + 0.12);
      k.block(door, g, c - 0.93, c + 0.93, F, F + 3.35, e, e + 0.06);
      if (plain) return;
      k.block(dark, g, c - 0.02, c + 0.02, F, F + 3.35, e + 0.06, e + 0.08);
      for (const q of [-0.47, 0.47]) for (const [a, b] of [[0.3, 1.2], [1.4, 2.3], [2.5, 3.15]]) k.block("paint #6d372d", g, c + q - 0.32, c + q + 0.32, F + a, F + b, e + 0.06, e + 0.1);
      const [x, , z] = g.at(c, 0, e + 1); k.turned(dark, x, -z, [[0.02, 8.2], [0.02, 9.3]], 6); k.turned(lamp, x, -z, [[0.12, 7.5], [0.19, 7.65], [0.19, 8], [0.05, 8.2]], 8);
    };
    k.wall(wall, g, 0, L, F, 11.2, -0.45, at.map((c) => hole(g, c, 3, F, 9.75, { arch: true, deep: 1.9, keep: true, fill: back })));
    for (const u of [0, L]) s.quad(wall, g.at(u, LOW, u ? -0.45 : 0), g.at(u, LOW, u ? 0 : -0.45), g.at(u, 11.2, u ? 0 : -0.45), g.at(u, 11.2, u ? -0.45 : 0));
    // The beam over the columns, which carries the name
    k.block(trim, g, 0, L, 10.2, 11.1, -0.45, 0.5); k.block(wall, g, 0, L, 11.7, TOP, 0, 0.5); k.block(trim, g, -0.1, L + 0.1, TOP - 0.24, TOP + 0.03, -0.05, 0.6);
    k.mould(trim, g, -0.35, L + 0.35, [[0.5, 11.08], [0.62, 11.15], [0.66, 11.3], [1, 11.42], [1.05, 11.6], [0.6, 11.72], [0.5, 11.75]]);
    for (const [u, a, b] of [[-0.35, 0, 1], [L + 0.35, 1, 0]]) s.quad(trim, g.at(u, 11.1, a ? 1 : 0), g.at(u, 11.1, b ? 1 : 0), g.at(u, 11.7, b ? 1 : 0), g.at(u, 11.7, a ? 1 : 0));
    if (!plain) { k.row(trim, g, 0, L, 0.42, 0.2, 11.12, 11.3, 0.5, 0.78); strokes(s, letters, "THE LIGHT HOUSE", 0.52, (u, y) => g.at(L / 2 + u, 12.2 + y, 0.5), { gap: 0.42, thick: 0.14, deep: 0.06 }); }
    for (const u of cols) { const [x, , z] = g.at(u, 0, 0.02); k.square(trim, x, -z, [[0.58, F - 0.05], [0.58, F + 0.3]]); w.column(trim, x, -z, F + 0.28, 10.2, 0.42, 18); }
    if (!plain) for (const c of at) { k.hoop(trim, g, [c, 8.25], [[1.72, -0.45], [1.7, -0.33], [1.5, -0.33], [1.5, -0.45]], 24, 0, 0.5); w.carve(trim, g, c, -0.45, [[9.6, 0.3, 0.16], [10.15, 0.46, 0.26]]); }
    for (const [a, b] of [[-3, 0], [L, L + 3]]) { k.block(trim, g, a + 0.08, a + 0.62, 4.55, 10.4, 0, 0.12); k.block(trim, g, b - 0.62, b - 0.08, 4.55, 10.4, 0, 0.12); }
    // The landing and its steps
    k.block(stairs, g, -0.3, L + 0.3, LOW, F, -2.35, 1.1);
    for (let i = 0; i < 4; i++) k.block(stairs, g, -0.3, L + 0.3, LOW, F - 0.16 * (i + 1), 1.1 + 0.34 * i, 1.44 + 0.34 * i);
    for (const u of [-0.55, L + 0.55]) k.block(trim, g, u - 0.3, u + 0.3, LOW, 4.7, -0.05, 2.3);
  }

  // ---- The drum and the dome ----
  const X = 5, N = 0, R = 10, oct = Array.from({ length: 8 }, (_, i) => { const a = ((i * 45 - 22.5) * PI) / 180; return [X + (R / cos(PI / 8)) * cos(a), N + (R / cos(PI / 8)) * sin(a)]; });
  oct.forEach((a, i) => {
    const g = from(a, oct[(i + 1) % 8]), c = g.long / 2, h = hole(g, c, 3.3, 13.55, 15.2, { arch: true, cols: 5, rows: 2, deep: 0.3 });
    k.wall(wall, g, 0, g.long, ROOF - 0.1, 16.45, 0, [h]); w.band(trim, g, h, 0.18, 0.08);
    if (!plain) k.block(trim, g, c - 1.9, c + 1.9, 13.4, 13.55, 0, 0.14);
  });
  k.ledge(trim, oct, [[0, 16.05], [0.1, 16.1], [0.1, 16.35], [0.3, 16.45]]); k.ledge(dark, oct, [[0.3, 16.45], [0.34, 16.6], [0.1, 16.68]]); k.lid(dark, grow(oct, 0.1), 16.68);
  k.turned(dark, X, N, [[10, 16.6], [10, 17.15], [9.85, 17.3]], plain ? 24 : 56);
  const curve = [[9.85, 17.25], [9.7, 17.6], [9.42, 18.1], [9.1, 18.6], [8.72, 19.25], [8.3, 19.95], [7.75, 20.75], [7.1, 21.5], [6.45, 22.1], [5.75, 22.6], [4.95, 23.1], [4.1, 23.55], [3.4, 23.85], [2.95, 24]];
  w.skin(metal, X, N, plain ? curve.filter((_, i) => i % 3 === 0 || i === 13) : curve, 4, plain ? 5 : 14);
  k.turned(dark, X, N, [[3.02, 23.9], [3.02, 24.2], [2.85, 24.28]], plain ? 12 : 32); k.turned(pit, X, N, [[2.86, 24.25], [1.5, 24.42], [0.01, 24.5]], plain ? 12 : 32);

  // ---- On the roof and behind ----
  w.block(box(12, 17.4, -11.9, -6.9), 15.9, 15.7, { 1: (f, l) => [hole(f, l / 2, 0.9, 13.1, 15.1, { fill: (g, h, e) => k.pane(pit, g, h.u0, h.u1, h.y0, h.y1, e) })] }, { foot: ROOF - 0.1 });
  w.block([[21.7, -4], [28.9, -4], [28.9, 11.8], [21.7, 11.8]], 11.4, 11.15, { 0: (f) => [2, 5].map((c) => hole(f, c, 1, 7.5, 9.2, small)), 1: (f, l) => [2.5, 6.5, 10.5, 13.5].flatMap((c) => [3.2, 7.5].map((y) => hole(f, c, 1.1, y, y + 1.7, small))), 2: (f) => [2, 5].map((c) => hole(f, c, 1, 7.5, 9.2, small)) }, { out: 0.08 });
  for (const [x, n, a, b] of [[-10.8, 8, 1.5, 0.9], [-10.8, -8, 1.5, 0.9], [-14.8, 2.9, 0.65, 0.5], [-12, 3.6, 0.6, 0.5], [-8.1, 3, 0.65, 0.5], [-8.1, -2, 0.6, 0.5], [-11.5, -2.2, 0.55, 0.45], [-14.9, -2.6, 0.65, 0.5], [18.6, -5, 0.9, 0.7], [18.9, 6.4, 0.7, 0.9]]) {
    const q = box(x - a, x + a, n - b, n + b); s.skin("metal #a8a9a8", [lift(q, ROOF - 0.05), lift(q, ROOF + 0.28)], { cap: false }); const [c, d, e, g] = lift(q, ROOF + 0.28), r = [x - a * 0.7, ROOF + 0.55, -n], t = [x + a * 0.7, ROOF + 0.55, -n];
    s.quad(sky, c, d, t, r); s.quad(sky, e, g, r, t); s.tri(sky, d, e, t); s.tri(sky, g, c, r);
  }

  k.lower(foot - SEA); k.turn(TURN);
  for (const [m, list] of s.sets) if (!list.every(Number.isFinite)) throw new Error(`Broken corners in ${m}`);
  return k.save();
}

await putModel(folder, draw, {
  script: "san-francisco-light-house.mjs", used: "Shape of The Light House", id: "light-house", name: "The Light House", building: "w260108214", at: [lat, lon], by,
  notes: "Walls, roofs, the dome and heights were measured in the 2023 USGS laser scan. Windows, columns, doors and colors were read by eye from openly licensed photos. The windows on the south side repeat those on the north, and those at the back are estimates. Built by site/scripts/art/san-francisco-light-house.mjs. See SOURCES.md.",
});
