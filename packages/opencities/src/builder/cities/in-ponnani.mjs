import { bareGround, GEDTM } from "../gedtm.mjs";
import { boxOf, insideOf, METERS, middle, project, sites } from "../geo.mjs";
import { overpass } from "../net.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { ROADS } from "../roads.mjs";
import { join, landFrom } from "../shapes.mjs";

/** How steeply the ground may rise from the sea. Gentle, because the whole coast here is a sandy beach. The limit fades out between 100 and 200 m inland, so the ground behind the beach keeps its own height. */
const SLOPE = 0.06, NEAR = 200, FADE = 100;
const smooth = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };

/** The court and the yard of the temple at Thirunavaya are level in photos, but the world's heights let them fall 5 m toward the river, because trees and roofs are left in them. `level` is an estimate in meters above the sea, and `west`, `east`, `north` and `south` are meters from `at`. */
const YARD = { at: [10.86383, 75.98168], west: -38, east: 72, north: -36, south: 42, level: 5, blend: 30 };
/** How much of the yard's level counts at a spot: all of it inside, and none 30 m outside. */
const inYard = (lat, lon) => {
  const east = (lon - YARD.at[1]) * METERS * Math.cos((lat * Math.PI) / 180), south = (YARD.at[0] - lat) * METERS;
  const off = Math.hypot(Math.max(YARD.west - east, 0, east - YARD.east), Math.max(YARD.north - south, 0, south - YARD.south));
  return Math.max(0, 1 - off / YARD.blend);
};

/** Google took the stone platform under the big tree in the temple's yard for a house. A photo of the yard shows no house there. */
const PLATFORM = [10.86357, 75.98209];
const onPlatform = ([lon, lat]) => Math.hypot(lat - PLATFORM[0], lon - PLATFORM[1]) * METERS < 4;

/** Added outlines without those that stand on a road or in water, by their middle or by more than a third of the spots looked at. Satellites take a lorry, a boat or a roof beside the road for a house there, or see a house some meters from its real spot. Houses on the river's islands stay. */
export function onLand(pieces, { center, ground }) {
  const { to } = project(center), line = (g) => (g ?? []).filter(Boolean).map(to);
  // The middle, and spots halfway and most of the way to each corner and to the middle of each side.
  const samples = pieces.map((q) => {
    const ring = q.ring.map(([lon, lat]) => to({ lat, lon })), c = middle(ring), rim = ring.flatMap((a, i) => [a, middle([a, ring[(i + 1) % ring.length]])]);
    return [c, ...[0.5, 0.85].flatMap((k) => rim.map((a) => [c[0] + (a[0] - c[0]) * k, c[1] + (a[1] - c[1]) * k]))];
  });
  const all = samples.flat(), road = sites(all), water = sites(all), island = sites(all);
  for (const e of ground) {
    const t = e.tags ?? {}, width = ROADS[t.highway];
    if (width && t.tunnel !== "yes") { const q = line(e.geometry); for (let i = 1; i < q.length; i++) road.beside(...q[i - 1], ...q[i], width); }
    if (t.natural !== "water") continue;
    const members = e.members ?? [], rings = (inner) => join(members.filter((m) => (m.role === "inner") === inner).map((m) => line(m.geometry)));
    for (const [where, list] of [[water, e.type === "way" ? [line(e.geometry)] : rings(false)], [island, rings(true)]]) for (const ring of list) if (ring.length > 3) where.mark(...boxOf(ring), insideOf(ring));
  }
  const off = (q) => road.blocked.has(q) || (water.blocked.has(q) && !island.blocked.has(q));
  return pieces.filter((_, i) => !off(samples[i][0]) && samples[i].filter(off).length <= samples[i].length / 3);
}

/** Bare ground that meets the sea along OpenStreetMap's shoreline. The world's heights come every 30 m, so without this a beach ends in a step. The heights are used as they are: `townGround` takes false hills under towers away, but here it would cut real hillsides. */
async function shoreGround(box, say) {
  say("Reading bare ground from GEDTM30...");
  const ground = await bareGround(box), [s, w, n, e] = box, { to } = project([(s + n) / 2, (w + e) / 2]);
  const bounds = [s - 0.003, w - 0.003, n + 0.003, e + 0.003].map((v) => v.toFixed(5));
  const coast = await overpass(`[out:json][timeout:30];way["natural"="coastline"](${bounds.join(",")});out geom;`);
  const lines = coast.map((way) => (way.geometry ?? []).filter(Boolean).map(to)), land = (landFrom(lines, Math.round((n - s) * METERS) + 400) ?? []).map((ring) => insideOf(ring));
  const pieces = lines.flatMap((line) => line.slice(1).map((b, i) => [line[i], [b[0] - line[i][0], b[1] - line[i][1]]]));
  return (lat, lon) => {
    const p = to({ lat, lon });
    // The sea is level. Without a height here, the world's heights would put ground under the water's edge.
    if (land.length && !land.some((on) => on(p))) return 0;
    const bare = ground(lat, lon);
    if (bare === null) return null;
    const yard = inYard(lat, lon), height = Math.max(0, bare + (YARD.level - bare) * yard);
    // Positions are in half meters.
    let nearest = NEAR * 2;
    for (const [[x, y], [dx, dy]] of pieces) {
      if (p[0] < Math.min(x, x + dx) - nearest || p[0] > Math.max(x, x + dx) + nearest || p[1] < Math.min(y, y + dy) - nearest || p[1] > Math.max(y, y + dy) + nearest) continue;
      const t = Math.max(0, Math.min(1, ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy || 1)));
      nearest = Math.min(nearest, Math.hypot(p[0] - x - t * dx, p[1] - y - t * dy));
    }
    const shore = Math.min(height, (nearest / 2) * SLOPE);
    return height + (shore - height) * smooth((NEAR - nearest / 2) / FADE);
  };
}

// Ponnani, Kerala: the old port where the Bharathappuzha, also called the Nila, meets the sea, and the river with its islands up to Thirunavaya.
export default {
  box: [10.76, 75.88, 10.89, 76.01],
  ground: shoreGround,
  groundSource: { ...GEDTM, used: "Bare ground, adjusted along the OpenStreetMap shoreline" },
  outlines: overturePieces,
  houses: (pieces, taken, map) => onLand(unmapped(pieces.filter((q) => !onPlatform(middle(q.ring))), taken), map),
  // The hanging bridge at Biyyam is a road on the map, but photos show a narrow footbridge with stairs.
  walkedBridges: [386667955],
  // Photos show coconut palms along the beach, the river and in the gardens. Their share of the typical trees is a guess.
  palms: () => 0.55,
  // The world's heights have pits in the sea and the river. They would lift all the land above the water, so nothing is lower than the sea.
  settle: (up) => up.map((v) => Math.max(v, 0)),
  hilly: true,
  calm: true,
  joins: true,
  square: true,
  // On December 28, 2026, the map gave these low buildings heights that can't be right: 534 m for a primary school, 24 m for another, and 50 m for a supermarket of three floors.
  trueFloors: { w833908650: null, w895400904: null, w1116733652: 3 },
  source: {
    name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings",
    license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have",
  },
  // December 13, 2025 was almost free of clouds (0.007%) over tile 43PEN, which covers the whole map. The tile south of it ends at 10.854.
  greenery: {
    day: "S2A_MSIL2A_20251213T052241_R062_T43PEN_20251213T083109",
    cover: "ESA_WorldCover_10m_2021_v200_N09E075",
    // Trees stand full around the sights: the lighthouse, the town, the temple at Thirunavaya, both ends of the river bridge, and the hanging bridge.
    groves: [[10.7785, 75.918, 700], [10.8636, 75.9814, 700], [10.8195, 75.959, 500], [10.819, 75.968, 400], [10.7764, 75.9504, 400]],
    source: {
      name: "Contains modified Copernicus Sentinel data 2025; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium",
      license: "CC BY 4.0",
      url: "https://esa-worldcover.org/en/data-access",
      used: "Where the ground is green and trees stand, and where there is farmland",
    },
  },
};
