import { AUSTRALIA, australiaGround } from "../australia.mjs";
import { overturePieces } from "../overture.mjs";
import { boxOf, insideOf, sites } from "../geo.mjs";
import { onRoads } from "../standing.mjs";
import { unmapped } from "../rio.mjs";

/** A clear day at the end of the dry winter, when the lawns were brown and the trees still green. In autumn the grass is as green as they are, and the Botanic Gardens became a forest. The city lies on two of the satellite's squares. */
const DRY = ["S2A_MSIL2A_20260917T000311_R030_T56JMQ_20260917T060815", "S2A_MSIL2A_20260917T000311_R030_T56JNQ_20260917T060815"];

// In the centre use only the lawns and squares drawn on the map.
const CENTRE = [[-27.48, 153.028], [-27.473, 153.019], [-27.464, 153.014], [-27.457, 153.023], [-27.461, 153.035], [-27.469, 153.032], [-27.479, 153.032]];

// A satellite patch can cover a whole street, or cross it between corners.
// Test the edges every metre: onRoads includes half a metre beyond the kerb.
// Check the start as well, in case the entire road lies inside the patch.
function offStreets(fields, roads) {
  const lines = roads.map(([w, ...r]) => [w, Array.from({ length: r.length / 2 }, (_, i) => [r[2 * i], r[2 * i + 1]])]);
  const on = onRoads(lines), starts = sites(lines.map(([, line]) => line[0]));
  return fields.filter((ring) => {
    for (const [i, [x, y]] of ring.entries()) {
      const [a, b] = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(a - x, b - y) / 2));
      for (let j = 0; j < n; j++) if (on([x + (a - x) * j / n, y + (b - y) * j / n])) return false;
    }
    let clear = true;
    const holds = insideOf(ring);
    starts.mark(...boxOf(ring), (q) => { if (holds(q)) clear = false; return false; });
    return clear;
  });
}

/** The City Botanic Gardens, where the map draws every grove and lawn. The lawns are watered through the winter, so a satellite takes them for trees. Its groves still fill with trees. */
const GARDENS = [[-27.4797, 153.0295], [-27.4796, 153.0286], [-27.4787, 153.0278], [-27.4789, 153.029], [-27.4778, 153.0304], [-27.4773, 153.0304], [-27.477, 153.0296], [-27.4747, 153.0274], [-27.4722, 153.0308], [-27.4728, 153.0311], [-27.4766, 153.0317], [-27.4781, 153.0318], [-27.4789, 153.0312], [-27.4796, 153.0305]];

/** New Farm Park, for the same reason: wide lawns with groups of old trees between them, which the map draws. */
const NEW_FARM = [[-27.4676, 153.0508], [-27.4678, 153.052], [-27.469, 153.0537], [-27.4696, 153.0543], [-27.4709, 153.053], [-27.4717, 153.0521], [-27.4703, 153.0502], [-27.4686, 153.0481], [-27.4669, 153.0498]];

/** The Great Court of the University of Queensland, where the map has every tree and also draws a wood over part of the lawn. */
const GREAT_COURT = [[-27.4973, 153.0122], [-27.4968, 153.0143], [-27.4978, 153.0141], [-27.4981, 153.0129], [-27.4976, 153.0121]];

/** Anzac Square, where the map has every tree. The satellite added more in the middle of the paths. */
const ANZAC = [[-27.46697, 153.0267], [-27.46644, 153.02618], [-27.4661, 153.02662], [-27.46663, 153.02715]];

/** The terrace and the car park of the lookout on Mt Coot-tha, and the slope below them toward the city. The map draws one wood over all of it, which closed the view. */
const LOOKOUT = [[-27.4851, 152.95885], [-27.48475, 152.9589], [-27.4839, 152.9598], [-27.4845, 152.9607], [-27.4853, 152.9607], [-27.48545, 152.9592]];

/** The council's open data that contributed files use: `houses.json` and the ferry landings at Dockside and Mowbray Park. */
const COUNCIL = [
  { name: "Brisbane City Council, Traditional building character overlay, changed by OpenCities", license: "CC BY 4.0", url: "https://data.brisbane.qld.gov.au/explore/dataset/cp14-traditional-building-character-overlay/", used: "How common old timber houses are in each part of the city" },
  { name: "Brisbane City Council, Ferry terminals, changed by OpenCities", license: "CC BY 4.0", url: "https://data.brisbane.qld.gov.au/explore/dataset/ferry-terminals/", used: "Two ferry landings" },
];

// Approximate road levels over the railway. For the mapped bridge ways,
// allow for the deck and a wire 5.7 m above the highest track. Heights in
// metres above sea level. The road builder grades the approaches.
const CROSSINGS = [
  [19.8, 9929671, 9929675], // Sandgate Road
  [15.5, 15393066, 19132730, 38263775], // Inner City Bypass at Mayne
  [39.3, 17597794, 173445923, 1294936691], // Wardell Street
  [18.5, 19137853], // Albion Overpass, east end
  [15.5, 19359528, 19359574, 1127504939], // Inner City Bypass at Bowen Hills
  [13.9, 22729974, 22729977, 22730154], // Southern Cross Way
  [23.7, 23616424, 23616426, 618002711], // Bowen Bridge Road
  [11.4, 28716375, 38269241], // Schneider Road, freight tracks
  [31.7, 1125804800, 1125804801, 1258023733, 1258023734], // Pacific Motorway
  [20.1, 1236902684, 610341748, 1236902686, 1236902687, 1236902688, 1236902689], // Fairfield Road
];
function roadSurvey(_p, low) {
  const heights = new Map(CROSSINGS.flatMap(([up, ...ways]) => ways.map((id) => [id, up - low])));
  return (id, x) => {
    if (id === 19137853) return Math.max(11.5, 18.5 - Math.max(0, 1020 - x) * 0.056) - low;
    if (id === 38263694 && x > 470) return 15.5 - (515 - x) * 0.062 - low;
    return heights.get(id);
  };
}

// Keep the trees the satellite sees between houses in the inner suburbs.
// Each row gives the latitude, longitude and radius in meters.
export const SUBURBS = [
  [-27.4591, 153.02575, 475], // Spring Hill
  [-27.45815, 153.0011, 735], // Paddington
  [-27.45243, 153.0083, 650], // Red Hill
  [-27.4827, 153.0374, 475], // Kangaroo Point
];

// Brisbane, from Mt Coot-tha in the west to the Gateway Bridge in the east. The council's list of street trees has no positions, so the satellite says how leafy the suburbs are. Whole suburbs such as Ashgrove and Hawthorne had streets and no houses on the map, so Overture adds those. The forest on Mt Coot-tha stays full, because people look down over it from the lookout. `mountains` draws the D'Aguilar Range past the map's edge.
export default {
  box: [-27.62, 152.86, -27.32, 153.2], ground: australiaGround, groundSource: AUSTRALIA, outlines: overturePieces, houses: unmapped, lighter: { stray: 9, least: 125 }, hilly: true, step: 25, towers: true, mountains: true, mostCanopy: 128_000, paved: true,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
  also: COUNCIL,
  roadSurvey,
  // The Gabba and Lang Park have roofs over their seats, so they are buildings and not plain bowls.
  roofed: ["r6669609", "r2424136"],
  greenery: {
    mapped: CENTRE,
    offStreets,
    everywhere: true, range: [0.28, 0.62], open: [GARDENS, NEW_FARM, ANZAC], cleared: [LOOKOUT, GREAT_COURT], groves: [[-27.4835, 152.96, 1000], ...SUBURBS], tile: 5, stray: 7, day: DRY, cover: ["ESA_WorldCover_10m_2021_v200_S30E150", "ESA_WorldCover_10m_2021_v200_S30E153"], source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://doi.org/10.5281/zenodo.7254221", used: "Which land has trees outside the parks on the map. How green each spot is comes from Copernicus Sentinel data 2026." } },
};
