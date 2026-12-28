// Simple massing of One Bloor West at its topped-out December 2026 height.
// node site/scripts/art/toronto-one-bloor-west.mjs .cache/Toronto.osm.pbf .cache/one-bloor-west.glb
import { writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { project, simplify, tidy } from "../../../packages/opencities/src/builder/geo.mjs";
import { glb, shape } from "./tools.mjs";

const [extract, output] = process.argv.slice(2);
if (!extract || !output) throw new Error("Give the Toronto .osm.pbf extract and the output .glb path.");

// OpenStreetMap way 1384489351 supplies the site, and ways 1384489326–1384489348 its parts.
// https://www.openstreetmap.org/way/1384489351
// https://www.skyscrapercenter.com/building/one-bloor-west/18879 (308.6 m, architecturally topped out)
// Keep the podium, shaft, setbacks and capped exposed crown as plain solids.
const AT = [43.669869, -79.387001];
const MAP_ID = 1384489351;
const PART_START = 1384489326;
const PART_END = 1384489342;
const [nearby] = readExtract(extract, [['way["building"]', 'way["building:part"]']], [43.6694, -79.3875, 43.6702, -79.3866]);
const parts = nearby.filter(({ id }) => id >= PART_START && id <= PART_END);
if (!nearby.some(({ id }) => id === MAP_ID) || parts.length !== PART_END - PART_START + 1) throw new Error("The extract is missing One Bloor West's mapped parts.");

const shell = shape();
const { exact } = project(AT);
const toMeters = (point) => exact(point).map((value) => value / 2);
const local = ([east, north], up) => [east, up, -north];
const crownColor = "paint #777374";
const slabColor = "paint #aaa7a1";
const shaftColor = "paint #878582";
const setbackColor = "paint #7d7a76";
const component = parts.map(({ id, tags, geometry }) => ({
  id,
  tags,
  outline: tidy(simplify(geometry.filter(Boolean).map(toMeters), 1.25)),
  bottom: Number(tags.min_height ?? 0),
  top: Number(tags.height),
}));
if (component.some(({ outline, bottom, top }) => !outline || !Number.isFinite(bottom) || !Number.isFinite(top) || top <= bottom)) throw new Error("A required One Bloor West footprint or height is incomplete.");

function extrude(outline, bottom, top, material, roof = material) {
  const low = outline.map((point) => local(point, bottom));
  const high = outline.map((point) => local(point, top));
  shell.skin(material, [low, high], { cap: false });
  const faces = ShapeUtils.triangulateShape(outline.map(([x, y]) => new Vector2(x, y)), []);
  for (const [a, b, c] of faces) {
    const [ax, ay] = outline[a], [bx, by] = outline[b], [cx, cy] = outline[c];
    const ccw = (bx - ax) * (cy - ay) > (by - ay) * (cx - ax);
    const [u, v] = ccw ? [b, c] : [c, b];
    shell.tri(roof, high[a], high[u], high[v]);
    shell.tri(material, low[a], low[v], low[u]);
  }
}

const materialOf = ({ "building:material": surface, "building:colour": color }) => {
  if (surface === "brick") return "paint #876e64";
  if (surface === "glass") return shaftColor;
  return color === "black" ? setbackColor : slabColor;
};

for (const { id, outline, bottom, top, tags } of component) {
  const crown = id === 1384489327 || id === 1384489328;
  const material = crown ? crownColor : materialOf(tags);
  extrude(outline, bottom, top, material, tags["roof:colour"] ? slabColor : material);
}

writeFileSync(output, glb(shell));
const triangles = [...shell.sets.values()].reduce((sum, positions) => sum + positions.length / 9, 0);
console.log(`One Bloor West: ${triangles} triangles at ${AT.join(", ")}, ${Math.max(...parts.map(({ tags }) => Number(tags.height)))} m.`);
