import { DAY, HACHIJO, roofColors } from "../hachijo.mjs";
import { formOf } from "../lazio.mjs";
import { plateau, plateauGround } from "../plateau.mjs";
import { unmapped } from "../rio.mjs";

const hex = (rgb) => `#${rgb.map((v) => Math.round(48 + v * 182).toString(16).padStart(2, "0")).join("")}`;
/** Trees hang over many small roofs, and a green one is more often a treetop than paint. */
const leafy = ([r, g, b]) => g > r * 1.12 && g > b * 1.12;

/** The government measured each building's height and outline, but no roof. Its color comes from the aerial photo. The shape is a typical one for the island: typhoons cross it every year, so houses have a low hip or gable of painted steel, and larger buildings are flat concrete. */
async function buildings(box, say) {
  const list = await plateau(box, say), colors = await roofColors(list.map((q) => q.ring), say);
  return list.map((q, k) => {
    const { size, full, wide } = formOf([...q.ring, q.ring[0]]), color = colors[k], [least, most] = color ? [Math.min(...color), Math.max(...color)] : [0, 0], id = Math.round(q.ring[0][0] * 1e6);
    // Bare concrete is light and has no color.
    const concrete = color && most - least < 0.05 && least > 0.42 && size > 150, low = q.m < 9.5 && size > 30 && size < 420 && full > 0.62 && !concrete;
    return { ...q, main: size >= 45, roof: low ? (id % 5 < 3 ? "hipped" : "gabled") : "flat", rise: low ? Math.round(Math.min(1.9, Math.max(0.6, wide * 0.14)) * 10) / 10 : 0, ...(color && !leafy(color) && { colour: hex(color) }) };
  });
}

const MODEL = { name: "Project PLATEAU, Ministry of Land, Infrastructure, Transport and Tourism (Japan), edited by OpenCities", license: "CC BY 4.0, also usable under the ODbL", url: "https://www.mlit.go.jp/plateau/", used: "Ground heights, building heights, and houses that OpenStreetMap doesn't have" };

// Hachijō, two volcanoes in the Pacific joined by a low saddle, with a smaller island beside them. The map's outlines were drawn from PLATEAU, so nearly every building has a measured height.
// The ground has no `peaks`: the marker of the higher volcano stands in the middle of its crater, so raising the ground there would fill the crater. It has no `mountains` either, because the land doesn't go on past the edge of the map. That is open sea.
// Mappers copied some heights from the same survey, and rounded them. `wrong` swaps those for the survey's own, which come with a roof.
export default {
  box: HACHIJO, outlines: buildings, houses: unmapped, wrong: (tags, said, m) => Math.abs(said - m) < 1.5, ground: plateauGround, whole: true, hilly: true, step: 20,
  // Date palms line some streets of the towns on the saddle. The share of the typical trees is a guess, because no open survey counts them.
  palms: (lat, lon) => (lat > 33.1 && lat < 33.13 && lon > 139.76 && lon < 139.815 ? 0.08 : 0),
  source: MODEL, groundSource: MODEL,
  greenery: { day: DAY, cover: "ESA_WorldCover_10m_2021_v200_N33E138",
    source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
};
