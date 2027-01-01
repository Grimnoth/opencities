// node --experimental-strip-types site/scripts/art/seoul-plain.mjs for Orakai and Nakwon.
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { cornersOf, placeModel } from "../../../packages/opencities/src/builder/models.mjs";
import { withLandmarks } from "../../../packages/opencities/src/builder/tour.mjs";
import { roadsOf } from "../../../packages/opencities/src/engine/explore/roads.ts";
import { glb, shape } from "./tools.mjs";

const folder = "places/kr/seoul";
const read = (file) => JSON.parse(readFileSync(`${folder}/${file}`, "utf8"));

// Snap to the light model's decimeters before triangulating the two caps.
function offset([lat0, lon0], [lat, lon]) {
  const east = (lon - lon0) * Math.cos(lat0 * Math.PI / 180);
  return new Vector2(east, lat - lat0).multiplyScalar(METERS * 10).round().divideScalar(10);
}

export function prism(s, material, at, ring, low, high) {
  const points = ring.map((p) => offset(at, p));
  if (ShapeUtils.isClockWise(points)) points.reverse();
  const level = (h) => points.map(({ x, y }) => [x, h, -y]);
  const bottom = level(low), top = level(high);
  s.skin(material, [bottom, top], { cap: false });
  for (const [a, b, c] of ShapeUtils.triangulateShape(points, [])) {
    s.tri(material, top[a], top[b], top[c]);
    s.tri(material, bottom[c], bottom[b], bottom[a]);
  }
}

export async function installPlain(drawing, { open, facades, windowsAbove = 0, ...options }) {
  const file = `${folder}/${options.building}.glb`;
  writeFileSync(file, glb(drawing), { flag: "wx" });
  let model;
  try {
    model = await addLandmark(folder, file, {
      ...options, by: "andyszy", credit: "OpenStreetMap contributors",
      source: `https://www.openstreetmap.org/way/${options.building.slice(1)}`, license: "ODbL-1.0",
    });
  } finally {
    unlinkSync(file);
  }

  delete model.near;
  if (facades) {
    // Only occupied walls get the viewer's generic windows, never caps or supports.
    const corners = cornersOf(model);
    model.faces = model.faces.flatMap(([color, kind, ...indices]) => {
      const plain = [color, kind], wall = [color, facades[color]];
      for (let i = 0; i < indices.length; i += 3) {
        const triangle = indices.slice(i, i + 3);
        const heights = triangle.map((v) => corners[v][1]);
        const windows = facades[color] && Math.max(...heights) > Math.max(windowsAbove * 10, Math.min(...heights));
        (windows ? wall : plain).push(...triangle);
      }
      return [plain, wall].filter((face) => face.length > 2);
    });
    model.notes += " Window patterns and lighting are generic estimates.";
  }
  if (open) model.open = true;
  saveModel(folder, model);
  const scene = read("scene.json"), { center } = read("place.json");
  const i = scene.models.findIndex((m) => m.name === model.id);
  scene.models[i] = placeModel(model, center, groundFrom(scene.hills));
  writeFileSync(`${folder}/scene.json`, JSON.stringify(scene));
  for (const suffix of ["", "-small"]) unlinkSync(`${folder}/near/${model.id}${suffix}.bin`);
}

async function orakai() {
  const s = shape(), at = [37.573003, 126.987309];
  prism(s, "concrete #c6c0b6", at, [
    [37.573169, 126.987171], [37.573185, 126.987186], [37.573281, 126.987485], [37.573163, 126.987542],
    [37.572993, 126.987556], [37.572791, 126.987546], [37.572806, 126.987172], [37.572808, 126.987115],
    [37.573169, 126.987113],
  ], -1.7, 91);
  await installPlain(s, {
    building: "w1214925482", name: "Orakai Insadong Suites", at,
    facades: { "#c6c0b6": "windows" },
    notes: "Plain shape only. Mapped outline and height.",
  });
}

async function nakwon() {
  const s = shape(), at = [37.572626, 126.987932], base = "concrete #b8b6ad";
  prism(s, base, at, [
    [37.572018, 126.987884], [37.572022, 126.987756], [37.572030, 126.987688], [37.572047, 126.987536],
    [37.572449, 126.987592], [37.572981, 126.987668], [37.573110, 126.987687], [37.573419, 126.987514],
    [37.573510, 126.987764], [37.573539, 126.987842], [37.573163, 126.988059], [37.572974, 126.988237],
    [37.572705, 126.988520], [37.572563, 126.988495], [37.572579, 126.988157], [37.572558, 126.988113],
    [37.572534, 126.988110], [37.572522, 126.988033], [37.572497, 126.988027], [37.572498, 126.987971],
    [37.572051, 126.987891],
  ], 5.6, 26);
  // Apartments, w626418050.
  prism(s, "paint #e4e1d6", at, [
    [37.573000, 126.987699], [37.572747, 126.987650], [37.572724, 126.987840], [37.572693, 126.988165],
    [37.572950, 126.988201], [37.572979, 126.987860],
  ], 26, 55);

  // Existing pier rows, in meters north, then east. The middle pier of the
  // north row falls in Samil-daero. Allow for the diagonal and rounding.
  const roads = roadsOf(read("scene.json").roads), origin = offset(read("place.json").center, at);
  function pier(east, north) {
    if (roads.edge(origin.x + east, -origin.y - north) > 0.75) s.box(base, east, -north, 0.9, 0.9, -5, 5.6);
  }
  for (const [north, ...row] of [
    [89.5, -31.43, -17.33, -3.23], [82, -28.52, -0.62], [74.5, -25.6, 2], [67, -22.7, 4.61],
    [59.5, -19.78, 7.22], [52, -16.87, 9.84], [44.5, -15.12, 10.7], [37, -14.3, 11.4],
    [29.5, -14.3, 10.89], [22, -15.01, 9.45], [14.5, -15.82, 8.01], [7, -16.89, 6.56],
    [-15.5, -20.74, 2.23], [-23, -22.02, 0.79], [-30.5, -23.31, -0.66], [-38, -24.59, -2.1],
    [-45.5, -25.88, -3.54], [-53, -27.16, -4.99], [-60.5, -28.44, -6.43],
  ]) for (const east of row) pier(east, north);
  for (let i = 0; i < 6; i++) pier(10 + 7.5 * i, 1.285 - 0.445 * i);

  await installPlain(s, {
    building: "w239346929", name: "Nakwon Arcade", at, replaces: ["w626418050"], open: true,
    facades: { "#b8b6ad": "bands", "#e4e1d6": "windows" }, windowsAbove: 5.6,
    notes: "Plain shape only. Mapped outlines and heights. Piers and 5.6 m headroom are estimates.",
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await orakai();
  await nakwon();
  const place = read("place.json");
  place.sources.find((s) => s.name === "Jetpack City").used = "Tapgol Park";
  writeFileSync(`${folder}/place.json`, withLandmarks(`${JSON.stringify(place, null, 2)}\n`, place.landmarks));
}
