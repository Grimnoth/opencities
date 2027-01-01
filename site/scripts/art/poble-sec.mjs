// Run from the repository root on the original Barcelona map.
// Coordinates below use the city's half-meter grid. See Barcelona's SOURCES.md.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { shape, glb, round } from "./tools.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";

const folder = "places/es/barcelona";
const scene = JSON.parse(readFileSync(folder + "/scene.json"));
const ground = groundFrom(scene.hills, true);
const { cos, sin, PI, hypot } = Math;
const source = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/poble-sec.mjs";
const dark = "metal #333039";
mkdirSync(".cache", { recursive: true });

async function save(s, id, building, name, [x, y], notes, options = {}) {
  const file = ".cache/" + id + ".glb";
  writeFileSync(file, glb(s));
  const at = [41.387 + y / 222640, 2.1701 + x / (222640 * cos((41.387 * PI) / 180))];
  await addLandmark(
    folder,
    file,
    {
      id,
      building,
      name,
      at,
      by: "enmarc4",
      source,
      license: "MIT",
      notes: notes + " References checked 2026-12-28 in SOURCES.md.",
      ...options,
    },
    console.log,
  );
}

async function molino() {
  const s = shape();
  // Local +Z faces the square. The upper block stands 6 m behind the old front.
  const ring = (y, d) => [
    [-7.52 + d * 0.075, y, -d],
    [7.52, y, -d],
    [7.52, y, -18.3],
    [-6.12, y, -19.35],
  ];
  const plaster = "paint #f0dfc5",
    stone = "stone #cbb79c",
    bronze = "metal #a07748",
    glass = "glass #435562";
  s.skin(plaster, [ring(0, 0), ring(11.9, 0)]);
  s.skin("metal #728590", [ring(11.9, 6), ring(27.5, 6)]);

  // The inventory describes three entrances between four dark columns.
  // Suggest them with plain bays and piers, without signs or ornament.
  s.box(stone, 0, 0, 15, 0.18, 0, 1.05);
  s.box(dark, 0, 0.12, 7.72, 0.18, 0, 6.2);
  for (const x of [-2.4, 0, 2.4]) {
    s.box(glass, x, 0.23, 2.1, 0.12, 0.15, 6.05);
    s.box(bronze, x, 0.33, 2.08, 0.12, 2.9, 3.14);
    s.box(bronze, x, 0.33, 0.1, 0.12, 0.15, 6.05);
  }
  for (const x of [-3.6, -1.2, 1.2, 3.6]) {
    s.box(stone, x, 0.43, 0.66, 0.74, 0, 0.86);
    s.box(dark, x, 0.43, 0.46, 0.56, 0.86, 5.86);
    s.box(stone, x, 0.43, 0.66, 0.74, 5.86, 6.2);
  }
  s.box(plaster, 0, 0.4, 8, 0.85, 6.2, 7.55);
  s.box(stone, 0, 0.45, 8.46, 1.16, 7.55, 7.84);

  // A low tapered support and four plain bars stand for the 1929 mill.
  const tower = (y, w) => [
    [-w, y, 0.58],
    [w, y, 0.58],
    [w, y, -1.5],
    [-w, y, -1.5],
  ];
  s.skin("stone #dbc4a4", [tower(7.84, 3.12), tower(14.55, 1.36)]);
  s.box(glass, 0, 0.61, 1.62, 0.12, 7.85, 9.92);
  s.box(stone, 0, 0.7, 0.12, 0.08, 7.85, 9.92);
  const hub = [0, 13.45, 1.1];
  for (let i = 0; i < 4; i++) {
    const a = PI / 15 + (i * PI) / 2;
    s.bar("paint #a62728", hub, [5.36 * cos(a), hub[1] + 5.36 * sin(a), hub[2]], 0.29, 0.68);
  }
  const disc = (z) =>
    Array.from({ length: 12 }, (_, i) => {
      const a = (i * PI) / 6;
      return [0.64 * cos(a), hub[1] + 0.64 * sin(a), z];
    });
  s.skin(dark, [disc(0.52), disc(1.43)]);
  await save(
    s.turn(158.35),
    "el-molino",
    "w1276469501",
    "El Molino",
    [-474.1, -2769.35],
    "OpenStreetMap footprint and eight levels. The Catalan architectural inventory describes the setback, three doors and four columns. Heights, colors and proportions are estimates.",
  );
}
await molino();

async function square() {
  const s = shape(),
    origin = [-500, -2730],
    base = ground(origin);
  const local = (x, y, h) => [(x - origin[0]) / 2, ground([x, y]) - base + h, (origin[1] - y) / 2];
  // Pedestrian area w136363076. Split long triangles to follow the sloping terrain.
  const path = [
    [-604.3, -2717.4],
    [-545.7, -2740.9],
    [-488.1, -2763.8],
    [-460.1, -2774.9],
    [-451.7, -2768.8],
    [-440.2, -2762],
    [-421.6, -2769],
    [-404.5, -2711.8],
    [-402.4, -2702.6],
    [-550.2, -2701.9],
    [-597.9, -2701.7],
  ];
  const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  function pave(a, b, c, depth) {
    if (!depth) {
      s.tri("concrete #bfb6ab", ...[a, b, c].map((p) => local(...p, 0.12)));
      return;
    }
    const u = mid(a, b),
      v = mid(b, c),
      w = mid(c, a);
    for (const t of [
      [a, u, w],
      [b, v, u],
      [c, w, v],
      [u, v, w],
    ])
      pave(...t, depth - 1);
  }
  for (const f of ShapeUtils.triangulateShape(
    path.map((p) => new Vector2(...p)),
    [],
  ))
    pave(...f.map((i) => path[i]), 3);
  // Bicycle stands, two OSM nodes with capacities of 10 and 8.
  for (const [a, b, n] of [
    [-514.5, -2709.5, 5],
    [-518.2, -2732.4, 4],
  ]) {
    for (let i = 0; i < n; i++) {
      const [x, y, z] = local(a + (i - (n - 1) / 2) * 1.9, b, 0.12);
      for (const end of [-0.38, 0.38]) s.bar(dark, [x, y, z + end], [x, y + 0.83, z + end], 0.065);
      s.bar(dark, [x, y + 0.83, z - 0.41], [x, y + 0.83, z + 0.41], 0.065);
    }
  }
  const [x, y, z] = local(-485.6, -2720.3, 0.12);
  s.skin(
    "metal #394847",
    [
      [0, 0.27],
      [0.12, 0.27],
      [0.24, 0.15],
      [1.02, 0.15],
      [1.1, 0.2],
      [1.19, 0.15],
      [1.28, 0.04],
    ].map(([h, r]) => round(r, y + h, 16, x, z)),
  );
  s.bar("metal #b9965b", [x, y + 0.91, z], [x, y + 0.91, z + 0.32], 0.07);
  s.box(dark, x, z + 0.41, 0.48, 0.48, y, y + 0.03);
  await save(
    s,
    "bella-dorita",
    "w136363076",
    "Plaça de la Bella Dorita",
    origin,
    "Pedestrian outline, drinking fountain, cycle stand positions and capacities from OpenStreetMap. Estimated paving color, furniture shapes and spacing.",
    { open: true, land: true, terrainFit: true },
  );
}
await square();

// Steps up to Passeig de l'Exposició. Grid coordinates are half meters.
async function stairs() {
  const s = shape(),
    stone = "stone #ebdeca",
    iron = "metal #343737";
  const origin = [-885, -3563],
    end = [-892.2, -3582.7],
    dx = (end[0] - origin[0]) / 2,
    dy = (end[1] - origin[1]) / 2,
    length = hypot(dx, dy);
  const rise = ground(end) - ground(origin),
    count = Math.round(rise / 0.16);
  const p = (n, side, up) => [(n * dx) / count - (side * dy) / length, up, -(n * dy) / count - (side * dx) / length];
  for (let i = 0; i < count; i++) {
    const h = (rise * (i + 1)) / count + 0.08;
    s.quad(stone, p(i, -1.7, h), p(i + 1, -1.7, h), p(i + 1, 1.7, h), p(i, 1.7, h));
    s.quad("concrete #948e84", p(i, -1.7, h - 0.35), p(i, -1.7, h), p(i, 1.7, h), p(i, 1.7, h - 0.35));
    for (const side of [-1.7, 1.7])
      s.quad(stone, p(i, side, h - 0.4), p(i + 1, side, h - 0.4), p(i + 1, side, h), p(i, side, h));
  }
  for (const side of [-1.55, 1.55]) {
    for (let i = 0; i <= count; i += 2)
      s.bar(iron, p(i, side, (i * rise) / count), p(i, side, (i * rise) / count + 1.12), 0.065);
    s.bar(iron, p(0, side, 1.12), p(count, side, rise + 1.12), 0.08);
  }
  await save(
    s,
    "salva-escales",
    "w753439997",
    "Carrer de Salvà",
    origin,
    "OpenStreetMap steps and handrail at Passeig de l'Exposició. Width, finish and tread count estimated from the terrain.",
    { open: true, land: true, hollow: true, terrainFit: true },
  );
}
await stairs();
