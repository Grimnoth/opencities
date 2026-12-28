// Beemapally Dargah in Trivandrum as simple sections: walls, domes and towers, without its ornament. Its designer died in 2026, so it isn't a detailed model.
// Run with: node site/scripts/art/trivandrum-beemapally.mjs
import { writeFileSync } from "node:fs";

const { PI, cos, sin } = Math, AT = [8.456129257142857, 76.9344489857143], KY = 111320, KX = KY * cos((AT[0] * PI) / 180), A = (-15 * PI) / 180;
const PINK = "#d8889b", ROSE = "#c77c90", CREAM = "#eee2cc", ROOF = "#b28b88", sections = [];
/** A spot in the building's own frame, east and south in meters, as latitude and longitude. */
const spot = ([x, z]) => [AT[0] - (z * cos(A) - x * sin(A)) / KY, AT[1] + (x * cos(A) + z * sin(A)) / KX].map((v) => Number(v.toFixed(7)));
const add = (outline, base, top, more = {}) => sections.push({ outline: outline.map(spot), ...(base && { base }), top, wall: PINK, roofColor: ROOF, windows: "none", ...more });
const ring = (x, z, r, n = 16) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), z + r * sin((i / n) * 2 * PI)]);
const box = (x, z, w, d) => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];

add([[-8.82, -32.09], [20.66, -33.31], [20.68, 5.41], [-10.29, 5.05]], 0, 16.2, { windows: "separate" });
add([[-22.01, 24.72], [21.23, 25.28], [20.68, 5.41], [-10.29, 5.05], [-21.44, 4.95]], 0, 19.2, { windows: "separate" });
// The raised middle of the front.
add(box(5.92, -32, 11.4, 1.8), 16.2, 20.6);
for (const [x, z, y, r, h] of [[5.92, -22.37, 20.65, 4.74, 8.4], [-2.95, -23.51, 17.09, 3.33, 6.4], [14.69, -24.08, 17.09, 3.33, 6.4]]) add(ring(x, z, r, 24), 16.2, y + h, { roof: "dome", roofHeight: h, roofColor: PINK });
/** A round tower with a gallery at each height in `at`, and a dome. */
function tower(x, z, r, top, at) {
  let foot = 0, wide = r;
  for (const y of at) { add(ring(x, z, wide), foot, y - 0.5); add(ring(x, z, wide * 1.35), y - 0.5, y + 0.7, { wall: CREAM, roofColor: CREAM }); foot = y + 0.7; wide *= 0.9; }
  const dome = Math.round(r * 20) / 10; const neck = Number((top - dome - 0.1).toFixed(1)); add(ring(x, z, wide * 0.8), foot, neck); add(ring(x, z, wide * 1.2), neck, top, { roof: "dome", roofHeight: dome, roofColor: ROSE });
}
for (const x of [-7, 18.85]) tower(x, x < 0 ? -30.9 : -31.95, 1.39, 40.2, [16.7, 26.3, 35]);
for (const x of [0.45, 11.3]) tower(x, x < 5 ? -32.2 : -32.65, 0.88, 27.4, [22.9]);
for (const z of [8, 22.75]) tower(19.6, z, 1.77, 36.6, [16.5, 24, 31.4]);

writeFileSync("places/in/trivandrum/buildings/w906642944.json", JSON.stringify({
  id: "w906642944", name: "Beemapally Dargah", by: "eskrishnaram-ai",
  facts: { height: { value: 40.2, source: "https://southasiajournal.org/how-a-hindu-architect-became-the-mosque-man-of-kerala/", checked: "2026-12-27" } },
  shapeSources: ["https://www.openstreetmap.org/way/906642944", "https://commons.wikimedia.org/wiki/File:Beemapally_07.jpg", "https://commons.wikimedia.org/wiki/File:Beemapally_02.jpg", "https://commons.wikimedia.org/wiki/File:Beemapally_09.jpg"],
  notes: "The source gives the minarets as 132 feet. The walls, domes and other towers are estimated from photos. The shape is simple on purpose, because the designer's copyright may still apply to 3D copies.", sections,
}, null, 2) + "\n");
console.log(`${sections.length} sections`);
