// node site/scripts/art/rouen-theatre.mjs
// A plain massing study. Local north runs from Place des Arts to the low rear wing.
// See places/fr/rouen/SOURCES.md for the survey and the limits on recent buildings.
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";
import { portable, times } from "./rouen.mjs";

const name = "Théâtre des Arts",
  stone = "ashlar #dac8b3",
  frame = "concrete #bca78f",
  trim = "stone #ecdccc",
  rose = "stone #ca977c",
  glass = "glass #607789",
  lobby = "glass #55525b",
  bronze = "metal #544538",
  roof = "lead #595862",
  zinc = "metal #a39f9b",
  light = "metal #dce1df";

function draw(near) {
  const k = masonry(),
    { s } = k;
  // Flat roofs, most of them hidden from the square. Do not extend the stage
  // roof across the lower court or the wings on either side of it.
  function volume(plan, lo, hi, wall = stone, top = roof) {
    for (const f of sides(plan)) k.pane(wall, f, -f.long / 2, f.long / 2, lo, hi, 0);
    k.lid(top, plan, hi);
  }
  function slab(plan, lo, hi, m) {
    volume(plan, lo, hi, m, m);
    k.lid(m, plan, lo, true);
  }
  function windows(f, count, width, y0, y1, material = glass, depth = near ? 0.055 : 0.18) {
    const pitch = f.long / count;
    times(count, (i) => {
      const u = (i + 0.5) * pitch - f.long / 2;
      k.pane(material, f, u - width / 2, u + width / 2, y0, y1, depth);
    });
  }

  // The footprint narrows in two steps at the back. The lower roof between
  // the returns is just ten metres above the ground.
  const rear = box(-15.4, 15.6, 29.8, 39.9);
  volume(rear, -1.5, 17.4, frame, trim);
  const [, eastEnd, north, westEnd] = sides(rear);
  windows(north, 8, 3.54, 0.12, 3.75, lobby);
  windows(north, 8, 3.54, 4.12, 6.41);
  windows(north, 16, 1.56, 6.96, 9.52, lobby);
  for (const y of [10.25, 12.76, 15.27]) windows(north, 8, 3.54, y, y + 1.79);
  for (const end of [westEnd, eastEnd]) {
    windows(end, 2, 4.57, 4.12, 9.6, stone);
    windows(end, 2, 4.57, 10.05, 16.9, stone);
  }
  volume(
    [
      [-13.4, 18.3],
      [15.6, 18.3],
      [15.6, 29.8],
      [-14.1, 29.8],
    ],
    -1.5,
    9.9,
  );
  volume(box(15.6, 17.8, 18.3, 26), -1.5, 2.5, frame);
  volume(
    [
      [-13.4, 18.3],
      [-7.6, 18.3],
      [-7.6, 29.8],
      [-14.1, 29.8],
    ],
    9.9,
    17.3,
  );
  volume(box(7.7, 15.6, 18.3, 29.8), 9.9, 17.3);
  for (const x of [-10.2, 10.2]) volume(box(x - 2, x + 2, 18.3, 30.2), 17.3, 20.2, frame, zinc);

  const footprint = [
    [-17.45, -39.5],
    [17.45, -39.5],
    [17.45, 18.3],
    [-16.5, 18.3],
    [-17.45, 2.6],
  ];
  // A real recess casts the deep shadow in the entrance. The upper window
  // strip continues in front of it and around the two street corners.
  const plan = [footprint[0], [-8.9, -39.5], [-8.9, -36.3], [8.9, -36.3], [8.9, -39.5], ...footprint.slice(1)];
  volume(plan, -1.5, 20.15, frame, frame);
  slab(footprint, 20.15, 20.4, trim);
  volume(footprint, 20.4, 22.64, frame, frame);
  slab(grow(footprint, 0.37), 22.64, 22.93, stone);
  volume(footprint, 22.93, 23, zinc);
  const [south, east, , bend, west] = sides(footprint);
  for (const [f, count] of [
    [south, 9],
    [east, 15],
    [west, 11],
    [bend, 4],
  ]) {
    windows(f, count, f.long / count - 0.31, 20.56, 22.48);
    if (near) windows(f, count * 3, 0.095, 20.56, 22.48, bronze, 0.13);
  }
  const [left, , foyer, , right] = sides(plan);
  for (const f of [left, right]) {
    windows(f, 2, 3.55, 0.18, 4, lobby);
    if (near) {
      windows(f, 2, 0.095, 0.18, 2.85, bronze, 0.13);
      k.block(frame, f, -4.24, 4.24, 2.79, 2.92, 0, 0.15);
    }
    windows(f, 4, 1.52, 4.87, 7.58);
    windows(f, 2, 3.84, 8.15, 16.55, stone);
    windows(f, 2, 3.84, 16.92, 19.86, stone);
  }
  for (const [f, n] of [
    [east, 15],
    [west, 11],
    [bend, 4],
  ]) {
    windows(f, n, 3.38, 2.88, 4.05, lobby);
    windows(f, n, 3.38, 0.14, 2.84, f === east ? stone : glass);
    if (near) k.block(frame, f, -f.long / 2, f.long / 2, 4.05, 4.38, 0, 0.19);
    if (near) windows(f, n, 0.085, 0.15, 2.84, f === east ? frame : bronze, 0.13);
    if (f !== east) windows(f, n * 2, 1.34, 4.88, 7.55);
    if (near) {
      windows(f, n, 3.36, f === east ? 4.65 : 8.15, 16.55, stone);
      windows(f, n, 3.36, 16.92, 19.86, stone);
    }
  }

  // Place des Arts. Generic glazing and broad pillars only. Omit the
  // lettering, season posters and artwork on the square.
  for (const sign of [-1, 1]) {
    s.box(trim, sign * 8.98, 38.85, 0.34, 4.96, -1.5, 20.33);
    s.box(stone, sign * 5.36, 40, 0.52, 1.05, -1.5, 19.86);
  }
  slab(box(-8.82, 8.82, -41.3, -36.3), 19.86, 20.33, stone);
  slab(box(-8.82, 8.82, -41.25, -36.3), 4.12, 4.55, trim);
  windows(foyer, 5, 3.25, 0.4, 3.88, lobby);
  windows(foyer, 5, 3.2, 4.55, 11.02, glass);
  windows(foyer, 5, 3.2, 12.58, 19.83, lobby);
  if (near) {
    k.block(rose, foyer, -8.8, 8.8, 11.08, 12.5, 0, 0.13);
    for (const x of [-5.34, -1.78, 1.78, 5.34]) k.block(stone, foyer, x - 0.16, x + 0.16, 4.55, 19.86, 0, 0.34);
    for (const y of [2.78, 7.51]) k.block(bronze, foyer, -8.85, 8.85, y, y + 0.12, 0.04, 0.16);
    for (const x of [-7.12, -3.56, 0, 3.56, 7.12]) {
      k.block(trim, foyer, x - 0.055, x + 0.055, 4.55, 7.51, 0.05, 0.13);
      k.block(bronze, foyer, x - 0.055, x + 0.055, 0.4, 2.78, 0.05, 0.13);
    }
    s.box(bronze, 0, 41, 17.8, 0.12, 5.56, 5.67);
    const rails = sides(box(-8.8, 8.8, -41, -40.9))[0];
    k.row(bronze, rails, -8.8, 8.8, 1.76, 0.08, 4.55, 5.56, -0.04, 0.04);
    for (let i = 0; i < 3; i++) s.box(stone, 0, 38.9 - i * 0.17, 17.6, 5.2 - i * 0.34, i * 0.14, (i + 1) * 0.14);
  }

  // IGN LiDAR HD tile 0561-6929. The shallow front block and the fly tower
  // have separate groups of roof lights at very different heights.
  volume(box(-13.3, 14.1, -35.8, -23.6), 22.93, 26.05, trim);
  volume(box(-9.65, 10.65, -23.6, -1.4), 22.93, 25.1);
  volume(box(-9.8, 10.8, -1.4, 20.8), 9.9, 30.85);
  function skylight(x, n, w, d, lo, hi) {
    const base = box(x - w / 2, x + w / 2, n - d / 2, n + d / 2);
    s.skin(zinc, [lift(base, lo), lift(grow(base, -0.18), hi)], { cap: false });
    k.lid(light, grow(base, -0.18), hi);
  }
  if (near) {
    for (const n of [-26.9, -32.4])
      for (const x of [-11.2, -7.4, -3.6, 0.5, 4, 8.2]) skylight(x, n, 1.7, 1.7, 26.05, 26.35);
  }
  for (const n of [2, 17.4]) for (const x of [-5.6, -0.5, 5.6]) skylight(x, n, 2.7, 1.9, 30.85, 31.67);
  for (const n of [7.9, 13.5]) for (const x of [-3.5, 3.5]) skylight(x, n, 2.7, 1.9, 30.85, 31.67);
  skylight(9, 19.4, 2, 2, 30.85, 31.67);
  k.turn(-20.97);
  return portable(k.save(), name);
}

mkdirSync(".cache", { recursive: true });
const file = ".cache/rouen-theatre.glb",
  plain = ".cache/rouen-theatre-far.glb";
writeFileSync(file, draw(true));
writeFileSync(plain, draw(false));
await addLandmark(
  "places/fr/rouen",
  file,
  {
    name,
    id: "rouen-theatre",
    building: "w63210904",
    by: "omartineau",
    at: [49.439624, 1.089553],
    plain,
    source: "https://www.data.gouv.fr/datasets/mns-lidar-hd",
    credit: "IGN, LiDAR HD",
    license: "CC-BY-4.0",
    notes:
      "Simple exterior by omartineau, built with site/scripts/art/rouen-theatre.mjs from OpenStreetMap and IGN LiDAR HD. The glazing, piers and colours are approximate. See SOURCES.md.",
  },
  console.log,
);
