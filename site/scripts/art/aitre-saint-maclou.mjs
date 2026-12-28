// node site/scripts/art/aitre-saint-maclou.mjs
// Each gallery follows the bend of the old courtyard in the OSM footprint.
// The covered alley runs below the west range and turns into the court.
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { gothic, sides } from "./gothic.mjs";
import { lift } from "./masonry.mjs";
import { beamFor, portable, spot } from "./rouen.mjs";

const k = gothic(),
  { s } = k,
  beam = beamFor(s),
  both = [-1, 1];
const oak = "paint #51413a",
  shadow = "paint #332c29",
  plaster = "paint #e0d4bd",
  ashlar = "ashlar #bcae97",
  cap = "stone #d7c6a9",
  slate = "slate #606567",
  lead = "lead #747d81",
  glass = "glass #3c4850",
  sash = "paint #95a4a3";
function post(f, m, u, r, y, h, d) {
  k.block(m, f, u - r, u + r, y, h, d - 0.14, d);
}
function light(f, u, y, w, h, d, m, arch = false) {
  k.block(shadow, f, u - w / 2 - 0.078, u + w / 2 + 0.078, y - 0.09, y + h + 0.09, d - 0.1, d);
  k.pane(glass, f, u - w / 2, u + w / 2, y, y + h, d + 0.02);
  for (const a of both) post(f, m, u + (a * w) / 2, 0.045, y, y + h, d + 0.09);
  for (let i = 1; i < 4; i++)
    k.pane(m, f, u + w * (i / 4 - 0.5) - 0.018, u + w * (i / 4 - 0.5) + 0.018, y, y + h, d + 0.058);
  for (let i = 0; i < 4; i++) k.pane(m, f, u - w / 2, u + w / 2, y + (h * i) / 3 - 0.024, y + (h * i) / 3 + 0.024, d + 0.06);
  if (arch)
    for (const e of both) {
      const a = u + (e * w) / 2;
      k.slab(
        oak,
        f,
        e > 0
          ? [
              [a, y + h - 0.46],
              [a, y + h],
              [a - e * 0.46, y + h],
              [a - e * 0.16, y + h - 0.14],
            ]
          : [
              [a, y + h - 0.46],
              [a - e * 0.16, y + h - 0.14],
              [a - e * 0.46, y + h],
              [a, y + h],
            ],
        d + 0.09,
        d + 0.145,
      );
    }
}
function dormer(f, u, w) {
  const r = w * 0.5,
    a = u - r,
    b = u + r;
  k.block(plaster, f, a, b, 6.52, 8.48, -1.95, -0.22);
  for (const v of [a, b]) post(f, oak, v, 0.069, 6.52, 8.52, -0.12);
  light(f, u, 7.11, w - 0.27, 1.14, -0.138, sash);
  for (const e of both) beam(oak, f.at(u, 6.53, -0.147), f.at(u + e * r, 7.16, -0.147), 0.085);
  for (const side of both) {
    const x = u + side * (r + 0.18);
    const p = [f.at(x, 8.46, 0.06), f.at(u, 8.93, 0.06), f.at(u, 8.93, -2.16), f.at(x, 8.46, -2.16)];
    s.quad(slate, ...(side < 0 ? p : p.reverse()));
    beam(shadow, f.at(x, 8.44, 0.05), f.at(u, 8.91, 0.05), 0.13);
  }
  k.slab(
    plaster,
    f,
    [
      [a, 8.43],
      [b, 8.43],
      [u, 8.92],
    ],
    -2,
    -0.18,
  );
}
// Paired lights, a narrow band of vertical studs and alternating braces
// above stone posts. The larger south range has dormers facing the court.
function elevation(f, n, inner, south, opening) {
  const l = f.long / 2,
    p = f.long / n;
  const left = opening === "start" ? -l + p : -l,
    right = opening === "end" ? l - p : l;
  k.pane(ashlar, f, left, right, 0, 0.67, 0.011);
  k.block(cap, f, left, right, 0.57, 0.72, 0.013, 0.16);
  for (const h of [3.01, 3.31, 4.21, 6.14, 6.44]) k.block(oak, f, -l, l, h - 0.15, h, 0.013, 0.16);
  for (let i = 0; i <= n; i++) {
    const u = i * p - l;
    post(f, oak, u, 0.137, 0.61, 6.41, 0.2);
    if (inner) {
      k.lathe(ashlar, spot(f, u, 0.19), 8, [
        [0.25, 0],
        [0.25, 0.36],
        [0.18, 0.52],
        [0.15, 2.52],
        [0.24, 2.71],
        [0.26, 2.93],
      ]);
      k.lathe(
        cap,
        spot(f, u, 0.19),
        4,
        [
          [0.24, 2.73],
          [0.3, 2.89],
          [0.28, 3.02],
        ],
        0,
      );
    }
    if (i === n) continue;
    const c = u + p / 2;
    const clear = c < left || c > right;
    for (let j = 1; j < 8; j++) post(f, oak, u + (p * j) / 8, 0.042, 3.28, 4.15, 0.09);
    for (const sign of both) {
      const x = c + sign * p * 0.25;
      beam(oak, f.at(c, 3.24, 0.146), f.at(c + sign * p * 0.49, 4.13, 0.146), 0.119);
      if (inner || i % 2 === 0) light(f, x, 4.29, p * 0.42, 1.59, 0.094, inner ? sash : oak);
      else post(f, oak, x, 0.068, 4.21, 6.13, 0.144);
      if (clear) continue;
      const entrance = inner && i % 4 === 1 && sign === 1;
      if (entrance) k.block(oak, f, x - 0.61, x + 0.61, 0, 2.83, 0.07, 0.111);
      if (inner || i % 3 !== 1) light(f, x, entrance ? 0.28 : 0.78, p * 0.395, entrance ? 2.36 : 1.88, 0.127, sash, inner);
    }
    post(f, oak, c, 0.09, clear ? 3 : 0.63, 6.24, 0.172);
    if (inner && south && i % 2 === 1 && i < n - 1) dormer(f, c, 1.83);
  }
  beam(lead, f.at(-l, 6.39, 0.29), f.at(l, 6.39, 0.29), 0.14);
}
function gallery(a, b, c, d, n, top, range) {
  const plan = [a, b, c, d],
    faces = sides(plan);
  const passage = range === "passage",
    north = range === "north",
    west = range === "west";
  const opening = passage ? "end" : west ? "end" : north ? "start" : null;
  // Leave the short ends of the passage clear at ground level. In the
  // north range it cuts across a corner, emerging in the first bay.
  s.skin(plaster, [lift(plan, 2.88), lift(plan, 6.49)], { base: true });
  for (const [i, f] of faces.entries()) {
    if (((passage || west) && (i === 1 || i === 3)) || (north && i === 3)) continue;
    const cut = i === 0 ? opening : north && i === 2 ? "end" : null;
    const l = f.long / 2,
      left = cut === "start" ? -l + f.long / n : -l,
      right = cut === "end" ? l - f.long / n : l;
    k.slab(
      ashlar,
      f,
      [
        [left, 0],
        [right, 0],
        [right, 2.9],
        [left, 2.9],
      ],
      -0.15,
      0,
    );
  }
  elevation(faces[0], n, true, range === "south", opening);
  elevation(faces[2], n, false, false, north ? "end" : null);
  if (west || passage)
    for (let i = 1; i < n; i++) {
      const u = i / n - 0.5;
      beam(oak, faces[0].at(u * faces[0].long, 2.83), faces[2].at(-u * faces[2].long, 2.83), 0.17);
    }
  const ends = [faces[3].mid, faces[1].mid];
  for (const i of [0, 2]) {
    const f = faces[i],
      l = f.long / 2;
    const [x, z] = ends[i === 0 ? 0 : 1],
      [v, t] = ends[i === 0 ? 1 : 0];
    s.quad(slate, f.at(-l, 6.45, 0.23), f.at(l, 6.45, 0.23), [v, top, -t], [x, top, -z]);
  }
  for (const i of [1, 3]) {
    const f = faces[i],
      r = f.long / 2;
    k.slab(
      plaster,
      f,
      [
        [-r, 6.47],
        [r, 6.47],
        [0, top],
      ],
      -0.11,
      0,
    );
    for (const sign of both) beam(oak, f.at(sign * r, 6.48, 0.06), f.at(0, top, 0.06), 0.16);
    post(f, oak, 0, 0.09, 6.36, top, 0.087);
  }
  beam(lead, ...ends.map(([x, z]) => [x, top, -z]), 0.2);
}
gallery([-15.8, -31.3], [-18, -14], [-22.6, -14.5], [-20.4, -31.5], 4, 10.3, "passage");
gallery([-18, -14], [-16.1, 21.8], [-19.6, 28.2], [-22.6, -14.5], 10, 10.3, "west");
gallery([-16.1, 21.8], [15, 19], [19.2, 24.4], [-19.6, 28.2], 9, 10.3, "north");
gallery([15, 19], [14.5, -22.5], [18.55, -31.86], [19.2, 24.4], 11, 10.3);
gallery([14.5, -22.5], [-16.8, -22.3], [-15.8, -31.3], [18.55, -31.86], 10, 12.25, "south");
k.turn(-21);
mkdirSync(".cache", { recursive: true });
const file = ".cache/aitre-saint-maclou.glb";
writeFileSync(file, portable(k.save(), "Aître Saint-Maclou"));
await addLandmark(
  "places/fr/rouen",
  file,
  {
    name: "Aître Saint-Maclou",
    id: "aitre-saint-maclou",
    building: "w64201735",
    by: "omartineau",
    at: [49.440275, 1.099918],
    hollow: true,
    replaces: ["w64201601"],
    // OpenStreetMap footways 459453082 and 779616287, with short overlaps
    // at the turns and spurs into the court. Widths and clearance estimated.
    gates: [
      // Test the two short exits first so the side of the long passage
      // does not form an invisible step at either turn.
      { width: 2.55, height: 2.74, ends: [[49.440182, 1.099587], [49.440164, 1.099681]] },
      { width: 3.9, height: 2.74, ends: [[49.440521, 1.09981], [49.44051, 1.099853]] },
      { width: 2.55, height: 2.74, ends: [[49.440051, 1.099522], [49.440194, 1.099583]] },
      { width: 2.55, height: 2.74, ends: [[49.440174, 1.099573], [49.44032, 1.099659]] },
      { width: 2.55, height: 2.74, ends: [[49.4403, 1.099646], [49.440432, 1.099732]] },
      { width: 2.55, height: 2.74, ends: [[49.440412, 1.099718], [49.44058, 1.099847]] },
    ],
    source: "https://www.data.gouv.fr/datasets/mns-lidar-hd",
    license: "CC-BY-4.0",
    credit: "IGN, LiDAR HD",
    notes:
      "Drawn in site/scripts/art/aitre-saint-maclou.mjs. The four ranges follow the OpenStreetMap outline. IGN LiDAR HD gives the eaves and ridges. The dormers, stone columns, timber framing, openings and colours are estimated from photographs. The carvings and small rear extensions are omitted. See SOURCES.md.",
  },
  console.log,
);
