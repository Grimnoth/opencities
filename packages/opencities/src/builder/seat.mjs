// Puts the tracks that run over a place's contributed bridges level with the road beside them, and takes the posts under them away.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { project } from "./geo.mjs";

/** How far tracks lie over the road beside them, and how far under a road over them, in meters. */
export const ON_ROAD = 0.35, UNDER = 5.6;
/** How far along a bridge, and how far to one side of it, a point in half meters is, both in meters, and how long the bridge is. */
export const beside = (b, to) => {
  const [p, q] = b.ends.map(([lat, lon]) => to({ lat, lon })), long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, go = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
  return ([x, y]) => [((x - p[0]) * go[0] + (y - p[1]) * go[1]) / 2, ((x - p[0]) * go[1] - (y - p[1]) * go[0]) / 2, long / 2];
};
/** Bridges count their heights from the map's lowest ground. After `npm run measure`, everything on a map counts from the sea, so this is how high its lowest ground is then, in meters. */
export function floorOf(hills) {
  if (hills?.low !== 0) return 0;
  let up = 0, least = Infinity;
  for (const step of hills.steps) { up += step; if (up < least) least = up; }
  return Math.max(0, least / 10);
}

/** The lines in `rails.json` are in whole decimeters, each spot counted from the one before it. */
const unpacked = (list) => { let x = 0, y = 0, up = 0; return Array.from({ length: list.length / 3 }, (_, i) => ({ x: (x += list[i * 3]) / 10, y: (y += list[i * 3 + 1]) / 10, up: (up += list[i * 3 + 2]) / 10 })); };
const packed = (line) => { let last = [0, 0, 0]; return line.flatMap((q) => { const now = [q.x, q.y, q.up].map((v) => Math.round(v * 10)), step = now.map((v, i) => v - last[i]); last = now; return step; }); };
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, up: a.up + (b.up - a.up) * t });
/** Where on the line from c to d a spot is, from 0 to 1. */
const onto = (q, c, d) => { const x = d.x - c.x, y = d.y - c.y; return Math.max(0, Math.min(1, ((q.x - c.x) * x + (q.y - c.y) * y) / (x * x + y * y || 1))); };

/** How far beside a bridge its tracks can lie, how far apart the spots are where their height is worked out, how close a platform holds a track at its height, and how far beyond a bridge its tracks can move, all in meters. */
const BESIDE = 6, STEP = 30, STATION = 15, BEYOND = 1500;
/** How much of a bridge a track runs over when it is the bridge's own. */
const MOST = 0.6;
/** How many meters a moved track goes back toward its old height in each meter beyond the bridge, and more where the old one comes to meet it, the steepest it leaves a spot that can't move, and how far apart in height two spots can be and still belong to one track. */
const EASE = 0.03, STEEPEST = 0.05, SAME = 3;
/** The kinds of track in `rails.json` that are a bridge: 2 and 3, and 4 and 5 are the same two without posts. */
const RAISED = 2, HUNG = 4, raised = ([kind]) => kind >= RAISED && kind < HUNG + 2;

/** Goes along the tracks from some spots on, with what is left of a value after each piece, and keeps the best for every spot. */
function spread(nodes, start, step, better) {
  const best = new Map(start), todo = [...best.keys()];
  for (const i of todo) for (const [o, long] of nodes[i].next) { const v = step(best.get(i), long, o, i); if (v !== null && (!best.has(o) || better(v, best.get(o)))) { best.set(o, v); todo.push(o); } }
  return best;
}

/** The rails with the tracks of one bridge at its height, or the same object when they already are. They lie level with the road beside them, or `UNDER` meters lower when most of them are drawn that far under it. A bridge's own `rails` says it better: "road", "below", or a height over the water. Beyond the bridge the tracks go back to their old height bit by bit. The trains' ways and the posts of the wires move along. */
export function seatOn(rails, b, { center, reach }, scene) {
  const { to } = project(center), at = beside(b, to), wide = Math.max(b.width, b.towerWidth ?? 0) / 2 + BESIDE, spot = (q) => { const [s, m] = at([q.x * 2, q.y * 2]); return [s, Math.abs(m)]; }, long = at([0, 0])[2];
  /** Whether a piece of road or track runs along the bridge, instead of across it or past its end. */
  const over = (p, q) => { const [s, m] = spot(mix(p, q, 0.5)); return s > 0 && s < long && m < wide && Math.abs(spot(q)[0] - spot(p)[0]) > apart(p, q) * 0.9; };
  // Every track that is a bridge near this one, with a spot at each end of the bridge and every few meters.
  const near = (q) => { const [s, m] = spot(q); return s > -BEYOND && s < long + BEYOND && m < BEYOND; };
  const cut = (line) => line.flatMap((q, i) => {
    const p = line[i - 1];
    if (!i || !(near(p) || near(q))) return [q];
    const n = Math.ceil(apart(p, q) / STEP), s = spot(p)[0], spots = Array.from({ length: Math.max(0, n - 1) }, (_, k) => (k + 1) / n);
    for (const end of [0, long]) { const t = (end - s) / (spot(q)[0] - s); if (t > 0 && t < 1 && t * apart(p, q) > 0.5 && (1 - t) * apart(p, q) > 0.5) spots.push(t); }
    return [...spots.sort((c, d) => c - d).map((t) => ({ ...mix(p, q, t), added: true })), q];
  });
  const flat = rails.tracks.map((t) => unpacked(t.slice(1))), lines = flat.map((line, i) => (raised(rails.tracks[i]) && line.some(near) ? cut(line) : null));

  // 1. The tracks as one net, because a track goes on from another where they share a spot.
  const nodes = [], known = new Map(), name = (q) => `${Math.round(q.x * 5)},${Math.round(q.y * 5)}`;
  const nodeAt = (q) => { const k = name(q), list = known.get(k) ?? []; let i = list.find((n) => Math.abs(nodes[n].up - q.up) < SAME); if (i === undefined) { i = nodes.length; nodes.push({ x: q.x, y: q.y, up: q.up, next: [], held: false, fixed: false }); known.set(k, [...list, i]); } return i; };
  const ways = lines.map((line) => line && line.map(nodeAt));
  ways.forEach((way, i) => way?.slice(1).forEach((n, k) => { const o = way[k], d = apart(nodes[n], nodes[o]); nodes[n].next.push([o, d]); nodes[o].next.push([n, d]); }));
  // Only tracks that run over most of the bridge are its own. Another can pass beside it for a few meters.
  const along = lines.map((line) => line?.slice(1).map((q, k) => over(line[k], q))), beam = nodes.map(() => []), done = new Set();
  along.forEach((list, i) => list?.forEach((on, k) => { if (on) { const [n, o] = [ways[i][k], ways[i][k + 1]]; beam[n].push(o); beam[o].push(n); } }));
  nodes.forEach((_, i) => {
    if (!beam[i].length || done.has(i)) return;
    const run = [i]; done.add(i);
    for (const n of run) for (const o of beam[n]) if (!done.has(o)) { done.add(o); run.push(o); }
    const far = run.map((n) => Math.max(0, Math.min(long, spot(nodes[n])[0])));
    if (far.reduce((x, y) => Math.max(x, y)) - far.reduce((x, y) => Math.min(x, y)) > long * MOST) for (const n of run) nodes[n].held = true;
  });
  const own = (i, k) => along[i]?.[k] && nodes[ways[i][k]].held && nodes[ways[i][k + 1]].held;
  if (!nodes.some((n) => n.held)) return rails;

  // 2. How high the tracks on it should be.
  const roads = (scene.decks ?? []).flatMap((d) => (d[0] < 6 ? [] : Array.from({ length: (d.length - 1) / 3 - 1 }, (_, i) => [i, i + 1].map((k) => ({ x: d[1 + k * 3] / 2, y: d[2 + k * 3] / 2, up: d[3 + k * 3] / 2 }))))).filter(([p, q]) => over(p, q) || (near(mix(p, q, 0.5)) && [0.25, 0.75].some((t) => over(p, mix(p, q, t)) || over(mix(p, q, t), q))));
  const roadAt = (q) => { let far = Infinity, up = null; for (const [c, d] of roads) { const p = mix(c, d, onto(q, c, d)), m = apart(p, q); if (m < far) { far = m; up = p.up; } } return up; };
  let under = 0, all = 0;
  if (b.rails === undefined) lines.forEach((line, w) => line?.slice(1).forEach((q, i) => { if (!own(w, i)) return; const m = mix(line[i], q, 0.5), road = roadAt(m), d = apart(line[i], q); all += d; if (road !== null && Math.abs(road - UNDER - m.up) < 0.5) under += d; }));
  const lower = b.rails === "below" || under > all / 2, wanted = (q) => { if (typeof b.rails === "number") return b.rails + floorOf(scene.hills); const road = roadAt(q); return road === null ? q.up : road + (lower ? -UNDER : ON_ROAD); };

  // 3. How far each spot moves. Tracks on the ground, the mouths of tunnels and platforms stay where they are. The edge of the map can move.
  flat.forEach((line, i) => { if (!raised(rails.tracks[i])) for (const q of line) for (const n of known.get(name(q)) ?? []) if (Math.abs(nodes[n].up - q.up) < SAME) nodes[n].fixed = true; });
  const stands = (rails.platforms ?? []).flatMap((p) => unpacked(p).filter(near));
  for (const n of nodes) if ((n.next.length < 2 && Math.max(Math.abs(n.x), Math.abs(n.y)) < reach * 0.97) || (!n.held && stands.some((s) => apart(s, n) < STATION))) n.fixed = true;

  const fixed = spread(nodes, nodes.flatMap((n, i) => (n.fixed ? [[i, { far: 0, up: n.up }]] : [])), ({ far, up }, d) => (far + d > BEYOND ? null : { far: far + d, up }), (v, w) => v.far < w.far - 0.01);
  const by = nodes.map((n, i) => { if (!n.held) return 0; const f = fixed.get(i), room = (f?.far ?? Infinity) * STEEPEST, want = wanted(n); return (f ? Math.max(f.up - room, Math.min(f.up + room, want)) : want) - n.up; });
  const moves = spread(nodes, nodes.flatMap((n, i) => (n.held ? [[i, by[i]]] : [])), (v, d, o, n) => { const left = Math.min(Math.abs(v), Math.abs(v) + Math.sign(v) * (nodes[n].up - nodes[o].up)) - EASE * d, room = (fixed.get(o)?.far ?? Infinity) * STEEPEST; return nodes[o].held || Math.min(left, room) <= 0 ? null : Math.sign(v) * Math.min(left, room); }, (v, w) => Math.abs(v) > Math.abs(w) + 0.01);
  for (const [i, v] of moves) by[i] = v;
  const moved = ways.map((way) => way?.some((n) => Math.abs(by[n]) > 0.15)), posts = lines.map((line, i) => rails.tracks[i][0] < HUNG && line?.some((_, k) => own(i, k)));
  if (!moved.some(Boolean) && !posts.some(Boolean)) return rails;

  // 4. The tracks, without posts where the bridge carries them.
  const parts = rails.tracks.map((t, i) => {
    if (!moved[i] && !posts[i]) return [t];
    const line = lines[i].map((q, k) => ({ ...q, up: q.up + by[ways[i][k]] })), out = [];
    line.slice(1).forEach((q, k) => { const kind = t[0] < HUNG && own(i, k) ? t[0] + 2 : t[0]; if (out.at(-1)?.kind === kind) out.at(-1).line.push(q); else out.push({ kind, line: [line[k], q] }); });
    // A spot that was added and lies on a straight line isn't needed.
    const needed = (l) => l.reduce((kept, q, k) => { const p = kept.at(-1), next = l[k + 1]; if (p && next && q.added) { const m = mix(p, next, apart(p, q) / (apart(p, next) || 1)); if (apart(m, q) < 0.05 && Math.abs(m.up - q.up) < 0.03) return kept; } kept.push(q); return kept; }, []);
    return out.map((o) => [o.kind, ...packed(needed(o.line))]);
  });
  // Some lists say something about each track, in the same order.
  const tracks = parts.flat(), of = rails.of && parts.flatMap((list, i) => list.map(() => rails.of[i]));

  // 5. What follows the tracks. A way can leave out a spot that its track has, so it takes every spot where the slope of the moved track changes.
  const pieces = ways.flatMap((way, i) => (moved[i] ? way.slice(1).flatMap((n, k) => (by[n] || by[way[k]] ? [[way[k], n].map((o) => ({ ...nodes[o], by: by[o] }))] : [])) : []));
  if (!pieces.length) return { ...rails, tracks, ...(of && { of }) };
  const box = pieces.flat().reduce(([x0, y0, x1, y1], q) => [Math.min(x0, q.x), Math.min(y0, q.y), Math.max(x1, q.x), Math.max(y1, q.y)], [Infinity, Infinity, -Infinity, -Infinity]), within = (p, q) => Math.max(p.x, q.x) > box[0] - 5 && Math.min(p.x, q.x) < box[2] + 5 && Math.max(p.y, q.y) > box[1] - 5 && Math.min(p.y, q.y) < box[3] + 5;
  const byAt = (q, off) => { let best = off, v = 0; if (within(q, q)) for (const [c, d] of pieces) { const t = onto(q, c, d), m = mix(c, d, t), far = apart(m, q); if (far < best && Math.abs(m.up - q.up) < SAME) { best = far; v = c.by + (d.by - c.by) * t; } } return v; };
  const spots = pieces.flat(), full = (line) => line.flatMap((q, i) => {
    const c = line[i - 1];
    if (!i || !within(c, q)) return [q];
    const d = apart(c, q) || 1, more = spots.flatMap((p) => { const t = onto(p, c, q), m = mix(c, q, t); return t * d > 0.5 && (1 - t) * d > 0.5 && apart(m, p) < 0.5 && Math.abs(m.up - p.up) < SAME ? [[t, m]] : []; }).sort((a, e) => a[0] - e[0]);
    let last = 0; return [...more.filter(([t]) => (t - last) * d > 0.5 && ((last = t), true)).map(([, m]) => m), q];
  });
  const masts = []; let last = [0, 0, 0], sum = [0, 0, 0];
  for (let i = 0; i < (rails.masts?.length ?? 0); i += 4) {
    sum = sum.map((v, k) => v + rails.masts[i + k]);
    const now = [sum[0], sum[1], sum[2] + Math.round(byAt({ x: sum[0] / 10, y: sum[1] / 10, up: sum[2] / 10 }, SAME) * 10)];
    masts.push(...now.map((v, k) => v - last[k]), rails.masts[i + 3]); last = now;
  }
  const routes = rails.routes?.map((r) => { const line = unpacked(r.line); if (!line.some((q, i) => i && within(line[i - 1], q))) return r; const next = full(line).map((q) => ({ ...q, by: byAt(q, 2) })); return next.some((q) => q.by) ? { ...r, line: packed(next.map((q) => ({ ...q, up: q.up + q.by }))) } : r; });
  return { ...rails, tracks, ...(of && { of }), ...(rails.masts && { masts }), ...(routes && { routes }) };
}

/** Does it for a place's `rails.json`. Where a script of its own made that, only a bridge that says how its tracks lie changes it. */
export function seatRails(folder, bridges = null) {
  const file = join(folder, "rails.json"), from = join(folder, "bridges"), read = (f) => JSON.parse(readFileSync(f, "utf8"));
  if (!existsSync(file) || !existsSync(from)) return;
  const old = read(file), place = read(join(folder, "place.json")), scene = read(join(folder, "scene.json"));
  const now = (bridges ?? readdirSync(from).filter((f) => f.endsWith(".json")).sort().map((f) => read(join(from, f)))).filter((b) => b.ends && (old.made || b.rails !== undefined)).reduce((r, b) => seatOn(r, b, place, scene), old);
  if (now !== old) writeFileSync(file, `${JSON.stringify(now)}\n`);
}
