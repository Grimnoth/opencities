// Makes Calpe's river dry, as it nearly always is: node --experimental-strip-types site/scripts/art/calpe-rivers.mjs
// OpenStreetMap marks the Barranc del Quisi `intermittent=yes`, but the builder draws every river as water. Without that water, the ground's own aerial photo (PNOA) shows the real bed: grass and reeds above the avenue, and a paved channel below it.
// Run it after every `npm run new`. Running it twice changes nothing.
import { readFileSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const folder = new URL("../../../places/es/calpe/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
/** The middle of the Barranc del Quisi from the hills to the beach, tunnels included, within 4 m: ways 452482671 to 97235477 on OpenStreetMap, read 2026-12-29. */
const QUISI = [[38.67398, 0.04920], [38.67355, 0.04925], [38.67280, 0.04948], [38.67267, 0.04959], [38.67255, 0.04987], [38.67217, 0.05157], [38.67192, 0.05218], [38.67168, 0.05242], [38.67106, 0.05245], [38.67056, 0.05223], [38.67028, 0.05221], [38.67015, 0.05228], [38.67001, 0.05250], [38.66973, 0.05276], [38.66957, 0.05282], [38.66879, 0.05282], [38.66839, 0.05296], [38.66729, 0.05289], [38.66691, 0.05299], [38.66633, 0.05344], [38.66480, 0.05521], [38.66407, 0.05511], [38.66231, 0.05457], [38.66126, 0.05462], [38.66096, 0.05470], [38.66061, 0.05491], [38.66009, 0.05557], [38.65986, 0.05579], [38.65967, 0.05587], [38.65911, 0.05550], [38.65813, 0.05465], [38.65762, 0.05456], [38.65690, 0.05460], [38.65658, 0.05442], [38.65625, 0.05454], [38.65597, 0.05478], [38.65552, 0.05562], [38.65524, 0.05593], [38.65494, 0.05611], [38.65482, 0.05609], [38.65387, 0.05572], [38.65325, 0.05559], [38.65291, 0.05541], [38.65244, 0.05489], [38.65189, 0.05455], [38.65114, 0.05387], [38.65097, 0.05358], [38.65072, 0.05343], [38.65003, 0.05351], [38.64902, 0.05399], [38.64854, 0.05402], [38.64805, 0.05438], [38.64787, 0.05443], [38.64756, 0.05441], [38.64720, 0.05421], [38.64626, 0.05434], [38.64546, 0.05426], [38.64491, 0.05401], [38.64474, 0.05387], [38.64464, 0.05366], [38.64368, 0.05300], [38.64233, 0.05168], [38.64153, 0.05159]];
/** Its water is drawn 12 m wide. The nearest pool or pond is more than 20 m from the line. */
const NEAR = 18;

const { to } = project(read("place.json").center), line = QUISI.map(([lat, lon]) => to({ lat, lon }).map((v) => v / 2)), scene = read("scene.json");
const away = ([x, y]) => Math.min(...line.slice(1).map((b, i) => { const a = line[i], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v))); return Math.hypot(x - a[0] - t * u, y - a[1] - t * v); }));
const isRiver = (r) => { for (let i = 0; i < r.length; i += 2) if (away([r[i] / 2, r[i + 1] / 2]) > NEAR) return false; return true; };
const kept = scene.water.filter((r) => !isRiver(r));
console.log(`Made ${scene.water.length - kept.length} pieces of river dry. ${kept.length} pools, ponds and the lagoon stay.`);
if (kept.length < scene.water.length) writeFileSync(`${folder}scene.json`, JSON.stringify({ ...scene, water: kept }));
