// The Netherlands Carillon in Arlington, Virginia: an open steel tower of 1960 with its bells, on a plaza of slate with a low wall.
// Sizes come from the National Park Service: 127 feet high, 36 feet wide, 25 feet deep, decks at 60 and 84 feet, and a plaza of 93 feet with a wall of 14 inches.
// The widths of the posts, the louvers and the cabin are read from the open photos that SOURCES.md lists. The two bronze lions are left out, because they are sculptures.
//   node site/scripts/art/netherlands-carillon.mjs OUT.glb
import { kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), k = kit(), FOOT = 0.3048;
if (!out) throw new Error("Say where to save it.");
const TOP = 127 * FOOT, LONG = 36 * FOOT, DEEP = 25 * FOOT, LOW = 60 * FOOT, HIGH = 84 * FOOT, PLAZA = 93 * FOOT;
const STEEL = "metal #3b4346", PANEL = "metal #465054", DARK = "metal #2d3437", BRONZE = "metal #6f6647", SLATE = "slate #6d7478", LAVA = "stone #55524f", GLASS = "glass #41525e";
const POST = 0.6, x1 = DEEP / 2 - POST / 2, y1 = LONG / 2 - POST / 2, floor = 0.15;

// The plaza, and its wall with an opening to the east, toward the Mall.
k.box(SLATE, 0, 0, PLAZA, PLAZA, -1.2, floor);
const edge = PLAZA / 2 - 0.25, wall = floor + 14 * 0.0254;
k.box(LAVA, -edge, 0, 0.5, PLAZA, -1.2, wall);
for (const s of [-1, 1]) { k.box(LAVA, 0, s * edge, PLAZA, 0.5, -1.2, wall); k.box(LAVA, edge, s * (PLAZA / 4 + 1.5), 0.5, PLAZA / 2 - 3, -1.2, wall); }

/** A ring of beams around the tower at one height. */
const ring = (m, low, high, wide = POST) => { for (const s of [-1, 1]) { k.box(m, s * x1, 0, wide, LONG - 2 * POST, low, high); k.box(m, 0, s * y1, DEEP - 2 * POST, wide, low, high); } };
// Four corner posts run the whole height. Thinner ones stand beside the shaft up to the upper deck.
for (const x of [-x1, x1]) for (const y of [-y1, y1]) k.box(STEEL, x, y, POST, POST, floor, TOP);
for (const x of [-x1, x1]) for (const y of [-2.35, 2.35]) k.box(STEEL, x, y, 0.34, 0.34, floor, HIGH);
ring(STEEL, TOP - 0.6, TOP);
// The shaft around the stairs: closed panels to the east and west, and open steps between them.
for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.box(PANEL, s * (x1 - 0.1), 0, 0.14, 4.3, floor + i * 1.95 + 0.02, floor + (i + 1) * 1.95 - 0.02);
for (const s of [-1, 1]) k.box(DARK, s * (x1 - 0.2), 0, 0.06, 4.3, floor, LOW - 0.4);
for (let i = 0; i < 7; i++) { const a = floor + i * 2.52, s = i % 2 ? 1 : -1; k.bar(DARK, [-2.2 * s, 0.75 * s, a], [2.2 * s, 0.75 * s, a + 2.52], 1.2, 0.18); k.box(DARK, 2.5 * s, 0, 0.9, 2.9, a + 2.42, a + 2.52); }
// The lower deck, with its rail.
const deck = (z) => { k.box(STEEL, 0, 0, DEEP - 0.1, LONG - 0.1, z - 0.5, z); for (const h of [0.55, 1.1]) ring(DARK, z + h - 0.05, z + h, 0.06); for (const s of [-1, 1]) { for (let y = -4; y <= 4; y += 1) k.box(DARK, s * x1, y, 0.05, 0.05, z, z + 1.1); for (let x = -2; x <= 2; x += 1) k.box(DARK, x, s * y1, 0.05, 0.05, z, z + 1.1); } };
deck(LOW); deck(HIGH);
// The chamber of the large bells behind louvers, between the decks.
const from = LOW + 2.7; ring(STEEL, from - 0.35, from);
for (let z = from + 0.15; z < HIGH - 0.6; z += 0.42) ring(PANEL, z, z + 0.24, 0.16);
for (const s of [-1, 1]) for (const y of [-3.6, -1.2, 1.2, 3.6]) k.box(STEEL, s * x1, y, 0.14, 0.14, from, HIGH);
/** A bell that hangs from its crown at height `z`. */
const bell = (x, y, z, r, n = 14) => k.lathe(BRONZE, x, y, [[r, z - r * 1.75], [r * 0.9, z - r * 1.6], [r * 0.68, z - r * 1.1], [r * 0.58, z - r * 0.5], [r * 0.5, z - r * 0.2], [r * 0.2, z]], n, { base: true });
[[-1.7, -3.3, 1.02], [1.6, -3.3, 0.92], [-1.7, -0.9, 0.84], [1.6, -0.9, 0.78], [-1.7, 1.3, 0.72], [1.6, 1.3, 0.66], [-1.7, 3.3, 0.62], [1.6, 3.3, 0.58]].forEach(([x, y, r]) => bell(x, y, HIGH - 0.65, r, 18));
// The cabin of the player on the upper deck, and the frame of the small bells over it.
const CABIN = HIGH + 2.9, FRAME = TOP - 4.6;
k.box(PANEL, 0, 0, 3.4, 3.9, HIGH, HIGH + 0.9); k.box(GLASS, 0, 0, 3.3, 3.8, HIGH + 0.9, CABIN - 0.2); k.box(STEEL, 0, 0, 3.8, 4.3, CABIN - 0.2, CABIN);
for (const x of [-1.7, 1.7]) for (const y of [-1.95, 1.95]) k.box(STEEL, x, y, 0.28, 0.28, HIGH, FRAME);
k.prism(STEEL, rect(0, 0, 3.9, 4.4), FRAME, FRAME + 0.3, { base: true });
for (let row = 0; row < 5; row++) {
  const z = FRAME - 0.1 - row * 1.02, r = 0.4 - row * 0.035, n = 5 + row;
  for (const x of [-1.25, 0, 1.25]) { k.box(DARK, x, 0, 0.12, 3.8, z, z + 0.1); if (row * 1.02 + r * 1.75 < FRAME - CABIN - 0.1) for (let i = 0; i < n; i++) bell(x, -1.6 + (3.2 * i) / (n - 1), z, r, 10); }
}
k.save(out);
