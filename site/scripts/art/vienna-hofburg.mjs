// Reads the Hofburg's outline, roofs and roof colors into vienna-hofburg.json, which vienna.mjs draws. Run with: node site/scripts/art/vienna-hofburg.mjs [a saved copy of the relation]
// The outline is from OpenStreetMap (ODbL), the heights are from Austria's laser scan of 2023 (BEV, CC BY 4.0), and the colors are read from the city's photo of 2025 (data.wien.gv.at, CC BY 4.0).
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { heights, viennaPhoto } from "../../../packages/opencities/src/builder/austria.mjs";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";

export const CENTER = [48.206333, 16.365798], TURN = 37.42, STEP = 2.5;
const { floor, ceil, hypot, max, min, round, cos, sin, PI } = Math, [lat0, lon0] = CENTER, kx = METERS * cos((lat0 * PI) / 180), T = (TURN * PI) / 180, HALF = 380;
const uv = (lat, lon) => { const x = (lon - lon0) * kx, y = (lat - lat0) * METERS; return [x * cos(T) + y * sin(T), y * cos(T) - x * sin(T)]; }, en = (u, v) => [u * cos(T) - v * sin(T), u * sin(T) + v * cos(T)];
const { elements } = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], "utf8")) : await (await fetch("https://api.openstreetmap.org/api/0.6/relation/3898175/full.json")).json(), nodes = new Map(), ways = new Map();
for (const e of elements) { if (e.type === "node") nodes.set(e.id, uv(e.lat, e.lon)); if (e.type === "way") ways.set(e.id, e.nodes); }
/** Joins ways end to end into closed rings. */
function ringsOf(role) {
  const left = elements.find((e) => e.type === "relation").members.filter((m) => m.role === role && m.type === "way").map((m) => [...ways.get(m.ref)]), out = [];
  while (left.length) { const ring = left.pop(); while (ring[0] !== ring.at(-1)) { const i = left.findIndex((w) => w[0] === ring.at(-1) || w.at(-1) === ring.at(-1)); if (i < 0) throw new Error("The outline isn't closed."); const w = left.splice(i, 1)[0]; if (w[0] !== ring.at(-1)) w.reverse(); ring.push(...w.slice(1)); } out.push(ring.slice(0, -1).map((id) => nodes.get(id))); }
  return out;
}
const area = (r) => r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2, turned = (r, sign) => (area(r) * sign < 0 ? r.reverse() : r);
const rings = [...ringsOf("outer").map((r) => turned(r, 1)), ...ringsOf("inner").map((r) => turned(r, -1))];
const [top, ground] = [await heights("DSM", CENTER, HALF), await heights("DTM", CENTER, HALF)], n = HALF * 2, at = (g, u, v) => { const [x, y] = en(u, v), c = floor(x + HALF), r = floor(HALF - y); return c < 0 || r < 0 || c >= n || r >= n || g.up[r * n + c] < 0 ? undefined : g.up[r * n + c] / 10; };
const zero = at(ground, 0, 0), inside = (u, v) => { let hit = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > v !== r[j][1] > v && u < ((r[j][0] - r[i][0]) * (v - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit; };
const all = rings.flat(), u0 = floor(min(...all.map((p) => p[0])) / STEP) - 1, u1 = ceil(max(...all.map((p) => p[0])) / STEP) + 1, v0 = floor(min(...all.map((p) => p[1])) / STEP) - 1, v1 = ceil(max(...all.map((p) => p[1])) / STEP) + 1;
// Roof spots on a grid of 0.5 m, a little inside the walls, so the street never counts.
const FINE = 0.5, deep = (u, v) => inside(u, v) && [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].every(([a, b]) => inside(u + a, v + b)), spots = new Map();
for (let j = v0 * STEP; j <= v1 * STEP; j += FINE) for (let i = u0 * STEP; i <= u1 * STEP; i += FINE) if (deep(i, j)) { const h = at(top, i, j); if (h !== undefined) spots.set(round(i / FINE) + "," + round(j / FINE), h - zero); }
const middle = (l) => l.sort((a, b) => a - b)[l.length >> 1];
const photo = await sharp(await viennaPhoto([lon0 - HALF / kx, lat0 - HALF / METERS, lon0 + HALF / kx, lat0 + HALF / METERS], n * 2)).removeAlpha().raw().toBuffer();
const kind = (u, v) => { const s = [0, 0, 0]; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { const [x, y] = en(u + (a - 2) * 0.5, v + (b - 2) * 0.5), i = (floor((HALF - y) * 2) * n * 2 + floor((x + HALF) * 2)) * 3; for (let q = 0; q < 3; q++) s[q] += photo[i + q]; } const [r, g, b] = s; return r > g * 1.13 && r > b * 1.2 ? "t" : g > r * 1.1 && g > 25 * 95 ? "c" : "s"; };
const rows = [], kinds = [];
for (let j = v0; j <= v1; j++) {
  const row = [], line = [];
  for (let i = u0; i <= u1; i++) {
    let h = null;
    for (const reach of [1, 2, 3, 4]) { const near = [], q = round(reach / FINE); for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) { if (hypot(a, b) > q) continue; const s = spots.get(round((i * STEP) / FINE + a) + "," + round((j * STEP) / FINE + b)); if (s !== undefined) near.push(s); } if (near.length > 3) { h = round(middle(near) * 10) / 10; break; } }
    row.push(h); line.push(h === null ? "." : kind((i + 0.5) * STEP, (j + 0.5) * STEP));
  }
  rows.push(row); kinds.push(line);
}
// A spot of another color than most around it is a chimney, a window or a shadow.
let calm = kinds;
for (let again = 0; again < 3; again++) { const old = calm; calm = old.map((l, j) => l.map((k, i) => { if (k === ".") return k; const c = {}; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const q = old[j + b]?.[i + a]; if (q && q !== ".") c[q] = (c[q] ?? 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; })); }
calm = calm.map((l) => l.join(""));
// Every wall gets one height for its eaves: the middle of what the scan sees just inside it. Neighbors that differ little share one.
const eavesOf = (r) => {
  const list = r.map((a, i) => {
    const b = r[(i + 1) % r.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, [n0, n1] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], seen = [], more = max(0, (5 - l) / 2);
    for (let d = -more; d <= l + more; d += FINE) for (const o of [0.9, 1.4, 1.9]) { const h = spots.get(round((a[0] + ((b[0] - a[0]) * d) / l + n0 * o) / FINE) + "," + round((a[1] + ((b[1] - a[1]) * d) / l + n1 * o) / FINE)); if (h !== undefined) seen.push(h); }
    return { l, h: seen.length ? seen.sort((x, y) => x - y)[floor(seen.length * 0.55)] : null };
  });
  for (let again = 0; again < 8; again++) list.forEach((q, i) => { let sum = 0, all = 0; for (let j = -4; j <= 4; j++) { const o = list[(i + j + 4 * list.length) % list.length]; if (o.h !== null && (q.h === null || Math.abs(o.h - q.h) < 2.2)) { sum += o.h * o.l; all += o.l; } } if (all) q.h = sum / all; });
  return list.map((q) => round((q.h ?? 20) * 10) / 10);
};
const grounds = rings.map((r) => { const eaves = eavesOf(r); return r.map(([u, v], i) => { const g = at(ground, u, v); return [round(u * 10) / 10, round(v * 10) / 10, g === undefined ? 0 : round((g - zero) * 10) / 10, eaves[i]]; }); });
writeFileSync(new URL("./vienna-hofburg.json", import.meta.url), "{\n" + '"step": ' + STEP + ', "from": [' + u0 + ", " + v0 + "],\n" + '"rings": ' + JSON.stringify(grounds) + ',\n"kinds": ' + JSON.stringify(calm) + ',\n"roofs": [\n' + rows.map((r) => JSON.stringify(r).replaceAll("null", "0")).join(",\n") + "\n]\n}\n");
console.log("ground here", zero, "m, rings", rings.length, "spots", spots.size, "walls stand on", min(...grounds.flat().map((p) => p[2])), "to", max(...grounds.flat().map((p) => p[2])), "m");
