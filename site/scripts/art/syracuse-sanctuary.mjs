// Santuario della Madonna delle Lacrime in Syracuse, plain on purpose:
//   node site/scripts/art/syracuse-sanctuary.mjs .cache/syracuse/sanctuary.glb
// The building was finished in 1994 and its designers' rights are still protected in Italy. So this is only a simple ribbed cone of gray concrete on a flat base, with the right footprint and height. It leaves out the windows, the entrances, the details of the front and the statue, and nobody should add them.
// The base's outline and its height of 7.7 m are from the Regione Siciliana's 1:2,000 survey (CC BY 4.0), in meters east and north of the spot below.
// The height is 94 m: a concrete cone of 74 m with a steel crown and statue of 20 m on top, from https://www.citymapsicilia.it/en/structure/sanctuary-of-madonna-delle-lacrime-our-lady-of-tears/?c=to-see
// An aerial photo on Wikimedia Commons with the horizon in it (Basilica Santuario Madonna delle Lacrime di Siracusa.jpg), measured against the surveyed outline, agrees: about 95 m to the top and 76 m to the end of the concrete, above the ground beside the building.
// A magazine page on the sanctuary's own site says 103 m, without saying from where. That doesn't fit the photo, unless it counts from a level below the ground: https://www.madonnadellelacrime.it/app/wp-content/uploads/2018/08/MADONNA_SIRACUSA.pdf
// The cone's width of 71.4 m at its foot is from that page too. Its slope is measured in the same photo. The crown is only a smooth point and a thin mast here.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, shape } from "./tools.mjs";

const { PI, cos, sin } = Math, s = shape();
export const SPOT = "37.074711, 15.28552";
const CONCRETE = "concrete #c3c2bc", FLOOR = "concrete #b2b1ab", METAL = "metal #8f8a80", TOP = 94, BASE = 7.7, RIBS = 22;
const OUTLINE = [[46.1,16.9],[37.0,12.1],[37.8,8.4],[48.1,8.9],[48.5,3.0],[38.6,1.3],[34.6,0.6],[34.5,-1.6],[38.6,-2.5],[48.4,-4.7],[47.4,-10.4],[33.4,-9.0],[32.6,-11.5],[45.0,-18.2],[42.6,-23.2],[34.4,-19.9],[29.0,-17.8],[27.8,-20.0],[30.6,-22.7],[38.0,-29.8],[34.4,-34.0],[31.0,-31.4],[22.8,-25.1],[21.0,-26.9],[28.2,-39.3],[23.3,-42.3],[19.3,-36.6],[14.9,-30.3],[12.8,-31.5],[15.7,-45.4],[10.8,-46.8],[5.5,-33.3],[3.4,-33.6],[2.5,-47.8],[-3.5,-47.8],[-3.8,-33.4],[-6.0,-32.9],[-11.3,-46.6],[-16.8,-44.7],[-14.8,-36.9],[-13.2,-30.6],[-15.4,-29.9],[-19.9,-35.9],[-24.0,-41.3],[-28.6,-38.0],[-21.6,-25.7],[-23.1,-24.2],[-34.4,-32.9],[-38.4,-28.4],[-31.6,-22.2],[-27.8,-18.6],[-29.0,-16.4],[-34.2,-18.4],[-42.1,-21.5],[-44.6,-16.0],[-31.9,-9.9],[-32.6,-7.6],[-46.8,-8.6],[-47.5,-2.7],[-33.6,-0.5],[-33.4,2.1],[-38.2,3.1],[-47.3,5.1],[-46.2,11.0],[-32.4,9.8],[-32.0,11.7],[-44.0,18.7],[-41.3,23.8],[-32.5,20.2],[-28.4,18.5],[-27.1,20.0],[-30.5,23.6],[-36.9,30.6],[-32.9,34.9],[-22.2,25.9],[-20.1,27.4],[-26.9,40.1],[-21.9,43.1],[-16.1,34.8],[-13.9,31.5],[-11.6,32.2],[-12.5,36.4],[-14.7,46.1],[-9.1,47.7],[-4.8,34.1],[-2.6,34.4],[-1.3,48.4],[4.7,48.5],[5.0,34.0],[7.2,33.9],[12.4,47.1],[18.0,45.4],[15.7,36.6],[14.3,31.4],[16.6,30.5],[20.2,35.4],[25.1,41.8],[29.8,38.5],[22.4,26.1],[24.6,24.7],[35.9,33.4],[39.3,28.8],[32.5,22.5],[28.6,18.9],[29.8,16.8],[35.6,19.0],[43.9,22.2]];
const area = OUTLINE.reduce((t, [x, y], i) => { const [a, b] = OUTLINE[(i + 1) % OUTLINE.length]; return t + x * b - a * y; }, 0), ring = area < 0 ? [...OUTLINE].reverse() : OUTLINE;

// The flat base.
ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; s.quad(CONCRETE, [p[0], 0, -p[1]], [q[0], 0, -q[1]], [q[0], BASE, -q[1]], [p[0], BASE, -p[1]]); });
for (const f of ShapeUtils.triangulateShape(ring.map(([a, b]) => new Vector2(a, b)), [])) s.tri(FLOOR, ...f.map((i) => [ring[i][0], BASE, -ring[i][1]]));

// The cone, from [height, radius] pairs. Each rib stands out a little from the surface beside it.
const cone = [[BASE - 0.1, 35.7], [16.2, 29], [25.2, 23.5], [34.2, 19.5], [42.7, 16], [51.2, 12.5], [59.7, 9], [67.7, 5.2], [74, 3.4]];
s.skin(CONCRETE, cone.map(([y, r]) => Array.from({ length: RIBS * 4 }, (_, i) => { const a = (i / (RIBS * 4)) * 2 * PI, q = r * (i % 4 < 2 ? 1 : 0.94); return [q * cos(a), y, -q * sin(a)]; })));
s.skin(METAL, [[74, 3.1], [82, 1.8], [82.1, 0.8], [TOP, 0.4]].map(([y, r]) => Array.from({ length: 12 }, (_, i) => [r * cos((i / 12) * 2 * PI), y, -r * sin((i / 12) * 2 * PI)])));

const file = process.argv[2];
if (!file) throw new Error("Say where to save the model, such as .cache/syracuse/sanctuary.glb");
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, glb(s));
