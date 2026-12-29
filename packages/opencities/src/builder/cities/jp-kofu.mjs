import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { smoked } from "../kyoto.mjs";
import { AGENT, cacheDir, getJson } from "../net.mjs";
import { once, plateauGround } from "../plateau.mjs";
import { unmapped } from "../rio.mjs";

/** The lowest real ground in the south of the basin is about 250 m above the sea. Heights of the world below that are pits that aren't there. */
const LOWEST = 245, SEAM = 120;
/** The city's survey of the bare ground stops at its border with the towns in the southwest and southeast. The builder reads a gap as water, and Kofu has no sea, so the world's heights fill it and the two mix along the seam. */
export const mended = (known) => (lat, lon, world) => {
  const z = known(lat, lon);
  if (z === null) return world < LOWEST ? LOWEST : undefined;
  const down = SEAM / 111320, over = down / Math.cos((lat * Math.PI) / 180), sides = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => known(lat + i * down, lon + j * over) !== null).length;
  return world + ((z - world) * (1 + sides)) / 5;
};

const posLists = (text) => [...text.matchAll(/<gml:posList[^>]*>([^<]+)</g)].map(([, l]) => { const n = l.trim().split(/\s+/).map(Number), r = []; for (let i = 0; i + 2 < n.length; i += 3) r.push([n[i + 1], n[i], n[i + 2]]); return r; });
const between = (text, name) => { const a = text.indexOf(`<${name}>`), b = text.indexOf(`</${name}>`, a); return a < 0 || b < 0 ? "" : text.slice(a, b); };
/** The size of a ring in square meters, seen from above. */
const sizeOf = (ring) => { const k = 111320 * Math.cos((ring[0][1] * Math.PI) / 180), [x0, y0] = ring[0]; return Math.abs(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + (x - x0) * (b - y0) - (a - x0) * (y - y0); }, 0) / 2) * k * 111320; };
/** How far a building's highest point can stand over its usual roof before it is a mast, a lift house or a tree, in meters. */
const MAST = 4;

/** One building of the city's model: its outline, its height, and the steps of its roof where the city drew them.
 * The recorded height is the highest point that the airplane saw, so it counts antennas: an office of 45 m under a radio tower is recorded as 90 m. The simple solid has the usual height of the roof, so it is used where the two are far apart. */
export function readModel(text) {
  const most = Number(text.match(/<bldg:measuredHeight[^>]*>([^<]+)</)?.[1]);
  if (!(most >= 2 && most <= 700)) return null;
  const ring = posLists(between(text, "bldg:lod0RoofEdge") || between(text, "bldg:lod0FootPrint")).map((r) => r.slice(0, -1).map(([x, y]) => [Math.round(x * 1e7) / 1e7, Math.round(y * 1e7) / 1e7])).filter((r) => r.length > 2).sort((a, b) => sizeOf(b) - sizeOf(a))[0];
  if (!ring) return null;
  const levels = posLists(between(text, "bldg:lod1Solid")).flat().map((q) => q[2]), usual = levels.length ? Math.max(...levels) - Math.min(...levels) : most;
  const m = Math.round((most - usual > MAST && usual >= 2 ? usual : most) * 10) / 10;
  if (most < 15 || most - usual <= 2.5) return { m, ring };
  const ground = [...text.matchAll(/<bldg:GroundSurface[\s\S]*?<\/bldg:GroundSurface>/g)].flatMap(([g]) => posLists(g).flat().map((q) => q[2])), foot = Math.min(...ground);
  const roofs = [...text.matchAll(/<bldg:RoofSurface[\s\S]*?<\/bldg:RoofSurface>/g)].flatMap(([r]) => posLists(r.replace(/<gml:interior>[\s\S]*?<\/gml:interior>/g, ""))).map((r) => ({ ring: r.slice(0, -1).map(([x, y]) => [Math.round(x * 1e7) / 1e7, Math.round(y * 1e7) / 1e7]), top: Math.round((r.reduce((s, q) => s + q[2], 0) / r.length - foot) * 10) / 10 }));
  const steps = ground.length ? roofs.filter((r) => r.ring.length > 2 && r.top >= 2 && sizeOf(r.ring) >= 5) : [];
  return steps.length > 1 ? { m, ring, steps } : { m, ring };
}

/** Every building of the city's model inside a box of [south, west, north, east]. */
async function models([s, w, n, e], say = () => {}) {
  const { cities } = await getJson(`https://api.plateauview.mlit.go.jp/datacatalog/citygml/r:${[w, s, e, n].map((v) => v.toFixed(5)).join(",")}`), tiles = [...new Set(cities.flatMap((c) => (c.files.bldg ?? []).map((f) => f.url)))], out = [];
  say(`Reading ${tiles.length} tiles of PLATEAU, the government's 3D city model...`);
  // The largest tile is 200 MB, so only a few are read at once.
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let url; (url = tiles.pop()); ) {
      const file = join(cacheDir, `kofu-${createHash("sha256").update(url).digest("hex").slice(0, 24)}.json`);
      if (!existsSync(file)) {
        const r = await fetch(url, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(600_000) });
        if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`);
        const found = (await r.text()).split("<bldg:Building ").slice(1).map(readModel).filter(Boolean);
        mkdirSync(cacheDir, { recursive: true });
        writeFileSync(file, JSON.stringify(found));
      }
      for (const b of JSON.parse(readFileSync(file, "utf8"))) out.push(b);
    }
  }));
  return once(out);
}

/** The steps of the roofs as sections of a building, each from the ground up to its own height. */
export const stepped = (pieces) => pieces.flatMap((q, i) => (q.steps ?? []).map((r, k) => ({ type: "way", id: 9e9 + i * 1000 + k, tags: { "building:part": "yes", height: String(r.top) }, geometry: [...r.ring, r.ring[0]].map(([lon, lat]) => ({ lat, lon })) })));

/** Smaller than this is a shed or a carport, in square meters. */
const HOUSE = 45;
/** Buildings of the city's model that volunteers haven't drawn yet. In the southwest that is nine out of ten. */
export const undrawn = (pieces, taken) => unmapped(pieces.filter((q) => sizeOf(q.ring) >= HOUSE).map((q) => ({ ...q, main: true })), taken);

// Kofu, in a basin with mountains on every side. The outlines come with heights measured from the air, but the map doesn't record their numbers.
export default {
  box: [35.6, 138.48, 35.74, 138.67], outlines: models, sections: stepped, houses: undrawn, ground: async (box, say) => mended(await plateauGround(box, say)), mountains: true, joins: true, clay: smoked,
  source: { name: "Project PLATEAU, Ministry of Land, Infrastructure, Transport and Tourism (Japan), edited by OpenCities", license: "CC BY 4.0, also usable under the ODbL", url: "https://www.mlit.go.jp/plateau/", used: "Ground heights, stepped roofs, heights of buildings that the map has no height for, and houses that the map lacks" },
  // May 17, 2023, had no cloud over the basin.
  greenery: { day: "S2A_MSIL2A_20230517T012701_R074_T54STE_20240904T105804", cover: "ESA_WorldCover_10m_2021_v200_N33E138",
    source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
};
