import sharp from "sharp";
import { CONE, ROUND } from "../../engine/tree-shapes.mjs";
import { bareGround, GEDTM } from "../gedtm.mjs";
import { METERS } from "../geo.mjs";
import { getBytes } from "../net.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const COVER = "ESA_WorldCover_10m_2021_v200_N09E075", FOREST = 10, MEADOW = 30;

/** Where pines stand, in cells of 0.00018 degrees from the northwest corner. Infrared light shows them much darker than the grass and the other trees. The outline is OpenStreetMap's way 84017535, and the gaps are glades inside it. */
const PINES = { north: 9.659, west: 76.928, cell: 0.00018, rows: `
....................................#
.................................#.####
...............................##.#######
.............................###.##########
..........................####...###########.#
........................##############################
......................##########################################
....................############################.#######.#######
.................###############################################
................################################################
..............#################################################
............##########...######################################
..........###..########......#################################
.........####.##########......############.###################
.......###..#############........##.##########################
.....############..#..####...##.....#########.###############
.....###############.######..####.#####################..####
.......##############.####...################################
..........###############....#########################.######
...........############.#....######.##########################
...........###########.#.....##..###.######################.####
............############.########....##..#################.######
............############.##.##..........#####..####################
............##############..##...........###.###..##################
............###########.##..#..........#.....#..#.#.###############
..............##.#########.##..........##.....####..##############
................##.####.##..##........###.....##.....#.#######.##
...................#######.##........####...........#.######.###
....................##.###...###....#....##............#..#####
.....................#####.........###..#####..............##
......................##..........###.#.#...#
...............................##.....#.#..#..##
............................#.##....#...#####...#
.................................#.##..#..##.##..#
.....................................##..##.##..##.#
.........................................##..#.##..###
.........................................#.###.#..##..#
.......................................#####....##..#
.......................................#####....#.##
..........................................#..#.#..#
...................................................#`.trim().split("\n") };
// The first four rows of the grid are empty.
PINES.north -= 4 * PINES.cell;
const isPine = (lat, lon) => PINES.rows[Math.floor((PINES.north - lat) / PINES.cell)]?.[Math.floor((lon - PINES.west) / PINES.cell)] === "#";

/** Where people look from: the town, the lake, Kurishumala, Thangal Para, the meadows and the pine forest. Woods are full there and thin out from there. */
const EYES = [[9.6886, 76.9069], [9.6875, 76.9099], [9.677, 76.8874], [9.6655, 76.908], [9.6667, 76.9246], [9.6545, 76.9346], [9.6431, 76.9231]];
const MOST = 110000;

/** The woods, as the land cover of 2021 has them, and the pines. The meadows and tea gardens stay open, with a tree here and there. Where each tree stands, how tall it is and how many shade the tea are guesses. */
async function trees([south, west, north, east]) {
  const SIZE = 1024, kx = METERS * Math.cos((((south + north) / 2) * Math.PI) / 180), roll = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const ask = new URLSearchParams([["collection", "esa-worldcover"], ["item", COVER], ["assets", "map"], ["rescale", "0,255"], ["resampling", "nearest"]]);
  const { data, info } = await sharp(await getBytes(`https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${[west, south, east, north].map((v) => v.toFixed(6)).join(",")}/${SIZE}x${SIZE}.png?${ask}`, { timeout: 60_000 })).raw().toBuffer({ resolveWithObject: true });
  const coverAt = (lat, lon) => data[(Math.min(SIZE - 1, Math.floor(((north - lat) / (north - south)) * SIZE)) * SIZE + Math.min(SIZE - 1, Math.floor(((lon - west) / (east - west)) * SIZE))) * info.channels];
  const pines = [], others = [];
  /** Spots about `apart` meters from each other, each with a steady number of its own. */
  const spots = (apart, [s, w, n, e], add) => {
    for (let j = 0, k = 1; s + (j * apart) / METERS < n; j++) for (let i = 0; w + (i * apart) / kx < e; i++, k++) add(s + ((j + 0.15 + 0.7 * roll(k)) * apart) / METERS, w + ((i + 0.15 + 0.7 * roll(k + 0.37)) * apart) / kx, k);
  };
  spots(7.5, [9.649, 76.927, 9.66, 76.942], (lat, lon, k) => { if (isPine(lat, lon)) pines.push({ lat, lon, tall: 20 * (0.75 + 0.4 * roll(k + 0.71)), shape: CONE }); });
  spots(10, [south, west, north, east], (lat, lon, k) => {
    const cover = coverAt(lat, lon), share = cover === FOREST ? 1 : cover === MEADOW ? 0.02 : 0;
    if (!share || roll(k + 0.19) > share || isPine(lat, lon)) return;
    const far = Math.min(...EYES.map(([a, b]) => Math.hypot((lat - a) * METERS, (lon - b) * kx)));
    others.push([-Math.log(1 - roll(k + 0.53)) * (1 + (far / 750) ** 2), { lat, lon, tall: (cover === FOREST ? 13 : 9) * (0.65 + 0.6 * roll(k + 0.71)), shape: ROUND }]);
  });
  return [...pines, ...others.sort((a, b) => a[0] - b[0]).slice(0, MOST - pines.length).map(([, t]) => t)];
}

/** The top of Kurishumala: south, west, north and east. */
const SUMMIT = [9.6765, 76.8866, 9.6777, 76.8876];

const COVERED = { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access" };

// Vagamon, on grass hills about 1,000 m up at the edge of the Western Ghats, which fall over 800 m to the west within 3 km. The map lacks most of its houses.
export default {
  box: [9.6, 76.84, 9.75, 76.985], mountains: true, step: 20, hilly: true, mostTrees: MOST,
  // The bare ground model takes the forest off the hills. Nothing is lowered under the roads, because they really are steep here.
  ground: (box, say = () => {}) => (say("Reading bare ground from GEDTM30..."), bareGround(box)),
  groundSource: GEDTM,
  outlines: overturePieces,
  // Photos show the church and the office on top of Kurishumala with one floor, so the huts beside them get one too.
  houses: (pieces, taken) => unmapped(pieces, taken).map((q) => (q.ring.every(([x, y]) => x > SUMMIT[1] && x < SUMMIT[3] && y > SUMMIT[0] && y < SUMMIT[2]) ? { ...q, floors: 1 } : q)),
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
  trees: { read: trees, every: true, source: { ...COVERED, used: "Where trees stand" } },
};
