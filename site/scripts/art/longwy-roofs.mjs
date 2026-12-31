// Gives the ordinary roofs of Longwy the color they have in the national aerial photo, BD ORTHO, by the mapping agency IGN (Licence Ouverte 2.0).
// The national map only says "tile", "slate" or "zinc", which made two browns out of thousands of roofs. Run it again after `npm run new`:
//   node site/scripts/art/longwy-roofs.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";
import { area, boxOf, inside, METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";

const folder = resolve(import.meta.dirname, "../../../places/fr/longwy"), file = `${folder}/scene.json`;
const scene = JSON.parse(readFileSync(file, "utf8")), [lat0, lon0] = JSON.parse(readFileSync(`${folder}/place.json`, "utf8")).center;
/** What the builder paints a roof when it only knows the material. A color that somebody recorded on the map isn't here, so it stays. */
const TYPICAL = new Set(["#96614a", "#8a5f4c", "#59616a", "#646b73", "#8b949b", "#959da2", "#7f8990", "#9aa0a3"]);
const kx = METERS * Math.cos((lat0 * Math.PI) / 180), SIDE = 650, PIXELS = 1300, REACH = 2600, squares = new Map();

async function square(i, j) {
  const x = i * SIDE - REACH, y = j * SIDE - REACH, box = [lat0 + y / METERS, lon0 + x / kx, lat0 + (y + SIDE) / METERS, lon0 + (x + SIDE) / kx];
  const jpg = await getBytes(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: "ORTHOIMAGERY.ORTHOPHOTOS.BDORTHO", STYLES: "", CRS: "EPSG:4326", BBOX: box.map((v) => v.toFixed(7)).join(), WIDTH: String(PIXELS), HEIGHT: String(PIXELS), FORMAT: "image/jpeg" })}`);
  squares.set(`${i},${j}`, await sharp(jpg).removeAlpha().raw().toBuffer());
}
const steps = Array.from({ length: (2 * REACH) / SIDE }, (_, i) => i), todo = steps.flatMap((i) => steps.map((j) => [i, j]));
await Promise.all([0, 1, 2, 3].map(async () => { for (let q; (q = todo.pop()); ) await square(...q); }));
/** The photo's color at a spot in meters from the center. */
const at = (x, y) => {
  const i = Math.floor((x + REACH) / SIDE), j = Math.floor((y + REACH) / SIDE), d = squares.get(`${i},${j}`);
  if (!d) return null;
  const u = Math.floor(((x + REACH) / SIDE - i) * PIXELS), v = PIXELS - 1 - Math.floor(((y + REACH) / SIDE - j) * PIXELS), k = 3 * (v * PIXELS + u);
  return [d[k], d[k + 1], d[k + 2]];
};

// The darkest spots of the photo are shade, so what light they still have is the air's own.
const shade = [0, 1, 2].map((k) => { const n = new Uint32Array(256); let sum = 0; for (const d of squares.values()) for (let i = k; i < d.length; i += 3 * 7) { n[d[i]]++; sum++; } let v = 0; for (let left = sum * 0.005; left > 0; v++) left -= n[v]; return v; });
console.log("shade in the photo:", shade.join(" "));

/** The photo was taken in full sun, and the map wants a color in soft daylight. */
const SOFT = 0.92;
/** Slate in daylight. A darker roof is mostly in the shade of a tree or a taller house, so it comes most of the way up to this. */
const DARK = 88;
/** Chimneys, moss and the shaded slope pull the middle color toward gray, so some color is put back, as `colorOf` in builder/bavaria.mjs does. Chosen by eye beside the photo. */
const VIVID = 1.4;
/** In steps of 6, so that neighbors share colors and the file stays small. */
const hex = (c) => "#" + c.map((v) => Math.max(54, Math.min(222, Math.round(v / 6) * 6)).toString(16).padStart(2, "0")).join("");

/** The middle color of the sunny half of a roof without the haze, or null where trees hide it. `line` is in half meters, as in scene.json. */
function colorOf(line) {
  const ring = line.map(([x, y]) => [x / 2, y / 2]), [x0, y0, x1, y1] = boxOf(ring), step = Math.max(0.5, Math.sqrt((x1 - x0) * (y1 - y0)) / 40), seen = [];
  let spots = 0;
  for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) {
    if (!inside([x, y], ring) || !inside([x + 1, y], ring) || !inside([x - 1, y], ring) || !inside([x, y + 1], ring) || !inside([x, y - 1], ring)) continue;
    const c = at(x, y);
    if (!c) continue;
    spots++;
    if (!(c[1] > c[0] + 4 && c[1] > c[2] + 12)) seen.push(c);
  }
  if (seen.length < 12 || seen.length < spots * 0.5) return null;
  const light = (c) => c[0] + c[1] + c[2], lit = seen.sort((a, b) => light(a) - light(b)).slice(seen.length >> 1);
  const mid = [0, 1, 2].map((k) => { const l = lit.map((c) => c[k]).sort((a, b) => a - b); return (l[l.length >> 1] - shade[k]) * SOFT; }), gray = (mid[0] + mid[1] + mid[2]) / 3;
  return mid.map((v) => gray + (v - gray) * VIVID + Math.max(0, DARK - gray) * 0.8);
}
const pairs = (l) => { const out = []; for (let i = 0; i < l.length; i += 2) out.push([l[i], l[i + 1]]); return out; };

let painted = 0, typical = 0;
for (const p of scene.parts) {
  if (!TYPICAL.has(p[7])) continue;
  typical++;
  const c = colorOf(pairs(p.slice(10)));
  if (c) { p[7] = hex(c); painted++; }
}
writeFileSync(file, JSON.stringify(scene));
console.log(`${painted} of ${typical} roofs with a typical color now have their own.`);

// The smallest and plainest buildings have no color of their own in scene.json. The viewer picks one from `tiles` or `roofs` in style.json, so these lists hold what the photo shows: eight groups of the same size, from gray to red, each dark and light.
const plain = scene.buildings.map(([, height, ...line]) => ({ low: height <= 20 && Math.abs(area(pairs(line))) <= 1100, color: colorOf(pairs(line)) })).filter((b) => b.color);
const groups = (list) => {
  const by = (l, f) => [...l].sort((a, b) => f(a) - f(b)), cut = (l, n) => Array.from({ length: n }, (_, i) => l.slice(Math.floor((i * l.length) / n), Math.floor(((i + 1) * l.length) / n)));
  return cut(by(list, (c) => c[0] - c[2]), 4).flatMap((q) => cut(by(q, (c) => c[0] + c[1] + c[2]), 2)).map((g) => hex([0, 1, 2].map((k) => by(g, (c) => c[k])[g.length >> 1][k])));
};
console.log("tiles:", JSON.stringify(groups(plain.filter((b) => b.low).map((b) => b.color))));
console.log("roofs:", JSON.stringify(groups(plain.filter((b) => !b.low).map((b) => b.color))));
