// Walking streets and squares that the map says are paved with stones, for a city that draws only those.

/** Small stones laid in rows, and larger slabs or bricks. Asphalt, concrete and a surface that the map doesn't give are neither. */
export const SETTS = /^(sett|cobblestone|unhewn_cobblestone)([:;]|$)/, SLABS = /^(paving_stones|bricks?)([:;]|$)/;

/** What the map says a walking street or square is paved with: `setts`, `slabs` or nothing. */
export const pavingOf = (tags) => (tags?.highway !== "pedestrian" ? null : SETTS.test(tags.surface ?? "") ? "setts" : SLABS.test(tags.surface ?? "") ? "slabs" : null);

/** Whether the map says that this is a walking street or square paved with stones. */
export const isPaved = (tags) => Boolean(pavingOf(tags));

/** Whether the map puts it on the ground under the open sky, where `street.json` can pave it. A bridge, a tunnel, a level of its own, a way indoors and a private one aren't. A passage under a building lies at street level, so it is.
 * The map has many words for indoors, such as `yes`, `area`, `corridor` and `room`, so only `no` counts as outdoors. */
export const onGround = (tags) => (!tags.tunnel || tags.tunnel === "no" || tags.tunnel === "building_passage") && (!tags.bridge || tags.bridge === "no") && !Number(tags.layer) && (!tags.indoor || tags.indoor === "no") && tags.access !== "private" && tags.access !== "no";

/** Whether cars' streets do without it, because `street.json` draws it. What isn't on the ground stays a street, so a bridge keeps its deck. */
export const leavesStreets = (tags) => isPaved(tags) && tags.area !== "yes" && onGround(tags);

/** The same way, marked as `walked` for `levels` and `layOut` in `roads.mjs`. The roads still count it where they cross, so a bridge over it stays as high as it was, and only its strip on the ground is left out. */
export const asWalked = (way) => ({ ...way, tags: { ...way.tags, walked: true } });

/** Tells whether a way or a relation is a bridge though the map doesn't say so: all of it lies on a contributed bridge that is `whole`. This is the rule of `levels` in `roads.mjs`, so what the roads raise as a bridge keeps its road and isn't paved on the ground below.
 * `known` are the contributed bridges, and `p` is the map's projection. */
export const overBridge = (known, p) => (e) => {
  const line = (e.geometry ?? (e.members ?? []).flatMap((m) => m.geometry ?? [])).filter(Boolean).map((q) => p.to(q).map((v) => v / 2));
  return line.length > 0 && known.some((b) => b.whole && line.every((q) => b.near(q)));
};

const same = (a, b) => a.lat === b.lat && a.lon === b.lon;

/** The closed rings that the members with one role make, each without its repeated last corner. A ring can come in several ways. */
function ringsOf(members, role) {
  const lines = members.filter((m) => m.role === role && m.geometry?.length > 1 && m.geometry.every(Boolean)).map((m) => m.geometry.slice()), rings = [];
  while (lines.length) {
    const ring = lines.pop();
    while (!same(ring[0], ring.at(-1))) {
      const at = lines.findIndex((l) => same(l[0], ring.at(-1)) || same(l.at(-1), ring.at(-1)));
      if (at < 0) break;
      const [next] = lines.splice(at, 1);
      ring.push(...(same(next[0], ring.at(-1)) ? next : next.reverse()).slice(1));
    }
    if (ring.length > 3 && same(ring[0], ring.at(-1))) rings.push(ring.slice(0, -1));
  }
  return rings;
}

const within = (p, ring) => ring.reduce((is, a, i) => { const b = ring[(i + 1) % ring.length]; return a.lat > p.lat !== b.lat > p.lat && p.lon < ((b.lon - a.lon) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lon ? !is : is; }, false);

/** The paved ones on the ground among what the map gave, in two lists by what they are paved with. `ways` go to `streetPaths` as they are.
 * A passage under a building lies at street level, so its paving goes on. A square drawn as a relation comes as its `outer` ring and the `holes` in it. */
export function pavedWays(found) {
  const kinds = { setts: { ways: [], squares: [] }, slabs: { ways: [], squares: [] } };
  for (const e of found) {
    const into = kinds[pavingOf(e.tags)];
    // The same holds for a square that is a relation, which has these tags itself.
    if (!into || !onGround(e.tags)) continue;
    if (e.type === "relation") {
      if (e.tags.type !== "multipolygon") continue;
      const holes = ringsOf(e.members ?? [], "inner");
      for (const outer of ringsOf(e.members ?? [], "outer")) into.squares.push({ outer, holes: holes.filter((h) => within(h[0], outer)) });
    } else into.ways.push(e.tags.tunnel === "building_passage" ? { ...e, tags: { ...e.tags, tunnel: "no" } } : e);
  }
  return kinds;
}

const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const at = (a, b) => a[0] === b[0] && a[1] === b[1];
const twice = (ring) => ring.reduce((sum, a, i) => { const b = ring[(i + 1) % ring.length]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0);

/** Whether a cut from a to b touches the side from c to d anywhere but at an end that they share. In whole numbers, so nothing is rounded. */
function touches(a, b, c, d) {
  for (const [end, far] of [[a, b], [b, a]]) {
    const other = at(end, c) ? d : at(end, d) ? c : null;
    // Two lines from one corner touch again only when they run the same way.
    if (other) return turn(end, far, other) === 0 && (far[0] - end[0]) * (other[0] - end[0]) + (far[1] - end[1]) * (other[1] - end[1]) > 0;
  }
  const s = [turn(c, d, a), turn(c, d, b), turn(a, b, c), turn(a, b, d)];
  if (s[0] * s[1] < 0 && s[2] * s[3] < 0) return true;
  const on = (p, q, r) => Math.min(p[0], q[0]) <= r[0] && r[0] <= Math.max(p[0], q[0]) && Math.min(p[1], q[1]) <= r[1] && r[1] <= Math.max(p[1], q[1]);
  return (!s[0] && on(c, d, a)) || (!s[1] && on(c, d, b)) || (!s[2] && on(a, b, c)) || (!s[3] && on(a, b, d));
}

/** One outline for a square with lawns or basins in it: each hole is joined to the edge by a cut of no width, so a plain outline can describe it.
 * Outlines are flat lists in whole half meters, as in `street.json`. A cut is the shortest one that touches no side, and a hole without one stays paved. */
export function withHoles(outer, holes) {
  const points = (flat) => flat.reduce((list, v, i) => (i % 2 ? list.at(-1).push(v) : list.push([v]), list), []);
  let ring = points(outer);
  const left = holes.map(points).filter((h) => h.length > 2);
  while (left.length) {
    const sides = [ring, ...left].flatMap((r) => r.map((a, i) => [a, r[(i + 1) % r.length]]));
    // A corner where an earlier cut ends has the outline pass twice, so no new cut starts there.
    const free = ring.map((a, i) => !ring.some((b, j) => j !== i && at(a, b)));
    let best = null;
    left.forEach((hole, h) => ring.forEach((a, i) => free[i] && hole.forEach((b, j) => {
      const long = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
      if (long && (!best || long < best.long) && !sides.some(([c, d]) => touches(a, b, c, d))) best = { long, h, i, j };
    })));
    if (!best) break;
    const [hole] = left.splice(best.h, 1), b = hole[best.j], around = twice(hole) * twice(ring) > 0 ? hole.slice().reverse() : hole, k = around.indexOf(b);
    ring = [...ring.slice(0, best.i + 1), ...around.slice(k), ...around.slice(0, k + 1), ...ring.slice(best.i)];
  }
  return ring.flat();
}

const inside = ([x, y], ring) => { let is = false; for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) if (ring[i + 1] > y !== ring[j + 1] > y && x < ((ring[j] - ring[i]) * (y - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) is = !is; return is; };

/** The parts of these strips that lie outside every one of these squares, which already pave what is inside them. Both are in whole half meters, as in `street.json`. */
export function outsideOf(strips, squares) {
  if (!squares.length) return strips;
  const out = [];
  for (const [width, ...flat] of strips) {
    let run = [];
    const end = () => { if (run.length > 1) out.push([width, ...run.flat()]); run = []; };
    for (let i = 0; i + 3 < flat.length; i += 2) {
      const a = [flat[i], flat[i + 1]], b = [flat[i + 2], flat[i + 3]], cuts = [0, 1];
      // Where this piece crosses the edge of a square.
      for (const ring of squares) for (let k = 0, j = ring.length - 2; k < ring.length; j = k, k += 2) {
        const dx = b[0] - a[0], dy = b[1] - a[1], ex = ring[k] - ring[j], ey = ring[k + 1] - ring[j + 1], det = dx * ey - dy * ex;
        if (!det) continue;
        const t = ((ring[j] - a[0]) * ey - (ring[j + 1] - a[1]) * ex) / det, u = ((ring[j] - a[0]) * dy - (ring[j + 1] - a[1]) * dx) / det;
        if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t);
      }
      cuts.sort((p, q) => p - q);
      const spot = (t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t)];
      for (let c = 0; c + 1 < cuts.length; c++) {
        if (cuts[c + 1] - cuts[c] < 1e-9) continue;
        if (squares.some((ring) => inside(spot((cuts[c] + cuts[c + 1]) / 2), ring))) { end(); continue; }
        const from = spot(cuts[c]), to = spot(cuts[c + 1]), last = run.at(-1);
        if (!last || last[0] !== from[0] || last[1] !== from[1]) { end(); run.push(from); }
        if (to[0] !== from[0] || to[1] !== from[1]) run.push(to);
      }
    }
    end();
  }
  return out;
}

/** Finds the walls beside a street quickly. Outlines are flat lists in whole half meters, and the answer is how far from `o` the first wall stands in direction `d`, or `most`. */
function wallsOf(outlines) {
  const grid = new Map(), cell = (v) => Math.floor(v / 40);
  for (const f of outlines) for (let i = 0; i + 1 < f.length; i += 2) {
    const a = [f[i], f[i + 1]], b = [f[(i + 2) % f.length], f[(i + 3) % f.length]];
    for (let x = cell(Math.min(a[0], b[0])); x <= cell(Math.max(a[0], b[0])); x++) for (let y = cell(Math.min(a[1], b[1])); y <= cell(Math.max(a[1], b[1])); y++) { const k = x + "," + y; if (grid.has(k)) grid.get(k).push([a, b]); else grid.set(k, [[a, b]]); }
  }
  return (o, d, most) => {
    let first = most;
    for (let x = cell(Math.min(o[0], o[0] + d[0] * most)); x <= cell(Math.max(o[0], o[0] + d[0] * most)); x++) for (let y = cell(Math.min(o[1], o[1] + d[1] * most)); y <= cell(Math.max(o[1], o[1] + d[1] * most)); y++) for (const [a, b] of grid.get(x + "," + y) ?? []) {
      const ex = b[0] - a[0], ey = b[1] - a[1], det = d[0] * ey - d[1] * ex;
      if (!det) continue;
      const t = ((a[0] - o[0]) * ey - (a[1] - o[1]) * ex) / det, u = ((a[0] - o[0]) * d[1] - (a[1] - o[1]) * d[0]) / det;
      if (t >= 0 && t < first && u >= 0 && u <= 1) first = t;
    }
    return first;
  };
}

/** Between houses the paving runs from wall to wall. The map gives a street a middle line and seldom a width, so each strip is moved and made wider or narrower to reach the walls on both sides.
 * A side counts as lined with walls when half of it has one within 4 m of the strip's edge. The strip then reaches as far as three quarters of those walls, and a little into them. An open side stays as it is. */
export function betweenWalls(strips, outlines) {
  const reach = wallsOf(outlines);
  return strips.map((strip) => {
    // In half meters, half of a width in meters is the same number.
    const [width, ...flat] = strip, most = width + 8, sides = [[], []];
    for (let i = 0; i + 3 < flat.length; i += 2) {
      const long = Math.hypot(flat[i + 2] - flat[i], flat[i + 3] - flat[i + 1]), dx = (flat[i + 2] - flat[i]) / long, dy = (flat[i + 3] - flat[i + 1]) / long;
      for (let s = Math.min(2, long / 2); s < long; s += 4) { const o = [flat[i] + dx * s, flat[i + 1] + dy * s]; sides[0].push(reach(o, [-dy, dx], most)); sides[1].push(reach(o, [dy, -dx], most)); }
    }
    const [left, right] = sides.map((list) => { const walls = list.filter((v) => v < most).sort((a, b) => a - b); return walls.length && walls.length * 2 >= list.length ? Math.max(2, walls[Math.floor(walls.length * 0.75)] + 0.6) : width; });
    if (left === width && right === width) return strip;
    const shift = (left - right) / 2, line = [];
    for (let i = 0; i < flat.length; i += 2) {
      const a = Math.max(0, i - 2), b = Math.min(flat.length - 2, i + 2), dx = flat[b] - flat[a], dy = flat[b + 1] - flat[a + 1], k = shift / (Math.hypot(dx, dy) || 1);
      line.push(Math.round(flat[i] - k * dy), Math.round(flat[i + 1] + k * dx));
    }
    return [Math.round((left + right) * 5) / 10, ...line];
  });
}

/** What `street.json` keeps for a city that paves only these: the streets and squares of small setts first, then those of slabs, and in `setts` how many of each are setts.
 * `streetPaths` turns ways of the map into strips and outlines, and `walls` are the outlines of the buildings. Inside a square its own paving counts, so the streets stop at its edge. */
export function pavedPaths(found, streetPaths, walls = []) {
  const outline = (geometry) => streetPaths([{ tags: { highway: "pedestrian", area: "yes" }, geometry }]).plazas[0];
  const laid = ({ ways, squares }) => {
    const { walk, plazas } = streetPaths(ways);
    for (const { outer, holes } of squares) { const edge = outline(outer); if (edge) plazas.push(withHoles(edge, holes.map(outline).filter(Boolean))); }
    return { walk, plazas };
  };
  const { setts, slabs } = pavedWays(found), small = laid(setts), large = laid(slabs), plazas = [...small.plazas, ...large.plazas];
  const fine = betweenWalls(outsideOf(small.walk, plazas), walls), wide = betweenWalls(outsideOf(large.walk, plazas), walls);
  return { walk: [...fine, ...wide], plazas, cycles: [], blue: [], setts: [fine.length, small.plazas.length] };
}
