import { SPAIN, SPAIN_TOPS, spainGround, spainRoofs } from "../spain.mjs";

/** The map has about a thousand tents of the April Fair, which stand for a few weeks a year. The rest of the year the ground is empty. */
export function withoutFair(buildings) {
  for (const b of buildings) if (b.tags?.building === "tent" && b.tags.temporary === "yes") b.tags = { ...b.tags, building: "no" };
}

/** Sections of landmarks as they really look. The map has the Giralda twice: in six bodies, and as one block up to its top that hides them. It has no colors for the walls of the Plaza de España, which are brick, and calls its clay roofs pink. */
export function dressed(parts) {
  for (const p of parts) {
    const at = (p.geometry ?? p.members?.flatMap((m) => m.geometry ?? []))?.find(Boolean), t = p.tags;
    if (p.id === 310065910) t["building:part"] = "no";
    else if (at && at.lat > 37.3755 && at.lat < 37.3784 && at.lon > -5.9887 && at.lon < -5.985) { t["building:colour"] ??= "#c39a80"; if (/^#c3707e$/i.test(t["roof:colour"])) t["roof:colour"] = "#b5735c"; }
  }
}

// The tents go last, because the laser scan saw them too, and would bring them back as buildings that the map lacks.
const roofs = async (buildings, box, more) => { const got = await spainRoofs(buildings, box, more); withoutFair(buildings); dressed(more.drawn); return got; };

// Seville lies flat in the valley of the Guadalquivir. OpenStreetMap has its old town, but few of the houses and halls in the east.
export default {
  box: [37.29, -6.07, 37.47, -5.83], roofs, source: SPAIN_TOPS, ground: spainGround, groundSource: SPAIN,
  // The survey left a dam under every bridge, up to 10 m over the river, so the river is leveled. A height every 16 m keeps its quays.
  whole: true, calm: true, step: 16,
  // March 26, 2026 had no clouds, at the end of the rains. By June the grass is dry and brown. Two squares of WorldCover meet at 6 degrees west, inside the city.
  greenery: { day: "S2C_MSIL2A_20260326T110711_R137_T30STG_20260326T163810", cover: ["ESA_WorldCover_10m_2021_v200_N36W009", "ESA_WorldCover_10m_2021_v200_N36W006"],
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
};
