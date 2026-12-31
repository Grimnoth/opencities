import { area, inside, METERS } from "../geo.mjs";
import { GEDTM } from "../gedtm.mjs";
import { GIZA, gizaGround } from "../giza.mjs";
import { heightIn, OPEN_HEIGHTS, openHeights } from "../giza-heights.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** The files of building heights that hold the map: UTM zone 36, June 2023. */
const HEIGHTS = { zone: 36, files: ["03ZZZsijq48", "ZEIX66sm0PA", "7QuhONIiSY4", "j4OvIkwqrm8"].map((n) => `14584_2023_06_30/tile_${n}.tif`) };
/** The necropolis, as [longitude, latitude]. Outlines found in satellite photos are tombs, pits and rubble here, not houses. */
const NECROPOLIS = [[31.118, 29.982], [31.13, 29.984], [31.1372, 29.982], [31.1392, 29.978], [31.139, 29.9735], [31.1392, 29.969], [31.137, 29.964], [31.118, 29.964]];
/** The Grand Egyptian Museum's outline again, without a name, on top of the museum. */
const TWICE = new Set([652382736]);
/** Remains and tombs, whose heights a satellite can't see. */
const ancient = (t) => Boolean(t.historic || t.ruins || t.tomb || /^(ruins|pyramid|sphinx|temple|construction)$/.test(t.building ?? ""));

/** What is left of some monuments, in meters. The usual height of a temple would make a block of each. Estimated from openly licensed photos, except that a boat pit is a hole with a low curb. */
const LEFT = { w97577625: 4, w219797714: 5, w219797716: 0.6, w219797717: 0.6, w510732343: 1.2 };
/** How high the walls of an old tomb still stand, by its size in square meters. Nobody records them, so this is an estimate: 1 to 5 m, a little different for each. */
const tombHeight = (size, id) => (1.2 + Math.min(4, Math.sqrt(size) * 0.13)) * (0.85 + 0.3 * ((id * 0.618034) % 1));

/** The color of the plateau's stone, which its flat tops share. */
const SAND = { "building:colour": "#cbb084", "roof:colour": "#c3a97d" };

const ringOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((p) => [p.lon, p.lat]);

/** Rough heights for buildings that have neither a height nor floors on the map, and the houses that the map lacks. */
async function heights(buildings, box, { say }) {
  for (let i = buildings.length - 1; i >= 0; i--) if (buildings[i].type === "way" && TWICE.has(buildings[i].id)) buildings.splice(i, 1);
  const [at, pieces] = await Promise.all([openHeights(box, HEIGHTS, say), overturePieces(box, say)]);
  let added = 0;
  for (const b of buildings) {
    const t = b.tags ?? {}, ring = ringOf(b), left = LEFT[b.type[0] + b.id];
    // The map draws no ruins, but here they are a whole city of tombs: low walls of bare stone, without a height in the panel.
    const tomb = !left && t.building === "ruins" && ring.length > 3 && inside(ring[0], NECROPOLIS);
    if (left || tomb) { b.tags = { ...t, building: tomb ? "tomb" : t.building, historic: t.historic ?? "ruins", height: (left ?? tombHeight(Math.abs(area(ring.map(([x, y]) => [x * 2 * 96440, y * 2 * METERS]))), b.id)).toFixed(1), ...SAND }; b.middle = "rough"; b.clay = { ...b.clay, keep: true }; continue; }
    if (ancient(t) && ring.length > 3 && inside(ring[0], NECROPOLIS)) { b.tags = { ...SAND, ...t }; continue; }
    if (parseFloat(t.height) > 0 || parseFloat(t["building:levels"]) > 0 || ancient(t) || ring.length < 4 || inside(ring[0], NECROPOLIS)) continue;
    const m = heightIn(ring, at);
    // Good to a few meters, so the shape uses it and the panel doesn't show it.
    if (m) { b.tags = { ...t, height: String(m) }; b.middle = "rough"; added++; }
  }
  const houses = unmapped(pieces, buildings.map(ringOf).filter((l) => l.length > 3)).filter((q) => !inside(q.ring[0], NECROPOLIS)).map((q) => ({ ...q, m: heightIn(q.ring, at) ?? undefined }));
  say(`${added} buildings on the map and ${houses.filter((q) => q.m).length} of ${houses.length} houses that it lacks have a rough height from the satellite.`);
  return { added, houses, also: [OPEN_HEIGHTS] };
}

// Giza: the river plain with some of the densest quarters on Earth, and the desert plateau with the pyramids. OpenStreetMap has about one building in eight here.
export default {
  box: GIZA, ground: gizaGround, groundSource: { ...GEDTM, used: "Ground heights of the plateau, without the pyramids" }, step: 20, hilly: true, level: true, stony: true,
  roofs: heights,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
  // March 28, 2026, when the winter crops were still green, without a cloud. The map lies on both sides of 30 degrees north, where the land cover has two files.
  greenery: { day: "S2C_MSIL2A_20260328T082601_R021_T36RUU_20260328T141554", cover: ["ESA_WorldCover_10m_2021_v200_N30E030", "ESA_WorldCover_10m_2021_v200_N27E030"], source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
};
