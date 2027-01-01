// The terrace and the parking lot beside the restaurant Piazza di Spagna in Calpe, and the restaurant itself as a few plain sections.
//   node --experimental-strip-types site/scripts/art/calpe-piazza.mjs OUT.glb
//   npm run landmark -- places/es/calpe OUT.glb --building w383276683 --name "Piazza di Spagna terrace" ... (the whole command is in places/es/calpe/LESSONS.md)
// It also writes places/es/calpe/buildings/w383276704.json.
// Everything stands where the official aerial photo shows it (PNOA, Instituto Geográfico Nacional, CC BY 4.0, scne.es). Heights, wall colors and the cars are estimates.
import { writeFileSync } from "node:fs";
import { grounds } from "./wasatch-grounds.mjs";
import { gon, rect, roll } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node --experimental-strip-types site/scripts/art/calpe-piazza.mjs OUT.glb");
const { PI, cos } = Math, KX = 111320 * cos((38.641 * PI) / 180), PHOTO = [38.6529, 0.0687], STEP = 100 / 1200;
// Spots in the photo, whose picture is 1200 points and 100 m wide: the building in latitude and longitude, the grounds in meters from the model's own spot.
const geo = ([x, y]) => [PHOTO[0] + ((600 - y) * STEP) / 111320, PHOTO[1] + ((x - 600) * STEP) / KX].map((v) => Math.round(v * 1e7) / 1e7);
export const AT = geo([400, 480]);
const px = ([x, y]) => [(x - 400) * STEP, (480 - y) * STEP];

// ---- The restaurant: a long low house with a red roof, and a dining room under a white awning along the avenue. ----
const HOUSE = [[381, 817], [594, 719], [642, 828], [422, 919]], AWNING = [[511, 644], [625, 600], [667, 622], [689, 656], [717, 717], [753, 811], [667, 856], [594, 694], [528, 683]], ROOM = [[522, 649], [624, 609], [661, 629], [682, 661], [709, 720], [742, 808], [669, 846], [600, 688], [532, 676]], PORCH = [[489, 706], [572, 675], [592, 717], [500, 758]], SHED = [[333, 789], [372, 783], [381, 817], [344, 828]];
const S = (ring, top, wall, roofColor, o = {}) => ({ outline: ring.map(geo), top, wall, roofColor, windows: "none", ...o });
const WHITE = "#efe9dc", RED = "#a8483c", CLOTH = "#f3f3ef";
const sections = [
  S(HOUSE, 4, WHITE, RED, { windows: "separate" }), S(SHED, 2.8, WHITE, RED), S(PORCH, 3.1, WHITE, "#a9a69d"),
  S(ROOM, 3, "#55656b", CLOTH, { windows: "glass" }), S(AWNING, 3.35, CLOTH, CLOTH, { base: 3 }),
  // Two chimneys on the red roof.
  ...[[462, 795], [600, 758]].map(([x, y]) => S([[x - 9, y - 6], [x + 9, y - 6], [x + 9, y + 6], [x - 9, y + 6]], 4.8, WHITE, "#8e8a82", { base: 4 })),
];
writeFileSync(new URL("../../../places/es/calpe/buildings/w383276704.json", import.meta.url), `${JSON.stringify({ id: "w383276704", name: "Piazza di Spagna", by: "journeysbyjoke", shapeSources: ["https://www.openstreetmap.org/way/383276704", "https://www.ign.es/wms-inspire/pnoa-ma"], notes: "A simple shape. The outlines and the roof colors follow Spain's official aerial photo (PNOA). The heights are estimates for one floor, and so are the color of the walls and the windows.", sections }, null, 2)}\n`);

// ---- The parking lot. ----
const k = grounds("es/calpe", AT), ASPHALT = "dull #8d8b86", STONE = "stone #cdbfa4";
k.area(ASPHALT, [[196, 365], [300, 322], [432, 288], [470, 345], [560, 510], [578, 535], [383, 632], [433, 742], [500, 760], [381, 815], [345, 795], [322, 770], [318, 690], [246, 655], [232, 610]].map(px), 0.06, { cell: 2.5 });
k.hold([[432, 288], [300, 322], [196, 365], [232, 610], [246, 655]].map(px), (x, y) => k.ground(x, y) + 0.7, { m: STONE, cap: STONE, joint: STONE, thick: 0.25, deep: 0.5 });
// Cars in the spots that are used in the photo. Their colors are made up.
for (const [i, [x, y, t, big]] of [[372, 345, -62], [404, 318, -62], [238, 420, 3], [268, 470, 5, true], [262, 513, 5], [268, 550, 6], [300, 587, 6, true], [410, 573, -68], [465, 545, -66], [527, 512, -62], [366, 737, -65]].entries()) k.car(...px([x, y]), t, ["#f0f1f0", "#9da3a7", "#23272b", "#dfe2e4", "#5b6066", "#8c2a2c"][Math.floor(roll(i * 3.7 + 2) * 6)], big);

// ---- The terrace: a hedge around it, tables with chairs, and parasols. ----
k.area("stone #b7ab98", [[383, 632], [578, 535], [594, 566], [511, 640], [526, 684], [572, 675], [489, 706], [498, 752], [433, 742]].map(px), 0.09, { cell: 2.5 });
k.hedge([[592, 568], [577, 536], [384, 632], [434, 740], [452, 733]].map(px), { wide: 0.9, high: 1.1 });
const CREAM = "paint #f4f1e8", IRON = "metal #5b5f60", CHAIR = "paint #e9e6de";
const table = ([x, y], turn) => { k.post(CREAM, x, y, [[0.45, 0.7], [0.45, 0.76]], 12); k.post(IRON, x, y, [[0.22, 0.1], [0.04, 0.14], [0.04, 0.7]], 8); for (let i = 0; i < 4; i++) { const a = ((turn + i * 90) * PI) / 180, c = [x + 0.8 * cos(a), y + 0.8 * Math.sin(a)], b = [x + 1 * cos(a), y + 1 * Math.sin(a)]; k.slab(CHAIR, ...c, 0.42, 0.42, 0.42, 0.47, turn + i * 90); k.slab(CHAIR, ...b, 0.04, 0.42, 0.47, 0.88, turn + i * 90); for (const s of rect(...c, 0.38, 0.38, turn)) k.bar(IRON, k.on(...s, 0.08), k.on(...s, 0.42), 0.03); } };
const parasol = ([x, y], r, n, turn) => { const g = k.ground(x, y), at = (q, z) => [gon(x, y, q, n, turn), g + z]; k.post(IRON, x, y, [[0.035, 0.08], [0.035, 2.6]], 6); k.skin(CREAM, [at(r, 2.05), at(r, 2.2), at(0.03, 2.75)], { cap: false }); k.skin(CREAM, [at(0.03, 2.7), at(r, 2.05)], { cap: false }); };
const SEATS = [[422, 642], [444, 631], [470, 617], [494, 603], [517, 592], [436, 681], [447, 711], [478, 683], [503, 678]];
SEATS.forEach((p, i) => { table(px(p), 26 + 45 * (i % 2)); parasol(px(p), 1.15, 8, 22); });
table(px([558, 569]), 26); parasol(px([558, 569]), 2.4, 4, 71);
k.save(out);
