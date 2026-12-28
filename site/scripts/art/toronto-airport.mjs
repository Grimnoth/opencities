// Billy Bishop Toronto City Airport. Pavement follows the December 26, 2026 OSM extract.
// Run: node site/scripts/art/toronto-airport.mjs places/ca/toronto .cache/toronto-landmarks/islands .cache/Toronto.osm.pbf
// Published runway dimensions: https://www.billybishopairport.com/wp-content/uploads/2023/04/Billy-Bishop-Airport-Master-Plan-2019-Web.pdf#page=25
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ringsOf } from "../../../packages/opencities/src/builder/areas.mjs";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { insideOf } from "../../../packages/opencities/src/builder/geo.mjs";
import { landscape, strip, writeArt } from "./toronto-islands-terrain.mjs";

const PAINT = "paint #edf0eb";
const TAXI = "paint #858585";
const APRON = "paint #91918d";
const RUNWAY = "paint #62656b";
const LINE = "paint #e6bd32";
const FUSELAGE = "paint #e8ebeb";
const BLUE = "paint #335b80";
const WINDOW = "paint #293938";
const SOUTH = [-1850, -2640, -800, -1870];
const WEST = [-1900, -1870, -1150, -1010];
const EAST = [-1150, -1870, -480, -1010];
// Pivots sit near low shoreline ground. Pavement stays at its mapped location.
const BOXES = [
  { id: "billy-bishop-airport", pivot: [-1648, -1660], box: WEST },
  { id: "billy-bishop-airport-east", pivot: [-861, -1482], box: EAST },
  { id: "billy-bishop-airport-south", pivot: [-1252, -2287], box: SOUTH },
];
const inBox = ([x, y], [west, south, east, north]) => x >= west && x < east && y >= south && y < north;

function axis([a, b]) {
  const [x, y] = a, dx = b[0] - x, dy = b[1] - y, length = Math.hypot(dx, dy);
  const go = [dx / length, dy / length], side = [-go[1], go[0]];
  return { length, at: (along, across = 0) => [x + go[0] * along + side[0] * across, y + go[1] * along + side[1] * across] };
}

function bands(draw, name, path, width, lift) {
  path.slice(1).forEach((point, i) => draw(name, strip(path[i], point, width), lift));
}

const strokes = [
  [[-1, 2], [1, 2]], [[1, 2], [1, 0]], [[1, 0], [1, -2]], [[1, -2], [-1, -2]],
  [[-1, -2], [-1, 0]], [[-1, 0], [-1, 2]], [[-1, 0], [1, 0]],
];
const numerals = { 0: [0, 1, 2, 3, 4, 5], 2: [0, 1, 6, 4, 3], 4: [5, 6, 1, 2], 6: [0, 5, 6, 4, 3, 2], 8: [0, 1, 2, 3, 4, 5, 6] };

function runway(draw, path, ref, width) {
  const runway = axis(path);
  const { at, length } = runway;
  draw(RUNWAY, strip(at(0), at(length), width), 0.32);
  for (const across of [1.4 - width / 2, width / 2 - 1.4]) {
    draw(PAINT, strip(at(3, across), at(length - 3, across), 0.45), 0.53);
  }
  for (let distance = 105; distance + 31 < length - 105; distance += 58) {
    draw(PAINT, strip(at(distance), at(distance + 31), 0.73), 0.53);
  }
  ref.split("/").forEach((heading, end) => {
    const mark = (along, across) => end ? at(length - along, -across) : at(along, across);
    for (let i = 1; i <= (width > 35 ? 6 : 4); i++) for (const side of [-1, 1]) {
      const across = side * (1.6 + 2.5 * i);
      draw(PAINT, strip(mark(5, across), mark(27, across), 1.15), 0.53);
    }
    [...heading].forEach((digit, i) => {
      for (const n of numerals[digit]) {
        const [a, b] = strokes[n].map(([x, y]) => mark(47 + y * 2.3, (i ? -3.4 : 3.4) - x * 1.7));
        draw(PAINT, strip(a, b, 0.95), 0.53);
      }
    });
    if (width > 35) for (const across of [-10, 10]) {
      draw(PAINT, strip(mark(291, across), mark(322, across), 3.25), 0.53);
    }
  });
}

/** A generic high-wing commuter turboprop parked by a mapped terminal stand. */
function turboprop(m, path, box) {
  const nose = path.at(-1), approaching = axis([path[0], nose]), centre = approaching.at(approaching.length - 16);
  if (!inBox(centre, box)) return;
  const local = axis([centre, nose]), foot = m.pavingUp(centre, 0.32);
  const point = (fore, sideways, up) => m.vertex(local.at(fore, sideways), foot + up);
  const tube = (material, outline, lateral = 0) => {
    const rings = outline.map(([fore, height, radius]) => Array.from({ length: 10 }, (_, index) => {
      const angle = index * Math.PI / 5;
      return point(fore, lateral + Math.sin(angle) * radius, height + Math.cos(angle) * radius);
    }));
    m.art.skin(material, rings, { base: true });
  };
  const prism = (material, outline, low, high) => {
    const rings = [low, high].map((up) => outline.map(([fore, side]) => point(fore, side, up)));
    m.art.skin(material, rings, { base: true });
  };
  tube(FUSELAGE, [[-16, 2.4, 0.17], [-13.8, 2.25, 0.5], [-10.2, 2.1, 1.06], [-6, 2.1, 1.33], [8.3, 2.1, 1.34], [12.4, 2.1, 1.13], [15.4, 2.14, 0.63], [16.3, 2.03, 0.15]]);
  for (const side of [-1, 1]) {
    prism(FUSELAGE, [[-1.9, side], [3.5, side], [2, 6.2 * side], [-0.5, 13.8 * side], [-3.1, 13.8 * side], [-4, 7.3 * side]], 3.03, 3.34);
    prism(FUSELAGE, [[-12.8, side * 0.2], [-9.9, side * 0.25], [-11, 4.3 * side], [-13.8, 4.3 * side]], 6.6, 6.85);
    tube(BLUE, [[-3.9, 2.65, 0.28], [-2, 2.6, 0.62], [2.8, 2.64, 0.7], [4.35, 2.65, 0.36]], side * 3.8);
    m.art.bar(WINDOW, point(4.55, side * 3.8, 1.05), point(4.55, side * 3.8, 4.24), 0.13, 0.14);
    for (let i = 0; i < 12; i++) {
      const fore = 8.1 - i;
      m.art.quad(WINDOW, point(fore, side * 1.32, 2.18), point(fore + 0.34, side * 1.32, 2.18), point(fore + 0.34, side * 1.27, 2.55), point(fore, side * 1.27, 2.55));
    }
    m.art.quad(WINDOW, point(11.8, side * 0.99, 2.75), point(13.5, side * 0.76, 2.72), point(13.1, side * 0.67, 3.02), point(11.55, side * 0.77, 3.1));
  }
  m.art.quad(BLUE, point(-15.5, 0, 2.65), point(-9, 0, 2.63), point(-12.8, 0, 7.0), point(-14.8, 0, 7.1));
}

/** Generic park planting fills mapped grass unless the airfield is cleared here. */
function airfieldTrees(folder, stage, boundary, groves, trees) {
  const outer = ringsOf(boundary.members).map((ring) => insideOf(ring.map(([lon, lat]) => world.to({ lat, lon }))));
  if (!outer.length) throw new Error("Billy Bishop airport boundary did not close");
  const wooded = groves.map((way) => insideOf(path(way)));
  const planted = trees.map(world.to).filter((point) => outer.some((within) => within(point)));
  const bytes = readFileSync(join(folder, "trees.bin")), output = Buffer.allocUnsafe(bytes.length);
  let end = 0;
  for (let offset = 0; offset < bytes.length; offset += 6) {
    const point = [bytes.readInt16LE(offset) / 2, bytes.readInt16LE(offset + 2) / 2];
    const mapped = () => wooded.some((within) => within(point)) || planted.some(([x, y]) => Math.hypot(x - point[0], y - point[1]) < 0.5);
    if (outer.some((within) => within(point)) && !mapped()) continue;
    bytes.copy(output, end, offset, offset + 6);
    end += 6;
  }
  writeFileSync(join(stage, "trees.bin"), output.subarray(0, end));
  console.log("Generic trees cleared from Billy Bishop airport: " + (bytes.length - end) / 6);
}

const [folder, stage, extract] = process.argv.slice(2);
if (!folder || !stage || !extract) throw new Error("Usage: toronto-airport.mjs PLACE STAGE TORONTO.osm.pbf");
const [ways, boundaries, groves, trees] = readExtract(extract, [
  ['way["aeroway"~"^(runway|taxiway|apron|parking_position)$"]'],
  ['relation["aeroway"="aerodrome"]["iata"="YTZ"]'],
  ['way["natural"="wood"]', 'way["landuse"="forest"]'],
  ['node["natural"="tree"]'],
], [43.619, -79.406, 43.634, -79.387]);
const world = landscape(folder), path = (feature) => feature.geometry.filter(Boolean).map(world.to);
const airport = (id) => {
  const way = ways.find((e) => e.id === id);
  if (!way) throw new Error("Toronto airport extract is missing way " + id);
  return path(way);
};
const runways = [[5687568, "26/08", 45.72], [7769081, "24/06", 30.48]].map(([id, ref, width]) => {
  const line = airport(id);
  return [[line[0], line.at(-1)], ref, width];
});
const aprons = ways.filter((e) => e.tags.aeroway === "apron").map(path);
const taxiways = ways.filter((e) => e.tags.aeroway === "taxiway").map((e) => ({
  path: path(e), width: ({ A: 18, B: 18, C: 15, D: 18, E: 13, F: 12 })[e.tags.ref] ?? 10,
}));
for (const { id, pivot, box } of BOXES) {
  const at = world.spot(pivot), m = world.model(at, box);
  for (const ring of aprons) m.paving(APRON, ring, 0.08);
  for (const taxiway of taxiways) bands(m.paving, TAXI, taxiway.path, taxiway.width, 0.16);
  for (const taxiway of taxiways.filter((t) => t.width >= 12)) bands(m.paving, LINE, taxiway.path, 0.34, 0.26);
  for (const [line, ref, width] of runways) runway(m.paving, line, ref, width);
  for (const stand of [1070689415, 1070689419]) turboprop(m, airport(stand), box);
  await writeArt(stage, {
    id, name: "Billy Bishop Toronto City Airport", building: "r85471", at, open: true, hollow: true, partly: true,
    source: "https://www.openstreetmap.org/relation/85471",
    notes: "Runway centerlines, apron and taxiway alignments are from the December 26, 2026 OpenStreetMap extract. Runway dimensions follow the Port Authority's current airfield layout. Markings and taxiway widths are approximate. Original generic turboprops stand at mapped parking positions. The runway geometry does not include planned construction.",
  }, m.art);
}
airfieldTrees(folder, stage, boundaries[0], groves, trees);
