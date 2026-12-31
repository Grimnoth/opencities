// Exeter's city walls: node site/scripts/art/exeter-walls.mjs places/gb/exeter [part]
// The lines of the walls are from OpenStreetMap (exeter-walls.json). Their height is from the Environment Agency's laser scan, and their feet stand on the map's own ground, which is why this runs after `npm run new`.
import { readFileSync } from "node:fs";
import { heights } from "../../../packages/opencities/src/builder/england.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { run } from "./exeter.mjs";

const { PI, cos, floor, hypot, max, min, round, sin } = Math, folder = "places/gb/exeter", read = (f) => JSON.parse(readFileSync(f, "utf8"));
const LINES = read(new URL("./exeter-walls.json", import.meta.url)), CENTER = [50.717, -3.513], METERS = 111320, EAST = METERS * cos((CENTER[0] * PI) / 180);
const land = groundFrom(read(new URL(`../../../${folder}/scene.json`, import.meta.url)).hills), ground = (x, y) => land([x * 2, y * 2]);
const MID = [50.7225, -3.53], HALF = 900, [mx, my] = [(MID[1] - CENTER[1]) * EAST, (MID[0] - CENTER[0]) * METERS];
const scan = async (layer) => { const { up, n } = await heights(layer, MID, HALF, 1); return (x, y) => { const c = floor(x - mx + HALF), r = floor(HALF - (y - my)), v = c < 0 || r < 0 || c >= n || r >= n ? -9999 : up[r * n + c]; return v < -1000 ? NaN : v / 10; }; };
const [bare, top] = [await scan("ground"), await scan("last")], lower = (l) => [...l].sort((a, b) => a - b)[floor(l.length * 0.25)];

/** Red Heavitree stone, purple volcanic stone and gray limestone, because the walls were patched for 1,800 years. Where each one is drawn is a guess. */
const STONES = ["ashlar #7f6e66", "ashlar #7b6d67", "ashlar #83756c", "ashlar #7d6b64", "ashlar #857b72"], CAP = "stone #938a7e", CORE = "stone #756660", IRON = "paint #2f3437", HALF_WIDE = 0.75;

/** Spots every 2.5 meters along a line and at its corners, each with the height of the wall above the ground beside it. */
function spots(line) {
  const p = line.map(([lat, lon]) => [(lon - CENTER[1]) * EAST, (lat - CENTER[0]) * METERS]), list = [];
  for (let i = 0; i + 1 < p.length; i++) { const l = hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), n = max(1, round(l / 2.5)); if (l < 0.05) continue; for (let j = 0; j < n; j++) list.push([p[i][0] + ((p[i + 1][0] - p[i][0]) * j) / n, p[i][1] + ((p[i + 1][1] - p[i][1]) * j) / n]); }
  list.push(p.at(-1));
  const nodes = list.map((at, i) => { const a = list[max(0, i - 1)], b = list[min(list.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, out = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], spot = (o) => [at[0] + out[0] * o, at[1] + out[1] * o], sides = [-3, 3].map((o) => bare(...spot(o))), high = max(...sides.filter((v) => v === v), -99); let t = -99; for (let o = -1.5; o <= 1.5; o += 0.5) { const v = top(...spot(o)); if (v > t) t = v; } return { at, out, high, over: t - high, drop: max(ground(...spot(-1.2)), ground(...spot(1.2))) }; });
  // Trees over the wall read too high, so each spot takes a low value of its neighbors, and no wall is taller than 5.5 meters.
  nodes.forEach((n, i) => { n.tall = min(5.5, max(1, lower(nodes.slice(max(0, i - 6), i + 7).map((m) => m.over)))); });
  nodes.forEach((n, i) => { const near = nodes.slice(max(0, i - 2), i + 3); n.top = near.reduce((t, m) => t + m.drop + m.tall, 0) / near.length; });
  return nodes;
}

function wall(d, home, zero, nodes, seed) {
  const up = ([x, y], z) => [x - home[0], z - zero, -(y - home[1])], edge = (n, o) => [n.at[0] + n.out[0] * o, n.at[1] + n.out[1] * o];
  for (let i = 0; i + 1 < nodes.length; i++) {
    const a = nodes[i], b = nodes[i + 1], stone = STONES[(floor(i / 3) * 7 + seed * 3 + (floor(i / 3) % 4)) % STONES.length];
    for (const g of [-1, 1]) {
      const [p, q] = [edge(a, g * HALF_WIDE), edge(b, g * HALF_WIDE)], [P, Q] = [edge(a, g * (HALF_WIDE + 0.12)), edge(b, g * (HALF_WIDE + 0.12))], dir = [a.out[0] * g, 0, -a.out[1] * g], low = min(ground(...p), ground(...q)) - 1.2;
      d.face(stone, dir, up(p, low), up(q, low), up(q, b.top - 0.25), up(p, a.top - 0.25)); d.face(CAP, dir, up(P, a.top - 0.27), up(Q, b.top - 0.27), up(Q, b.top), up(P, a.top)); d.face(CAP, [0, -1, 0], up(p, a.top - 0.27), up(q, b.top - 0.27), up(Q, b.top - 0.27), up(P, a.top - 0.27));
    }
    const w = HALF_WIDE + 0.12; d.face(CAP, [0, 1, 0], up(edge(a, w), a.top), up(edge(b, w), b.top), up(edge(b, -w), b.top), up(edge(a, -w), a.top));
  }
  for (const [n, m] of [[nodes[0], nodes[1]], [nodes.at(-1), nodes.at(-2)]]) { const dir = [n.at[0] - m.at[0], 0, -(n.at[1] - m.at[1])], [p, q] = [edge(n, -HALF_WIDE), edge(n, HALF_WIDE)], low = min(ground(...p), ground(...q)) - 1.2; d.face(CORE, dir, up(p, low), up(q, low), up(q, n.top), up(p, n.top)); }
}

/** Burnet Patch Bridge, the small iron footbridge over the gap that carriages once used to reach the cathedral. Its color and railing are drawn at a likely look. */
function footbridge(d, home, zero, a, b) {
  const l = hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]), t = [(b.at[0] - a.at[0]) / l, (b.at[1] - a.at[1]) / l], out = [-t[1], t[0]], at = (s, o, z) => [a.at[0] - home[0] + t[0] * s + out[0] * o, a.at[1] - home[1] + t[1] * s + out[1] * o, z - zero], N = 10;
  const deck = (s) => a.top + ((b.top - a.top) * s) / l + 0.45 * sin((PI * s) / l);
  for (let i = 0; i < N; i++) {
    const [s, e] = [(l * i) / N, (l * (i + 1)) / N], m = (s + e) / 2, floorAt = [[s, -0.75], [e, -0.75], [e, 0.75], [s, 0.75]]; d.roof("wood #6f6253", ...floorAt.map(([q, o]) => at(q, o, deck(q)))); 
    for (const o of [-0.78, 0.78]) { d.bar(IRON, at(s, o, deck(s) - 0.12), at(e, o, deck(e) - 0.12), 0.1, 0.3); d.bar(IRON, at(s, o, deck(s) + 1.05), at(e, o, deck(e) + 1.05), 0.07, 0.07); d.bar(IRON, at(s, o, deck(s)), at(e, o, deck(e) + 1.05), 0.035, 0.035); d.bar(IRON, at(s, o, deck(s) + 1.05), at(e, o, deck(e)), 0.035, 0.035); d.bar(IRON, at(m, o, deck(m)), at(m, o, deck(m) + 1.05), 0.05, 0.05); }
  }
}

const NAMES = { bartholomew: ["w289166523", "by Bartholomew Street"], northernhay: ["w26727040", "by Queen Street"], castle: ["w1058295356", "around Rougemont Castle"], eastgate: ["w23054863", "by the High Street"], southernhay: ["w23054844", "along Southernhay"], "south-street": ["w23054840", "by South Street"], quay: ["w30880643", "above the Quay"] };
const list = {};
for (const [part, [building, where]] of Object.entries(NAMES)) {
  const lines = Object.entries(LINES[part]).map(([id, line]) => [id, spots(line)]), all = lines.flatMap(([, n]) => n), home = [0, 1].map((j) => all.reduce((t, n) => t + n.at[j], 0) / all.length), zero = ground(...home), ways = [];
  let bridge; if (part === "southernhay") { const [a, b] = [lines.find(([id]) => id === "w23054844")[1].at(-1), lines.find(([id]) => id === "w1058295355")[1][0]], l = hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]), out = [-(b.at[1] - a.at[1]) / l, (b.at[0] - a.at[0]) / l], m = [0, 1].map((j) => (a.at[j] + b.at[j]) / 2 - home[j]); bridge = [a, b]; ways.push([round((l - 0.6) * 10) / 10, 3.2, ...[-2.2, 2.2].map((o) => [m[0] + out[0] * o, m[1] + out[1] * o])]); }
  list[part] = { building, id: `city-wall-${part}`, name: "Exeter City Walls", at: home, replaces: lines.map(([id]) => id).filter((id) => id !== building), hollow: true, ...(ways.length && { ways }), draw: (d) => { lines.forEach(([, nodes], i) => wall(d, home, zero, nodes, i)); if (bridge) footbridge(d, home, zero, ...bridge); }, notes: `The part of the walls ${where}. Its line is from OpenStreetMap, and its height is from the Environment Agency's laser scan. Which stone is where is a guess.` };
}
if (process.argv[2] === "--about") for (const [part, l] of Object.entries(LINES)) for (const [id, line] of Object.entries(l)) console.log(part, id, spots(line).filter((_, i) => i % 5 === 0).map((n) => n.tall.toFixed(1)).join(" ")); else await run(list);
