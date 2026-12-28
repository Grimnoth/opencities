// The lookout tower on the Dillblick hill, from 2015: four leaning posts around a wooden core, with a covered platform on top.
// The roof's place and height are from Hesse's surface model. The base of 6 by 6 m and the platform at 14 m are from the tower's Wikipedia article.
// The tower is new, so its design may be protected. It is a simple shape: plain posts, a plain core and flat bands. The slats, the stairs and the bracing are left out.
// Run with: node site/scripts/art/herborn-lookout.mjs herborn-lookout.glb
import { writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const t = survey(Number(process.argv[3])), WOOD = "wood #a98f6c", CORE = "wood #6f5a48", ROOF = "metal #4a4f55", DECK = "wood #7d6a55";
/** A box with four sides that may lean: its lower and upper outline as [west, south, east, north]. */
const box = (m, low, z0, high, z1) => {
  const ring = ([w, s, e, n], z) => [[w, s, z], [e, s, z], [e, n, z], [w, n, z]], a = ring(low, z0), b = ring(high, z1);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; t.quad(m, a[i], a[j], b[j], b[i]); }
  t.quad(m, ...b); t.quad(m, a[3], a[2], a[1], a[0]);
};
const square = (h, x = 0, y = 0) => [x - h, y - h, x + h, y + h];
for (const x of [-1, 1]) for (const y of [-1, 1]) box(WOOD, square(0.17, 2.83 * x, 2.83 * y), -3, square(0.17, 3.25 * x, 3.25 * y), 16.75);
box(CORE, square(1.7), 1.9, square(2.4), 13.3); box("concrete #9da3a5", square(1.6), -3, square(1.6), 1.9); box(CORE, square(1.6), 14, square(1.6), 16.75);
// The platform reaches out farther to the south. Its railing is three plain bands.
const deck = [-3.75, -4.9, 3.75, 3.75];
box(DECK, deck, 13.65, deck, 14);
for (const z of [14.15, 14.55, 14.95]) { const [w, s, e, n] = deck; for (const b of [[w, s, e, s + 0.06], [w, n - 0.06, e, n], [w, s, w + 0.06, n], [e - 0.06, s, e, n]]) box("wood #8b8175", b, z, b, z + 0.2); }
for (const h of [6.9]) { const q = 3.05; for (const b of [[-q, -q - 0.1, q, -q + 0.1], [-q, q - 0.1, q, q + 0.1], [-q - 0.1, -q, -q + 0.1, q], [q - 0.1, -q, q + 0.1, q]]) box(WOOD, b, h, b, h + 0.22); }
box(ROOF, square(3.65), 16.75, square(3.65), 17.05);
writeFileSync(process.argv[2] ?? "herborn-lookout.glb", glb(t.s));
