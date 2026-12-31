import { area, simplify, tidy } from "./geo.mjs";
import { clip, clipLine } from "./shapes.mjs";
import { ROADS } from "./roads.mjs";

// The map often splits a harbour crossing into a moving span and two approaches.
// Inderhavnsbroen and Bryggebroen have no name on the individual ways. Follow
// both mapped centrelines rather than trying to join them by name.
export const crossings = ['way["highway"~"^(cycleway|path|footway)$"]["bridge"]', 'way["highway"="service"]["bridge"]["name"]'];
// On both bridges the mapped paths share a single span. Follow the midpoint
// between the two lines where they fan out to pass the opening machinery.
// Pairs run in order from one bank to the other, footway then cycleway.
const spans = [
  [[1081019077, 682169309], [393218121, 393218122], [393218136, 393218127], [1081019074, 682169311]],
  [[419617580, 419617574], [351687506, 351687505], [351687507, 351687504]],
];
function sharedSpans(ways) {
  const byId = new Map(ways.map((w) => [w.id, w])), joined = new Map();
  const gap = (a, b) => Math.hypot(a.lat - b.lat, a.lon - b.lon);
  const mid = (a, b) => ({ lat: (a.lat + b.lat) / 2, lon: (a.lon + b.lon) / 2 });
  for (const bridge of spans) for (const [walk, ride] of bridge) {
    const a = byId.get(walk)?.geometry, b = byId.get(ride)?.geometry;
    if (!a?.length || !b?.length || !a.every(Boolean) || !b.every(Boolean)) continue;
    const foot = gap(a[0], b[0]) < gap(a.at(-1), b[0]) ? a : a.slice().reverse();
    const geometry = [mid(foot[0], b[0])];
    // The Inner Harbour Bridge bends twice in the middle.
    if (ride === 393218122 && b.length >= 5 && foot.length >= 5) {
      geometry.push(mid(foot[3], b[3]), mid(foot.at(-2), b.at(-2)));
    }
    geometry.push(mid(foot.at(-1), b.at(-1)));
    joined.set(walk, null);
    joined.set(ride, { geometry, tags: { highway: "pedestrian", bridge: "yes", surfaceKind: "shared", loose: true, piers: true, across: 7.5 } });
  }
  return joined;
}

/** Keep foot and cycle crossings connected across adjacent map ways. Ordinary
 * pedestrian streets are drawn from street.json, outside the car network. */
export function copenhagenWays(ways) {
  const roads = ways.filter(({ tags: t }) => !["footway", "cycleway", "path", "pedestrian", "service"].includes(t.highway));
  const open = new Set(roads.filter((w) => w.tags.bridge && w.tags.name).map((w) => w.tags.name));
  const out = [], joined = sharedSpans(ways);
  for (const w of ways) {
    const t = w.tags;
    if (t.area === "yes" || !t.highway || t.access === "private" || t.access === "no") continue;
    if (!["footway", "cycleway", "path", "pedestrian", "service"].includes(t.highway)) {
      if (t.name === "Knippelsbro" && t.bridge) out.push({ ...w, tags: { ...t, across: 25.8, surfaceKind: "lanes" } });
      else out.push(t.bridge ? { ...w, tags: { ...t, piers: true } } : w);
      continue;
    }
    if (!t.bridge || t.bridge === "no" || (t.name && open.has(t.name))) continue;
    if (joined.has(w.id)) {
      if (joined.get(w.id)) out.push(joined.get(w.id));
      continue;
    }
    const named = spans.flat().find((pair) => pair.includes(w.id));
    // An unnamed pavement alongside a road is part of that road's bridge.
    if (!named && !t.name && (t.highway === "footway" || t.highway === "path" && t.bicycle !== "designated")) continue;
    const kind = t.surfaceKind === "model" ? "model" : named ? (named[0] === w.id ? "walk" : "cycle") : (t.name === "Cykelslangen" ? "orange" : t.name === "Lille Langebro" ? "shared" : t.name === "Cirkelbroen" ? "circle" : t.highway === "cycleway" || t.bicycle === "designated" ? "cycle" : "walk");
    const width = kind === "shared" ? 7 : kind === "circle" ? 4 : t.across || Number(t.width) || (kind === "walk" ? 3 : 4);
    // decksOf adds 80 cm at each edge to motor roads only.
    out.push({ ...w, tags: { ...t, highway: "pedestrian", loose: true, piers: true, across: Math.max(2, Math.min(12, width)), surfaceKind: kind } });
  }
  return out;
}

/** Paved plazas, walking streets, separate cycle tracks and signed lanes.
 * The map draws a separate track as its own way. A lane on a street is
 * measured from the road centre, on the side specified in the direction
 * of the way. All coordinates here are in whole half metres. */
export function streetPaths(ways, p, edge) {
  const walk = [], plazas = [], cycles = [], blue = [];
  for (const { tags: t, geometry } of ways) {
    if (!geometry?.every(Boolean) || geometry.length < 2 || (t.tunnel && t.tunnel !== "no") || (t.bridge && t.bridge !== "no") || t.indoor === "yes" || t.access === "private" || t.access === "no") continue;
    const line = geometry.map(p.to).filter(([x, y], i, a) => !i || x !== a[i - 1][0] || y !== a[i - 1][1]);
    if (line.length < 2) continue;
    const strip = (to, w, points = line) => {
      for (const l of clipLine(points, edge)) {
        const path = simplify(l, 0.6);
        if (path.length > 1) to.push([Math.round(w * 10) / 10, ...path.flat()]);
      }
    };
    const width = Number(t.width);
    if (t.highway === "pedestrian") {
      if (t.area === "yes") {
        const polygon = tidy(line), ring = polygon && clip(polygon, edge);
        if (ring && ring.length >= 3 && Math.abs(area(ring)) > 2) plazas.push(ring.flat());
      } else strip(walk, width > 0 && width <= 30 ? width : t.name ? 7 : 4);
    } else if (t.highway === "cycleway" || (t.highway === "path" && t.bicycle === "designated")) {
      if (t.area === "yes" || t.bicycle === "no") continue;
      const crossing = t.crossing !== "no" && t["crossing:markings"] !== "no" && (t.cycleway === "crossing" || Boolean(t.crossing));
      strip(crossing ? blue : cycles, width > 0 && width <= 8 ? width : t.oneway === "no" ? 3.5 : 2.2);
    } else if (ROADS[t.highway]) {
      for (const [side, sign] of [["left", 1], ["right", -1]]) {
        const kind = t[`cycleway:${side}`] ?? t["cycleway:both"] ?? t.cycleway;
        if (!["lane", "track", "opposite_lane", "opposite_track"].includes(kind)) continue;
        if (!t[`cycleway:${side}`] && !t["cycleway:both"]) {
          const opposite = kind.startsWith("opposite");
          if ((opposite || ["yes", "1", "-1"].includes(t.oneway)) && (sign > 0) !== (opposite !== (t.oneway === "-1"))) continue;
        }
        const w = Math.min(4, Math.max(1.2, Number(t[`cycleway:${side}:width`] ?? t["cycleway:width"]) || (kind.endsWith("lane") ? 1.8 : 2.3)));
        const offset = sign * (ROADS[t.highway] + w);
        strip(cycles, w, line.map(([x, y], i) => {
          const a = line[Math.max(0, i - 1)], b = line[Math.min(i + 1, line.length - 1)], dx = b[0] - a[0], dy = b[1] - a[1], k = offset / (Math.hypot(dx, dy) || 1);
          return [Math.round(x - k * dy), Math.round(y + k * dx)];
        }));
      }
    }
  }
  return { walk, plazas, cycles, blue };
}

/** Cirkelbroen has five round platforms. Use the same centers, diameters and
 * step heights as the model, in the city's half-meter coordinates. A deck of
 * zero length has round ends, giving it a circular walking surface. */
export function platforms(decks, paths, models) {
  if (!paths) return;
  const [index] = Object.keys(paths).filter((i) => paths[i] === "circle");
  if (index === undefined) return;
  if (!models.some((m) => m.id === "cirkelbroen")) {
    paths[index] = "walk";
    return;
  }
  const rings = [[584, -1488, 9.1, 0.36], [583, -1471, 11.5, 1.08], [598, -1458, 12.9, 1.68], [617, -1459, 8.9, 1.12], [622, -1445, 9.7, 0.58]];
  rings.forEach(([x, y, width, up], i) => {
    const k = i ? decks.length : Number(index);
    decks[k] = [width, x, y, up, x, y, up];
    paths[k] = "circle";
  });
}
