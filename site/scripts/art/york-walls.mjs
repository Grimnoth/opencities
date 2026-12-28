// York's city walls on their grass banks, drawn in code. Run: node site/scripts/art/york-walls.mjs places/gb/york [part]
// The lines of the walls are from OpenStreetMap (york-walls.json, west or north side on the left). The banks, the height of the
// walls and the street beside them are read from the Environment Agency's laser scan. The map of York is flat, so each part
// stands on the street next to it. Battlements, paving and arches follow openly licensed photos.
import { readFileSync } from "node:fs";
import { inside, METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { M, mix, reader, side, york } from "./york-kit.mjs";

const { PI, abs, ceil, cos, floor, hypot, max, min, round } = Math, [folder, only] = process.argv.slice(2);
const LINES = JSON.parse(readFileSync(new URL("./york-walls.json", import.meta.url), "utf8")), scene = JSON.parse(readFileSync(`${folder}/scene.json`, "utf8")), { center } = JSON.parse(readFileSync(`${folder}/place.json`, "utf8"));

/** Each part: which line it follows, from and to how many meters along it, its map id, and the arches as [middle, width, height, round]. `gaps` are where no wall stands, from and to. `beside` names a Bar inside its outline, whose way through it shares. */
const PARTS = {
  "bishophill-east": { line: "bishophill", to: 352, way: "w732953403", arches: [] },
  "bishophill-west": { line: "bishophill", from: 352, way: "w739037328", arches: [[361, 5.4, 5], [700.8, 2.8, 3, 1]] },
  "walmgate-east": { line: "walmgate", to: 340, way: "w180504706", arches: [[305.2, 9, 5.2], [323.3, 1.6, 2.4, 1]], gaps: [[310.8, 321.9]], beside: ["walmgate-bar"] },
  "walmgate-south": { line: "walmgate", from: 340, way: "w739034943", arches: [] },
  "lord-mayors-walk-west": { line: "lords-mayors-walk", from: 34, to: 345, way: "w259489184", arches: [] },
  "lord-mayors-walk-east": { line: "lords-mayors-walk", from: 345, way: "w458390150", arches: [[647.7, 2.6, 3.2, 1]] },
  "station-south": { line: "station", to: 250, way: "w739038789", arches: [[3, 4.2, 3.9], [189, 15, 6.6], [224, 16, 6.8]] },
  "station-north": { line: "station", from: 250, way: "w739038790", arches: [[469.5, 3.2, 3.8], [477, 8.6, 5.6], [484.8, 3.2, 3.8]] },
  aldwark: { line: "aldwark", to: 352, way: "w259489187", arches: [[2.9, 4.2, 4.2]] },
  fishergate: { line: "fishergate", way: "w739034945", arches: [[168.3, 1.8, 2.4, 1]], low: true },
  lendal: { line: "lendal", way: "w450095811", arches: [[72.8, 9.6, 4.4], [80, 2, 2.6, 1]] },
  "abbey-west": { line: "abbey", from: 15.5, to: 330, way: "w141277330", arches: [], gaps: [[54.5, 58.5], [142, 145.6], [294.5, 298.2]], abbey: true },
  "abbey-east": { line: "abbey", from: 330, to: 510.5, way: "w57859353", arches: [], abbey: true },
};

const KX = METERS * cos((center[0] * PI) / 180), east = (lon) => (lon - center[1]) * KX, north = (lat) => (lat - center[0]) * METERS;
/** Buildings of the map, so that a grass bank stops in front of them. Their corners are in half meters. */
const HOUSES = [...scene.buildings.map((b) => b.slice(2)), ...scene.parts.map((p) => p.slice(10))].map((n) => { const ring = Array.from({ length: n.length / 2 }, (_, i) => [n[i * 2] / 2, n[i * 2 + 1] / 2]), xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); return { ring, box: [min(...xs), min(...ys), max(...xs), max(...ys)] }; });

/** Roads on a slope or a bridge, whose middle line a grass bank keeps 7 meters away from, so that it doesn't cover them. */
const RAISED = scene.decks.flatMap(([, ...n]) => Array.from({ length: n.length / 3 - 1 }, (_, i) => [n[i * 3] / 2, n[i * 3 + 1] / 2, n[i * 3 + 3] / 2, n[i * 3 + 4] / 2]));
const raised = (x, y) => RAISED.some(([a, b, c, d]) => { const l = (c - a) ** 2 + (d - b) ** 2 || 1, t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)); return hypot(x - a - t * (c - a), y - b - t * (d - b)) < 7; });

const middle = (list, share = 0.5) => { const s = [...list].sort((a, b) => a - b); return s[min(s.length - 1, floor(s.length * share))]; };

async function build(name, { line, from = 0, to = Infinity, way, arches, gaps = [], beside = [], abbey, low }) {
  const all = LINES[line].map(([lat, lon]) => [east(lon), north(lat)]), along = [0]; for (let i = 1; i < all.length; i++) along.push(along[i - 1] + hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
  const end = min(to, along.at(-1)), point = (s) => { const i = min(all.length - 2, max(0, along.findIndex((a) => a > s) - 1 + (s >= along.at(-1) ? all.length : 0))), t = (s - along[i]) / (along[i + 1] - along[i]); return [mix(all[i][0], all[i + 1][0], t), mix(all[i][1], all[i + 1][1], t)]; };
  const [hx, hy] = point((from + end) / 2), home = [center[0] + hy / METERS, center[1] + hx / KX], half = ceil((end - from) / 2 + 90);
  const open = (s, room = 0) => gaps.some(([a, b]) => s > a - room && s < b + room);
  const [ground, top] = [await reader("ground", home, half), await reader("last", home, half)], here = ([x, y]) => [x - hx, y - hy];

  // The bank follows a smooth line, because the wall steps out around its towers.
  const smooth = (s) => { let x = 0, y = 0, n = 0; for (let q = -14; q <= 14; q += 2) { const p = point(max(0, min(along.at(-1), s + q))); x += p[0]; y += p[1]; n++; } return here([x / n, y / n]); };
  const STEP = 4, count = max(2, round((end - from) / STEP)), stations = Array.from({ length: count + 1 }, (_, i) => { const s = mix(from, end, i / count), a = smooth(s - 1), b = smooth(s + 1), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return { s, at: smooth(s), out: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }; });
  const spot = (q, o) => [q.at[0] + q.out[0] * o, q.at[1] + q.out[1] * o], band = (q, a, b) => { const l = []; for (let o = a; o <= b; o += 2) l.push(ground(...spot(q, o))); return middle(l, 0.3); };
  for (const q of stations) { q.o0 = band(q, 12, 34); q.i0 = band(q, -34, -14); }
  const even = (key) => { const v = stations.map((q) => q[key]); stations.forEach((q, i) => { q[key.replace("0", "")] = middle(v.slice(max(0, i - 6), i + 7)); }); }; even("o0"); even("i0");
  stations.forEach((q, i) => { const near = stations.slice(max(0, i - 4), i + 5); q.o1 = near.reduce((t, r) => t + r.o, 0) / near.length; q.i1 = near.reduce((t, r) => t + r.i, 0) / near.length; });
  /** How high a spot is over the street beside it: outside, inside, and in between under the wall. */
  const street = (q, o) => mix(q.i1, q.o1, max(0, min(1, (o + 14) / 26)));
  const nearest = (p) => stations.reduce((a, q) => { const d = hypot(p[0] - q.at[0], p[1] - q.at[1]); return d < a[0] ? [d, q] : a; }, [Infinity, null])[1];
  const over = (p) => { const q = nearest(p), o = (p[0] - q.at[0]) * q.out[0] + (p[1] - q.at[1]) * q.out[1]; return ground(...p) - street(q, o); };

  const d = york(), { k } = d, { s: raw } = k, up = ([x, y], z) => [x, z, -y];
  // The grass banks, from the foot of the wall to where they meet the street, or a house.
  const taken = (p) => raised(p[0] + hx, p[1] + hy) || HOUSES.some(({ ring, box }) => { const [x, y] = [p[0] + hx, p[1] + hy]; return x > box[0] - 0.6 && x < box[2] + 0.6 && y > box[1] - 0.6 && y < box[3] + 0.6 && inside([x, y], ring); });
  if (!abbey) for (const g of [1, -1]) {
    // A bank ends on the street, where the slope runs out, at a house, or where it meets the bank around a corner.
    const reach = stations.map((q, i) => { let o = 1; while (o < 34) { const p = spot(q, g * o), h = over(p), n = stations.indexOf(nearest(p)); if (abs(n - i) > 2) return [o, 2]; if (o > 2 && taken(p)) return [max(1, o - 1.2), 1]; if (h < 0.22 && (o > 7 || over(spot(q, g * 3.5)) < 0.3)) return [o, 0]; if (o > 9 && h < 1.3 && h - over(spot(q, g * (o + 3))) < 0.3) return [o, 0]; o += 0.75; } return [34, 0]; });
    const far = reach.map(([o, why], i) => { const l = middle(reach.slice(max(0, i - 2), i + 3).map((r) => r[0])); return why ? min(o, l) : l; });
    const N = 8, rows = stations.map((q, i) => Array.from({ length: N + 1 }, (_, j) => { const o = (far[i] * j) / N, p = spot(q, g * o); return up(p, max(j === N ? 0.12 : 0, over(p))); }));
    for (let i = 0; i + 1 < rows.length; i++) {
      if (max(...rows[i].map((p) => p[1]), ...rows[i + 1].map((p) => p[1])) < 0.35) continue;
      const mid = (stations[i].s + stations[i + 1].s) / 2, gap = arches.find(([c, w]) => abs(c - mid) < w / 2 + 1); if (gap || open(mid, 3)) continue;
      for (let j = 0; j < N; j++) d.face(M.grass, [0, 1, 0], rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]);
      const [a, b] = [rows[i][N], rows[i + 1][N]]; if (reach[i][1] !== 2 || reach[i + 1][1] !== 2) d.face(M.path, [stations[i].out[0] * g, 0, -stations[i].out[1] * g], [a[0], -0.3, a[2]], [b[0], -0.3, b[2]], b, a);
      // The ends beside a street are cut off with a stone wall.
      for (const [n, m] of [[i, i - 1], [i + 1, i + 2]]) { const cut = n === 0 || n === rows.length - 1 || arches.some(([c, w]) => abs(c - (stations[n].s + (stations[m]?.s ?? stations[n].s)) / 2) < w / 2 + 1) || open((stations[n].s + (stations[m]?.s ?? 0)) / 2, 3); if (cut) for (let j = 0; j < N; j++) { const t = stations[i].out, w = n === i ? -1 : 1, [p, q] = [rows[n][j], rows[n][j + 1]]; if (max(p[1], q[1]) > 0.1) d.face(M.stone, [t[1] * w, 0, t[0] * w], [p[0], -0.3, p[2]], [q[0], -0.3, q[2]], q, p); } }
    }
  }

  // The wall itself, in short straight pieces, each with a gap and a stone battlement.
  const cuts = new Set([from, end]); for (const a of along) if (a > from && a < end && !arches.some(([c, w]) => abs(c - a) < w / 2 + 0.6)) cuts.add(a);
  for (const [c, w] of arches) for (const e of [c - w / 2 - 0.6, c + w / 2 + 0.6]) if (e > from && e < end) cuts.add(e);
  for (const e of gaps.flat()) if (e > from && e < end) cuts.add(e);
  const ends = [...cuts].sort((a, b) => a - b), list = [ends[0]];
  for (let i = 1; i < ends.length; i++) { const a = ends[i - 1], l = ends[i] - a; if (l < 0.05) continue; const arch = arches.some(([c]) => c > a && c < ends[i]), n = arch ? 1 : max(1, round(l / 4)); for (let j = 1; j <= n; j++) list.push(a + (l * j) / n); }
  const nodes = list.map((s) => { const p = here(point(s)), q = nearest(p), a = here(point(max(0, s - 0.4))), b = here(point(min(along.at(-1), s + 0.4))), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, o = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; let t = 0; for (let e = -1.5; e <= 1.5; e += 0.5) for (const f of [-1, 0, 1]) { const x = p[0] + o[0] * e - o[1] * f, y = p[1] + o[1] * e + o[0] * f; t = max(t, top(x, y) + over([x, y])); } return { s, p, o, q, t }; });
  // Branches over the wall read too high, so each spot takes the middle of the ones near it.
  nodes.forEach((n) => { const near = nodes.filter((m) => abs(m.s - n.s) < 13).map((m) => m.t); n.top = min(n.t, middle(near) + 1.6); }); nodes.forEach((n) => { n.crest = max(n.top, middle(nodes.filter((m) => abs(m.s - n.s) < 9).map((m) => m.top)) - 0.5) + 0.25; });
  const gates = [], OUT = 0.75, IN = abbey ? -0.45 : -1.05;
  for (let i = 0; i + 1 < nodes.length; i++) {
    const a = nodes[i], b = nodes[i + 1], mid = (a.s + b.s) / 2; if (b.s - a.s < 0.05 || open(mid)) continue;
    // Neighboring pieces share their corners, so no gap opens where the wall turns.
    const corner = (n, e) => [n.p[0] + n.o[0] * e, n.p[1] + n.o[1] * e], at = (e) => [corner(a, e), corner(b, e)], [oa, ob] = at(OUT), [ia, ib] = at(IN), f = side(ob, oa), long = f.long, g = side(ia, ib), hole = arches.find(([c]) => c > a.s && c < b.s);
    const feet = [oa, ob, ia, ib, corner(a, OUT + 1), corner(b, OUT + 1)].map((p) => max(0, over(p))), foot = hole ? 0 : max(-0.3, min(...feet) - 0.8), crest = hole ? max(a.crest, b.crest) : min(a.crest, b.crest), deep = abbey ? 0 : low ? 1.35 : 1.45, walk = hole ? crest - 1.5 : max(min(...feet) + 0.15, crest - deep), stone = M.stone;
    const arch = hole && { u0: 0, u1: 0, y0: 0, y1: hole[2], deep: hypot(oa[0] - ia[0], oa[1] - ia[1]) / 2, arch: true, rise: hole[3] ? hole[1] / 2 : hole[1] > 7 ? hole[1] * 0.27 : hole[1] * 0.62, open: true };
    if (hole) gates.push({ width: hole[1] - 0.2, height: hole[3] ? hole[2] - hole[1] * 0.2 : hole[2], ends: [1, IN - OUT - 1].map((e) => { const p = f.at(long / 2, 0, e); return [+(home[0] - p[2] / METERS).toFixed(6), +(home[1] + p[0] / KX).toFixed(6)]; }) });
    for (const [w, h, m, z] of [[f, walk, stone, long], [g, walk, stone, g.long]]) k.wall(m, w, 0, z, foot, h, 0, arch ? [{ ...arch, u0: z / 2 - hole[1] / 2, u1: z / 2 + hole[1] / 2 }] : []);
    if (abbey) { d.face(M.trim, [0, 1, 0], up(oa, crest), up(ob, crest), up(ib, crest), up(ia, crest)); }
    else {
      d.face(M.path, [0, 1, 0], up(oa, walk), up(ob, walk), up(ib, walk), up(ia, walk));
      const n = max(1, round(long / 4)), T = 0.55, cap = 0.18;
      for (let j = 0; j < n; j++) {
        const u0 = (long * j) / n, u1 = (long * (j + 1)) / n, gap = min(0.8, (u1 - u0) * 0.24), h = crest - 0.62, w0 = u0 + gap;
        k.block(stone, f, u0, u1, walk, h, -T, 0); d.back(stone, f, u0, u1, walk, h, -T); k.block(stone, f, w0, u1, h, crest - cap, -T, 0); d.back(stone, f, w0, u1, h, crest - cap, -T);
        // A ridged stone lies on each battlement.
        const [p, q] = [w0 - 0.05, u1 + 0.02], c = crest + 0.08, e = 0.08; raw.quad(M.trim, f.at(p, crest - cap, e), f.at(q, crest - cap, e), f.at(q, c, -T / 2), f.at(p, c, -T / 2)); raw.quad(M.trim, f.at(q, crest - cap, -T - e), f.at(p, crest - cap, -T - e), f.at(p, c, -T / 2), f.at(q, c, -T / 2)); for (const [u, w] of [[p, -1], [q, 1]]) d.face(M.trim, [f.t[0] * w, 0, -f.t[1] * w], f.at(u, crest - cap, e), f.at(u, c, -T / 2), f.at(u, crest - cap, -T - e));
      }
    }
    // Where two pieces differ in height, the step between them is closed.
    for (const [n, w] of [[a, -1], [b, 1]]) { const p = corner(n, OUT), q = corner(n, IN); d.face(stone, [f.t[0] * -w, 0, f.t[1] * w], up(p, foot), up(q, foot), up(q, walk), up(p, walk)); }
  }
  // The floor of each tower, which stands out from the wall and is open at the back.
  if (!abbey) for (let i = 0; i < nodes.length; i++) for (let j = min(nodes.length - 1, i + 9); j > i + 2; j--) {
    const a = nodes[i], b = nodes[j], chord = hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]), path = b.s - a.s; if (path > 32 || chord > path * 0.72 || chord > 11) continue;
    const ring = nodes.slice(i, j + 1).map((n) => [n.p[0] + n.o[0] * -0.4, n.p[1] + n.o[1] * -0.4]), walk = min(...nodes.slice(i, j + 1).map((n) => n.crest)) - 1.45; k.lid(M.path, ring, walk + 0.03); const f = side(ring[0], ring.at(-1)); k.pane(M.stone, f, 0, f.long, max(-0.3, walk - 2.5), walk + 0.03, 0); i = j; break;
  }
  for (const bar of beside) gates.push(...JSON.parse(readFileSync(`${folder}/models/${bar}.json`, "utf8")).gates);
  let n = 0; for (const p of raw.sets.values()) n += p.length / 9; console.log(name, round(end - from), "m,", round(n), "triangles");
  await d.place(folder, {
    home, id: `york-walls-${name}`, name: abbey ? "St Mary's Abbey Walls" : "York City Walls", building: way, hollow: true, ...(gates.length && { gates }),
    notes: "The line of the wall is from OpenStreetMap. Its height, and the shape of the grass bank, are measured from the Environment Agency's laser scan, above the street beside it. The size of the battlements and the shapes of the arches are estimated from openly licensed photos on Geograph.",
  });
}
for (const [name, part] of Object.entries(PARTS)) if (!only || only.split(",").includes(name)) await build(name, part);
