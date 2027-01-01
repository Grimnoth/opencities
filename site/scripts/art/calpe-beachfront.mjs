// Draws the apartment towers along Calpe's beaches as simple sections: node site/scripts/art/calpe-beachfront.mjs
// Outlines and floors are OpenStreetMap's, in calpe-beachfront.json. "towers" there are parts of an outline that stand taller than the rest, placed on Spain's official aerial photo.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const folder = join(import.meta.dirname, "../../../places/es/calpe/buildings");
mkdirSync(folder, { recursive: true });
const map = JSON.parse(readFileSync(new URL("calpe-beachfront.json", import.meta.url), "utf8"));
const FLOOR = 2.95, GROUND = 4, DEEP = 1.4;

// Compass ranges that a balcony side can face.
const ALL = [[0, 360]], S = [[100, 260]], N = [[280, 360], [0, 80]], E = [[20, 160]], W = [[200, 340]], NS = [...N, ...S], EW = [...E, ...W];
/** Colors are [wall, balcony, behind the balcony, roof]. `open` says which sides have balconies, and `piers` is [meters between piers, their width, their color].
 *  `steps` is [from, to, floors] along the building, from 0 to 1, starting in the west unless `along` gives another compass direction. */
const LOOKS = {
  // La Fossa beach, from the rocks in the north to Hotel Ifach.
  w376035221: { c: ["#c98f7c", "#ecd9bf", "#6b5350", "#9c3f3b"], piers: [7, 1.2], hip: 4 },
  w376035218: { c: ["#c98f7c", "#ecd9bf", "#6b5350", "#9c3f3b"], piers: [7, 1.2], hip: 3.5, low: 4.5, lowRoof: "#d9b08c" },
  w376071728: { c: ["#d6c5a6", "#e3d5b8", "#4d4742", "#b9ab97"], piers: [5.5, 0.9] },
  w375993397: { c: ["#e6cfa0", "#efdcb4", "#8a7a62", "#b5aa98"], open: EW, piers: [6, 1] },
  w375993394: { c: ["#ebe5d4", "#e6e0cf", "#3f4a52", "#8d8678"], open: EW, low: 5, lowRoof: "#5f3a33" },
  w376071727: { c: ["#dcdad4", "#ece8da", "#77808a", "#d8d3c8"], piers: [6.5, 2.4] },
  w375777116: { c: ["#e3ab72", "#efc08a", "#8a6248", "#c9b9a5"], piers: [5, 2] },
  w375777115: { c: ["#e6e4d8", "#f0eee2", "#6d7a80", "#3f8f66"], open: EW, low: 3.6, lowRoof: "#4c6f5c", edge: ["#3c8a62", 1.6] },
  w375777114: { c: ["#e6e4d8", "#f0eee2", "#6d7a80", "#6f8f56"], low: 3.6, lowRoof: "#b9b3a8", edge: ["#4a805c", 1.6] },
  w375765769: { c: ["#eee6d6", "#f3ece0", "#8d8577", "#d09a78"], floors: 12, piers: [7, 2.4], steps: [[0, 0.62, 12], [0.62, 0.82, 11], [0.82, 1, 9]] },
  w375768897: { c: ["#e6ddcc", "#f0e8d9", "#8f887c", "#cf9a80"], piers: [6, 2], steps: [[0, 0.55, 14], [0.55, 0.78, 13], [0.78, 1, 11]] },
  w375916919: { c: ["#d9dad4", "#eeeee6", "#7c8a92", "#d5cdbf"], low: 4, lowRoof: "#e6dfce" },
  w375768896: { c: ["#a5694c", "#e0c4a6", "#6b4a3c", "#b04f45"], piers: [5, 2.2] },
  w375765767: { c: ["#eeeee5", "#f6f4e9", "#8b979c", "#d9d4cb"], open: NS, piers: [9, 0.5], steps: [[0, 0.88, 9], [0.88, 1, 2]] },
  w375761211: { c: ["#dfe6ea", "#e3ecf1", "#5c6f80", "#dedbd6"], open: S, piers: [8, 0.6], tol: 1, steps: [[0, 0.12, 12], [0.12, 0.72, 13], [0.72, 0.93, 11], [0.93, 1, 1]] },
  w375759692: { c: ["#8b98a6", "#dfe5ea", "#44566a", "#bf8a68"], steps: [[0, 0.86, 12], [0.86, 1, 1]] },
  w375699898: { c: ["#d8c08a", "#e6cd92", "#c3c4bb", "#d9cbb5"], piers: [4, 0.7], low: 4.5, lowRoof: "#e9e1d3" },
  w375649877: { c: ["#e9c7ab", "#f0cdb2", "#8c6a58", "#c07a55"], open: NS, piers: [13, 4], tol: 1, edge: ["#efd3bd", 0.8] },
  w375648275: { c: ["#e9c7ab", "#f0cdb2", "#8c6a58", "#c07a55"], open: NS, piers: [13, 4], tol: 1, edge: ["#efd3bd", 0.8] },
  w375648274: { c: ["#ecceb2", "#f2d8bf", "#8c6a58", "#c07a55"], open: [...S, ...E], piers: [12, 3], steps: [[0, 0.82, 13], [0.82, 0.88, 12], [0.88, 0.94, 11], [0.94, 1, 9]], edge: ["#f2dcc8", 0.8] },
  w375594702: { c: ["#e3d3a0", "#dccf8f", "#6f6444", "#b5594c"], low: 4.5, lowRoof: "#e0cfae", steps: [[0, 0.06, 7], [0.06, 0.12, 9], [0.12, 0.18, 11], [0.18, 0.25, 13], [0.25, 0.7, 14], [0.7, 0.76, 13], [0.76, 0.82, 11], [0.82, 0.88, 9], [0.88, 0.94, 7], [0.94, 1, 5]], terrace: "#d9c08f" },
  w375586663: { c: ["#e9eff1", "#f4f6f5", "#6f93a5", "#cfd2d0"], open: EW, low: 5, lowRoof: "#d9cfc0", edge: ["#dfe8ea", 2.4] },
  w375583891: { c: ["#f1efe2", "#eef0e6", "#4fa7a8", "#b5594c"], open: EW, steps: [[0, 0.76, 11], [0.76, 1, 1]] },
  w375583892: { c: ["#e0d6cc", "#e8e0da", "#6a6068", "#e3dbcf"], tol: 0.8, steps: [[0, 0.3, 15], [0.3, 0.5, 14], [0.5, 0.7, 13], [0.7, 0.86, 12], [0.86, 1, 11]] },
  w375583886: { c: ["#e0d6cc", "#e8e0da", "#6a6068", "#d9b59c"] },
  w375562757: { c: ["#edc9a8", "#efc39c", "#7c5a48", "#d09a7c"], piers: [11, 1.6], tol: 0.8 },
  w375562756: { c: ["#dcd8cb", "#e9e4d5", "#80807e", "#c98a72"], open: NS, piers: [9, 1.5] },
  w375562755: { c: ["#e9e2d6", "#f0ebe1", "#8a7f72", "#b5594c"], open: EW, piers: [8, 1.5] },
  w375541128: { c: ["#dcbf92", "#ecd9b2", "#7a5c3e", "#d3a283"], fan: true, tol: 0.8, open: [[20, 200]], ribs: [9, 2.6, "#c98f62"], steps: [[0, 0.1, 12], [0.1, 0.22, 14], [0.22, 0.52, 16], [0.52, 0.6, 14], [0.6, 0.68, 12], [0.68, 0.76, 10], [0.76, 0.84, 8], [0.84, 0.92, 6], [0.92, 1, 4]] },
  w375544523: { c: ["#c9c4b4", "#dcd8ca", "#5f6a68", "#7d8f74"], tol: 1, floors: 5 },
  w375836226: { c: ["#dfe5e8", "#eef1f2", "#3f556b", "#dedcd6"], piers: [6, 0.8], edge: ["#eef0ef", 2.6] },
  w375836227: { c: ["#d6b58e", "#f0e2c4", "#7c6350", "#b5524a"], edge: ["#a9453f", 0.7] },
  w375836231: { c: ["#e59a63", "#df945f", "#6b4a48", "#a9503f"], tol: 0.4 },
  w375888826: { c: ["#ddd5ca", "#e9e3d8", "#8b857d", "#c9bfae"], open: [[60, 260]], piers: [6, 1.6], steps: [[0, 0.68, 13], [0.68, 1, 9]] },
  w375888827: { c: ["#e9dcc4", "#f0e6d4", "#8a8072", "#c98a72"], piers: [7, 0.7] },
  w375778571: { c: ["#e6d6b4", "#efe4cb", "#6f6a5a", "#c9a68c"], piers: [4.6, 1] },
  w375912540: { c: ["#e9e4d8", "#f0ead8", "#85817a", "#a9a69f"], open: NS },
  w376142430: { c: ["#e9d3ae", "#f0e0c0", "#7d6a55", "#b9b2a6"], open: NS, piers: [7, 1.5] },
  w376142431: { c: ["#e3cba4", "#eedcb8", "#7d6a55", "#a5a196"], open: NS, piers: [7, 1.5] },
  w376142429: { c: ["#ece7d8", "#f4f0e2", "#7c8286", "#c07a66"], piers: [7, 1.5] },
  w376142432: { c: ["#e9d3ae", "#f0e0c0", "#7d6a55", "#b98672"], open: NS, piers: [7, 1.5] },
  w376195019: { c: ["#eae4d4", "#f2edde", "#7f8488", "#c9bfb0"], piers: [6, 1.5] },
  w376195020: { c: ["#eae4d4", "#f2edde", "#7f8488", "#ddd6ca"], open: S },
  w376239518: { c: ["#e0d8c6", "#efe9dc", "#77706a", "#b9ab97"], piers: [5.5, 1.4] },
  w376241809: { c: ["#f1eade", "#f6f1e5", "#9a8f8a", "#bd5a50"], piers: [6, 2.5] },
  // Between La Fossa and the harbor.
  w375117759: { c: ["#d9d6cd", "#ebe5d3", "#8a8d90", "#d9a07c"], piers: [6, 0.6] },
  w375117762: { c: ["#e0b89e", "#eee3d4", "#857a72", "#cfc8bb"], piers: [8, 2.6] },
  w375112135: { c: ["#b5563f", "#d9cdb9", "#8d8578", "#a94a44"], open: NS, tol: 0.3, piers: [7.5, 0.8, "#b0503c"], edge: ["#b04c42", 1.4] },
  w375126075: { c: ["#f1eddf", "#f6f2e5", "#93979a", "#d39a78"], open: NS },
  w375126074: { c: ["#a55a41", "#b8694c", "#5a3a30", "#a8503f"] },
  w375126070: { c: ["#d99a5f", "#f0ead8", "#8a8a86", "#d9d4ca"], open: [[280, 360], [0, 200]] },
  w375126071: { c: ["#d99a5f", "#f0ead8", "#8a8a86", "#d9d4ca"], open: [[280, 360], [0, 200]] },
  w375126073: { c: ["#d99a5f", "#f0ead8", "#8a8a86", "#d9d4ca"], open: [[280, 360], [0, 200]] },
  w375126069: { c: ["#efe6d8", "#f5efe2", "#8f8f90", "#cf8d74"], open: NS },
  w375140580: { c: ["#ece9dc", "#f3f0e4", "#8f9496", "#d3ccc0"], open: EW, piers: [7, 1.6], low: 3.4, lowRoof: "#8fa07c" },
  w375192428: { c: ["#efeada", "#f4f0e2", "#9aa0a2", "#cdc8be"], floors: [8, 13], piers: [6, 1.2], low: 0 },
  w375192429: { c: ["#777c80", "#8f9497", "#3f464c", "#8a8c8c"], open: EW },
  w375526079: { c: ["#a9613f", "#b9714b", "#55332a", "#c98f72"], piers: [6, 2.2], steps: [[0, 0.12, 14], [0.12, 0.85, 16], [0.85, 1, 15]], along: 150 },
  w375526080: { c: ["#c98a5c", "#d99e70", "#6f4a38", "#c0603f"], hip: 2 },
  w375526075: { c: ["#cfd6da", "#dfe6e8", "#5c7686", "#d3d0c8"], piers: [6, 0.6], low: 4, lowRoof: "#d9d3c6" },
  w375526078: { c: ["#cfd6da", "#dfe6e8", "#5c7686", "#cbb8a6"] },
  w375527746: { c: ["#ecece3", "#f6f4ea", "#8a8f96", "#d99a70"] },
  w375519821: { c: ["#d9b49c", "#ead0bc", "#80665a", "#c98468"], open: NS },
  w375519820: { c: ["#eae6d9", "#f4f1e5", "#868c90", "#d9d4ca"] },
  w375494821: { c: ["#c98a6a", "#e0b698", "#6f4c40", "#a9453f"] },
  w375494823: { c: ["#c07a52", "#d59468", "#6f4c40", "#d08a62"] },
  w375403882: { c: ["#e9e5d8", "#f4f1e5", "#868c90", "#d9d4ca"] },
  w375403886: { c: ["#c9a892", "#dccbb8", "#77665c", "#b5695c"], piers: [6, 2] },
  w375374102: { c: ["#d0ad92", "#dfc6b0", "#7a6458", "#d0c2b0"], piers: [7, 2.6] },
  w375374097: { c: ["#e6e2d5", "#f1eee2", "#7d8489", "#cdc8be"], piers: [6, 1.5] },
  w375374096: { c: ["#e6e2d5", "#f1eee2", "#7d8489", "#cdc8be"] },
  w375374101: { c: ["#e6e2d5", "#f1eee2", "#7d8489", "#c98468"] },
  w375215925: { c: ["#cdd1d3", "#dfe0d8", "#66747f", "#8f8d88"], piers: [5, 1.5] },
  w375215924: { c: ["#dfa56c", "#ebba84", "#7f5b44", "#b5524a"], open: EW },
  w375214377: { c: ["#d68c42", "#e2a45f", "#74492e", "#c98060"], piers: [6, 2] },
  w375214376: { c: ["#b5b8b9", "#cfd1d1", "#5f676d", "#bdb7ab"] },
  w375214375: { c: ["#d5924c", "#e2a866", "#74492e", "#c07a58"] },
  w375101486: { c: ["#dba083", "#e6b79c", "#84665a", "#dcc7b2"], piers: [5, 1.8] },
  w375101489: { c: ["#e9e1d2", "#f2ece0", "#8d8d8f", "#d5cfc6"], open: EW },
  w375101487: { c: ["#dcab88", "#e8c2a4", "#84665a", "#c98468"] },
  w375067259: { c: ["#b8694c", "#c97f5f", "#5f3c32", "#c98468"], piers: [6, 2.2], low: 3.2, lowRoof: "#c98a72" },
  w375038327: { c: ["#ece8da", "#f5f1e4", "#4a77a0", "#d5cfc6"], piers: [6, 1.6] },
  w375038326: { c: ["#cfd6d8", "#e3e8e8", "#6f8791", "#b9b0a2"], piers: [6, 0.8], low: 4.4, lowRoof: "#c9bfae" },
  w375065085: { c: ["#b0ada6", "#97958f", "#5a5e62", "#b5aa9a"], piers: [5.5, 2.4, "#dad6cd"] },
  w375065080: { c: ["#a33f35", "#b04a3c", "#4f2a26", "#b5483f"], piers: [5, 1.5] },
  w375249827: { c: ["#efe7da", "#f4eee2", "#94898a", "#c98070"], tol: 1, steps: [[0, 0.5, 1], [0.5, 1, 7]], along: 5 },
  w375249832: { c: ["#d9c0b0", "#e9dacd", "#80706a", "#c08a78"], piers: [6, 2] },
  w374999381: { c: ["#e6eef1", "#f0f4f4", "#3f86b5", "#cbc5b8"], open: NS, piers: [6, 2.6] },
  w374999383: { c: ["#ecd9ae", "#f3e5c4", "#8a7a5e", "#dcc9a6"], piers: [6, 2] },
  w374999378: { c: ["#f1eadc", "#f5efe2", "#8f8f90", "#b8453f"], open: EW },
  w374999393: { c: ["#e9eae4", "#f3f3eb", "#6f8794", "#c9b8a8"] },
  w375037028: { c: ["#d8693f", "#f3eee0", "#7d6a62", "#d98f6c"], open: S },
  w374668782: { c: ["#e9e0d2", "#f2ebe0", "#7f7a74", "#d3bca4"], piers: [7, 1.4], tol: 1 },
  w374668787: { c: ["#dcae8c", "#eaceb2", "#84665a", "#c98a68"], piers: [6, 2] },
  w374980707: { c: ["#e6e7e0", "#f2f1e8", "#77899a", "#cf7f55"], open: NS },
  // The Arenal beach, around the Oceanic and Suitopía.
  w374442650: { c: ["#ddd9cd", "#f2efe3", "#5f5f62", "#b5594c"], tol: 0.8, open: [[70, 260]] },
  w374480048: { c: ["#dba78c", "#efdcb8", "#8c6a55", "#c98a68"], piers: [5.5, 2] },
  w374474893: { c: ["#d8b98c", "#ead2a0", "#806a50", "#c98a68"], piers: [5.5, 1.6] },
  w374595154: { c: ["#dcab90", "#efd9bc", "#866a5a", "#c98a68"], piers: [6, 2] },
  w374595152: { c: ["#d8a080", "#e8c8a4", "#7f5f4e", "#d3bca4"], piers: [5.5, 1.8] },
  w374601523: { c: ["#e0b08c", "#ecccac", "#846552", "#a9665a"], open: EW, piers: [6, 2] },
  w374519130: { c: ["#e3d3bd", "#eee2d0", "#7d7268", "#c98468"], open: NS },
  w374601530: { c: ["#c98a68", "#dda684", "#6f4c40", "#8d4a3e"], tol: 1 },
  w374445630: { c: ["#7f3d37", "#e8d2a4", "#5a3a34", "#d9d4cc"], open: S, piers: [5.5, 1, "#8d453d"] },
  w374442649: { c: ["#d9a46a", "#e6bb84", "#7d5a40", "#b5694f"], tol: 0.8, piers: [7, 2.4] },
  w374442648: { c: ["#e3cb96", "#eddcae", "#84745a", "#d9c7a4"], open: EW },
  w374421434: { c: ["#ece9dd", "#f5f2e7", "#7d8890", "#cbc6bc"], open: EW },
  w374421435: { c: ["#ece9dd", "#f5f2e7", "#7d8890", "#d3b79c"], open: NS },
  w374421436: { c: ["#c98060", "#e0b090", "#6f4c40", "#b5694f"], piers: [5, 2] },
  w374518345: { c: ["#d9a87c", "#e8c49e", "#7f5f4a", "#cf9670"], piers: [6, 2] },
  w374474898: { c: ["#d99a66", "#e8b88c", "#7a5740", "#c98a66"], tol: 0.8 },
  w374657649: { c: ["#ece9dd", "#f5f2e7", "#7d8890", "#d9d4ca"] },
  w374833144: { c: ["#dcaa88", "#ecc8ac", "#80604e", "#c98468"], tol: 0.8, open: EW },
  w374833149: { c: ["#e9e2da", "#f3ecde", "#86888a", "#c98a72"], tol: 0.8, open: EW },
  w374833158: { c: ["#d99f7a", "#e9bd9c", "#7a5a4a", "#c9805f"], tol: 0.8, open: EW },
  w374390722: { c: ["#efece0", "#f6f3e8", "#7f8a90", "#dcd8ce"], open: NS, piers: [5, 1.8], low: 4, lowRoof: "#d9c7ae" },
  w374390724: { c: ["#efe6dc", "#f5eee6", "#907f74", "#c98060"], tol: 1 },
  w374356077: { c: ["#efe6df", "#f4ebdc", "#8f5a50", "#b5403a"], open: S, tol: 0.8 },
  w374356068: { c: ["#f0eada", "#f6f1e3", "#84888a", "#c9a070"], open: S, piers: [6, 1.4] },
  w374356071: { c: ["#e9e2d4", "#f3ede0", "#77706e", "#b04a42"], piers: [5, 1.4] },
  w374356074: { c: ["#d99b62", "#e6b27e", "#7a553c", "#c9a88a"], piers: [5, 2] },
  w374345104: { c: ["#eadfce", "#f2eade", "#8a7d72", "#b5524a"], tol: 0.8 },
  w374345107: { c: ["#e9c9a0", "#f1d9b8", "#80684f", "#d08a66"] },
};

const kx = 111320 * Math.cos((38.645 * Math.PI) / 180), round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const areaOf = (p) => p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2;
/** Fewer corners, with none moved by more than `tol` meters. */
const simpler = (ring, tol) => {
  const line = (p) => { if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let far = 0, at = 0; for (let i = 1; i < p.length - 1; i++) { const d = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / l; if (d > far) [far, at] = [d, i]; } return far > tol ? [...line(p.slice(0, at + 1)).slice(0, -1), ...line(p.slice(at))] : [a, b]; };
  // Start at the corner farthest from the middle, which always stays.
  const m = [0, 1].map((k) => ring.reduce((s, p) => s + p[k], 0) / ring.length), dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const i = ring.reduce((b, p, j) => (dist(p, m) > dist(ring[b], m) ? j : b), 0), r = [...ring.slice(i), ...ring.slice(0, i)], j = r.reduce((b, p, n) => (dist(p, r[0]) > dist(r[b], r[0]) ? n : b), 0);
  return [...line(r.slice(0, j + 1)).slice(0, -1), ...line([...r.slice(j), r[0]]).slice(0, -1)];
};
/** Compass direction that each side faces, for a ring that runs counterclockwise. */
const facing = (a, b) => ((Math.atan2(b[1] - a[1], -(b[0] - a[0])) * 180) / Math.PI + 360) % 360;
/** Moves each side inward by its own distance. */
const inward = (ring, by) => ring.flatMap((p, i) => {
  const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], d1 = by(a, p), d2 = by(p, b), l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
  const u = [(p[0] - a[0]) / l1, (p[1] - a[1]) / l1], v = [(b[0] - p[0]) / l2, (b[1] - p[1]) / l2], q = [p[0] - u[1] * d1, p[1] + u[0] * d1], r = [p[0] - v[1] * d2, p[1] + v[0] * d2], x = u[0] * v[1] - u[1] * v[0];
  if (Math.abs(x) < 0.2) return Math.hypot(q[0] - r[0], q[1] - r[1]) < 0.05 ? [q] : [q, r];
  const t = ((r[0] - q[0]) * v[1] - (r[1] - q[1]) * v[0]) / x, z = [q[0] + u[0] * t, q[1] + u[1] * t];
  return Math.hypot(z[0] - p[0], z[1] - p[1]) > 4 ? [q, r] : [z];
});
/** The part of a ring where `side` is positive. */
const cut = (ring, side) => ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], [a, b] = [side(p), side(q)], out = a >= 0 ? [p] : []; if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } return out; });
const tidy = (ring) => ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.15; });

const osm = (id) => `https://www.openstreetmap.org/way/${id.slice(1)}`;
let made = 0, total = 0;
for (const [id, look] of Object.entries(LOOKS)) {
  const [wall, rail, dark, roof] = look.c, outline = map.rings[id], [lat0, lon0] = outline[0], out = [], open = look.open ?? ALL, terrace = look.terrace ?? roof;
  const meters = (r) => { const p = r.map(([a, b]) => [(b - lon0) * kx, (a - lat0) * 111320]); return areaOf(p) < 0 ? p.reverse() : p; };
  const put = (ring, base, top, color, windows = "none", roofColor = color, more = {}) => { const r = tidy(ring); if (r.length > 2 && Math.abs(areaOf(r)) > 0.05) out.push({ outline: r.map(([x, y]) => [round(lat0 + y / 111320, 6), round(lon0 + x / kx, 6)]), ...(base > 0 && { base: round(base) }), top: round(top), wall: color, windows, roof: "flat", roofColor, ...more }); };
  const isOpen = (a, b) => { const f = facing(a, b); return Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.2 && open.some(([x, y]) => f >= x && f <= y); };
  if (look.low) put(simpler(meters(outline), 0.4), 0, look.low, "#ddd5c8", "bands", look.lowRoof);
  const bodies = map.wings[id] ?? [map.towers[id] ?? outline];
  bodies.forEach((body, w) => {
    const ring = simpler(meters(body), look.tol ?? 0.5), floors = Array.isArray(look.floors) ? look.floors[w] : look.floors ?? map.floors[id], steps = look.steps ?? [[0, 1, floors]];
    // How far along the building a point is, from 0 to 1.
    let along;
    if (look.fan) { const c = meters([map.fan, map.fan, map.fan])[0], turn = (p) => (Math.atan2(p[0] - c[0], p[1] - c[1]) * 180) / Math.PI, a = ring.map((p) => { const t = turn(p); return t > 60 ? t - 360 : t; }), [lo, hi] = [Math.min(...a), Math.max(...a)]; along = (f) => { const t = ((lo + (hi - lo) * f) * Math.PI) / 180, n = [Math.cos(t), -Math.sin(t)]; return (p) => (p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1]; }; }
    else { let d = look.along; if (d === undefined) { const long = ring.map((p, i) => [p, ring[(i + 1) % ring.length]]).flatMap(([a]) => ring.map((b) => [a, b])).reduce((m, s) => (Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) > Math.hypot(m[1][0] - m[0][0], m[1][1] - m[0][1]) ? s : m)); d = (Math.atan2(Math.abs(long[1][0] - long[0][0]), Math.sign(long[1][0] - long[0][0]) * (long[1][1] - long[0][1])) * 180) / Math.PI; } const n = [Math.sin((d * Math.PI) / 180), Math.cos((d * Math.PI) / 180)], u = ring.map((p) => p[0] * n[0] + p[1] * n[1]), [lo, hi] = [Math.min(...u), Math.max(...u)]; along = (f) => (p) => p[0] * n[0] + p[1] * n[1] - lo - (hi - lo) * f; }
    const tall = Math.max(...steps.map((s) => s[2])), at = (k) => (k < 1 ? 0 : GROUND + (k - 1) * FLOOR);
    const range = (k) => { const on = steps.filter((s) => s[2] > k); return [Math.min(...on.map((s) => s[0])), Math.max(...on.map((s) => s[1]))]; };
    const shape = (k) => { const [a, b] = range(k); let r = ring; if (a > 0) r = cut(r, along(a)); if (b < 1) { const f = along(b); r = cut(r, (p) => -f(p)); } return tidy(r); };
    // Floors of the same size share their walls. The glass stands back behind the balconies.
    for (let k = 0; k < tall; ) {
      let n = k + 1; while (n < tall && String(range(n)) === String(range(k))) n++;
      const r = shape(k), last = n === tall, y = Math.max(at(k), look.low ?? 0), top = at(n), from = Math.max(y, at(1)), cover = last ? roof : terrace;
      put(inward(r, (a, b) => (isOpen(a, b) ? DEEP + 0.3 : 0)), y, top, wall, "separate", cover);
      if (from < top) {
        put(inward(r, (a, b) => (isOpen(a, b) ? DEEP : 0.4)), from, top, dark, "glass", cover);
        for (let j = Math.max(k, 1); j < n; j++) put(inward(r, (a, b) => (isOpen(a, b) ? 0 : 0.5)), at(j), at(j) + 1.15, rail, "none", rail);
      }
      if (k === 0 && !look.low) put(inward(r, (a, b) => (isOpen(a, b) ? DEEP : 0.4)), 0, Math.min(GROUND, top), "#8f8b82", "glass", rail);
      const stand = ([every, wide, color = wall], wanted, out0, out1) => r.forEach((a, i) => {
        const b = r[(i + 1) % r.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]), many = Math.floor(long / every);
        if (long < 3 || isOpen(a, b) !== wanted) return;
        const u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], spot = (s, d) => [a[0] + u[0] * s - u[1] * d, a[1] + u[1] * s + u[0] * d];
        for (let m = 0; m <= many; m++) { const s = many ? (long * m) / many : long / 2, s0 = Math.max(0.1, s - wide / 2), s1 = Math.min(long - 0.1, s + wide / 2); if (s1 - s0 > 0.25) put([spot(s0, out0), spot(s1, out0), spot(s1, out1), spot(s0, out1)], from, top, color, "none", cover); }
      });
      if (look.piers && from < top) stand(look.piers, true, -0.08, DEEP + 0.4);
      if (look.ribs && from < top) stand(look.ribs, false, -0.5, 0.5);
      // Every flat roof ends in a low wall.
      if (last) {
        const c = areaOf(r), mid = [0, 1].map((q) => r.reduce((s, p, i) => { const b = r[(i + 1) % r.length]; return s + (p[q] + b[q]) * (p[0] * b[1] - b[0] * p[1]); }, 0) / (6 * c));
        if (look.hip) put(inward(r, () => -0.3), top, top + look.hip, roof, "none", roof, { roof: "pointed", roofHeight: round(look.hip - 0.4) });
        else {
          const [color, high] = look.edge ?? [rail, 0.9], d = 0.35;
          r.forEach((a, i) => { const b = r[(i + 1) % r.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]); if (long < 1) return; const u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]; put([a, b, [b[0] - u[1] * d, b[1] + u[0] * d], [a[0] - u[1] * d, a[1] + u[0] * d]], top, top + high, color); });
          const h = r.reduce((s, a, i) => { const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l > s[0] ? [l, (b[0] - a[0]) / l, (b[1] - a[1]) / l] : s; }, [0]), inside = (p) => r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0] ? !s : s; }, false), hut = [[-3.2, -2], [3.2, -2], [3.2, 2], [-3.2, 2]].map(([x, y2]) => [mid[0] + x * h[1] - y2 * h[2], mid[1] + x * h[2] + y2 * h[1]]);
          if (c > 120 && hut.every(inside)) put(hut, top, top + 2.8, wall, "none", "#cfc9be");
        }
      }
      k = n;
    }
  });
  const name = map.names[id] ?? "Apartment building", text = `${JSON.stringify({ id, name, by: "journeysbyjoke", shapeSources: [osm(id), "https://www.ign.es/wms-inspire/pnoa-ma"], notes: "The outline and the floors are OpenStreetMap's. The roof color and where the building steps back follow Spain's official aerial photo (PNOA, CC BY 4.0, scne.es). The height, the wall colors and the balconies are estimated.", sections: out })}\n`;
  writeFileSync(join(folder, `${id}.json`), text);
  made++; total += text.length;
  if (process.argv.includes("--list")) console.log(id, name, out.length, "sections", out.reduce((n, s) => n + 3 * s.outline.length, 0), "triangles", Math.max(...out.map((s) => s.top)), "m");
}
console.log(`${made} buildings, ${Math.round(total / 1024)} KB`);
