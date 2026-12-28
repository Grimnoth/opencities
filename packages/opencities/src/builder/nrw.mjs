// Buildings, their roofs, photos from the air and paths of North Rhine-Westphalia, all from the state's survey office (Geobasis NRW) under the Datenlizenz Deutschland Zero 2.0.
// The state's servers refuse connections from many data centers, so run this from a computer at home.
import sharp from "sharp";
import { readHouses } from "./bavaria.mjs";
import { boxOf, fromMercator, inside, METERS, project } from "./geo.mjs";
import { getBytes } from "./net.mjs";

/** Runs a few requests at a time. */
async function inTurn(list, work) {
  const left = [...list];
  await Promise.all(Array.from({ length: 6 }, async () => { for (let q; (q = left.shift()); ) await work(q); }));
}

/** The state's grid is UTM zone 32 (EPSG:25832), in meters east and north, as [longitude, latitude]. */
export const fromGrid = (east, north) => fromMercator(east - 500000, north, 9, 0.9996);
/** The other way round, by closing in on the spot. */
export function toGrid([lon, lat]) {
  let at = [500000, 0];
  for (let i = 0; i < 9; i++) { const [a, b] = fromGrid(...at); at = [at[0] + (lon - a) * METERS * Math.cos((lat * Math.PI) / 180), at[1] + (lat - b) * METERS]; }
  return at;
}

/** The state's own photos from the air, 20 cm sharp. */
export const NRW_PHOTO = {
  at: ([w, s, e, n], size) => `https://www.wms.nrw.de/geobasis/wms_nw_dop?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: "nw_dop_rgb", STYLES: "", CRS: "EPSG:4326", BBOX: [s, w, n, e].join(","), WIDTH: size, HEIGHT: size, FORMAT: "image/jpeg" })}`,
  source: { name: "Geobasis NRW, Digitale Orthophotos (DOP)", license: "Datenlizenz Deutschland Zero 2.0", url: "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0" },
};

/** Square meters. A flat roof this wide shows the photo itself, with its skylights and vents. On a smaller one the photo is only a blur. */
const WIDE = 120;
const MODEL = "https://www.opengeodata.nrw.de/produkte/geobasis/3dg/lod2_gml/lod2_gml";
/** The squares of the state's 3D model that touch a box of [south, west, north, east]: the southwest corner of each, in kilometers east and north. */
export function tilesFor([s, w, n, e]) {
  const [x0, y0, x1, y1] = boxOf([[w, s], [e, s], [e, n], [w, n]].map(toGrid)).map((v) => Math.floor(v / 1000)), out = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push([x, y]);
  return out;
}

/** Every building the state modeled inside a box, with its roof in the color that the photo from the air shows. Masts and wind turbines aren't buildings (51002). */
export async function nrwHouses(box, say = () => {}) {
  const [s, w, n, e] = box, tiles = tilesFor(box), out = [];
  say(`Reading buildings and their roofs from North Rhine-Westphalia's 3D model, ${tiles.length} squares of a kilometer...`);
  await inTurn(tiles, async ([x, y]) => {
    const text = (await getBytes(`${MODEL}/LoD2_32_${x}_${y}_1_NW.gml`, { timeout: 300_000 })).toString("utf8"), houses = readHouses(text, { skip: /_?51002/ }).filter(({ ring }) => { const b = boxOf(ring); return b[0] <= e && b[2] >= w && b[1] <= n && b[3] >= s; });
    if (!houses.length) return;
    const SIZE = 1024, square = boxOf([[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => fromGrid((x + a) * 1000, (y + b) * 1000)));
    const photo = await sharp(await getBytes(NRW_PHOTO.at(square, SIZE), { timeout: 120_000 })).removeAlpha().raw().toBuffer();
    for (const q of houses) out.push([`${x}_${y}`, painted(q, photo, square, SIZE)]);
  });
  // The squares arrive in any order, and the same map should come out every time.
  return out.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, q]) => q);
}

const CLAY = ["#7a4636", "#8d5140", "#a05d48", "#b06b53"], BROWN = ["#54463f", "#69564c", "#80695c", "#988172"], GRAY = ["#3d4146", "#505458", "#676a6d", "#808284", "#9c9c99", "#bdbdb8"];
/** A color between those of a list, from its start at 0 to its end at 1, in a few dozen steps, so the houses of a street differ as much as they do in the photo. */
const between = (list, t) => { const k = Math.round(Math.min(1, Math.max(0, t)) * (list.length - 1) * 6) / 6, i = Math.min(list.length - 2, Math.floor(k)), rgb = (c) => [1, 3, 5].map((j) => parseInt(c.slice(j, j + 2), 16)), b = rgb(list[i + 1]); return "#" + rgb(list[i]).map((v, j) => Math.round(v + (b[j] - v) * (k - i)).toString(16).padStart(2, "0")).join(""); };
/** The color of a roof, from its pixels in the photo: clay tiles, brown ones, or gray, in calm shades. The sunny side shows what it is made of, because shade is blue. The whole roof shows how bright it is. */
export function roofColor(pixels) {
  const light = (q) => (q[0] + q[1] + q[2]) / 3, seen = [...pixels].sort((a, b) => light(a) - light(b)), mean = (list) => [0, 1, 2].map((k) => list.reduce((s, q) => s + q[k], 0) / list.length);
  // Skylights and solar panels shine, so the very brightest are left out.
  const [r, g, b] = mean(seen.slice(Math.floor(seen.length * 0.55), Math.max(Math.floor(seen.length * 0.55) + 1, Math.ceil(seen.length * 0.95)))), all = light(mean(seen));
  const red = seen.filter((q) => light(q) > 60 && q[0] > q[1] * 1.15 && q[0] > q[2] * 1.2).length > seen.length * 0.3 || (r > g * 1.11 && r > b * 1.18);
  const [list, low, high] = red ? [CLAY, 65, 150] : r > g * 1.03 && r > b * 1.08 ? [BROWN, 55, 150] : [GRAY, 45, 200];
  return between(list, (all - low) / (high - low));
}

/** Gives a house the color of its roof, slope by slope. */
function painted(q, photo, [w, s, e, n], size) {
  const ring = q.ring.map(([lon, lat]) => [((lon - w) / (e - w)) * size, ((n - lat) / (n - s)) * size]), [x0, y0, x1, y1] = boxOf(ring), all = [], seen = [];
  const at = (x, y) => { const k = (y * size + x) * 3; return [photo[k], photo[k + 1], photo[k + 2]]; };
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(size, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(size, x1); x++) {
    const p = [x + 0.5, y + 0.5];
    if (!inside(p, ring)) continue;
    all.push(at(x, y));
    // Walls, gutters and the shade beside them are left out where there is enough else.
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => inside([p[0] + a, p[1] + b], ring))) seen.push(at(x, y));
  }
  if (!all.length) return q;
  const paint = { "roof:colour": roofColor(seen.length >= 6 ? seen : all) }, on = (roof, wide) => (!roof["roof:shape"] && wide > WIDE ? roof : { ...roof, ...paint });
  return { ...q, roof: on(q.roof, all.length), ...(q.faces && { faces: q.faces.map((f) => ({ ...f, roof: on(f.roof, f.wide || all.length) })) }) };
}

const REGISTER = "https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht", PIECE = 4000;
/** The question for the areas that the land register calls paths, inside a box of [west, south, east, north] on the state's grid. The service takes no list in pages, so each box is small. */
export const pathsQuery = ([w, s, e, n]) => `<?xml version="1.0" encoding="UTF-8"?><wfs:GetFeature service="WFS" version="2.0.0" xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:fes="http://www.opengis.net/fes/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:ave="http://repository.gdi-de.org/schemas/adv/produkt/alkis-vereinfacht/2.0"><wfs:Query typeNames="ave:Nutzung"><fes:Filter><fes:And><fes:BBOX><fes:ValueReference>ave:geometrie</fes:ValueReference><gml:Envelope srsName="urn:ogc:def:crs:EPSG::25832"><gml:lowerCorner>${w} ${s}</gml:lowerCorner><gml:upperCorner>${e} ${n}</gml:upperCorner></gml:Envelope></fes:BBOX><fes:PropertyIsEqualTo><fes:ValueReference>ave:nutzart</fes:ValueReference><fes:Literal>Weg</fes:Literal></fes:PropertyIsEqualTo></fes:And></fes:Filter></wfs:Query></wfs:GetFeature>`;

/** The paths in one answer, by their number in the register: each is a list of rings of [longitude, latitude] corners, the outer one first. The strips of grass beside a path have a note of their own (`bez`) and are left out. */
export function readPaths(gml) {
  const out = new Map();
  for (const [, one] of gml.matchAll(/<(?:\w+:)?Nutzung\b([\s\S]*?)<\/(?:\w+:)?Nutzung>/g)) {
    const id = one.match(/<(?:\w+:)?oid>([^<]+)/)?.[1];
    if (!id || /<(?:\w+:)?bez>/.test(one)) continue;
    [...one.matchAll(/<gml:Polygon\b[\s\S]*?<\/gml:Polygon>/g)].forEach(([shape], i) => out.set(`${id} ${i}`, [...shape.matchAll(/<gml:posList[^>]*>([^<]+)/g)].map(([, list]) => {
      const n = list.trim().split(/\s+/).map(Number);
      return Array.from({ length: n.length >> 1 }, (_, k) => fromGrid(n[k * 2], n[k * 2 + 1]));
    })));
  }
  return out;
}

/** Every path within `half` meters of a place's center, to each side, as rings of points in half meters east and north of it. Farm tracks and footways are too narrow to see in a photo of a whole town, so they are painted into it. */
export async function nrwPaths([lat, lon], half) {
  const p = project([lat, lon]), h = half * 2, corner = [[-h, -h], [h, -h], [h, h], [-h, h]].map((q) => { const c = p.from(q); return toGrid([c.lon, c.lat]); }), [w, s, e, n] = boxOf(corner), boxes = [], all = new Map();
  for (let x = Math.floor(w / PIECE) * PIECE; x < e; x += PIECE) for (let y = Math.floor(s / PIECE) * PIECE; y < n; y += PIECE) boxes.push([x, y, x + PIECE, y + PIECE]);
  await inTurn(boxes, async (box) => { for (const [id, rings] of readPaths((await getBytes(REGISTER, { body: pathsQuery(box), type: "text/xml; charset=utf-8", timeout: 120_000 })).toString("utf8"))) all.set(id, rings); });
  return [...all].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, rings]) => rings.map((r) => r.flatMap(([x, y]) => p.to({ lat: y, lon: x }))));
}
