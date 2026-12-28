// Cardiff's towers that share one outline on the map with the low building at their feet. A builder can give an outline only one height, so these came out as one big block, or as the low part alone.
// Each is cut into its levels here from the Welsh Government's laser scan of November 2020, with the outline from OpenStreetMap. Colors and windows are estimated, except where a photo was found.
// Run with: node site/scripts/art/cardiff-towers.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { getJson } from "../../../packages/opencities/src/builder/net.mjs";
import { above, WALES } from "../../../packages/opencities/src/builder/wales.mjs";

const WHITE = "#d6d5cf", PALE = "#bfbab0", GREY = "#8f9499", DARK = "#5b6066", BUFF = "#b99f7a", RED = "#94533f", BLUE = "#6c8798", BROWN = "#7c6450", ROOF = "#8d8f90";
/** Map id, name, what the tower is like, and what the low part is like: a wall color and a kind of windows. */
const TOWERS = [
  ["w22852100", "Tŷ Pont Haearn", [WHITE, "separate"], [BUFF, "separate"]],
  ["w798909450", "Zenith Student Accommodation", [GREY, "separate"], [DARK, "glass"]],
  ["w844105521", "Bridge Street Exchange", [PALE, "separate"], [BROWN, "separate"]],
  ["w476171058", "Premier Inn, Custom House Street", [PALE, "separate"], [GREY, "glass"]],
  ["w94511148", "Altolusso", [WHITE, "separate"], [PALE, "separate"]],
  ["w26566824", "Mercure Holland House Hotel & Spa", [BLUE, "bands"], [PALE, "separate"]],
  ["w53795172", "Helmont House", [BLUE, "glass"], [GREY, "glass"]],
  ["w102354476", "Landmark Place", [PALE, "separate"], [PALE, "separate"]],
  ["w1193590289", "Vita Student Park Place", [BUFF, "separate"], [DARK, "separate"]],
  ["w89744281", "Eastgate House", [PALE, "bands"], [GREY, "bands"]],
  ["w822370648", "Tower Building", [PALE, "separate"], [GREY, "separate"]],
  ["w26594257", "St. David's Hotel", [WHITE, "bands"], [WHITE, "glass"]],
  ["w44398188", "Cardiff University - McKenzie House", [PALE, "bands"], [GREY, "bands"]],
  ["w607592396", "Overstone Court", [WHITE, "separate"], [BUFF, "separate"]],
  ["w94469458", "Aquila House", [WHITE, "separate"], [BUFF, "separate"]],
  ["w26611214", "Cardiff Marriott Hotel", [GREY, "bands"], [GREY, "bands"]],
  ["w798909446", "1 Capital Quarter", [BLUE, "glass"], [GREY, "glass"]],
  ["w31142833", "Cineworld Cardiff", [PALE, "bands"], [GREY, "bands"]],
  ["w178601351", "Lady Isle House", [BUFF, "separate"], [BUFF, "separate"]],
  ["w1417739150", "Hayes Apartments North", [PALE, "separate"], [GREY, "glass"]],
  ["w1417739151", "Hayes Apartments South", [PALE, "separate"], [GREY, "glass"]],
  ["w94969396", "Watermark", [WHITE, "separate"], [WHITE, "separate"]],
  ["w861198542", "Interchange Tower", [GREY, "separate"], [GREY, "separate"]],
  ["w861198537", "Lloyds Bank", [BLUE, "glass"], [BLUE, "glass"]],
  ["w101567773", "Julian Hodge Building", [PALE, "bands"], [PALE, "bands"]],
  ["w693326958", "Altolusso", [PALE, "separate"], [PALE, "separate"]],
  ["w861198536", "The Copper Works, 5 Capital Quarter", ["#9a6a4c", "separate"], [GREY, "separate"]],
];

const KY = 111320, CENTER = [51.475, -3.175], HALF = 5300, KX = KY * Math.cos((CENTER[0] * Math.PI) / 180);
const { up, n } = await above(CENTER, HALF), height = (x, y) => up[(HALF - 1 - Math.floor(y)) * n + Math.floor(x) + HALF] / 10;
const within = (ring, x, y) => { let i = false; for (let a = 0, c = ring.length - 1; a < ring.length; c = a++) if (ring[a][1] > y !== ring[c][1] > y && x < ((ring[c][0] - ring[a][0]) * (y - ring[a][1])) / (ring[c][1] - ring[a][1]) + ring[a][0]) i = !i; return i; };

/** The outline in meters around CENTER, without the repeated last corner. */
async function outlineOf(id) {
  const { elements } = await getJson(`https://api.openstreetmap.org/api/0.6/way/${id.slice(1)}/full.json`), nodes = new Map(elements.filter((e) => e.type === "node").map((e) => [e.id, [(e.lon - CENTER[1]) * KX, (e.lat - CENTER[0]) * KY]]));
  return elements.find((e) => e.type === "way").nodes.slice(0, -1).map((k) => nodes.get(k));
}

/** The direction of the longest walls, so that the cut follows the building and not the compass. */
function turnOf(ring) {
  let sin = 0, cos = 0;
  ring.forEach(([x, y], k) => { const [u, v] = ring[(k + 1) % ring.length], l = Math.hypot(u - x, v - y), a = Math.atan2(v - y, u - x) * 4; sin += l * l * Math.sin(a); cos += l * l * Math.cos(a); });
  return Math.atan2(sin, cos) / 4;
}

/** The corners around every patch of `on` that is large enough, on a grid of `w` by `h`. A patch with a yard in it is cut in two first. */
function patches(on, w, h, least) {
  const seen = new Uint8Array(w * h), out = [];
  for (let s = 0; s < w * h; s++) {
    if (!on[s] || seen[s]) continue;
    const mine = new Uint8Array(w * h), list = [s]; mine[s] = seen[s] = 1;
    for (const k of list) for (const [d, ok] of [[1, k % w < w - 1], [-1, k % w > 0], [w, k + w < w * h], [-w, k >= w]]) if (ok && on[k + d] && !mine[k + d]) { mine[k + d] = seen[k + d] = 1; list.push(k + d); }
    if (list.length < least) continue;
    const open = new Uint8Array(w * h), queue = [];
    const visit = (k) => { if (!mine[k] && !open[k]) { open[k] = 1; queue.push(k); } };
    for (let i = 0; i < w; i++) { visit(i); visit((h - 1) * w + i); }
    for (let j = 0; j < h; j++) { visit(j * w); visit(j * w + w - 1); }
    for (const k of queue) { if (k % w) visit(k - 1); if (k % w < w - 1) visit(k + 1); if (k >= w) visit(k - w); if (k + w < w * h) visit(k + w); }
    const yard = []; for (let k = 0; k < w * h; k++) if (!mine[k] && !open[k]) yard.push(k);
    if (yard.length > 25) {
      const cut = Math.round(yard.reduce((a, k) => a + (k % w), 0) / yard.length);
      for (const side of [(k) => k % w < cut, (k) => k % w >= cut]) out.push(...patches(mine.map((v, k) => (v && side(k) ? 1 : 0)), w, h, least));
      continue;
    }
    for (const k of yard) mine[k] = 1;
    // Around the edge with the patch on the left, corner by corner.
    const at = (i, j) => i >= 0 && j >= 0 && i < w && j < h && mine[j * w + i], start = [s % w, Math.floor(s / w)], ring = [];
    let [i, j] = start, d = 0;
    const STEP = [[1, 0], [0, 1], [-1, 0], [0, -1]], LEFT = [[0, 0], [-1, 0], [-1, -1], [0, -1]], RIGHT = [[0, -1], [0, 0], [-1, 0], [-1, -1]];
    do {
      const front = (t) => at(i + LEFT[t][0], j + LEFT[t][1]) && !at(i + RIGHT[t][0], j + RIGHT[t][1]);
      const next = [(d + 3) % 4, d, (d + 1) % 4].find(front);
      if (next !== d || !ring.length) ring.push([i, j]);
      d = next; i += STEP[d][0]; j += STEP[d][1];
    } while (i !== start[0] || j !== start[1]);
    out.push(ring);
  }
  return out;
}

/** Leaves out corners that lie within `off` of a straight line. */
function straight(ring, off) {
  const line = (a, b) => { let far = off, at = -1; const [ax, ay] = ring[a], [bx, by] = ring[b % ring.length], l = Math.hypot(bx - ax, by - ay) || 1; for (let k = a + 1; k < b; k++) { const [x, y] = ring[k], d = Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / l; if (d > far) { far = d; at = k; } } return at < 0 ? [ring[a]] : [...line(a, at), ...line(at, b)]; };
  let far = 0, half = 0; ring.forEach(([x, y], k) => { const d = Math.hypot(x - ring[0][0], y - ring[0][1]); if (d > far) { far = d; half = k; } });
  return [...line(0, half), ...line(half, ring.length)];
}

const round = (v) => Math.round(v * 10) / 10, checked = "2026-12-27", folder = new URL("../../../places/gb/cardiff/buildings/", import.meta.url);
mkdirSync(folder, { recursive: true });
for (const [id, name, tall, low] of TOWERS) {
  const ring = await outlineOf(id), t = turnOf(ring), [c, s] = [Math.cos(t), Math.sin(t)], own = ring.map(([x, y]) => [x * c + y * s, y * c - x * s]), x0 = Math.floor(Math.min(...own.map((p) => p[0]))) - 1, y0 = Math.floor(Math.min(...own.map((p) => p[1]))) - 1, w = Math.ceil(Math.max(...own.map((p) => p[0]))) + 1 - x0, h = Math.ceil(Math.max(...own.map((p) => p[1]))) + 1 - y0;
  const raw = Array.from({ length: w * h }, (_, k) => { const a = x0 + (k % w) + 0.5, b = y0 + Math.floor(k / w) + 0.5; return within(own, a, b) ? height(a * c - b * s, a * s + b * c) : NaN; });
  const around = (from, k, r) => { const v = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const p = (k % w) + i, q = Math.floor(k / w) + j; if (p >= 0 && q >= 0 && p < w && q < h && !Number.isNaN(from[q * w + p])) v.push(from[q * w + p]); } return v; };
  const mid = raw.map((v, k) => { if (Number.isNaN(v)) return v; const a = around(raw, k, 1).sort((p, q) => p - q); return a[a.length >> 1]; }), all = mid.filter((v) => !Number.isNaN(v)), least = Math.max(60, all.length * 0.05);
  // The levels: the heights that much of the roof shares, at least a floor and a half apart, from the largest down.
  const levels = [], share = (v) => all.filter((q) => Math.abs(q - v) < 1.3).length, steps = [...new Set(all.map((v) => round(Math.round(v * 2) / 2)))].map((v) => [share(v), v]).sort((a, b) => b[0] - a[0]);
  for (const [much, v] of steps) if (much >= least && v > 2.5 && levels.every((l) => Math.abs(l - v) >= 4.5)) levels.push(v);
  levels.sort((a, b) => a - b);
  const kind = mid.map((v) => (Number.isNaN(v) ? NaN : v < Math.min(2.5, levels[0] / 2) ? -1 : levels.reduce((best, l, k) => (Math.abs(l - v) < Math.abs(levels[best] - v) ? k : best), 0)));
  // Lifts and plant on a roof, and the scan's ragged edges, take the level that most of their neighbors have.
  const even = kind.map((v, k) => { if (Number.isNaN(v)) return v; const near = around(kind, k, 2), count = new Map(); for (const q of near) count.set(q, (count.get(q) ?? 0) + 1); return [...count].sort((a, b) => b[1] - a[1])[0][0]; });
  const place = ([a, b]) => { const p = a + x0, q = b + y0; return [+(CENTER[0] + (p * s + q * c) / KY).toFixed(6), +(CENTER[1] + (p * c - q * s) / KX).toFixed(6)]; };
  const sections = [], land = even.filter((v) => !Number.isNaN(v)).length;
  levels.forEach((top, k) => {
    const on = even.map((v) => (v >= k ? 1 : 0)), much = on.reduce((a, b) => a + b, 0), rings = much > land * 0.93 ? [own.map(([a, b]) => [a - x0, b - y0])] : patches(on, w, h, 40).map((r) => straight(r, 1.2));
    const exact = all.filter((v) => Math.abs(v - top) < 1.3).sort((a, b) => a - b), [wall, windows] = k && k >= levels.length - 2 || levels.length === 1 ? tall : low;
    for (const r of rings) sections.push({ outline: r.map(place), ...(k && { base: levels[k - 1] }), top: levels[k] = round(exact[exact.length >> 1]), windows, wall, roofColor: ROOF });
  });
  const highest = levels.at(-1);
  writeFileSync(new URL(`${id}.json`, folder), `${JSON.stringify({ id, ...(name && { name }), by: "jasoncartwright", facts: { height: { value: highest, source: WALES.url, checked } }, shapeSources: [WALES.url, `https://www.openstreetmap.org/way/${id.slice(1)}`], notes: "The levels and their heights are measured from the laser scan of November 2020. The height is that of the highest large roof, without lifts, plant or masts on it. Colors and windows are estimated.", sections }, null, 2)}\n`);
  console.log(id.padEnd(12), (name || "-").padEnd(36), "levels", levels.join(" "), "| sections", sections.length, "| corners", sections.map((q) => q.outline.length).join(" "));
}
