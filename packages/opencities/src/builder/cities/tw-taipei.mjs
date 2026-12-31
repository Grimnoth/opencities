import { clear } from "../clear.mjs";
import { insideOf } from "../geo.mjs";
import { unmapped } from "../rio.mjs";
import { FLOOR } from "../taichung.mjs";
import { taipeiPieces } from "../taipei.mjs";
import { TAIWAN_GROUND, taiwanGround } from "../taiwan.mjs";

// The survey keeps a hump of up to 3 m where the memorial hall's terraces stand, and a dent under Taipei 101. Both stand on flat ground: a middle, how far the flat part reaches in meters, and its height, that of the squares around it.
const FLAT = [[25.03464, 121.52182, 112, 6.7], [25.03368, 121.5648, 85, 8.8]];
// The floors of Longshan and Bao'an temples lie at 5.5 and 3.1 m. The ground under them stays 0.3 m lower, so that it doesn't show through.
const UNDER = [[25.03716, 121.49987, 55, 5.2], [25.07343, 121.51551, 60, 2.8]];
const lower = (up, lat, lon) => { for (const [a, b, r, level] of UNDER) { const t = Math.max(0, (Math.hypot((lat - a) * 110800, (lon - b) * 100870) - r) / 30); if (t < 1 && up > level) return level + (up - level) * t; } return up; };
const flatter = (ground) => (lat, lon) => { const up = ground(lat, lon); for (const [a, b, r, level] of FLAT) { const off = Math.hypot((lat - a) * 110800, (lon - b) * 100870), t = Math.min(1, Math.max(0, (off - r) / 30)); if (t < 1 && up !== null) return level + (up - level) * t; } return lower(up, lat, lon); };

// Outlines that a check of the finished map still found mostly in water, on a street or on a building that the map has already, as a point in each.
const STRAY = [[24.996454, 121.559357], [25.026431, 121.552964], [25.077994, 121.570393], [25.04455, 121.532145], [25.061319, 121.526504], [25.060834, 121.510248], [25.00548, 121.522002], [25.018684, 121.496542], [25.052988, 121.5765], [25.060657, 121.530768], [25.061282, 121.531778], [25.001198, 121.558268], [25.01232, 121.533552], [25.01235, 121.533644], [25.012428, 121.533683], [25.036935, 121.501659], [25.050105, 121.507091], [25.055824, 121.534758], [25.061533, 121.50996], [25.061674, 121.560518], [25.082792, 121.581262], [25.083143, 121.566731], [25.085952, 121.578197]];
const stray = ({ ring }) => { const holds = insideOf(ring); return STRAY.some(([lat, lon]) => holds([lon, lat])); };

// Taipei, in its basin with hills to the southeast and north. The map lacks most of the older houses in rows, and floors for many towers. `arcades` names shopping streets whose covered walkways are on the city's list of arcades without parked motorcycles.
export default {
  box: [24.96, 121.45, 25.12, 121.62],
  ground: async (box, say) => flatter(await taiwanGround(box, say)), groundSource: TAIWAN_GROUND, mountains: true, peaks: "named",
  outlines: taipeiPieces, houses: (pieces, taken, map) => clear(unmapped(pieces, taken), map).filter((q) => !stray(q)), floors: FLOOR, joins: true, square: true,
  // The memorial hall's park is a paved square and a boulevard between lawns.
  bareParks: ["r1506269"],
  // These stand below an elevated road, such as the weekend jade market under Jianguo South Road. The map names no height, and the usual one for their size went through the road. Their neighbors there with floors on the map have one or two.
  trueFloors: { w1022797465: 1, w674931331: 1, w674931326: 1, w674931327: 1, w673327068: 1, w673327072: 1, w1070996030: 1, w685311161: 1, w673327074: 1, w673327064: 1, w790651573: 1, w388827560: 1, w507783838: 1, w823329843: 1, w1071282030: 2 },
  arcades: ["衡陽路", "博愛路", "重慶南路一段", "南京西路", "延平北路一段", "延平北路二段", "長安西路", "桂林路", "西園路一段", "康定路", "峨嵋街", "昆明街"],
  // January 14, 2025, had no clouds at all, and Taipei's trees keep their leaves.
  greenery: { day: "S2A_MSIL2A_20250114T023041_R046_T51RUH_20250114T061830", cover: "ESA_WorldCover_10m_2021_v200_N24E120", source: { name: "Contains modified Copernicus Sentinel data 2025; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
  source: { name: "臺北市建築管理工程處 (Taipei City Construction Management Office), 臺北市建築執照套繪圖 2026, edited by OpenCities", license: "Open Government Data License, version 1.0 (Taiwan)", url: "https://data.taipei/dataset/detail?id=af067fb6-9e47-4f4c-a484-e72eba161319", used: "Buildings that OpenStreetMap doesn't have, and numbers of floors" },
};
