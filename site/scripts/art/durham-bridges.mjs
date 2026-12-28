// Durham's old stone bridges, drawn for the map: the railway viaduct, Elvet Bridge, Prebends Bridge and Framwellgate Bridge.
// Usage, from the main folder: node site/scripts/art/durham-bridges.mjs places/gb/durham [viaduct|elvet|prebends|framwellgate]
// The decks are measured from the Environment Agency's 1 m laser scan of December 2017. The piers of three of them stand where OpenStreetMap's outlines have them.
// The arches, ledges, parapets and colors are read from open photos on Geograph by John Sutton, Caroline Martin, Graham Hogg, Chris Heaton and Anthony Parkes.
import { readFileSync } from "node:fs";
import { DARK, TRIM, put, stonework } from "./durham-kit.mjs";

const { PI, abs, cos, hypot, max, min, round, sin, sqrt } = Math;
const place = process.argv[2] ?? "places/gb/durham", { hills } = JSON.parse(readFileSync(`${place}/scene.json`, "utf8")), METAL = "metal #41443f";
/** Reads a list of [spot, value] at any spot along it. */
const between = (list) => (u) => { if (u <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (u <= list[i][0]) { const [[a, p], [b, q]] = [list[i - 1], list[i]]; return p + ((q - p) * (u - a)) / (b - a); } return list.at(-1)[1]; };

/**
 * One bridge. `u` runs along it from `from`, a [lat, lon], toward `facing`, in degrees counterclockwise from true east, and `v` to the left of that. Heights are meters above the sea. A model with a road stands on the map by that road's height, so its own zero is there.
 * `deck` and `foot` list heights by `u`, `bend` how far the middle line leaves the straight one, and `arches` the openings as [start, end, height where the arch starts, top].
 */
function bridge({ from, facing, ends: [first, last], bend = () => 0, half: [right, left], deck, foot, arches, stone, ring, under, parapet = 1, pointed = false, thick = 0.75, sink = [0.3, 0.3] }) {
  const k = stonework(), { s } = k, t = (facing * PI) / 180, middle = (first + last) / 2, top = between(deck), ground = between(foot), zero = top(middle) - 0.2;
  const plan = (u, v) => { const q = v + bend(u), a = u - middle; return [a * cos(t) - q * sin(t), a * sin(t) + q * cos(t)]; };
  const P = (u, v, y) => { const [e, n] = plan(u, v); return [e, y - zero, -n]; };
  const spot = (u, v = 0) => { const [e, n] = plan(u, v), [e0, n0] = plan(0, 0); return [from[0] + (n - n0) / 111320, from[1] + (e - e0) / (111320 * cos((from[0] * PI) / 180))].map((x) => round(x * 1e6) / 1e6); };
  /** Where the model's own zero stands, and where a spot of the model is on the map. They differ for a bridge that bends, whose middle isn't on its straight line. */
  const home = spot(middle), real = (u, v = 0) => { const [e, n] = plan(u, v); return [home[0] + n / 111320, home[1] + e / (111320 * cos((from[0] * PI) / 180))].map((x) => round(x * 1e6) / 1e6); };
  /** A flat piece that is seen from the side that `toward` points to, in the bridge's own directions [u, v, up]. */
  const flat = (m, corners, toward) => {
    const q = corners.map((c) => P(...c)), [a, b, c] = q, x = [0, 1, 2].map((i) => b[i] - a[i]), z = [0, 1, 2].map((i) => c[i] - a[i]), n = [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]];
    const out = [toward[0] * cos(t) - toward[1] * sin(t), toward[2], -(toward[0] * sin(t) + toward[1] * cos(t))]; if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) q.reverse(); if (q.length === 3) s.tri(m, ...q); else s.quad(m, ...q);
  };
  /** A box along the bridge, from the bottom to the top heights at both its ends. */
  const box = (m, u0, u1, v0, v1, low, high) => {
    const [a, b, c, d] = [low(u0), low(u1), high(u0), high(u1)];
    for (const [v, w] of [[v0, -1], [v1, 1]]) flat(m, [[u0, v, a], [u1, v, b], [u1, v, d], [u0, v, c]], [0, w, 0]);
    for (const [u, y, z, w] of [[u0, a, c, -1], [u1, b, d, 1]]) flat(m, [[u, v0, y], [u, v1, y], [u, v1, z], [u, v0, z]], [w, 0, 0]);
    flat(m, [[u0, v0, c], [u1, v0, d], [u1, v1, d], [u0, v1, c]], [0, 0, 1]); flat(m, [[u0, v0, a], [u1, v0, b], [u1, v1, b], [u0, v1, a]], [0, 0, -1]);
  };
  /** A solid whose outline changes with its height: rings of [u, v] corners, from the bottom up. The last may be a single spot. */
  const stack = (m, rings, lid = true) => {
    for (let i = 1; i < rings.length; i++) { const [[p, y], [q, z]] = [rings[i - 1], rings[i]], c = [0, 1].map((j) => p.reduce((a, b) => a + b[j], 0) / p.length); p.forEach((a, j) => { const b = p[(j + 1) % p.length], d = q[(j + 1) % q.length], e = q[j % q.length], mid = [(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]], n = [b[1] - a[1], a[0] - b[0]], w = n[0] * mid[0] + n[1] * mid[1] < 0 ? -1 : 1; flat(m, q.length === 1 ? [[...a, y], [...b, y], [...q[0], z]] : [[...a, y], [...b, y], [...d, z], [...e, z]], [n[0] * w, n[1] * w, 0.01]); }); }
    const [p, y] = rings.at(-1); if (lid && p.length > 2) for (let i = 1; i + 1 < p.length; i++) flat(m, [[...p[0], y], [...p[i], y], [...p[i + 1], y]], [0, 0, 1]);
  };
  /** Cuts a long stretch in pieces, so it follows the slope and the bend. */
  const along = (a, b, step, draw) => { const n = max(1, round((b - a) / step)); for (let i = 0; i < n; i++) draw(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, i); };
  const N = 18, faces = [[-right, -1], [left, 1]], curve = ([a, b, y0, y1], grow = 0) => Array.from({ length: N + 1 }, (_, i) => {
    const c = -cos((i / N) * PI), r = (b - a) / 2 + grow, h = y1 - y0 + grow; if (!pointed) return [(a + b) / 2 + r * c, y0 + h * sqrt(max(0, 1 - c * c))];
    const g = r * pointed, R = r + g, x = r * c; return [(a + b) / 2 + x, y0 + (h * sqrt(max(0, R * R - (abs(x) + g) ** 2))) / sqrt(R * R - g * g)];
  });
  const base = (u) => ground(u) - 2, crest = (u) => top(u) + parapet;
  // Walls between the arches, then each arch with its ring of stones, its wall above and its underside
  let at = first;
  for (const [a, b] of [...arches, [last, last]]) { along(at, a, 8, (p, q) => { for (const [v, w] of faces) flat(stone, [[p, v, base(p)], [q, v, base(q)], [q, v, crest(q)], [p, v, crest(p)]], [0, w, 0]); }); at = b; }
  // The ends stay just below the paving, so no edge shows across the street.
  for (const [u, w, down] of [[first, -1, sink[0]], [last, 1, sink[1]]]) flat(stone, [[u, -right, base(u)], [u, left, base(u)], [u, left, top(u) - down - 0.02], [u, -right, top(u) - down - 0.02]], [w, 0, 0]);
  for (const arch of arches) {
    const [a, b, y0] = arch, inner = curve(arch), outer = curve(arch, thick);
    for (let i = 0; i < N; i++) {
      const [[p, y], [q, z]] = [inner[i], inner[i + 1]], [[p1, y1], [q1, z1]] = [outer[i], outer[i + 1]], mid = [(a + b) / 2 - (p + q) / 2, 0, y0 - 2 - (y + z) / 2];
      for (const [v, w] of faces) { flat(stone, [[p, v, y], [q, v, z], [q, v, crest(q)], [p, v, crest(p)]], [0, w, 0]); flat(ring, [[p, v + w * 0.12, y], [q, v + w * 0.12, z], [q1, v + w * 0.12, z1], [p1, v + w * 0.12, y1]], [0, w, 0]); flat(ring, [[p1, v + w * 0.12, y1], [q1, v + w * 0.12, z1], [q1, v, z1], [p1, v, y1]], mid.map((x) => -x)); }
      flat(under, [[p, -right - 0.12, y], [q, -right - 0.12, z], [q, left + 0.12, z], [p, left + 0.12, y]], mid);
    }
    for (const [u, w] of [[a, 1], [b, -1]]) flat(stone, [[u, -right, base(u)], [u, left, base(u)], [u, left, y0], [u, -right, y0]], [w, 0, 0]);
  }
  /** The road's line for the map: [lat, lon, height above the map's lowest ground] at each spot. A spot is `u`, or [u, height, meters to the left of the middle]. */
  const road = (spots, width, { across, ends = [first - 0.5, last + 0.5] } = {}) => { const line = spots.map((q) => { const [u, y, v = 0] = Array.isArray(q) ? q : [q, top(q)]; return [...real(u, (left - right) / 2 + v), +(y - hills.low).toFixed(2)]; }); return { height: +(top(middle) - hills.low).toFixed(2), width, ...(across && { across }), ends: ends.map((u) => real(u, (left - right) / 2)), along: line }; };
  return { ...k, s, flat, box, stack, along, faces, top, crest, ground, base, road, middle, at: home, first, last, sink, right, left, zero };
}
/** A low wall on both sides, with its inner face, a coping and a ledge under it. The walls along the map's own road hide in it, so it is a little thicker than the real one. */
function parapets(b, stone, cap, { thick = 0.4, ledge = 0.18, step = 6 } = {}) {
  // Each wall is closed at its two ends.
  for (const [v, w] of b.faces) for (const [u, way, down] of [[b.first, -1, b.sink[0]], [b.last, 1, b.sink[1]]]) { const i = v - w * thick, y = b.top(u) - down - 0.1; b.flat(stone, [[u, v, y], [u, i, y], [u, i, b.crest(u)], [u, v, b.crest(u)]], [way, 0, 0]); }
  for (const [v, w] of b.faces) b.along(b.first, b.last, step, (p, q) => { const i = v - w * thick; b.flat(stone, [[p, i, b.top(p) - 0.2], [q, i, b.top(q) - 0.2], [q, i, b.crest(q)], [p, i, b.crest(p)]], [0, -w, 0]); b.box(cap, p, q, ...[v + w * 0.1, i - w * 0.06].sort((x, y) => x - y), b.crest, (u) => b.crest(u) + 0.18); if (ledge) b.box(cap, p, q, ...[v, v + w * ledge].sort((x, y) => x - y), (u) => b.top(u) - 0.25, (u) => b.top(u) + 0.05); });
}
/** The paving lies just below the map's own road, and as far below it as `sink` says at the two ends. */
const paving = (b, m, down = 0.3) => b.along(b.first, b.last, 6, (p, q) => { const y = (u) => b.top(u) - (u === b.first ? max(down, b.sink[0]) : u === b.last ? max(down, b.sink[1]) : down); b.flat(m, [[p, -b.right, y(p)], [q, -b.right, y(q)], [q, b.left, y(q)], [p, b.left, y(p)]], [0, 0, 1]); });

const BRIDGES = {
  /** The railway's eleven arches over North Road: rough stone with brick undersides, a ledge on each pier and an iron railing on stone brackets. */
  async viaduct() {
    // Start and end of the ten piers, from OpenStreetMap
    const piers = [[28.1, 32.6], [53.3, 57.9], [78, 82.5], [99.5, 104], [118.6, 123.1], [136.6, 140.6], [156.5, 161], [175.4, 179.9], [194.4, 198.9], [217.5, 221.9]], stone = "ashlar #a78a60", ring = "stone #b6a07a", brick = "brick #92634d", CROWN = 3.1;
    const deck = [[-6, 74.9], [30, 74.75], [100, 74], [160, 73.5], [235, 72.95]], top = between(deck), gaps = [[7.6, 28.1], ...piers.slice(1).map((p, i) => [piers[i][1], p[0]]), [221.9, 236]];
    const b = bridge({ from: [54.777093 + 0.0000168, -1.585382 - 0.0000258], facing: 41.15, sink: [-0.02, -0.02], ends: [-4, 240], half: [4.75, 4.75], deck, foot: [[-4, 71], [10, 66], [20, 60], [30, 55], [55, 51], [80, 47.8], [100, 47.6], [139, 49], [177, 51], [196, 52.5], [210, 54.6], [221, 59], [240, 68]],
      bend: (u) => -2.5 + (u < 95 ? 0 : (u - 95) ** 2 * 0.00076), arches: gaps.map(([a, c]) => { const y = top((a + c) / 2) - CROWN; return [a, c, y - (c - a) / 2, y]; }), stone, ring, under: brick, parapet: 0.15, thick: 0.85 });
    for (const [i, [a, c]] of piers.entries()) {
      const y = (gaps[i][1] - gaps[i][0] + gaps[i + 1][1] - gaps[i + 1][0]) / 4, ledge = top((a + c) / 2) - CROWN - y, foot = b.ground((a + c) / 2) - 2, shape = (o) => [[a - o, -4.75 - o], [c + o, -4.75 - o], [c + o, 4.75 + o], [a - o, 4.75 + o]];
      b.stack(stone, [[shape(0.62), foot], [shape(0.14), ledge - 0.5]], false); b.stack(ring, [[shape(0.14), ledge - 0.5], [shape(0.42), ledge - 0.25], [shape(0.42), ledge + 0.2], [shape(0.02), ledge + 0.45]], false); b.stack(DARK, [[shape(0.85), foot], [shape(0.85), b.ground((a + c) / 2) + 0.7], [shape(0.55), b.ground((a + c) / 2) + 1]], false);
    }
    for (const [v, w] of b.faces) {
      b.along(b.first, b.last, 6, (p, q) => b.box(ring, p, q, ...[v - w * 0.5, v + w * 0.55].sort((x, y) => x - y), (u) => b.top(u) - 0.15, (u) => b.top(u) + 0.2));
      b.along(b.first, b.last, 2.35, (p, q) => { const u = (p + q) / 2, y = b.top(u), o = v + w * 0.42; b.stack(TRIM, [[[[u - 0.16, v], [u + 0.16, v], [u + 0.16, v + w * 0.1], [u - 0.16, v + w * 0.1]], y - 1.1], [[[u - 0.16, v], [u + 0.16, v], [u + 0.16, v + w * 0.5], [u - 0.16, v + w * 0.5]], y - 0.15]], false); b.box(METAL, u - 0.05, u + 0.05, ...[o, o + w * 0.08].sort((x, z) => x - z), () => y + 0.2, () => y + 1.35); for (const h of [0.55, 0.95, 1.3]) b.box(METAL, p, q, ...[o, o + w * 0.06].sort((x, z) => x - z), (n) => b.top(n) + h, (n) => b.top(n) + h + 0.07); });
    }
    // The bed under the two tracks. The tracks themselves, their wires and the trains come from durham-rails.mjs.
    paving(b, "stone #7f776a", -0.02);
    return [b, "durham-viaduct", "Durham Viaduct", "w23967914", b.road([-14, -4, 30, 60, 100, 130, 160, 190, 215, 240, 250], 9.5), "The deck's line, width and height are measured from the scan, and the ten piers stand where OpenStreetMap has them. The arches, ledges, brackets, railing and colors are estimated from two open photos."];
  },
  /** The old bridge to Elvet: seven pointed cutwaters, and low arches that go on over the banks. */
  async elvet() {
    const stone = "ashlar #93815f", ring = "stone #a08c69", tips = [10.1, 21.7, 33.1, 45, 57.8, 70.6, 83.5], deck = [[-6, 43.05], [0, 42.8], [12, 42.25], [24, 41.7], [40, 40.95], [60, 39.9], [80, 38.85], [92, 38.05], [104, 37]], top = between(deck), spans = [[1.6, 8.2], ...tips.slice(1).map((u, i) => [tips[i] + 1.95, u - 1.95]), [85.4, 92.6]];
    const b = bridge({ from: [54.776131, -1.573945], facing: -25.62, sink: [0.3, 0.65], ends: [-6, 98], half: [5.5, 4.9], deck, foot: [[-6, 41], [2, 37], [10, 34.6], [20, 32.4], [30, 30.5], [62, 30.5], [70, 31.6], [80, 33.2], [90, 35], [98, 36.4]], arches: spans.map(([a, c]) => { const y = top((a + c) / 2) - 1.5; return [a, c, y - (c - a) * 0.62, y]; }), stone, ring, under: "stone #7a6b50", parapet: 1.05, pointed: 0.35, thick: 0.6 });
    parapets(b, stone, TRIM, { ledge: 0, thick: 0.7 }); paving(b, "stone #8b8478");
    // A pointed cutwater on both sides of each pier. A few climb to the parapet.
    for (const [i, u] of tips.entries()) for (const [v, w] of b.faces) {
      const foot = b.base(u), high = b.top(u) - (i % 3 === 1 ? 0.2 : 2.6), shape = (o, l) => [[u - 1.9 - o, v], [u + 1.9 + o, v], [u + 0.25, v + w * (l + o)], [u - 0.25, v + w * (l + o)]];
      b.stack(DARK, [[shape(0.35, 2.7), foot], [shape(0.35, 2.7), b.ground(u) + 1.1], [shape(0, 2.6), b.ground(u) + 1.4]], false); b.stack(stone, [[shape(0, 2.6), b.ground(u) + 1.2], [shape(-0.1, 2.4), high]], false); b.stack(TRIM, [[shape(0.12, 2.5), high], [shape(0.12, 2.5), high + 0.15], [[[u, v]], min(high + 2.2, b.crest(u) + 0.1)]], false);
    }
    return [b, "elvet-bridge", "Elvet Bridge", "w543404121", b.road([[-27.5, 44.05, -3.5], [-15.5, 43.55, -2.2], [-7, 43.15], 0, 12, 24, 40, 60, 80, 92, 98, [106, 36.95]], 8, { across: 8.3, ends: [-27.4, 98.5] }), "The deck's line, slope and height are measured from the scan, and the seven piers with their pointed cutwaters stand where OpenStreetMap's outline has them. The arches, the caps of the cutwaters and the colors are estimated from an open photo, and the arches on the banks are guesses."];
  },
  /** Three round arches below the cathedral, with half a hexagon on each pier that goes up into a seat in the parapet. */
  async prebends() {
    const stone = "ashlar #aba083", ring = "stone #b8ad90", b = bridge({ from: [54.770818, -1.580257], facing: 13.75, ends: [-4, 110], half: [4.4, 3.8], deck: [[-10, 44.6], [0, 44.4], [20, 44.15], [110, 44.15]], foot: [[-4, 43], [2, 42], [10, 38], [18, 32], [22, 29.5], [86, 29.5], [90, 34], [100, 41], [110, 43.5]], arches: [[20.4, 40.9, 32.2, 42.45], [44.4, 66, 31.65, 42.45], [69.4, 88.6, 32.85, 42.45]], stone, ring, under: "stone #7f7862", parapet: 1.05, thick: 0.85 });
    parapets(b, stone, TRIM, { ledge: 0.35, thick: 0.6 }); paving(b, "stone #8f887a");
    for (const [v, w] of b.faces) b.along(16, 93, 0.7, (p) => b.box(ring, p, p + 0.32, ...[v, v + w * 0.24].sort((x, y) => x - y), (u) => b.top(u) - 0.5, (u) => b.top(u) - 0.25));
    for (const u of [19, 42.65, 67.7, 90]) for (const [v, w] of b.faces) {
      const shape = (o, l = 1.35) => [[u - 1.75 - o, v], [u + 1.75 + o, v], [u + 0.95 + o * 0.6, v + w * (l + o)], [u - 0.95 - o * 0.6, v + w * (l + o)]], y = b.top(u), low = b.base(u);
      b.stack(DARK, [[shape(0.5), low], [shape(0.5), 31.4], [shape(0.3), 31.7], [shape(0.3), 32.6], [shape(0.12), 32.9]], false); b.stack(stone, [[shape(0.12), 32.8], [shape(0.12), 36], [shape(0), 36.4], [shape(0), y - 0.3]], false); b.stack(TRIM, [[shape(0), y - 0.3], [shape(0.3), y - 0.15], [shape(0.3), y + 0.1], [shape(0), y + 0.2]], false); b.stack(stone, [[shape(0), y + 0.1], [shape(0), y + 1.05]], false); b.stack(TRIM, [[shape(0), y + 1.05], [shape(0.12), y + 1.06], [shape(0.12), y + 1.23]]);
    }
    return [b, "prebends-bridge", "Prebends Bridge", "w416436159", b.road([[-10, 44.75], 0, 20, 45, 70, 90, 100, [110, 44.35], [116, 44.6]], 6, { across: 6.1 }), "The deck's line, width and height are measured from the scan, and the piers and the seats over them stand where OpenStreetMap's outline has them. The arches, the row of small blocks under the parapet and the colors are estimated from two open photos."];
  },
  /** Two wide, low arches between the castle's rock and Framwellgate. */
  async framwellgate() {
    const stone = "ashlar #998562", ring = "stone #a8946f", b = bridge({ from: [54.776104, -1.578444], facing: -7.52, ends: [-12.6, 72], half: [4.9, 4], deck: [[-12.6, 39.4], [0, 39.85], [14, 40.25], [28, 40.6], [44, 40.5], [55.5, 40.4], [66, 40.2], [72, 40.35]], foot: [[-10, 38.6], [-3, 35], [3, 30.5], [6, 29], [54, 29], [58, 32], [66, 37.6], [74, 39.6]], arches: [[2.4, 27.6, 33.4, 38.9], [31.4, 56, 33.4, 38.95]], stone, ring, under: "stone #7a6b50", parapet: 0.95, thick: 0.75 });
    parapets(b, stone, TRIM, { ledge: 0.22, thick: 0.6 }); paving(b, "stone #8b8478");
    for (const [v, w] of b.faces) { const u = 29.5, y = b.top(u) - 1.4, shape = (o, l) => [[u - 1.9 - o, v], [u + 1.9 + o, v], [u + 0.2, v + w * (l + o)], [u - 0.2, v + w * (l + o)]]; b.stack(DARK, [[shape(0.4, 2.6), 27], [shape(0.4, 2.6), 31.6], [shape(0, 2.5), 31.9]], false); b.stack(stone, [[shape(0, 2.5), 31.8], [shape(0, 2.3), y - 1.6]], false); b.stack(TRIM, [[shape(0.1, 2.4), y - 1.6], [[[u, v]], y + 0.8]], false); }
    // Ribs under both arches
    for (const [a, c] of [[2.4, 27.6], [31.4, 56]]) for (const v of [-3, -0.5, 2]) for (let i = 0; i < 12; i++) { const q = (j) => { const x = -cos((j / 12) * PI); return [(a + c) / 2 + ((c - a) / 2) * x, 33.4 + 5.5 * sqrt(max(0, 1 - x * x))]; }, [[p, y], [r, z]] = [q(i), q(i + 1)]; b.flat(ring, [[p, v - 0.35, y - 0.3], [r, v - 0.35, z - 0.3], [r, v + 0.35, z - 0.3], [p, v + 0.35, y - 0.3]], [0, 0, -1]); for (const w of [-1, 1]) b.flat(ring, [[p, v + w * 0.35, y - 0.3], [r, v + w * 0.35, z - 0.3], [r, v + w * 0.35, z + 0.1], [p, v + w * 0.35, y + 0.1]], [0, w, 0]); }
    return [b, "framwellgate-bridge", "Framwellgate Bridge", "w4810544", b.road([[-28, 39.15], [-18, 39.3], -12.6, 0, 14, 28, 44, 55.5, 66, 72, [82, 40.55]], 6.5, { across: 6.8, ends: [-27.5, 74.5] }), "The deck's line, width and height are measured from the scan. The two arches, the pier between them, the ribs and the colors are estimated, from Historic England's words in the list of protected buildings and from what the river leaves in the scan."];
  },
};
for (const name of process.argv[3] ? [process.argv[3]] : Object.keys(BRIDGES)) {
  const [b, id, title, building, road, notes] = await BRIDGES[name](); console.log(name, b.count(), b.at);
  if (place.endsWith(".glb")) { await put(b.save(), place, {}); break; }
  await put(b.save(), place, { id, name: title, building: [building].flat()[0], replaces: [building].flat().slice(1), at: b.at, road, notes: `Drawn in code by site/scripts/art/durham-bridges.mjs. ${notes}` });
}
