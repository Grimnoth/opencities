// Landmarks contributed as small 3D models, which take the place of their plain blocks.
import { boxOf, inside } from "./geo.mjs";

/** Corners as [east, up, north] in decimeters from the model's own spot on the street. */
export const cornersOf = ({ corners }) => { const at = [0, 0, 0], out = []; for (let i = 0; i < corners.length; i += 3) out.push([0, 1, 2].map((j) => (at[j] += corners[i + j]))); return out; };

/** Every map id the models stand in for. A model of one wing leaves the rest of its building. */
export const replacedBy = (models) => new Set(models.flatMap((m) => [...(m.partly ? [] : [m.building]), ...(m.replaces ?? [])]));

/** Where a model's own spot is from the map's center, in decimeters east and north. */
const spotOf = (m, center) => [(m.at[1] - center[1]) * 1113200 * Math.cos((center[0] * Math.PI) / 180), (m.at[0] - center[0]) * 1113200];

/** Whether a model covers a point, given in half meters from the map's center. Paving and railings don't count, unless `paved` asks for them or `low` says from how many decimeters up. */
export function coverOf(m, center, paved = false, low = 40) {
  const [east, north] = spotOf(m, center), c = cornersOf(m), flat = ([x, , y]) => [(x + east) / 5, (y + north) / 5], tops = [];
  for (const [, , ...f] of m.faces) for (let i = 0; i < f.length; i += 3) { const t = [c[f[i]], c[f[i + 1]], c[f[i + 2]]]; if (paved || Math.max(...t.map((q) => q[1])) > low) tops.push(t.map(flat)); }
  return Object.assign((q) => tops.some((t) => inside(q, t)), { box: boxOf(tops.flat()) });
}

/** Whether a point, given in half meters from the map's center, lies over the ground plan of a model that holds up the railway above it. The plan is the band around all of its corners, so the halls between its columns count too. */
export function carrierOf(m, center) {
  const [east, north] = spotOf(m, center), points = cornersOf(m).map(([x, , y]) => [(x + east) / 5, (y + north) / 5]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => list.reduce((r, p) => { while (r.length > 1 && (r.at(-1)[0] - r.at(-2)[0]) * (p[1] - r.at(-2)[1]) <= (r.at(-1)[1] - r.at(-2)[1]) * (p[0] - r.at(-2)[0])) r.pop(); r.push(p); return r; }, []).slice(0, -1);
  const ring = [...half(points), ...half(points.toReversed())];
  return (q) => inside(q, ring);
}

/** A model of a bridge says how high its road is and where it ends, so the map's own road runs level across it. One that brings its measured line along needs this only when it is `raised`: the map doesn't say that the road is a bridge, as on a wharf. */
export const roadsOver = (models) => models.filter((m) => m.road && (!m.road.along || m.road.raised)).map(({ road }) => ({ whole: true, deck: road.height, width: road.width, towers: road.ends.map((at) => ({ at })), along: road.raised && road.along }));

/** Runs `found` on the pieces of the measured lines under a point in meters from the map's center, for the models of bridges that bring one along. Only a point within the bridge's own width counts, so a road beside it is left alone. */
const onLines = (models, p, found) => {
  const flat = ([lat, lon]) => p.exact({ lat, lon }).map((v) => v / 2), lines = models.filter((m) => m.road?.along).map(({ road }) => {
    let s = 0;
    const line = road.along.map((q, i, all) => { const [x, y] = flat(q), [a, b] = flat(all[i - 1] ?? q); return [x, y, q[2], (s += Math.hypot(x - a, y - b))]; });
    const nearest = (x, y, most = Infinity) => {
      let best;
      for (let i = 0; i + 1 < line.length; i++) {
        const [ax, ay, az, as] = line[i], [bx, by, bz, bs] = line[i + 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), off = Math.hypot(ax + dx * t - x, ay + dy * t - y);
        if (off <= most && !(off >= best?.off)) best = { off, up: az + (bz - az) * t, at: as + (bs - as) * t, x: ax + dx * t, y: ay + dy * t };
      }
      return best;
    };
    const ends = road.ends.map((q) => nearest(...flat(q)).at);
    return { nearest, long: s, most: road.width / 2, across: road.across, from: Math.min(...ends), to: Math.max(...ends) };
  });
  return lines.length ? (x, y) => { for (const l of lines) { const n = l.nearest(x, y, l.most); if (n) return found(n, l); } } : undefined;
};
/** Measured road heights that models of bridges bring along, for `levels`: the height at a point, or undefined away from those bridges. With `inside`, a point past the first or the last measured one doesn't count. */
export const heightsAlong = (models, p) => {
  const all = onLines(models, p, (n) => n.up), inner = onLines(models, p, (n, l) => (n.at > 0 && n.at < l.long ? n.up : undefined));
  return all && ((x, y, inside) => (inside ? inner : all)(x, y));
};
/** Whether a model of a bridge already holds up the road at a point with its own piers, for `layOut`. Beyond the model's two ends, the map's own posts stay. `across` is the full width between the model's own walls, where it has shops or houses along the road. */
export const heldBy = (models, p) => onLines(models, p, (n, l) => n.at > l.from && n.at < l.to && { across: l.across });

/** Moves the points of roads, in meters from the map's center, to the middle of a bridge whose model says how far the road reaches `across` it. The map's own line often runs a meter or two to one side, and its low walls would then show beside the model's. */
export function toMiddle(points, models, p) {
  const middle = onLines(models, p, (n, l) => l.across && n.at > l.from && n.at < l.to && n);
  if (middle) for (const v of points) { const n = middle(v.x, v.y); if (n) Object.assign(v, { x: n.x, y: n.y }); }
}

/** The map's own path over a bridge that is closed to cars follows the line that a model measured, as wide as the model says, so people can walk all of it. It still starts and ends where the map has it, on the street, unless the map calls only the part over the water a bridge. Then it goes on to the model's own ends, so people can step onto it. */
export function overModels(ways, models, p) {
  const flat = (q) => p.to(q).map((v) => v / 2), off = (a, b) => { const [x, y] = flat(a), [u, v] = flat(b); return Math.hypot(x - u, y - v); };
  const before = (q, end, next) => { const [[x, y], [a, b], [c, d]] = [q, end, next].map(flat); return (x - a) * (c - a) + (y - b) * (d - b) < 0; };
  for (const { road } of models) if (road?.along) {
    const line = road.along.map(([lat, lon]) => ({ lat, lon })), near = Math.max(12, road.width * 2);
    ways = ways.map((w) => {
      const own = w.geometry?.filter(Boolean) ?? [];
      if (!w.tags.loose || own.length < 2) return w;
      const [a, b] = [own[0], own.at(-1)], way = off(a, line[0]) > off(a, line.at(-1)) ? line.toReversed() : line;
      return off(a, way[0]) > near || off(b, way.at(-1)) > near ? w : { ...w, nodes: undefined, geometry: [...(before(a, way[0], way[1]) ? [a] : []), ...way, ...(before(b, way.at(-1), way.at(-2)) ? [b] : [])], tags: { ...w.tags, across: road.width } };
    });
  }
  return ways;
}

/** Whether a road is drawn. Tunnels aren't, except where a road runs through the towers of a contributed bridge. `known` comes from knownBridges. */
export const isOpen = (way, known, p) => !way.tags.tunnel || (way.tags.tunnel === "building_passage" && known.some((b) => b.whole && way.geometry.every((q) => q && b.near(p.to(q).map((v) => v / 2)))));

/** The houses of a row drawn as one model, each with its own map id, so each keeps its own page: how high it is, then its outline, all in decimeters. */
function housesOf(m, center, foot) {
  const c = cornersOf(m), [east, north] = spotOf(m, center), roofs = m.faces.flatMap(([, , ...f]) => Array.from({ length: f.length / 3 }, (_, i) => { const t = f.slice(i * 3, i * 3 + 3).map((k) => c[k]); return { at: [0, 2].map((j) => (t[0][j] + t[1][j] + t[2][j]) / 3), up: Math.max(...t.map((q) => q[1])) }; }));
  return m.houses.map(({ building, outline }) => {
    const ring = outline.map((at) => spotOf({ at }, center)), own = ring.map(([x, y]) => [x - east, y - north]), ups = roofs.filter((r) => inside(r.at, own)).map((r) => r.up);
    return [building, foot + (ups.length ? Math.max(...ups) : Math.max(...c.map((q) => q[1]))), ...ring.flat().map(Math.round)];
  });
}

/** A contributed model as the viewer draws it: counted from the map's center and standing on its ground. `ground` takes a point in half meters and gives meters. */
export function placeModel(m, center, ground) {
  const gates = m.gates?.map(({ width, height, ends }) => [width * 10, height * 10, ...ends.flatMap((at) => spotOf({ at }, center))].map(Math.round));
  return { ...standing(m, center, ground), ...(gates && { gates }) };
}
function standing(m, center, ground) {
  const [east, north] = spotOf(m, center), spot = [east / 5, north / 5];
  // A bridge's own road lies just under the map's, so the two never flicker.
  const foot = Math.round(10 * (m.road ? m.road.height - 0.2 : ground(spot))), last = [0, 0, 0], all = cornersOf(m), low = m.road ? all.reduce((l, c) => Math.min(l, c[1]), 0) + 3 : 3;
  const corners = all.flatMap(([x, up, y]) => {
    const px = Math.round(x + east), py = Math.round(y + north);
    // Models fitted to the terrain already extend below local ground. Their
    // downhill roofs and ledges can also be below the model's origin.
    const sink = !m.terrainFit && up <= low;
    const z = sink ? Math.min(foot + up, Math.round(10 * ground([px / 5, py / 5])) - 3) : foot + up;
    return [px, z, py].map((v, j) => { const d = v - last[j]; last[j] = v; return d; });
  });
  return { name: m.id, id: m.building, ...(m.near && { near: [Math.round(east), Math.round(north)] }), ...((m.road || m.open) && { open: true }), ...(m.hollow && { hollow: true }), ...(m.houses && { houses: housesOf(m, center, foot) }), foot, corners, faces: m.faces };
}
