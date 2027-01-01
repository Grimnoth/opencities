import { WORLDCOVER, woodsFrom } from "../landcover.mjs";
import { overpass } from "../net.mjs";
import { SPAIN, spainGround } from "../spain.mjs";

/** Las Salinas, the old salt lagoon in the middle of town. OpenStreetMap calls it a marsh, which would be drawn as dry ground, but satellites see open water there. */
const lagoon = async () => (await overpass("[out:json][timeout:60];relation(10037488);out body geom;")).map((e) => ({ ...e, tags: { ...e.tags, natural: "water" } }));

/** The walls and the ridge of the Peñón, as [lat, lon]. From space its bushes look like lawns, but it is bare limestone between them. */
const CRAG = [[38.63596, 0.07408], [38.6356, 0.075], [38.63514, 0.07683], [38.63397, 0.07867], [38.63235, 0.08097], [38.63109, 0.08051], [38.63217, 0.07775], [38.63289, 0.07591], [38.63307, 0.07442], [38.6339, 0.0737], [38.6344, 0.0722], [38.6355, 0.0721]];

/** The old town's walking streets and squares, whose stone the map leaves out. The town says that they are paved with natural stone such as granite: https://calp.es/sites/default/files/BP%208%20-Buena%20Pr%C3%A1ctica%20Mejora%20movilidad%20peatonal%20y%20paisaje%20urbano.pdf (page read 2026-12-29). */
const OLD_TOWN = [28370910, 93232782, 118626348, 118626351, 140123681, 140123683, 140123686, 140124354, 140124355, 140124356, 140124769, 141325729, 240391056, 370674344, 370698765, 370703477, 370708110, 370710771, 370770708, 370770711, 371574448, 371685754, 371702368, 371741779, 371741780, 371925048, 372034299, 531071226, 1159854583];
/** Bulges and side pieces of the two seafront promenades, whose main walks are paving stones on the map. */
const SEAFRONT = [37656563, 482687612, 1056501450, 1056501451, 1056501456, 1056501457, 1056501459, 1056505810, 1056505811, 1056505813, 1056505814, 1056505817, 1056505819, 1056515297, 1056515298, 1056515299, 1056522616, 1056522618, 1056522623, 1056716429, 1056716431, 1056716435, 1056716437, 1056716441, 1056716445];
/** The church square, whose small dark setts show in an openly licensed photo: https://commons.wikimedia.org/wiki/File:Pla%C3%A7a_de_la_Vila_de_Calp.JPG */
const SQUARE = 370703477;

// Calpe, whose Peñón de Ifach rises 332 m straight out of the sea. Like Nazaré it needs bare rock and a height every 10 m, or its walls become slopes. The ground comes from the national laser scan.
export default {
  box: [38.6, 0.01, 38.68, 0.11], ground: spainGround, groundSource: SPAIN, mountains: true, step: 10, clearWalls: true,
  paved: true,
  // A few spots of seabed, 5 m down, would lift the open sea past the edge of the map above the water and draw it as a green plain.
  settle: (up) => up.map((v) => Math.max(v, 0)),
  // The map lacks the pines on the Peñón and most woods between the villas.
  woods: async (box, say, rock) => [...await woodsFrom(box, say, rock), ...await lagoon()], woodsSource: { ...WORLDCOVER, used: "Woods that OpenStreetMap doesn't have" },
  // April 19, 2026, had no clouds, and the slopes were still green from the winter rain. `dry` keeps trees off the seagrass, which looks green in the shallow bays.
  greenery: { day: "S2C_MSIL2A_20260419T105021_R051_T31SBC_20260419T161518", cover: "ESA_WorldCover_10m_2021_v200_N36E000", mapped: CRAG, dry: true,
    source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021 and 2026) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Gardens, farmland and wild trees that the map doesn't have" } },
  surfaces: { ...Object.fromEntries([...OLD_TOWN, ...SEAFRONT].map((id) => [id, "paving_stones"])), [SQUARE]: "sett" },
};
