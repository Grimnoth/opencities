// Three sights of Long Beach's harbor: the white dome beside the Queen Mary, the round Long Beach Arena, and four of Pier J's container cranes, which the map draws as buildings.
//   node site/scripts/art/long-beach-port.mjs places/us/long-beach
//   GLB=/some/folder node site/scripts/art/long-beach-port.mjs     (saves only the .glb files there)
// Sizes were measured in the US Geological Survey's laser scan CA_LosAngeles_1_B23, and the colors follow the USDA's aerial photo.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, round, shape } from "./tools.mjs";

const WHITE = "paint #eceae4", ROOF = "paint #aeb2b8", STEEL = "paint #dfe0dd", DARK = "paint #4a4f55", WALL = "paint #cfcac0";

const HALLS = [
  [7.5, [[-110, 35], [-101, 20], [-77, 18], [-71, 34], [-89, 51]]], [7.5, [[-93, 55], [-69, 43], [-57, 28], [-49, 45], [-42, 54], [-53, 73], [-64, 64], [-74, 72]]],
  [7, [[-43, 45], [-24, 58], [-27, 67], [-32, 68], [-43, 54]]], [5.8, [[-72.6, -15.9], [-58, -14.4], [-59.6, 0.6], [-74.2, -0.9]]],
];

/** The bars of `tools.mjs` face inward, which shows on steel this thick, so theirs are turned around. */
function solid() {
  const s = shape(), { bar } = s;
  s.bar = (m, ...rest) => { const from = s.sets.get(m)?.length ?? 0; bar(m, ...rest); const p = s.sets.get(m); for (let i = from; i < p.length; i += 9) for (let k = 0; k < 3; k++) [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]]; };
  return s;
}

// ---- The dome: part of a sphere of 68 m, which meets the ground 63 m from its middle and tops out 40 m above it.
function dome() {
  const s = shape(), R = 68, TOP = 40, up = (r) => TOP - R + Math.sqrt(R * R - r * r), rings = [63, 60.5, 57, 52.5, 47, 41, 34.5, 28, 21, 14, 7, 1.5].map((r) => round(r, Math.max(-0.5, up(r)), 60));
  s.skin(WHITE, rings);
  // The vent at the very top.
  s.skin(DARK, [round(1.6, 39.6, 16), round(1.6, 40.1, 16)]);
  // The halls at its foot, as [height, corners east and south of the dome's middle].
  for (const [top, corners] of HALLS) { const ring = (y) => [...corners].map(([e, n]) => [e, y, n]); const r = ring(0), turn = r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[2] - q[0] * p[2]; }, 0); const go = (y) => (turn > 0 ? ring(y).reverse() : ring(y)); s.skin(ROOF, [go(-1), go(top)]); }
  return s;
}


// ---- The arena: a drum on a wider ring of terraces, which the map draws as part of the convention center.
function arena() {
  const s = solid(), at = (r, y) => round(r, y, 60);
  s.skin(WALL, [at(71, -1), at(71, 14.2)]); s.skin(WHITE, [at(59.4, 14.2), at(59.4, 32.5)], { cap: false }); s.skin(ROOF, [at(59.4, 32.5), at(1.5, 33.4)]);
  for (let i = 0; i < 60; i++) { const a = (i / 60) * 2 * Math.PI, q = (y) => [Math.cos(a) * 71.2, y, Math.sin(a) * 71.2]; s.bar(WHITE, q(0), q(14), 0.7); }
  return s;
}

// ---- The cranes. North is over the water. Each stands on two pairs of legs, 27 m apart, with its boom folded up.
function cranes() {
  const s = solid();
  const crane = (x, half, { side, girder, back, apex, tip, front, house }) => {
    const bar = (a, b, w, h) => s.bar(STEEL, a, b, w, h), N = -13, S = 14;
    for (const e of [-1, 1]) {
      const u = x + e * half, v = x + e * 3.6;
      for (const z of [N, S]) { bar([u, -0.6, z], [u, side, z], 1.7); bar([u, side, z], [v, girder, z], 1.2); }
      bar([u, 4, N], [u, 4, S], 1.6, 2); bar([u, side, N], [u, side, S], 1.6, 2); bar([u, 16, N], [u, side, S], 0.9);
      // The girder that the trolley runs on, the frame over the front legs, and the boom.
      bar([v, girder, back], [v, girder, -19], 1.3, 2.2); bar([u, side, N], [x + e * 1.6, apex, N - 1], 1.2);
      bar([v, girder, -19], [x + e * 3.6, tip, front], 1.3, 2.2); bar([x + e * 1.6, apex, N - 1], [v, girder + 1, back - 6], 0.5); bar([x + e * 1.6, apex, N - 1], [x + e * 3.6, girder + (tip - girder) * 0.55, -19 + (front + 19) * 0.55], 0.5);
    }
    for (const z of [N, S]) { bar([x - half, side, z], [x + half, side, z], 1.6, 2); bar([x - half, 14, z], [x + half, 14, z], 1.4, 1.8); }
    for (let i = 0; i <= 8; i++) { const t = i / 8, z = -19 + (front + 19) * t, y = girder + (tip - girder) * t; bar([x - 3.6, y, z], [x + 3.6, y, z], 0.7); }
    for (let i = 0; i <= 5; i++) { const z = -19 + (back + 19) * (i / 5); bar([x - 3.6, girder, z], [x + 3.6, girder, z], 0.7); }
    bar([x - 1.6, apex, N - 1], [x + 1.6, apex, N - 1], 1.2);
    s.box(WHITE, x, (house[0] + house[1]) / 2, 15, house[1] - house[0], girder + 1.1, house[2]);
  };
  // Heights count from the wharf. The legs go on a little below, because the map's ground is up to 0.45 m lower there.
  for (const x of [-41, -15]) crane(x, 10, { side: 44, girder: 47, back: 53, apex: 64, tip: 94, front: -49, house: [-6, 7, 52] });
  for (const x of [13, 42]) crane(x, 11, { side: 55, girder: 55, back: 58, apex: 80, tip: 102, front: -70, house: [14, 31, 60.5] });
  return s;
}

const SCAN = "https://www.usgs.gov/3d-elevation-program", FROM = "CA_LosAngeles_1_B23";
const MODELS = [
  { id: "long-beach-arena", name: "Long Beach Arena", building: "w27525583", at: [33.76408, -118.188358], up: 6.3, draw: arena, notes: `Drawn in code by site/scripts/art/long-beach-port.mjs. The drum, its roof and the ring around it were measured in the USGS laser scan ${FROM}. The mural around the drum isn't drawn, and the walls' colors and posts are estimated.` },
  { id: "long-beach-dome", name: "Long Beach Cruise Terminal", building: "r6573072", at: [33.7512799, -118.1888505], up: 4.4, draw: dome, notes: `Drawn in code by site/scripts/art/long-beach-port.mjs. The dome's curve and the halls at its foot were measured in the USGS laser scan ${FROM}. The colors follow the USDA's aerial photo. The dome's panels aren't drawn.` },
  { id: "pier-j-cranes", name: "Pier J container cranes", building: "w407920860", replaces: ["w407920861", "w407442210", "w407442310"], open: true, at: [33.7404693, -118.2016933], up: 5, draw: cranes, notes: `Drawn in code by site/scripts/art/long-beach-port.mjs. Four of the harbor's cranes, which the map draws as solid buildings. Where they stand and their main heights are from the USGS laser scan ${FROM} of 2023. They run on rails, so they may stand elsewhere today. The braces and thickness of the steel are estimated.` },
];
const only = process.env.ONLY;
for (const { draw, up, ...m } of MODELS) {
  if (only && only !== m.id) continue;
  const s = draw();
  if (process.env.GLB) { writeFileSync(join(process.env.GLB, `${m.id}.glb`), glb(s)); continue; }
  const folder = process.argv[2]; if (!folder) throw new Error("Give the place's folder, or GLB=/some/folder to save only the models.");
  const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { hills } = json("scene.json"), [lat, lon] = m.at;
  // Where the map's ground differs from the scan's here, the model keeps its true height above the sea.
  const zero = groundFrom(hills)(project(json("place.json").center).to({ lat, lon })) + (hills?.low ?? 0), dir = mkdtempSync(join(tmpdir(), "port-")), path = join(dir, `${m.id}.glb`);
  for (const p of s.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] += up - zero;
  try { writeFileSync(path, glb(s)); await addLandmark(folder, path, { ...m, by: "gdilla", terrainFit: true, source: SCAN, license: "ODbL-1.0", credit: "US Geological Survey 3DEP" }, console.log); } finally { rmSync(dir, { recursive: true }); }
}
