// The railways of Toulouse: every open track, the platforms of the stations, and trains that follow the tracks.
// Made from warsaw-rails.mjs. The tracks and platforms are OpenStreetMap's, and they lie on the map's own ground, which is IGN's. Platform canopies are read off IGN's aerial photo and laser scan.
// Run with: node site/scripts/art/toulouse-rails.mjs. It writes places/fr/toulouse/rails.json. Set OSM to a file with the answer to QUERY to use it again.
import { readFileSync, writeFileSync } from "node:fs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const { max, min, abs, round, hypot, floor, ceil, sqrt } = Math;
const FOLDER = new URL("../../../places/fr/toulouse/", import.meta.url).pathname, sceneFile = `${FOLDER}scene.json`, scene = JSON.parse(readFileSync(sceneFile, "utf8")), H = scene.hills;
const CENTER = JSON.parse(readFileSync(new URL("../../../places/fr/toulouse/place.json", import.meta.url), "utf8")).center, KY = 111320, KX = KY * Math.cos((CENTER[0] * Math.PI) / 180), REACH = scene.reach - 10, STEP = 12;
const flat = ({ lat, lon }) => [(lon - CENTER[1]) * KX, (lat - CENTER[0]) * KY];
const segment = ([x, y], [a, b], [c, d]) => { const t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return [hypot(x - a - (c - a) * t, y - b - (d - b) * t), t]; };

// 1. The map's own data.
const [lat0, lon0, lat1, lon1] = [-1, 1].flatMap((k) => [CENTER[0] + (k * 2450) / KY, CENTER[1] + (k * 2450) / KX]);
const QUERY = `[out:json][timeout:120][bbox:${[lat0, lon0, lat1, lon1].map((v) => v.toFixed(4))}];(way[railway=rail];way[railway=platform];relation[railway=platform];way[public_transport=platform];)->.p;(way[railway=rail];.p;way(around.p:4)[building=roof];);out body geom;`;
const data = JSON.parse((process.env.OSM ? readFileSync(process.env.OSM) : await getBytes("https://overpass-api.de/api/interpreter", { body: `data=${encodeURIComponent(QUERY)}` })).toString("utf8")).elements;
const rails = data.filter((e) => e.type === "way" && e.tags?.railway === "rail" && e.tags.usage !== "tourism");

// 2. The map's ground.
const ground = groundOf(H), under = (x, y) => ground(x, -y);

// 3. The tracks as a net of points 12 m apart. Tracks meet at the points they share on the map.
const STATIONS = JSON.parse(readFileSync(new URL("./toulouse-rails.json", import.meta.url), "utf8")), PERIOD = STATIONS.period;
const nodes = [], byId = new Map(), links = [], OPEN = 0, BRIDGE = 1, TUNNEL = 2;
const nodeAt = (p, id) => { if (id !== undefined && byId.has(id)) return byId.get(id); const n = nodes.push({ x: p[0], y: p[1], links: [] }) - 1; if (id !== undefined) byId.set(id, n); return n; };
for (const w of rails) {
  const t = w.tags, line = w.geometry.map(flat), how = (t.tunnel && t.tunnel !== "building_passage") || STATIONS.buried.includes(w.id) ? TUNNEL : t.bridge ? BRIDGE : OPEN, big = t.usage === "main" || t.usage === "branch";
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]];
    if (max(abs(a[0]), abs(a[1])) > REACH && max(abs(b[0]), abs(b[1])) > REACH) continue;
    const n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / STEP));
    for (let k = 0, last = nodeAt(a, w.nodes[i]); k < n; k++) {
      const u = (k + 1) / n, next = k + 1 === n ? nodeAt(b, w.nodes[i + 1]) : nodeAt([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]), A = nodes[last], B = nodes[next];
      const l = { a: last, b: next, long: hypot(B.x - A.x, B.y - A.y), how, big, way: w.id, dir: t["railway:preferred_direction"], ref: t.ref, service: t.service };
      A.links.push(links.length); B.links.push(links.length); links.push(l); last = next;
    }
  }
}
// How high each point is: on the ground beside bridges, a level line across them, and deep in tunnels.
for (const n of nodes) {
  const own = n.links.map((l) => links[l].how), g = under(n.x, n.y);
  n.under = g; n.tunnel = own.every((h) => h === TUNNEL); n.bridge = own.some((h) => h === BRIDGE);
  if (n.tunnel) { n.goal = g - 8; n.weight = 0.02; } else { n.goal = g + 0.3; n.weight = n.bridge ? 0 : 1; }
  n.up = n.weight ? n.goal : g + 2;
}
const smooth = (times, stiff) => { for (let k = 0; k < times; k++) for (let i = 0; i < nodes.length; i++) { const n = nodes[k % 2 ? nodes.length - 1 - i : i]; let sum = n.goal * n.weight, all = n.weight; for (const l of n.links) { const { a, b, long } = links[l], o = nodes[a] === n ? nodes[b] : nodes[a], w = (stiff * STEP) / max(long, 1); sum += o.up * w; all += w; } n.up = sum / all; } };
smooth(500, 6);
console.log(`${rails.length} tracks, ${nodes.length} points`);

// 4. Where the ground still covers a track, the track comes up to it.
for (const n of nodes) if (!n.tunnel) { n.low = n.bridge ? -99 : max(n.under, ...[[2, 0], [-2, 0], [0, 2], [0, -2]].map(([i, j]) => under(n.x + i, n.y + j))) + 0.32; n.goal = max(n.up, n.low); n.weight = n.weight > 40 ? 50 : 1; } else { n.goal = n.up; n.weight = 1; }
smooth(12, 1.5);
for (const n of nodes) if (!n.tunnel) n.up = max(n.up, n.low);

// 5. The tracks in long pieces, with only the points that matter.
const thin = (line, off) => { if (line.length < 3) return line; const [a, b] = [line[0], line.at(-1)], long = hypot(b.x - a.x, b.y - a.y); let most = 0, which = 0; for (let i = 1; i + 1 < line.length; i++) { const p = line[i], [d, t] = long < 0.01 ? [hypot(p.x - a.x, p.y - a.y), 0] : segment([p.x, p.y], [a.x, a.y], [b.x, b.y]), e = max(d, abs(p.up - a.up - (b.up - a.up) * t) * 0.7); if (e > most) { most = e; which = i; } } return most <= off ? [a, b] : [...thin(line.slice(0, which + 1), off).slice(0, -1), ...thin(line.slice(which), off)]; };
const kindOf = (l) => (l.how === BRIDGE ? 2 : l.big ? 0 : 1), used = new Set(), tracks = [];
const packed = (line) => { let last = [0, 0, 0]; return line.flatMap((p) => { const v = [round(p.x * 10), round(p.y * 10), round(p.up * 10)], d = v.map((q, i) => q - last[i]); last = v; return d; }); };
for (let i = 0; i < links.length; i++) {
  if (used.has(i) || links[i].how === TUNNEL) continue;
  used.add(i);
  const kind = kindOf(links[i]), grow = (from, to) => { const out = [from, to]; for (;;) { const n = nodes[out.at(-1)], p = nodes[out.at(-2)]; let best = -1, straight = 0.97, next; for (const l of n.links) { if (used.has(l) || links[l].how === TUNNEL || kindOf(links[l]) !== kind) continue; const o = links[l].a === out.at(-1) ? links[l].b : links[l].a, q = nodes[o], k = ((n.x - p.x) * (q.x - n.x) + (n.y - p.y) * (q.y - n.y)) / (hypot(n.x - p.x, n.y - p.y) * hypot(q.x - n.x, q.y - n.y) || 1); if (k > straight) { straight = k; best = l; next = o; } } if (best < 0) return out; used.add(best); out.push(next); } };
  const ahead = grow(links[i].a, links[i].b), back = grow(links[i].b, links[i].a), line = [...back.slice(2).reverse(), ...ahead].map((n) => nodes[n]);
  tracks.push([kind, ...packed(thin(line, 0.12))]);
}

// 6. Platforms beside open tracks.
const near = new Map(); links.forEach((l) => { if (l.how === TUNNEL) return; const A = nodes[l.a], k = `${floor(A.x / 40)},${floor(A.y / 40)}`; if (!near.has(k)) near.set(k, []); near.get(k).push(l); });
const nearest = (x, y) => { let best = [Infinity, 0]; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const l of near.get(`${floor(x / 40) + i},${floor(y / 40) + j}`) ?? []) { const A = nodes[l.a], B = nodes[l.b], [d, t] = segment([x, y], [A.x, A.y], [B.x, B.y]); if (d < best[0]) best = [d, A.up + (B.up - A.up) * t]; } return best; };
const inside = (p, [x, y]) => { let is = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) is = !is; return is; };
/** The closed outlines of an element. Its outline may come in several pieces that share end points. */
function outlines(e) {
  const same = (a, b) => abs(a.lat - b.lat) + abs(a.lon - b.lon) < 1e-7, parts = e.type === "way" ? [[...e.geometry]] : (e.members ?? []).filter((m) => m.role !== "inner" && m.geometry).map((m) => [...m.geometry]), done = [];
  while (parts.length) {
    let ring = parts.pop();
    for (let more = true; more && !same(ring[0], ring.at(-1)); ) { more = false; for (let i = 0; i < parts.length; i++) { const p = same(parts[i][0], ring.at(-1)) ? parts[i] : same(parts[i].at(-1), ring.at(-1)) ? parts[i].reverse() : null; if (p) { ring = ring.concat(p.slice(1)); parts.splice(i, 1); more = true; break; } } }
    if (ring.length > 3 && same(ring[0], ring.at(-1))) done.push(ring.slice(0, -1).map(flat));
  }
  return done.filter((p) => p.every(([x, y]) => max(abs(x), abs(y)) <= REACH));
}
const platforms = [], shapes = [];
for (const e of data) {
  const t = e.tags ?? {}; if (t.railway !== "platform" && t.public_transport !== "platform" || Number(t.layer) < 0 || parseFloat(t.level) < 0 || t.location === "underground" || t.bus === "yes" || t.tram === "yes" || t.subway === "yes") continue;
  for (const p of outlines(e)) {
    const by = p.map(([x, y]) => nearest(x, y)), close = by.filter(([d]) => d < 4); if (close.length < 2 || close.length < p.length * 0.3) continue;
    // Corners away from a track take the height of the closest corner beside one.
    const ups = p.map(([x, y], i) => (by[i][0] < 6 ? by[i][1] : p.map(([a, b], j) => [by[j][0] < 6 ? hypot(a - x, b - y) : Infinity, by[j][1]]).sort((q, r) => q[0] - r[0])[0][1]));
    platforms.push(packed(p.map(([x, y], i) => ({ x, y, up: ups[i] + 0.76 })))); shapes.push(p);
  }
}
// Canopies over the platforms: a strip along each line, with its width.
const roofs = STATIONS.canopies.map(({ line, wide }) => { const p = line.map(([lat, lon]) => flat({ lat, lon })), side = p.map((q, i) => { const a = p[max(0, i - 1)], b = p[min(p.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), at = (i, k) => { const x = p[i][0] + (side[i][0] * wide * k) / 2, y = p[i][1] + (side[i][1] * wide * k) / 2; return { x, y, up: nearest(...p[i])[1] + 4.6 }; }; return packed([...p.map((_, i) => at(i, -1)), ...p.map((_, i) => at(p.length - 1 - i, 1))]); });
// Posts for the wires, 60 m apart on the main tracks, on a side where no other track is close.
const masts = [], held = new Set();
for (const track of tracks.filter(([kind]) => kind !== 1)) {
  const line = []; for (let i = 1, at = [0, 0, 0]; i < track.length; i += 3) { at = at.map((v, j) => v + track[i + j]); line.push(at.map((v) => v / 10)); }
  let next = 20, gone = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], long = hypot(b[0] - a[0], b[1] - a[1]);
    for (; next < gone + long; next += 50) {
      const t = (next - gone) / long, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, dx = (b[0] - a[0]) / long, dy = (b[1] - a[1]) / long;
      const free = (k) => { const p = [x + dy * k * 3, y - dx * k * 3], key = p.map((v) => floor(v / 5)).join(); if (held.has(key) || shapes.some((r) => abs(r[0][0] - p[0]) < 500 && abs(r[0][1] - p[1]) < 500 && inside(r, p))) return false; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const l of near.get(`${floor(p[0] / 40) + i},${floor(p[1] / 40) + j}`) ?? []) if (segment(p, [nodes[l.a].x, nodes[l.a].y], [nodes[l.b].x, nodes[l.b].y])[0] < 2.4) return false; held.add(key); return true; };
      const side = [1, -1].find(free); if (side) masts.push([round(x * 10), round(y * 10), round((a[2] + (b[2] - a[2]) * t) * 10), round((Math.atan2(dy * side, dx * side) * 180) / Math.PI)]);
    }
    gone += long;
  }
}
// 7. The trains' ways through the net. Each keeps to its side, by the direction the map gives for a track.
const wayLinks = new Map(); links.forEach((l, i) => { if (!wayLinks.has(l.way)) wayLinks.set(l.way, []); wayLinks.get(l.way).push(i); });
/** The main tracks at a station. */
const beside = (name) => { const [x, y, far = 150] = STATIONS.stations[name]; return new Set(links.flatMap((l, i) => (l.big && hypot(nodes[l.a].x - x, nodes[l.a].y - y) < far ? [i] : []))); };
/** The way from the map's edge on one track to the end of another, through others in between. Trains can't turn sharply. */
function path(from, to, stations) {
  const beyond = (n) => n.links.length === 1 || max(abs(n.x), abs(n.y)) > REACH, last = new Set(wayLinks.get(to)), best = new Set(), queue = [];
  const cost = (l, forward) => l.long * (l.big ? 1 : 5) * (l.dir && l.dir !== "both" && (l.dir === "forward") !== forward ? 12 : 1);
  const push = (s) => { let i = queue.push(s) - 1; while (i) { const p = (i - 1) >> 1; if (queue[p].cost <= s.cost) break; queue[i] = queue[p]; i = p; } queue[i] = s; };
  const pop = () => { const top = queue[0], s = queue.pop(); if (queue.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= queue.length) break; if (c + 1 < queue.length && queue[c + 1].cost < queue[c].cost) c++; if (queue[c].cost >= s.cost) break; queue[i] = queue[c]; i = c; } queue[i] = s; } return top; };
  for (const i of wayLinks.get(from)) for (const forward of [true, false]) if (beyond(nodes[forward ? links[i].a : links[i].b])) push({ i, forward, stage: 0, cost: 0, before: null });
  while (queue.length) {
    const s = pop(), { i, forward } = s, stage = stations[s.stage]?.has(i) ? s.stage + 1 : s.stage, key = (i * 2 + (forward ? 1 : 0)) * 32 + stage, l = links[i], n = forward ? l.b : l.a, here = nodes[n], was = nodes[forward ? l.a : l.b];
    if (best.has(key)) continue; best.add(key);
    if (stage === stations.length && last.has(i) && beyond(here)) {
      const out = []; for (let q = s; q; q = q.before) out.push(q); out.reverse();
      return { list: [out[0].forward ? links[out[0].i].a : links[out[0].i].b, ...out.map((q) => (q.forward ? links[q.i].b : links[q.i].a))], links: out.map((q) => q.i) };
    }
    for (const o of here.links) {
      if (o === i) continue;
      const next = links[o], on = next.a === n, q = nodes[on ? next.b : next.a], straight = ((here.x - was.x) * (q.x - here.x) + (here.y - was.y) * (q.y - here.y)) / (hypot(here.x - was.x, here.y - was.y) * hypot(q.x - here.x, q.y - here.y) || 1);
      if (straight > 0.9) push({ i: o, forward: on, stage, cost: s.cost + cost(next, on) + (next.way !== l.way && next.service === "crossover" ? 60 : 0), before: s });
    }
  }
  throw new Error(`No way from ${from} to ${to}`);
}
const routes = STATIONS.routes.map((r) => {
  const { list, links: along } = path(r.from, r.to, r.stops.map(([name]) => beside(name))), points = list.map((n) => nodes[n]), at = [0];
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  const total = at.at(-1), stops = r.stops.map(([name, wait]) => { const [x, y] = STATIONS.stations[name]; let best = Infinity, s = 0; points.forEach((p, i) => { const d = hypot(p.x - x, p.y - y); if (d < best) { best = d; s = at[i]; } }); if (best > 260) throw new Error(`${r.name} passes ${name} at ${round(best)} m`); return [s, wait, name]; });
  const hid = []; along.forEach((l, i) => { if (links[l].how !== TUNNEL) return; if (hid.length && at[i] - hid.at(-1)[1] < 1) hid.at(-1)[1] = at[i + 1]; else hid.push([at[i], at[i + 1]]); });
  if (stops.some(([s], i) => i && s <= stops[i - 1][0])) throw new Error(`${r.name}: stops out of order`);
  console.log(`${r.name}: ${round(total)} m, ${along.filter((l) => !links[l].big).length} pieces off the main tracks, hidden ${hid.map((h) => h.map(round).join("-"))}, stops ${stops.map(([s, , n]) => `${n} ${round(s)}`).join(", ")}`);
  return { ...r, list, points, at, total, stops, hid, long: total };
});

// 8. A timetable that repeats, in which no two trains meet on one track.
const { timeline } = await import("../../../packages/opencities/src/engine/timetable.ts");
const TICK = 2, GAP = 0.6, taken = new Set(), trips = [];
const lengthOf = (train) => STATIONS.trains[train].cars.reduce((s, c) => s + STATIONS.cars[c.replace(/^-/, "")].long + GAP, 0);
let left = 0;
for (const r of routes) for (const [train, wish] of r.trains) {
  const time = timeline(r, lengthOf(train), STATIONS.trains[train].speed), long = lengthOf(train), marks = [], slots = PERIOD / TICK;
  for (let t = 0; t < time.total; t += TICK) { const head = time.at(t); r.at.forEach((s, i) => { if (s < head + 60 && s > head - long - 25) marks.push([t / TICK, r.list[i]]); }); }
  let found = -1;
  const start = wish === "after" ? round(left / TICK) % slots : round(wish / TICK);
  for (let k = 0; k < (wish === "after" ? 1 : slots) && found < 0; k++) { const phase = (start + k) % slots; if (!marks.some(([t, n]) => taken.has(((t + phase) % slots) * 1e6 + n))) found = phase; }
  if (wish === "after") found = start;
  if (found < 0) { console.log(`No room for ${train} on ${r.name}`); continue; }
  for (const [t, n] of marks) taken.add(((t + found) % slots) * 1e6 + n);
  left = found * TICK + time.total;
  trips.push([routes.indexOf(r), train, wish === "after" ? left - time.total : found * TICK]);
  console.log(`${r.name}: ${train} at ${found * TICK} s, ${round(time.total)} s on the way`);
}
const out = {
  period: PERIOD, cars: STATIONS.cars, trains: STATIONS.trains, tracks, platforms, roofs, masts: masts.sort((a, b) => a[0] - b[0]).flatMap((m, i, all) => [...m.slice(0, 3).map((v, j) => v - (all[i - 1]?.[j] ?? 0)), m[3]]),
  routes: routes.map((r) => ({ name: r.name, speed: r.speed, starts: r.starts, ends: r.ends, long: round(r.total * 10) / 10, line: packed(thin(r.points, 0.06)), stops: r.stops.map(([s, w]) => [round(s), w]), hidden: r.hid.map((h) => h.map(round)) })),
  trips,
};
writeFileSync(`${FOLDER}rails.json`, `${JSON.stringify(out)}\n`);
console.log(`${tracks.length} tracks with ${tracks.reduce((s, t) => s + (t.length - 1) / 3, 0)} points, ${platforms.length} platforms, ${roofs.length} roofs, ${masts.length} masts, ${trips.length} trains, ${round(JSON.stringify(out).length / 1000)} kB`);
