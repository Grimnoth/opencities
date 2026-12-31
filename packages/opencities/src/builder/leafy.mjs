// Leafy cities of British Columbia, measured in the province's own laser scan: Surrey and Kelowna use it. It is `lidarbc.mjs`, with the trees that hang over houses taken off, and raised roads read from the scan.
import { HRDEM } from "./canada.mjs";
import { decksIn } from "./england.mjs";
import { METERS } from "./geo.mjs";
import { heights, lidarbc, remeasured, trusted, withoutTrees } from "./lidarbc.mjs";
import { fitRoofs } from "./prague.mjs";
import { lowered } from "./scotland.mjs";
import { lacking, withoutCrowns } from "./valley.mjs";

/** Puts right the map's sections that the scan can't: `known` gives a height in meters by map id, and `unfinished` lists those of towers that aren't built yet. */
export function corrected(sections, { known = new Map(), unfinished = [] }) {
  for (const p of sections) {
    if (unfinished.includes(p.id)) p.tags = { "building:part": "no" };
    else if (known.has(p.id)) { p.tags.height = String(known.get(p.id)); delete p.tags["building:levels"]; }
  }
}

/** `largest` is the size of a house, in square meters. Only those lose what hangs over them, because a small tower looks the same as a tree. `known` holds the heights of sections that the scan sees badly, such as a glass tower that most of its light goes through, in meters by map id, and `unfinished` the sections of towers that are still being built, which the map already draws at full height. `known` can also name a whole building that the scan measured wrongly. `seen` lists buildings that nobody has mapped, with outlines read off the scan. The rest is as in `lidarbc`. */
export function leafy({ largest = 250, known = new Map(), unfinished = [], seen = [], ...options }) {
  const scan = lidarbc(options), halfOf = (box) => Math.ceil(((box[2] - box[0]) * METERS) / 2) + 40;
  return {
    ...scan,
    async roofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
      say("Reading roofs from British Columbia's laser scan...");
      const grid = { ...(await scan.above(center, halfOf(box))), center }, lacked = await lacking(buildings, box, { center, say, settled: scan.settled, seen }), all = [...buildings, ...lacked.houses], crowns = withoutCrowns(all, grid, { largest });
      say(`Trees were taken off ${crowns.cleared} roofs, and hide ${crowns.hidden} more.`);
      remeasured(drawn, grid);
      corrected(drawn, { known, unfinished });
      const back = trusted(buildings, grid), fitted = lowered(all, fitRoofs(all, { ...grid, drawn, say, paint: () => "", whose: "laser scan", newer: true, stepped: true })), own = new Set(buildings.filter((b) => !known.has(b.id)).map((b) => b.id));
      back(fitted.sections);
      crowns();
      for (const b of buildings) if (known.has(b.id)) { b.tags.height = String(known.get(b.id)); delete b.official; }
      // The province's own scan gives the ground, and Canada's fills its holes.
      return { ...fitted, sections: withoutTrees(fitted.sections.filter((s) => own.has(Math.floor(s.id / 100))), buildings, grid), houses: lacked.standing(), also: [{ ...HRDEM, used: "Ground under large buildings, where the province's has holes" }] };
    },
    /** How high raised roads and railways stand, read from the scan where the map has a bridge. */
    async bridges(box) {
      const center = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], half = halfOf(box), kx = METERS * Math.cos((center[0] * Math.PI) / 180), at = decksIn(await heights("ground", center, half, options), await heights("top", center, half, options), { half, low: 0 });
      return (lat, lon, expected) => at((lon - center[1]) * kx, (lat - center[0]) * METERS, expected);
    },
  };
}
