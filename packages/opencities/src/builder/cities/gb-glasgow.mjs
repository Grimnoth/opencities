import { readFileSync } from "node:fs";
import { SRSP, scotlandGround, scotlandRoofs, scotlandTrees } from "../scotland.mjs";
import { paintStone, stonesOf } from "../stone.mjs";

/** The stone of the buildings in photos on Geograph, read from their captions by `site/scripts/art/glasgow-stone.mjs`. */
const described = () => Object.values(JSON.parse(readFileSync(new URL("./gb-glasgow-stone.json", import.meta.url), "utf8")).buildings);

const GEOGRAPH = { name: "Geograph Project, captions of photos, edited by OpenCities", license: "CC-BY-SA-2.0", url: "https://data.geograph.org.uk/dumps/", notice: "© Copyright Geograph Project, licensed for reuse under CC BY-SA 2.0", used: "Which old buildings are blond or red stone" };

/** Pale sandstone from quarries in and around the city, some of it still dark with soot, and red sandstone from Dumfriesshire and Ayrshire. Read from photos in soft daylight, and a little stronger, because the viewer calms a recorded color. */
export const STONES = { blond: ["#cdb488", "#c6ab80", "#d3bd95", "#bba27a", "#a8926f"], red: ["#a8695a", "#a06252", "#b0735f", "#985d50"] };

const KINDS = /^(yes|residential|apartments|terrace|house|detached|semidetached_house|retail|commercial|office|school|hotel|pub|church|hall|public|civic)$/;
/** Buildings whose stone a photo shows, by map id: George House, and the newer part of the City Chambers. The Riverside Museum isn't stone at all. */
const SEEN = { 905726: "blond", 199383239: "blond", 13348001: "zinc", 169116496: "blond", 169116497: "blond" };
/** Buildings where the scan of 2020 and 2021 caught the arm of a tower crane, which it takes for a slim tower on the roof: 76 Cathedral Street, Morgan Stanley, and a block of flats in Maryhill. */
const CRANES = new Set([1215642780, 119814395, 136524606]);
/** Scottish and Welsh slate, which covers nearly every old roof here. */
const SLATES = ["#575d63", "#62676b", "#4f555c", "#6b6e71"];

/** How far away a described building may tell about this one, or 0 when it looks too new. Tenements have high rooms, so three or more floors of 3 m and over are old, and lower floors are not. A villa takes only the stone of its own street. `eaves` is the middle of the roof when the scan found no slopes, as on one with many dormers and chimneys. */
export function oldStone(t, size, eaves, rise) {
  const floors = parseFloat(t["building:levels"]), year = parseInt(t.start_date ?? t.year_of_construction, 10);
  if (year >= 1925 || !KINDS.test(t.building ?? "") || t["roof:shape"] === "flat" || (floors > 0 && eaves / floors < 3.05)) return 0;
  if (eaves >= (rise > 0 ? 10.5 : 13) && eaves < 22 && size > 60 && size < 3000) return 450;
  return rise > 0 && eaves >= 6 && eaves < 10.5 && size > 110 && size < 900 ? 90 : 0;
}

async function roofs(buildings, box, options) {
  const got = await scotlandRoofs(buildings, box, options);
  got.sections = got.sections.filter((s) => !CRANES.has(Math.floor(s.id / 100)));
  options.say?.(`Gave ${paintStone(buildings, stonesOf(buildings, described(), options.center, oldStone, ["blond", "red"], SEEN), STONES, SLATES, got.sections)} buildings the color of their stone.`);
  return { ...got, also: [GEOGRAPH] };
}

// Glasgow, whose tenements are pale sandstone until about 1890 and red after that.
export default {
  box: [55.76, -4.45, 55.95, -4.05], ground: scotlandGround, whole: true, joins: true, rails: true, roofs,
  source: { ...SRSP, used: "Bare ground, and heights and shapes of roofs" },
  trees: { source: { ...SRSP, used: "Positions and heights of trees" }, read: scotlandTrees },
};
