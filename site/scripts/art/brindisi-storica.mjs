// BY=your-github-username node site/scripts/art/brindisi-storica.mjs FOLDER
// Local plans in metres from the south end of each church front, and the
// southwest corner of the castle's bounding box. See Brindisi's SOURCES.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { bow, box, lift, masonry, sides } from "./masonry.mjs";
import { round } from "./tools.mjs";

const folder = process.argv[2], by = process.env.BY;
if (!folder || !by) throw new Error("Give a folder and set BY to your GitHub username.");
mkdirSync(folder, { recursive: true });
const place = fileURLToPath(new URL("../../../places/it/brindisi", import.meta.url));
const lime = "ashlar #dfcbaa", pale = "stone #f4e3c5", tan = "ashlar #b18b68", trim = "stone #cbb594";
const glass = "dull #344049", wood = "dull #553627", tile = "stone #a96549", iron = "metal #574d40";
async function save(k, building, id, name, at, notes) {
  if (process.env.ONLY && process.env.ONLY !== building) return;
  const file = join(folder, id + ".glb");
  writeFileSync(file, k.save());
  await addLandmark(place, file, { building, id, name, by, at, terrainFit: true, hollow: true,
    source: "https://www.openstreetmap.org/way/" + building.slice(1), license: "ODbL-1.0", credit: "OpenStreetMap contributors",
    notes: "Drawn by site/scripts/art/brindisi-storica.mjs from the OpenStreetMap plan. " + notes + " See SOURCES.md." }, console.log);
}

function mass(k, p, a, b, m = lime) {
  k.s.skin(m, [lift(p, a), lift(p, b)], { cap: false });
  k.lid(m, p, b);
}
function range(k, x0, x1, y0, y1, base, h, m) {
  const p = box(x0, x1, y0, y1);
  mass(k, p, base, h, m);
  k.ledge(trim, p, [[0, h - 0.39], [0.19, h - 0.18], [0.19, h], [0, h]]);
  return sides(p);
}
function roof(k, f, r, length, h, rise) {
  k.slab(lime, f, [[-r, h - 0.1], [r, h - 0.1], [0, h + rise]], -length, 0);
  k.slab(tile, f, [[-r - 0.26, h], [0, h + rise], [r + 0.26, h], [r + 0.26, h + 0.19], [0, h + rise + 0.19], [-r - 0.26, h + 0.19]], -length - 0.24, 0.24);
  k.s.bar(trim, f.at(0, h + rise + 0.21, 0.3), f.at(0, h + rise + 0.21, -length - 0.3), 0.18);
}
function cross(k, f, h, d) {
  k.s.bar(iron, f.at(0, h, d), f.at(0, h + 2.15, d), 0.13);
  k.s.bar(iron, f.at(-0.74, h + 1.52, d), f.at(0.74, h + 1.52, d), 0.12);
}
function arch(k, f, u, y, spring, r, rise, frame, fill, d = 0.04) {
  const top = Array.from({ length: 13 }, (_, i) => {
    const [x, h] = bow(r, rise, i / 12);
    return [u + x, spring + h];
  });
  k.slab(fill, f, [[u - r, y], [u + r, y], ...top.slice().reverse()], d, d + 0.04);
  const pts = [[u - r, y], ...top, [u + r, y]];
  for (let i = 1; i < pts.length; i++) k.s.bar(frame, f.at(...pts[i - 1], d + 0.12), f.at(...pts[i], d + 0.12), 0.17);
}
function door(k, f, u, w, h, d = 0.06) {
  k.pane(wood, f, u - w, u + w, -1, h, d);
  for (const sign of [-1, 1]) {
    const x = u + sign * w;
    k.block(pale, f, x - 0.16, x + 0.16, -1, h + 0.3, 0, d + 0.21);
    for (let i = 0; i < 4; i++) {
      const c = u + sign * w / 2;
      k.block("dull #735039", f, c - w * 0.4, c + w * 0.4, i * h / 4 + 0.12, (i + 1) * h / 4 - 0.13, d, d + 0.06);
    }
  }
  k.block(trim, f, u - w - 0.37, u + w + 0.37, h, h + 0.34, 0, d + 0.32);
}

{
  const k = masonry(), [f, right, , left] = range(k, -13.45, 0, 0, 35.2, -3, 12.35);
  roof(k, f, 6.72, 35.2, 12.35, 4.42);
  cross(k, f, 16.86, 0);
  const transept = range(k, -18.9, 5.5, 27.1, 35.3, -3, 9.16);
  roof(k, transept[1], 4.1, 24.4, 9.16, 1.6);
  const rear = range(k, -11.7, -1.7, 35.2, 46.25, -3, 10.1);
  roof(k, rear[0], 5, 11.05, 10.1, 2.1);
  range(k, -1.7, 5.5, 35.3, 46.2, -3, 6.8);
  range(k, -14.3, -11.7, 35.3, 39.4, -3, 7.5);
  // Alternating limestone and carparo, with three chevron bands.
  for (let i = 0; i < 30; i++) {
    const h = 0.55 + i * 0.51, r = Math.min(6.7, (16.72 - h) * 1.45);
    k.pane(tan, f, -r, r, h, h + 0.19, 0.033);
  }
  for (const y of [3.15, 6.21, 9.27]) for (let i = 0; i < 26; i++) {
    const x = -6.5 + 0.5 * i;
    k.slab(tan, f, [[x, y], [x + 0.2, y], [x + 0.43, y + 0.29], [x + 0.2, y + 0.6], [x, y + 0.6], [x + 0.23, y + 0.29]], 0.04, 0.075);
  }
  for (const s of [-1, 1]) for (let i = 1; i <= 4; i++) {
    const u = s * (1.1 + i * 1.19), h = 15.1 - Math.abs(u) * 0.65;
    arch(k, f, u, h - 0.47, h, 0.5, 0.5, pale, tan, 0.06);
  }
  arch(k, f, 0, 9.97, 13.19, 0.83, 1.46, pale, glass, 0.1);
  for (const y of [11.2, 12.6, 13.7]) k.block(iron, f, -0.8, 0.8, y, y + 0.07, 0.13, 0.22);
  door(k, f, 0, 1.04, 5.1, 0.13);
  arch(k, f, 0, 5.4, 5.45, 1.18, 1.18, pale, wood, 0.12);
  // Projecting porch on corbels, open underneath.
  k.wall(pale, f, -2.54, 2.54, 5.48, 8.73, 2.14,
    [{ u0: -1.63, u1: 1.63, y0: 5.48, y1: 8.03, arch: true, rise: 2.3, deep: 2.1, open: true }]);
  k.slab(lime, f, [[-2.54, 8.72], [2.54, 8.72], [0, 10.34]], 0, 2.14);
  for (const s of [-1, 1]) {
    k.s.bar(trim, f.at(0, 10.42, 2.2), f.at(s * 2.75, 8.72, 2.2), 0.23);
    for (let j = 0; j < 5; j++) k.block(trim, f, s * 2 - 0.33, s * 2 + 0.33, 3.98 + j * 0.3, 4.28 + j * 0.3, 0, 0.55 + j * 0.39);
  }
  for (const side of [right, left]) {
    for (let j = 1; j < 24; j++) k.pane(tan, side, -17.58, 17.58, j * 0.5, j * 0.5 + 0.14, 0.02);
    for (let j = 0; j < 6; j++) {
      const u = (side === right ? 1 : -1) * (j * 4.47 - 17.3);
      k.block(lime, side, u - 0.29, u + 0.29, -1, 12.2, 0, 0.33);
      arch(k, side, u + (side === right ? 2.2 : -2.2), 6.95, 10.26, 0.45, 0.84, pale, glass, 0.05);
    }
  }
  k.turn(-62.9);
  await save(k, "w422354215", "santa-maria-del-casale", "Santa Maria del Casale", [40.6541968, 17.9349041],
    "The 13.45 m west front sets the scale. The two-tone pattern, lancets, transept, corbelled porch and roof pitches are approximations.");
}

{
  const k = masonry(), [f, right, , left] = range(k, -23.4, 0, 0, 40.9, -3, 11.6, "ashlar #c6a988");
  const nave = range(k, -19.2, -4.2, 0, 41, 11.6, 18.35);
  roof(k, nave[0], 7.5, 41, 18.35, 2.55);
  const apse = range(k, -17, -6.4, 40.9, 53.4, -3, 14.8);
  roof(k, apse[0], 5.3, 12.5, 14.8, 2.1);
  range(k, 0, 6.7, 14.1, 32.6, -3, 9.5);
  range(k, 6.7, 13.45, 19.5, 28.3, -3, 8);
  for (const side of [nave[1], nave[3], right, left]) for (let i = -3; i <= 3; i++) {
    const h = side === right || side === left ? 5.3 : 12.9;
    arch(k, side, i * 5.35, h, h + 2.9, 0.88, 0.88, trim, glass);
  }
  // Piazza Duomo. The taller screen hides the ridge of the nave.
  k.block(lime, f, -8.13, 8.13, 11.5, 22.56, -1.12, 0.25);
  for (const sign of [-1, 1]) {
    const pts = [[7.8, 11.4], [11.69, 11.4], [11.69, 12.1], [9.4, 13.55], [8, 15.6]].map(([x, h]) => [sign * x, h]);
    k.slab(lime, f, pts, -0.5, 0.1);
    for (const u of [5.15, 9.76]) {
      arch(k, f, sign * u, 3.14, 5.48, 0.82, 0.9, pale, trim);
      k.block(pale, f, sign * u - 1, sign * u + 1, 3, 3.22, 0, 0.36);
    }
  }
  door(k, f, 0, 1.65, 5.7);
  k.slab(pale, f, [[-2.46, 6.19], [2.46, 6.19], [0, 7.6]], 0, 0.52);
  k.pane(glass, f, -1.55, 1.55, 12.3, 16.91, 0.32);
  for (const x of [-1.65, -0.55, 0.55, 1.65]) k.block(pale, f, x - 0.07, x + 0.07, 12.2, 17.14, 0.29, 0.52);
  k.slab(pale, f, [[-2.42, 17], [2.42, 17], [0, 18.38]], 0.24, 0.79);
  for (const [h, r] of [[11.3, 11.79], [20.98, 8.22], [22.52, 8.22]]) {
    k.mould(pale, f, -r, r, [[0, h - 0.44], [0.61, h - 0.34], [0.85, h], [0.85, h + 0.24], [0, h + 0.24]]);
    k.row(trim, f, -r, r, 0.43, 0.23, h - 0.52, h - 0.32, 0.2, 0.69);
  }
  for (const x of [-7.14, -3.09, 3.09, 7.14]) {
    for (const [a, b] of [[-1.6, 10.83], [11.54, 20.45]]) {
      k.block(lime, f, x - 0.64, x + 0.64, a, b, 0, 0.53);
      for (const [y, w] of [[a, 0.82], [b - 0.62, 0.78], [b - 0.23, 0.95]]) k.block(pale, f, x - w, x + w, y, y + 0.36, 0, 0.75);
    }
    const [e, , z] = f.at(x, 0, 0.2);
    k.square(trim, e, -z, [[0.56, 22.56], [0.56, 23.1]]);
    k.turned(pale, e, -z, [[0.39, 23.1], [0.24, 24.14], [0.38, 24.55], [0.19, 24.7], [0.23, 24.92], [0.12, 25.14]], 9);
  }
  cross(k, f, 22.7, 0.1);
  // Belfry and the passage beneath, open on both ends.
  const tower = box(-29.88, -23.33, 0.66, 7.31);
  for (const [i, side] of sides(tower).entries()) {
    k.wall(tan, side, -side.long / 2, side.long / 2, -3, 11.67, 0, i % 2 ? [] :
      [{ u0: -1.59, u1: 1.59, y0: -3, y1: 6.45, deep: 3.33, arch: true, open: true }]);
    if (i % 2 === 0) arch(k, side, 0, 8.32, 8.92, 0.57, 0.57, pale, glass);
    for (const [a, b] of [[11.67, 19.17], [19.17, 26.3]]) {
      k.wall(lime, side, -side.long / 2, side.long / 2, a, b, 0,
        [{ u0: -1.12, u1: 1.12, y0: a + 0.9, y1: b - 1.46, deep: 0.86, arch: true, open: true, side: trim }]);
      k.pane("dull #302c2c", side, -1.15, 1.15, a + 0.86, b - 1.4, -0.87);
      k.row(pale, side, -1.22, 1.22, 0.29, 0.11, a + 0.9, a + 1.72, 0, 0.17);
      k.block(trim, side, -1.24, 1.24, a + 1.72, a + 1.86, 0, 0.19);
      for (const u of [-2.46, 2.46]) k.block(pale, side, u - 0.38, u + 0.38, a, b, 0, 0.26);
    }
  }
  for (const h of [11.67, 19.17, 26.3]) k.ledge(pale, tower, [[0, h - 0.53], [0.48, h - 0.17], [0.48, h + 0.14], [0, h + 0.21]]);
  mass(k, tower, 26.3, 27.72, trim);
  k.turn(-64.4);
  await save(k, "w422354188", "cattedrale-di-brindisi", "Cattedrale di Brindisi", [40.6401972, 17.9454772],
    "The facade width sets the scale. The niches, statues, pilasters, bell stages and roofs are estimates from Piazza Duomo.");
}

{
  const k = masonry(), stone = "ashlar #bca588", top = "stone #d7c6ae";
  // Coordinates from the west and south limits of way 257650846.
  const court = [[39, 84], [85, 79], [88, 47], [51, 38]];
  const keep = [[24, 101], [100, 95], [102, 35], [42, 23]];
  const curtain = [[17, 97], [35, 105], [79, 104], [100, 118], [109, 88], [116, 35], [109, 26], [37, 16], [11, 60]];
  function wall(p, h, base, inner = false) {
    mass(k, p, base, h, stone);
    k.lid(top, p, h + 0.03);
    for (const f of sides(p)) {
      const r = f.long / 2;
      k.mould(trim, f, -r, r, [[0, h - 1.48], [0.2, h - 1.33], [0.2, h - 1.1], [0, h - 1]]);
      k.block(stone, f, -r, r, h, h + 1.21, -0.84, 0);
      k.block(pale, f, -r, r, h + 1.21, h + 1.4, -0.9, 0.06);
      if (f.long < 5) continue;
      const n = Math.floor(f.long / 5);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * f.long / n - r;
        if (inner) arch(k, f, u, h - 4.65, h - 2.93, 0.53, 0.57, trim, glass);
        else k.pane(wood, f, u - 0.24, u + 0.24, h - 3.68, h - 2.52, 0.07);
        k.block(trim, f, u - 0.7, u + 0.7, h - (inner ? 4.82 : 3.82), h - (inner ? 4.65 : 3.68), 0, 0.24);
      }
    }
  }
  // The yard stays open between the four higher wings. The outer line is lower.
  const cuts = [0, 4, 6, 7, 9];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const edge = [...curtain, curtain[0]].slice(cuts[i], cuts[i + 1] + 1);
    wall([...edge, court[j], court[i]].reverse(), 8.6, -6);
    wall([keep[i], court[i], court[j], keep[j]], i ? 16.4 : 17.6, 8.5, true);
  }
  mass(k, court.slice().reverse(), -3, 0.53, top);
  function tower(x, y, r, h, n, base) {
    const ring = (radius, z) => round(radius, z, n, x, -y);
    const skins = (m, pairs) => k.s.skin(m, pairs.map(([radius, z]) => ring(radius, z)), { cap: false });
    skins(stone, [[r + 1.3, base], [r, base + 7], [r, h - 1.7], [r + 0.46, h - 1.22], [r + 0.46, h]]);
    skins(pale, [[r + 0.47, h], [r + 0.47, h + 0.22], [r - 0.47, h + 0.22], [r - 0.47, h - 1.19]]);
    const p = ring(r, h).map(([e, , z]) => [e, -z]);
    k.lid(top, p, h - 1.17);
    for (const [i, f] of sides(p).entries()) {
      if (n > 12 && i % 3) continue;
      k.pane(wood, f, -0.26, 0.26, h - 4.36, h - 3.01, 0.08);
      k.block(trim, f, -0.46, 0.46, h - 4.51, h - 4.32, 0, 0.22);
      k.block(lime, f, -0.23, 0.23, h - 2.1, h - 1.24, 0, 0.48);
    }
  }
  for (const [x, y, r] of [[8.9, 61, 8.63], [41.3, 8.5, 9.4], [117.6, 26.4, 6.96]]) tower(x, y, r, 13.2, 36, -5);
  for (const [x, y, r, n] of [[29, 98, 8.7, 8], [94, 94, 8.3, 12], [96, 38, 8.8, 8], [46, 32, 8.7, 36]]) tower(x, y, r, 21.9, n, 8.5);
  wall([[9, 118], [8, 101], [20, 96], [34, 105], [25, 125]], 16.5, -5);
  wall([[81, 116], [79, 102], [103, 99], [100, 118]], 15.9, -5);
  wall(box(61, 74, 86, 100), 19.3, 16.3, true);
  const gate = sides([[37, 16], [109, 26]])[0];
  arch(k, gate, 13, -2, 3.6, 2.15, 2.15, pale, wood);
  await save(k, "w257650846", "castello-svevo", "Castello Svevo", [40.6397133, 17.9364599],
    "Outer defences follow the mapped outline. The trapezoidal yard, positions and heights of the inner towers, parapets, slit openings and battlements are estimates.");
}

{
  // The adjoining convent is a separate U-shaped outline. Keep its garth open.
  const k = masonry();
  const wings = [
    [-40.1, -17.25, -35.55, -31.08, 2],
    [-22.16, -17.25, -31.08, -13.07, 3],
    [-40.42, -17.25, -13.07, -7, 0],
    [-37.8, 0, -7, 0, -1],
    [-17.25, -8.5, -18.1, -7, -1],
    [-8.5, 0, -10.3, -7, -1],
  ];
  for (const [a, b, c, d, court] of wings) {
    const faces = range(k, a, b, c, d, -3, 7.04);
    roof(k, faces[b - a > d - c ? 1 : 0], Math.min(b - a, d - c) / 2, Math.max(b - a, d - c), 7.04, 1.18);
    for (const [j, f] of faces.entries()) {
      if (f.long < 7) continue;
      const n = Math.floor(f.long / 3.2);
      for (let i = 0; i < n; i++) {
        const u = f.long * ((i + 0.5) / n - 0.5);
        k.pane(glass, f, u - 0.41, u + 0.41, 4.42, 5.86, 0.05);
        k.block(trim, f, u - 0.52, u + 0.52, 4.28, 4.44, 0, 0.19);
        if (j === court) arch(k, f, u, -0.5, 2.19, 1.23, 1.23, pale, wood);
        else k.pane(wood, f, u - 0.34, u + 0.34, 1.56, 2.65, 0.06);
      }
    }
  }
  k.turn(-64.4);
  await save(k, "w422355482", "chiostro-del-casale", "Chiostro di Santa Maria del Casale", [40.6539738, 17.9356378],
    "The wings follow the outline beside the church. Heights, spacing of arches and tiles are estimates.");
}
