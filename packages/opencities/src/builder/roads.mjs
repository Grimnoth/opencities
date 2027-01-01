// Works out how high every road is, so overpasses clear what they cross and interchanges join up.
// The map says which roads are bridges, which level they are on and where they join, but not how high they are.
// So every road starts on the ground, and is pushed up only as far as these rules need:
//   1. A road that crosses over another one clears it.
//   2. A road never gets steeper than a real one, so its approaches rise as well.
//   3. Hilltops and dips are rounded, not sharp.
//   4. Roads that run side by side without a gap, such as an exit and its freeway, are level with each other.
// Rules that only push up have one lowest answer, whatever order they are applied in. Where a loop of roads can't meet them all,
// the loop is found exactly, and gives way in this order: smoothness, neighbors, steepness, and a crossing only when nothing else is left.

/** How wide each kind of road is drawn, in meters. */
export const ROADS = { motorway: 16, trunk: 14, primary: 13, secondary: 11, tertiary: 9, residential: 6, unclassified: 6, living_street: 5, pedestrian: 5, access: 5, motorway_link: 7, trunk_link: 7, primary_link: 7, secondary_link: 7, tertiary_link: 7 };
/** Roads at least this wide have traffic, so the map keeps which of them are one-way. */
export const BUSY = 9;
/** Which way traffic goes on a road: 1 along its line, -1 against it, and 0 for both ways. A roundabout and a motorway are one-way unless the map says otherwise. */
export const flowOf = (t) => (/^(yes|1|true)$/.test(t.oneway ?? "") ? 1 : t.oneway === "-1" ? -1 : !t.oneway && (t.junction === "roundabout" || t.highway === "motorway") ? 1 : 0);
/** From one road's surface to the next: room for a truck, and the bridge itself. Then the least that still looks right. */
const CLEAR = 6.6, LEAST = 4.6;
/** Meters of climb for each meter of road. A bridge that doesn't have to clear a road climbs more gently. */
const FAST = 0.035, SLOW = 0.06, CLIMB = 0.045, STEEPEST = 0.12, RAMP = 0.1;
/** How high a road passes over the water when nobody has written it down, by meters of water crossed. */
const OVER = [[400, 34], [150, 11], [0, 5]];
/** Bridges at least this long stay up between the roads they cross. */
const LONG = 160;
/** Roads farther than this from any bridge stay on the ground. */
const AROUND = 500;
/** An end of a footbridge that is measured higher above the ground than this, in meters, is a building's roof. */
const ROOF = 10;
/** The radius of a rounded hilltop and dip, in meters, and how far each way a dip is looked at. */
const CREST = 700, DIP = 1100, SPAN = 36;
/** A typical height for a bridge over a river inland, above the ground heights around it. */
const INLAND = 4;
const STEP = 12, CELL = 24;
/** Meters of climb for each meter of a flight of stairs. */
const STAIRS = 0.5;
/** A step this high, in meters, still lets people walk onto a bridge. */
const KERB = 0.5;
/** Stairs that go on past the end of a bridge are at most this wide, in meters, so they fit beside a road. */
const FLIGHT = 3;
/** How far apart, in meters, two measured heights may be besides the slope between them. */
const UNEVEN = 0.3;
/** A bridge shorter than this follows the curve of its model, with a point every few meters. */
const SMALL = 80, BEND = 3;

const yes = (v) => Boolean(v) && v !== "no";
/** A raised road is as wide as its recorded lanes, or typical for its kind. */
export const widthOf = (t) => { if (t.across) return t.across; const n = Number.parseInt(t.lanes ?? "", 10), k = t.highway; return n > 0 && n < 13 ? Math.max(5, n * 3.5 + (/^(motorway|trunk)/.test(k) ? 1.5 : 0.5)) : /^(motorway|trunk)$/.test(k) ? 12 : Math.min(ROADS[k], 11); };
/** Raised railways, for places that ask for them. A single track is under 4 m wide, so nobody who drives or walks nearby is put up there. */
export const RAILS = 'way["railway"="rail"]["bridge"]';
export const railsIn = (ways) => {
  const rails = ways.filter((w) => w.tags?.railway === "rail" && yes(w.tags.bridge));
  // Tracks side by side are often on different layers in the map, though they share one viaduct.
  const layer = `${Math.max(1, ...rails.map((w) => Number.parseInt(w.tags.layer ?? "", 10) || 0))}`;
  return rails.map((w) => ({ ...w, tags: { bridge: w.tags.bridge, layer, highway: "rail", across: 3.5 } }));
};
const slopeOf = (k) => (/^(motorway|trunk|rail)$/.test(k) ? FAST : SLOW);
const push = (map, k, v) => { const l = map.get(k); if (l) l.push(v); else map.set(k, [v]); };

/** Meters by road from one point to everything closer than `most`. */
function walk(V, starts, most) {
  const far = new Map(starts.map((s) => [s, 0])), q = [...starts];
  for (let n = 0; n < q.length; n++) for (const [o, d] of V[q[n]].out) { const w = far.get(q[n]) + d; if (w < most && w < (far.get(o) ?? Infinity) - 0.01) { far.set(o, w); q.push(o); } }
  return far;
}

/** Pairs of road pieces that cross without a junction, as [first, second, how far along the first, how far along the second]. */
function crossingsOf(segs) {
  const squares = new Map(), seen = new Set(), out = [], size = 60;
  segs.forEach((s, n) => { for (let x = Math.floor(Math.min(s.a.x, s.b.x) / size); x <= Math.floor(Math.max(s.a.x, s.b.x) / size); x++) for (let y = Math.floor(Math.min(s.a.y, s.b.y) / size); y <= Math.floor(Math.max(s.a.y, s.b.y) / size); y++) push(squares, `${x},${y}`, n); });
  for (const list of squares.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const s = segs[list[i]], t = segs[list[j]];
    // Only a bridge, or a road the map puts on another level, can pass over or under.
    if (s.l.layer === t.l.layer || s.a === t.a || s.a === t.b || s.b === t.a || s.b === t.b) continue;
    const rx = s.b.x - s.a.x, ry = s.b.y - s.a.y, qx = t.b.x - t.a.x, qy = t.b.y - t.a.y, det = rx * qy - ry * qx;
    if (Math.abs(det) < 1e-9) continue;
    const u = ((t.a.x - s.a.x) * qy - (t.a.y - s.a.y) * qx) / det, v = ((t.a.x - s.a.x) * ry - (t.a.y - s.a.y) * rx) / det, key = list[i] * segs.length + list[j];
    if (u <= 0 || u >= 1 || v <= 0 || v >= 1 || seen.has(key)) continue;
    seen.add(key);
    out.push(s.l.layer > t.l.layer ? [s, t, u, v] : [t, s, v, u]);
  }
  return out;
}

/**
 * Heights for a map's roads. `ways` are OpenStreetMap ways with their `nodes`, `to` turns a position into meters east and north, `ground` and `wet` answer for such a point,
 * and `known` lists bridges whose height over the water somebody has written down. One that is `whole` has no gaps, even where the map leaves out that a stretch is a bridge. `seen` gives a measured height near a point, also of a bridge closed to cars that crosses no road, null where there is none, or undefined outside the map, and is told what was expected. Where it is `sure`, every bridge is measured, also one that seemed to lie on the ground. With `doubt`, it comes from a scan that can also see a gap or the road above, so a height goes when no road could be that steep. With `every`, a bridge that crosses no road is measured too, such as a street over a railway in a cutting, which would dip into it with the ground.
 * `surveyed` gives a height on a specific way without replacing the estimated approaches outside its survey.
 * `told` gives the height of a deck that a contributed model measured. It counts even where a bridge between low banks was worked out to lie on the ground.
 * A way marked as `walked` is a walking street that `street.json` paves. It counts like any street here, so a bridge over it clears it, and `layOut` leaves it out of the roads on the ground. Only the builder's own `true` is that mark, never a tag of the same name on the map.
 */
export function levels(ways, { to, ground = () => 0, wet = () => false, known = [], seen, told, surveyed, shown = ground, built = () => false }) {
  const V = [], ids = new Map(), all = [];
  const vert = (x, y) => V.push({ x, y, g: ground([x, y]), out: [] }) - 1;
  const node = (q, id) => { if (!ids.has(id)) ids.set(id, vert(...to(q))); return ids.get(id); };
  for (const w of ways) {
    const t = w.tags, line = w.geometry ?? [], flow = flowOf(t), bridge = yes(t.bridge) || (line.length > 1 && line.every(Boolean) && known.some((b) => b.whole && line.every((q) => b.near(to(q))))), layer = Number.parseInt(t.layer ?? "", 10) || 0;
    // Part of a road can lie outside a downloaded map.
    if (line.length > 1 && line.every(Boolean)) all.push({ id: w.id, kind: t.highway, surfaceKind: t.surfaceKind, piers: t.piers, width: widthOf(t), one: flow !== 0, bridge, loose: t.loose, walked: t.walked === true, layer: bridge ? Math.max(1, layer) : layer, points: ((l) => (flow < 0 ? l.reverse() : l))(line.map((q, i) => node(q, w.nodes?.[i] ?? `${q.lat},${q.lon}`))) });
  }
  const link = (a, b, l) => { const d = Math.hypot(V[a].x - V[b].x, V[a].y - V[b].y); if (d < 1e-6) return; V[a].out.push([b, d, l]); V[b].out.push([a, d, l]); };
  const segs = all.flatMap((l) => (l.segs = l.points.slice(1).map((q, i) => ({ l, a: V[l.points[i]], b: V[q], cuts: [] })))), cuts = crossingsOf(segs), crossed = cuts.filter(([s, t]) => !s.l.loose && !t.l.loose); // A bridge closed to cars has no road leading up to it, so it meets the streets at its ends instead of passing over them.

  const footways = cuts.filter(([s, t]) => s.l.loose && !t.l.loose), crosses = new Set(footways.map(([s]) => s.l));

  // Most of a city is nowhere near a bridge.
  for (const l of all) l.points.slice(1).forEach((q, i) => link(l.points[i], q, l));
  const close = walk(V, [...new Set([...all.filter((l) => l.bridge).flatMap((l) => l.points), ...crossed.flatMap(([s, t]) => [s, t].flatMap((r) => { const i = r.l.segs.indexOf(r); return [r.l.points[i], r.l.points[i + 1]]; }))])], AROUND);
  for (const v of V) v.out = [];
  const lines = all.filter((l) => l.points.some((v) => close.has(v))), flat = all.filter((l) => !l.points.some((v) => close.has(v)));

  // Roads are split where they cross, and often enough to bend.
  const rules = crossed.map(([over, under, u, v]) => { const c = { need: CLEAR }; over.cuts.push([u, c, "hi"]); under.cuts.push([v, c, "lo"]); return c; });
  const own = told;
  for (const l of lines) {
    l.path = [l.points[0]];
    // A model of a small arched bridge knows the height of every step, so the road follows its curve. Otherwise people would walk on a flat plank under the arch.
    const middle = (s) => own((s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2) != null;
    l.arched = Boolean(l.bridge && own && l.segs.some(middle) && l.segs.reduce((sum, s) => sum + Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y), 0) < SMALL);
    l.segs.forEach((s, i) => {
      const long = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
      let u0 = 0;
      const go = (u1, end) => { for (let n = Math.max(1, Math.ceil(((u1 - u0) * long) / (l.arched && middle(s) ? BEND : STEP))), k = 1; k <= n; k++) { const u = u0 + ((u1 - u0) * k) / n, v = k === n && end !== undefined ? end : vert(s.a.x + (s.b.x - s.a.x) * u, s.a.y + (s.b.y - s.a.y) * u); link(l.path.at(-1), v, l); l.path.push(v); } u0 = u1; return l.path.at(-1); };
      for (const [u, c, side] of s.cuts.sort((a, b) => a[0] - b[0])) c[side] = go(u);
      go(1, l.points[i + 1]);
    });
  }
  const N = V.length, here = V.map(() => []);
  for (const l of lines) for (const v of new Set(l.path)) here[v].push(l);
  const most = (f) => here.map((l) => Math.max(...l.map(f))), top = most((l) => l.layer), low = here.map((l) => Math.min(...l.map((q) => q.layer))), wide = most((l) => l.width);

  // Where the two levels are joined by a short road, that road has to be steeper, or the gap smaller.
  const steep = new Float32Array(N), sharp = new Uint8Array(N), over = new Set(), direct = new Set();
  for (const c of rules) {
    direct.add(c.hi * N + c.lo);
    const near = walk(V, [c.hi], 145);
    c.apart = near.get(c.lo) ?? Infinity;
    if (c.need / c.apart > CLIMB) {
      c.need = Math.min(CLEAR, c.apart * STEEPEST * 0.9);
      if (c.need < LEAST) c.off = true;
      else for (const [v, d] of near) if (d <= c.apart + 1) steep[v] = Math.max(steep[v], (c.need / c.apart) * 1.1);
    }
    // Which road is the upper one all around the crossing, so a bridge's end isn't taken for a neighbor of the road beneath.
    const under = walk(V, [c.lo], 55);
    for (const [a, d] of near) if (d < 55) for (const b of under.keys()) over.add(a * N + b);
  }
  // Roads overlap at a slant too, or run one above the other, or side by side. So whatever lies within their widths is compared as well.
  const lay = new Map(), beside = new Map();
  V.forEach((p, v) => { if (here[v].length) push(lay, `${Math.floor(p.x / CELL)},${Math.floor(p.y / CELL)}`, v); });
  for (const [k, list] of lay) {
    const [i, j] = k.split(",").map(Number);
    for (const v of list) {
      let far = null;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of lay.get(`${i + a},${j + b}`) ?? []) {
        if (o <= v || here[v].some((l) => l.loose) || here[o].some((l) => l.loose)) continue;
        const d = Math.hypot(V[o].x - V[v].x, V[o].y - V[v].y);
        if (d > (wide[v] + wide[o]) / 2 + 1 || direct.has(v * N + o) || direct.has(o * N + v)) continue;
        far ??= walk(V, [v], 160);
        const apart = far.get(o) ?? Infinity, vo = over.has(v * N + o), ov = over.has(o * N + v);
        // The same road, or its own junction.
        if (apart < d * 1.6 + 4 || (vo && ov)) continue;
        const hi = vo || (!ov && low[v] > top[o]) ? v : ov || low[o] > top[v] ? o : -1, need = Math.min(CLEAR, apart * 0.06);
        if (hi >= 0 && need >= LEAST) rules.push({ hi, lo: hi === v ? o : v, need, apart, extra: true });
        else if (vo === ov) { const drop = 0.06 + 0.025 * d; push(beside, v, { to: o, drop }); push(beside, o, { to: v, drop }); }
      }
    }
  }

  let h = new Float64Array(N);
  const base = floors(V, here, { wet, known }), above = new Map(), from = new Array(N), fixed = new Uint8Array(N), roof = new Float64Array(N).fill(Infinity);
  for (const c of rules) push(above, c.lo, c);
  // Near the top a road falls away slowly.
  const crest = new Map();
  for (const hi of new Set(rules.map((c) => c.hi))) crest.set(hi, [...walk(V, [hi], CREST * SLOW)].filter(([v]) => v !== hi).map(([v, d]) => [v, (d * d) / (2 * CREST)]));
  // Three points along a road: the middle one stays close to the line between the others.
  const dips = new Map();
  for (const l of lines) for (let i = 1; i + 1 < l.path.length; i++) {
    let a = i, b = i, da = 0, db = 0;
    const gap = (m, n) => Math.hypot(V[l.path[m]].x - V[l.path[n]].x, V[l.path[m]].y - V[l.path[n]].y);
    while (a > 0 && da < SPAN) { da += gap(a, a - 1); a--; }
    while (b + 1 < l.path.length && db < SPAN) { db += gap(b, b + 1); b++; }
    if (da < 1 || db < 1) continue;
    const dip = { dip: true, mid: l.path[i], a: l.path[a], b: l.path[b], t: da / (da + db), sag: (da * db) / (2 * DIP) };
    push(dips, dip.a, dip); push(dips, dip.b, dip);
  }
  /** What is left of a height after `d` meters. A road never has to be flatter than the hill it is on. */
  const down = (a, b, d, l) => Math.max(Math.max(slopeOf(l.kind), steep[a], steep[b]) * d, V[a].g - V[b].g + 0.02 * d);
  const settle = () => {
    from.fill(null);
    h.set(base);
    const set = (b, v, a, why) => { v = Math.min(v, roof[b]); if (fixed[b] || v <= h[b] + 0.02) return false; h[b] = v; from[b] = [a, why]; return true; };
    let edge = new Set([...h.keys()].filter((v) => here[v].length && (h[v] > V[v].g + 0.01 || above.has(v))));
    for (let n = 1; edge.size; n++) {
      const next = new Set();
      for (const a of edge) {
        for (const c of above.get(a) ?? []) if (!c.off && set(c.hi, h[a] + c.need, a, c)) next.add(c.hi);
        if (h[a] <= V[a].g + 0.02) continue;
        for (const c of beside.get(a) ?? []) if (!c.off && set(c.to, h[a] - c.drop, a, c)) next.add(c.to);
        if (!sharp[a]) for (const [b, fall] of crest.get(a) ?? []) if (set(b, h[a] - Math.max(fall, V[a].g - V[b].g), a, null)) next.add(b);
        for (const d of dips.get(a) ?? []) if (!d.off && h[d.a] > V[d.a].g + 0.3 && h[d.b] > V[d.b].g + 0.3) { const v = h[d.a] + (h[d.b] - h[d.a]) * d.t - d.sag; if (v > V[d.mid].g + 0.3 && set(d.mid, v, h[d.a] > h[d.b] ? d.a : d.b, d)) next.add(d.mid); }
        for (const [b, d, l] of V[a].out) if (set(b, h[a] - down(a, b, d, l), a, null)) next.add(b);
      }
      edge = next;
      if (n % 12 === 0) { const found = loops(from); if (found.length) return found; }
    }
    return [];
  };
  const sure = (c) => (c.dip ? -1 : c.to !== undefined ? 0 : c.extra ? 1000 + Math.min(c.apart, 900) : 5000 + Math.min(c.apart, 900));
  let gaveUp = 0;
  const solve = () => {
  // Each turn takes away a rule or steepens a road, and both run out, so this ends. Real cities take a few dozen turns.
  // A map with more contradictions than that gives up more at a time.
  for (let found, turn = 0; (found = settle()).length; turn++) for (const { points, why } of found) {
    const c = why.reduce((a, b) => (sure(b) < sure(a) ? b : a)), drop = (d) => { if (!d.off && sure(d) >= 5000) gaveUp++; d.off = true; };
    if (c.off) continue;
    if (turn > 500) { for (const d of why) drop(d); continue; }
    const soft = why.filter((d) => sure(d) < 1000);
    if (turn > 80 && soft.length) { for (const d of soft) drop(d); continue; }
    if (c.dip) { for (const d of why) if (d.dip) drop(d); continue; }
    if (sure(c) >= 1000 && points.some((v) => crest.has(v) && !sharp[v])) { for (const v of points) sharp[v] = 1; continue; }
    if (sure(c) >= 1000 && points.some((v) => steep[v] < RAMP)) { for (const v of points) steep[v] = Math.max(steep[v], Math.min(RAMP, (steep[v] || SLOW) + 0.02)); continue; }
    drop(c);
  }
  };
  solve();
  if (seen?.sure) seen = Object.assign(underCover(ways, to, seen, ground), { sure: true });
  if (seen || told || surveyed) {
    // A measured road stays exactly where it was seen, even below what is typical, and everything that joins or crosses it follows by the same rules.
    const scan = new Map(), given = new Set(), doubt = Boolean(seen?.doubt), upper = new Set(rules.map((c) => c.hi)), lower = new Set(rules.map((c) => c.lo)), real = new Set(rules.filter((c) => !c.extra).map((c) => c.hi));
    // Where two raised roads cross, the higher answer belongs to the upper one, whatever was worked out so far.
    const expect = (v) => (upper.has(v) === lower.has(v) ? h[v] : upper.has(v) ? 1e4 : -1e4);
    for (const l of lines) if (l.bridge) {
      const anchors = surveyed && l.path.map((v) => [v, surveyed(l.id, V[v].x, V[v].y)]).filter(([, up]) => Number.isFinite(up));
      if (anchors?.length >= 2) {
        for (const [v, up] of anchors) { scan.set(v, Math.max(up, V[v].g)); given.add(v); }
        continue;
      }
      if (!seen && !told) continue;
      const model = l.path.map((v) => told?.(V[v].x, V[v].y)), all = l.path.map((v, i) => model[i] ?? (seen?.sure || seen?.every || l.loose || h[v] > V[v].g + 0.3 ? seen?.(V[v].x, V[v].y, expect(v)) : null));
      const found = seen?.sure ? possible(all, l.path.map((v) => V[v])).map((v, i) => model[i] ?? v) : all, known = found.flatMap((v, i) => (v == null ? [] : [i])), asked = found.filter((v) => v !== undefined).length, dry = !l.path.some((v) => wet([V[v].x, V[v].y]));
      // On a viaduct that is mostly a solid bank, a scan shows a bridge only where it crosses something. Old railways have long pieces without any crossing.
      const over = doubt ? l.path.flatMap((v, i) => (real.has(v) ? [i] : [])) : [], solid = doubt && (over.length > 0 || (l.kind === "rail" && dry)) && over.every((i) => found.slice(Math.max(0, i - 1), i + 2).some((v) => v != null));
      if (!solid && (known.length < 2 || known.length < asked * 0.4)) continue;
      // A path through a gatehouse is a bridge on some maps, and a scan sees the roof. No footbridge starts that far above the ground. In doubt, one that crosses neither a road nor water starts lower still, or it was a tree.
      if (l.loose && [0, l.path.length - 1].some((i) => model[i] == null && found[i] > V[l.path[i]].g + (doubt && dry && !crosses.has(l) ? LEAST : ROOF))) continue;
      // The ends of a bridge often lie level with the street, so there the lowest answer counts too.
      if (doubt) { l.path.forEach((v, i) => { found[i] ??= seen(V[v].x, V[v].y, -1e4) ?? null; }); known.splice(0, Infinity, ...found.flatMap((v, i) => (v == null ? [] : [i]))); }
      l.path.forEach((v, i) => { if (model[i] != null) given.add(v); });
      // A sign or a lamp over the road stands out from what is around it. A model's own heights are kept as they are.
      const even = found.map((up, i) => { const near = found.slice(Math.max(0, i - 2), i + 3).filter((v) => v != null).sort((a, b) => a - b); return up != null && model[i] == null && near.length > 1 ? Math.min(up, near[near.length >> 1]) : up; });
      const far = [0];
      for (let i = 1; i < l.path.length; i++) far.push(far[i - 1] + Math.hypot(V[l.path[i]].x - V[l.path[i - 1]].x, V[l.path[i]].y - V[l.path[i - 1]].y));
      l.path.forEach((v, i) => {
        const a = known.findLast((k) => k <= i), b = known.find((k) => k >= i);
        // Past the last measured point the road only has to join up, so nothing typical is assumed.
        if (a === undefined || b === undefined) {
          // A surveyed bridge doesn't sag before its end, where it meets the ground.
          const k = a ?? b, end = a === undefined ? 0 : l.path.length - 1, on = V[l.path[end]].g;
          base[v] = Math.max(V[v].g, seen?.sure ? on + ((even[k] - on) * (far[i] - far[end])) / (far[k] - far[end] || 1) : V[v].g);
          return;
        }
        const up = a === b ? even[a] : even[a] + ((even[b] - even[a]) * (far[i] - far[a])) / (far[b] - far[a] || 1);
        if (!scan.has(v)) scan.set(v, Math.max(up, V[v].g));
      });
    }
    // The map draws an approach as an ordinary street. Where a model measured that too, it goes on from the bridge's end at those heights.
    const next = told ? lines.flatMap((l) => (l.bridge ? [l.path[0], l.path.at(-1)] : [])).filter((v) => scan.has(v) && told(V[v].x, V[v].y) !== undefined) : [];
    for (const v of next) for (const [o, , l] of V[v].out) {
      const up = l.bridge || scan.has(o) ? undefined : told(V[o].x, V[o].y, true);
      if (up !== undefined) { scan.set(o, Math.max(up, V[o].g)); given.add(o); next.push(o); }
    }
    // A scan from the air sees only the upper road where two cross, so the lower one's height there isn't its own.
    const under = new Map();
    for (const c of rules) if (scan.has(c.hi) && scan.has(c.lo) && scan.get(c.hi) - scan.get(c.lo) < LEAST) for (const v of walk(V, [c.lo], wide[c.hi] / 2 + 12).keys()) if (scan.has(v) && scan.get(c.hi) - scan.get(v) < LEAST) under.set(v, Math.min(under.get(v) ?? Infinity, Math.max(V[v].g, scan.get(c.hi) - CLEAR)));
    for (const v of under.keys()) scan.delete(v);
    const climb = here.map((l) => (l.every((q) => q.kind === "rail") ? FAST : STEEPEST));
    if (doubt) for (const v of oddOnes(V, scan, climb, given)) { scan.delete(v); under.set(v, Infinity); }
    for (const [v, up] of passing(V, under, scan)) base[v] = up;
    for (const [v, up] of scan) { base[v] = up; fixed[v] = 1; }
    // What isn't measured can't climb away from what is.
    if (doubt) for (const [v, up] of reachOf(V, scan, climb)) { roof[v] = Math.max(up, V[v].g); base[v] = Math.min(base[v], roof[v]); }
    solve();
    if (doubt) h = footbridges({ V, h, here, lines, flat, shown, wet, built, seen, given }, footways);
  }
  const real = rules.filter((c) => !c.extra);
  return { V, h, lines, flat, here, counts: { crossings: real.length, cleared: real.filter((c) => h[c.hi] - h[c.lo] >= LEAST - 0.05).length, gaveUp } };
}

/** How high a road is near a spot: straight between the two points of its path on either side. Also gives the second of those points. */
function heightAt(V, h, l, x, y) {
  let best = [Infinity, 0, 1];
  const path = l.path ?? l.points, up = (v) => (l.path ? h[v] : V[v].g);
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [V[path[i - 1]], V[path[i]]], dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))), off = Math.hypot(a.x + dx * t - x, a.y + dy * t - y);
    if (off < best[0]) best = [off, up(path[i - 1]) * (1 - t) + up(path[i]) * t, i];
  }
  return [best[1], best[2]];
}

/**
 * Makes measured footbridges usable. `crossings` are the roads they cross. One that would hang too low over a road goes up, because its line on the map is often a few meters beside it, so a scan sees half of it and half of the ground.
 * An end that hangs over the map's ground comes down to it like a flight of stairs, so people can walk onto the bridge. Where a road needs the room, or the bridge is too short, the stairs go on past the end.
 * An end on a street stays where it is, and so does every height at a `given` point, which a model or a survey measured. Gives all heights, with those of the new stairs.
 */
function footbridges({ V, h: was, here, lines, flat, shown, wet, built, seen, given }, crossings) {
  const h = Array.from(was), foot = (v) => shown([V[v].x, V[v].y]);
  const over = crossings.map(([s, t, u]) => { const x = s.a.x + (s.b.x - s.a.x) * u, y = s.a.y + (s.b.y - s.a.y) * u; return { l: s.l, x, y, need: heightAt(V, h, t.l, x, y)[0] + LEAST }; });
  for (const { l, x, y, need } of over) {
    const [deck, i] = heightAt(V, h, l, x, y);
    if (deck <= V[l.path[i]].g + 0.3 || deck >= need) continue;
    for (const [v, d] of walk(V, [l.path[i - 1], l.path[i]], LONG)) if (!given.has(v) && here[v].every((o) => o.loose)) h[v] = Math.max(h[v], need - STEEPEST * d);
  }
  const roads = [...lines, ...flat].filter((l) => !l.loose), flights = [];
  for (const l of lines) if (l.loose) for (const last of [false, true]) {
    const path = last ? l.path.toReversed() : l.path, [end] = path, low = foot(end), old = new Map();
    if (given.has(end) || here[end].length > 1 || h[end] <= low) continue;
    // A single straight piece would lie flat if both its ends came down.
    let far = 0, i = path.length > 2 || here[path.at(-1)].length > 1 ? 0 : path.length;
    for (; i < path.length; i++) {
      const v = path[i];
      if (i) far += Math.hypot(V[v].x - V[path[i - 1]].x, V[v].y - V[path[i - 1]].y);
      if (h[v] <= low + STAIRS * far) break;
      old.set(v, h[v]);
      h[v] = Math.max(foot(v), low + STAIRS * far);
    }
    if (i < path.length && !over.some((o) => o.l === l && heightAt(V, h, l, o.x, o.y)[0] < o.need - 0.05)) continue;
    for (const [v, up] of old) h[v] = up;
    if (h[end] - low < KERB) continue;
    const width = Math.min(l.width, FLIGHT), stairs = { ...l, width, path: [end] };
    for (const [x, y, up] of stairsFrom({ V, h, path, roads, shown, wet, built, seen, width })) {
      const v = V.push({ x, y, g: Math.min(shown([x, y]), up), out: [] }) - 1, before = stairs.path.at(-1), d = Math.hypot(V[before].x - x, V[before].y - y);
      V[v].out.push([before, d, stairs]); V[before].out.push([v, d, stairs]);
      here.push([stairs]); h.push(up); stairs.path.push(v);
    }
    if (stairs.path.length > 1) flights.push(stairs);
  }
  for (const l of flights) { here[l.path[0]].push(l); lines.push(l); }
  return h;
}

/** Where stairs can go down from the first point of a path: straight on, or else to a side. Gives points on the way as [east, north, height], or nothing when a building, water or a road is in the way every time. */
function stairsFrom({ V, h, path, roads, shown, wet, built, seen, width }) {
  const a = V[path[0]], b = V[path[1]], top = h[path[0]], on = Math.atan2(a.y - b.y, a.x - b.x), most = 40;
  const near = roads.flatMap((l) => (l.path ?? l.points).slice(1).map((v, i) => [l, (l.path ?? l.points)[i], v])).filter(([, p, q]) => Math.min(V[p].x, V[q].x) < a.x + most && Math.max(V[p].x, V[q].x) > a.x - most && Math.min(V[p].y, V[q].y) < a.y + most && Math.max(V[p].y, V[q].y) > a.y - most);
  const upOf = (l, v) => (l.path ? h[v] : V[v].g);
  const free = (x, y, up) => {
    const above = wet([x, y]) || built([x, y]) ? null : seen(x, y, -1e4);
    // A building can be newer than the scan. In the scan, a wall or a tree reaches higher than the stairs. A tall building gives no answer at all. What is level with the bridge is the real street, where the map's ground is lower.
    return above !== null && !(above > up + 1 && Math.abs(above - top) > 1) && !near.some(([l, p, q]) => {
      const dx = V[q].x - V[p].x, dy = V[q].y - V[p].y, t = Math.max(0, Math.min(1, ((x - V[p].x) * dx + (y - V[p].y) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(V[p].x + dx * t - x, V[p].y + dy * t - y) < l.width / 2 && up - upOf(l, p) * (1 - t) - upOf(l, q) * t < LEAST;
    });
  };
  for (const turn of [0, 15, -15, 30, -30, 45, -45, 60, -60, 75, -75, 90, -90]) {
    const way = on + (turn * Math.PI) / 180, ex = Math.cos(way), ey = Math.sin(way), out = [];
    for (let far = 1; far <= most; far++) {
      const x = a.x + ex * far, y = a.y + ey * far, up = top - STAIRS * far, ground = shown([x, y]), done = up <= ground + KERB;
      // People need some room to step off, too.
      if (![-1, 0, 1].every((s) => (done ? [0, 1, 2] : [0]).every((on) => free(x + ex * on - (ey * s * width) / 2, y + ey * on + (ex * s * width) / 2, Math.max(up, ground))))) break;
      if (done || far % 4 === 0) out.push([x, y, done ? ground : up]);
      if (done) return out;
    }
  }
  return [];
}

/** The measured heights that can't be right, because the road would be steeper there than any real one: a gap between two bridges, or the road above. The point that fits the fewest of its neighbors goes first, until all of them fit. The heights at `given` points were measured by a person or a survey, so they always stay. */
function oddOnes(V, scan, climb, given) {
  const near = new Map(), odd = [], open = new Set();
  for (const v of scan.keys()) near.set(v, [...walk(V, [v], 80)].filter(([o]) => o !== v && scan.has(o)).map(([o, d]) => [o, Math.abs(scan.get(v) - scan.get(o)) > climb[v] * d + UNEVEN]));
  const share = (v) => { const l = near.get(v).filter(([o]) => scan.has(o)), bad = l.filter(([, b]) => b).length; return bad && !given.has(v) ? bad / l.length : 0; }, shares = new Map();
  for (const v of near.keys()) { const s = share(v); if (s) { shares.set(v, s); open.add(v); } }
  while (open.size) {
    let worst = -1;
    for (const v of open) if (worst < 0 || shares.get(v) > shares.get(worst)) worst = v;
    odd.push(worst); scan.delete(worst); open.delete(worst);
    for (const [o] of near.get(worst)) if (open.has(o)) { const s = share(o); if (s) shares.set(o, s); else open.delete(o); }
  }
  return odd;
}

/** How high a road can be at each point, when it climbs as steeply as it may from the nearest measured ones. */
function reachOf(V, scan, climb) {
  const top = new Map(scan), q = [...scan.keys()];
  for (let n = 0; n < q.length; n++) for (const [o, d] of V[q[n]].out) { const up = top.get(q[n]) + climb[o] * d; if (!scan.has(o) && up < (top.get(o) ?? Infinity) - 0.01) { top.set(o, up); q.push(o); } }
  return top;
}

/** How far beside a covered bridge the roads next to it are looked for, in meters. */
const BESIDE = 8;
/** On a bridge with something over it, such as the path below the metro of the Pont de Bir-Hakeim, a scan sees only the roof. Its road is as high as the ones on both sides of it, or unknown without them. */
export function underCover(ways, to, seen, ground = () => 0) {
  const roofed = ways.filter((w) => w.tags.covered === "yes" && yes(w.tags.bridge)).flatMap((w) => { const l = w.geometry.filter(Boolean).map(to); return l.slice(1).map((q, i) => [l[i], q]); });
  return (x, y, expected) => {
    for (const [[a, b], [c, d]] of roofed) {
      const dx = c - a, dy = d - b, long = Math.hypot(dx, dy) || 1, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / long ** 2));
      if (Math.hypot(a + dx * t - x, b + dy * t - y) > 2) continue;
      const [left, right] = [BESIDE, -BESIDE].map((o) => { const e = x - (dy / long) * o, n = y + (dx / long) * o, v = seen(e, n, expected); return v != null && v > ground([e, n]) + 2 ? v : null; });
      return left !== null && right !== null && Math.abs(left - right) < 1.5 ? Math.min(left, right) : null;
    }
    return seen(x, y, expected);
  };
}

/**
 * Leaves out measured heights that no road could follow: a tree over the road, or the valley where half of a bridge was being replaced on the day of the flight.
 * The longest stretch without a cliff is taken for the road, and the rest stays only where a road could get there from it.
 */
export function possible(found, points) {
  const far = (i, j) => Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y), fits = (i, j) => Math.abs(found[i] - found[j]) <= 1.5 + STEEPEST * far(i, j);
  const known = found.flatMap((v, i) => (v == null ? [] : [i])), out = [...found];
  let from = 0, long = 0;
  for (let i = 0, start = 0; i < known.length; i++) { if (i && !fits(known[i - 1], known[i])) start = i; if (i - start + 1 > long) [from, long] = [start, i - start + 1]; }
  for (const way of [1, -1]) for (let i = way > 0 ? from + long : from - 1, last = i - way; i >= 0 && i < known.length; i += way) if (fits(known[last], known[i])) last = i; else out[known[i]] = null;
  return out;
}

/**
 * Heights for stretches of road hidden beneath another. `under` gives the most each point can be. A short stretch passes straight between
 * the points on either side of it. A long one, such as the lower deck of a double bridge, follows the road above.
 */
function passing(V, under, scan) {
  const out = new Map(), seen = new Set();
  for (const start of under.keys()) {
    if (seen.has(start)) continue;
    const g = [start];
    seen.add(start);
    for (let n = 0; n < g.length; n++) for (const [o] of V[g[n]].out) if (under.has(o) && !seen.has(o)) { seen.add(o); g.push(o); }
    const xs = g.map((v) => V[v].x), ys = g.map((v) => V[v].y), low = (l) => l.reduce((a, b) => Math.min(a, b)), top = (l) => l.reduce((a, b) => Math.max(a, b)), sides = new Set(g.flatMap((v) => V[v].out.map(([o]) => o).filter((o) => scan.has(o))));
    for (const v of g) out.set(v, Number.isFinite(under.get(v)) ? under.get(v) : V[v].g);
    if (sides.size < 2 || Math.hypot(top(xs) - low(xs), top(ys) - low(ys)) >= LONG) continue;
    for (let turn = 0, most = 1; turn < 400 && most > 0.01; turn++) {
      most = 0;
      for (const v of g) {
        let sum = 0, all = 0;
        for (const [o, d] of V[v].out) { const up = scan.get(o) ?? out.get(o); if (up !== undefined) { sum += up / d; all += 1 / d; } }
        const up = Math.min(under.get(v), Math.max(V[v].g, sum / all));
        most = Math.max(most, Math.abs(up - out.get(v)));
        out.set(v, up);
      }
    }
  }
  return out;
}

/** Heights that depend on themselves can never settle. Each loop comes back as its points and the rules in it. */
function loops(from) {
  const state = new Uint32Array(from.length), out = [];
  for (let i = 0; i < from.length; i++) {
    const path = [];
    let v = i;
    while (from[v] && !state[v]) { state[v] = i + 1; path.push(v); v = from[v][0]; }
    if (from[v] && state[v] === i + 1 && path.length) { const points = path.slice(path.indexOf(v)), why = points.map((u) => from[u][1]).filter(Boolean); if (why.length) out.push({ points, why }); }
  }
  return out;
}

/** The least height of each point: the ground, or for bridges that are long or over water, a height that is typical. */
function floors(V, here, { wet, known }) {
  const base = V.map((v) => v.g), isBridge = here.map((l) => l.length > 0 && l.every((q) => q.bridge)), sea = V.map((v, i) => isBridge[i] && wet([v.x, v.y]));
  const group = (start, is, seen) => { const g = [start]; seen[start] = 1; for (let n = 0; n < g.length; n++) for (const [o] of V[g[n]].out) if (is[o] && !seen[o]) { seen[o] = 1; g.push(o); } return g; };
  const long = (g) => { let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity]; for (const k of g) { a = Math.min(a, V[k].x); b = Math.min(b, V[k].y); c = Math.max(c, V[k].x); d = Math.max(d, V[k].y); } return Math.hypot(c - a, d - b); };
  const want = V.map((v) => v.g), done = new Uint8Array(V.length), overSea = new Uint8Array(V.length);
  V.forEach((_, i) => { if (sea[i] && !overSea[i]) { const g = group(i, sea, overSea), told = known.find((b) => g.some((k) => b.near([V[k].x, V[k].y]))), level = Math.max(0, g.reduce((l, k) => Math.min(l, V[k].g), Infinity)), usual = OVER.find(([m]) => long(g) >= m)[1];
    // The sea is at zero, but a river inland has its own level, and its banks are often nearly as high as its bridges.
    const up = told?.height ?? (level > 2 ? level + Math.min(usual, INLAND) : usual); for (const k of g) want[k] = Math.max(want[k], up); } });
  V.forEach((_, i) => {
    if (!isBridge[i] || done[i]) return;
    const g = group(i, isBridge, done), stays = long(g) >= LONG;
    if (!stays && !g.some((k) => sea[k])) return;
    if (stays) for (const k of g) want[k] = Math.max(want[k], V[k].g + CLEAR);
    // The road is already high when it gets to the water, and climbs from where it leaves the ground.
    // Between quay walls, the ground under its first few meters is already the river, so it starts from the street beside it.
    const reach = new Map(g.map((k) => { const street = V[k].out.filter(([o]) => !isBridge[o]).map(([o]) => V[o].g); return [k, V[k].out.length < 2 || street.length ? Math.max(V[k].g, ...street) : Infinity]; }));
    const spread = (get, set, better, by) => { for (let edge = g; edge.length; ) { const next = new Set(); for (const a of edge) for (const [b, d] of V[a].out) if (isBridge[b] && better(get(a) + d * by, get(b))) { set(b, get(a) + d * by); next.add(b); } edge = [...next]; } };
    spread((k) => reach.get(k), (k, v) => reach.set(k, v), (v, now) => v < now - 0.01, CLIMB);
    spread((k) => want[k], (k, v) => { want[k] = v; }, (v, now) => v > now + 0.01, -CLIMB);
    for (const k of g) base[k] = Math.max(V[k].g, Math.min(want[k], reach.get(k)));
  });
  return base;
}

/** Turns heights into the scene's data, in half meters: roads on the ground, raised roads, which of those are earth ramps, the posts that hold up the rest, and which main roads are one-way. */
export function layOut({ V, h, lines, flat, here }, { wet, h: edge, clip, simplify, held = () => false }) {
  const lift = (v) => h[v] - V[v].g, n1 = (v) => Math.round(v * 10) / 10, half = (v) => [Math.round(V[v].x * 2), Math.round(V[v].y * 2)], roads = [], walks = [], decks = [], banks = [], posts = [], deckPaths = {}, oneWay = { roads: [], decks: [] };
  // Tracks on the ground aren't roads, so only their raised part is drawn. A paved walking street isn't one either, and goes to `walks`, where no post of a bridge may stand.
  const lay = (width, path, one, into = roads) => { if (width && path.length > 1) for (const c of clip(path.map(half), edge)) { if (one && width >= BUSY && into === roads) oneWay.roads.push(roads.length); into.push([width, ...simplify(c, 1.2).flat()]); } };
  for (const l of flat) lay(ROADS[l.kind], l.points, l.one, l.walked ? walks : roads);
  const isIn = (v) => Math.abs(V[v].x * 2) <= edge && Math.abs(V[v].y * 2) <= edge;
  for (const l of lines) {
    // A road is drawn on the ground until it is well clear of it, so its raised part starts without a step. Not where a bridge leaves a quay, because a street down the wall would show beneath it.
    const run = (is, save) => { let path = []; const end = () => { if (path.length > 1) save(path); path = []; }; for (let i = 0; i + 1 < l.path.length; i++) { const [a, b] = [l.path[i], l.path[i + 1]]; if (a === b) continue; if (is(a, b)) { if (!path.length) path.push(a); path.push(b); } else end(); } end(); };
    run((a, b) => Math.min(lift(a), lift(b)) < 0.6 && Math.max(lift(a), lift(b)) < 2 && !(l.arched && held((V[a].x + V[b].x) / 2, (V[a].y + V[b].y) / 2)), (path) => { if (!l.surfaceKind || l.surfaceKind === "lanes") lay(ROADS[l.kind], path, l.one, l.walked ? walks : roads); });
    run((a, b) => Math.max(lift(a), lift(b)) > 0.06 && isIn(a) && isIn(b), (path) => {
      if (!l.bridge) banks.push(decks.length);
      // The model of a small bridge has its own path. People walk on the map's, which stays out of sight.
      // A measured path can say so too. Without the model, it is drawn as usual.
      const middle = V[path[path.length >> 1]], own = l.surfaceKind === "model" && !held(middle.x, middle.y) ? "walk" : l.surfaceKind, kind = own ?? (l.arched && held(middle.x, middle.y) ? "model" : undefined);
      if (kind) deckPaths[decks.length] = kind;
      if (l.one && l.width >= BUSY) oneWay.decks.push(decks.length);
      // Between the houses or walls of a bridge such as Pulteney Bridge, the road reaches under them, so its low walls don't stand in front. The ramps at its ends do too.
      const spans = path.map((v) => held(V[v].x, V[v].y) || {}), across = spans.every((s) => s.across) ? spans[0].across : l.width;
      decks.push([across === l.width ? Math.round(across * 2) / 2 : across, ...thin(path, V, h, here).flatMap((v) => [...(across === l.width ? half(v) : [n1(V[v].x * 2), n1(V[v].y * 2)]), n1(h[v] * 2)])]);
    });
  }
  // Posts under the middle of a bridge, wherever they wouldn't stand on another road.
  const near = new Map(), beside = new Map();
  // Roads on the ground, as short pieces, since their points can be far apart.
  for (const [width, ...f] of [...roads, ...walks]) for (let i = 0; i + 3 < f.length; i += 2) { const s = [f[i] / 2, f[i + 1] / 2, f[i + 2] / 2, f[i + 3] / 2, width / 2]; for (let a = Math.floor((Math.min(s[0], s[2]) - 12) / CELL); a <= Math.floor((Math.max(s[0], s[2]) + 12) / CELL); a++) for (let b = Math.floor((Math.min(s[1], s[3]) - 12) / CELL); b <= Math.floor((Math.max(s[1], s[3]) + 12) / CELL); b++) push(beside, `${a},${b}`, s); }
  const onRoad = (x, y) => (beside.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? []).some(([ax, ay, bx, by, r]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x, ay + dy * t - y) < r + 1.2; });
  for (const l of lines) for (const v of l.path) push(near, `${Math.floor(V[v].x / CELL)},${Math.floor(V[v].y / CELL)}`, [v, l]);
  for (const l of lines) if (l.bridge) {
    let since = 14;
    l.path.forEach((v, i) => {
      if (!i) return;
      const p = V[v], q = V[l.path[i - 1]], d = Math.hypot(p.x - q.x, p.y - q.y);
      since += d;
      if (since < 28 || lift(v) < 3.5 || !isIn(v) || (!l.piers && wet([p.x, p.y])) || held(p.x, p.y)) return;
      const a = Math.floor(p.x / CELL), b = Math.floor(p.y / CELL);
      for (let s = -1; s <= 1; s++) for (let t = -1; t <= 1; t++) for (const [o, m] of near.get(`${a + s},${b + t}`) ?? []) if (h[o] < h[v] - 2 && Math.hypot(V[o].x - p.x, V[o].y - p.y) < m.width / 2 + 3) return;
      // Wide roads stand on two posts, a quarter of the width to each side, as the engine draws them.
      const side = l.width > 9 ? l.width / 4 : 0, sx = -(p.y - q.y) / d, sy = (p.x - q.x) / d;
      if ((side ? [-side, side] : [0]).some((o) => onRoad(p.x + sx * o, p.y + sy * o))) return;
      // Path slabs are 95 cm shallower than the normal road deck.
      const rise = l.surfaceKind && l.surfaceKind !== "lanes" ? 0.95 : 0;
      posts.push([...half(v), n1((h[v] + rise) * 2), Math.round(Math.atan2(p.y - q.y, p.x - q.x) * 100) / 100, Math.round(l.width * 2) / 2]);
      since = 0;
    });
  }
  return { roads, decks, banks, posts, oneWay, ...(Object.keys(deckPaths).length && { deckPaths }) };
}

/** Drops points a raised road doesn't need, but never one where roads join. */
function thin(path, V, h, here) {
  const keep = new Uint8Array(path.length), stack = [];
  let last = 0;
  keep[0] = 1;
  path.forEach((v, i) => { if (i && (i === path.length - 1 || here[v].length > 1 || V[v].out.length > 2)) { keep[i] = 1; stack.push([last, i]); last = i; } });
  while (stack.length) {
    const [a, b] = stack.pop(), p = V[path[a]], q = V[path[b]], dx = q.x - p.x, dy = q.y - p.y, l = dx * dx + dy * dy || 1;
    let worst = 1, at = -1;
    for (let i = a + 1; i < b; i++) { const o = V[path[i]], t = ((o.x - p.x) * dx + (o.y - p.y) * dy) / l, off = Math.max(Math.hypot(p.x + dx * t - o.x, p.y + dy * t - o.y) / 0.4, Math.abs(h[path[a]] + (h[path[b]] - h[path[a]]) * t - h[path[i]]) / 0.12); if (off > worst) [worst, at] = [off, i]; }
    if (at > 0) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return path.filter((_, i) => keep[i]);
}

/**
 * Moves raised roads to measured heights. `seen` gives the height at a point, or null. Where it knows nothing, such as under another road or on an earth ramp,
 * the change is shared out along the road between the points it does know and the ground, so roads that join stay joined.
 */
export function settle(decks, at, seen) {
  const spots = new Map(), next = new Map(), key = (d, i) => `${d[i]},${d[i + 1]},${d[i + 2]}`;
  // Cables are drawn as very thin decks.
  const roads = decks.filter((d) => d[0] >= 2);
  let moved = 0;
  for (const deck of roads) {
    const found = [];
    for (let i = 1; i < deck.length; i += 3) {
      const k = key(deck, i), low = at([deck[i], deck[i + 1]]);
      found.push(seen(deck[i], deck[i + 1], deck[i + 2] / 2));
      if (!spots.has(k)) spots.set(k, { was: deck[i + 2] / 2, low, change: 0, fixed: deck[i + 2] / 2 < low + 0.3 });
      if (i > 1) { const o = key(deck, i - 3), w = 1 / Math.max(0.5, Math.hypot(deck[i] - deck[i - 3], deck[i + 1] - deck[i - 2])); push(next, k, [o, w]); push(next, o, [k, w]); }
    }
    const known = found.filter((v) => v !== null).length;
    if (known < 2 || known < found.length * 0.4) continue;
    moved++;
    found.forEach((v, i) => {
      const s = spots.get(key(deck, 1 + i * 3)), near = [found[i - 1], v, found[i + 1]].filter((x) => x != null).sort((a, b) => a - b), up = near.length === 3 ? near[1] : v;
      if (v !== null && !s.fixed && up > s.low + 0.3) Object.assign(s, { change: up - s.was, fixed: true });
    });
  }
  for (let turn = 0, most = 1; moved && turn < 400 && most > 0.01; turn++) {
    most = 0;
    for (const [k, s] of spots) if (!s.fixed && next.has(k)) { let sum = 0, all = 0; for (const [o, w] of next.get(k)) { sum += spots.get(o).change * w; all += w; } most = Math.max(most, Math.abs(sum / all - s.change)); s.change = sum / all; }
  }
  const ups = roads.map((d) => Array.from({ length: (d.length - 1) / 3 }, (_, i) => { const s = spots.get(key(d, 1 + i * 3)); return Math.round(Math.max(s.was + s.change, s.low) * 20) / 10; }));
  if (moved) roads.forEach((d, n) => ups[n].forEach((v, i) => { d[3 + i * 3] = v; }));
  return moved;
}
