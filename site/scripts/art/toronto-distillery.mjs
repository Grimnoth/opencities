// Draw the Distillery District's historic core from OSM footprints, the City of
// Toronto's heritage study (pp. 13–14, 69–70, 102) and its 2026 surveyed roofs.
// https://www.toronto.ca/legdocs/mmis/2016/pb/bgrd/backgroundfile-98818.pdf
// https://open.toronto.ca/dataset/3d-massing/
// Rebuild: node site/scripts/art/toronto-distillery.mjs .cache/toronto-landmarks/distillery
// Append a Toronto place folder to install the generated models and height records.
// To install just the Trinity paving, append the place folder and --paving-only.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const ORIGIN = [43.65025, -79.35965];
const LONGITUDE = 111320 * Math.cos(ORIGIN[0] * Math.PI / 180);
const STONE = "ashlar #bcb09a";
const FOUNDATION = "ashlar #a69d8d";
const LIMESTONE = "stone #c2b9a6";
const BRICK = "brick #9b5542";
const DARK_BRICK = "brick #86503d";
const BRICK_ARCH = "brick #a36046";
const ROOF = "slate #3a403d";
const TIN = "metal #63665d";
const IRON = "paint #2f4239";
const FRAME = "paint #40574a";
const GLASS = "glass #3f5656";
const DOOR = "paint #343f36";
const SURVEY = "https://open.toronto.ca/dataset/3d-massing/";
const HERITAGE = "https://www.toronto.ca/legdocs/mmis/2016/pb/bgrd/backgroundfile-98818.pdf";
const CHECKED = "2026-12-27";
const DEFAULT_WINDOWS = { width: 1.25, height: 2.05, rise: 0.25, columns: 2, rows: 3 };
const blend = (a, b, t = 0.5) => a.map((v, i) => v + (b[i] - v) * t);
const u = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const point = ([x, n], y) => [x, y, -n];
const rectangle = (x, n, w, h) => [[x, n], [x + w, n], [x + w, n + h], [x, n + h]];
function top(shape, color, ring, height) {
  const path = ring.map(([x, n]) => new Vector2(x, n));
  for (const face of ShapeUtils.triangulateShape(path, [])) {
    const [a, b, c] = face.map((i) => ring[i]);
    shape.tri(color, ...(u(a, b, c) < 0 ? [a, c, b] : [a, b, c]).map((p) => point(p, height)));
  }
}

// Each wall is drawn outward from its footprint edge. Glazing, stone
// sills and the arch ring have separated depths to stay readable at street level.
function edge(shape, a, b) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [east, north] = b.map((v, i) => (v - a[i]) / length);
  const at = (x, y, out = 0) => point([a[0] + east * x + north * out, a[1] + north * x - east * out], y);
  return {
    shape, length, at,
    face(color, left, low, right, high, out = 0) {
      shape.quad(color, at(left, low, out), at(right, low, out), at(right, high, out), at(left, high, out));
    },
  };
}

function opening(wall, x, y, options = {}) {
  const { width, height, rise, columns, rows, colors = {}, door = false } = { ...DEFAULT_WINDOWS, ...options };
  const { at, shape, face } = wall;
  const panel = colors.panel ?? (door ? DOOR : GLASS), trim = colors.trim ?? BRICK_ARCH;
  const left = x - width / 2, right = x + width / 2, head = y + height;
  const rail = rise ? 0.11 : 0.075;
  face(FRAME, left - 0.05, y - 0.04, right + 0.05, head + 0.03, 0.035);
  face(panel, left, y, right, head, 0.048);
  if (rise) {
    const steps = 8;
    const arch = (step, padding, depth) => {
      const a = (1 - step / steps) * Math.PI;
      return at(x + (width / 2 + padding) * Math.cos(a), head + (rise + padding) * Math.sin(a), depth);
    };
    for (let i = 0; i < steps; i++) {
      shape.tri(panel, at(x, head, 0.048), arch(i + 1, 0, 0.048), arch(i, 0, 0.048));
      shape.quad(trim, arch(i, 0, 0.105), arch(i + 1, 0, 0.105), arch(i + 1, rail, 0.105), arch(i, rail, 0.105));
    }
  } else {
    face(trim, left - 0.09, head + 0.025, right + 0.09, head + 0.12, 0.085);
  }
  const sash = door ? 0.055 : 0.037;
  for (let i = 1; i < columns; i++) {
    const pane = left + (width * i) / columns;
    face(IRON, pane - sash, y, pane + sash, head, 0.075);
  }
  for (let i = 1; i < rows; i++) {
    const pane = y + (height * i) / rows;
    face(IRON, left, pane - sash, right, pane + sash, 0.077);
  }
  face(IRON, left - 0.045, head - sash, right + 0.045, head + sash, 0.079);
  if (!door) face(LIMESTONE, left - 0.12, y - 0.11, right + 0.12, y + 0.02, 0.10);
}

function facade(shape, a, b, height, color, details = {}) {
  const w = edge(shape, a, b);
  const { face, length } = w;
  face(color, 0, 0, length, height);
  if (details.blank) return w;
  const stone = color === STONE;
  const ledge = stone ? LIMESTONE : DARK_BRICK;
  face(FOUNDATION, 0, 0.05, length, details.plinth ?? 0.56, 0.025);
  face(ledge, 0, height - 0.28, length, height - 0.04, 0.13);
  face(ledge, 0, height - 0.52, length, height - 0.42, 0.075);
  for (const level of details.courses ?? []) if (level + 0.115 < height) face(ledge, 0, level, length, level + 0.115, 0.07);
  const { bays = Math.max(1, Math.round(length / 3.5)), floors = [], width = 1.25, height: windowHeight = 2.05, doors = [] } = details;
  for (let bay = 0; bay < bays; bay++) {
    const x = length * (bay + 0.5) / bays;
    for (const y of floors) {
      if (y < 1.1 && doors.includes(bay)) continue;
      opening(w, x, y, { width, height: windowHeight, colors: { trim: ledge }, ...details.window });
    }
    if (doors.includes(bay)) opening(w, x, 0.10, { width: 1.28, height: 2.42, rise: 0.28, door: true, colors: { trim: ledge }, ...details.door });
    if (details.pilasters && bay) {
      const x = length * bay / bays;
      face(color, x - .15, 0.65, x + .15, height - .6, .11);
      face(ledge, x - .23, height - .67, x + .23, height - .44, .14);
    }
  }
  if (stone && length > 8) for (const x of [0.19, length - 0.19]) {
    for (let y = 0.65, row = 0; y + 0.36 < height - 0.6; y += 0.42, row++) {
      const w0 = row % 2 === 0 ? .19 : .26;
      face(LIMESTONE, Math.max(0,x - w0), y, Math.min(length,x + w0), y + .30, .065);
    }
  }
  return w;
}

// Rectangles are specified southwest, southeast, northeast, northwest in map
// meters east and north. Keep the four outline points to preserve the wall axes.
function block(shape, box, height, color, { roof = "flat", ridge = height, along = "east", walls = [], roofColor = ROOF, base = 0 } = {}) {
  const faces = box.map((a, i) => {
    const b = box[(i + 1) % 4];
    if (base === 0) return facade(shape, a, b, height, color, walls[i]);
    const w = edge(shape, a, b);
    w.face(color, 0, base, w.length, height);
    return w;
  });
  if (roof === "flat") {
    top(shape, roofColor, box, height);
    return faces;
  }
  const [a, b, c, d] = along === "east" ? box : [box[1], box[2], box[3], box[0]];
  const left = blend(a, d), right = blend(b, c);
  const start = roof === "hip" ? blend(left, right, 0.25) : left;
  const end = roof === "hip" ? blend(left, right, 0.75) : right;
  shape.quad(roofColor, point(a, height), point(b, height), point(end, ridge), point(start, ridge));
  shape.quad(roofColor, point(c, height), point(d, height), point(start, ridge), point(end, ridge));
  const endColor = roof === "hip" ? roofColor : color;
  shape.tri(endColor, point(b, height), point(c, height), point(end, ridge));
  shape.tri(endColor, point(d, height), point(a, height), point(start, ridge));
  return faces;
}

const stoneRows = { floors: [0.95, 4.8, 8.7, 12.7, 16.1], courses: [4.22, 8.15, 12.19, 15.78], width: 1.23, height: 2.06 };
const brickRows = { floors: [0.92, 4.35, 7.55], courses: [4.1], pilasters: true };
const lowBrick = { floors: [0.87], width: 1.32, height: 2.01, doors: [1] };
const blank = { blank: true };

function dormer(shape, front, y, width, depth, faceNorth) {
  const [x, n] = front;
  const box = rectangle(x - width / 2, faceNorth ? n - depth : n, width, depth);
  const sides = block(shape, box, y + 1.46, IRON, { roof: "gable", ridge: y + 2.0, along: "north", base: y - .15 });
  opening(sides[faceNorth ? 2 : 0], width / 2, y + .12, { width: .83, height: 0.97, rise: .28, columns: 2, rows: 2, colors: { trim: IRON } });
}

function stoneDistillery(shape) {
  const hall = [[-48.05, -61.8], [.45, -63.31], [.93, -47.59], [-47.57, -46.08]];
  const walls = block(shape, hall, 18.7, STONE, { roof: "gable", ridge: 22.9, walls: [
    { ...stoneRows, bays: 13, doors: [4, 5, 6] },
    { ...stoneRows, bays: 3, doors: [1], door: { height: 3.15, rise: .52, width: 1.62 } },
    { ...stoneRows, bays: 11 },
    { ...stoneRows, bays: 3 },
  ] });
  // The middle pediment has an oculus and projects slightly above the eaves.
  const center = walls[0].length * 0.51;
  const g = walls[0].at;
  shape.tri(STONE, g(center - 2.7, 18.53, .19), g(center + 2.7, 18.53, .19), g(center, 21.8, .19));
  shape.bar(LIMESTONE, g(center - 2.65, 18.54, .23), g(center, 21.82, .23), .16, .17);
  shape.bar(LIMESTONE, g(center, 21.82, .23), g(center + 2.65, 18.54, .23), .16, .17);
  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI * 2 / 14, b = (i + 1) * Math.PI * 2 / 14;
    shape.tri(DOOR, g(center, 19.56, .21), g(center + .49 * Math.cos(a), 19.56 + .49 * Math.sin(a), .21), g(center + .49 * Math.cos(b), 19.56 + .49 * Math.sin(b), .21));
  }
  for (const t of [.06, .13, .20, .27, .34, .41, .60, .68, .76, .84, .92]) {
    const [x, n] = blend(hall[0], hall[1], t);
    dormer(shape, [x, n + 1.45], 19.39, 1.45, 2.6, false);
  }
  for (const t of [.29, .38, .47, .58, .69, .80, .91]) {
    const [x, n] = blend(hall[3], hall[2], t);
    dormer(shape, [x, n - 1.45], 19.39, 1.45, 2.6, true);
  }
  block(shape, [[-47.8, -53.5], [-35.65, -53.9], [-35.49, -36.72], [-47.27, -36.36]], 18.7, STONE, { roof: "gable", ridge: 22.6, along: "north", walls: [blank, { ...stoneRows, bays: 4 }, { ...stoneRows, bays: 3 }, { ...stoneRows, bays: 4 }] });
  block(shape, [[-35.8, -46.44], [-18.63, -46.98], [-18.37, -38.76], [-35.51, -37.03]], 18.0, DARK_BRICK, { walls: [blank, { ...brickRows, bays: 2 }, { ...brickRows, bays: 4 }, blank] });
  block(shape, [[-18.63, -46.98], [.73, -47.58], [1.62, -34.97], [-18.45, -35.66]], 9.2, BRICK, { walls: [blank, { ...brickRows, floors: [0.88, 4.7], bays: 3, doors: [1], door: { width: 2.06, height: 2.86, rise: .62, columns: 3 } }, { ...brickRows, floors: [.9, 4.25], bays: 4, doors: [2] }, blank] });
  // The rebuilt historic chimney on the Stone Distillery is distinct from the
  // taller East Boiler stack. Its top is the 32.7 m high point of survey group 3134.
  const stack = (w, h) => rectangle(-16.85 - w / 2, -35.42 - w / 2, w, w).map((p) => point(p, h));
  shape.skin(DARK_BRICK, [stack(3.35, 0), stack(3.35, 8.8), stack(2.72, 29.85), stack(2.72, 31.8)]);
  shape.skin(BRICK, [stack(2.97, 31.4), stack(2.97, 32.35)]);
  shape.skin(LIMESTONE, [stack(3.10, 32.35), stack(3.10, 32.7)]);
}

function fermentingCellar(shape) {
  const cellar = [[-90.95, -60.07], [-48.04, -61.4], [-47.28, -36.76], [-90.19, -35.43]];
  block(shape, cellar, 5.4, STONE, { roof: "gable", ridge: 11.4, walls: [
    { floors: [1.22], bays: 9, width: 1.36, height: 1.75 },
    { floors: [1.30], bays: 5 },
    { floors: [0.92], bays: 9, doors: [1, 4, 7], width: 1.60, height: 2.72 },
    { floors: [1.01], bays: 5, doors: [2], door: { width: 2.2, height: 2.58, rise: .65 } },
  ] });
  for (const t of [.18, .34, .50, .66, .82]) {
    const [x, n] = blend(cellar[3], cellar[2], t);
    const lid = [[x - .9, n - 6.7], [x + .9, n - 6.7], [x + .9, n - 5.0], [x - .9, n - 5.0]];
    block(shape, lid, 8.28, IRON, { roof: "gable", ridge: 8.70, along: "north", base: 7.22 });
  }
}

function lantern(shape, x, n, y, size, topY) {
  const base = rectangle(x - size / 2, n - size / 2, size, size);
  const sides = block(shape, base, topY - .7, IRON, { roof: "hip", ridge: topY, base: y });
  for (const side of sides) opening(side, size / 2, y + .20, { width: size * .61, height: topY - y - 1.06, rise: .11, columns: 3, rows: 2, colors: { trim: IRON } });
}

function maltings(shape) {
  block(shape, [[-31.47, 27.56], [-10.58, 34.23], [-14.01, 45.03], [-34.89, 38.37]], 14.2, BRICK, { roof: "hip", ridge: 18.8, walls: [blank, { ...brickRows, bays: 3 }, { ...brickRows, bays: 5, doors: [2], floors: [.92, 4.35, 7.55, 10.6] }, { ...brickRows, bays: 3 }] });
  lantern(shape, -18.1, 37.8, 17.2, 2.5, 23.5);
  block(shape, [[-22.05, -2.19], [-1.16, 4.46], [-10.62, 34.32], [-31.50, 27.65]], 10.0, BRICK, { roof: "gable", ridge: 14.6, along: "north", walls: [blank, { ...brickRows, bays: 9, doors: [2, 5, 7] }, blank, { ...brickRows, bays: 8, doors: [1, 5] }] });
  for (const t of [.1, .28, .49, .70, .9]) {
    const [x, n] = blend([-1.16, 4.46], [-10.62, 34.32], t);
    const lid = rectangle(x - 2.6, n + .6, 2.1, 2.4);
    block(shape, lid, 11.71, BRICK, { roof: "flat", base: 10.12 });
  }
  const passage = [[-30.8, -11.09], [-23.36, -11.51], [1.24, -3.52], [-1.30, 4.61], [-30.64, -4.75]];
  for (const [i, point] of passage.entries()) {
    facade(shape, point, passage[(i + 1) % passage.length], 4, DARK_BRICK, i === 2 ? { ...lowBrick, bays: 2 } : blank);
  }
  top(shape, ROOF, passage, 4.0);
  const corner = [[-19.68, -23.15], [-10.99, -20.33], [-14.68, -8.68], [-23.36, -11.51]];
  block(shape, corner, 16.8, BRICK, { roof: "hip", ridge: 19.8, along: "north", walls: corner.map((_,i) => ({ ...brickRows, floors: [.92, 4.35, 7.55, 10.65, 13.5], bays: 3, doors: i === 0 ? [1] : [] })) });
  lantern(shape, -17.6, -15.9, 19.45, 2.35, 24.4);
  block(shape, [[-10.99, -20.33], [4.93, -15.15], [1.24, -3.52], [-14.68, -8.68]], 10.4, BRICK, { roof: "gable", ridge: 13.4, walls: [{ ...brickRows, bays: 5, doors: [1, 3] }, { ...brickRows, bays: 4 }, blank, blank] });
  block(shape, [[-31.08, -22.38], [-19.84, -22.64], [-23.43, -11.25], [-30.8, -11.09]], 10.4, BRICK, { roof: "gable", ridge: 13.4, walls: [{ ...brickRows, bays: 3 }, blank, blank, { ...brickRows, bays: 3 }] });
  // West Wash House and the low wing reaching toward Trinity Street.
  block(shape, [[-58.80, -21.72], [-31.08, -22.38], [-30.90, -14.74], [-61.31, -13.78]], 9.1, DARK_BRICK, { walls: [{ ...brickRows, floors: [1.1, 4.2], bays: 8, doors: [2, 5] }, blank, { ...brickRows, floors: [1.1, 4.2], bays: 8, doors: [1, 6] }, { ...brickRows, floors: [1.1, 4.2], bays: 2 }] });
  block(shape, [[1.08, -29.89], [9.37, -27.15], [5.52, -14.96], [-6.67, -20.85]], 6.0, BRICK, { walls: [{ ...lowBrick, bays: 3 }, { ...lowBrick, bays: 4, doors: [1, 2] }, blank, { ...lowBrick, bays: 3 }] });
}

function pureSpirits(shape) {
  // The four still-house fronts face west across Trinity. Tall, green painted
  // mullions and the iron floor bands leave the period brick piers legible.
  const west = [[25.78, -16.49], [20.81, -.61], [19.37, 3.97]];
  const frontDoors = { width: 2.05, height: 2.7, rise: .18, columns: 4, rows: 4 };
  const glazed = { floors: [1.0, 4.85, 9.05, 13.15], plinth: .76, bays: 4, doors: [0, 2], window: { height: 2.65, width: 2.34, rise: .13, columns: 4, rows: 4 }, door: frontDoors, pilasters: true, courses: [4.29, 8.63, 12.64, 16.72] };
  block(shape, [west[0], [35.11, -13.55], [30.14, 2.33], west[1]], 18.6, BRICK, { walls: [blank, blank, { ...glazed, floors: [1.0, 4.85, 9.05, 13.15], bays: 3 }, glazed], roofColor: TIN });
  block(shape, [west[1], [30.14, 2.33], [28.71, 6.91], west[2]], 14.8, DARK_BRICK, { walls: [blank, blank, { ...brickRows, floors: [.9, 4.3, 7.55, 10.45], bays: 3 }, { ...glazed, floors: [1.15, 4.8, 9.03], bays: 1, doors: [0] }] });
  block(shape, [[27.73, -22.73], [35.5, -20.28], [34.54, -13.73], west[0]], 5.85, DARK_BRICK, { walls: [blank, blank, blank, { ...lowBrick, bays: 2, doors: [0] }] });
  block(shape, [[33.68, -41.72], [41.44, -39.27], [35.5, -20.28], [27.73, -22.73]], 15.55, BRICK, { walls: [{ ...brickRows, bays: 3, floors: [1.0, 4.85, 9.05, 12.45] }, blank, blank, { ...brickRows, bays: 5, doors: [1, 3], floors: [1.0, 4.85, 9.05, 12.45], window: { height: 2.2, width: 1.46, columns: 3, rows: 4 } }], roofColor: TIN });
  block(shape, [[41.44, -39.27], [84.63, -25.66], [78.69, -6.67], [35.5, -20.28]], 12.0, DARK_BRICK, { walls: [{ ...brickRows, bays: 11, doors: [4, 8] }, { ...brickRows, bays: 5 }, blank, blank] });
  block(shape, [[35.5, -20.28], [78.41, -6.76], [70.05, 19.95], [33.85, 8.54]], 12.0, BRICK, { walls: [blank, blank, { ...brickRows, bays: 10, doors: [1, 4, 7] }, blank] });
  block(shape, [[37.4,-19.7], [42.11,-17.84], [33.85,8.54], [28.71,6.91]], 13.8, DARK_BRICK, { walls: [blank, blank, { ...brickRows, bays: 1 }, blank] });
  block(shape, [[78.41, -6.76], [86.22, -4.30], [77.86, 22.42], [70.05, 19.95]], 4.8, DARK_BRICK, { walls: [blank, { ...lowBrick, bays: 7 }, { ...lowBrick, bays: 2 }, blank] });
  block(shape, [[84.63, -25.66], [91.45, -23.51], [85.51, -4.52], [78.69, -6.67]], 4.75, DARK_BRICK, { walls: [{ ...lowBrick, bays: 2 }, { ...lowBrick, bays: 6 }, blank, blank] });
}

function pipeBridge(shape) {
  // The mapped overhead conduit bends behind the Cooperage and runs straight
  // across Trinity to the low roof in the Pure Spirits complex.
  const spans = [[-16, -35.3], [-.85, -26.03], [35.65, -14.81]];
  const metal = "metal #77776d";
  for (let i = 0; i < spans.length - 1; i++) {
    const a = spans[i], b = spans[i + 1];
    const [x, n] = b.map((v, j) => v - a[j]);
    const length = Math.hypot(x, n);
    const end = (p, y, across) => point([p[0] + n / length * across, p[1] - x / length * across], y);
    for (const side of [-1, 1]) {
      const across = side * 0.75;
      shape.bar(IRON, end(a, 7.05, across), end(b, 7.05, across), .19, .53);
      shape.bar(IRON, end(a, 6.35, across), end(b, 6.35, across), .13, .16);
      const bays = Math.round(length / 3.9);
      for (let bay = 0; bay < bays; bay++) {
        const start = blend(a, b, bay / bays), stop = blend(a, b, (bay + 1) / bays);
        shape.bar(IRON, end(start, 6.30, across), end(start, 7.29, across), .11);
        shape.bar(IRON, end(start, 6.37, across), end(stop, 6.99, across), .075);
      }
    }
    for (const offset of [-.43, -.12, .19, .49]) {
      shape.bar(metal, end(a, 6.20, offset), end(b, 6.20, offset), .14);
    }
  }
}

function trinityPaving(place) {
  const path = [
    [43.6496589, -79.3592805], [43.6498222, -79.3593389], [43.6499934, -79.3594058],
    [43.6500425, -79.3594276], [43.6502944, -79.3595395], [43.6504578, -79.3596143],
    [43.6505508, -79.3596518], [43.6506063, -79.3596455], [43.6506758, -79.3596702],
    [43.6507000, -79.3596817], [43.6507178, -79.3596889], [43.6507255, -79.3596975],
    [43.6507500, -79.3597249], [43.6507760, -79.3597540],
  ];
  const read = (file) => JSON.parse(readFileSync(join(place, file), "utf8"));
  const meta = read("place.json"), scene = read("scene.json"), map = project(meta.center);
  const ground = groundFrom(scene.hills);
  // Use a nearby lower footing so the model placement leaves the thin surface
  // above the independently sampled street instead of burying its low corners.
  const at = [43.64949, -79.36045], from = ([lat, lon]) => map.to({ lat, lon });
  const anchor = from(at), foot = Math.round(10 * ground(anchor));
  const line = path.map(from), samples = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8);
    for (let j = 1; j <= steps; j++) samples.push(blend(a, b, j / steps));
  }
  const offsets = [-7, -2.4, 2.4, 7]; // Half-meter map units, 7 m across.
  const points = samples.flatMap(([x, y], i) => {
    const a = samples[Math.max(0, i - 1)], b = samples[Math.min(samples.length - 1, i + 1)];
    const e = b[0] - a[0], n = b[1] - a[1], length = Math.hypot(e, n);
    return offsets.map((w) => {
      const east = x + n * w / length, north = y - e * w / length;
      return [Math.round((east - anchor[0]) * 5), Math.round(10 * (ground([east, north]) + 0.13)) - foot, Math.round((north - anchor[1]) * 5)];
    });
  });
  const colors = ["#917a71", "#987f73", "#93796d", "#9a8177", "#967e76"];
  const faces = colors.map((color) => [color, "plain"]);
  for (let i = 0; i < samples.length - 1; i++) {
    for (let j = 0; j < offsets.length - 1; j++) {
      const a = i * offsets.length + j, b = a + offsets.length;
      faces[(i * i + j * 3 + i * j) % colors.length].push(a, a + 1, b + 1, a, b + 1, b);
    }
  }
  const source = "https://www.openstreetmap.org/way/24911884";
  const model = {
    id: "trinity-street-paving", name: "Trinity Street Paving", building: "w24911884", by: "gdilla", at,
    source, license: "ODbL-1.0", open: true, near: false, replaces: [],
    notes: `Follows the brick pedestrian segment of Trinity Street on OpenStreetMap. The 2016 Distillery District Heritage Conservation District Study confirms brick paving (${HERITAGE}#page=34). Strip width and brick colors are estimated. The surface follows the existing ground grid.`,
    corners: points.flatMap((p, i) => p.map((v, j) => v - (points[i - 1]?.[j] ?? 0))),
    faces: faces.filter((face) => face.length > 2),
  };
  mkdirSync(join(place, "models"), { recursive: true });
  saveModel(place, model);
  writeFileSync(join(place, "scene.json"), JSON.stringify(addToScene(scene, model, meta.center)));
  if (!meta.sources.some(({ url }) => source.startsWith(url))) {
    meta.sources.push({ name: "OpenStreetMap contributors", license: model.license, url: source, used: "Alignment of Trinity Street's brick pedestrian segment" });
    writeFileSync(join(place, "place.json"), JSON.stringify(meta, null, 2) + "\n");
  }
}

const models = [
  { id: "stone-distillery", name: "Stone Distillery", building: "w192836912", center: [-25, -49], survey: 3134, height: 32.7, highPoint: "stone distillery chimney", make: stoneDistillery },
  { id: "fermenting-cellar", name: "The Fermenting Cellar", building: "w192836911", center: [-68, -48], survey: 3134, height: 11.4, highPoint: "fermenting cellar ridge", make: fermentingCellar },
  { id: "maltings-and-cooperage", name: "The Cooperage and Maltings", building: "w205006663", replaces: ["w43806108", "w327171381", "w43805649"], center: [-22, 9], survey: 3131, height: 24.4, highPoint: "south lantern peak", make: maltings },
  { id: "pure-spirits-still-houses", name: "Pure Spirits Still Houses", building: "w43807812", center: [51, -10], survey: 3148, height: 18.6, highPoint: "main still house roof", make: pureSpirits },
  { id: "trinity-street-pipe-bridge", name: "Trinity Street Pipe Bridge", building: "w945953414", center: [11, -22], open: true, make: pipeBridge },
];
const [output = ".cache/toronto-landmarks/distillery", place, mode] = process.argv.slice(2);
if (mode === "--paving-only") trinityPaving(place);
mkdirSync(output, { recursive: true });
const manifest = [];
for (const { make, center: [east, north], survey, height, highPoint, ...model } of mode === "--paving-only" ? [] : models) {
  const s = shape();
  make(s);
  for (const positions of s.sets.values()) for (let i = 0; i < positions.length; i += 3) {
    positions[i] -= east;
    positions[i + 2] += north;
  }
  const at = [ORIGIN[0] + north / 111320, ORIGIN[1] + east / LONGITUDE];
  const file = join(output, `${model.id}.glb`);
  writeFileSync(file, glb(s));
  manifest.push({ ...model, survey, height, at, file, triangles: [...s.sets.values()].reduce((sum, v) => sum + v.length / 9, 0) });
  if (!place) continue;
  const source = `https://www.openstreetmap.org/way/${model.building.slice(1)}`;
  const notes = survey
    ? `Drawn in code from OpenStreetMap footprints and the City of Toronto 3D Massing survey (group ${survey}). Facade and roof details are interpreted from the City's Distillery District Heritage Conservation District Study, pages 13–14 and 69–70, and openly licensed photographs.`
    : "Original model follows the OpenStreetMap alignment. The Toronto heritage study identifies the overhead pipes and bridges as heritage features. Pipe heights and cross members are estimated from open photographs of the crossing.";
  await addLandmark(place, file, { ...model, at, by: "gdilla", source, license: "ODbL-1.0", credit: "OpenStreetMap contributors", notes }, console.log);
  if (!height) continue;
  const building = {
    id: model.building, name: model.name, by: "gdilla",
    facts: { height: { value: height, source: SURVEY, checked: CHECKED } },
    shapeSources: [source, `${HERITAGE}#page=75`],
    notes: `Height at the ${highPoint} above the City of Toronto survey's local grade in 3D Massing group ${survey}.`,
  };
  const buildings = join(place, "buildings");
  mkdirSync(buildings, { recursive: true });
  writeFileSync(join(buildings, `${model.building}.json`), JSON.stringify(building, null, 2) + "\n");
}
if (manifest.length) writeFileSync(join(output, "distillery-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
