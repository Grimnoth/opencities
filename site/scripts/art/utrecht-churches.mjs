// Draws Utrecht's old churches from 3DBAG's roof planes, because the map has each as one block with a flat top.
//   node site/scripts/art/utrecht-churches.mjs
// Writes places/nl/utrecht/buildings/<map id>.json. Every plane becomes a section with a sloping roof. Spires that 3DBAG leaves out come from the laser scan AHN4. Run "npm run new" first, because the outlines come from the map.
import fs from "node:fs";
import { dutchBuildings, fromGrid, toGrid } from "../../../packages/opencities/src/builder/netherlands.mjs";

const PLACE = new URL("../../../places/nl/utrecht/", import.meta.url), { scene, place } = Object.fromEntries(["scene", "place"].map((k) => [k, JSON.parse(fs.readFileSync(new URL(`${k}.json`, PLACE)))]));
const [LAT, LON] = place.center, KX = 111320 * Math.cos((LAT * Math.PI) / 180), KY = 111320, round = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
const inside = ([x, y], r) => { let q = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, d] = r[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) q = !q; } return q; };
const middle = (r) => [0, 1].map((k) => r.reduce((s, p) => s + p[k], 0) / r.length);
const BRICK = "#8d7966", SLATE = "#5f6266", LEAD = "#7f8284";
/** Each church. A plane that runs up the side of a tower stops at the height in meters, where the roof below the tower has its ridge. */
const CHURCHES = [
  ["w237388535", "Buurkerk"], ["w33701392", "Pieterskerk"], ["w55306775", "Janskerk"], ["w55308354", "Jacobikerk", 22.7], ["w55312728", "Nicolaïkerk"],
  ["w33709838", "Geertekerk", 16.8], ["r3564783", "Willibrordkerk"], ["w34147647", "St. Catharine's Cathedral"], ["w237386428", "St. Gertrude's Cathedral"],
];

/** The part of a sloping plane below a height. */
function below(p, top) {
  const a = (p.faces * Math.PI) / 180, down = ([x, y]) => x * Math.sin(a) + y * Math.cos(a), all = p.ring.map(down), start = Math.min(...all), end = Math.max(...all), cut = start + ((p.hi - top) / (p.hi - p.lo)) * (end - start), ring = [];
  p.ring.forEach((q, i) => { const n = p.ring[(i + 1) % p.ring.length], u = down(q) - cut, v = down(n) - cut; if (u >= 0) ring.push(q); if (u >= 0 !== v >= 0) ring.push(q.map((c, k) => c + ((n[k] - c) * u) / (u - v))); });
  return { ...p, ring, hi: top };
}

for (const [id, name, ridge] of CHURCHES) {
  let line = null;
  for (const p of scene.parts) if (p[9] === id && p.length - 10 > (line?.length ?? 0)) line = p.slice(10);
  line ??= scene.buildings.find((b) => b[0] === id)?.slice(2);
  if (!line) throw new Error(`${name} isn't on the map`);
  const ring = []; for (let i = 0; i < line.length; i += 2) ring.push(toGrid([LON + line[i] / 2 / KX, LAT + line[i + 1] / 2 / KY]));
  const [lon, lat] = fromGrid(middle(ring)), records = await dutchBuildings([lat - 0.0003, lon - 0.0005, lat + 0.0003, lon + 0.0005]);
  const planes = records.flatMap((b) => b.planes).filter((p) => p.size >= 2 && p.hi > 2 && p.tilt < 75 && inside(middle(p.ring), ring)).map((p) => (ridge && p.size > 20 && p.tilt > 30 && p.lo < ridge && p.hi > ridge + 5 ? below(p, ridge) : p)), sections = [];
  const add = (r, top, more) => { const outline = r.filter((p, i) => { const q = r.at(i - 1); return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.1; }).map((p) => { const [x, y] = fromGrid(p); return [round(y, 6), round(x, 6)]; }); if (outline.length > 2) sections.push({ outline, top: round(top), wall: BRICK, windows: "none", ...more }); };
  for (const p of planes.sort((a, b) => a.hi - b.hi)) {
    if (process.env.LIST) console.log(name, p.lo.toFixed(1), p.hi.toFixed(1), p.tilt.toFixed(0), p.faces.toFixed(0), p.size.toFixed(0), middle(p.ring).map((v, k) => (v - middle(ring)[k]).toFixed(1)).join());
    if (p.tilt < 9) add(p.ring, (p.lo + p.hi) / 2, { roofColor: LEAD }); else add(p.ring, p.hi, { roof: "slope", roofHeight: round(Math.min(p.hi - p.lo, p.hi - 0.5)), slopeToward: Math.round((p.faces + 360) % 360), roofColor: SLATE });
  }
  // Spires, from the pieces that the builder found in the laser scan.
  const high = Math.max(...planes.map((p) => p.hi));
  const spires = scene.parts.filter((p) => p[9] === id && p[2] === 1 && p[0] / 2 > high + 2.5);
  if (process.env.LIST) console.log(name, high.toFixed(1), JSON.stringify(scene.parts.filter((p) => p[9] === id && p[1] > 0)), spires.length);
  for (const p of spires) { const r = []; for (let i = 10; i < p.length; i += 2) r.push(toGrid([LON + p[i] / 2 / KX, LAT + p[i + 1] / 2 / KY])); add(r, p[0] / 2, { roof: "pointed", roofHeight: p[3] / 2, roofColor: SLATE }); }
  const o = { id, name, by: "trxphxle", shapeSources: ["https://docs.3dbag.nl/en/copyright/", `https://www.openstreetmap.org/${id[0] === "w" ? "way" : "relation"}/${id.slice(1)}`], sections, notes: `Every roof plane is from 3DBAG, and a spire above them is from the laser scan AHN4. The windows are left out. ${name === "Willibrordkerk" ? "The colors are a guess from other churches in the city, because no open photo of its outside was found." : "The colors of the brick and the slate are estimated from openly licensed photos."}` };
  if (!process.env.LIST) fs.writeFileSync(new URL(`buildings/${id}.json`, PLACE), JSON.stringify(o) + "\n");
  console.log(`${name}: ${sections.length} sections, up to ${Math.max(...sections.map((s) => s.top))} m`);
}
