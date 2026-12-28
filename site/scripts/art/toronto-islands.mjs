// Gibraltar Point Lighthouse and the Centre Island gardens and ferry landing.
// Run: node site/scripts/art/toronto-islands.mjs places/ca/toronto .cache/toronto-landmarks/islands .cache/Toronto.osm.pbf
// Original geometry from open map outlines and the Toronto Public Library's dimensions.
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { landscape, strip, writeArt } from "./toronto-islands-terrain.mjs";
import { round } from "./tools.mjs";

const STONE = "stone #a5a093";
const CAP = "stone #b6b0a1";
const DOOR = "paint #8b3732";
const IRON = "metal #92352c";
const ROOF = "metal #77342d";
const GLASS = "glass #5e7679";
const FRAME = "paint #694e41";
const SHADE = "paint #323038";
const PATH = "paint #c3b69a";
const SOIL = "paint #5d523e";
const LEAF = "paint #46654a";
const WATER = "paint #639ab0";
const PALETTE = ["paint #b95e71", "paint #d58a68", "paint #a983aa", "paint #e0bc63", "paint #ddd4bd"];
const MALL_GARDENS = new Set([
  176785909, 176785910, 176785911, 176785914, 176785915, 176785916, 176785917, 176785918,
  176785919, 176785920, 176785922, 176785923, 176785924, 176785925, 892091357, 892091358,
  892092327, 892092328, 892092329, 892092330, 892092331, 892092332, 892092333, 892092334,
  892092335, 892092336, 892092337, 892092338, 892092339, 892092340,
]);
const LANDING_GARDENS = new Set([892182911, 892182913, 892182915, 892924709, 939351100]);
const HEDGES = new Set([176785926, 176785927, 892091350, 892091352]);
const MALL_PATHS = [7779123, 192960564, 7779157];
const FOUNTAINS = [42467934, 42467937, 42467938];
const TPL = "https://tpl.ca/blogs/post/gibraltar-point-lighthouse-history-old-pictures/";

const middle = (ring) => [0, 1].map((axis) => ring.reduce((sum, p) => sum + p[axis], 0) / ring.length);
const inside = ([x, y], ring) => {
  let across = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) across = !across;
  }
  return across;
};

function lightTower(world, ring, at, detailed) {
  const { art, vertex } = world.model(at), origin = middle(ring), low = world.ground(origin);
  const p = ([x, y], height, scale = 1) => vertex([origin[0] + (x - origin[0]) * scale, origin[1] + (y - origin[1]) * scale], low + height);
  const band = (material, bottom, top, a, b) => art.skin(material, [
    ring.map((q) => p(q, bottom, a)), ring.map((q) => p(q, top, b)),
  ]);
  const faces = detailed ? 18 : 8;
  const roundAt = (radius, height) => round(radius, height, faces).map(([x, h, z]) => vertex([origin[0] + x, origin[1] - z], low + h));
  const daylight = ([along, side], height) => vertex([origin[0] + along, origin[1] + side], low + height);

  // The stonework rises 64 ft. The historic red steel lantern and vane reach 82 ft.
  band(CAP, -0.45, 0.48, 1.04, 1.04);
  band(STONE, 0.48, 18.91, 1.0, 0.69);
  band(CAP, 18.91, 19.51, 0.7, 0.78);
  band(IRON, 19.51, 19.84, 0.77, 0.76);
  art.skin(IRON, [roundAt(1.53, 19.84), roundAt(1.53, 20.34)]);
  art.skin(GLASS, [roundAt(1.34, 20.34), roundAt(1.30, 22.6)]);
  art.skin(IRON, [roundAt(1.30, 22.58), roundAt(1.64, 22.7)]);
  art.skin(ROOF, [roundAt(1.57, 22.71), roundAt(0.76, 23.57), roundAt(0.14, 24.12)]);
  art.bar(IRON, daylight([0, 0], 24.11), daylight([0, 0], 24.99), 0.12);
  art.bar(IRON, daylight([-0.51, 0], 24.68), daylight([0.53, 0], 24.68), 0.1);

  // Original low relief panels follow the tower faces and show the red door and its small windows.
  const walls = ring.map((a, i) => [a, ring[(i + 1) % ring.length]]).sort((a, b) => middle(a)[1] - middle(b)[1]);
  function inset([a, b], material, width, bottom, top, offset = 0) {
    const [x, y] = middle([a, b]), length = Math.hypot(b[0] - a[0], b[1] - a[1]), normal = [(x - origin[0]) / length, (y - origin[1]) / length];
    const along = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    const at = (side, up) => {
      const scaled = 1 - 0.31 * Math.max(0, up - 0.48) / 18.43;
      const q = [0, 1].map((axis) => origin[axis] + (middle([a, b])[axis] - origin[axis]) * scaled + (side + offset) * along[axis] + normal[axis] * 0.12);
      return vertex(q, low + up);
    };
    art.quad(material, at(-width / 2, bottom), at(width / 2, bottom), at(width / 2, top), at(-width / 2, top));
  }
  inset(walls[0], FRAME, 1.5, 0.82, 3.38);
  inset(walls[0], DOOR, 1.34, 0.84, 3.24);
  inset(walls[1], SHADE, 0.7, 11.7, 12.95);
  inset(walls[2], SHADE, 0.7, 15.25, 16.55);
  if (detailed) {
    const rail = roundAt(2.12, 20.72), bottom = roundAt(2.12, 19.82);
    rail.forEach((q, i) => {
      art.bar(IRON, bottom[i], q, 0.058);
      art.bar(IRON, q, rail[(i + 1) % rail.length], 0.052);
    });
    const glassBottom = roundAt(1.35, 20.32), glassTop = roundAt(1.33, 22.63);
    glassBottom.forEach((q, i) => art.bar(IRON, q, glassTop[i], 0.075));
    band(IRON, 19.59, 19.79, 0.84, 0.84);
  }
  return art;
}

function plants(m, ring, seed) {
  m.paving(SOIL, ring, 0.04);
  const east = ring.map(([x]) => x), north = ring.map(([, y]) => y);
  const west = Math.min(...east), south = Math.min(...north), right = Math.max(...east), top = Math.max(...north);
  const spacing = Math.max(0.75, Math.sqrt((right - west) * (top - south) / 42));
  const spread = Math.min(0.76, spacing * 0.56);
  let index = 0;
  for (let x = west + spacing / 2; x < right; x += spacing) {
    for (let y = south + spacing / 2; y < top; y += spacing) {
      const leaves = [[x - spread, y - 0.27], [x + spread, y - 0.27], [x, y + 0.33]];
      if (!leaves.every((point) => inside(point, ring))) continue;
      const lift = m.pavingUp([x, y], 0.2), color = PALETTE[(seed * 31 + index++) % PALETTE.length];
      m.art.tri(color, ...leaves.map((point, i) => m.vertex(point, lift + 0.21 * i)));
    }
  }
}

function bands(draw, material, line, width, lift) {
  line.slice(1).forEach((point, i) => draw(material, strip(line[i], point, width), lift));
}

function fountain(m, ring) {
  // The mapped outlines are the inside of the bowls. Concrete surround and subdued water are separated by height.
  m.paving(CAP, ring, 0.22);
  const origin = middle(ring), inner = ring.map((p) => p.map((v, i) => origin[i] + (v - origin[i]) * 0.88));
  m.paving(WATER, inner, 0.34);
  const base = m.pavingUp(origin, 0.38);
  const top = origin.map((v, axis) => v + (axis ? 0.05 : 0.03));
  m.art.bar("paint #d1e0db", m.vertex(origin, base), m.vertex(top, base + 1.08), 0.095);
}

const [folder, stage, extract] = process.argv.slice(2);
if (!folder || !stage || !extract) throw new Error("Usage: toronto-islands.mjs PLACE STAGE TORONTO.osm.pbf");
const world = landscape(folder);
const [ways] = readExtract(extract, [[
  'way["man_made"="lighthouse"]', 'way["leisure"="garden"]', 'way["barrier"="hedge"]',
  'way["amenity"="fountain"]', 'way["highway"="pedestrian"]', 'way["route"="ferry"]',
]], [43.612, -79.386, 43.634, -79.356]);
const index = new Map(ways.map((e) => [e.id, e]));
const path = (id) => {
  const way = index.get(id);
  if (!way) throw new Error("Toronto Islands extract is missing way " + id);
  return way.geometry.filter(Boolean).map(world.to);
};
function outline(id) {
  const ring = path(id);
  if (ring.at(-1).every((v, i) => v === ring[0][i])) ring.pop();
  const twice = ring.reduce((sum, [x, y], i) => {
    const [a, b] = ring[(i + 1) % ring.length];
    return sum + x * b - y * a;
  }, 0);
  return twice < 0 ? ring.reverse() : ring;
}

const towerRing = outline(892934946), towerAt = world.spot(middle(towerRing));
await writeArt(stage, {
  id: "gibraltar-point-lighthouse", name: "Gibraltar Point Lighthouse", building: "w892934946", at: towerAt,
  source: TPL,
  notes: "Original model of the 1808 lighthouse based on the mapped hexagonal footprint, the Toronto Public Library's 19.51 m stonework and 24.99 m vane heights, and the historic steel lantern. Door placement, detailing and intermediate dimensions are approximate.",
}, lightTower(world, towerRing, towerAt, false), lightTower(world, towerRing, towerAt, true));

const mallId = "centre-island-formal-mall", mallAt = [43.618829, -79.374986], mall = world.model(mallAt);
for (const bed of MALL_GARDENS) plants(mall, outline(bed), bed);
for (const walkway of MALL_PATHS) bands(mall.paving, PATH, path(walkway), 4.0, 0.06);
for (const hedge of HEDGES) {
  const line = path(hedge);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], [ax, bx] = [a, b].map((p) => mall.pavingUp(p, 0.52));
    mall.art.bar(LEAF, mall.vertex(a, ax), mall.vertex(b, bx), 0.9, 0.72);
  }
}
for (const id of FOUNTAINS) fountain(mall, outline(id));
await writeArt(stage, {
  id: mallId, name: "Centre Island Formal Mall", building: "w7779123", at: mallAt, open: true, hollow: true, partly: true,
  source: "https://www.openstreetmap.org/way/7779123",
  notes: "The avenue, flower beds, hedges and fountains at Centre Island use OpenStreetMap outlines and the City of Toronto's park guide. Plant colors, the paving and water ornament are illustrative.",
}, mall.art);

const landingId = "centre-island-landing-gardens", landingAt = [43.62211, -79.37842], landing = world.model(landingAt);
for (const bed of LANDING_GARDENS) plants(landing, outline(bed), bed);
for (const approach of [42709133, 42709134]) bands(landing.paving, PATH, path(approach), 3.8, 0.06);
// A simple double-ended island ferry sits parallel to the mapped berth approach.
const [dock, arrival] = path(10427160), delta = [arrival[0] - dock[0], arrival[1] - dock[1]], length = Math.hypot(...delta);
const ahead = delta.map((v) => v / length), across = [-ahead[1], ahead[0]], centre = dock.map((v, i) => v + ahead[i] * 23);
const vesselRing = [[-16, -2.8], [-12, -5], [12, -5], [16, -2.8], [16, 2.8], [12, 5], [-12, 5], [-16, 2.8]];
// The gridded elevation feathers the shoreline into the berth. Keep the siding visible above that slope.
const waterline = Math.max(0, world.ground(centre) - 0.4);
const deck = (ring, up) => ring.map(([a, b]) => landing.vertex(centre.map((v, i) => v + ahead[i] * a + across[i] * b), waterline + up));
landing.art.skin("paint #385c4c", [deck(vesselRing.map(([x, y]) => [x * 0.9, y * 0.82]), -0.75), deck(vesselRing, 0.75)]);
const cabin = [[-11.8, -3.45], [11.8, -3.45], [11.8, 3.45], [-11.8, 3.45]];
landing.art.skin("paint #e6e2d3", [deck(cabin, 0.75), deck(cabin, 2.75)]);
landing.art.skin("paint #477360", [deck(vesselRing.map(([x, y]) => [x * 0.81, y * 0.84]), 2.77), deck(vesselRing.map(([x, y]) => [x * 0.8, y * 0.84]), 3.01)]);
for (const side of [-1, 1]) for (let x = -9.8; x < 10; x += 2.3) {
  landing.art.quad("paint #455759", ...[deck([[x, side * 3.49], [x + 1.15, side * 3.49]], 1.5), deck([[x + 1.15, side * 3.49], [x, side * 3.49]], 2.23)].flat());
}
landing.art.skin("paint #e4dfcb", [deck([[-2.7, -1.65], [2.7, -1.65], [2.7, 1.65], [-2.7, 1.65]], 3.0), deck([[-2.7, -1.65], [2.7, -1.65], [2.7, 1.65], [-2.7, 1.65]], 4.75)]);
await writeArt(stage, {
  id: landingId, name: "Centre Island Ferry Terminal", building: "w1175136270", at: landingAt, open: true, hollow: true, partly: true,
  source: "https://www.openstreetmap.org/way/1175136270",
  notes: "The mapped arrival gardens and ferry berth use OpenStreetMap geometry. An original illustrative ferry is placed on the mapped Centre Island approach. Flower colors, paving, and vessel finish are approximate.",
}, landing.art);
