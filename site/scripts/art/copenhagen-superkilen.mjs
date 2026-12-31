// The ground of two squares in Superkilen, Copenhagen: the red facets of Den Røde Plads and the white lines of Den Sorte Plads.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/copenhagen-superkilen.mjs
// The outlines, the fountain, the trees and the skate areas are OpenStreetMap's. The look is from openly licensed photos, listed in places/dk/copenhagen/SOURCES.md. No plan was used, so where each facet and each line lies is made up.
import { ShapeUtils, Vector2 } from "three";
import { along, paver } from "./paving.mjs";
import { picture, roll, wrap } from "./ribbon.mjs";
import { area, cut, fill, inside } from "./square.mjs";

const place = paver("places/dk/copenhagen", "copenhagen-superkilen.mjs"), UP = 0.24;
const thirds = (P) => ShapeUtils.triangulateShape(P.map(([x, y]) => new Vector2(x, y)), []).map((t) => { const q = t.map((i) => P[i]); return area(q) > 0 ? q : q.reverse(); });

// Den Røde Plads, way 122137116, in meters east and north of the place's center. Its two skate areas, ways 801871689 and 1031154692, are asphalt.
const red = [[-2247.5, 2382.7], [-2238, 2398], [-2280.2, 2408.8], [-2295.6, 2341.9], [-2317.6, 2346.1], [-2335.5, 2273.6], [-2331.8, 2265.8], [-2333.9, 2259.8], [-2342, 2248.8], [-2303.2, 2203.3], [-2273.9, 2227.2], [-2267.9, 2232.8], [-2266.6, 2235.7], [-2266.9, 2238.7], [-2289.2, 2253.1], [-2274.1, 2276.7], [-2275.1, 2279.2], [-2260.6, 2289.5], [-2256.6, 2295.8], [-2276, 2308], [-2257.8, 2338.4], [-2270.6, 2346.5], [-2258.2, 2365.9], [-2261.2, 2367.8], [-2250.5, 2384.6]];
const skate = [[[-2289.1, 2298], [-2310, 2264.4], [-2298, 2256.9], [-2277.1, 2290.5]], [[-2313.7, 2215.7], [-2303.4, 2203.3], [-2290.2, 2214.3]]];
const REDS = ["#a5443b", "#bb6c4e", "#7c3b36", "#b4716c"], SKATE = "#8f3f3c";
// Big facets with sharp corners: straight cuts through the whole square, each one through a facet that is still too large, until all are the size that the photos show.
const facets = [];
(function split(P, n) {
  const long = Math.max(...P.flatMap((a) => P.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))));
  if (Math.abs(area(P)) < 90 + 170 * roll(n, 3) || n > 4e6) { facets.push([REDS[Math.floor(4 * roll(n, 11))], P]); return; }
  // Across its longest line, up to 50 degrees askew, and not far from its middle.
  const [a, b] = P.flatMap((p) => P.map((q) => [p, q])).find(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1]) === long), t = 0.35 + 0.3 * roll(n, 5), turn = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2 + (roll(n, 7) - 0.5) * 1.75, m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], f = ([x, y]) => (x - m[0]) * Math.sin(turn) - (y - m[1]) * Math.cos(turn);
  split(cut(P, f), 2 * n); split(cut(P, (p) => -f(p)), 2 * n + 1);
})([[-2350, 2195], [-2230, 2195], [-2230, 2415], [-2350, 2415]], 1);
let pieces = thirds(red).flatMap((T) => facets.map(([color, F]) => [color, F.reduce((P, a, i) => { const b = F[(i + 1) % F.length]; return P.length ? cut(P, (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) : P; }, T)])).filter(([, P]) => P.length > 2 && area(P) > 0.01);
for (const T of skate.flatMap(thirds)) pieces = pieces.flatMap(([color, P]) => {
  const out = [];
  let rest = P;
  for (const [i, a] of T.entries()) { const b = T[(i + 1) % 3], f = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), away = cut(rest, (p) => -f(p)); if (away.length > 2) out.push([color, away]); rest = cut(rest, f); if (rest.length < 3) return [[color, P]]; }
  return [...out, [SKATE, rest]].filter(([, q]) => q.length > 2 && area(q) > 0.01);
});

// Bricks laid on their long side: 24 cm by 5.5 cm. The skate areas have none.
const L = 0.24, S = 0.055, rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)), rough = (c) => (s, u) => c.map((v) => v * (0.88 + 0.24 * roll(Math.floor(s * 110), Math.floor(u * 110))));
const looks = Object.fromEntries(await Promise.all(REDS.map(async (c, k) => [c, await picture({ long: 8 * L, wide: 24 * S, pixels: [896, 616], surface: "paint", color(s, u) {
  const row = Math.floor(u / S), x = wrap(s / L + (row % 2) / 2, 8), one = Math.floor(x), joint = Math.min((x - one) * L, wrap(u, S)) < 0.007;
  return rgb(c).map((v) => v * (joint ? 0.68 : 0.88 + 0.24 * roll(one + 9 * k, row)));
} })])));
looks[SKATE] = await picture({ long: 3, wide: 3, pixels: [512, 512], surface: "paint", color: rough(rgb(SKATE)) });
const spine = along([[-2333, 2195], [-2254, 2418]]);
await place.model({
  at: [-2292, 2300], id: "superkilen-red-square", name: "Den Røde Plads", building: "w103063440",
  notes: "The red square of Superkilen. Its outline and skate areas are from OpenStreetMap. Big facets with sharp corners in several reds, as in openly licensed photos of 2012 and 2013, but where each one lies is made up. Since 2018 it is paved in bricks of four reds, says the city. Their shades and size are estimated. Left out: the cycle path, signs, benches and play equipment.",
}, (to) => { for (const [color, P] of pieces) fill(to, P, [], looks[color], spine, { up: UP, plain: `stone ${color}`, step: 4 }); rim(to, red, "stone #7a4037"); });

// Den Sorte Plads, way 145130395. Its lines flow like water around the places where something stands: the Moroccan fountain and four groups of trees.
const black = [[-2294.2, 2511.9], [-2311.1, 2435.1], [-2265.5, 2425.6], [-2248.3, 2501.1]], ways = along([[-2289.4, 2425.5], [-2270, 2512.3]]), o = ways.at(0, 0), e = [ways.at(1, 0)[0] - o[0], ways.at(1, 0)[1] - o[1]], own = ([x, y]) => [(x - o[0]) * e[0] + (y - o[1]) * e[1], (x - o[0]) * e[1] - (y - o[1]) * e[0]];
// The middle of each, and how far it reaches along the square and across it.
const islands = [[[-2281.8, 2453.8], 5, 4.6], [[-2300, 2463], 9, 5.5], [[-2279.5, 2436.5], 7, 5.5], [[-2267, 2480], 6.5, 4.4], [[-2254.8, 2492], 7, 3.4]].map(([p, a, b]) => [...own(p), a, b]);
const flow = (s, u) => islands.reduce((v, [x, y, a, b]) => { const r = ((s - x) / a) ** 2 + ((u - y) / b) ** 2; return r > 1 ? v - (u - y) / r : v; }, u), dry = (s, u) => islands.some(([x, y, a, b]) => ((s - x) / a) ** 2 + ((u - y) / b) ** 2 < 1.02), GAP = 0.8, LINE = 0.065;
const asphalt = await picture({ long: 3, wide: 3, pixels: [512, 512], color: rough([62, 63, 67]) });
await place.model({
  at: ways.at(ways.long / 2, 0), id: "superkilen-black-square", name: "Den Sorte Plads", building: "w154917035",
  notes: "The black square of Superkilen. Its outline, the fountain and the trees are from OpenStreetMap. The white lines flow around the fountain and the groups of trees by a formula, in the manner of openly licensed photos of 2013 to 2022, so no single line is exact. Their width, 13 cm, and their spacing, 80 cm where nothing is in the way, are estimated. Left out: the mound beyond the north end, the fountain, the octopus slide and other furniture.",
}, (to) => {
  fill(to, black, [], asphalt, ways, { up: UP, edge: "stone #6c6c6c", plain: "stone #55565a", step: 1.5 });
  const half = 27, step = 1, rows = new Map(), strips = new Map();
  for (let s = 0; s <= ways.long; s += step) {
    const found = [];
    // Where the flow passes each line's own number, from left to right.
    for (let u = -half, last = flow(s, u); u < half; u += 0.1) { const now = flow(s, u + 0.1), k = Math.floor(Math.max(now, last) / GAP); if (now !== last && Math.abs(now - last) < GAP && k * GAP > Math.min(now, last)) { const v = u + (0.1 * (k * GAP - last)) / (now - last); if (!dry(s, v)) found.push([k, v]); } last = now; }
    rows.set(s, found); strips.set(s, inside(black, [], along([ways.at(s, -half), ways.at(s, half)]), 0, 0.25).map(([a, b]) => [a - half, b - half]));
  }
  const holds = (s, u) => strips.get(s)?.some(([a, b]) => u > a + 0.3 && u < b - 0.3);
  // Each piece joins the line that ends where it starts. A line that breaks off within 6 m isn't drawn.
  const lines = [], ends = new Map();
  for (let s = 0; s + step <= ways.long; s += step) for (const [k, u] of rows.get(s)) {
    const next = rows.get(s + step)?.filter(([q, v]) => q === k && Math.abs(v - u) < 1.2).sort((a, b) => Math.abs(a[1] - u) - Math.abs(b[1] - u))[0];
    if (!next || !holds(s, u) || !holds(s + step, next[1])) continue;
    const from = `${s} ${k} ${u}`, line = ends.get(from) ?? []; if (!line.length) lines.push(line);
    line.push([s, u, next[1]]); ends.set(`${s + step} ${k} ${next[1]}`, line);
  }
  for (const [s, u, v] of lines.filter((l) => l.length > 6).flat()) {
    const at = (a, b) => to.put(...ways.at(a, b), UP + 0.03), slant = Math.hypot(1, v - u) * LINE, [p, q, r, t] = [at(s, u - slant), at(s, u + slant), at(s + step, v + slant), at(s + step, v - slant)];
    to.near.tri("paint #dfdfda", p, q, r); to.near.tri("paint #dfdfda", p, r, t);
  }
});
function rim({ near, put }, ring, edge) { ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3)), at = (k, h) => put(p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n, h); for (let k = 0; k < n; k++) { const [a, b, c, d] = [at(k, UP), at(k + 1, UP), at(k + 1, -0.05), at(k, -0.05)]; near.tri(edge, a, c, b); near.tri(edge, a, d, c); } }); }
for (const [ring, line] of [[red, spine], [black, ways]]) for (let u = -90; u <= 90; u += 2.4) for (const [a, b] of inside(ring, [], line, u)) if (b - a > 2.5) place.hold(line, a + 0.8, b - 0.8, u, 1.8, UP - 0.01);
place.finish("Paving of two squares in Superkilen");
