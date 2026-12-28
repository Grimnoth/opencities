import { EA, englandGround, englandRoofs, englandTrees } from "../england.mjs";
import { inside, METERS } from "../geo.mjs";

/** The line of the medieval walls, as [lat, lon]. */
const WALLS = [[53.95317, -1.08452], [53.95413, -1.08668], [53.95591, -1.0909], [53.95664, -1.09251], [53.95775, -1.09153], [53.95932, -1.08896], [53.96043, -1.08711], [53.96277, -1.08506], [53.96445, -1.08214], [53.96278, -1.07855], [53.9612, -1.07609], [53.9592, -1.0735], [53.95788, -1.07141], [53.95517, -1.07092], [53.95401, -1.0752], [53.95388, -1.0766], [53.95437, -1.0801], [53.95348, -1.08377]].map(([lat, lon]) => [lon, lat]);
/** Orange clay pantiles, Welsh slate, the lead of churches, and the brown and red tiles of later houses. Read from openly licensed photos in soft daylight. */
const PANTILE = ["#a5684a", "#9b5f45", "#8f5844", "#aa7253"], SLATE = ["#5b6066", "#666a6e", "#53595f"], LATER = ["#7b5546", "#8b5641", "#6e5d54", "#955c45"], LEAD = "#98a0a5";
/** Well-known buildings in pale magnesian limestone or in buff and red brick, by OpenStreetMap id. */
const STONE = "#d0c4a8", BUFF = "#bfa47a", WALL = {
  301463406: STONE, 128011234: STONE, 128011233: STONE, 551943852: STONE, 58846102: STONE, 131457576: STONE, 59110287: STONE, 28752795: STONE, 373978290: STONE, 56047669: STONE, 128005290: STONE, 99094588: STONE, 56076917: STONE, 737358587: "#93604c",
  128245106: BUFF, 60753029: BUFF, 156884292: "#8d5444", 128248398: "#8a4b43", 56077520: "#96614d", 933165: "#e0d8c6", 241061247: "#a58d74",
};
/** Roofs over the station's platforms, which the map calls buildings. */
const CANOPIES = new Set([596114658, 88112348, 88115292, 88121245]);
/** A number from 0 to 1 that is always the same for one name. */
const roll = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32; };
const of = (list, name) => list[Math.floor(roll(`${name} shade`) * list.length)];

/** The scan has no colors. Seen from above, most roofs inside the walls are pantiles, the terraces around them are slate, and later houses have brown or red tiles. A color that the map records stays. */
async function roofs(buildings, box, options) {
  const got = await englandRoofs(buildings, box, options), [lat0, lon0] = options.center, kx = Math.cos((lat0 * Math.PI) / 180);
  for (const b of buildings) {
    if (CANOPIES.has(b.id)) { b.tags.building = "roof"; b.official = null; continue; }
    if (!b.official) continue;
    const t = b.tags ?? {}, p = (b.geometry ?? b.members?.find((m) => m.role === "outer" && m.geometry)?.geometry)?.find(Boolean), said = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(t["roof:colour"] ?? "")?.[1];
    if (!p) continue;
    const away = Math.hypot(p.lat - lat0, (p.lon - lon0) * kx) * METERS, old = inside([p.lon, p.lat], WALLS), house = `${b.id}`;
    // A terrace was built at once, so it has one kind of roof.
    const row = old ? house : `${t["addr:street"] ?? ""} ${Math.round(p.lat * 1500)} ${Math.round(p.lon * 900)}`, r = roll(row), slate = t["roof:material"] === "slate", tile = /tile/.test(t["roof:material"] ?? "");
    const kind = b.official.church ? null : slate ? SLATE : old ? (tile || r < 0.74 ? PANTILE : r < 0.95 ? SLATE : LATER) : away < 1700 ? (!tile && r < 0.62 ? SLATE : r < 0.85 ? PANTILE : LATER) : !tile && r < 0.14 ? SLATE : r < 0.3 ? PANTILE : LATER;
    const color = said ? `#${said.length === 3 ? [...said].map((c) => c + c).join("") : said}` : kind ? of(kind, old ? house : row) : LEAD;
    for (const o of [b.official, ...(b.official.pieces ?? [])]) { o.color ||= color; if (WALL[b.id]) o.walls = WALL[b.id]; }
  }
  return got;
}

// York. Every roof and tree is measured from the air.
export default {
  box: [53.88, -1.2, 54.03, -0.96], ground: englandGround, whole: true, joins: true, roofs,
  source: { ...EA, used: "Bare ground, and heights and shapes of roofs" },
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: englandTrees },
};
