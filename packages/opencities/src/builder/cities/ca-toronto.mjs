import { readFileSync } from "node:fs";
import sharp from "sharp";
import { area } from "../geo.mjs";
import { getBytes } from "../net.mjs";
import { join } from "../shapes.mjs";

const TERRAIN = "https://ws.geoservices.lrc.gov.on.ca/arcgis5/rest/services/Elevation/Ontario_DTM_LidarDerived/ImageServer/exportImage";
const LAKE = 1206310;
// CGVD2013 elevation of the nearly level harbour samples in the Ontario raster.
const WATER = 74.1;

// High-confidence footprint matches to the 2025 massing layer's LiDAR heights.
// This is a fixed set of existing OSM buildings, excluding towers and construction.
function torontoRoofs(buildings) {
  const heights = JSON.parse(readFileSync(new URL("./data/ca-toronto-heights.json", import.meta.url), "utf8"));
  let added = 0;
  for (const building of buildings) {
    const height = heights[`${building.type[0]}${building.id}`];
    if (height === undefined || building.tags.height || building.tags.building === "construction" || building.tags.construction) continue;
    building.tags.height = String(height);
    building.middle = true;
    added++;
  }
  return added;
}

// Pavement elevations in CGVD2013, sampled from Ontario's 0.5 m surface raster
// down the middle of each Gardiner carriageway from Strachan to near Spadina.
function gardinerSurvey(projection, low) {
  const ways = JSON.parse(readFileSync(new URL("./data/ca-toronto-gardiner.json", import.meta.url), "utf8"));
  return (way, east, north) => {
    const line = ways[way];
    if (!line) return;
    const { lat, lon } = projection.from([east * 2, north * 2]);
    const edge = 0.000004;
    if (lon < line[0][1] - edge || lon > line.at(-1)[1] + edge) return;
    const next = line.findIndex((point) => point[1] >= lon);
    const right = next < 0 ? line.length - 1 : Math.max(1, next);
    const a = line[right - 1], b = line[right];
    const t = Math.max(0, Math.min(1, (lon - a[1]) / (b[1] - a[1])));
    // An edited way must still lie on the carriageway that was surveyed.
    if (Math.abs(lat - (a[0] + (b[0] - a[0]) * t)) > 0.000045) return;
    return a[2] + (b[2] - a[2]) * t - low;
  };
}

async function torontoGround([south, west, north, east], say) {
  // Sample more finely than the scene grid so the builder can interpolate between pixels.
  const size = 401;
  const args = new URLSearchParams({
    bbox: [west, south, east, north].map((value) => value.toFixed(7)).join(","),
    bboxSR: "4326", imageSR: "4326", size: `${size},${size}`, adjustAspectRatio: "false",
    format: "tiff", pixelType: "F32", interpolation: "RSP_BilinearInterpolation",
    renderingRule: JSON.stringify({ rasterFunction: "None" }), f: "image",
  });
  const { data, info } = await sharp(await getBytes(`${TERRAIN}?${args}`, { timeout: 65_000, tries: 2 }))
    .toColourspace("b-w").raw({ depth: "float" }).toBuffer({ resolveWithObject: true });
  if (info.width !== size || info.height !== size || info.channels !== 1) throw new Error("Unexpected Ontario LiDAR raster dimensions.");
  const raster = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const sample = (index) => raster.getFloat32(index * 4, true);
  const valid = (value) => value > 60 && value < 200;
  say("Using Ontario's bare-earth LiDAR for Toronto, with Lake Ontario at the surveyed harbour level.");
  return (lat, lon, fallback) => {
    const x = Math.max(0, Math.min(size - 1.001, (lon - west) * size / (east - west) - 0.5));
    const y = Math.max(0, Math.min(size - 1.001, (north - lat) * size / (north - south) - 0.5));
    const col = Math.floor(x), row = Math.floor(y), left = row * size + col;
    const corners = [sample(left), sample(left + 1), sample(left + size), sample(left + size + 1)];
    // The survey leaves gaps over the lake. The world tiles distinguish that water from land gaps.
    if (!corners.every(valid)) return Math.max(WATER, fallback ?? WATER);
    const u = x - col, v = y - row;
    const top = corners[0] * (1 - u) + corners[1] * u;
    const bottom = corners[2] * (1 - u) + corners[3] * u;
    return Math.max(WATER, top * (1 - v) + bottom * v);
  };
}

// The lake is a water multipolygon rather than an OSM coastline. Use its closed
// shores with land on the left so the lake can continue past the scene's edge.
function lakeShore(ground, line) {
  const lake = ground.find(({ type, id }) => type === "relation" && id === LAKE);
  if (!lake) return [];
  return ["outer", "inner"].flatMap((role) => join(lake.members
    .filter((member) => member.type === "way" && member.role === role)
    .map((member) => line(member.geometry)))
    .filter((ring) => ring.length > 3 && String(ring[0]) === String(ring.at(-1)))
    .map((ring) => (area(ring) > 0) === (role === "inner") ? ring : ring.reverse()));
}

export default {
  box: [43.60, -79.44, 43.69, -79.32],
  ground: torontoGround,
  step: 24,
  lakeShore,
  roofs: torontoRoofs,
  roadSurvey: gardinerSurvey,
  source: {
    name: "City of Toronto",
    license: "Open Government Licence – Toronto",
    url: "https://open.toronto.ca/dataset/3d-massing/",
    used: "Contains information licensed under the Open Government Licence – Toronto. LiDAR heights on matched existing footprints in the 2025 3D Massing dataset, and 2026 massing references for SkyTower and both CIBC Square towers.",
  },
  groundSource: {
    name: "Geospatial Ontario",
    license: "Open Government Licence – Ontario",
    url: "https://data.ontario.ca/en/dataset/ontario-digital-terrain-model-lidar-derived",
    used: "Bare-earth ground heights and LiDAR surface heights on the elevated Gardiner between Strachan and near Spadina",
  },
};
