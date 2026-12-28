// Lifts the tracks of Utrecht onto their real banks and viaducts. The city's map is flat, and OpenStreetMap doesn't say how high a bank is, but many tracks here run 3 to 6 m above the streets.
// The heights are from the open laser scan AHN4: its bare ground at the track, minus the level of the streets around it. Bridges keep the height that `npm run trains` gave them where that is higher.
// Run with: node site/scripts/art/utrecht-rails.mjs, each time after `npm run trains -- places/nl/utrecht`.
import { readFileSync, writeFileSync } from "node:fs";
import { heights } from "../../../packages/opencities/src/builder/netherlands.mjs";

const { max, min, abs, round, hypot, floor, ceil, cos, PI } = Math;
const FOLDER = new URL("../../../places/nl/utrecht/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(FOLDER + f, "utf8"));
const CENTER = [52.0907, 5.1175], HALF = 4020, N = HALF * 2, EMPTY = -32768, CELL = 40, STEP = 10, STEEP = 0.03, UNDER = 5.6;
const rails = read("rails.json"), scene = read("scene.json"), facts = read("facts.json");
if (rails.made !== "npm run trains") throw new Error("These tracks are lifted already. Run npm run trains first.");

// 1. The bare ground, and the level of the streets: a low value of the ground within about 140 m.
const bare = await heights("dtm", CENTER, HALF), across = ceil(N / CELL), low = [];
const at = (x, y) => { const c = floor(x + HALF), r = floor(HALF - y); return c >= 0 && r >= 0 && c < N && r < N ? bare[r * N + c] : EMPTY; };
for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) { const seen = []; for (let b = -140; b <= CELL + 140; b += 10) for (let a = -140; a <= CELL + 140; a += 10) { const v = at(i * CELL + a - HALF, HALF - j * CELL - b); if (v > EMPTY) seen.push(v); } low.push(seen.sort((p, q) => p - q)[floor(seen.length * 0.2)] ?? 0); }
const level = (x, y) => { const u = max(0, min(across - 1.001, (x + HALF) / CELL - 0.5)), v = max(0, min(across - 1.001, (HALF - y) / CELL - 0.5)), i = floor(u), j = floor(v), q = (a, b) => low[(j + b) * across + i + a]; return (q(0, 0) * (1 - u + i) + q(1, 0) * (u - i)) * (1 - v + j) + (q(0, 1) * (1 - u + i) + q(1, 1) * (u - i)) * (v - j); };
/** Meters from the streets up to the track at a spot, or null where the scan has no ground. */
const bank = (x, y) => { const seen = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const v = at(x + a, y + b); if (v > EMPTY) seen.push(v); } return seen.length < 5 ? null : max(0, min(9, (seen.sort((p, q) => p - q)[seen.length >> 1] - level(x, y)) / 10)); };

// 2. The tracks as a net with a point at least each 10 m. Tracks that meet share a point.
const open = (line) => { let x = 0, y = 0, z = 0; const out = []; for (let i = 0; i + 2 < line.length; i += 3) out.push({ x: (x += line[i]) / 10, y: (y += line[i + 1]) / 10, z: (z += line[i + 2]) / 10 }); return out; };
const packed = (line) => { let last = [0, 0, 0]; return line.flatMap((p) => { const v = [p.x, p.y, p.z].map((q) => round(q * 10)), d = v.map((q, i) => q - last[i]); last = v; return d; }); };
const cut = (line) => line.flatMap((p, i) => { const q = line[i + 1]; if (!q) return [p]; const n = max(1, ceil(hypot(q.x - p.x, q.y - p.y) / STEP)); return Array.from({ length: n }, (_, k) => ({ x: p.x + ((q.x - p.x) * k) / n, y: p.y + ((q.y - p.y) * k) / n, z: p.z + ((q.z - p.z) * k) / n })); });
const nodes = [], byPlace = new Map();
const nodeOf = (p) => { const k = `${round(p.x * 10)},${round(p.y * 10)}`; if (!byPlace.has(k)) { byPlace.set(k, nodes.length); nodes.push({ ...p, was: p.z, bank: bank(p.x, p.y), links: [] }); } const n = nodes[byPlace.get(k)]; n.was = max(n.was, p.z); return byPlace.get(k); };
const tracks = rails.tracks.map(([kind, ...line]) => ({ kind, line: cut(open(line)).map(nodeOf) }));
for (const { line } of tracks) for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], long = hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y); if (a !== b) { nodes[a].links.push([b, long]); nodes[b].links.push([a, long]); } }
/** The points of the net within `far` meters of one, along the tracks. */
const around = (i, far) => { const seen = new Map([[i, 0]]), list = [i]; for (const k of list) for (const [o, long] of nodes[k].links) { const d = seen.get(k) + long; if (d <= far && !seen.has(o)) { seen.set(o, d); list.push(o); } } return list; };

// 3. Their heights. The scan has no ground under a bridge, or the ground far below it, so a dip shorter than 80 m is filled from both sides.
const banks = nodes.map((n) => n.bank), near = nodes.map((_, i) => around(i, 40)), values = (list, of) => list.map((k) => of[k]).filter((v) => v !== null);
const wide = near.map((list) => { const v = values(list, banks); return v.length ? max(...v) : null; }), filled = near.map((list) => { const v = values(list, wide); return v.length ? min(...v) : 0; });
nodes.forEach((n, i) => { n.up = max(n.was, filled[i] + 0.32); });
// A track that runs under a bridge of the map stays under it.
let pressed = 0;
for (const [width, ...line] of scene.decks) for (let i = 0; i + 5 < line.length; i += 3) {
  const [a, b, h, c, d, g] = line.slice(i, i + 6).map((v) => v / 2), long = hypot(c - a, d - b) || 1;
  if (width <= 3 || min(h, g) < 3) continue;
  for (const n of nodes) { if (n.x < min(a, c) - 9 || n.x > max(a, c) + 9 || n.y < min(b, d) - 9 || n.y > max(b, d) + 9) continue; const t = ((n.x - a) * (c - a) + (n.y - b) * (d - b)) / long ** 2, off = abs((n.x - a) * (d - b) - (n.y - b) * (c - a)) / long; if (t < 0 || t > 1 || off > width / 4 + 3) continue; const cap = max(n.was, h + (g - h) * t - UNDER); if (n.was < h + (g - h) * t && n.up > cap) { n.cap = min(n.cap ?? 99, cap); pressed++; } }
}
for (const n of nodes) if (n.cap !== undefined) n.up = min(n.up, n.cap);
// Trains climb at most 3%, so high track is lowered toward the places that must stay low, and low track is raised toward the rest.
const settle = (better, start) => { let edge = new Set(start); while (edge.size) { const next = new Set(); for (const i of edge) for (const [o, long] of nodes[i].links) if (better(nodes[i], nodes[o], long)) next.add(o); edge = next; } };
settle((p, q, long) => { const most = max(q.was, p.up + STEEP * long); if (q.up <= most + 0.01) return false; q.up = most; return true; }, nodes.flatMap((n, i) => (n.cap !== undefined ? [i] : [])));
settle((p, q, long) => { const least = min(q.cap ?? 99, p.up - STEEP * long); if (q.up >= least - 0.01) return false; q.up = least; return true; }, nodes.keys());
for (let k = 0; k < 12; k++) nodes.forEach((n) => { if (n.cap !== undefined || n.links.length < 2) return; const mean = n.links.reduce((s, [o]) => s + nodes[o].up, 0) / n.links.length; n.up = max(n.was, n.up * 0.5 + mean * 0.5); });

// 4. Everything else follows the nearest track: the ways of the trains, the platforms and the posts.
const squares = new Map(), square = (x, y) => `${floor(x / 25)},${floor(y / 25)}`;
for (const { line } of tracks) for (let i = 1; i < line.length; i++) { const a = nodes[line[i - 1]], b = nodes[line[i]], k = square((a.x + b.x) / 2, (a.y + b.y) / 2); if (!squares.has(k)) squares.set(k, []); squares.get(k).push([a, b]); }
/** The height of the track at a spot, taking the one whose old height fits when two cross. */
const trackAt = (p, reach) => { let best = null, least = Infinity; const wideOf = ceil((reach + 12) / 25); for (let i = -wideOf; i <= wideOf; i++) for (let j = -wideOf; j <= wideOf; j++) for (const [a, b] of squares.get(square(p.x + i * 25, p.y + j * 25)) ?? []) { const long = hypot(b.x - a.x, b.y - a.y) || 1, t = max(0, min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / long ** 2)), off = hypot(p.x - a.x - (b.x - a.x) * t, p.y - a.y - (b.y - a.y) * t), was = a.was + (b.was - a.was) * t, cost = off + abs(was - p.z) * 3; if (off <= reach && cost < least) { least = cost; best = { up: a.up + (b.up - a.up) * t, was }; } } return best; };
/** Leaves out points that a straight line between their neighbors already gives, to 10 cm. */
const thin = (line) => { const out = [line[0]]; let from = 0; for (let i = 2; i < line.length; i++) { const a = line[from], b = line[i], long = hypot(b.x - a.x, b.y - a.y) || 1; if (line.slice(from + 1, i).some((p) => { const t = hypot(p.x - a.x, p.y - a.y) / long; return hypot(p.x - a.x - (b.x - a.x) * t, p.y - a.y - (b.y - a.y) * t) > 0.06 || abs(p.z - a.z - (b.z - a.z) * t) > 0.1; })) { out.push(line[i - 1]); from = i - 1; } } out.push(line.at(-1)); return out; };
const lift = (p, reach) => { const t = trackAt(p, reach); return { ...p, z: t ? p.z + max(0, t.up - t.was) : p.z }; };

// 5. Track above a building is a bridge without a bank, so the building stands under it. The building's own roof must then be lower, and `under` lists those.
const inside = (x, y, r) => { let q = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) q = !q; return q; };
const homes = [...scene.buildings.map(([id, tall, ...line]) => [id, tall, 0, ...line]), ...scene.parts.map((s) => [s[9], s[0], s[1], ...s.slice(10)])].map(([id, tall, foot, ...line]) => { const ring = []; for (let i = 0; i + 1 < line.length && typeof line[i] === "number" && typeof line[i + 1] === "number"; i += 2) ring.push([line[i] / 2, line[i + 1] / 2]); const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]); return { id, tall: tall / 2, foot: foot / 2, ring, box: [min(...xs), min(...ys), max(...xs), max(...ys)] }; });
const under = new Map(), covers = (p, off) => homes.filter(({ foot, box: [a, b, c, d], ring }) => foot < p.up && p.x > a - off && p.x < c + off && p.y > b - off && p.y < d + off && [[0, 0], [off, 0], [-off, 0], [0, off], [0, -off]].some(([i, j]) => inside(p.x + i, p.y + j, ring)));
// Streets at the ground that cross high track, though the map has no bridge there: the track gets one, without posts.
const streets = scene.roads.flatMap(([width, ...line]) => { const all = []; for (let i = 0; i + 3 < line.length; i += 2) all.push([...line.slice(i, i + 4).map((v) => v / 2), width / 4]); return all; });
const crossed = (p) => streets.some(([a, b, c, d, half]) => { if (p.x < min(a, c) - 9 || p.x > max(a, c) + 9 || p.y < min(b, d) - 9 || p.y > max(b, d) + 9) return false; const long = hypot(c - a, d - b) || 1, t = max(0, min(1, ((p.x - a) * (c - a) + (p.y - b) * (d - b)) / long ** 2)); return hypot(p.x - a - (c - a) * t, p.y - b - (d - b) * t) < half + 1; });
let gaps = 0;
const out = [];
for (const { kind, line } of tracks) {
  const pts = line.map((i) => nodes[i]), over = pts.map((p) => { if (p.up < 3) return false; const all = covers(p, 5); for (const h of all) if (inside(p.x, p.y, h.ring) || covers(p, 2.5).includes(h)) under.set(h.id, { tall: h.tall, up: min(under.get(h.id)?.up ?? 99, p.up) }); return all.length > 0; }), street = pts.map((p) => kind < 2 && p.up > 2.8 && crossed(p));
  gaps += street.filter(Boolean).length;
  for (let i = 0; i + 1 < pts.length; ) { const kindAt = (k) => (kind > 1 ? kind : street[k] || street[k + 1] ? kind + 4 : over[k] || over[k + 1] ? kind + 2 : kind), here = kindAt(i); let j = i + 1; while (j + 1 < pts.length && kindAt(j) === here) j++; out.push([here, ...packed(thin(pts.slice(i, j + 1).map((p) => ({ x: p.x, y: p.y, z: p.up }))))]); i = j; }
}
if (process.env.LOOK) { console.log(nodes.length, "points,", pressed, "under bridges, highest", max(...nodes.map((n) => n.up)).toFixed(1), gaps, "points over streets,", "lifted over 1 m:", nodes.filter((n) => n.up > n.was + 1).length); for (const [id, v] of under) console.log(id, "is", v.tall, "m under track at", v.up.toFixed(1)); process.exit(); }
// The scan sees only the track, or a roof over a platform, above such a building. So each is drawn as one block that ends below the deck.
for (const [id, { up }] of under) {
  const { ring } = homes.find((h) => h.id === id), top = round(min(up - 1.7, homes.find((h) => h.id === id).tall) * 10) / 10, name = facts[id]?.name;
  writeFileSync(`${FOLDER}buildings/${id}.json`, `${JSON.stringify({ id, name: name ?? "Building under the railway", by: "trxphxle", facts: {},
    shapeSources: [`https://www.openstreetmap.org/${id[0] === "r" ? "relation" : "way"}/${id.slice(1)}`, "https://www.ahn.nl/"],
    sections: [{ outline: ring.map(([x, y]) => [round((CENTER[0] + y / 111320) * 1e6) / 1e6, round((CENTER[1] + x / (111320 * cos((CENTER[0] * PI) / 180))) * 1e6) / 1e6]), top, wall: "#9a938a", roofColor: "#8a8c8d", windows: top < 3.2 ? "none" : "glass" }],
    notes: `This stands under the railway. The track above it is ${round((up - 0.32) * 10) / 10} m over the streets in the laser scan AHN4, so the building must end below that. Its own height isn't known, and its color and windows are a guess. Made by site/scripts/art/utrecht-rails.mjs.` }, null, 1)}\n`);
}
rails.tracks = out;
for (const r of rails.routes) r.line = packed(thin(cut(open(r.line)).map((p) => lift(p, 4))));
rails.platforms = rails.platforms.map((flat) => packed(open(flat).map((p) => lift(p, 14))));
{ let x = 0, y = 0, z = 0, last = [0, 0, 0]; const m = rails.masts; for (let i = 0; i + 3 < m.length; i += 4) { const p = lift({ x: (x += m[i]) / 10, y: (y += m[i + 1]) / 10, z: (z += m[i + 2]) / 10 }, 8), v = [p.x, p.y, p.z].map((q) => round(q * 10)); v.forEach((q, k) => { m[i + k] = q - last[k]; }); last = v; } }
rails.made = "npm run trains, then site/scripts/art/utrecht-rails.mjs";
writeFileSync(`${FOLDER}rails.json`, `${JSON.stringify(rails)}\n`);
console.log(`Utrecht: ${out.length} tracks, ${nodes.filter((n) => n.up > n.was + 1).length} of ${nodes.length} points lifted more than 1 m.`);
