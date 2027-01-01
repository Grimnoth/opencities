// Puts the drawings of osaka-umeda.mjs on the real outlines of the map, which are in osaka-umeda.json (© OpenStreetMap contributors, ODbL).
import { readFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
import { shape } from "./tools.mjs"; import { block } from "./osaka-umeda-parts.mjs";
import { oneDojima } from "./osaka-umeda-dojima.mjs"; import { owners, towerA, towerB, towerC } from "./osaka-umeda-grandfront.mjs"; import { sky } from "./osaka-umeda-sky.mjs"; import { northGate, roof, southGate } from "./osaka-umeda-station.mjs"; import { groundAt, hall, slabOver, street } from "./osaka-umeda-hall.mjs"; import { PLACE } from "./osaka-ground.mjs";
const MAIN = { "umeda-sky-building": sky, "north-gate-building": northGate, "south-gate-building": southGate, "grand-front-tower-a": towerA, "grand-front-tower-b": towerB, "grand-front-tower-c": towerC, "grand-front-owners-tower": owners, "one-dojima": oneDojima };
export const REAL = JSON.parse(readFileSync(new URL("./osaka-umeda.json", import.meta.url))).buildings;
/** Straight lines between [drawn, real] pairs, going on at the same slope past both ends. */
export const bend1 = (k) => (v) => { let i = 1; while (i < k.length - 1 && v > k[i][0]) i++; const [a, b] = [k[i - 1], k[i]]; return b[1] + ((v - b[0]) * (b[1] - a[1])) / (b[0] - a[0]); };
const shift = (x, z) => (a, b) => [a + x, b + z];
/** Moves every corner on the ground plan. Heights stay as they are. */
const plan = (x, z) => { const X = bend1(x), Z = bend1(z); return (a, b) => [X(a), Z(b)]; };
const ngX = bend1([[-100, -144], [-56, -103.4], [-14, -30], [37, 24.8], [100, 111.5]]), ngWest = bend1([[-22.5, -35.4], [-4, -1], [21.5, 29.4]]), ngEast = bend1([[-22.5, -7.5], [-4, 1], [21.5, 26.6]]);
/** Tower A's shops: the east wall isn't square to the rest, so it leans out toward the south. */
const southX = bend1([[-43, -48.3], [-21, -31.4], [38, 31.1], [43, 41]]), southZ = bend1([[-58, -59], [-54, -55.3], [14, 8.2], [59.6, 59]]), eastWall = bend1([[-59, 33], [59, 48.5]]);
/** How far a spot is outside a ring, in meters. 0 inside. */
const outside = (x, z, r) => { let inn = false, d = 1e9; r.forEach(([ax, az], i) => { const [bx, bz] = r[(i + 1) % r.length]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inn = !inn; const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1))); d = Math.min(d, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az))); }); return inn ? 0 : d; };
/** The map has its own street trees, so those that stand outside the walls are left out. */
function tidy(s, own) { for (const [m, p] of s.sets) { const keep = []; for (let i = 0; i < p.length; i += 9) { const x = (p[i] + p[i + 3] + p[i + 6]) / 3, z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3, top = Math.max(p[i + 1], p[i + 4], p[i + 7]); if (top < (m.startsWith("leaf") ? 14 : 3) && own.every((o) => outside(x, z, o.ring) > 2.5)) continue; for (let k = 0; k < 9; k++) keep.push(p[i + k]); } if (keep.length) s.sets.set(m, keep); else s.sets.delete(m); } }
/** Joins the most alike colors of one surface until there are at most 17. */
function fewer(s, most = 17) { const rgb = (m) => [1, 3, 5].map((k) => parseInt(m.split(" ")[1].slice(k, k + 2), 16)); while (s.sets.size > most) { let best = null; const l = [...s.sets.keys()]; for (const a of l) for (const b of l) if (a < b && a.split(" ")[0] === b.split(" ")[0]) { const d = Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])); if (!best || d < best[0]) best = [d, a, b]; } const [, a, b] = best, [to, from] = s.sets.get(a).length >= s.sets.get(b).length ? [a, b] : [b, a]; const list = s.sets.get(to); for (const v of s.sets.get(from)) list.push(v); s.sets.delete(from); } }
/** The street under Osaka Station, in its own frame. */
export const stationStreet = () => street(groundAt(REAL["osaka-station"], pathToFileURL(PLACE)));
/** turn: clockwise degrees. at: [lat, lon]. from: parts, each with the way it moves into the turned frame, in meters east and south of `at`. */
export const PLACES = {
  "osaka-station": { real: "osaka-station", from: [[() => roof({ tracks: false }), shift(-16.5, 2)]], more: (s) => slabOver(s) },
  "osaka-station-street": { real: "osaka-station", from: [], more: (s) => hall(s, stationStreet()) },
  "umeda-sky-building": { real: "umeda-sky", from: [["umeda-sky-building", plan([[-54, -54.4], [-27, -27.2], [27, 27.2], [54, 54.4]], [[-27, -27.7], [27, 27.7]])]] },
  "north-gate-building": { real: "north-gate", from: [["north-gate-building", (x, z) => [ngX(x), x < 37 ? ngWest(z) : ngEast(z)]]], more(s, r) { block(s, "concrete #b7b3aa", r[2].ring, 0, r[2].height); } }, // the other low shape is the station's own passage, in osaka-umeda-hall.mjs
  "south-gate-building": { real: "south-gate", from: [["south-gate-building", plan([[-50, -61.8], [50, 61.6]], [[-26, -30], [18, 4.6], [41, 31.5]])]] },
  "grand-front-osaka-north": { real: "grand-front-north", from: [
    ["grand-front-tower-b", plan([[-41, -40.7], [-12.2, -20], [38.2, 35.5], [41, 40.8]], [[-48, -1.5], [-21.2, 31.4], [41.2, 86.8], [48, 96]])],
    ["grand-front-tower-c", plan([[-41.4, -40.7], [-2.4, -7.8], [38.4, 33.6], [41.4, 35.1]], [[-40, -96], [-35.4, -87.3], [15.4, -34.5], [40, -1.5]])]] },
  "grand-front-osaka-south": { real: "grand-front-south", from: [["grand-front-tower-a", (a, b) => { const x = southX(a), z = southZ(b); return [x > 31.1 ? 31.1 + ((x - 31.1) * (eastWall(z) - 31.1)) / 9.9 : x, z]; }]] },
  "grand-front-owners-tower": { real: "owners-tower", from: [["grand-front-owners-tower", shift(-3, 13.3)]], more(s, r) { block(s, "stone #b9ad9c", r.find((p) => p.height < 20).ring, 0, 5.4); } },
  "one-dojima": { real: "one-dojima", from: [["one-dojima", shift(0, 0)]] },
};
/** Published heights that differ a little from the drawings, in meters. */
const TALL = { "grand-front-tower-b": 175.2 / 175.3, "grand-front-owners-tower": 174.4 / 174.2 };
export function placed(name) {
  const p = PLACES[name], r = REAL[p.real], s = shape();
  for (const [part, move] of p.from) { const k = TALL[part] ?? 1; for (const [m, q] of (typeof part === "string" ? MAIN[part]() : part()).sets) { if (!s.sets.has(m)) s.sets.set(m, []); const to = s.sets.get(m); for (let i = 0; i < q.length; i += 3) { const [x, z] = move(q[i], q[i + 2]); to.push(x, q[i + 1] * k, z); } } }
  const t = (r.turn * Math.PI) / 180, c = Math.cos(t), d = Math.sin(t);
  const own = r.shapes.map((o) => { let ring = o.outline.map(([e, n]) => [e * c - n * d, -(e * d + n * c)]); const area = ring.reduce((a, v, i) => { const w = ring[(i + 1) % ring.length]; return a + v[0] * w[1] - w[0] * v[1]; }, 0); if (area > 0) ring = ring.reverse(); return { ...o, ring }; });
  tidy(s, own); p.more?.(s, own); fewer(s); s.own = own; return s;
}
