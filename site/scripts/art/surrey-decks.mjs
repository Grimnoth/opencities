// How high the tracks of SkyTrain and the roads of the Port Mann Bridge, with the highway's way up from the west, and the railway viaduct at New Westminster stand in Surrey, read along OpenStreetMap's lines in the province's laser scan (LidarBC, 2024 and 2025).
// Usage, from the main folder: node site/scripts/art/surrey-decks.mjs
// It writes builder/cities/ca-surrey-decks.json. ca-surrey.mjs lays the roads on it, and surrey-rails.mjs the tracks. The ordinary way to measure a bridge needs the ground under it, and over a river the scan has none.
import { writeFileSync } from "node:fs";
import { heights } from "../../../packages/opencities/src/builder/lidarbc.mjs";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { overpass, RECENT } from "../../../packages/opencities/src/builder/net.mjs";

const { abs, floor, hypot, max, min, round } = Math;
const center = [49.189, -122.848], half = 4800, KX = METERS * Math.cos((center[0] * Math.PI) / 180), flat = ({ lat, lon }) => [(lon - center[1]) * KX, (lat - center[0]) * METERS];
const box = "(49.147,-122.913,49.231,-122.783)", ask = (q) => overpass(`[out:json][timeout:180];(${q.map((l) => l + box + ";").join("")});out body geom;`, { maxAge: RECENT });
const [tracks, roads] = [await ask(['way["railway"="subway"]["bridge"]["service"!="crossover"]']), await ask(["way(id:5011693,821771302,190721968,194384507,191165108,270786062,270786069,338712566)"])];
const { up, n } = await heights("top", center, half, { zone: 10, moved: [0, -0.25], since: 2024 });

/** The middle one of what the laser hit in a strip 5 m long and 1 m wide, in meters above the sea. */
function seen(x, y, [dx, dy], off) {
  const out = [];
  for (let k = -2; k <= 2; k++) { const c = floor(x + dx * k - dy * off + half), r = floor(half - (y + dy * k + dx * off)); if (c >= 0 && r >= 0 && c < n && r < n && up[r * n + c] > -9000) out.push(up[r * n + c] / 10); }
  return out.length > 2 ? out.sort((a, b) => a - b)[out.length >> 1] : null;
}
/** A line's points every 10 m, each with its height. A station's roof, a tree or a gap beside the track is steeper than any track, so the heights are those of the one gentle line that most of the scan agrees with. */
function measured(line) {
  const STEP = 10, FINE = 0.2, MOST = 3, spots = [];
  let gone = 0, next = 0;
  for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], long = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]; for (; next < gone + long; next += STEP) { const x = a[0] + d[0] * (next - gone), y = a[1] + d[1] * (next - gone); spots.push([x, y, [-3, -2, -1, 0, 1, 2, 3].map((o) => seen(x, y, d, o)).filter((v) => v !== null)]); } gone += long; }
  const levels = 700, rows = [], from = [];
  for (const [, , all] of spots) {
    const middle = [...all].sort((a, b) => a - b)[all.length >> 1], high = max(...all), row = new Float64Array(levels), back = new Int16Array(levels), was = rows.at(-1);
    for (let k = 0; k < levels; k++) {
      let best = was ? Infinity : 0;
      if (was) for (let j = max(0, k - MOST); j <= min(levels - 1, k + MOST); j++) if (was[j] + abs(j - k) * 0.08 < best) { best = was[j] + abs(j - k) * 0.08; back[k] = j; }
      row[k] = best + (all.length ? min(1, abs(k * FINE - middle) / 0.8, 0.1 + abs(k * FINE - high) / 0.8) : 0);
    }
    rows.push(row); from.push(back);
  }
  const out = []; let k = rows.at(-1).indexOf(min(...rows.at(-1)));
  for (let i = spots.length - 1; i >= 0; i--) { out[i] = k * FINE; k = from[i][k]; }
  return spots.map(([x, y], i) => { const near = out.slice(max(0, i - 2), i + 3); return [center[0] + y / METERS, center[1] + x / KX, near.reduce((a, b) => a + b, 0) / near.length]; });
}
/** Joins ways that go straight on from each other, so a line isn't measured in short pieces. */
function joined(ways) {
  const left = ways.map((w) => w.geometry.map(flat)), out = [], same = (a, b) => hypot(a[0] - b[0], a[1] - b[1]) < 0.1, turn = ([a, b], [c, d]) => ((b[0] - a[0]) * (d[0] - c[0]) + (b[1] - a[1]) * (d[1] - c[1])) / (hypot(b[0] - a[0], b[1] - a[1]) * hypot(d[0] - c[0], d[1] - c[1]));
  while (left.length) {
    let line = left.shift();
    for (const _ of [0, 1]) {
      for (let more = true; more; ) { more = false; for (let i = 0; i < left.length; i++) { const q = same(left[i][0], line.at(-1)) ? left[i] : same(left[i].at(-1), line.at(-1)) ? [...left[i]].reverse() : null; if (q && turn(line.slice(-2), q.slice(0, 2)) > 0.97) { line = [...line, ...q.slice(1)]; left.splice(i, 1); more = true; break; } } }
      line = [...line].reverse();
    }
    out.push(line);
  }
  return out;
}
const inside = ([x, y]) => max(abs(x), abs(y)) < half - 20, plain = (list) => list.map(([lat, lon, h]) => [round(lat * 1e6) / 1e6, round(lon * 1e6) / 1e6, round(h * 10) / 10]);
/** The heights in between that a straight line would give anyway are left out. */
const fewer = (list) => { const out = [0]; for (let i = 2; i < list.length; i++) { const a = out.at(-1); let off = 0; for (let k = a + 1; k < i; k++) { const t = (k - a) / (i - a); off = max(off, abs(list[a][2] + (list[i][2] - list[a][2]) * t - list[k][2]), hypot((list[a][0] + (list[i][0] - list[a][0]) * t - list[k][0]) * METERS, (list[a][1] + (list[i][1] - list[a][1]) * t - list[k][1]) * KX) / 3); } if (off > 0.1) out.push(i - 1); } return [...out, list.length - 1].map((i) => list[i]); };
/** The highway's way up from the west goes straight on over the bridge, so both are measured as one line, and meet at one height. */
const UP = [194384507, 190721968], whole = (w) => (UP.includes(w.id) ? UP.map((id) => roads.find((r) => r.id === id).geometry).sort((a, b) => a[0].lon - b[0].lon) : [w.geometry]).flatMap((g) => g.map(flat));
const lines = joined(tracks).map((l) => l.filter(inside)).filter((l) => l.length > 1).map((l) => plain(fewer(measured(l))));
const data = { source: "LidarBC, 2024 and 2025", unit: "[latitude, longitude, meters above the sea]", tracks: lines, roads: Object.fromEntries(roads.map((w) => [w.id, plain(fewer(measured(whole(w).filter(inside))))])) };
writeFileSync("packages/opencities/src/builder/cities/ca-surrey-decks.json", `${JSON.stringify(data)}\n`);
console.log(`${lines.length} tracks and ${roads.length} roads, ${[...lines, ...Object.values(data.roads)].flat().length} heights.`);
