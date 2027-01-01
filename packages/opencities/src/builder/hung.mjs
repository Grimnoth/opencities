// The suspension and cable-stayed bridges of the map. It says that a road hangs from cables, but seldom where the towers stand and almost never how high they are.
import { shapeBridge } from "./bridges.mjs";

/** What is asked of the map: every bridge that hangs from cables, and the towers they hang from. */
export const HUNG = ['relation["type"="bridge"]["bridge:structure"~"^(suspension|cable-stayed|self-anchored_suspension)$"]', 'way["bridge:structure"~"^(suspension|cable-stayed|self-anchored_suspension)$"]', 'way["bridge:support"="pylon"]', 'node["bridge:support"="pylon"]'];
/** Shorter ones, in meters between their two ends, are mostly footbridges. */
const SHORT = 150;
/** A main cable sags by about a tenth of the span, so its towers rise about a ninth of it above the road. The towers of straight cables are taller: about a fifth of the span between two, and two fifths of the longer side from a single one. */
const RISE = { suspension: 1 / 9, stayed: 1 / 5, single: 2 / 5 };

const isHung = (t) => /^(suspension|cable-stayed|self-anchored_suspension)$/.test(t?.["bridge:structure"] ?? ""), 
  // Some tag the whole road as the tower.
  isTower = (t) => t?.["bridge:support"] === "pylon" && !isHung(t);
/** Takes these out of what the map says about the ground, unless they are something there too. */
export function takeHung(ground) {
  const hung = ground.filter((e) => isHung(e.tags) || isTower(e.tags)), other = (t) => ["natural", "landuse", "leisure", "waterway"].some((k) => t[k]);
  return { hung, ground: ground.filter((e) => !(isHung(e.tags) || isTower(e.tags)) || other(e.tags) || e.tags.man_made === "pier") };
}

/** How far a point is from a line, in meters. */
const toLine = ([x, y], line) => Math.min(...line.slice(1).map(([c, d], i) => { const [a, b] = line[i], dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a + dx * t - x, b + dy * t - y); })) / 2;
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) / 2;
const middleOf = (l) => [0, 1].map((k) => (Math.min(...l.map((q) => q[k])) + Math.max(...l.map((q) => q[k]))) / 2);
/** The two points of a line that are farthest apart, in half meters. */
const tips = (l) => l.reduce((best, a) => l.reduce((b, c) => (far(a, c) > far(...b) ? [a, c] : b), best), [l[0], l[0]]);

/** The points of a bridge. A large one is a relation, and then they are its outline. */
const shapeOf = (e) => (e.type === "relation" ? (e.members ?? []).filter((m) => m.role === "outline" || m.role === "outer").flatMap((m) => m.geometry ?? []) : e.geometry ?? []).filter(Boolean);

/** Every bridge of the map that hangs from cables, once: `[{ id, name, kind, ends, long }]`, in half meters. */
export function hungBridges(elements, p) {
  const all = elements.map((e) => ({ e, shape: isHung(e.tags) ? shapeOf(e) : [] })).filter((q) => q.shape.length > 1).map(({ e, shape }) => {
    const line = shape.map((q) => p.to(q)), ends = tips(line), t = e.tags;
    const ring = line.length > 3 && far(line[0], line.at(-1)) === 0, across = ring ? Math.abs(line.reduce((n, [x, y], i) => { const [u, v] = line[(i + 1) % line.length]; return n + x * v - u * y; }, 0)) / 8 / far(...ends) : null;
    return { id: `${e.type[0]}${e.id}`, across, name: t["bridge:name"] ?? t.name ?? "", kind: t["bridge:structure"] === "cable-stayed" ? "stayed" : "suspension", outline: t.man_made === "bridge" || e.type === "relation", line, mid: ring ? middleOf(ends) : line[Math.floor(line.length / 2)].map((v, k) => (line.length === 2 ? (line[0][k] + line[1][k]) / 2 : v)), ends, long: far(...ends) };
  }).filter((b) => b.long >= SHORT);
  // The outline of a whole bridge says more than one lane of it, and the longest lane more than the others.
  all.sort((a, b) => b.outline - a.outline || b.long - a.long);
  return all.reduce((kept, b) => (kept.some((k) => far(k.mid, b.mid) < Math.max(k.long, b.long) * 0.6) ? kept : [...kept, b]), []);
}

const towersOf = (elements, p) => elements.filter((e) => isTower(e.tags)).map((e) => ({ at: middleOf(e.type === "node" ? [p.to(e)] : (e.geometry ?? []).filter(Boolean).map((q) => p.to(q))), top: Number.parseFloat(e.tags.height) || null })).filter((t) => Number.isFinite(t.at[0]));

/** Where the towers of these bridges stand, in half meters, so that the plain blocks the map may draw for them stay out. */
export const hungTowers = (elements, p) => {
  const towers = towersOf(elements, p).map((t) => t.at);
  return hungBridges(elements, p).flatMap((b) => { const mine = towers.filter((q) => toLine(q, b.line) < 40); return mine.length < (b.kind === "stayed" ? 1 : 2) ? [] : mine; });
};

/**
 * Draws the bridges that hang from cables and whose towers the map knows, for a place where nobody has described them yet.
 * `heightAt` gives the height of the road near a point, `widthAt` how wide the roads there are together, and `ground` the ground's height, all in meters.
 * `described` holds the spots, in half meters, of the bridges that somebody did. `bare` lists the ones that stay a plain road, because the map doesn't say where their towers stand.
 */
export function hangFromMap(elements, p, center, { heightAt, widthAt, ground = () => 0 }, described = []) {
  const drawn = [], bare = [], towers = towersOf(elements, p);
  for (const b of hungBridges(elements, p)) {
    const { mid } = b;
    if (described.some((q) => far(q, mid) < b.long * 0.6)) continue;
    const road = heightAt(mid, 120), roads = widthAt(mid), width = b.across ? Math.min(roads, b.across * 1.2) : roads;
    // One that no raised road crosses isn't on this map, or carries only a railway or a path that isn't drawn.
    if (road === null || road < 3) continue;
    // Each leg of a tower may be drawn on its own.
    const mine = towers.filter((t) => toLine(t.at, b.line) < width / 2 + 20);
    // A bridge can bend past its cables, so they follow its towers and not its two ends.
    const apart = tips(mine.length ? mine.map((t) => t.at) : b.ends), [q, r] = far(...apart) > 50 ? apart : b.ends, long = far(q, r), go = [(r[0] - q[0]) / long / 2, (r[1] - q[1]) / long / 2];
    const along = ([x, y]) => ((x - q[0]) * go[0] + (y - q[1]) * go[1]) / 2, aside = ([x, y]) => ((y - q[1]) * go[0] - (x - q[0]) * go[1]) / 2;
    const rows = mine.map((t) => ({ s: along(t.at), m: aside(t.at), top: t.top })).sort((a, c) => a.s - c.s), start = Math.min(...b.line.map(along)), end = Math.max(...b.line.map(along));
    const stops = rows.reduce((l, t) => { if (l.length && t.s - l.at(-1).s < 30) l.at(-1).legs.push(t); else l.push({ s: t.s, legs: [t] }); return l; }, []).map((t) => ({ s: t.legs.reduce((n, l) => n + l.s, 0) / t.legs.length, m: t.legs.reduce((n, l) => n + l.m, 0) / t.legs.length, top: Math.max(...t.legs.map((l) => l.top ?? 0)) }));
    if (stops.length < (b.kind === "stayed" ? 1 : 2)) { const { lat, lon } = p.from(mid); bare.push([b.id, b.name, Math.round(lat * 1e5) / 1e5, Math.round(lon * 1e5) / 1e5]); continue; }
    const spans = stops.slice(1).map((t, i) => t.s - stops[i].s), widest = Math.max(0, ...spans), m = stops.reduce((n, t) => n + t.m, 0) / stops.length;
    const at = (s) => [q[0] + (go[0] * s - go[1] * m) * 2, q[1] + (go[1] * s + go[0] * m) * 2], spot = (s) => { const { lat, lon } = p.from(at(s)); return [lat, lon]; };
    // The outline often goes on past the cables, over an approach. A side span is seldom longer than half the main one, and a single tower holds about as much on both sides.
    const [t0, t1] = [stops[0], stops.at(-1)], side = widest ? widest * 0.5 : Math.min(t0.s - start, end - t0.s) * 1.5, first = Math.max(start, t0.s - side), last = Math.min(end, t1.s + side);
    const rise = b.kind === "suspension" ? widest * RISE.suspension : widest ? widest * RISE.stayed : Math.min(120, Math.max(t0.s - first, last - t0.s) * RISE.single);
    // The map counts a tower's height from the ground. One that would hardly clear the road was probably counted from there.
    const topOf = (t) => { const top = Math.max(0, ground(at(t.s))) + t.top; return t.top && top > road + 15 ? top : road + rise; };
    const spec = { name: b.name, type: b.kind, deck: road, width: Math.max(8, width), color: "#a9adb0", legThickness: Math.min(3, Math.max(1.2, rise / 25)), braced: b.kind === "suspension" && rise > 40, towers: stops.map((t) => ({ at: spot(t.s), top: topOf(t) })), ends: [spot(first), spot(last)] };
    drawn.push({ ...shapeBridge(spec, center, heightAt), id: b.id, name: b.name, color: spec.color, spec });
  }
  return { drawn, bare };
}
