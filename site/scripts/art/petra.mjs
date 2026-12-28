// Rebuild Petra's models with node site/scripts/art/petra.mjs USERNAME.
// See places/jo/petra/SOURCES.md for the measurements, photographs and estimates.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { noise } from "./crags.mjs";
import { glb, round, shape } from "./tools.mjs";

const folder = fileURLToPath(new URL("../../../places/jo/petra/", import.meta.url));
const by = process.argv[2], wanted = process.argv[3];
if (!by) throw new Error("Give your GitHub username.");
const read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8"));
const place = read("place.json"), ground = groundFrom(read("scene.json").hills);
const map = project(place.center), spot = ([lat, lon]) => map.exact({ lat, lon });
const { PI, sin, cos } = Math;
const ROSE = "stone #cd896d", SAND = "stone #d5a079", TRIM = "stone #e1af88";
const RED = "stone #b27158", DARK = "paint #422b25";

// Local +Z points out of the facade. Turn the whole carving, including its rock, together.
function column(s, x, z, foot, top, radius, material) {
  const rings = [[foot, 1.3], [foot + radius * 0.5, 1.3], [foot + radius, 1],
    [top - radius * 1.5, 0.86], [top - radius * 1.3, 1], [top - radius * 0.35, 1.42]];
  s.skin(material, rings.map(([y, scale]) => round(radius * scale, y, 14, x, z)));
  s.box(TRIM, x, z, radius * 3, radius * 3, top - radius * 0.35, top);
}

// Undercut the softer beds. Keep the vertical cracks aligned across adjacent layers.
const beds = [RED, "stone #ba765c", "stone #c98468", "stone #a76a56", "stone #c88d71", RED, "stone #cd926e", "stone #b9775b"];
function cliff(s, width, height, depth, span = width * 2) {
  const count = 68, half = width / 2;
  const profile = Array.from({ length: count + 1 }, (_, i) => {
    const x = (i / count - 0.5) * span, edge = Math.abs(x) - half;
    const taper = Math.max(0, 2 * Math.abs(x) / span - 0.69) / 0.31;
    const peak = (height + 2 + noise(x / 5, height) * 9 + noise(x, 2) * 3) * (1 - 0.75 * taper);
    const face = -1.6 - noise(x / 1.6, 3) * 3 + Math.max(0, Math.min(1, edge / 5)) * (5 + noise(x / 6, 2) * 9) - 9 * taper;
    return [x, peak, face];
  });
  const bands = [-1, 0, 0.14, 0.22, 0.24, 0.27, 0.38, 0.4, 0.51, 0.62, 0.68, 0.71, 0.73, 0.81, 0.87, 0.9, 0.97, 1];
  const lines = bands.map((t, j) => profile.map(([x, h, z]) => {
    const dip = (noise(x / 9, t * 2) - 0.5) * 4;
    const recess = j % beds.length === 3 ? 1.1 : 0;
    const erosion = noise(x / 2, j * 0.5) * 1.5 + noise(x / 5, t * 4) * 2;
    return [x, t < 0 ? -24 : h * t + dip, z - 2.5 - recess + erosion];
  }));
  for (const [rise, back] of [[0.8, 0.3], [0.6, 0.65], [-0.6, 1]]) {
    lines.push(profile.map(([x, h]) => [x, rise * h + 6 * noise(x / 6, back), -depth * back]));
  }
  for (let j = 1; j < lines.length; j++) {
    const a = lines[j - 1], b = lines[j];
    for (let i = 0; i < count; i++) s.quad(beds[j % beds.length], a[i], a[i + 1], b[i + 1], b[i]);
  }
  for (const i of [0, count]) {
    const edge = lines.map((line) => line[i]);
    if (i === 0) edge.reverse();
    for (let j = 2; j < edge.length; j++) s.tri(RED, edge[0], edge[j - 1], edge[j]);
  }
}

function gable(s, x, z, half, base, left, right) {
  const l = [x - half, left, z], r = [x + half, right, z];
  s.quad(SAND, [x - half, base, z], [x + half, base, z], r, l);
  s.bar(TRIM, l, r, 0.42);
  s.bar(RED, [l[0], left - 0.34, z], [r[0], right - 0.34, z], 0.25);
  s.bar(TRIM, [x - half, base, z], [x + half, base, z], 0.4);
}

// Projecting jambs, lintel and layered cornice around a shadowed recess.
function frame(s, x, z, width, sill, top, panel) {
  s.box(panel, x, z, width, 0.18, sill, top);
  for (const side of [-1, 1]) s.box(SAND, x + side * (width / 2 + 0.17), z + 0.18, 0.34, 0.62, sill, top);
  s.box(TRIM, x, z + 0.24, width + 0.92, 0.78, top, top + 0.38);
  s.box(RED, x, z + 0.22, width + 1, 0.86, top + 0.38, top + 0.52);
  s.box(TRIM, x, z + 0.3, width + 1.35, 1, top + 0.52, top + 0.83);
}

function carving(monastery) {
  const s = shape(), width = monastery ? 46.77 : 25, height = monastery ? 48.3 : 39.5;
  const stone = monastery ? SAND : ROSE, half = width / 2;
  const belt = monastery ? 18 : 17, drum = width * 0.123, crown = height - (monastery ? 8 : 7);
  cliff(s, width, height, width);
  s.box(stone, 0, -3, width, 6, -15, height - 3);
  // A level threshold over the falling rock. The wings of Ad-Deir project farther forward.
  const front = monastery ? 6 : 3;
  s.box(stone, 0, front / 2, width + 1, front + 1, -14, 0.5);
  for (let i = 0; i < (monastery ? 12 : 6); i++) s.box(SAND, 0, front + 0.7 + i * 0.48, width * 0.68, 0.51, -12, 0.5 - i * 0.32);
  const door = monastery ? 4 : 3.2;
  frame(s, 0, 0.1, door, 0.5, monastery ? 8.5 : 7, DARK);
  for (const sign of [-1, 1]) {
    s.box(stone, sign * (door / 2 + 0.35), 0.38, 0.7, 0.78, 0.5, 9);
    gable(s, sign * 1.9, 0.9, 1.9, 9, sign < 0 ? 9 : 10, sign < 0 ? 10 : 9);
    const axes = monastery ? [0.22, 0.38, 0.62, 0.78, 0.95] : [0.26, 0.62, 0.91];
    for (const k of axes) column(s, sign * half * k, front * 0.65, 0.5, belt - 1.5, monastery ? 1.1 : 0.76, stone);
    const niche = sign * half * 0.5;
    frame(s, niche, 0.1, width * 0.089, monastery ? 4 : 0.5, 10, monastery ? RED : DARK);
    if (monastery) {
      for (let i = -5; i < 5; i++) {
        const arch = (k) => [niche + 0.54 * k, 11.7 - 0.04 * k * k, 0.8];
        s.bar(TRIM, arch(i), arch(i + 1), 0.36);
      }
    }
    const wing = width * 0.21, x = sign * width * 0.31;
    s.box(stone, x, front * 0.32, wing, front * 0.65, belt, crown);
    frame(s, x, front * 0.65 + 0.1, wing * 0.42, belt + 2, crown - 3.5, RED);
    for (const side of [-1, 1]) column(s, x + side * wing * 0.39, front * 0.78, belt, crown - 1, width * 0.022, stone);
    s.box(TRIM, x, front / 2, wing * 1.2, front + 0.6, crown - 1, crown);
    gable(s, x, front + 0.3, wing * 0.6, crown, sign < 0 ? crown + 0.2 : height - 2, sign < 0 ? height - 2 : crown + 0.2);
    if (!monastery) gable(s, sign * 4, front + 0.68, 4, belt, sign < 0 ? belt : belt + 3, sign < 0 ? belt + 3 : belt);
  }
  s.box(stone, 0, front / 2, width, front, belt - 1.5, belt);
  for (const y of [belt - 1.45, belt]) s.box(TRIM, 0, front / 2, width + 0.8, front + 0.9, y, y + 0.35);
  // Repeated blocks under the projecting ledge cast separate shadows at walking distance.
  for (let x = -half + 0.5; x < half; x += 0.64) s.box(SAND, x, front + 0.16, 0.39, 0.4, belt - 0.43, belt);
  // The circular tholos, projecting cornice, conical cap and urn.
  const rings = [[belt, 0.87], [crown - 1, 0.87], [crown - 0.7, 1.12], [crown, 1.16],
    [crown + 0.4, 1.22], [height - 3.8, 0.23], [height - 3, 0.2], [height - 2, 0.37],
    [height - 1.3, 0.37], [height - 0.7, 0.18], [height, 0.1]];
  s.skin(stone, rings.map(([y, r]) => round(drum * r, y, 28, 0, front * 0.5)));
  for (const y of [crown - 0.75, crown + 0.33, height - 3.7]) {
    const radius = drum * (y > crown + 1 ? 0.33 : 1.24);
    s.skin(TRIM, [y, y + 0.22].map((h) => round(radius, h, 28, 0, front * 0.5)));
  }
  for (const angle of [-1.3, -0.59, 0.59, 1.3]) {
    column(s, sin(angle) * drum, front * 0.5 + cos(angle) * drum, belt, crown - 1, drum * 0.14, stone);
  }
  // Ground along Ad-Deir's facade rises 6.24 m above the model origin.
  if (monastery) {
    for (const points of s.sets.values()) {
      for (let i = 1; i < points.length; i += 3) points[i] += 6.5;
    }
  }
  return s.turn(180 - (monastery ? 238 : 69));
}

function tombs(origin) {
  const group = shape(), [east, north] = spot(origin);
  const tombs = [
    // OSM nodes 2437205310, 2437205299, 2437205269 and 2437205291.
    ["urn", origin, 285, 16.49, 26],
    ["silk", [30.328039, 35.449261], 285, 10.8, 19],
    ["corinthian", [30.328528, 35.449545], 295, 27.55, 28],
    ["palace", [30.329106, 35.449914], 301, 49, 46],
  ];
  for (const [name, at, bearing, width, height] of tombs) {
    const s = shape(), [e, n] = spot(at);
    const lintel = (y) => s.box(TRIM, 0, 0.5, width, 1.2, y, y + 0.48);
    const row = (count, span, bottom, top, r) => {
      for (let i = 0; i < count; i++) column(s, (i / (count - 1) - 0.5) * span, 0.4, bottom, top, r, SAND);
      lintel(top);
    };
    const door = (x, w, y, h) => s.box(DARK, x, 0.06, w, 0.24, y, y + h);
    // The four chambers share a continuous ridge behind their different rooflines.
    cliff(s, width + 7, Math.max(height + 1, 34), 24, 84);
    s.box(name === "palace" ? SAND : ROSE, 0, -2.5, width, 5, -20, height);
    s.box(RED, 0, 1, width + 1, 2.5, -22, 0);
    if (name === "urn") {
      // Colonnaded court over vaulted rooms.
      s.box(ROSE, 0, 6, 18, 12, -14, 0);
      for (const x of [-6, -2, 2, 6]) {
        doorArch(s, x, 12.05, -6.4, 1.42);
      }
      for (let i = 0; i < 5; i++) column(s, -8, 2 + 2.3 * i, 0, 4.6, 0.46, SAND);
      s.box(SAND, -8, 6, 1.3, 12, 4.6, 5.3);
      for (const x of [-7, -2.7, 2.7, 7]) column(s, x, 0.38, 0, 17, 0.62, ROSE);
      door(0, 3.1, 0, 6.5);
      for (const x of [-4.8, 0, 4.8]) door(x, 1.4, 11, 2.7);
      lintel(17);
      row(4, 13.8, 18, 20.8, 0.32);
      gable(s, -4, 0.85, 4, 21.4, 21.5, 24.1);
      gable(s, 4, 0.85, 4, 21.4, 24.1, 21.5);
      s.skin(SAND, [round(0.4, 24, 12, 0, 0.8), round(0.73, 25, 12, 0, 0.8), round(0.24, 26, 12, 0, 0.8)]);
    } else if (name === "silk") {
      for (const y of [1, 4, 8, 12, 13, 16]) s.bar(y % 2 ? RED : SAND, [-5.4, y, 0], [5.4, y + 1.1, 0], 0.14, 0.63);
      row(4, 9, 0, 15.5, 0.35);
      door(0, 2.1, 0, 4.2);
      door(0, 2.5, 8.4, 5.4);
    } else if (name === "corinthian") {
      row(8, 24, 0, 11, 0.51);
      row(8, 24, 11.5, 17, 0.34);
      row(6, 18, 17.5, 25, 0.52);
      for (const x of [-10.3, -3.43, 3.43, 10.3]) door(x, 2.25, 0, 5.6);
      s.skin(SAND, [round(2.1, 17.5), round(2.1, 25.6), round(0.3, 27.8)]);
    } else {
      for (const x of [-16.5, -5.5, 5.5, 16.5]) {
        door(x, 4, 0, 7);
        for (const side of [-1, 1]) {
          column(s, x + side * 3, 0.7, 0, 8.2, 0.5, SAND);
          gable(s, x + side * 1.9, 1, 1.9, 8.2, side < 0 ? 8.3 : 10, side < 0 ? 10 : 8.3);
        }
      }
      lintel(12.3);
      row(18, 45, 13, 24, 0.47);
      row(12, 43, 25, 32, 0.48);
      lintel(39);
    }
    s.turn(180 - bearing);
    // Fit the threshold to the highest ground along the doorway line, keeping each tomb level.
    const angle = bearing * PI / 180;
    const levels = [-0.5, 0, 0.5].map((k) => ground([e + 2 * width * k * cos(angle), n - 2 * width * k * sin(angle)]));
    const base = Math.max(...levels) - ground([east, north]) + 0.6;
    for (const [material, points] of s.sets) {
      if (!group.sets.has(material)) group.sets.set(material, []);
      const target = group.sets.get(material);
      for (let i = 0; i < points.length; i += 3) target.push(points[i] + (e - east) / 2, points[i + 1] + base, points[i + 2] + (north - n) / 2);
    }
  }
  return group;
}

function doorArch(s, x, z, y, r) {
  s.box(DARK, x, z, 2 * r, 0.16, y, y + 2 * r);
  const edge = (i, radius) => [x + radius * cos(i * PI / 16), y + 2 * r + radius * sin(i * PI / 16), z + 0.08];
  for (let i = 0; i < 16; i++) {
    s.tri(DARK, [x, y + 2 * r, z + 0.08], edge(i, r), edge(i + 1, r));
    s.quad(SAND, edge(i, r), edge(i, r + 0.36), edge(i + 1, r + 0.36), edge(i + 1, r));
  }
}

// The upper gallery cuts across earlier rock chambers. Wrap the cut around the
// rear seats, leaving the two ends open above the arched passages.
function theaterRock(s, point, radius, rim) {
  const layers = [-42, 0, 2, 6, 9, 10, 13, 17, 18, 22, 26, 29, -42];
  const edge = (i, j) => {
    const taper = Math.min(1, i / 14, (64 - i) / 14);
    const rise = layers[j] * (layers[j] < 0 ? 1 : taper);
    const back = j === layers.length - 1;
    const depth = back ? 24 : Math.max(0, layers[j] - 8) * 0.63;
    const rough = j > 3 ? noise(i / 2, j * 0.5) * 4 : 0;
    const y = rim + rise + (j > 5 && !back ? noise(i / 2, 2) * 6 : 0);
    return point(radius + depth + rough, i, y);
  };
  for (let i = 0; i < 64; i++) {
    for (let j = 1; j < layers.length; j++) {
      s.quad(beds[j % beds.length], edge(i + 1, j - 1), edge(i, j - 1), edge(i, j), edge(i + 1, j));
    }
    if ([20, 23, 27, 30, 33, 37, 42].includes(i)) {
      const cut = (k, y) => point(radius - 0.12, k, rim + y);
      const sill = i === 27 ? 0 : 2.3;
      s.quad(DARK, cut(i + 1.5, sill), cut(i, sill), cut(i, 4.3), cut(i + 1.5, 4.3));
    }
  }
  for (const end of [0, 64]) {
    const side = layers.map((_, j) => edge(end, j));
    if (end === 64) side.reverse();
    for (let j = 2; j < side.length; j++) s.tri(RED, side[0], side[j - 1], side[j]);
  }
}

function theater() {
  const s = shape(), floor = 9.5, inner = 12.3, outer = 41.5;
  const aisle = 1.2, tread = (outer - inner - 2 * aisle) / 45;
  const point = (r, i, y) => [r * cos(i * PI / 64), y, -r * sin(i * PI / 64)];
  // One flat orchestra with a continuous edge against the first riser.
  s.skin(ROSE, [round(inner, -12, 128), round(inner, floor, 128)]);
  for (let i = 0; i < 64; i++) {
    // Seven radial staircases and two concentric walkways divide the cavea.
    const stair = i % 8 === 0 && i > 0;
    let radius = inner, y = floor;
    for (let row = 0; row < 45; row++) {
      const next = radius + tread + (row === 14 || row === 29 ? aisle : 0);
      const top = y + 0.44;
      s.quad(stair ? SAND : RED, point(radius, i, y), point(radius, i, top), point(radius, i + 1, top), point(radius, i + 1, y));
      s.quad(stair ? TRIM : ROSE, point(radius, i, top), point(next, i, top), point(next, i + 1, top), point(radius, i + 1, top));
      if (i === 0 || i === 63) {
        const a = i === 0 ? radius : next, b = i === 0 ? next : radius, end = i === 0 ? 0 : 64;
        s.quad(RED, point(a, end, -12), point(b, end, -12), point(b, end, top), point(a, end, top));
      }
      radius = next;
      y = top;
    }
    s.quad(RED, point(outer, i, -12), point(outer, i + 1, -12), point(outer, i + 1, y), point(outer, i, y));
  }
  theaterRock(s, point, outer, floor + 45 * 0.44);
  // The stage foundation extends below the low side of the slope. Broken columns flank three entrances.
  s.box(ROSE, 0, 6.2, 52, 12.42, -14, floor - 0.04);
  s.box(SAND, 0, 15.7, 50, 7, -14, floor + 1.2);
  for (const x of [-21, -8, 8, 21]) s.box(ROSE, x, 17, 8, 3, floor + 1.2, floor + (x < 0 ? 3.5 : 3));
  for (const x of [-15, -5, 5, 15]) column(s, x, 13.4, floor + 1.2, floor + (x < 0 ? 6.4 : 5), 0.45, TRIM);
  for (const x of [-31, 31]) {
    s.box(ROSE, x, 2, 10, 4, -12, floor + 6);
    doorArch(s, x, 4.05, floor - 0.1, 1.65);
  }
  return s.turn(180 - 56);
}

function temple() {
  const s = shape(), podium = 5, wall = "ashlar #c59075", band = "ashlar #d7a78c";
  // The southwest corner is 4.2 m uphill. Raise the 3 m podium by 2 m and start all walls on it.
  s.box(wall, 0, 0, 27.9, 27.62, -8, podium);
  s.box(band, 0, 0, 28.3, 28, podium - 0.45, podium);
  for (let i = 0; i < 27; i++) {
    const z = 14.2 + i * 0.35 + (i >= 8 ? 1.5 : 0);
    s.box(band, 0, z, 22, i === 8 ? 3.4 : 0.4, -10, podium - (i + 1) * 0.28);
  }
  for (const side of [-1, 1]) {
    const x = side * 12.5;
    for (const [z, depth, h] of [[-8, 10, 18], [-1, 4, 15], [4, 6, 19], [9, 4, 13], [12, 2, 10]]) {
      s.box(wall, x, z, 2, depth, podium, podium + h);
    }
    s.box(band, x, 0, 2.5, 26.2, podium + 4, podium + 4.6);
    s.box(wall, 7 * side, 5, 9, 2.4, podium, podium + 12);
    s.box(wall, 5 * side, -8, 1.6, 8, podium, podium + 10);
  }
  s.box(wall, 0, -12, 23, 2, podium, podium + 14);
  for (const x of [-9, 0, 9]) s.box(wall, x, -12, 5, 2, podium + 14, podium + 17);
  // Stagger surviving courses along the broken parapet and return the
  // horizontal string course around the back of the sanctuary.
  s.box(band, 0, -12, 25, 2.6, podium + 4, podium + 4.6);
  for (let i = -11; i <= 11; i++) {
    const top = podium + (Math.abs(i) <= 2 || Math.abs(i) >= 7 ? 17 : 14);
    const courses = Math.floor(noise(i, 4) * 4);
    for (let j = 0; j < courses; j++) {
      s.box(wall, i, -12, 0.97, 1.9 - 0.23 * j, top + j * 0.42, top + (j + 1) * 0.42);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = side * (7 + 3 * noise(i, side)), z = -2 + 6 * noise(i, 3);
      s.box(i % 2 ? wall : band, x, z, 1.15, 0.86, podium, podium + 0.25 + noise(i, 2));
    }
  }
  for (const x of [-9, -3, 3, 9]) s.skin(band, [round(1.15, podium, 16, x, 11), round(1.15, podium + 0.6, 16, x, 11)]);
  return s.turn(180 - 17);
}

// Local +Z runs down to the Colonnaded Street, 6.2 degrees east of north.
// The two OSM outlines meet at z = -32. The upper terrace clears the high
// southeast corner and stands 25 m above the street at the central stair.
function greatTemple(origin) {
  const s = shape(), wall = "ashlar #bb8265", paving = "stone #e1c6a2";
  const court = 6, upper = 21;
  function stairs(x, front, depth, width, foot, top, count) {
    for (let i = 0; i < count; i++) {
      const z = front - (i + 0.5) * depth / count;
      s.box(SAND, x, z, width, depth / count + 0.02, -9, foot + (top - foot) * (i + 1) / count);
    }
  }
  s.box(wall, 0, -6, 56, 52, -9, court - 0.32);
  s.box(paving, 0, -6, 56, 52, court - 0.32, court);
  stairs(0, 32, 12, 11, -4, court, 36);
  for (const side of [-1, 1]) {
    const x = 16.5 * side;
    s.box(wall, x, 26, 22, 12, -9, 0.5);
    for (const z of [20.6, 26, 31.4]) s.box(wall, x, z, 22, 1.1, 0.5, 2.3);
    s.box(wall, 27 * side, 26, 1.2, 12, 0.5, 2.7);
    // Low bases on the west. The surviving eastern shafts vary in height.
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 12; i++) {
        const axis = side * (17 + 4 * row), z = 17 - i * 3.9;
        const rise = side < 0 ? 0.8 + 6.8 * noise(i, row + 6) : 0.35;
        s.skin(ROSE, [round(0.82, court, 10, axis, z), round(0.82, court + 0.24, 10, axis, z),
          round(0.62, court + 0.3, 10, axis, z), round(0.57, court + rise, 10, axis, z)]);
      }
    }
  }
  s.box(wall, 0, -37, 56, 10, -6, 13);
  stairs(2, -26, 6, 12, court, 13, 23);
  stairs(2, -37, 5, 10, 13, upper, 25);
  s.box(wall, 0, -66.5, 56, 49, -4, upper);
  // The surviving walls flank the small auditorium in the upper precinct.
  for (const x of [-10, -6, 12, 16]) s.box(wall, x, -61, 1.3, Math.abs(x - 3) > 10 ? 31 : 23, upper, upper + 2.8);
  for (const [z, span] of [[-77, 20], [-82, 20], [-48, 10]]) s.box(wall, 3, z, span, 1.1, upper, upper + 2);
  for (const x of [-9, -1, 7, 15]) column(s, x, -44, upper, upper + 5, 0.88, SAND);
  const at = (r, i, y) => [3 + r * cos(i * PI / 24), y, -56 - r * sin(i * PI / 24)];
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < 8; j++) {
      const r = 3 + j * 0.65, level = upper + j * 0.37;
      if (j === 7) s.quad(wall, at(8.2, i, upper), at(8.2, i + 1, upper), at(8.2, i + 1, level + 0.37), at(8.2, i, level + 0.37));
      if (i === 0 || i === 23) {
        const end = i === 0 ? 0 : 24, a = i === 0 ? r : r + 0.65, b = i === 0 ? r + 0.65 : r;
        s.quad(wall, at(a, end, upper), at(b, end, upper), at(b, end, level + 0.37), at(a, end, level + 0.37));
      }
      s.quad(RED, at(r, i, level), at(r, i, level + 0.37), at(r, i + 1, level + 0.37), at(r, i + 1, level));
      s.quad(SAND, at(r, i, level + 0.37), at(r + 0.65, i, level + 0.37), at(r + 0.65, i + 1, level + 0.37), at(r, i + 1, level + 0.37));
    }
  }
  // Anchor at street level. standing() sinks corners at or below 0.3 m,
  // which would bury the first flight if measured from the court center.
  const [east, north] = spot([30.328813, 35.442349]), [e, n] = spot(origin);
  const lift = ground([east, north]) - ground([e, n]);
  s.turn(180 - 6.2);
  for (const vertices of s.sets.values()) {
    for (let i = 0; i < vertices.length; i += 3) {
      vertices[i] += (east - e) / 2;
      vertices[i + 1] += lift;
      vertices[i + 2] += (n - north) / 2;
    }
  }
  return s;
}

// Selected OSM track vertices in meters east and north of the Treasury.
const siq = [
  [42, 19], [69, 28], [90, 35], [103, 44], [117, 60], [131, 73], [156, 87], [175, 93],
  [206, 97], [227, 95], [246, 90], [261, 82], [285, 60], [313, 17], [324, 1], [333, -1],
  [342, 2], [372, 14], [388, 23], [397, 33], [402, 51], [403, 73], [410, 88], [427, 93],
  [454, 95], [485, 110], [518, 121], [546, 125], [567, 122], [589, 113], [618, 93],
  [637, 76], [666, 38], [697, -2], [705, -21], [702, -52], [703, -71], [710, -87],
  [729, -112], [745, -119], [759, -114], [775, -96], [788, -80],
];
const outerSiq = [[5, 41], [-24, 58], [-50, 69], [-100, 95], [-141, 117], [-191, 151],
  [-206, 165], [-215, 185], [-224, 201], [-236, 207], [-267, 216]];

function canyon(origin, path, width) {
  const s = shape(), center = spot(origin), [east, north] = spot([30.322076, 35.451525]);
  const floor = ground(center), points = [];
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i - 1], dx = path[i][0] - x, dy = path[i][1] - y;
    const count = Math.ceil(Math.hypot(dx, dy) / 6);
    for (let j = 0; j < count; j++) points.push([x + dx * j / count, y + dy * j / count]);
  }
  points.push(path.at(-1));
  for (const sign of [-1, 1]) {
    // Run both walls with the exposed face toward the path.
    const line = sign === 1 ? points : points.toReversed();
    let previous;
    for (const [i, [x, y]] of line.entries()) {
      const first = line[i - 1] ?? line[i], last = line[i + 1] ?? line[i];
      const angle = Math.atan2(last[1] - first[1], last[0] - first[0]);
      const taper = Math.min(1, (1 + Math.min(i, line.length - 1 - i)) / 5);
      const high = taper * (31 + noise(x / 31, y / 38, sign) * 27 + noise(i, sign) * 7);
      const base = ground([east + x * 2, north + y * 2]) - floor;
      const point = (d, h) => [x + (east - center[0]) / 2 - sin(angle) * d, base + h, (center[1] - north) / 2 - y - cos(angle) * d];
      const gap = width + noise(x / 16, y / 14) * 3 + Math.max(0, 1 - x / 110) * (path === siq ? 13 : 0);
      // The ground can drop away from the path. Bury both edges under the
      // lower side and close the bottom so the distant mesh has a foundation.
      const groundAt = (d) => ground([east + 2 * (x - sin(angle) * d), north + 2 * (y + cos(angle) * d)]);
      const inner = gap - 0.5, outer = gap + 40;
      const bottom = Math.min(-22, Math.min(groundAt(inner), groundAt(outer)) - floor - base - 8);
      // Extend the footing past the end caps so simplification cannot leave
      // a lip of rock overhanging the ground at either mouth.
      const along = i === 0 ? -2 : i === line.length - 1 ? 2 : 0;
      const footing = (d) => {
        const [x, y, z] = point(d, bottom);
        return [x + cos(angle) * along, y, z - sin(angle) * along];
      };
      const side = [footing(inner)];
      for (const fraction of [0, 0.12, 0.2, 0.23, 0.35, 0.49, 0.53, 0.69, 0.82, 0.91, 1]) {
        const erosion = noise(i / 3, fraction * 7, sign) * 3 + 3 * fraction ** 3;
        side.push(point(gap + erosion, high * fraction));
      }
      side.push(point(gap + 13, high * 0.93), point(gap + 28, high * 0.45), footing(outer));
      if (previous) {
        s.quad(RED, previous.at(-1), side.at(-1), side[0], previous[0]);
        for (let j = 1; j < side.length; j++) {
          s.quad(beds[j % beds.length], previous[j - 1], side[j - 1], side[j], previous[j]);
        }
      }
      if (!previous || i === line.length - 1) {
        const end = previous ? side.toReversed() : side;
        for (let j = 2; j < end.length; j++) s.tri(RED, end[0], end[j - 1], end[j]);
      }
      previous = side;
    }
  }
  return s;
}

function facades() {
  const s = shape();
  cliff(s, 79, 23, 25, 104);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 10.6, foot = 4 + noise(i, 4) * 3, top = foot + 9 + 6 * noise(i, 3);
    s.box(ROSE, x, -3, 10.3, 7, -16, top);
    frame(s, x, 0.65, 2.2, foot, foot + 4, DARK);
    s.box(TRIM, x, 0.4, 10.5, 1.5, top - 0.7, top);
    for (let j = -3; j <= 3; j++) s.box(ROSE, x + j * 1.5, 0, 0.84, 1.2, top, top + 0.9);
  }
  return s.turn(180 - 32);
}

function colonnade(origin) {
  const s = shape(), [e, n] = spot(origin), base = ground([e, n]);
  const angle = -7.7 * PI / 180;
  // Each plinth follows the street's gradient independently.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 48; i++) {
      const x = i * 5 - 117, z = side * 4.8;
      const foot = ground([e + 2 * (x * cos(angle) + z * sin(angle)), n + 2 * (x * sin(angle) - z * cos(angle))]) - base;
      const rise = noise(i, side);
      if (rise < 0.25) continue;
      s.box("ashlar #cd9571", x, z, 1.7, 1.7, foot - 1.6, foot + 0.42);
      const drums = rise > 0.86 ? 8 : Math.floor(4 * rise);
      for (let j = 0; j < drums; j++) {
        const low = foot + 0.42 + j * 0.78;
        s.skin(j % 2 ? SAND : ROSE, [round(0.55, low, 10, x, z), round(0.54, low + 0.78, 10, x, z)]);
      }
    }
  }
  return s.turn(-7.7);
}

function gate() {
  const s = shape(), wall = "ashlar #c79277";
  for (const x of [-7.2, -3.2, 3.2, 7.2]) {
    s.box(wall, x, 0, 2.6, 5.4, -6, 1);
    s.box(TRIM, x, 0, 2.8, 5.6, 1, 1.35);
    s.box(wall, x, 0, 2.2, 4.8, 1.35, Math.abs(x) > 5 ? 4 : 6.2);
    for (const side of [-1, 1]) column(s, x, side * 2.25, 1.35, 4, 0.36, SAND);
  }
  return s.turn(102);
}

const models = [
  ["treasury", "w488848937", [30.322076, 35.451525], () => carving(false),
    "The Treasury's 25 m wide, 39.5 m high facade extends past the small mapped chamber. The outcrop, portico, carving depth, urn and approach steps are approximations."],
  ["monastery", "w41032088", [30.338207, 35.430978], () => carving(true),
    "The 46.77 by 48.3 m facade faces southwest. The rock apron and carving are raised 6.5 m above center ground so the uphill columns clear the slope. The split pediment, urn, niches, columns and cliffs are simplified."],
  ["royal-tombs", "w115515462", [30.327551, 35.449262], tombs,
    "The Urn, Silk, Corinthian and Palace tombs use separate mapped positions and level thresholds above the slope. The court, vaults, erosion, color bands and carving depths are estimates."],
  ["petra-theater", "w41022807", [30.32482, 35.447018], theater,
    "The mapped semicircle has 45 rows, two walkways and seven stairways. The level orchestra is raised 9.5 m above the center of the sloping terrain grid to clear the uphill edge. Row rise, stage fragments and arches are estimates."],
  ["qasr-al-bint", "w115512688", [30.329483, 35.440129], temple,
    "The podium top is 5 m above the map center ground instead of the real 3 m so the uphill corner clears the slope. The walls start there. Their broken profiles, stair treads, interior partitions and column bases are estimated."],
  ["great-temple", "w115512705", [30.329099, 35.442385], greatTemple,
    "The upper terrace is 25 m above the Colonnaded Street. The two precincts and auditorium follow OSM ways 115512705, 115512708 and 206387879. Surviving shafts, courses, seat rows and intermediate stair heights are estimated.", "Great Temple"],
  ["siq", "w659361292", [30.322104, 35.455845], (at) => canyon(at, siq, 5),
    "The sandstone walls follow the mapped main track. Widths are exaggerated near the Treasury to keep the camera clear. Heights and erosion are estimated.", "The Siq"],
  ["outer-siq", "w1066887985", [30.323109, 35.450357], (at) => canyon(at, outerSiq, 12),
    "The Outer Siq follows the mapped track north of the Treasury. The wall heights, widening and ledges are estimated.", "Outer Siq"],
  ["street-facades", "w115515973", [30.324052, 35.447587], facades,
    "Grouped silhouettes along the mapped necropolis. The number, height, thresholds, stepped crowns and relief are approximations.", "Street of Facades"],
  ["colonnaded-street", "w115512703", [30.329119, 35.443276], colonnade,
    "The avenue follows the mapped axis and gradient. Column spacing, surviving drums, bases and gaps are estimates.", "Colonnaded Street"],
  ["temenos-gate", "w856899726", [30.329284, 35.442001], gate,
    "The four piers span 17 m. Surviving heights, attached columns and base profiles are estimates.", "Temenos Gate"],
];
for (const [id, building, at, draw, notes, title] of models) {
  if (wanted && !process.argv.slice(3).includes(id)) continue;
  const name = title ?? place.landmarks.find((l) => l.id === building).name;
  const out = mkdtempSync(join(tmpdir(), "petra-")), file = join(out, "model.glb");
  try {
    writeFileSync(file, glb(draw(at)));
    await addLandmark(folder, file, {
      id, name, building, by, at, notes,
      terrainFit: ["siq", "outer-siq", "colonnaded-street"].includes(id),
      open: ["siq", "outer-siq", "colonnaded-street", "temenos-gate"].includes(id),
      hollow: Boolean(title),
      source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/petra.mjs",
      license: "ODbL-1.0", credit: "OpenCities, Petra landmarks drawn in code",
    }, console.log);
  } finally {
    rmSync(out, { recursive: true });
  }
}
