// Calgary Tower, the Scotiabank Saddledome and the Peace Bridge, as simple shapes on purpose, because their architects are living or it isn't known when they died.
// The sizes were read from the City of Calgary's 3D building models and from the 2020 laser scan in Canada's national height mosaic.
//   node site/scripts/art/calgary.mjs FOLDER
// Then put each on the map with npm run landmark. LESSONS.md in places/ca/calgary has the commands.
import { writeFileSync } from "node:fs";
import { glb, round, shape } from "./tools.mjs";

const folder = process.argv[2] ?? ".", { PI, cos, sin } = Math, CONCRETE = "concrete #c9c3b6", WHITE = "paint #e8e8e4", RED = "paint #a3283a", GLASS = "glass #3f525c", STEEL = "metal #b9bdbf";

// The tower: heights in meters over the street, and how wide it is there.
const t = shape(), rings = (...list) => list.map(([r, y]) => round(r, y));
t.skin(GLASS, rings([19, -3], [19, 12.5]));
t.skin(CONCRETE, rings([9, 12], [7.6, 40], [6.2, 75], [5.2, 110], [4.8, 141]), { cap: false });
t.skin(STEEL, rings([4.8, 139], [9, 141.5], [13.2, 147]), { cap: false });
t.skin(RED, rings([13.2, 147], [14.6, 151]), { cap: false });
t.skin(GLASS, rings([14.6, 151], [15.2, 153.5]), { cap: false });
t.skin(RED, rings([15.2, 153.5], [16, 158]), { cap: false });
t.skin(GLASS, rings([16, 158], [16, 161]), { cap: false });
t.skin(STEEL, rings([16, 161], [6.5, 165.5], [6, 169], [2, 169.5], [2, 173]));
t.bar(STEEL, [0, 172, 0], [0, 190.8, 0], 0.7);
writeFileSync(`${folder}/calgary-tower.glb`, glb(t));

// The Saddledome: the roof is a hyperbolic paraboloid that fits the City's model within about a meter. x is east and n is north.
const s = shape(), roof = (x, n) => 23.4 - 0.0177 * x - 0.0103 * n + 0.002 * x * x + 0.00393 * x * n - 0.00027 * n * n;
const edge = (r, down) => Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * 2 * PI, x = r * cos(a), n = r * sin(a); return [x, roof(x, n) - down, -n]; }), wall = (r, y) => round(r, y, 64);
s.skin(CONCRETE, [wall(57, -6), wall(57, 7), wall(61, 10), edge(65.5, 3)], { cap: false });
s.skin(CONCRETE, [edge(65.5, 3), edge(68, 2.6), edge(68, 0)], { cap: false });
s.skin(WHITE, [68, 56, 44, 32, 20, 9].map((r) => edge(r, 0)));
writeFileSync(`${folder}/saddledome.glb`, glb(s));

// The Peace Bridge: an open tube along the x axis, over the river. Its crossing bars are left out, so plain hoops stand for them.
const b = shape(), LONG = 63, HOOP = Array.from({ length: 13 }, (_, i) => { const a = ((-20 + (i / 12) * 220) * PI) / 180; return [4.1 * cos(a), 7.9 + 3.4 * sin(a)]; }), at = (x, [z, y]) => [x, y, z];
b.box(CONCRETE, 0, 0, LONG * 2, 6.4, 5, 5.9);
for (const z of [-3.6, 3.6]) b.bar(RED, [-LONG, 6.2, z], [LONG, 6.2, z], 0.7, 1.4);
for (let x = -LONG + 1; x <= LONG - 1 + 0.01; x += (LONG * 2 - 2) / 20) for (let i = 1; i < HOOP.length; i++) b.bar(RED, at(x, HOOP[i - 1]), at(x, HOOP[i]), 0.55);
for (const i of [4, 8]) b.bar(RED, at(-LONG, HOOP[i]), at(LONG, HOOP[i]), 0.5);
for (let i = 5; i <= 8; i++) { const p = HOOP[i - 1], q = HOOP[i]; b.quad(GLASS, at(-LONG, p), at(LONG, p), at(LONG, q), at(-LONG, q)); b.quad(GLASS, at(-LONG, q), at(LONG, q), at(LONG, p), at(-LONG, p)); }
writeFileSync(`${folder}/peace-bridge.glb`, glb(b.turn(-47.5)));
