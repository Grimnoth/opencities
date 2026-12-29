// The Place du Vigan in Albi: its fountain of jets that rise from the paving, and the brick house at its north end with the café Le Pontié.
//   BY=your-github-username node site/scripts/art/albi-vigan.mjs FOLDER
// The plans come from OpenStreetMap, the heights from IGN's laser scan, LiDAR HD, and the awnings, the parasols and the grid of jets from IGN's aerial photo (both Licence Ouverte 2.0).
// The windows, balconies and colors are estimated from open photos, which SOURCES.md lists.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";

const folder = process.argv[2], BY = process.env.BY; if (!folder || !BY) { console.error("Name a folder for the model, and set BY to your GitHub username"); process.exit(1); }
const PLACE = new URL("../../../places/fr/albi", import.meta.url).pathname, O = [43.92712, 2.14786], real = ([x, y]) => [O[0] + y / 111320, O[1] + x / 80170];
fs.mkdirSync(folder, { recursive: true });
const shift = (k, [x, y]) => k.move(-x, 0, y), common = { by: BY, license: "ODbL-1.0", credit: "OpenStreetMap contributors" };

{ // The house: two floors of tall windows between flat pilasters, over the café's iron front
  const k = masonry(), { s } = k, MID = [-15, 61], PLAN = [[-23.7, 40.2], [-3.8, 43.5], [-10.3, 81.4], [-23.9, 79.3], [-23.3, 63.3], [-26.5, 41.9]], EAVE = 15;
  const BRICK = "brick #b9684a", PALE = "stone #cdb595", IRON = "metal #2d3236", GLASS = "glass #59666e", WHITE = "paint #e9e6de", CLOTH = "dull #ece7da", TILE = "tile #b0664a", DARK = "glass #333c42", WOOD = "wood #b59a72";
  sides(PLAN).forEach((f, i) => {
    const h = f.long / 2, n = i === 0 ? 8 : Math.max(1, Math.round(f.long / 2.9)), step = (f.long - 0.9) / n, at = Array.from({ length: n }, (_, j) => (j + 0.5 - n / 2) * step), café = i < 2, plain = i === 5;
    const upper = plain ? [] : at.flatMap((c) => [[5.75, 8.85], [10.35, 13]].map(([y0, y1]) => ({ f, u0: c - 0.6, u1: c + 0.6, y0, y1, deep: 0.28, arch: true, rise: 0.14, fill: (q, e) => { k.pane(GLASS, f, q.u0, q.u1, y0, y1, e); for (const [a, b] of [[c - 0.6, c - 0.52], [c - 0.04, c + 0.04], [c + 0.52, c + 0.6]]) k.block(WHITE, f, a, b, y0, y1 - 0.05, e, e + 0.06); k.block(WHITE, f, c - 0.6, c + 0.6, y0 + 0.72 * (y1 - y0), y0 + 0.72 * (y1 - y0) + 0.08, e, e + 0.06); } })));
    k.wall(BRICK, f, -h, h, -2, EAVE, 0, [...upper, ...(plain ? [] : at).map((c) => ({ f, u0: c - step * 0.4, u1: c + step * 0.4, y0: 0.1, y1: 3.5, deep: 0.3, arch: true, rise: 0.5, fill: (q, e) => { k.pane(DARK, f, q.u0, q.u1, 0.1, 3.5, e); k.block(IRON, f, c - 0.05, c + 0.05, 0.1, 3.4, e, e + 0.06); k.block(IRON, f, q.u0, q.u1, 2.5, 2.6, e, e + 0.06); } }))]);
    if (!plain) for (let j = 0; j <= n; j++) for (const [y0, y1] of [[5.3, 9.3], [10, 13.6]]) { const u = (j - n / 2) * step; k.block(PALE, f, Math.max(-h, u - 0.24), Math.min(h, u + 0.24), y0, y1, 0, 0.08); k.block(PALE, f, Math.max(-h, u - 0.3), Math.min(h, u + 0.3), y1 - 0.2, y1, 0, 0.14); }
    if (!plain) for (const [j, c] of at.entries()) for (const [y, wide] of [[5.75, i === 0 && j > 1 && j < 6], [10.35, i === 0 && j > 1 && j < 6]]) {
      const out = wide ? 0.75 : 0.12, half = wide && y < 6 ? step / 2 : wide ? 0.95 : 0.6; if (wide) k.block(PALE, f, c - half, c + half, y - 0.2, y - 0.04, 0, out + 0.05);
      k.block(IRON, f, c - half, c + half, y + 0.85, y + 0.9, out - 0.04, out); k.block(IRON, f, c - half, c + half, y + 0.05, y + 0.09, out - 0.04, out); k.row(IRON, f, c - half, c + half, 0.13, 0.03, y + 0.05, y + 0.88, out - 0.03, out);
    }
    if (café) { // An iron marquee along the front, and white awnings beyond it
      const a = i ? -h : -h + 1.2, b = i ? -h + 23 : h + 2.7, mid = i ? -h + 0.5 : a; k.block(IRON, f, a, b, 4.05, 4.75, 2.45, 2.6); s.quad(DARK, f.at(a, 4.7, 2.5), f.at(b, 4.7, 2.5), f.at(b, 5.05, 0), f.at(a, 5.05, 0)); k.row(IRON, f, a, b, 0.45, 0.06, 4.75, 5, 2.5, 2.58); k.row(IRON, f, a, b, 2.4, 0.12, 0, 4.1, 2.45, 2.57); k.row(WHITE, f, a, b, 0.45, 0.22, 4.25, 4.55, 2.6, 2.62);
      const e = i ? b : h; for (const down of [false, true]) { const q = [f.at(mid, 2.55, 6), f.at(e, 2.55, 6), f.at(e, 3.95, 2.6), f.at(mid, 3.95, 2.6)]; s.quad(CLOTH, ...(down ? q.reverse() : q)); } k.block(CLOTH, f, mid, e, 2.25, 2.55, 5.97, 6);
    }
  });
  for (const [y, out] of [[5.05, 0.22], [9.35, 0.18], [9.95, 0.12]]) k.ledge(PALE, PLAN, [[0, y], [out, y + 0.08], [out, y + 0.24], [0, y + 0.3]]);
  k.ledge(BRICK, PLAN, [[0, 13.7], [0.12, 13.8], [0.12, 14.1], [0.35, 14.3], [0.35, 14.6], [0.6, 14.8], [0.6, EAVE], [0, EAVE + 0.05]]);
  const EDGE = [[-27.4, 40.1], [-3, 43], [-9.6, 82.2], [-24.6, 80]]; s.skin(TILE, [lift(EDGE, EAVE), lift(grow(EDGE, -6.6), EAVE + 2.5)]);
  for (const [x, y] of [[-19.5, 46.5], [-14, 48.5], [-13.5, 66], [-19, 73]]) { k.square(BRICK, x, y, [[0.45, EAVE], [0.45, EAVE + 2.9], [0.55, EAVE + 2.95], [0.55, EAVE + 3.1]], 9); }
  // Six big parasols stand before it, over tables and cane chairs.
  for (const x of [-10.5, -4.2, 2.1]) for (const y of [31.2, 27.2]) {
    const p = [x, y + x * 0.07]; k.square("metal #8a8d90", ...p, [[0.05, 0], [0.05, 3.1]]); s.skin(CLOTH, [[2.75, 1.95, 2.35], [2.75, 1.95, 2.5], [0.08, 0.08, 3.25]].map(([a, b, z]) => lift(box(p[0] - a, p[0] + a, p[1] - b, p[1] + b), z))); k.lid(CLOTH, box(p[0] - 2.75, p[0] + 2.75, p[1] - 1.95, p[1] + 1.95), 2.36, true);
    for (const [a, b] of [[-1.6, -1], [1.6, -1], [-1.6, 1], [1.6, 1]]) { const c = [p[0] + a, p[1] + b]; k.turned(WHITE, ...c, [[0.05, 0], [0.05, 0.7], [0.36, 0.71], [0.36, 0.75]], 10); for (const e of [-1, 1]) { k.square(WOOD, c[0] + e * 0.75, c[1], [[0.22, 0.02], [0.22, 0.45]]); k.square(WOOD, c[0] + e * 0.95, c[1], [[0.03, 0.4], [0.03, 0.85]]); } }
  }
  shift(k, MID); const file = `${folder}/albi-pontie.glb`; fs.writeFileSync(file, k.save());
  await addLandmark(PLACE, file, { ...common, building: "w75176639", name: "Le Pontié", at: real(MID), source: "https://www.openstreetmap.org/way/75176639",
    notes: "Drawn in code by site/scripts/art/albi-vigan.mjs. The plan comes from OpenStreetMap, the heights from the laser scan of IGN, LiDAR HD, and the awnings and parasols from the aerial photo of IGN. The windows, balconies and colors of the south side are estimated from an open photo. The other sides are drawn like it, which is a guess, and a small courtyard is left out." }, console.log);
}
{ // The fountain: a grid of jets in a sheet of wet granite, with a tall one in the middle
  const k = masonry(), PAVE = "stone #aaa397", RIM = "stone #837d73", WATER = "paint #eef5f8", N = 9, square = (r, c) => [[r - c, -r], [r, c - r], [r, r - c], [r - c, r], [c - r, r], [-r, r - c], [-r, c - r], [c - r, -r]];
  for (const [m, r, y] of [[RIM, 5.7, 0.1], [PAVE, 5.3, 0.13]]) { const p = square(r, 1.7); k.ledge(m, p, [[0, -0.5], [0, y]]); k.lid(m, p, y); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = (i - (N - 1) / 2) * 1.02, y = (j - (N - 1) / 2) * 1.02, mid = !x && !y, h = mid ? 6.2 : 1.7 + 0.45 * Math.sin(i * 1.9 + j * 0.8) + 0.35 * Math.cos(j * 2.3 - i), t = mid ? 1.7 : 1;
    k.square(RIM, x, y, [[0.17, 0.12], [0.17, 0.15]]); const noise = (n) => { const v = Math.sin(i * 12.9 + j * 78.2 + n * 37.7) * 43758.5; return v - Math.floor(v); };
    // Each jet is a thin rope of water that frays toward the top, where it breaks into drops and falls back.
    const M = mid ? 14 : 7; k.turned(WATER, x, y, Array.from({ length: M + 1 }, (_, n) => { const q = n / M; return [n === M ? 0.01 : (0.022 + 0.05 * q * q + 0.03 * q * noise(n)) * t, 0.14 + (h - 0.14) * q]; }), 6);
    for (let n = 0; n < (mid ? 26 : 9); n++) { const q = 0.45 + 0.6 * noise(n + 20), w = (0.05 + 0.13 * q * noise(n + 40)) * t, turn = noise(n + 60) * 2 * Math.PI, r = 0.016 + 0.022 * noise(n + 80), z = h * q; k.turned(WATER, x + w * Math.cos(turn), y + w * Math.sin(turn), [[0.004, z - r * 2.6], [r, z], [0.004, z + r * 1.4]], 4); }
  }
  k.turn(10.4); const file = `${folder}/albi-fontaine-vigan.glb`; fs.writeFileSync(file, k.save());
  await addLandmark(PLACE, file, { ...common, building: "w382889938", name: "Fontaine du Vigan", at: real([2.2, -25.7]), open: true, source: "https://www.openstreetmap.org/way/382889938",
    notes: "Drawn in code by site/scripts/art/albi-vigan.mjs. The spot comes from OpenStreetMap, and the size and the grid of the jets from the aerial photo of IGN. How high the water rises is estimated from an open photo." }, console.log);
}
