// The castles on the crag of Erice: Castello di Venere on its rock, the Torri del Balio across the way, and the Torretta Pepoli of 1870 below them:
//   node site/scripts/art/trapani-castle.mjs venere .cache/trapani/venere.glb      (or balio, or pepoli)
// The outlines and the heights of the towers are from the Regione Siciliana's 1:2,000 survey of the town (CART 2000, CC BY 4.0), and the line of the old walls is from OpenStreetMap.
// The battlements, windows, the wear of the wall tops and the colors of the rock are from openly licensed photos, listed in places/it/trapani/SOURCES.md.
import { DARK, arch, ccw, groundAt, pairs, stones } from "./trapani-stone.mjs";

const { PI, sin, cos, hypot, floor, max, min, round } = Math;
const HOME = [38.0354, 12.5917], ground = groundAt(HOME);
const STONE = "ashlar #b0a48c", ROUGH = "ashlar #a39880", TRIM = "stone #bfb39a", FLOOR = "stone #a59a82", FIELD = ["stone #948a75", "stone #b9ae97", "stone #8a806c", "stone #a99e86"];
const what = process.argv[2], k = stones({ venere: 17, balio: 23, pepoli: 29 }[what]), { s, at, random } = k;

/** Heights are above the sea until the model is saved, which puts its zero on the ground at `spot`. */
const save = (spot, name) => { const zero = ground(...spot); for (const p of s.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] -= zero; k.save(process.argv[3], `.cache/trapani/${what}.glb`, spot); const kx = 111194.93 * cos((HOME[0] * PI) / 180); console.log(`Place ${name} at "${(HOME[0] + spot[1] / 111194.93).toFixed(6)}, ${(HOME[1] + spot[0] / kx).toFixed(6)}". The map's ground is ${zero.toFixed(1)} m above the sea there.`); };
const lowest = (a, b, n = 4) => min(...Array.from({ length: n + 1 }, (_, i) => ground(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)));

/** A tower or a high block: walls of field stones with a walk on top, inside a parapet with swallow tails or square merlons. `open` gives dark windows by wall. */
function tower(ring, walk, { up = 1.1, h = 1.3, w = 1, gap = 0.95, tail = true, open = () => [], m = ROUGH, crown = () => true, share = 0.42 } = {}) {
  const r = ccw(ring); pairs(r).forEach(([a, b], i) => {
    const f = k.face(a, b), low = lowest(a, b) - 1.2, top = walk + up, holes = open(a, b, f.l, i);
    k.sheet(m, f, [[0, low], [f.l, low], [f.l, top], [0, top]], holes); for (const o of holes) { k.reveal(TRIM, f, o, -0.7, 0); k.sheet(DARK, f, o, [], -0.6); }
    if (f.l > 1.2) k.rubble(FIELD, f, 0.15, f.l - 0.15, low + 1.4, top - 0.1, { each: 0.75, share, clear: (x, y) => holes.some((o) => { const [xs, ys] = [0, 1].map((q) => o.map((p) => p[q])); return x > min(...xs) - 0.7 && x < max(...xs) + 0.7 && y > min(...ys) - 0.5 && y < max(...ys) + 0.5; }) });
    k.sheet(m, { p: (x, y, z) => f.p(f.l - x, y, z) }, [[0, walk], [f.l, walk], [f.l, top], [0, top]], [], -0.55); s.quad(m, f.p(0, top, 0), f.p(f.l, top, 0), f.p(f.l, top, -0.55), f.p(0, top, -0.55));
    if (!crown(a, b, f.l) || f.l < 1.6) return;
    const n = max(2, round((f.l + gap) / (w + gap)));
    for (let j = 0; j < n; j++) { const x = w / 2 + ((f.l - w) * j) / (n - 1), z = top - 0.05, H = h * (0.88 + random() * 0.14); k.slab(m, f, tail ? [[x - w / 2, z], [x + w / 2, z], [x + w / 2, z + H], [x + w * 0.2, z + H * 0.76], [x, z + H * 0.64], [x - w * 0.2, z + H * 0.76], [x - w / 2, z + H]] : [[x - w / 2, z], [x + w / 2, z], [x + w / 2, z + H], [x - w / 2, z + H]], -0.55, 0); }
  });
  k.lid(FLOOR, r, walk);
}
/** An old wall along a line, with a worn top `over` meters above the ground on its inner side. */
function curtain(line, { over = 2.6, thick = 1.1, wear = 0.9, step = 2.6, side = 1, m = STONE } = {}) {
  let t = over;
  for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], f = k.face(a, b), n = max(1, round(f.l / step));
    for (let j = 0; j < n; j++) { const [x0, x1] = [(f.l * j) / n, (f.l * (j + 1)) / n], xy = (x, z) => { const q = f.p(x, 0, z); return [q[0], -q[2]]; }; t += (random() - 0.5) * wear; t = max(over - wear, min(over + wear, t));
      const mid = (x0 + x1) / 2, inside = ground(...xy(mid, -side * 3)), low = min(ground(...xy(x0, side * 0.6)), ground(...xy(x1, side * 0.6)), ground(...xy(mid, 0)), inside) - 1, top = max(inside, ground(...xy(mid, 0))) + t;
      k.block(m, f, x0 - (j ? 0 : 0.2), x1 + (j === n - 1 ? 0.2 : 0), low, top, side > 0 ? -thick : 0, side > 0 ? 0 : thick); if (side > 0) k.rubble(FIELD, f, x0, x1, low + 1, top - 0.1, { each: 0.8, share: 0.4 }); } }
}
const twin = (x, y, h) => [-1, 1].map((q) => arch(x + q * 0.36, 0.28, y, y + h, { n: 8, point: 0.1 }));

if (what === "venere") {
  // The tower at the gate, 10.8 m from its yard to the walk on its top, and the lower wing with the double window beside it.
  const GATE = [[-0.3, -10.8], [11.3, -21.1], [7.5, -25.5], [-4.3, -14.7], [-5.5, -15.8], [-0.8, -20.3], [-3, -23.1], [-6.1, -18.6], [-4.8, -16.9], [-11.7, -10.6], [-11.9, -9.1], [-11.7, -8.2], [-10.7, -7.5], [-4.9, -6.2], [-6.2, -4.1], [-5.3, -3.6], [-5.9, -2.8], [-2.8, 0.2], [3.3, -6.3]];
  const big = [[-11.9, -9.1], [-11.7, -10.6], [-4.8, -16.9], [-4.3, -14.7], [-0.3, -10.8], [-4.9, -6.2], [-10.7, -7.5], [-11.7, -8.2]], wing = [[-4.9, -6.2], [-0.3, -10.8], [3.3, -6.3], [-2.8, 0.2], [-5.9, -2.8], [-5.3, -3.6], [-6.2, -4.1]], south = [[-4.3, -14.7], [7.5, -25.5], [11.3, -21.1], [-0.3, -10.8]], spur = [[-6.1, -18.6], [-3, -23.1], [-0.8, -20.3], [-5.5, -15.8], [-4.8, -16.9]];
  tower(big, 766.2, { h: 1.6, w: 1.15, open: (a, b, l) => (l > 8 && b[1] < a[1] ? [arch(l * 0.42, 1.25, ground(-8, -14) + 0.1, ground(-8, -14) + 3.9, { n: 12, point: 0.5 }), ...twin(l * 0.42, 760.8, 1.7)] : []) });
  tower(wing, 764.6, { h: 1.3, crown: (a, b) => a[0] > -5, open: (a, b, l) => (l > 4 && a[0] < 0 && b[0] < 0 ? twin(l / 2, 761.6, 1.7) : l > 7 && a[1] < -5 ? [] : []) });
  tower(south, 762.4, { h: 1.2, crown: (a, b, l) => l > 9 && b[0] > a[0], open: (a, b, l) => (l > 14 && b[0] > a[0] ? [0.3, 0.7].map((q) => arch(l * q, 0.18, 759.2, 760.6, { n: 6 })) : []) });
  tower(spur, 761.2, { crown: () => false, up: 0.4 });
  // The old walls along the edge of the rock, from the gate round to the north.
  curtain([[7.7, -25.7], [0.1, -33.2], [-1.4, -34.5], [-3.7, -38.9], [6.9, -45.9], [9.8, -43.4], [13, -44.7], [12.2, -46.8], [18.9, -50.1], [19.8, -49.1], [26.5, -52.7], [30.8, -53], [36.9, -50.7], [36.7, -47.8], [41, -45], [45.3, -45.8], [51.6, -44], [51.6, -41], [57.8, -38.1], [56.4, -35.5], [66.3, -26.1], [70.7, -23.2], [79.5, -16.4], [84.1, -12.4], [78.8, -2], [79.7, -1.2], [72.6, 3.6], [61.9, 2], [61.3, 3], [48.8, -1.2], [41.2, 5.4]], { over: 2.3, wear: 1.1 });
  curtain([[41.2, 5.4], [34.2, 2.7], [33.8, 8.8], [38.6, 13.6], [38.3, 15.8], [36.6, 16.4]], { over: 1.6 }); curtain([[32.6, 17.5], [28, 17.4], [27.9, 18.6], [24.5, 19.6], [23.3, 22.1], [20.8, 21.6], [14.8, 15.5], [13.8, 16.1], [8.9, 10.6], [9.7, 9.5], [-1.5, -0.9]], { over: 2.6, wear: 0.7 });
  // What is left of the rooms inside, low walls on the flat of the rock.
  for (const line of [[[14, -19], [24, -9], [17, -2]], [[30, -34], [40, -26], [48, -34]], [[45, -14], [55, -20], [61, -12]]]) curtain(line, { over: 1.1, thick: 0.8, wear: 0.6, side: 1 });
  // The rock below: gray limestone in layers with rust between them, wherever the map's ground falls steeply. Each layer stands out over the one below it.
  const ROCK = ["stone #a39c8d", "stone #b5ae9e", "stone #938c7e", "stone #a8947b", "stone #aea798", "stone #9d8469", "stone #bbb5a6"], E = [-20, 105], N = [-78, 45], step = 2.1, nx = round((E[1] - E[0]) / step), ny = round((N[1] - N[0]) / step), spots = [];
  const slope = (e, n) => hypot(ground(e + 2, n) - ground(e - 2, n), ground(e, n + 2) - ground(e, n - 2)) / 4, LAYER = 4.2, swell = (e, n) => 1.3 * sin(e / 9 + n / 13) + 0.9 * sin(n / 6 - e / 17);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const e = E[0] + i * step + (random() - 0.5) * 0.8, n = N[0] + j * step + (random() - 0.5) * 0.8, q = slope(e, n), z = ground(e, n), v = (((z + swell(e, n)) % LAYER) + LAYER) % LAYER; spots.push({ e, n, z, q, y: z + (q > 1.05 ? 0.35 + min(1, q - 1.05) * (1.9 * (v / LAYER) + random() * 0.35) : -0.6) }); }
  const at3 = (p) => at(p.e, p.n, p.y), tint = (...p) => { const c = (d) => p.reduce((t, q) => t + q[d], 0) / 3; return ROCK[(floor((c("z") + swell(c("e"), c("n"))) / LAYER) * 3 + (random() > 0.82 ? 2 : 0) + 700) % ROCK.length]; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [a, b, c, d] = [j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i].map((q) => spots[q]); if ([a, b, c, d].filter((p) => p.q > 1.05).length < 2 || max(a.z, b.z, c.z, d.z) > 757) continue; for (const t of Math.abs(a.y - c.y) < Math.abs(b.y - d.y) ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) s.tri(tint(...t), ...t.map(at3)); }
  save([0, -10], "the castle");
}

if (what === "balio") {
  // Four parts of the governor's castle: the five-sided tower, the square one, and two long wings.
  const FIVE = [[-111.2, 41.7], [-110.4, 46.7], [-105.3, 47.6], [-100.3, 42.4], [-106.2, 36.8]], SQUARE = [[-92.8, 29.1], [-88.2, 19.2], [-96, 15.9], [-100.5, 25.5]], NORTH = [[-88.6, 59.1], [-81.7, 62.6], [-78.3, 56], [-85.2, 52.2]], slit = (l, y) => [arch(l / 2, 0.16, y, y + 1.3, { n: 6 })];
  tower(FIVE, 781.4, { tail: false, w: 0.95, h: 1.1, open: (a, b, l) => (l > 5 ? [arch(l / 2, 0.42, 773.4, 775.1, { n: 10 })] : []) });
  tower(SQUARE, 766.7, { tail: false, w: 1.05, h: 1.1, open: (a, b, l) => (l > 8 ? [arch(l * 0.3, 0.2, 760.5, 761.8), arch(l * 0.7, 0.2, 760.5, 761.8)] : []) });
  tower(NORTH, 766.7, { tail: false, w: 1.05, h: 1.1, open: (a, b, l) => (l > 7 ? twin(l / 2, 762.2, 1.7) : slit(l, 762)) });
  tower([[-75.5, 58], [-69.8, 46.9], [-74, 44.4], [-80, 55.1], [-78.3, 56]], 763.4, { up: 0.9, h: 0.9, tail: false, open: (a, b, l) => (l > 9 ? [0.25, 0.5, 0.75].map((q) => arch(l * q, 0.45, 759.6, 761.4)) : []) });
  tower([[-67.4, 42.3], [-71.7, 40.4], [-74, 44.4], [-69.8, 46.9]], 759.6, { up: 0.6, crown: () => false });
const BELT = [[-114.9, 44], [-107.1, 51.2], [-99.2, 43.4], [-107.1, 35.9]];
  tower(BELT, 768.9, { up: 0.9, h: 0.9, tail: false, w: 0.9 });
  // Its lower walk stands out on a row of stone brackets.
  for (const [a, b] of pairs(ccw(BELT))) { const f = k.face(a, b), n = round(f.l / 0.95), w = f.l / n; k.block(STONE, f, -0.55, f.l + 0.55, 768.1, 769.9, 0, 0.55); for (let i = 0; i < n; i++) { const x = (i + 0.5) * w; k.block(TRIM, f, x - 0.17, x + 0.17, 766.9, 767.5, -0.1, 0.25); k.block(TRIM, f, x - 0.17, x + 0.17, 767.5, 768.1, -0.1, 0.52); s.quad(DARK, f.p(x + 0.2, 767.4, 0.06), f.p(x + w - 0.2, 767.4, 0.06), f.p(x + w - 0.2, 768.1, 0.06), f.p(x + 0.2, 768.1, 0.06)); } }
  // Walls between the towers, with small battlements, and the walls that hold the terrace up.
  for (const [line, over] of [[[[-99.2, 43.4], [-85.8, 53.7]], 5.5], [[[-92.9, 13], [-99.9, 10.8], [-105, 25.7], [-101.2, 26.9]], 3.2], [[[-88, 19], [-83.3, 15.7], [-72.4, 9], [-67.3, 5.4], [-59.8, -1], [-48.5, -3.6], [-26.8, -11.7]], 1.1], [[[-10.2, 1], [-27.9, 5.8], [-57.5, 31.3], [-67.1, 42]], 1.1]]) curtain(line, { over, wear: 0.15, side: 1 });
  curtain([[-101.1, 41.2], [-94, 28.4]], { over: 5, wear: 0.2 });
  save([-90, 38], "the towers of the Balio");
}

if (what === "pepoli") {
  const PALE = "plaster #d8cfbb", WARM = "ashlar #c4b79c", TILE = "terracotta #a98f73", WHITE = "stone #e3dccb", BLACK = "stone #4f4b45", Z = 730.6;
  const shell = (ring, top, { m = PALE, roof = null, rise = 1, open = () => [] } = {}) => { const r = ccw(ring), c = [0, 1].map((q) => r.reduce((t, p) => t + p[q], 0) / r.length); for (const [a, b] of pairs(r)) { const f = k.face(a, b), low = lowest(a, b) - 1, holes = open(a, b, f.l); k.sheet(m, f, [[0, Z - 0.4], [f.l, Z - 0.4], [f.l, top], [0, top]], holes); if (low < Z - 0.4) k.block(ROUGH, f, -0.1, f.l + 0.1, low, Z - 0.4, -0.2, 0.15); for (const o of holes) { k.reveal(WHITE, f, o, -0.3, 0); k.sheet(DARK, f, o, [], -0.28); } k.block(WHITE, f, -0.15, f.l + 0.15, top - 0.25, top, -0.1, 0.18); if (roof) s.tri(roof, f.p(-0.2, top, 0.25), f.p(f.l + 0.2, top, 0.25), at(...c, top + rise)); } if (!roof) k.lid(TILE, r, top); };
  // The square tower on the north under a low roof, the house in the middle, and the round tower with its checkered crown.
  shell([[-34.5, 71.3], [-32.7, 66.6], [-36.9, 65], [-38.7, 69.7]], Z + 8.2, { m: WARM, roof: TILE, rise: 1, open: (a, b, l) => [[0.3, 5.6], [0.5, 5.6], [0.7, 5.6]].map(([q, y]) => arch(l * q, 0.24, Z + y, Z + y + 1.4, { n: 8, point: 0.1 })) });
  shell([[-36.9, 65], [-31.9, 66.9], [-31.4, 59.9], [-34.9, 59.1], [-39, 58.6], [-41, 64.4]], Z + 4.6, { roof: TILE, rise: 1.3, open: (a, b, l) => (l > 4 ? [0.28, 0.72].map((q) => arch(l * q, 0.34, Z + 1.5, Z + 3.4, { n: 8, point: 0.25 })) : []) });
  shell([[-41, 64.4], [-39, 58.6], [-41.1, 55.7], [-44.7, 66.5]], Z + 2.6, { open: (a, b, l) => (l > 8 ? [0.3, 0.6].map((q) => arch(l * q, 0.35, Z + 0.4, Z + 1.9, { n: 8, point: 0.2 })) : []) });
  { const c = [-36.6, 57.8], n = 16, R = 2.15, ring = Array.from({ length: n }, (_, i) => [c[0] + R * cos((i / n) * 2 * PI), c[1] + R * sin((i / n) * 2 * PI)]), top = Z + 9.4;
    for (const [i, [a, b]] of pairs(ring).entries()) { const f = k.face(a, b), o = i % 2 ? [arch(f.l / 2, 0.25, Z + 5.2, Z + 7.2, { n: 8, point: 0.1 })] : []; k.sheet(WARM, f, [[0, lowest(a, b) - 1], [f.l, lowest(a, b) - 1], [f.l, top], [0, top]], o); for (const h of o) { k.reveal(WHITE, f, h, -0.3, 0); k.sheet(DARK, f, h, [], -0.28); }
      k.block(WHITE, f, -0.03, f.l + 0.03, Z + 7.7, Z + 7.85, -0.1, 0.14); for (let j = 0; j < 3; j++) for (let q = 0; q < 2; q++) k.block((i * 2 + j + q) % 2 ? WHITE : BLACK, f, (f.l * q) / 2, (f.l * (q + 1)) / 2, Z + 7.9 + j * 0.32, Z + 8.22 + j * 0.32, -0.1, 0.1); k.block(WHITE, f, -0.05, f.l + 0.05, Z + 8.9, Z + 9.05, -0.1, 0.2); if (i % 2) k.block(WARM, f, 0.04, f.l - 0.04, top - 0.1, top + 0.95, -0.35, 0.1); }
    k.lid(FLOOR, ring, top); k.turned("stone #a89f8d", c, Array.from({ length: 6 }, (_, i) => { const a = (i / 5) * (PI / 2); return [top + 0.7 * sin(a), 1.6 * cos(a)]; }), 16);
  }
  save([-36.6, 62], "the Torretta Pepoli");
}
