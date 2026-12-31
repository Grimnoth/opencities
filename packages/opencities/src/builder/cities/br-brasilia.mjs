import { SAO_PAULO_CROWNS, crownsIn, freeCrowns } from "../crowns.mjs";
import { GEDTM, townGround } from "../gedtm.mjs";

// The city stands at about 1,000 to 1,200 m above the sea, around a lake.
// Nearly every building on OpenStreetMap has a height from the Federal District's own survey, so no other outlines are needed.
export default {
  box: [-15.9, -48, -15.7, -47.77],
  ground: (box, say, ways) => townGround(box, say, ways, { near: 75, ceiling: 1400 }), groundSource: { ...GEDTM, short: "OpenGeoHub GEDTM30 (adapted)" },
  trees: { source: SAO_PAULO_CROWNS.source, read: (box) => crownsIn(box, ["2101312313"]), place: placeTrees, every: true },
  // The satellite says only which ground is green. May 8, 2026 had no clouds, at the end of the rains. By August the grass is dry and brown.
  greenery: { day: "S2C_MSIL2A_20260508T132231_R038_T22LHH_20260508T162219", cover: "ESA_WorldCover_10m_2021_v200_S18W048", dry: true,
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, and where there is farmland" } },
};

/** Mapped trees first, then the peaks of the canopy, and what room is left goes to the woods. */
function placeTrees(crowns, { p, roll, limits, models, ...scene }) {
  const { spots, groves, standing } = freeCrowns(crowns, { to: p.to, ...scene });
  const some = (map, most, salt) => [...map].map(([n, q]) => [roll(n, salt), q]).sort((a, b) => a[0] - b[0]).slice(0, most).map(([, q]) => q);
  const peaks = some(spots, limits.canopy, 7);
  return [...standing, ...peaks, ...some(groves, limits.forest - peaks.length, 5)];
}
