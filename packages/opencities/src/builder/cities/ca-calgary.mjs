import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { above, canada, heights, HRDEM } from "../canada.mjs";
import { decksIn } from "../england.mjs";
import { METERS } from "../geo.mjs";
import { remeasured, trusted, withoutTrees } from "../lidarbc.mjs";
import { cacheDir, getBytes, getJson } from "../net.mjs";
import { speciesShape } from "../plants.mjs";
import { fitRoofs } from "../prague.mjs";
import { EMPTY, lowered, treesIn } from "../scotland.mjs";
import { CONE, ROUND } from "../../engine/tree-shapes.mjs";
import { bases } from "./ca-montreal.mjs";

// Calgary. Two sources are joined here, because each lacks what the other has:
// - The national mosaic has a survey of October 2020, with the ground, the trees and the bridges. It cuts the tops off the tallest towers: The Bow is 50 m too low in it.
// - The City's own 3D models of its buildings came out in April 2025. They have whole towers, and buildings that were still bare ground in 2020.
// The Bow and the Elbow lie about 100 m below the edges of the plateau, so the ground heights are kept.
// `MOVED` was measured on the walls of 5,014 buildings spread over the map. By neighborhood it runs from 1.13 to 1.33 m west and from 0.25 to 0.75 m north, for both sources.
const BOX = [50.98, -114.16, 51.11, -113.97], MOVED = [-1.25, 0.5], MODELS_MOVED = [-1.25, 0.6], scan = canada({ moved: MOVED });
const MODELS = "https://data.calgary.ca/resource/cchr-krqg.json", LICENSE = { license: "Open Government Licence – City of Calgary", notice: "Contains information licensed under the Open Government Licence – City of Calgary." };
const roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };

/** The faces of one of the City's models. Each is a list of edges, which come as text: "MULTILINESTRING Z ((lon lat up,lon lat up),(...))". */
export const facesOf = (text) => text.split("MULTILINESTRING").slice(1).map((face) => Array.from(face.matchAll(/\(([-\d.]+) ([-\d.]+) ([-\d.]+),\s*([-\d.]+) ([-\d.]+) ([-\d.]+)\)/g), (m) => m.slice(1).map(Number)));

/** Draws one face of a model on a square meter grid of heights in decimeters above the sea. A higher face wins, so the roof stays and the floor below it doesn't. Walls are left out. Edges are [x, y, up, x, y, up] in meters from the middle of the grid. */
export function draw(up, n, half, edges) {
  if (edges.length < 3) return;
  // The flat plane through the edges, by Newell's method. It holds for any corner count and for faces with holes.
  let [a, b, c, mx, my, mz] = [0, 0, 0, 0, 0, 0], [low, high] = [Infinity, -Infinity];
  const [ox, oy, oz] = edges[0];
  for (const [x0, y0, z0, x1, y1, z1] of edges) {
    a += (y0 - y1) * (z0 + z1 - 2 * oz); b += (z0 - z1) * (x0 + x1 - 2 * ox); c += (x0 - x1) * (y0 + y1 - 2 * oy);
    mx += x0; my += y0; mz += z0; low = Math.min(low, z0, z1); high = Math.max(high, z0, z1);
  }
  if (Math.abs(c) < 0.05 * Math.hypot(a, b, c)) return;
  mx /= edges.length; my /= edges.length; mz /= edges.length;
  const ys = edges.flatMap((e) => [e[1], e[4]]);
  for (let r = Math.max(0, Math.floor(half - Math.max(...ys))); r <= Math.min(n - 1, Math.ceil(half - Math.min(...ys))); r++) {
    const y = half - r - 0.5, cross = [];
    for (const [x0, y0, , x1, y1] of edges) if (y0 > y !== y1 > y) cross.push(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0));
    cross.sort((p, q) => p - q);
    for (let k = 0; k + 1 < cross.length; k += 2) for (let i = Math.max(0, Math.ceil(cross[k] + half - 0.5)); i <= Math.min(n - 1, Math.floor(cross[k + 1] + half - 0.5)); i++) {
      const z = Math.round(Math.min(high, Math.max(low, mz - (a * (i + 0.5 - half - mx) + b * (y - my)) / c)) * 10);
      if (z > up[r * n + i]) up[r * n + i] = z;
    }
  }
}

/** The roofs of the City's models and the ground at the foot of each, on the same grid as the national scan. Kept on disk, because it takes a few minutes to read. */
async function models(center, half, say = () => {}) {
  const n = half * 2, file = join(cacheDir, `calgary-${createHash("sha256").update(JSON.stringify([center, half, MODELS_MOVED])).digest("hex").slice(0, 20)}.bin`);
  if (existsSync(file)) { const all = readFileSync(file); return { top: new Int16Array(all.buffer, all.byteOffset, n * n), foot: new Int16Array(all.buffer, all.byteOffset + n * n * 2, n * n) }; }
  say("Reading the City of Calgary's 3D models of its buildings...");
  const both = new Int16Array(n * n * 2).fill(EMPTY), top = both.subarray(0, n * n), foot = both.subarray(n * n), kx = METERS * Math.cos((center[0] * Math.PI) / 180), edge = half + 300;
  // The City's grid counts meters east and north from the equator at 114° west.
  const east = (center[1] + 114) * kx, north = NORTH + (center[0] - 51.05) * 111260, within = (k, v) => `${k} between '${Math.round(v - edge)}' and '${Math.round(v + edge)}'`;
  for (let at = 0; ; at += 1000) {
    const page = JSON.parse((await getBytes(`${MODELS}?${new URLSearchParams({ $select: "struct_id,grd_elev_min_z,polygon", $where: `${within("rooftop_elev_x", east)} and ${within("rooftop_elev_y", north)}`, $order: "struct_id", $limit: 1000, $offset: at })}`)).toString("utf8"));
    if (!Array.isArray(page) || (page.length && !page.some((b) => b.polygon))) throw new Error("Calgary's 3D models came back in another form");
    for (const b of page) {
      const own = new Set(), level = Math.round(parseFloat(b.grd_elev_min_z) * 10);
      for (const face of facesOf(b.polygon ?? "")) {
        const edges = face.map(([lon0, lat0, z0, lon1, lat1, z1]) => [(lon0 - center[1]) * kx + MODELS_MOVED[0], (lat0 - center[0]) * METERS + MODELS_MOVED[1], z0, (lon1 - center[1]) * kx + MODELS_MOVED[0], (lat1 - center[0]) * METERS + MODELS_MOVED[1], z1]);
        draw(top, n, half, edges);
        if (level > 0) draw(foot, n, half, edges.map(([x0, y0, , x1, y1]) => [x0, y0, level / 10, x1, y1, level / 10]));
        own.add(face);
      }
    }
    if (page.length < 1000) break;
  }
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.from(both.buffer));
  return { top, foot };
}
/** How far north of the equator 51.05° is on the City's grid, in meters. */
const NORTH = 5657078;

/** What stands above the ground, in decimeters: the City's models where there are any, and the national scan elsewhere. */
export function joined(up, ground, { top, foot }) {
  const out = Int16Array.from(up);
  for (let k = 0; k < out.length; k++) {
    if (top[k] === EMPTY) continue;
    // A pit was open in 2020 where some of the towers stand now, so the ground is never taken from below the foot of the model.
    const base = foot[k] === EMPTY ? ground[k] : ground[k] === EMPTY || ground[k] < foot[k] - 15 ? foot[k] : ground[k];
    if (base !== EMPTY) out[k] = Math.max(0, top[k] - base);
  }
  return out;
}

/** Buildings whose height or floors on the map are plainly wrong. They were mapped before the City's models were made, so the models give their height: 505 3 Street SW, the consulate on 6 Avenue SW, The Pillars and Baker House Annex. */
const WRONG = new Set([127717964, 183371630, 503866209, 500295659]);
/** Published heights in meters, by map id. Two Park Central and Arris West are newer than the models. The place's SOURCES.md says where each is from. */
const KNOWN = new Map([[1066612831, 132.9], [21113398, 142], [272175080, 86.3]]);
const cornersOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean);
const midOf = (ring) => ring.reduce((s, p) => [s[0] + p.lat / ring.length, s[1] + p.lon / ring.length], [0, 0]);
/** Makes the highest part of a building as tall as its published height, and its lower parts in proportion. `sections` are the ones that mappers drew. */
export function published(buildings, sections, heights = KNOWN) {
  for (const b of buildings) {
    const tall = heights.get(b.id), ring = cornersOf(b);
    if (!tall || !ring.length) continue;
    const inside = ([lat, lon]) => ring.reduce((c, p, i) => { const q = ring[(i || ring.length) - 1]; return p.lat > lat !== q.lat > lat && lon < ((q.lon - p.lon) * (lat - p.lat)) / (q.lat - p.lat) + p.lon ? !c : c; }, false);
    const own = sections.filter((s) => { const r = cornersOf(s); return r.length && inside(midOf(r)); }), up = (s) => parseFloat(s.tags.height) || (parseFloat(s.tags["building:levels"]) || 0) * 3.4, most = Math.max(0, ...own.map(up));
    b.tags.height = String(tall);
    delete b.official;
    if (most) for (const s of own) if (up(s)) s.tags.height = ((up(s) / most) * tall).toFixed(1);
  }
}

let kept;
const around = ([s, w, n, e]) => ({ center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) + 40 });
async function grid(center, half, say) {
  const key = `${center} ${half}`;
  if (kept?.key !== key) kept = { key, got: (async () => { const { up, n } = await above(center, half, MOVED); return { up: joined(up, (await heights("ground", center, half, MOVED)).up, await models(center, half, say)), n, half, center }; })() };
  return kept.got;
}

async function roofs(buildings, box, options) {
  const { drawn = [], say = () => {} } = options, { half } = around(box), all = await grid(options.center, half, say);
  for (const b of buildings) if (WRONG.has(b.id)) { delete b.tags.height; delete b.tags["building:levels"]; }
  remeasured(drawn, all);
  const back = trusted(buildings, all), fitted = lowered(buildings, fitRoofs(buildings, { ...all, drawn, say, paint: () => "", whose: "City's models and the laser scan", newer: true, stepped: true }));
  back(fitted.sections);
  const sections = bases(buildings, withoutTrees(fitted.sections, buildings, all), { ...all, drawn });
  published(buildings, [...new Set([...drawn, ...sections])]);
  return { ...fitted, sections };
}

/** How high raised roads stand, from the national scan. */
async function bridges(box) {
  const { center, half } = around(box), n = half * 2, ground = await heights("ground", center, half, MOVED), top = await heights("top", center, half, MOVED), kx = METERS * Math.cos((center[0] * Math.PI) / 180), at = decksIn(ground, top, { half, low: 0 });
  return (lat, lon, expected) => {
    const east = (lon - center[1]) * kx, north = (lat - center[0]) * METERS, up = at(east, north, expected);
    if (up !== null) return up;
    // The survey takes some flyovers for ground. One shows by the road or river well below it, close by.
    const c = Math.floor(east + half), r = Math.floor(half - north), v = top.up[r * n + c];
    if (!(c >= 24 && r >= 24 && c < n - 24 && r < n - 24) || v === EMPTY || Math.abs(v - ground.up[r * n + c]) > 10) return null;
    for (let j = r - 24; j <= r + 24; j += 3) for (let i = c - 24; i <= c + 24; i += 3) if (ground.up[j * n + i] !== EMPTY && v - ground.up[j * n + i] > 35) return v / 10;
    return null;
  };
}

const TREES = "https://data.calgary.ca/resource/tfs4-3wwa.json";
/** The City's own list of the trees along its streets and in its parks, with the species of each. Stumps and empty spots are in it too. */
async function cityList() {
  const out = [];
  for (let at = 0; ; at += 50000) {
    const page = await getJson(`${TREES}?${new URLSearchParams({ $select: "genus,species,cultivar,point", $where: `asset_type='TREE' and within_box(point,${BOX[2]},${BOX[1]},${BOX[0]},${BOX[3]})`, $order: "wam_id", $limit: 50000, $offset: at })}`);
    if (!Array.isArray(page)) throw new Error("Calgary's list of trees came back in another form");
    for (const { genus = "", species = "", cultivar, point } of page) if (point && genus) out.push({ lat: point.coordinates[1], lon: point.coordinates[0], shape: speciesShape(`${genus[0]}${genus.slice(1).toLowerCase()} ${species.toLowerCase()}${cultivar ? ` '${cultivar}'` : ""}`.trim()) });
    if (page.length < 50000) return out;
  }
}

export default {
  box: BOX, mostTrees: 60000, ground: scan.ground, whole: true, step: 16, hilly: true, joins: true, roofs, bridges,
  source: { ...HRDEM, used: "Bare ground, bridges, trees, and roofs that the City has no model of, from the survey of October 2020" },
  trees: { source: { name: "City of Calgary, 3D Buildings – Citywide, edited by OpenCities", ...LICENSE, url: "https://data.calgary.ca/Base-Maps/3D-Buildings-Citywide/cchr-krqg", used: "Heights and shapes of roofs" }, read: async (box) => { const { center, half } = around(box); return treesIn(await grid(center, half), center, { most: 60000 }).map((t, k) => ({ ...t, shape: roll(k * 7 + 3) < 0.2 ? CONE : ROUND })); }, every: true },
  survey: { source: { name: "City of Calgary, Public Trees", ...LICENSE, url: "https://data.calgary.ca/Environment/Public-Trees/tfs4-3wwa", used: "Species of the trees that the City looks after, matched to treetops" }, read: cityList },
};
