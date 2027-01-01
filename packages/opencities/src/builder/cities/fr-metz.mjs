import { addFrance, franceBridges, franceGround, lambert93, LIDAR, TOPO } from "../france.mjs";
import { roofParts } from "../gables.mjs";
import { boxOf, inside } from "../geo.mjs";
import { getBytes } from "../net.mjs";

const TILE = 1000;
/** What the scan saw from above, every meter, on the survey's own grid. `franceSurface` takes the middle of 6 m, which rounds off the roof of a small house. */
async function surface([s, w, n, e], say) {
  const [x0, y0, x1, y1] = boxOf([[s, w], [s, e], [n, w], [n, e]].map((q) => lambert93(...q))), tiles = new Map(), wanted = [];
  for (let i = Math.floor(x0 / TILE); i <= Math.floor(x1 / TILE); i++) for (let j = Math.floor(y0 / TILE); j <= Math.floor(y1 / TILE); j++) wanted.push([i, j]);
  say(`Reading ${wanted.length} squares of roofs from France's laser scan...`);
  await Promise.all([0, 1, 2].map(async () => {
    for (let t; (t = wanted.pop()); ) {
      const [i, j] = t, b = await getBytes(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: "IGNF_LIDAR-HD_MNS_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93", STYLES: "", CRS: "EPSG:2154", BBOX: [i * TILE, j * TILE, (i + 1) * TILE, (j + 1) * TILE].join(","), WIDTH: TILE, HEIGHT: TILE, FORMAT: "image/x-bil;bits=32" })}`, { timeout: 90_000 });
      if (b.length !== TILE * TILE * 4) throw new Error("France's roof heights came back in another form.");
      tiles.set(t.join(), b);
    }
  }));
  return (x, y) => { const i = Math.floor(x / TILE), j = Math.floor(y / TILE), v = tiles.get(`${i},${j}`)?.readFloatLE(((TILE - 1 - Math.floor(y - j * TILE)) * TILE + Math.floor(x - i * TILE)) * 4); return v > 100 && v < 500 ? v : null; };
}
const toWall = ([x, y], ring) => ring.reduce((d, [a, b], i) => { const [c, e] = ring[(i + 1) % ring.length], l = (c - a) ** 2 + (e - b) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / l)); return Math.min(d, Math.hypot(x - a - t * (c - a), y - b - t * (e - b))); }, Infinity);

/** Typical colors of a roof whose material the national map knows, or knows of its neighbors: brown-red tiles, slate and zinc. */
const PAINT = { tile: ["#8c5444", "#98604c", "#7a4b3e", "#9a6a55", "#83564a"], slate: ["#5f636b", "#565a62", "#696c72"], zinc: ["#8b9095", "#979b9e"] };

/** The national map knows the material of a third of the roofs here, and the builder would give each house the same typical lid. The scan says how each one really stands. */
async function roofs(buildings, box, { center, say }) {
  const got = await addFrance(buildings, center, box), [top, ground] = await Promise.all([surface(box, say), franceGround(box, say)]);
  let added = got?.added ?? 0, pitched = 0, flat = 0, kept = 0;
  for (const [i, b] of buildings.entries()) {
    const line = b.geometry?.filter(Boolean); if (!line || line.length < 4) continue;
    const t = (b.tags ??= {}); if (t["roof:shape"] || t["building:part"]) continue;
    const at = lambert93(line[0].lat, line[0].lon), ring = line.slice(0, -1).map((q) => { const [x, y] = lambert93(q.lat, q.lon); return [x - at[0], y - at[1]]; }), [x0, y0, x1, y1] = boxOf(ring);
    if (x1 - x0 > 150 || y1 - y0 > 150) continue;
    const base = ground((line[0].lat + line[line.length >> 1].lat) / 2, (line[0].lon + line[line.length >> 1].lon) / 2), spots = []; if (base === undefined) continue;
    for (let x = Math.ceil(x0); x < x1; x++) for (let y = Math.ceil(y0); y < y1; y++) if (inside([x, y], ring) && toWall([x, y], ring) > 0.6) { const h = top(at[0] + x, at[1] + y); if (h !== null) spots.push([x, y, h - base]); }
    const [roof] = roofParts(ring, spots, { most: 1, typical: true }) ?? [], known = b.official?.eaves, paint = PAINT[b.official?.roof ?? b.official?.likely];
    // Newer than the scan, or a tree over the roof: the national map's gutter is the better guide.
    if (!roof || roof.eaves < 2 || (known && Math.abs(roof.eaves - known) > Math.max(3, known * 0.4))) continue;
    const rise = roof.rise >= 1 && roof.kind !== 4 ? Math.min(roof.rise, 9) : 0;
    // An L-shaped house or one behind a courtyard fits none of the simple roofs. If the scan still sees it rise and fall, it keeps the typical pitched roof.
    if (!rise && paint) { const h = spots.map((q) => q[2]).sort((a, b) => a - b); if (h[Math.floor(h.length * 0.85)] - h[Math.floor(h.length * 0.25)] > 1.2) { kept++; continue; } }
    if (rise) { b.official = { eaves: roof.eaves, rise, shape: roof.kind, across: roof.turn, color: paint?.[i % paint.length] ?? "", lowered: true }; pitched++; } else { delete b.official; t["roof:shape"] = "flat"; flat++; }
    if (!known) added++;
    if (!(parseFloat(t.height) > 0)) t.height = (roof.eaves + rise).toFixed(1);
  }
  say(`Measured ${pitched} pitched roofs and ${flat} flat ones, and left ${kept} mixed ones typical.`);
  return { ...got, added };
}

export default {
  // Metz, where the Seille joins the Moselle. The old town stands on a hill about 20 m over the river's arms, so a height every 16 m keeps its quays and the slopes behind them steep.
  box: [49.075, 6.115, 49.156, 6.24], ground: franceGround, groundSource: LIDAR, whole: true, calm: true, step: 16, bridges: franceBridges, roofs, source: TOPO,
};
