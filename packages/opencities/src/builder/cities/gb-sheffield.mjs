import { readFileSync } from "node:fs";
import { EA, englandGround, englandRoofs, englandTrees } from "../england.mjs";
import { area, inside, METERS, middle } from "../geo.mjs";

/** The conservation areas where many of the old houses are stone, from the city council's open data, and about what share of them is. The areas are the council's. The shares are estimates. */
const AREAS = JSON.parse(readFileSync(new URL("./gb-sheffield-stone.json", import.meta.url), "utf8"));
/** Sandstone and gritstone from the hills west of the city, darkened by the smoke of its steelworks. */
const GRITSTONE = ["#b39f7b", "#a39070", "#bba985", "#96856a", "#c0af8d"], SLATES = ["#575a5e", "#606366", "#4f5256", "#68696a"];
const KINDS = /^(yes|residential|apartments|terrace|house|detached|semidetached_house|retail|commercial|office|school|university|hotel|pub|hall|public|civic)$/;

/** A number from 0 to 1 that is always the same for one name. */
const roll = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32; };
const lineOf = (b) => (b.geometry ?? b.members?.find((m) => m.role === "outer" && m.geometry)?.geometry ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Whether a building looks like a Victorian or Edwardian one: a sloping roof on walls of two to four floors, and nothing on the map that says it is newer. */
export function looksOld(tags, size, roof) {
  const year = parseInt(tags.start_date, 10);
  return !(year >= 1920) && KINDS.test(tags.building ?? "") && tags["roof:shape"] !== "flat" && roof?.rise >= 1 && roof.eaves >= 5 && roof.eaves < 15 && size > 55 && size < 1500;
}

/** Paints old buildings in the stone areas, unless the map records what they are made of. A row keeps to one material, so houses within about 60 m of each other are drawn together. */
export function paintGritstone(buildings, sections = []) {
  const painted = new Map(), kx = Math.cos((53.388 * Math.PI) / 180);
  for (const b of buildings) {
    const t = b.tags ?? {}, ring = lineOf(b);
    if (ring.length < 4 || t["building:colour"] || t["building:material"]) continue;
    const at = middle(ring), here = AREAS.find((a) => a.rings.some((r) => inside(at, r)));
    if (!here || !looksOld(t, Math.abs(area(ring.map(([x, y]) => [x * 2 * METERS * kx, y * 2 * METERS]))), b.official) || roll(`${here.name} ${Math.round(at[0] / 0.0009)} ${Math.round(at[1] / 0.00054)}`) >= here.stone) continue;
    const paint = { "building:colour": GRITSTONE[Math.floor(roll(b.id) * GRITSTONE.length)], ...(!t["roof:colour"] && !t["roof:material"] && { "roof:colour": SLATES[Math.floor(roll(`${b.id} roof`) * SLATES.length)] }) };
    b.tags = { ...t, ...paint }; painted.set(b.id, paint);
    for (const o of [b.official, ...(b.official.pieces ?? [])]) { o.walls = paint["building:colour"]; o.color ||= paint["roof:colour"] ?? ""; }
  }
  // The towers and wings that the scan found belong to the same building.
  for (const s of sections) { const paint = painted.get(Math.floor(s.id / 100)); if (paint) s.tags = { ...paint, ...s.tags }; }
  return painted.size;
}

async function roofs(buildings, box, options) {
  const got = await englandRoofs(buildings, box, options);
  options.say?.(`Drew ${paintGritstone(buildings, got.sections)} old buildings in gritstone.`);
  return got;
}

// Sheffield, on hills between five rivers. The ground falls and climbs 200 m inside the map, so it has a height every 16 m. The laser scan was flown over the city in March 2021.
export default {
  box: [53.33, -1.56, 53.45, -1.36], ground: englandGround, whole: true, step: 16, roofs, joins: true, rails: true,
  source: { ...EA, used: "Bare ground, and heights and shapes of roofs" },
  // The builder's usual colors for stone are pale limestone. Sheffield's churches are dark buff gritstone.
  stones: { "#cfc3ac": "#a08f72", "#cdc6b8": "#a39274", "#c2a37f": "#ab9672" },
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: (box) => englandTrees(box, { most: 80000 }), every: true },
  // May 25, 2026 had no clouds, and gardens and woods were in full leaf.
  greenery: { day: "S2C_MSIL2A_20260525T110621_R137_T30UWE_20260525T144513", cover: "ESA_WorldCover_10m_2021_v200_N51W003", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021, 2026) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "How green gardens, woods and hillsides are" } },
};
