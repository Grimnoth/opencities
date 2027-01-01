// Campo de Marte. See places/br/sao-paulo/SOURCES.md and LESSONS.md.
// Draw in meters east and south, then pack for the viewer in centimeters.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { axis, corners, path, paving } from "../../../packages/opencities/src/builder/pavement.mjs";
import { boxOf, inside, insideOf, middle, METERS, simplify } from "../../../packages/opencities/src/builder/geo.mjs";

const folder = new URL("../../../places/br/sao-paulo/", import.meta.url);
const sceneFile = new URL("scene.json", folder);
const scene = JSON.parse(readFileSync(sceneFile));
const placeFile = new URL("place.json", folder), place = readFileSync(placeFile, "utf8");
const { center, counts } = JSON.parse(place);
const { half, across, steps, low } = scene.hills, cell = 2 * half / (across - 1);
const [ways] = readExtract(process.argv[2], [['way["aeroway"]']], [-23.53, -46.67, -23.48, -46.61]);
const eastScale = METERS * Math.cos(center[0] * Math.PI / 180);
const here = ({ lat, lon }) => [(lon - center[1]) * eastScale, (center[0] - lat) * METERS];
const [u, v] = here({ lat: -23.509, lon: -46.637 });
const way = (id) => ways.find((w) => w.id === id).geometry.map(here);
const field = way(1421149166), strip = way(1420794198);

// Use the midpoints of the two short sides of the runway polygon for the
// axis. Center the published 1,600 m on it. The mapped centerline is shorter.
const end = (which) => middle(strip.slice(1).sort((a, b) => which * (a[0] - b[0])).slice(0, 2));
const mapped = axis(end(1), end(-1)), start = (mapped.length - 1600) / 2;
const runway = axis(mapped.at(start), mapped.at(start + 1600));
const sides = [-1, 1], white = 0xe2e3de, yellow = 0xe4be51;
const aprons = [], taxis = [], stands = [], pads = [];
for (const w of ways.sort((a, b) => a.id - b.id)) {
  const { aeroway, ref } = w.tags;
  if (!["apron", "taxiway", "parking_position", "helipad"].includes(aeroway) || !w.geometry?.every(Boolean)) continue;
  const ring = w.geometry.map(here), c = middle(ring);
  if (!inside(c, field) && !ring.some((q) => inside(q, field))) continue;
  if (aeroway === "apron") aprons.push(simplify(ring, 0.3).slice(0, -1));
  // Way 1420794197 outlines a traffic island.
  if (aeroway === "taxiway" && w.id !== 1420794197) {
    const width = ref ? 12 : c[1] < v + 175 ? 10 : 5;
    taxis.push([simplify(ring, 0.3), width]);
  }
  if (aeroway === "parking_position") stands.push(simplify(ring, 0.2));
  if (aeroway === "helipad") {
    const edge = ring.slice(0, -1), [x, z] = middle(edge);
    const r = edge.reduce((s, [a, b]) => s + Math.hypot(a - x, b - z), 0) / edge.length;
    pads.push({ edge, x, z, radius: edge.length === 4 ? r / Math.SQRT2 : r });
  }
}
if (!taxis.length || !aprons.length || !pads.length) throw new Error("Check the extract at Campo de Marte.");

// Four gaps between the hangars, estimated from INPE and parking positions.
for (const points of [
  [[271,288],[384,290],[386,407],[298,409]], [[-320,470],[-219,460],[-214,553],[-313,558]],
  [[-211,495],[310,404],[307,475],[-197,565]], [[-176,426],[181,362],[192,434],[-167,497]],
]) aprons.push(points.map(([x, z]) => [x + u, z + v]));

// Give the pavement the estimated runway slope, blending into nearby ground.
if (process.argv.includes("--grade")) {
  if (scene.airfield) throw new Error("Only grade the field once on a fresh scene.");
  const masks = [...aprons, ...pads.map((q) => q.edge), corners(runway, 0, 1600, -24.5, 24.5)];
  for (const [line, width] of taxis) path(line, width + 1, (r) => masks.push(r));
  // Clear only estimated trees on the pavement. Mapped trees come first.
  const treesFile = new URL("trees.bin", folder), trees = readFileSync(treesFile), keep = [];
  const [w, n, e, s] = boxOf(masks.flat()), paved = masks.map((p) => insideOf(p));
  for (let i = 0; i < trees.length; i += 6) {
    const x = trees.readInt16LE(i) / 2, z = -trees.readInt16LE(i + 2) / 2;
    if (i / 6 >= counts.mappedTrees && x >= w && x <= e && z >= n && z <= s && paved.some((f) => f([x, z]))) continue;
    keep.push(trees.subarray(i, i + 6));
  }
  writeFileSync(treesFile, Buffer.concat(keep));
  writeFileSync(placeFile, place.replace(/"trees": \d+/, '"trees": ' + keep.length));

  let last = 0;
  const heights = steps.map((s) => (last += s)), weights = new Map();
  for (const ring of masks) {
    const [west, north, east, south] = boxOf(ring), within = insideOf(ring);
    const edges = ring.map((p, i) => axis(p, ring[(i + 1) % ring.length]));
    const col = (x) => Math.floor((x + half) / cell);
    for (let j = col(north - 85); j <= col(south + 85); j++) for (let i = col(west - 85); i <= col(east + 85); i++) {
      const k = j * across + i, x = i * cell - half, z = j * cell - half;
      let gap = within([x, z]) ? 0 : 85;
      for (const edge of edges) {
        const [a, b] = edge.at(Math.min(edge.length, Math.max(0, edge.along(x, z))));
        gap = Math.min(gap, Math.hypot(a - x, b - z));
      }
      const t = Math.min(1, (85 - gap) / 58);
      if (t > (weights.get(k) ?? 0)) weights.set(k, t);
    }
  }
  for (const [k, t] of weights) {
    const d = runway.along((k % across) * cell - half, Math.floor(k / across) * cell - half);
    // OurAirports: the field is at 2,371 ft, and the 30 end of the runway is 3 ft lower than the 12 end.
    const target = 722.7 - 0.9 * Math.min(1, Math.max(0, (d - 300) / 1150));
    heights[k] += Math.round((10 * (target - low) - heights[k]) * t * t * (3 - 2 * t));
  }
  scene.hills.steps = heights.map((h, i) => h - (heights[i - 1] ?? 0));
}

const { layers, paint } = paving({ half, cell });
const line = (p, width, ink) => path(p, width, (q) => paint(q, ink));
function polygon(ring, ink) {
  for (const t of ShapeUtils.triangulateShape(ring.map(([x, z]) => new Vector2(x, z)), [])) paint(t.map((i) => ring[i]), ink);
}
function label(a, text, d, height) {
  const glyph = {
    0: [[1,2,1,8,2,9,4,9,5,8,5,2,4,1,2,1,1,2]], 1: [[1,7.5,3,9,3,1],[1.5,1,4.5,1]],
    2: [[1,7.5,1,8,2,9,4,9,5,8,5,6,1,2,1,1,5,1]], 3: [[1,9,5,9,3,5.5,4,5.5,5,4.5,5,2,4,1,2,1,1,2]],
    H: [[1,1,1,9],[5,1,5,9],[1,5,5,5]],
  };
  const size = height / 10;
  for (const [i, c] of [...text].entries()) for (const stroke of glyph[c]) {
    const offset = 7 * (i - (text.length - 1) / 2) - 3, path = [];
    for (let j = 0; j < stroke.length; j += 2) path.push(a.at(d + stroke[j + 1] * size, (offset + stroke[j]) * size * 0.84));
    line(path, size * 1.15, white);
  }
}
for (const [p, width] of taxis) line(p, width + 1, 0x626264);
for (const p of aprons) polygon(p, 0xa69f94);
for (const [p, width] of taxis) line(p, width > 10 ? 0.36 : 0.22, yellow);
for (const p of stands) line(p, 0.28, yellow);
for (const p of pads) polygon(p.edge, 0x777a78);
for (const { x, z, radius } of pads) {
  const a = axis([x,z], [x,z-1]);
  const circle = Array.from({length:17}, (_, i) => a.at(Math.cos(i * Math.PI / 8) * radius * 0.87, Math.sin(i * Math.PI / 8) * radius * 0.87));
  line(circle, 0.28, yellow);
  label(a, "H", -radius * 0.54, radius * 1.08);
}

paint(corners(runway, 0, 1600, -24.5, 24.5), 0x626264);
paint(corners(runway, 0, 1600, -22.5, 22.5), 0x525257);
for (const sign of sides) paint(corners(runway, 0, 1600, sign * 21.2, sign * 22.1), white);
for (let i = 0; i < 19; i++) {
  const d = 388 + i * (1362 - 388 - 30) / 18;
  paint(corners(runway, d, d + 30, -0.37, 0.37), white);
}
for (const [number, offset, d, sign] of [["12", 300, 300, 1], ["30", 150, 1450, -1]]) {
  const a = axis(runway.at(d), runway.at(d + sign));
  const stripe = (...c) => paint(corners(a, ...c), white);
  const arrow = (s, w) => line([a.at(s - 8, w - 3.84), a.at(s, w), a.at(s - 8, w + 3.84)], 1.04, white);
  stripe(-1.8, 0, -22.5, 22.5);
  for (const w of [-15, -5, 5, 15]) arrow(-4, w);
  for (let k = 21; k < offset - 21; k += 46) {
    arrow(-k, 0);
    stripe(-k - 23, -k - 6, -0.3, 0.3);
  }
  for (const side of sides) {
    for (let i = 0; i < 6; i++) stripe(6, 36, side * (1.8 + 3.6 * i), side * (3.6 + 3.6 * i));
    stripe(250, 295, side * 9, side * 15);
  }
  label(a, number, 45, 17);
}
console.log("Campo de Marte", { taxiways: taxis.length, aprons: aprons.length, pads: pads.length, stands: stands.length });
scene.airfield = layers;
writeFileSync(sceneFile, JSON.stringify(scene) + "\n");
