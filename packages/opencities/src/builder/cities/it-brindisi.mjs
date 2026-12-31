import { PALM, SLENDER } from "../../engine/tree-shapes.mjs";
import { boxOf, insideOf, middle } from "../geo.mjs";
import { freeCrowns } from "../crowns.mjs";
import { coverOf } from "../models.mjs";
import { overpass } from "../net.mjs";
import { shapeFrom } from "../plants.mjs";
import { heightOf, LOCAL, rowOf, solemn } from "../sections.mjs";

// Typical numbers of floors from the mapped examples on the two sides of the harbour.
// Keep some of the builder's variation. Only the drawn roof changes, never the recorded height.
function typicalRoof(b, projection) {
  if (b.how || b.t.historic || solemn(b.t) || b.t.min_height || b.t["building:min_level"]) return;
  const kind = b.t.building;
  const q = projection.from(middle(b.ring));
  if (q.lat > 40.653 && q.lat < 40.6603 && q.lon > 17.933 && q.lon < 17.945) {
    // Airport canopies have an open underside. Keep actual buildings and their footprints.
    if (kind === "roof") return rowOf({ ...b.t, "roof:material": "metal" }, b.ring, 3.6, 3.1, true);
    if (b.t.aeroway === "terminal") return rowOf({ ...b.t, "building:material": "concrete;glass" }, b.ring, 10.5);
    if (b.t.aeroway === "hangar" || kind === "hangar") return rowOf(b.t, b.ring, 9, 0, true);
    if (kind === "shed" || kind === "yes" && b.size < 180) return rowOf(b.t, b.ring, 3.5, 0, true);
  }
  let floors;
  if (kind === "apartments") {
    const { lat, lon } = projection.from(middle(b.ring));
    // Few blocks have a floor count in the old town, where the sea fronts are lower.
    if (lat > 40.636 && lat < 40.643 && lon > 17.936 && lon < 17.952) return;
    const north = lat >= 40.643;
    floors = north ? (b.size < 250 ? 2 : 3) : (b.size < 450 ? 4 : 5);
  } else if (kind === "detached" || kind === "retail" || (b.size < 250 && /^(shed|garage|garages)$/.test(kind))) {
    floors = 1;
  } else return;
  const [typical] = heightOf({ building: kind, "building:levels": String(floors) }, 0, LOCAL.it.home);
  b.height = typical + Math.max(-1, Math.min(1, (b.height - typical) / 5));
}

// The short row on Via Conserva and the scattered trees along Via Porta Lecce.
// These are the mapped trees, not a count of the ones that survive.
const small = new Set([4312788581, 4312788582, 4312788583, 4312788584, 4312788585, 4312788586, 4312788587, 4312788588,
  7360055044, 7360055045, 7370712307, 7370712329]);

// A local contributor's estimate for street trees. Leave the woods and
// the holm oaks in Piazza Cairoli alone.
function streetTree({ lat, lon, tags, id }, tall) {
  const shape = shapeFrom(tags);
  if (shape || tags.species || tags.genus || tags.taxon) return { lat, lon, tall, shape };
  if (small.has(id)) return { lat, lon, tall: tags.height ? tall : tall * 0.55, shape: SLENDER };
  const cairoli = lat > 40.6352 && lat < 40.636 && lon > 17.9419 && lon < 17.94305;
  const centre = lat > 40.632 && lat < 40.643 && lon > 17.936 && lon < 17.952;
  const casale = lat >= 40.643 && lat < 40.652 && lon > 17.932 && lon < 17.953;
  return { lat, lon, tall, shape: !cairoli && (centre || casale) ? PALM : shape };
}

// Around the monument most trees are generated inside green areas. Estimate
// a mixed canopy here too, stopping short of the wood east of the monument.
const palms = (lat, lon) => lat > 40.644 && lat < 40.646 && lon > 17.945 && lon < 17.9482 ? 0.7 : 0;

async function read(box) {
  const { treeHeight } = await import("../scene.mjs");
  const bounds = box.map((v) => v.toFixed(5)).join(",");
  const trees = await overpass(`[out:json][timeout:60];node["natural"="tree"](${bounds});out body;`);
  const list = trees.map((tree) => streetTree(tree, treeHeight(tree)));
  // The placement callback receives woods and lawns together. Match the lower
  // corner of each wood's projected bounding box to keep its denser spacing.
  const woods = await overpass(`[out:json][timeout:60];(nwr["natural"="wood"](${bounds});nwr["landuse"="forest"](${bounds}););out bb;`);
  list.woods = woods.filter((w) => w.bounds).map(({ bounds: b }) => ({ lat: b.minlat, lon: b.minlon }));
  return list;
}

// Keep the mown strips beside both runways and between the taxiways clear.
// Endpoints include the short extensions of ways 35185548 and 679516411.
function place(mapped, { p, green, trees, models, roll, ...scene }) {
  const runways = [
    [[40.6515861, 17.935518], [40.6625602, 17.9543248]],
    [[40.6555623, 17.9503377], [40.6756482, 17.925825]],
  ].map((line) => {
    const [[a, b], [c, d]] = line.map(([lat, lon]) => p.exact({ lat, lon }));
    const dx = c - a, dy = d - b, length = Math.hypot(dx, dy);
    return ([x, y], width) => {
      const along = ((x - a) * dx + (y - b) * dy) / length;
      return along >= -36 && along <= length + 36 && Math.abs((x - a) * dy - (y - b) * dx) < 2 * width * length;
    };
  });
  const woods = mapped.woods.map(p.to);
  const { lat, lon } = p.from([0, 0]);
  const soft = [], near = models.map((m) => coverOf(m, [lat, lon], true));
  let n = 0;
  for (const ring of green) {
    const [x0, y0, x1, y1] = boxOf(ring), holds = insideOf(ring);
    const wood = woods.some(([x, y]) => Math.hypot(x - x0, y - y0) < 8);
    // freeCrowns leaves a gap between canopies. Try more spots in the woods.
    const step = wood ? 11 : 44;
    for (let x = x0; x < x1; x += step) for (let y = y0; y < y1; y += step) {
      n++;
      const q = [Math.round(x + roll(n, 3) * step), Math.round(y + roll(n, 4) * step)];
      if (!holds(q) || runways.some((on) => on(q, wood ? 80 : 222))) continue;
      const pt = p.from(q);
      if (!wood && pt.lat > 40.6537 && pt.lat < 40.657 && pt.lon > 17.936 && pt.lon < 17.941) continue;
      if (near.some((on) => q[0] >= on.box[0] && q[1] >= on.box[1] && q[0] <= on.box[2] && q[1] <= on.box[3] && on(q))) continue;
      soft.push({ ...pt, tall: (wood ? 12 : 9) * (0.65 + 0.6 * roll(n, 5)), extra: true });
    }
  }
  const real = mapped.map((t) => [...p.to(t), t.tall, t.shape]).filter((q) => !runways.some((on) => on(q, 28)));
  const { groves } = freeCrowns(soft, { ...scene, green, to: p.to, trees: real });
  return [...real, ...groves.values()];
}

const source = { name: "OpenStreetMap contributors", license: "ODbL-1.0", url: "https://www.openstreetmap.org/copyright", used: "Tree positions and known species" };
export default { box: [40.60, 17.90, 40.68, 18.00], typicalRoof, palms, trees: { read, source, place } };
