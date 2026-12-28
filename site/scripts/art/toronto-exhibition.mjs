// Original Exhibition Place geometry. Run with the output directory for the
// two GLBs and the Automotive Building sections.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { volume } from "./toronto-cibc-square.mjs";
import { glb, rect, round, shape } from "./tools.mjs";

const out = process.argv[2] ?? ".cache/toronto-landmarks/exhibition";
mkdirSync(out, { recursive: true });

const GATES = [43.6347719, -79.4095084];
const AUTOMOTIVE = [43.633763, -79.410537];
const HORTICULTURE = [43.632354, -79.423602];

function frame(east, south) {
  const length = Math.hypot(east, south);
  const e = east / length, s = south / length;
  return ([x, z]) => [x * e - z * s, x * s + z * e];
}

function orient(mesh, toMap) {
  for (const positions of mesh.sets.values()) for (let i = 0; i < positions.length; i += 3) {
    [positions[i], positions[i + 2]] = toMap([positions[i], positions[i + 2]]);
  }
  return mesh;
}

function rectangle(x0, x1, z0, z1) {
  return [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
}

// OSM way 22952678 gives the alignment and its two curving end walls.
// TPL describes the central arch and its two nine-column colonnades.
// Ontario surface and ground samples put the stone attic near 19 m.
// This schematic model leaves the rooftop sculptures and flags out.
function gates() {
  const mesh = shape(), stone = "concrete #d5cdbc", trim = "concrete #c1b8a9", recess = "concrete #b8b1a4";
  const front = 4.6, back = -3.6, radius = 3.75, spring = 8.2, top = 16.2;
  for (const side of [-1, 1]) {
    mesh.box(stone, side * 6, 0.5, 4.5, front - back, 0, spring);
    mesh.box(trim, side * 6, 0.5, 4.8, front - back + 0.3, 0.08, 0.58);
    for (const z of [-3.95, 4.95]) {
      mesh.box(stone, side * 6.25, z, 1.6, 1.6, 0, 1.25);
      mesh.skin(stone, [round(0.64, 1.25, 8, side * 6.25, z), round(0.55, 12.65, 8, side * 6.25, z)]);
      mesh.box(trim, side * 6.25, z, 1.42, 1.42, 12.65, 13.08);
    }
    mesh.box(stone, side * 6, 0.5, 4.5, front - back, spring, top);
    mesh.box(stone, side * 22.5, 0.7, 26.3, 1.65, 8.25, 9.55);
    for (let i = 0; i < 9; i++) {
      const x = side * (11.7 + i * 2.72);
      mesh.box(trim, x, 0.7, 1.45, 1.55, 0.05, 0.5);
      mesh.skin(stone, [round(0.55, 0.5, 8, x, 0.7), round(0.46, 8.25, 8, x, 0.7)]);
    }
    mesh.box(stone, side * 36.75, 0.7, 3.05, 3.65, 0, 9);
    mesh.box(trim, side * 36.75, 0.7, 3.25, 3.85, 9, 9.65);
    const end = [[37.9, 0.65], [40.45, 1.1], [42.85, 2.2], [45.4, 4.6]];
    for (let i = 1; i < end.length; i++) {
      const [x0, z0] = end[i - 1], [x1, z1] = end[i];
      const dx = x1 - x0, dz = z1 - z0, k = 1 / Math.hypot(dx, dz);
      const a = -dz * k, b = dx * k;
      volume(mesh, [[side * (x0 + a), z0 + b], [side * (x1 + a), z1 + b], [side * (x1 - a), z1 - b], [side * (x0 - a), z0 - b]], 0, 3.5, stone, trim);
    }
  }
  const arch = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * i / 12;
    return [radius * Math.cos(a), spring + radius * Math.sin(a)];
  });
  for (let i = 1; i < arch.length; i++) {
    const [x, y] = arch[i - 1], [nx, ny] = arch[i];
    mesh.quad(stone, [nx, ny, front], [x, y, front], [x, top, front], [nx, top, front]);
    mesh.quad(stone, [x, y, back], [nx, ny, back], [nx, top, back], [x, top, back]);
    mesh.quad(recess, [x, y, front], [nx, ny, front], [nx, ny, back], [x, y, back]);
  }
  mesh.box(trim, 0, 0.5, 17.1, 8.9, 15.95, 16.7);
  mesh.box(stone, 0, 0.5, 15.2, 7.6, 16.7, 18.4);
  mesh.box(trim, 0, 0.5, 15.65, 8.15, 18.4, 19.35);
  mesh.box(stone, 0, 0.4, 4.15, 3.3, 19.35, 20.05);
  return orient(mesh, frame(-0.335, -0.942));
}

// Simplified sections keep the Automotive Building's chamfered hall, paired
// entrances and large roof volumes. Dimensions are grounded in OSM w28938494
// and Ontario LiDAR, and the City designates both principal façades.
function automotive() {
  const map = frame(0.942, -0.335);
  const lonMeters = 111320 * Math.cos(AUTOMOTIVE[0] * Math.PI / 180);
  const toGeo = (p) => {
    const [e, s] = map(p);
    return [+(AUTOMOTIVE[0] - s / 111320).toFixed(7), +(AUTOMOTIVE[1] + e / lonMeters).toFixed(7)];
  };
  const stone = "#c7b895", light = "#d4c5a6", roof = "#7f847d";
  const sections = [];
  function add(ring, base, top, wall, windows = "none") {
    sections.push({ outline: ring.map(toGeo), base, top, wall, roofColor: roof, windows });
  }
  add([[-65, 38], [-58, 46], [64, 44], [72, 37], [71, -38], [63, -45], [-58, -43], [-65, -35]], 0, 10.7, stone, "separate");
  add(rectangle(-8.1, 16.2, 41.7, 50.2), 0, 13.6, light);
  add(rectangle(-4.2, 13.7, 45.8, 51), 0, 12.3, stone);
  add(rectangle(-8.5, 15.4, -48.4, -41.8), 0, 13.9, light);
  add(rectangle(-51, 58, -26, 27), 10.7, 13.9, stone);
  for (const x of [-1.8, 4.5, 10.8]) {
    add(rectangle(x - 1.85, x + 1.85, 50.97, 51.16), 0.5, 9.75, "#657b77", "glass");
    add(rectangle(x - 1.85, x + 1.85, -48.58, -48.39), 0.55, 9.8, "#657b77", "glass");
  }
  return {
    id: "w28938494",
    name: "Automotive Building",
    by: "gdilla",
    shapeSources: [
      "https://www.openstreetmap.org/way/28938494",
      "https://www.toronto.ca/legdocs/bylaws/2009/law0392.pdf#page=2",
      "https://geohub.lio.gov.on.ca/maps/mnrf%3A%3Aontario-digital-surface-model-lidar-derived/about",
    ],
    notes: "Simplified limestone pavilion, entry glazing and roof volumes based on the heritage designation and Ontario LiDAR. Heights are rounded estimates.",
    sections,
  };
}

// Parks Canada records the E-shaped 1907 pavilion and its glass dome.
// Original profiles follow the OSM outline and Ontario DSM-minus-DTM samples,
// including a 26 m central finial, around 20–21 m for the dome shell and
// around 7–9 m on the original wings. The west courtyard infill sits lower.
function horticulture() {
  const mesh = shape();
  const brick = "brick #9e5240", stone = "ashlar #ded3b9", grey = "stone #b9ad93";
  const roof = "metal #818a76", trim = "metal #a5ac9c", glass = "glass #899990";
  const darkGlass = "glass #465e5d", domeGlass = "glass #b7c5b9", sill = "concrete #bdb29b";

  const outline = [
    [-41.8, 0.9], [-37.5, 0.8], [-37.7, 2], [-7.2, 2.2], [-7.2, 5.6],
    [10.8, 5.5], [10.8, 1.9], [41.2, 1.8], [41.2, -0.3], [45.5, -0.3],
    [45.4, -15.3], [40.9, -15.3], [40.8, -47], [35.9, -47], [35.8, -50],
    [26.4, -49.8], [26.4, -47], [21.4, -47], [21.9, -33.5], [10.6, -33.2],
    [10.7, -46.4], [9, -46.4], [9, -50.5], [-6.8, -50.3], [-6.8, -46.4],
    [-8.2, -46.4], [-8.2, -45.3], [-19.1, -45.3], [-19.1, -46.3],
    [-23.8, -46.3], [-24, -49.2], [-33.1, -49.1], [-33.1, -46.2],
    [-38.4, -46.2], [-37.9, -14.1], [-42, -14.1],
  ];
  volume(mesh, outline, 0.65, 6.95, brick, roof);
  volume(mesh, outline, 0, 0.65, sill, sill);
  volume(mesh, outline, 6.95, 7.33, grey, roof);

  function hip(x, z, width, depth, y, rise, insetX, insetZ) {
    mesh.skin(roof, [rect(x, z, width, depth, y), rect(x, z, width - 2 * insetX, depth - 2 * insetZ, y + rise)]);
  }
  hip(-23.9, -5.9, 30.9, 15.1, 7.28, 1.6, 5.4, 5.6);
  hip(26.6, -5.9, 30.7, 14.7, 7.28, 1.6, 5.4, 5.6);
  for (const [x, depth] of [[-30.6, 32], [1.15, 32.5], [31.1, 33]]) hip(x, -31.8, 17.9, depth, 7.28, 1.62, 5.5, 6.8);
  mesh.box(roof, -14.05, -28.8, 10.7, 31.5, 7.25, 7.85);

  // The upper edges of the two colonnaded wings meet the roof cornice.
  function bay(x, z, side) {
    mesh.box(grey, x, z + side * 0.14, 3.03, 0.32, 1.35, 1.65);
    const spring = 4.65, radius = 1.2;
    const edge = [[x - radius, 1.55, z], [x + radius, 1.55, z]];
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * i / 8;
      edge.push([x + radius * Math.cos(a), spring + radius * Math.sin(a), z]);
    }
    const middle = [x, 3.9, z];
    for (let i = 0; i < edge.length; i++) {
      const a = edge[i], b = edge[(i + 1) % edge.length];
      mesh.tri(glass, middle, ...(side > 0 ? [a, b] : [b, a]));
    }
    for (const dx of [-0.6, 0, 0.6]) mesh.box(trim, x + dx, z + side * 0.03, 0.069, 0.105, 1.62, 5.56 - 0.24 * Math.abs(dx));
    for (const y of [2.4, 3.4, 4.45]) mesh.box(trim, x, z + side * 0.03, 2.33, 0.105, y, y + 0.075);
    const moulding = Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI * i / 8;
      return [x + 1.32 * Math.cos(a), spring + 1.32 * Math.sin(a), z + side * 0.06];
    });
    for (let i = 1; i < moulding.length; i++) mesh.bar(stone, moulding[i - 1], moulding[i], 0.13, 0.16);
  }
  for (let i = 0; i < 6; i++) {
    bay(-35.05 + i * 4.6, 2.26, 1);
    bay(13.8 + i * 4.6, 1.99, 1);
  }

  for (const [x, z] of [[-38.4, -7.6], [41.65, -7.7]]) {
    const ring = (r, y) => round(r, y, 16, x, z);
    mesh.skin(stone, [ring(3.33, 7.25), ring(3.33, 8.28), ring(3.05, 8.63)], { cap: false });
    mesh.skin(roof, [ring(3.05, 8.63), ring(2.7, 9.45), ring(1.9, 10.02), ring(0.24, 10.52)]);
  }

  const center = [1.78, -8.05];
  const ring = (r, y) => round(r, y, 48, ...center);
  mesh.skin(brick, [ring(9.15, 0.05), ring(9.15, 11.4)], { cap: false });
  mesh.skin(stone, [ring(9.48, 10.94), ring(9.48, 11.53), ring(9.12, 11.83)], { cap: false });
  mesh.skin(glass, [ring(8.97, 11.76), ring(8.97, 14.13)], { cap: false });
  mesh.skin(stone, [ring(9.22, 14.02), ring(9.22, 14.3)], { cap: false });
  const profile = [[8.98, 14.23], [8.44, 15.95], [7.48, 17.48], [6.16, 18.8], [4.52, 19.88], [2.85, 20.5], [1.24, 20.92]];
  const dome = profile.map(([r, y]) => ring(r, y));
  mesh.skin(domeGlass, dome, { cap: false });
  for (let i = 0; i < 48; i += 2) {
    for (let j = 1; j < dome.length; j++) mesh.bar(trim, dome[j - 1][i], dome[j][i], 0.085);
    const a = ring(9, 11.68)[i], b = ring(9, 14.16)[i];
    mesh.bar(stone, a, b, 0.19);
  }
  mesh.skin(trim, [ring(1.33, 20.82), ring(1.33, 21.27), ring(0.88, 21.43)], { cap: false });
  mesh.skin(glass, [ring(0.83, 21.38), ring(0.83, 22.68)], { cap: false });
  mesh.skin(stone, [ring(0.96, 22.58), ring(0.72, 23.02), ring(0.32, 23.45)]);
  mesh.skin(roof, [ring(0.17, 23.35), ring(0.065, 26.1)]);

  mesh.box(brick, 1.78, 4.05, 17.1, 3.15, 0, 7.15);
  mesh.box(grey, 1.78, 5.72, 17.65, 0.55, 6.55, 7.12);
  for (const x of [-4.05, 1.78, 7.61]) mesh.box(darkGlass, x, 5.7, 3.45, 0.3, 0.62, 4.62);
  for (const x of [-5.9, -0.8, 4.35, 9.45]) {
    mesh.box(stone, x, 6.26, 0.93, 0.93, 0.1, 0.64);
    mesh.skin(stone, [round(0.41, 0.6, 12, x, 6.26), round(0.33, 6.23, 12, x, 6.26)]);
    mesh.box(stone, x, 6.26, 0.92, 0.92, 6.19, 6.55);
  }
  for (let i = 0; i < 4; i++) mesh.box(sill, 1.78, 7.08 - i * 0.18, 18.05, 2.25 - i * 0.35, 0, 0.14 * (i + 1));

  return orient(mesh, frame(0.941, -0.338));
}

writeFileSync(join(out, "princes-gates.glb"), glb(gates()));
writeFileSync(join(out, "horticulture-building.glb"), glb(horticulture()));
writeFileSync(join(out, "w28938494.json"), `${JSON.stringify(automotive(), null, 2)}\n`);
console.log(`Princes’ Gates at ${GATES.join(", ")}. Horticulture Building at ${HORTICULTURE.join(", ")}.`);
