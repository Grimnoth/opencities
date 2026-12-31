// BY=your-github-username node site/scripts/art/brindisi-aeroporto.mjs FOLDER
// Paved areas around Santa Maria del Casale and the passenger terminal.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { boxOf, insideOf, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { overpass } from "../../../packages/opencities/src/builder/net.mjs";
import { masonry, sides } from "./masonry.mjs";

const folder = process.argv[2], by = process.env.BY;
if (!folder || !by) throw new Error("Give a folder and set BY to your GitHub username.");
mkdirSync(folder, { recursive: true });
const place = fileURLToPath(new URL("../../../places/it/brindisi", import.meta.url));
const json = (file) => JSON.parse(readFileSync(join(place, file), "utf8"));
const p = project(json("place.json").center), hills = json("scene.json").hills;
const base = groundFrom(hills), surface = groundFrom(hills, true);
const casale = [700374070, 366696408];
const parking = [86637124, 164842431, 366696403, 523668310, 523668312, 699281570, 1341604727, 1342261644];
const apron = [86637189];
const ways = [...casale, ...parking, ...apron];
const areas = await overpass(`[out:json][timeout:60];way(id:${ways.join(",")});out geom;`);
const outlines = new Map(areas.map((q) => [q.id, q.geometry]));
for (const way of ways) {
  const ring = outlines.get(way);
  if (!ring || ring.length < 4 || ring[0].lat !== ring.at(-1).lat || ring[0].lon !== ring.at(-1).lon)
    throw new Error(`Missing or open airport outline on OpenStreetMap way ${way}`);
}
const paint = "stone #ede5cd";

async function draw(id, name, ids, at, apron = false) {
  const k = masonry(), [a, b] = p.exact({ lat: at[0], lon: at[1] }), floor = base([a, b]);
  const point = ([x, y], h = 0) => [x, surface([a + 2 * x, b + 2 * y]) - floor + 0.26 + h, -y];
  const half = (u, v) => u.map((x, i) => (x + v[i]) / 2);
  // Bisect long edges so the tarmac follows the same slope as the roads.
  function pave(u, v, w) {
    const dist = (q, r) => Math.hypot(q[0] - r[0], q[1] - r[1]);
    const d = Math.max(dist(u, v), dist(v, w), dist(w, u));
    if (d > 17) {
      if (dist(u, v) === d) { const mid = half(u, v); pave(u, mid, w); pave(mid, v, w); }
      else if (dist(v, w) === d) pave(v, w, u);
      else pave(w, u, v);
    } else k.s.tri(apron ? "stone #aaa89e" : "stone #878789", point(u), point(v), point(w));
  }
  for (const way of ids) {
    const ring = outlines.get(way).slice(0, -1).map((q) => {
      const [x, y] = p.exact(q);
      return [(x - a) / 2, (y - b) / 2];
    });
    for (const [i, j, l] of ShapeUtils.triangulateShape(ring.map(([x, y]) => new Vector2(x, y)), [])) pave(ring[i], ring[j], ring[l]);
    const edge = sides(ring).sort((x, y) => y.long - x.long)[0];
    const [c, s] = [-edge.out[1], edge.out[0]];
    const [x0, y0, x1, y1] = boxOf(ring.map(([x, y]) => [x * c + y * s, y * c - x * s]));
    const at = (u, v) => [u * c - v * s, v * c + u * s], inLot = insideOf(ring);
    function stripe(x, y, w, length, m) {
      const corners = [at(x, y), at(x + w, y), at(x + w, y + length), at(x, y + length)];
      if (corners.every(inLot)) k.s.quad(m, ...corners.map((q) => point(q, 0.13)));
    }
    if (apron) {
      for (let x = x0 + 29; x < x1; x += 49) for (let y = y0 + 24; y < y1 - 20; y += 6)
        stripe(x, y, 0.42, 6, "stone #e6bc50");
    } else {
      for (let y = y0 + 2; y + 5 < y1; y += 16) for (let x = x0 + 1; x < x1; x += 2.65) {
        stripe(x, y, 0.18, 4.9, paint);
        stripe(x, y + 5, 0.18, 4.9, paint);
        stripe(x, y + 4.9, 2.65, 0.15, paint);
      }
    }
  }
  const building = "w" + ids[0], file = join(folder, id + ".glb");
  writeFileSync(file, k.save());
  await addLandmark(place, file, { id, name, by, at, building, land: true, open: true, terrainFit: true,
    source: "https://www.openstreetmap.org/way/" + ids[0], credit: "OpenStreetMap contributors", license: "ODbL-1.0",
    notes: "Drawn by site/scripts/art/brindisi-aeroporto.mjs from mapped pavement edges. Markings are indicative. See SOURCES.md." }, console.log);
}

await draw("parcheggi-casale", "Parcheggi P8 e P9", casale, [40.65549, 17.93512]);
await draw("parcheggi-aeroporto", "Parcheggio Aeroporto", parking, [40.65806, 17.93859]);
await draw("piazzale-aeroporto", "Piazzale dell'aeroporto", apron, [40.65698, 17.93985], true);
