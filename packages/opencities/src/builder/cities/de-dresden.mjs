import { fromGrid, toGrid } from "../berlin.mjs";
import { inside } from "../geo.mjs";
import { linesOf } from "../prague.mjs";
import { GROUND, LOD2, saxonDecks, saxonFine, saxonGround, saxonRoofs, saxonTrees, SURFACE } from "../saxony.mjs";

/** Around these spots each building keeps every step of its roof: the Neumarkt, the Theaterplatz, the Altmarkt, the Neustädter Markt, the Königstraße, the Yenidze, the Großer Garten's palace and the Schillerplatz at the Blue Wonder. */
const SIGHTS = [[51.0519, 13.7416], [51.0538, 13.736], [51.0493, 13.7385], [51.0577, 13.7425], [51.0612, 13.742], [51.059, 13.7267], [51.0379, 13.7628], [51.0524, 13.8075]];
/** What people come to see, where trees stand closest: the Zwinger's pond, the garden on Brühl's Terrace, the meadows across the Elbe, the Hauptstraße, the Großer Garten from end to end, the Alaunpark, and Loschwitz. */
const EYES = [[51.0535, 13.733], [51.0525, 13.7455], [51.0572, 13.741], [51.0605, 13.744], [51.043, 13.752], [51.0379, 13.7628], [51.034, 13.773], [51.0705, 13.756], [51.0545, 13.81]];

/** Brühl's Terrace, the old rampart over the Elbe, in meters on the survey's grid. The survey counts it as a structure and has the street below it as bare ground. Its walks lie at these heights above the sea in the surface model. */
const TERRACE = [
  { up: 119.7, ring: [[411_630, 5_656_555], [411_633.5, 5_656_555.5], [411_666, 5_656_552.5], [411_708, 5_656_544.5], [411_698, 5_656_510], [411_680, 5_656_514.5], [411_680, 5_656_519], [411_643.5, 5_656_526], [411_627.5, 5_656_525]] },
  { up: 118.8, ring: [[411_706, 5_656_545], [411_736, 5_656_539.5], [411_741, 5_656_534], [411_743, 5_656_525.5], [411_800, 5_656_518], [411_903, 5_656_502.5], [411_926, 5_656_501], [411_928, 5_656_480], [411_859, 5_656_494.5], [411_791, 5_656_499.5], [411_700, 5_656_517]] },
];
/** The height of the terrace at a spot on the grid, or undefined beside it. */
export const terraceAt = (e, n) => TERRACE.find((t) => inside([e, n], t.ring))?.up;
/** The place of the Kronentor's model on the survey's grid, and the box around the gate and its long gallery, in meters from the moat to the courtyard and along the moat. */
const GATE = { at: [411_197.5, 5_656_448.5], turn: 31, box: [-14, -50, 9, 48.5] };
const alongMoat = (e, n) => { const a = (GATE.turn * Math.PI) / 180, [dx, dy] = [e - GATE.at[0], n - GATE.at[1]]; return [dx * Math.cos(a) + dy * Math.sin(a), dy * Math.cos(a) - dx * Math.sin(a)]; };
/** The Zwinger's moat and courtyard above the sea, and the courtyard with the three meters under the buildings around it, as [west, south, east, north] boxes along the moat. */
const MOAT = 106.7, COURT = 110.6, YARD = [[3, -53, 121, 45], [26, -53, 121, 52], [40, -91, 88, 91]];
/** Clean ground at the Zwinger, from what the survey has at a spot on its grid. Under the buildings it guesses the ground from what lies around, so the moat's wall was a slope of loose humps, and the courtyard rose at every wall. Here the moat is level up to its wall, which is part of the gate's model, and rises only under the gallery, where nobody sees it. The courtyard is as level as it is in the middle. */
export function zwingerAt(e, n, z) {
  if (z === undefined) return z;
  const [x, y] = alongMoat(e, n), [w, s, east, north] = GATE.box;
  if (x > w && x < east && y > s && y < north) return x < (Math.abs(y) < 7 ? -2.6 : -0.6) ? MOAT : COURT;
  const flat = YARD.some(([a, b, c, d]) => x > a && x < c && y > b && y < d) ? Math.min(z, 110.7) : z;
  // At the foot of the gallery the courtyard is quite level, and 10 m away it is the measured one.
  if (x < east || x > east + 10 || y < s || y > north) return flat;
  const k = Math.max(0, (x - east - 4) / 6);
  return COURT + (flat - COURT) * k;
}
const shaped = (e, n, z) => terraceAt(e, n) ?? zwingerAt(e, n, z);
const ground = async (box, say) => { const at = await saxonGround(box, say); return (lat, lon) => shaped(...toGrid(lat, lon), at(lat, lon)); };
const fine = async ([lat, lon], half) => { const at = await saxonFine([lat, lon], half), [e, n] = toGrid(lat, lon); return (x, y) => shaped(e + x, n + y, at(x, y)); };

/** Memorials of recent years whose makers' rights still run stay off the map: the DenkRaum Sophienkirche. */
const LEFT_OUT = new Set([195540504]);
export const withoutMemorials = (buildings) => { for (let i = buildings.length - 1; i >= 0; i--) if (buildings[i].type === "way" && LEFT_OUT.has(buildings[i].id)) buildings.splice(i, 1); return buildings; };

/** An old building that the map calls listed or historic. Its walls are stone or plaster with rows of separate windows, never the long bands of an office. */
export const isOld = (t = {}) => Boolean(t.heritage || t.historic || t["building:architecture"]) && !/modern/.test(t["building:architecture"] ?? "") && !/glass|steel|concrete/.test(t["building:material"] ?? "") && !(parseInt(/\d{4}/.exec(t.start_date ?? "")?.[0]) >= 1920);
/** Old buildings of stone where the map doesn't say so: the Zwinger with its gallery of paintings, the Albertinum, the Japanese Palace and the Kreuzkirche. */
const SANDSTONE = new Set(["relation4283218", "relation3278006", "way23059208", "relation6169", "way1087238064"]);
/** The castle's roofs are red, but half of them lie in the shade in the photo and came out gray. They are steeper than most walls lean, and have no windows of the usual kind. */
const CASTLE = 5764, castleRoof = (t) => { if (t["roof:shape"] !== "skillion") return; t["roof:colour"] = "#a5604c"; if (parseFloat(t["roof:height"]) > 8) t.historic = "monument"; };
/** Gives the sections of an old building its windows, and its wall where they have none: `drawn` by mappers, and `made` from the survey, whose number is their building's times 1000. */
export function oldFronts(buildings, drawn = [], made = []) {
  const old = [], byId = new Map();
  for (const b of buildings) {
    const stone = SANDSTONE.has(b.type + b.id);
    if (!stone && !isOld(b.tags)) continue;
    if (stone) b.tags["building:material"] ??= "sandstone";
    b.tags.windows ??= "separate"; byId.set(b.id, b.tags);
    for (const ring of linesOf(b, "outer")) { const at = ring.filter(Boolean).map((p) => [p.lon, p.lat]), x = at.map(([v]) => v), y = at.map(([, v]) => v); old.push({ t: b.tags, at, box: [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)] }); }
  }
  const dress = (q, t) => { q.tags.windows ??= "separate"; if (!q.tags["building:colour"] && !q.tags["building:material"]) for (const k of ["building:colour", "building:material"]) if (t[k]) q.tags[k] = t[k]; };
  const homeOf = (q) => {
    const line = (linesOf(q, "outer")[0] ?? []).filter(Boolean); if (!line.length || !q.tags) return null;
    const c = [line.reduce((s, p) => s + p.lon, 0) / line.length, line.reduce((s, p) => s + p.lat, 0) / line.length];
    return old.find((o) => c[0] > o.box[0] && c[0] < o.box[2] && c[1] > o.box[1] && c[1] < o.box[3] && inside(c, o.at))?.t;
  };
  for (const q of drawn) { const t = homeOf(q); if (t) dress(q, t); }
  // The survey's houses can reach over into the next building.
  for (const q of made) { const id = Math.floor(q.id / 1000), t = byId.get(id) ?? homeOf(q); if (t) dress(q, t); if (id === CASTLE) castleRoof(q.tags); }
  return old.length;
}

/** Leaves off a building that stands on the ground of another one: the same house mapped twice, or a wing that is part of the bigger outline too. A building covers another when 85% of the other lie in it, or three quarters if both are equally high. One that starts above an open ground floor covers what reaches up into it.
 * - Of two outlines of nearly the same size, a relation of the type building or site goes, because it only points at the outline of a building. Otherwise the one with a name or a Wikidata entry stays, then the one with more sections, then the bigger one.
 * - A smaller one goes, unless it is taller, as a tower on a podium is, or both have names.
 * - If only the one that goes has a name, the other one gets it.
 * `keep` are the landmarks, which always stay. Returns the ids of those it took off. */
export function withoutDoubles(buildings, made = [], keep = new Set()) {
  const CELL = 0.002, grid = new Map(), rows = new Map(), gone = new Set(), idOf = (b) => b.type[0] + b.id;
  for (const q of made) { const id = Math.floor(q.id / 1000), r = rows.get(id) ?? { n: 0, high: 0 }; rows.set(id, { n: r.n + 1, high: Math.max(r.high, parseFloat(q.tags?.height) || 0) }); }
  const all = buildings.filter((b) => b.tags && !b.tags["building:min_level"] && b.tags.building !== "roof").map((b) => {
    const [outer, holes] = [["outer", "outline", ""].find((role) => linesOf(b, role).length) ?? "outer", "inner"].map((role) => linesOf(b, role).map((ring) => ring.filter(Boolean).map((p) => [p.lon, p.lat])).filter((ring) => ring.length > 3)), at = outer.flat(), x = at.map(([v]) => v), y = at.map(([, v]) => v);
    return { b, id: idOf(b), outer, holes, box: [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)], known: Boolean(b.tags.name || b.tags.wikidata), group: /^(building|site)$/.test(b.tags.type), base: parseFloat(b.tags.min_height) || 0, high: Math.max(parseFloat(b.tags.height) || 0, rows.get(b.id)?.high ?? 0) };
  }).filter((o) => o.outer.length);
  const on = (o, c) => c[0] >= o.box[0] && c[0] <= o.box[2] && c[1] >= o.box[1] && c[1] <= o.box[3] && o.outer.some((r) => inside(c, r)) && !o.holes.some((r) => inside(c, r)), size = (o) => o.size ??= [...o.outer, ...o.holes].reduce((s, r, i) => s + (i < o.outer.length ? 1 : -1) * Math.abs(r.reduce((sum, [x, y], k) => { const [u, v] = r[(k + 1) % r.length]; return sum + (x - r[0][0]) * (v - r[0][1]) - (u - r[0][0]) * (y - r[0][1]); }, 0)) / 2, 0);
  const cells = (o, does) => { for (let i = Math.floor(o.box[0] / CELL); i <= Math.floor(o.box[2] / CELL); i++) for (let j = Math.floor(o.box[1] / CELL); j <= Math.floor(o.box[3] / CELL); j++) does(`${i},${j}`); };
  for (const o of all) cells(o, (k) => (grid.get(k) ?? grid.set(k, []).get(k)).push(o));
  const covered = (small, big) => { if (small.box[0] > big.box[2] || small.box[2] < big.box[0] || small.box[1] > big.box[3] || small.box[3] < big.box[1]) return false; let n = 0, both = 0; const [w, s, e, h] = small.box; for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { const c = [w + ((i + 0.5) / 20) * (e - w), s + ((j + 0.5) / 20) * (h - s)]; if (on(small, c)) { n++; if (on(big, c)) both++; } } return n > 0 && both >= n * (small.high > 0 && Math.abs(small.high - big.high) < 1 ? 0.75 : 0.85); };
  for (const small of all.filter((o) => !o.base).sort((p, q) => size(p) - size(q))) {
    const near = new Set(); cells(small, (k) => { for (const o of grid.get(k)) near.add(o); });
    for (const big of near) {
      if (big === small || gone.has(big.id) || (big.base > 0 && small.high > 0 && small.high < big.base + 1.5) || size(big) < size(small) || (size(big) === size(small) && big.id < small.id) || !covered(small, big)) continue;
      const same = !big.base && size(small) > size(big) * 0.8, count = (o) => rows.get(o.b.id)?.n ?? 0;
      let off = small;
      if (same) { if (small.group !== big.group ? big.group : small.known !== big.known ? small.known : count(small) > count(big)) off = big; } else if (small.high > big.high + 1.5 || (small.known && big.known)) continue;
      if (keep.has(off.id)) continue;
      const stays = off === small ? big : small;
      if (off.known && !stays.known) { for (const [k, v] of Object.entries(off.b.tags)) if (/^(name|wikidata|wikipedia|website)(:|$)/.test(k)) stays.b.tags[k] ??= v; stays.known = true; }
      gone.add(off.id); if (off === small) break;
    }
  }
  for (let i = buildings.length - 1; i >= 0; i--) if (gone.has(idOf(buildings[i]))) buildings.splice(i, 1);
  return gone;
}

/** A house of the survey can cover two buildings of the map. Drawn as a section of one, it stands over the other one too: a 23 m block over a car deck of 6 m. Such a building gets its own outline back instead of its sections, and without a height the one of the section that covers most of it. A section counts when a quarter of it, and at least 150 square meters, lies in another building and not in its own. Returns the sections that stay. */
export function ownGround(buildings, made = []) {
  const CELL = 0.002, grid = new Map(), points = (l) => l.filter(Boolean).map((p) => [p.lon, p.lat]), boxed = (at) => { const x = at.map(([v]) => v), y = at.map(([, v]) => v); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; }, bad = new Set(), own = new Map(), most = new Map();
  const cells = (box, does) => { for (let i = Math.floor(box[0] / CELL); i <= Math.floor(box[2] / CELL); i++) for (let j = Math.floor(box[1] / CELL); j <= Math.floor(box[3] / CELL); j++) does(`${i},${j}`); }, on = (o, c) => c[0] >= o.box[0] && c[0] <= o.box[2] && c[1] >= o.box[1] && c[1] <= o.box[3] && inside(c, o.at) && !o.holes.some((h) => inside(c, h));
  for (const b of buildings) { if (b.tags?.building === "roof" || parseFloat(b.tags?.min_height) > 0) continue; const holes = linesOf(b, "inner").map(points); for (const l of linesOf(b, "outer")) { const at = points(l); if (at.length < 4) continue; const o = { b, at, holes, box: boxed(at) }; (own.get(b.id) ?? own.set(b.id, []).get(b.id)).push(o); cells(o.box, (k) => (grid.get(k) ?? grid.set(k, []).get(k)).push(o)); } }
  for (const q of made) {
    const id = Math.floor(q.id / 1000), mine = own.get(id); if (!mine) continue;
    const at = points(q.geometry), box = boxed(at), near = new Set(); cells(box, (k) => { for (const o of grid.get(k) ?? []) if (o.b.id !== id && o.box[0] < box[2] && o.box[2] > box[0] && o.box[1] < box[3] && o.box[3] > box[1]) near.add(o); }); 
    let all = 0, over = 0, here = 0;
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const c = [box[0] + ((i + 0.5) / 16) * (box[2] - box[0]), box[1] + ((j + 0.5) / 16) * (box[3] - box[1])]; if (!inside(c, at)) continue; all++; if (mine.some((o) => on(o, c))) here++; else if ([...near].some((o) => on(o, c))) over++; }
    const [x, y] = [(box[2] - box[0]) * 111_320 * Math.cos((box[1] * Math.PI) / 180), (box[3] - box[1]) * 111_320];
    if (over >= all * 0.25 && (over / 256) * x * y >= 150) bad.add(id);
    const height = parseFloat(q.tags.height) - (parseFloat(q.tags["roof:height"]) || 0) / 2, size = here * x * y; if (height > 0 && size > (most.get(id)?.size ?? 0)) most.set(id, { size, height });
  }
  for (const id of bad) { const { tags } = own.get(id)[0].b; if (!(parseFloat(tags.height) > 0) && most.has(id)) tags.height = most.get(id).height.toFixed(1); }
  return made.filter((q) => !bad.has(Math.floor(q.id / 1000)));
}

/** Leaves out sections that would lie in the same place as another one with the same height, because two walls or roofs in one place flicker: a flat one of the survey's that a mapper drew already, as in the galleries of the Zwinger, one that the survey has twice, and a mapper's own inside a bigger one, as in the gallery of paintings. Those of a mapper are marked as no section. Returns the survey's that stay. */
export function onlyOnce(drawn = [], made = []) {
  const flat = (t = {}) => !t["roof:shape"] || t["roof:shape"] === "flat", points = (ring) => ring.filter(Boolean).map((p) => [p.lon, p.lat]), floors = [];
  const ground = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + (x - r[0][0]) * (v - r[0][1]) - (u - r[0][0]) * (y - r[0][1]); }, 0));
  const shapes = (q) => { const height = parseFloat(q.tags?.height); if (!(height > 0) || !flat(q.tags) || q.tags["building:part"] === "no") return []; const holes = q.geometry ? [] : linesOf(q, "inner").map(points); return linesOf(q, "outer").map((ring) => { const at = points(ring), x = at.map(([v]) => v), y = at.map(([, v]) => v); return { q, at, holes, height, base: parseFloat(q.tags.min_height) || 0, size: ground(at), box: [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)] }; }); };
  const holds = (f, c) => c[0] >= f.box[0] && c[0] <= f.box[2] && c[1] >= f.box[1] && c[1] <= f.box[3] && inside(c, f.at) && !f.holes.some((h) => inside(c, h));
  const covered = (o, by) => {
    const [w, s, e, n] = o.box, near = by.filter((f) => f.q !== o.q && Math.abs(f.height - o.height) < 0.6 && f.box[0] < e && f.box[2] > w && f.box[1] < n && f.box[3] > s); if (!near.length) return false;
    let all = 0, both = 0;
    for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { const c = [w + ((i + 0.5) / 20) * (e - w), s + ((j + 0.5) / 20) * (n - s)]; if (!holds(o, c)) continue; all++; if (near.some((f) => holds(f, c))) both++; }
    return all > 0 && both >= all * 0.8;
  };
  const bigFirst = (p, q) => q.size - p.size;
  for (const o of drawn.flatMap(shapes).sort(bigFirst)) { if (covered(o, floors.filter((f) => f.base <= o.base + 0.5))) o.q.tags["building:part"] = "no"; else floors.push(o); }
  const off = new Set(), seen = new Set();
  // Slopes that the survey has twice are the same to the corner.
  for (const q of made) { if (flat(q.tags)) continue; const k = `${q.tags.height} ${q.tags["roof:direction"]} ${points(q.geometry).map((c) => c.map((v) => v.toFixed(5)).join()).sort().join()}`; if (seen.has(k)) off.add(q); else seen.add(k); }
  const grid = new Map(), cell = 0.002, cells = (o, does) => { for (let i = Math.floor(o.box[0] / cell); i <= Math.floor(o.box[2] / cell); i++) for (let j = Math.floor(o.box[1] / cell); j <= Math.floor(o.box[3] / cell); j++) does(`${i},${j}`); }, add = (o) => cells(o, (k) => (grid.get(k) ?? grid.set(k, []).get(k)).push(o));
  const kept = []; floors.forEach(add);
  for (const o of made.flatMap(shapes).sort(bigFirst)) { const near = new Set(); cells(o, (k) => { for (const f of grid.get(k) ?? []) near.add(f); }); if (covered(o, [...near])) off.add(o.q); else { add(o); kept.push(o); } }
  // A mapper's own inside a bigger one of the survey's.
  for (const o of floors) if (covered(o, kept.filter((f) => f.size > o.size && f.base <= o.base + 0.5))) o.q.tags["building:part"] = "no";
  return made.filter((q) => !off.has(q));
}

/** Moves a wall that stands in the front of a taller section 0.85 m into it, because two walls in one place flicker. In the gallery of paintings, the lower halls of the Zwinger and the walls under the survey's roofs run along the front of the section that a mapper drew. A neighbor that only touches the taller one stays. Returns how many sections changed. */
export function tuckedIn(all) {
  const IN = 0.85, CELL = 60, grid = new Map();
  const away = (c, ring) => { let best = Infinity; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[j], [x, y] = [ring[i][0] - a, ring[i][1] - b], k = Math.min(1, Math.max(0, ((c[0] - a) * x + (c[1] - b) * y) / (x * x + y * y || 1))); best = Math.min(best, Math.hypot(c[0] - a - x * k, c[1] - b - y * k)); } return best; };
  const items = all.filter((q) => parseFloat(q.tags?.height) > 0 && q.tags["building:part"] !== "no").flatMap((q) => (q.geometry ? [q] : (q.members ?? []).filter((m) => m.role === "outer")).map((line) => [q, line])).filter(([, { geometry: l }]) => l?.length > 3 && l.every(Boolean) && l[0].lat === l.at(-1).lat && l[0].lon === l.at(-1).lon).map(([q, line]) => { const at = line.geometry.map((p) => toGrid(p.lat, p.lon)), x = at.map(([v]) => v), y = at.map(([, v]) => v), rise = !q.tags["roof:shape"] || q.tags["roof:shape"] === "flat" ? 0 : parseFloat(q.tags["roof:height"]) || 0; return { q, line, at, wall: parseFloat(q.tags.height) - rise, flat: !rise, base: Math.max(0, parseFloat(q.tags.min_height) || 0), box: [Math.min(...x) - 1, Math.min(...y) - 1, Math.max(...x) + 1, Math.max(...y) + 1] }; });
  const cells = (o, does) => { for (let i = Math.floor(o.box[0] / CELL); i <= Math.floor(o.box[2] / CELL); i++) for (let j = Math.floor(o.box[1] / CELL); j <= Math.floor(o.box[3] / CELL); j++) does(`${i},${j}`); };
  for (const f of items) if (f.flat) cells(f, (k) => (grid.get(k) ?? grid.set(k, []).get(k)).push(f));
  const moves = [];
  for (const o of items) {
    const near = new Set(); cells(o, (k) => { for (const f of grid.get(k) ?? []) if (f.q !== o.q && f.wall > o.wall + 0.3 && f.base <= o.base + 0.3 && f.box[0] < o.box[2] && f.box[2] > o.box[0] && f.box[1] < o.box[3] && f.box[3] > o.box[1]) near.add(f); });
    if (!near.size) continue;
    let moved = 0; const next = o.at.map((v) => {
      for (const f of near) {
        if (v[0] < f.box[0] || v[0] > f.box[2] || v[1] < f.box[1] || v[1] > f.box[3] || away(v, f.at) > 0.6) continue;
        let best = null, far = 0.35;
        for (let k = 0; k < 16; k++) { const c = [v[0] + Math.cos((k * Math.PI) / 8) * IN, v[1] + Math.sin((k * Math.PI) / 8) * IN]; if (!inside(c, f.at) || !(inside(c, o.at) || away(c, o.at) < 0.1)) continue; const d = away(c, f.at); if (d > far + 0.01) [best, far] = [c, d]; }
        if (best) { moved++; return best; }
      }
      return v;
    });
    if (moved) moves.push([o.line, next]);
  }
  for (const [line, next] of moves) line.geometry = next.map(([x, y]) => { const [lon, lat] = fromGrid(x, y); return { lat, lon }; });
  return moves.length;
}

/** Cuts the gate and the long gallery out of the sections that run through them. A mapper drew all the galleries of the Zwinger as one, which would wall up the gate of the model, and the terrace under them in two halves, which would hide the foot of its windows. Returns what is left on both sides, as sections of their own. */
export function openGate(drawn = []) {
  const a = (GATE.turn * Math.PI) / 180, [cos, sin] = [Math.cos(a), Math.sin(a)], [w, s, e, n] = GATE.box, left = [];
  const local = (p) => { const [x, y] = toGrid(p.lat, p.lon), [dx, dy] = [x - GATE.at[0], y - GATE.at[1]]; return [dx * cos + dy * sin, dy * cos - dx * sin]; }, within = ([x, y]) => x > w && x < e && y > s && y < n;
  for (const q of drawn) {
    const ring = (linesOf(q, "outer")[0] ?? []).filter(Boolean).slice(0, -1), at = ring.map(local);
    if (at.length < 3 || !q.tags || ![0, 20, -20].some((y) => inside([0, y], at)) || at.every(within)) continue;
    // Where the line from an outer corner to an inner one meets the box.
    const edge = (i, j) => { let [lo, hi] = [0, 1]; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (within(at[i].map((v, d) => v + (at[j][d] - v) * m))) hi = m; else lo = m; } return { lat: ring[i].lat + (ring[j].lat - ring[i].lat) * lo, lon: ring[i].lon + (ring[j].lon - ring[i].lon) * lo }; };
    const first = at.findIndex((p, i) => !within(p) && within(at.at(i - 1))), pieces = [];
    if (first < 0) continue;
    for (let k = 0, piece = null; k < ring.length; k++) {
      const i = (first + k) % ring.length, before = (i + ring.length - 1) % ring.length, after = (i + 1) % ring.length; if (within(at[i])) continue;
      if (within(at[before])) piece = [edge(i, before)];
      piece.push(ring[i]);
      if (within(at[after])) pieces.push([...piece, edge(i, after), piece[0]]);
    }
    pieces.forEach((geometry, i) => left.push({ type: "way", id: q.id * 1000 + i, tags: { ...q.tags }, geometry }));
    q.tags = { "building:part": "no" };
  }
  return left;
}

/** Four towers in the right size and color, where the map has a pointed box, pale stone or no dome. All are plain round shapes, because the castle's tower was rebuilt in our time. Heights and widths are from the surface model of 2024. */
const PLAIN = { historic: "monument" }, DARK = "#55554f", TOWERS = {
  // The Hausmannsturm of the castle: the round tower with its dome, the lantern and the small dome above it.
  23057820: { ...PLAIN, height: "69", "roof:shape": "dome", "roof:height": "9", "roof:colour": DARK },
  23057821: { ...PLAIN, height: "77", min_height: "67", "roof:shape": "flat", "building:colour": "#8f8468", "building:material": "sandstone", "roof:colour": DARK },
  1086043930: { ...PLAIN, height: "82", min_height: "76.5", "roof:shape": "dome", "roof:height": "5", "building:colour": DARK, "roof:colour": DARK },
  // The Ständehaus, and the glass dome of the art academy.
  265962555: { ...PLAIN, "roof:shape": "dome", "roof:height": "5", "roof:colour": DARK },
  23059005: { "roof:colour": "#87939a" },
  // The tower of the New Town Hall, which came out black.
  23071425: { ...PLAIN, "building:colour": "#a39577" },
  23071426: { ...PLAIN, "building:colour": "#a39577" },
};
/** The thin spire of the Hausmannsturm, an octagon 2.6 m wide, up to the 100.27 m that the map gives the tower. */
const SPIRE = { at: [51.053017, 13.737043], wide: 1.3, tags: { ...PLAIN, "building:part": "yes", height: "100.27", min_height: "81", "roof:shape": "pyramidal", "roof:height": "19", "building:colour": DARK, "roof:colour": DARK } };
export function towers(drawn = []) {
  for (const q of drawn) if (q.type === "way" && q.tags && TOWERS[q.id]) Object.assign(q.tags, TOWERS[q.id]);
  const [lat, lon] = SPIRE.at, corner = (i) => { const a = (i % 8) * (Math.PI / 4); return { lat: lat + (SPIRE.wide * Math.sin(a)) / 111_320, lon: lon + (SPIRE.wide * Math.cos(a)) / (111_320 * Math.cos((lat * Math.PI) / 180)) }; };
  return [{ type: "way", id: 1086043930_001, tags: { ...SPIRE.tags }, geometry: Array.from({ length: 9 }, (_, i) => corner(i)) }];
}
/** Heights on the map without a source, which nothing in the surface model of 2024 reaches, and no published one replaces: the cooling tower at the Nossener Brücke, and the Panometer, whose published 39 m are measured inside, up to its dome. Its gutter lies at 24 m, outside, in the surface model too. */
const MEASURED = { w23374725: { height: "55.1" }, w19072130: { height: "34.7", "roof:height": "10.7" } };
export const measured = (buildings) => { for (const b of buildings) if (b.tags && MEASURED[b.type[0] + b.id]) Object.assign(b.tags, MEASURED[b.type[0] + b.id]); return buildings; };
/** The landmarks, and the buildings that their models stand in for. */
const KEPT = new Set(["w23040893", "r4283218", "w14879154", "w33719917", "w33778686", "w225824610", "w192745235", "w192745237", "w23039955"]);
async function roofs(buildings, box, more) {
  const got = await saxonRoofs(measured(withoutMemorials(buildings)), box, { ...more, focus: SIGHTS, near: 500, keep: KEPT }); const gone = withoutDoubles(buildings, got.sections, KEPT), off = new Set([...gone].map((id) => Number(id.slice(1)))); const theirs = got.sections.filter((q) => !off.has(Math.floor(q.id / 1000))), fit = ownGround(buildings, theirs); got.sections = onlyOnce(more.drawn, fit); const old = oldFronts(buildings, more.drawn, got.sections);
  more.say?.(`${gone.size} buildings were on the map twice: ${[...gone].join(", ")}.`);
  more.say?.(`${new Set(theirs.map((q) => Math.floor(q.id / 1000))).size - new Set(fit.map((q) => Math.floor(q.id / 1000))).size} buildings whose sections lay over their neighbors are drawn by their own outlines.`);
  more.say?.(`${old} outlines of old buildings get rows of separate windows.`);
  const sections = [...got.sections, ...openGate(more.drawn), ...towers(more.drawn)];
  more.say?.(`${tuckedIn([...(more.drawn ?? []), ...sections])} sections have a wall inside a taller one instead of in its front.`);
  return { ...got, sections };
}

// Dresden, on both sides of the Elbe from the Ostragehege to the Blue Wonder. The river lies 8 m below the old town and 15 m below Brühl's Terrace, between wide meadows, and the slopes of Loschwitz climb over 100 m, so the ground is drawn as it is.
export default {
  box: [51.0, 13.66, 51.1, 13.85], whole: true, calm: true, step: 16, mostTrees: 110_000,
  roofs, source: LOD2,
  // Elbe sandstone is a grayer brown than the usual color, and it turns dark with age.
  stones: { "#c2a37f": "#b3a07b", "#cfc3ac": "#b8a888" },
  ground, groundSource: GROUND, bridges: saxonDecks,
  // The walls of the terrace and of the quays, and the Zwinger's moat.
  finer: { spots: [[51.0529, 13.7405, 190], [51.0527, 13.7445, 190], [51.0545, 13.7365, 170], [51.0529, 13.7325, 150]], read: fine },
  // The gardens on the slopes of Loschwitz and between the villas, which nobody has drawn on the map.
  greenery: { day: "S2B_MSIL2A_20260502T101019_R022_T33UVS_20260502T140118", cover: "ESA_WorldCover_10m_2021_v200_N51E012", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021 and 2026) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Gardens that the map doesn't have" } },
  trees: { every: true, read: (box, say) => saxonTrees(box, { eyes: EYES, most: 110_000, say }), source: SURFACE },
};
