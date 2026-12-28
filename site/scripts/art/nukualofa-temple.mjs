// The Nuku'alofa Tonga Temple as a few plain shapes, on purpose: the walls, roofs, stepped tower, entrance roof and spire, in plain colors.
// No windows, art glass, carved words or statue.
//   node site/scripts/art/nukualofa-temple.mjs OUT.glb
import { kit } from "./temple-kit.mjs";
import { box, canopy, EAVE, L, roofs, tower, TOWER, u0, VT, WALLS } from "./nukualofa-temple-massing.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/nukualofa-temple.mjs OUT.glb");
const k = kit(), WALL = "paint #efede6", EDGE = "paint #f6f5f1", ROOF = "slate #6c6560", SPIRE = "paint #e4e2da", DOOR = "paint #56534e";
WALLS.forEach((a, i) => { const w = k.wall(WALL, L(...a), L(...WALLS[(i + 1) % WALLS.length]), -3, EAVE); w.done(); });
roofs(k, ROOF, EDGE);
tower(k, WALL);
const [w, d, , high] = TOWER[0]; box(k, WALL, u0 - w, u0 + w, VT + d - 0.5, VT + d, 0, high);
box(k, DOOR, u0 - 2, u0 + 2, 27.8, 27.86, 0, 3);
canopy(k, EDGE);
// The spire, ending in a plain point.
const [x, y] = L(u0, VT);
k.lathe(SPIRE, x, y, [[0.42, 22.9], [0.3, 23.6], [0.14, 24.2], [0.1, 28.2], [0.01, 29]], 10);
k.save(out);
